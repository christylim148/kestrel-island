"""Turns Microsoft Rocketbox avatars (MIT) into the game's own people files.
  node tools/fbx_dump.mjs avatar.fbx x/Name        for each avatar, then
  python3 tools/bake_people.py <folder of avatars> <folder of dumps> people Name [Name ...]
  node tools/people_lods.mjs people
Writes people/<id>.bin (three detail levels on the game's 27 bones), -l.webp (street), -h.webp (close) and -n.webp (normal and gloss)."""
import json,os,re,sys,glob
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
STD={19:(.915,0),20:(.500,.006),21:(.086,-.014),22:(.026,.112)}
ARMD=np.array([.642,-.7667,0]);ARMD/=np.linalg.norm(ARMD)
NAMES=dict(Pelvis=0,Spine=1,Spine1=2,Spine2=2,Neck=3,Head=4,LEye=6,REye=7,LEyeBlinkTop=8,REyeBlinkTop=8)
JAW=('MJaw','MBottomLip','LMouthBottom','RMouthBottom','MTongue')
def mybone(n):
    k=re.sub(r'^Bip\d+_?','',n)
    if k in NAMES:return NAMES[k]
    if k in JAW:return 5
    m=re.match(r'([LR])_(\w+)$',k)
    if m:
        R=m[1]=='R';b=m[2];t=dict(Clavicle=9,UpperArm=10,Forearm=11,Hand=12,Thigh=19,Calf=20,Foot=21,Toe0=22)
        if b in t:return t[b]+((5 if t[b]<19 else 4) if R else 0)
        if b.startswith('Finger0'):return 17 if R else 12
        if b.startswith('Finger'):return 18 if R else 13
    return 4 if k and k!='Footsteps' else 0
def rb(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+a@b+1e-9)
def roll(x,a):K=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def skeleton(bones):
    """joint places on the game's skeleton, and for every bone the matrix that carries the model there"""
    J={re.sub(r'^Bip\d+_?','',k):np.array(v['p'])/100 for k,v in bones.items()};S=.915/J['L_Thigh'][1];P=np.zeros((27,3));T=[None]*27
    def put(b,k):P[b]=J[k]*S
    P[0]=[0,.95,0];put(1,'Spine');P[2]=(J['Spine1']*.6+J['Spine2']*.4)*S;put(3,'Neck');put(4,'Head');put(5,'MJaw');put(6,'LEye');put(7,'REye');P[8]=[0,P[6][1],P[6][2]]
    I=S*np.eye(3)
    for b in range(9):T[b]=(I,np.zeros(3))
    for q,s in((0,'L'),(5,'R')):
        g=1 if s=='L' else -1;D=ARMD*[g,1,1];sh,el,wr=J[s+'_UpperArm'],J[s+'_Forearm'],J[s+'_Hand'];put(9+q,s+'_Clavicle');put(10+q,s+'_UpperArm');T[9+q]=(I,np.zeros(3))
        P[11+q]=P[10+q]+D*np.linalg.norm(el-sh)*S;P[12+q]=P[11+q]+D*np.linalg.norm(wr-el)*S
        R1=rb(el-sh,D);R2=rb(wr-el,D);fg=(J[s+'_Finger2']+J[s+'_Finger3'])/2;R3=rb(fg-wr,D)
        k=R3@(J[s+'_Finger1']-J[s+'_Finger4']);k=k-D*(k@D);k/=np.linalg.norm(k);w=np.array([-.25*g,0,1.]);w=w-D*(w@D);w/=np.linalg.norm(w);a=np.arctan2(np.cross(k,w)@D,k@w)
        for b,M,o in((10,R1,sh),(11,roll(D,a*.5)@R2,el),(12,roll(D,a)@R3,wr)):M=S*M;T[b+q]=(M,P[b+q]-M@o)
        T[13+q]=T[12+q];f=T[12+q][0]@fg+T[12+q][1];P[13+q]=f
    for q,s in((0,'L'),(4,'R')):
        K=[J[s+'_'+n]*S for n in('Thigh','Calf','Foot','Toe0')]
        for b in(19,20,21,22):P[b+q]=[K[b-19][0],*STD[b]]
        for b in(19,20):
            a,c=K[b-19]/S,K[b-18]/S;d0=c-a;d1=P[b+q+1]-P[b+q];R=rb(d0,d1);u=d1/np.linalg.norm(d1);z=np.linalg.norm(d1)/np.linalg.norm(d0);M=(I+(z-S)*np.outer(u,u))@R;T[b+q]=(M,P[b+q]-M@a)
        T[21+q]=T[22+q]=(I,P[21+q]-I@(K[2]/S))
    return P,np.stack([t[0] for t in T]),np.stack([t[1] for t in T]),S
def weld(P,N,U,W,I):
    k=np.concatenate([np.round(P*1e4),np.round(N*50),np.round(U*4096)],1).astype(np.int64);_,f,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);return P[f],N[f],U[f],W[f],inv.reshape(-1)[I]
def compact(P,N,U,W,I):u,inv=np.unique(I,return_inverse=True);return P[u],N[u],U[u],W[u],inv.reshape(-1,3)
SKIP=('machinegun','shotgun','pistol','flashlight')
def kindof(n):return re.sub(r'^[a-z]+\d+_([A-Z]_)?','',n).replace('equpiment','equipment')
SLIM=np.array([.86,1,.90]) # a uniform cut for a man, taken in for a woman's frame
def bake(name,src,dump,out):
    full=name;name,_,ref=name.partition('@') # Police_Male_07@Female_Adult_01: that uniform on her frame
    d=json.load(open(f'{dump}/{name}.json'));B=open(f'{dump}/{name}.bin','rb').read();m=max(d['meshes'],key=lambda q:q['n']);ar=lambda k,c:np.frombuffer(B,'f4',m[k][1],m[k][0]).reshape(-1,c).astype('f8')
    P,N,U,SI,SW=ar('P',3)/100,ar('N',3),ar('U',2),ar('SI',4).astype(int),ar('SW',4);J,Ms,Os,S=skeleton(d['bones']);mp=np.array([mybone(b) for b in m['bones']]);W=np.zeros((len(P),27))
    for c in range(4):np.add.at(W,(np.arange(len(P)),mp[SI[:,c]]),SW[:,c])
    W/=np.maximum(W.sum(1,keepdims=True),1e-9);hand=W[:,[12,13,17,18]].sum(1);ck=np.array([('Cheek' in b) for b in m['bones']]);cheek=(ck[SI]*SW).sum(1)
    M=np.einsum('ij,jkl->ikl',W,Ms);P=np.einsum('ikl,il->ik',M,P)+W@Os;N=np.einsum('ikl,il->ik',M,N);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    if ref:
        K=skeleton(json.load(open(f'{dump}/{ref}.json'))['bones'])[0];Z=np.zeros((27,3,3));Q=np.zeros((27,3))
        for b in range(27):
            c=b if b<19 else 19;z=np.diag(SLIM)
            if b in(10,11,15,16):a=(J[b+1]-J[b]);l=np.linalg.norm(a);a=a/l;k=np.linalg.norm(K[b+1]-K[b])/l;z=.88*np.eye(3)+(k-.88)*np.outer(a,a)
            elif b in(12,13,17,18):z=.90*np.eye(3)
            elif b>=19:z=np.diag([.90,1,.90])
            Z[b]=z;q={13:12,18:17,22:21,26:25,2:3,1:1,0:0}.get(b,b);tgt=K[q].copy() if b>2 else np.array([0,K[1][1]+(K[3][1]-K[1][1])*((J[2][1]-J[1][1])/(J[3][1]-J[1][1])),K[2][2]]) if b==2 else K[b]
            o=J[b] if b in(1,2) else J[q];Z[b]=z;Q[b]=(tgt if b in(1,2) else K[q] if q not in(19,23) else [K[q][0],*J[q][1:]])-z@o
        # the torso, neck and collar move as one piece, so linings stay inside
        y0,y1=J[1][1],J[3][1];ky=(K[3][1]-K[1][1])/(y1-y0);A=np.diag([SLIM[0],ky,SLIM[2]]);zz=lambda q:q[3][2]-q[1][2];A[2,1]=(zz(K)-SLIM[2]*zz(J))/(y1-y0);off=K[1]-A@J[1]
        for b in(1,2,3,4,5,6,7,8,9,14):Z[b]=A;Q[b]=off
        P=np.einsum('ij,jkl,il->ik',W,Z,P)+W@Q;N=np.einsum('ij,jkl,il->ik',W,np.linalg.inv(Z).transpose(0,2,1),N);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);J=K
    tex=glob.glob(f'{src}/*/{name}/Textures/*.tga');find=lambda k,t:next((f for f in sorted(tex,key=len) if re.fullmatch(f'{k}_{t}(_[a-z]+)?',kindof(os.path.basename(f)[:-4]))),None)
    nt=len(P)//3;mk=np.empty(nt,object)
    for g in m['groups'] or [dict(start=0,count=len(P),materialIndex=0)]:mk[g['start']//3:(g['start']+g['count'])//3]=kindof(m['mats'][g['materialIndex']]['name'])
    kinds=[k for k in sorted(set(mk)) if not any(s in k for s in SKIP) and (find(k,'color') or find(k+'_opacity','color'))];extra=[k for k in kinds if k not in('body','head')]
    AW,AH=2048,1024+(512 if extra else 0);tile={'head':(0,0,1024),'body':(1024,0,1024)}
    for i,k in enumerate(extra[:4]):tile[k]=(512*i,1024,512)
    hi=Image.new('RGBA',(AW,AH),(40,40,40,255));nm=Image.new('RGB',(AW,AH),(128,128,60));arr={}
    for k,(x,y,s) in tile.items():
        im=Image.open(find(k,'color') or find(k+'_opacity','color')).convert('RGBA')
        if k!='opacity' and not (k in('glasses',) or 'opacity' in k):im.putalpha(255)
        im=im.resize((s,s),Image.LANCZOS);hi.paste(im,(x,y));arr[k]=np.asarray(im.convert('RGB'),float)
        n=find(k,'normal');g=find(k,'specular');n=Image.open(n).convert('RGB').resize((s,s),Image.LANCZOS) if n else Image.new('RGB',(s,s),(128,128,255));g=Image.open(g).convert('L').resize((s,s),Image.LANCZOS) if g else Image.new('L',(s,s),60);r,gg,_=n.split();nm.paste(Image.merge('RGB',(r,gg,g)),(x,y))
    keep=np.array([k in tile for k in mk]);tri=np.arange(len(P)).reshape(-1,3);col=np.zeros((len(P),3));A=np.zeros((len(P),2));mv=np.repeat(mk,3)
    for k,(x,y,s) in tile.items():
        i=np.where(mv==k)[0];u=np.clip(U[i],.002,.998);A[i,0]=(x+u[:,0]*s)/AW;A[i,1]=(y+(1-u[:,1])*s)/AH;col[i]=arr[k][np.minimum(((1-u[:,1])*s).astype(int),s-1),np.minimum((u[:,0]*s).astype(int),s-1)]
    med=lambda w:[int(x) for x in np.median(col[w],0)] if w.any() else None
    skin=med((cheek>.4)&(mv=='head'));hands=med((hand>.9)&np.isin(mv,['body','head']))
    def cloth(y0,y1):
        w=(mv=='body')&(P[:,1]>y0)&(P[:,1]<y1)&(W[:,[1,2,19,20,23,24]].sum(1)>.6)
        if w.sum()<30:return None
        c=col[w];q=(c//24).astype(int);u,i,n=np.unique(q,axis=0,return_inverse=True,return_counts=True);b=i.reshape(-1)==np.argmax(n);return [int(x) for x in np.median(c[b],0)]
    cy=P[tri,1].mean(1);hd=W[:,3:9].sum(1)[tri].mean(1);isH=keep&(((mk=='head')&(cy>J[3][1]-.19)&(np.abs(P[tri,0]).max(1)<.15)&(W[:,[10,11,15,16]].sum(1)[tri].max(1)<.35))|((mk!='body')&(mk!='head')&(hd>.5)));isB=keep&~isH;card=np.array(['opacity' in k for k in mk])
    parts={};blob=[];off=0;H0=float(P[keep.repeat(3),1].max())
    for nmz,sel in(('b',isB),('h',isH)):
        # solid triangles first, then hair cards; people_lods.mjs adds the lighter versions
        p,n,u,w,t=compact(*weld(P,N,A,W,tri[np.concatenate([np.where(sel&~card)[0],np.where(sel&card)[0]])]));ix=np.argsort(-w,1)[:,:4];wt=np.take_along_axis(w,ix,1);wt/=wt.sum(1,keepdims=True);wq=np.round(wt*255).astype(int);wq[:,0]+=255-wq.sum(1)
        n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);v=np.zeros(len(p),dtype=[('p','<u2',4),('n','i1',4),('u','<u2',2),('b','u1',4),('w','u1',4)]);v['p'][:,:3]=np.round((p+1.2)/3.6*65535);v['n'][:,:3]=np.round(n*127);v['u']=np.round(np.clip(u,0,1)*65535);v['b']=ix;v['w']=wq
        a=v.tobytes();b=t.astype('<u2').tobytes();b+=b'\0'*(-len(b)%4);parts[nmz]=[off,len(p),off+len(a),t.size,int((sel&card).sum())*3];blob+=[a,b];off+=len(a)+len(b)
    hdr=json.dumps(dict(p=parts,ah=AH,x=extra),separators=(',',':')).encode();hdr+=b' '*(-len(hdr)%4);id=name.lower().replace('_','-')+('-f' if ref else '');os.makedirs(out,exist_ok=True);open(f'{out}/{id}.raw','wb').write(np.uint32(len(hdr)).tobytes()+hdr+b''.join(blob))
    hi.save(f'{out}/{id}-h.webp',quality=82,method=5);hi.resize((1024,AH//2),Image.LANCZOS).save(f'{out}/{id}-l.webp',quality=78,method=5);nm.resize((1024,AH//2),Image.LANCZOS).save(f'{out}/{id}-n.webp',quality=80,method=5)
    info=dict(id=id,h=round(H0,3),skin=skin,hands=hands,top=cloth(1.12,1.40),bot=cloth(.35,.80),ex=extra,sk=np.round(J,4).tolist());json.dump(info,open(f'{out}/{id}.json','w'));print(id,info['top'],info['bot'],info['skin'],info['hands'],extra,sum(os.path.getsize(f) for f in glob.glob(f'{out}/{id}[.-]*'))//1024,'KB',flush=True)
if __name__=='__main__':
    for n in sys.argv[4:]:bake(n,*sys.argv[1:4])
