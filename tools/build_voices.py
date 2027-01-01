"""Records every spoken line with Kokoro, a free open text-to-speech voice model (Apache 2.0, no account).
  python build_voices.py lines.json model_dir out_dir part parts
Lines come from voice_lines.mjs. Finished lines are skipped, so it can be stopped and started again."""
import sys,json,os,subprocess,numpy as np,onnxruntime as ort
from kokoro_onnx import Kokoro
lines,md,out,part,parts=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
D=json.load(open(lines));os.makedirs(out,exist_ok=True)
so=ort.SessionOptions();so.intra_op_num_threads=1;so.inter_op_num_threads=1
k=Kokoro.from_session(ort.InferenceSession(md+'/kokoro-v1.0.onnx',so,providers=['CPUExecutionProvider']),md+'/voices-v1.0.bin')
SPEED=dict(orrin=.88,nell=.9,vivian=.9,peg=.95,gethin=.9,tomasz=.9,lolo=.92,corwin=.94,idris=1.06,finn=1.05,sam=1.06,yuki=1.03,plq=.94,rd=1.1,m=1.02,f=1.02)
for n,x in enumerate(D['L']):
    f=f"{out}/{x['id']}.mp3"
    if n%parts!=part or os.path.exists(f):continue
    v=D['v'][x['who']];t=x['t'].lstrip('. ').replace('UNIT-9','Unit Nine').replace('£11,000','eleven thousand pounds').replace('(whispering) ','')
    if x['who']=='rd':t={'Arson.':'Arson reported.','In Lowmarsh.':'In Low Marsh.','In Highcairn.':'In High Cairn.'}.get(t,t) # clearer over a radio
    a,sr=k.create(t,voice=v,speed=SPEED.get(x['who'],.98),lang='en-gb' if v[0]=='b' else 'en-us')
    lv=np.abs(a)>.012;i=np.flatnonzero(lv);a=a[max(0,i[0]-int(.03*sr)):i[-1]+int(.12*sr)] if len(i) else a
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-af','loudnorm=I=-18:TP=-2:LRA=7,aresample=24000','-c:a','libmp3lame','-b:a','32k',f+'.tmp.mp3'],input=a.astype('float32').tobytes(),check=True);os.rename(f+'.tmp.mp3',f)
