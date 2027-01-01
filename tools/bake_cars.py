#!/usr/bin/env python3
"""Turns the racing car models (.glb) into small files the game loads on demand.
python3 tools/bake_cars.py <folder with .glb files>   needs numpy, pillow, fast-simplification"""
import sys,struct,json,io,glob,os
import numpy as np
from PIL import Image
import fast_simplification as fs
src=sys.argv[1];out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','cars');os.makedirs(out,exist_ok=True)
PART={'Carbon':26,'Paint':23,'Glass':9,'Wheel well':13,'Glow strips':25,'Tail light':28,'Headlight':29,'Indicator':30,'Number decal':24,'Licence plate':8,'Tyre':5,'Rim':27,'Brakes':32}
AW,AH=1024,1160  # paint on top, decals underneath
T={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}
def srgb(v):return np.where(v<=.0031308,v*12.92,1.055*np.power(np.maximum(v,1e-9),1/2.4)-.055)
def lin(v):return np.where(v<=.04045,v/12.92,np.power((v+.055)/1.055,2.4))
for f in sorted(glob.glob(src+'/*.glb')):
    d=open(f,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);B=d[28+n:];name=os.path.basename(f)[:-4]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];t=T[a['componentType']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0);w=c*np.dtype(t).itemsize
        if st and st!=w:return np.stack([np.frombuffer(B,t,c,o+k*st) for k in range(a['count'])])
        return np.frombuffer(B,t,c*a['count'],o).reshape(-1,c)
    img=lambda t:Image.open(io.BytesIO(B[(v:=j['bufferViews'][j['images'][j['textures'][t]['source']]['bufferView']]).get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGBA')
    atlas=Image.new('RGBA',(AW,AH),(0,0,0,0));slot={};px=4
    for mi,m in enumerate(j['materials']):
        t=m.get('pbrMetallicRoughness',{}).get('baseColorTexture')
        if not t:continue
        im=img(t['index'])
        if m['name']=='Paint':atlas.paste(im.resize((1024,1024),Image.LANCZOS),(0,0));slot[mi]=(0,0,1024,1024);paint=im.resize((512,512),Image.LANCZOS)
        elif m['name']=='Number decal':atlas.paste(im,(px,1040));slot[mi]=(px,1040,im.size[0],im.size[1]);px+=im.size[0]+8
    groups={'body':[],'wheel':[]};wheels={}
    def walk(ni,M,inw):
        x=j['nodes'][ni];m=np.array(x.get('matrix',np.eye(4).T.reshape(-1).tolist()),float).reshape(4,4).T;G=M@m;nm=x.get('name','')
        if nm.endswith('wheel'):wheels[nm]=G[:3,3]
        spin=inw or nm.endswith(' spin')
        if 'mesh' in x:
            if not spin:groups['body'].append((x['mesh'],G))
            elif nm.startswith('Front left'):groups['wheel'].append((x['mesh'],np.eye(4)))
        for c in x.get('children',[]):walk(c,G,spin)
    for r in j['scenes'][j.get('scene',0)]['nodes']:walk(r,np.eye(4),False)
    rad=max(np.abs(acc(j['meshes'][m]['primitives'][0]['attributes']['POSITION'])[:,1]).max() for m,_ in groups['wheel'])
    def collect(L,scale=1.):
        P,N,UV,PT,C,I=[],[],[],[],[],[];o=0
        for mi,G in L:
            for p in j['meshes'][mi]['primitives']:
                A=p['attributes'];mat=j['materials'][p['material']];pos=acc(A['POSITION']).astype(float)@G[:3,:3].T+G[:3,3];nr=acc(A['NORMAL'])@G[:3,:3].T;uv=acc(A['TEXCOORD_0']).astype(float).copy() if 'TEXCOORD_0' in A else np.zeros((len(pos),2));ix=acc(p['indices']).reshape(-1).astype(int) if 'indices' in p else np.arange(len(pos))
                part=PART.get(mat['name'],32);b=np.array(mat.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3]);e=mat.get('emissiveFactor')
                if part in(25,28,29,30):b=np.array(e)
                col=np.tile(b,(len(pos),1))
                if 'COLOR_0' in A:
                    c0=acc(A['COLOR_0'])[:,:3].astype(float);col=col*c0
                if part in(23,24):
                    s=slot[p['material']];q=np.clip(uv,0,1);
                    if part==23:
                        a=np.asarray(paint,float)/255;col=lin(a[np.clip((q[:,1]*512).astype(int),0,511),np.clip((q[:,0]*512).astype(int),0,511),:3])
                    uv=np.stack([(s[0]+q[:,0]*s[2])/AW,(s[1]+q[:,1]*s[3])/AH],1)
                elif part==8:uv=uv.copy()
                else:uv=uv%1.0 if part==26 else np.clip(uv,0,1)
                if scale!=1.:pos=pos*np.array([1,1/scale,1/scale])
                P.append(pos);N.append(nr);UV.append(uv);PT.append(np.full(len(pos),part));C.append(col);I.append(ix+o);o+=len(pos)
                if mat.get('doubleSided'):I.append(ix.reshape(-1,3)[:,::-1].reshape(-1)+o-len(pos))
        return [np.concatenate(v) for v in(P,N,UV,PT,C,I)]
    body=collect(groups['body']);wheel=collect(groups['wheel'],rad)
    # a light twin for the distance: every part is welded and simplified, keeping its own colours
    P,N,UV,PT,C,I=body;LP,LN,LT,LC,LI=[],[],[],[],[];o=0;tri=I.reshape(-1,3)
    for part,keep in((23,.095),(26,.045),(9,.16),(28,.5),(29,.6),(13,.25),(25,.05)):
        t=tri[PT[tri[:,0]]==part]
        if not len(t):continue
        u,inv=np.unique(t,return_inverse=True);p=P[u];key,first,w=np.unique(np.round(p,3),axis=0,return_index=True,return_inverse=True);w=w.reshape(-1);faces=w[inv.reshape(-1,3)];faces=faces[(faces[:,0]!=faces[:,1])&(faces[:,1]!=faces[:,2])&(faces[:,0]!=faces[:,2])]
        v,g=fs.simplify(key.astype(np.float32),faces.astype(np.int32),target_reduction=1-keep,agg=6)
        fn=np.cross(v[g[:,1]]-v[g[:,0]],v[g[:,2]]-v[g[:,0]]);vn=np.zeros_like(v,float)
        for k in range(3):np.add.at(vn,g[:,k],fn)
        vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9);d2=((v[:,None,:]-key[None,:,:])**2).sum(2).argmin(1);LP.append(v);LN.append(vn);LT.append(np.full(len(v),{23:31}.get(part,part)));LC.append(C[u][first][d2]);LI.append(g.reshape(-1)+o);o+=len(v)
    lo=[np.concatenate(LP),np.concatenate(LN),np.zeros((o,2)),np.concatenate(LT),np.concatenate(LC),np.concatenate(LI)]
    blob=b'';H={'id':name,'name':j['nodes'][j['scenes'][0]['nodes'][0]]['name'],'r':round(float(rad),4),'wheels':{k:[round(float(x),4) for x in v] for k,v in wheels.items()},'size':[round(float(x),3) for x in(P.max(0)-P.min(0))],'min':[round(float(x),3) for x in P.min(0)],'max':[round(float(x),3) for x in P.max(0)],'m':{}}
    pm=next(m for m in j['materials'] if m['name']=='Paint');q=pm['pbrMetallicRoughness'];H['metal']=q['metallicFactor'];H['rough']=q['roughnessFactor'];H['iri']=pm['extensions']['KHR_materials_iridescence']['iridescenceFactor'];c=C[PT==23];H['colour']=[round(float(x),4) for x in np.median(c[c.max(1)>.02] if (c.max(1)>.02).any() else c,axis=0)]
    for k,(p,nr,uv,pt,c,i) in(('body',body),('lo',lo),('wheel',wheel)):
        n=len(p);assert n<65536
        H['m'][k]=[n,len(i)];blob+=np.round(np.clip(p/3.2,-1,1)*32767).astype('<i2').tobytes();blob+=np.round(np.clip(uv,0,1)*65535).astype('<u2').tobytes();blob+=i.astype('<u2').tobytes()
        blob+=np.round(np.clip(nr,-1,1)*127).astype('i1').tobytes()+pt.astype('u1').tobytes()+np.round(np.sqrt(np.clip(c,0,1))*255).astype('u1').tobytes()
        if len(blob)%2:blob+=b'\0'
    h=json.dumps(H,separators=(',',':')).encode();h+=b' '*((2-(len(h)+4)%2)%2);open(f'{out}/{name}.bin','wb').write(struct.pack('<I',len(h))+h+blob);atlas.save(f'{out}/{name}.webp',quality=88,method=6)
    print(name,H['name'],H['m'],'lo tris',H['m']['lo'][1]//3,'kB',(len(blob)+len(h))//1024,os.path.getsize(f'{out}/{name}.webp')//1024,'colour',H['colour'],'size',H['size'])
