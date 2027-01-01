# every sound file on its own: has signal, is not clipped, starts promptly
import json,subprocess,numpy as np,sys
m=json.load(open('audio/manifest.json'));dec=lambda k:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'audio/{k}.mp3','-ac','1','-f','f32le','-ar','44100','-'],capture_output=True).stdout,np.float32)
bad=[];rows=[]
for k in m['one']:
    x=dec(k);pk=np.abs(x).max();on=np.flatnonzero(np.abs(x)>pk*.1)[0]/44100;r=20*np.log10(np.sqrt(np.mean(np.sort(x**2)[-int(len(x)*.3+1):])))
    if pk<.03 or pk>.999 or (np.abs(x)>.99).mean()>.001 or on>.25 and not k.startswith(('pass','foghorn','thunder')):bad.append((k,'peak %.2f'%pk,'starts %.2fs'%on,'%.0f dB'%r))
print(len(m['one']),'checked; to look at:',bad)
