"""Writes src/12a-cast.js from the baked people: python3 tools/make_cast.py <bake folder>"""
import json,glob,sys,struct
hx=lambda c:'#%02x%02x%02x'%tuple(c) if c else None
def low(f): # how far the soles hang below the floor line, in metres
    b=open(f,'rb').read();n=struct.unpack('<I',b[:4])[0];o,nv=json.loads(b[4:4+n])['p']['b'][:2];o+=4+n;v=[(struct.unpack_from('<H',b,o+i*24+2)[0]/65535*3.6-1.2,struct.unpack_from('b',b,o+i*24+9)[0]) for i in range(nv)];s=sorted(y for y,n in v if n<-80 and y<.06);return round(s[len(s)//2]+.010,3) if s else 0
D={};S={}
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    j=json.load(open(f));sk=j['sk'];n=j['id'];kind='k'+n.split('-child-')[0][0]+n[-1] if '-child-' in n else 'm' if sk[10][0]>.19 else 'f'
    S.setdefault(kind,{'P':[[round(v,4) for v in p] for p in sk],'h':0});S[kind]['h']=max(S[kind]['h'],0);D[n]=[kind,1536 if j['ex'] else 1024,hx(j['top']),hx(j['bot']),hx(j['skin']) or '#c89678',hx(j['hands'] or j['skin']) or '#c08a6c',low(f[:-5]+'.bin')];S[kind].setdefault('hs',[]).append(j['h'])
for k in S:h=sorted(S[k].pop('hs'));S[k]['h']=h[len(h)//2]
open('src/12a-cast.js','w').write('// ===== CAST =====\n// Written by tools/make_cast.py from the baked people: skeleton, texture height, main colours of top and bottom, skin of face and hands, sole height.\n// People: Microsoft Rocketbox, MIT licence. See CREDITS-PEOPLE.md\nconst SKEL='+json.dumps(S,separators=(',',':'))+';\nfor(const k in SKEL){const s=SKEL[k];s.R=s.P.map((p,i)=>BPAR[i]<0?p:[p[0]-s.P[BPAR[i]][0],p[1]-s.P[BPAR[i]][1],p[2]-s.P[BPAR[i]][2]])}\nconst CASTD='+json.dumps(D,separators=(',',':'))+';\n');print(len(D),{k:(S[k]['h'],S[k]['P'][10]) for k in S})
