"""Listens to every recorded line with a speech recogniser and compares it with the script.
  python check_voices.py lines.json voice_dir part parts"""
import sys,json,re,difflib,os,subprocess,numpy as np
from faster_whisper import WhisperModel
D=json.load(open(sys.argv[1]));d=sys.argv[2];part,parts=int(sys.argv[3]),int(sys.argv[4]);M=WhisperModel('base.en',device='cpu',compute_type='int8',cpu_threads=1)
W='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split();T='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def num(n):
    n=int(n)
    if n<20:return W[n]
    if n<100:return T[n//10]+(' '+W[n%10] if n%10 else '')
    if 1100<=n<2000:return num(n//100)+' '+(num(n%100) if n%100 else 'hundred')
    if n<1000:return W[n//100]+' hundred'+(' and '+num(n%100) if n%100 else '')
    return num(n//1000)+' thousand'+(' '+num(n%1000) if n%1000 else '')
def norm(t):
    t=t.lower().replace('£','').replace(',','');t=re.sub(r'(\d+)',lambda m:' '+num(m[1])+' ',t);return re.sub(r'[^a-z]+','',t)
bad=0;n=0
for i,x in enumerate(D['L']):
    if i%parts!=part:continue
    f=f"{d}/{x['id']}.mp3"
    if not os.path.exists(f):print('MISSING',x['t']);bad+=1;continue
    s,_=M.transcribe(np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True,check=True).stdout,np.float32),beam_size=1,language='en');h=' '.join(q.text for q in s);n+=1;r=difflib.SequenceMatcher(None,norm(x['t']),norm(h),autojunk=False).ratio()
    if r<.82:bad+=1;print(f"{r:.2f} {x['id']} {x['who']} | {x['t']} | heard: {h.strip()}")
print('checked',n,'doubtful',bad)
