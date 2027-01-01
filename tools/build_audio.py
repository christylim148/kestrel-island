"""Cuts, cleans, levels and loops the recorded sounds the game uses, and writes CREDITS-AUDIO.md.
Nothing here generates sound: every output is a recording or a composed track.
Usage: python3 tools/build_audio.py <folder with dl/, src/, mus/, fsd/>   (needs numpy, scipy, ffmpeg)"""
import sys,os,json,subprocess,tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt,resample_poly
SRC=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','audio');SR=44100
META=SRC+'/src/Meta-open-sound/corpora/oculus-audio-pack/ogg/'
KEN=SRC+'/src/kenney-audio-assets/Audio (295 files)/'
INFO={}
for s in('dev','eval'):INFO.update(json.load(open(f'{SRC}/fsd/FSD50K.metadata/{s}_clips_info_FSD50K.json')))
USED={};CACHE={}
def load(ref):
    if ref in CACHE:return CACHE[ref]
    kind,name=ref.split(':',1);p={'m':META+name+'.ogg','k':KEN+name+'.ogg','f':f'{SRC}/dl/{name}.wav'}[kind]
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-ar',str(SR),'-c:a','pcm_f32le',t.name],check=True);x=wavfile.read(t.name)[1].astype(np.float64)
    CACHE[ref]=x if x.ndim==2 else x[:,None];return CACHE[ref]
def filt(x,hp=0,lp=0):
    if hp:x=sosfiltfilt(butter(4,hp,'high',fs=SR,output='sos'),x,axis=0)
    if lp:x=sosfiltfilt(butter(4,lp,'low',fs=SR,output='sos'),x,axis=0)
    return x
def rms(x):
    n=int(SR*.05);m=(x**2).mean(1);e=np.array([m[i:i+n].mean() for i in range(0,max(1,len(m)-n),n)]);return np.sqrt(np.percentile(e,90))+1e-9
def level(x,db):                       # match loudness, never above -1 dB peak
    x=x*10**(db/20)/rms(x);pk=np.abs(x).max();return x*min(1,.89/pk)
def save(name,x,rate):
    os.makedirs(OUT,exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        wavfile.write(t.name,SR,x.astype(np.float32) if x.shape[1]>1 else x[:,0].astype(np.float32));subprocess.run(['ffmpeg','-v','error','-y','-i',t.name,'-map_metadata','-1','-c:a','libmp3lame','-b:a',rate,f'{OUT}/{name}.mp3'],check=True)
def one(name,ref,a=0,b=None,db=-16,fi=.002,fo=.03,hp=0,lp=0,trim=True):
    x=load(ref)[int(a*SR):int(b*SR) if b else None];x=filt(x.mean(1)[:,None],hp,lp)
    if trim:
        m=np.abs(x[:,0]);k=np.flatnonzero(m>m.max()*.02)
        if len(k):x=x[max(0,k[0]-int(.003*SR)):min(len(x),k[-1]+int(.05*SR))]
    x=x.copy();n=min(len(x)//2,int(fi*SR));x[:n]*=np.linspace(0,1,n)[:,None];n=min(len(x)//2,int(fo*SR));x[-n:]*=np.linspace(1,0,n)[:,None]**2
    save(name,level(x,db),'160k');USED.setdefault(ref,[]).append(name);MAN['one'][name]=round(len(x)/SR,3)
PAD=.12
def loop(name,ref,a=0,b=None,db=-20,xf=.6,hp=0,lp=0,stereo=True,cycles=False):
    """equal-power crossfade of the end into the start, then a wrapped margin each side so the MP3's own padding never falls inside the loop"""
    x=load(ref);x=x if stereo and x.shape[1]>1 else x.mean(1)[:,None];x=filt(x,hp,lp)[int(a*SR):int(b*SR) if b else None];n=int(min(xf,len(x)/SR*.3)*SR)
    if cycles:                         # cut a whole number of siren sweeps: same pitch and same direction as the start
        w=int(.09*SR);spec=lambda k:np.log(np.abs(np.fft.rfft(np.concatenate([x[k+q*w:k+q*w+w,0]*np.hanning(w) for q in range(4)]).reshape(4,w),axis=1))[:,20:400]+1e-3);h=spec(0);lo=int(cycles[0]*SR);hi=min(int(cycles[1]*SR),len(x)-4*w-n-1)
        best=min(range(lo,hi,220),key=lambda k:((spec(k)-h)**2).sum());x=x[:best+n]
    t=np.linspace(0,1,n)[:,None];y=x[:len(x)-n].copy();y[:n]=x[:n]*np.sqrt(t)+x[-n:]*np.sqrt(1-t) if not cycles else x[:n]*t+x[-n:]*(1-t)
    y=level(y,db);p=int(PAD*SR);save(name,np.concatenate([y[-p:],y,y[:p*2]]),'192k');USED.setdefault(ref,[]).append(name);MAN['loop'][name]=[PAD,round(len(y)/SR,4)]
MAN={'one':{},'loop':{}}
# ---- footsteps: five real takes for each surface and pace ----
for s,k in(('grass','Grass'),('stone','Concrete'),('dirt','Dirt'),('wood','Wood'),('metal','Metal')):
    for g in('Walk','Run'):
        for i in range(1,6):one(f'step_{s}_{g.lower()}{i}',f'm:FEETHmn_Shoe{k}{g}_OS_0{i}',db=-22 if g=='Walk' else -19)
    for i in(1,2):one(f'land_{s}{i}',f'm:FEETHmn_Shoe{k}Land_OS_0{i}',db=-18)
# ---- hands, doors, interface ----
for i in range(1,5):one(f'punch{i}',f'm:FGHTImpt_PunchRegular_OS_0{i}',db=-14)
for i in range(1,4):one(f'swing{i}',f'm:WHSH_WhooshMedium_OS_0{i}',db=-22)
one('door1','m:DOORHdwr_OfficeDoorKnob_OS_01',db=-20);one('door2','m:DOORWood_FrontDoorOpen_OS_01',db=-20);one('knock','m:DOORKnck_OfficeDoorKnock_OS_01',db=-16)
one('car_open','m:VEHDoor_CarDoorOpen_OS_01',db=-18);one('car_close','m:VEHDoor_CarDoorClose_OS_01',db=-16)
one('click1','m:MECHSwtch_SwitchSmallOn_OS_01',db=-22);one('click2','m:MECHSwtch_SwitchSmallOff_OS_01',db=-22)
one('ui','k:UI sounds (50 sounds)/click1',db=-26);one('ok','m:UIClick_CasualMusicalConfirm_OS_01',db=-22);one('no','m:UIAlert_WoodError_OS_01',db=-22)
one('pay','k:RPG sounds (50 sounds)/handleCoins2',db=-20);one('win','m:MUSCStngr_VictoryPiano_OS_01',db=-20);one('lose','m:MUSCStngr_LossPiano_OS_01',db=-22)
one('search','m:CLOTHMvmt_MovementWithGear_OS_01',db=-22);one('page','m:PAPRHndl_BookPageTurns_OS_01',db=-24);one('type','m:UIClick_KeyboardTyping_OS_01',0,1.6,db=-26)
# ---- police kit ----
one('cuff1','f:386206',0,.62,db=-18,hp=250);one('cuff2','f:386204',0,.25,db=-18,hp=250)
one('gun1','f:255272',.55,4.6,db=-15,fo=1.2,hp=35);one('gun2','f:255272',7.05,11,db=-15,fo=1.2,hp=35);one('gun_in1','f:320135',.55,1.9,db=-14,fo=.4);one('gun_in2','f:320135',3.85,5.1,db=-14,fo=.4)
for i in(1,2,3):one(f'shell{i}',f'm:BLLTShel_ShellCasingConcrete_OS_0{i}',db=-26)
one('beanbag','f:151065',0,1.2,db=-16,lp=2600,fo=.4);one('taser','f:396240',.12,1.25,db=-18,hp=300,fo=.1);one('spray','f:182359',8.2,9.3,db=-22,hp=500,fi=.03,fo=.25,trim=False)
one('blast','f:251759',0,3,db=-13,fo=.8);one('whistle','f:28165',19.3,20.9,db=-20,hp=2600,lp=5600,fi=.03,fo=.1,trim=False)
one('ring','f:79440',.75,5.2,db=-20,fo=1.2);one('pickup','f:94175',.6,1.2,db=-20);one('hangup','f:94175',10.3,11,db=-20)
one('radio_on','m:MECHSwtch_SwitchSmallOn_OS_02',db=-24);one('radio_off','m:MECHSwtch_SwitchSmallOff_OS_02',db=-24);one('radio_hiss','f:113341',12,12.55,db=-30,hp=700,lp=3400,fi=.02,fo=.05,trim=False)
# ---- voices: real people ----
for i in(1,2,3):one(f'hurt_m{i}',f'm:VOXMale_Male01Hurt_OS_0{i}',db=-18);one(f'hurt_f{i}',f'm:VOXFem_Female01Hurt_OS_0{i}',db=-18);one(f'hurt_n{i}',f'm:VOXMale_Male02Hurt_OS_0{i}',db=-18)
one('scream_f','m:VOXScrm_FemaleScream_OS_01',db=-20);one('scream_m','m:VOXScrm_MaleScream_OS_01',db=-20)
# ---- crashes, glass, water, sky ----
one('crash1','f:346299',3.55,7.1,db=-13,fo=.9,hp=30);one('crash2','f:346300',3.55,6.4,db=-14,fo=.7,hp=30);one('bump1','m:METLImpt_MetalHitSurface_OS_01',db=-17);one('bump2','m:METLImpt_MetalHitSurface_OS_03',db=-17)
one('glass1','f:320128',.3,2.3,db=-17,fo=.3);one('glass2','f:320128',7.1,9.1,db=-17,fo=.3);one('glass3','f:320128',11.4,13.6,db=-17,fo=.3)
one('splash1','f:398032',db=-20);one('splash2','f:93082',0,1.5,db=-20)
one('thunder1','f:347816',.4,13,db=-13,fo=4);one('thunder2','f:158984',1.3,12,db=-14,fo=3,hp=28);one('thunder3','f:158989',2,13,db=-16,fo=3,hp=28)
for i,(a,b) in enumerate(((1.4,3.3),(3.5,5.6),(9.6,11.6),(12.0,14.2)),1):one(f'bird{i}','f:434024',a,b,db=-26,hp=1200,fi=.02,fo=.1)
one('bird5','f:164483',1.7,4,db=-26,hp=1200);one('bird6','m:AMBForst_ForestBirds_OS_01',db=-26);one('bird7','m:AMBForst_ForestBirds_OS_03',db=-26)
for i,(a,b) in enumerate(((2.5,4.6),(11,14.2),(15.3,18.4)),1):one(f'gull{i}','f:331685',a,b,db=-26,hp=800,fi=.15,fo=.4,trim=False)
one('dog1','m:ANMLDog_DogBark_OS_01',db=-20);one('dog2','m:ANMLDog_DogBark_OS_02',db=-20);one('foghorn','f:325542',0,8,db=-22,fo=2)
# ---- vehicles ----
one('horn1','f:331540',4.05,5.05,db=-17);one('horn2','f:331540',1.65,2.3,db=-17);one('horn3','f:255699',2.4,3.4,db=-17);one('car_start','f:401558',db=-18,fo=.3)
one('skid1','f:425861',5.95,8.1,db=-17,fo=.2,hp=250);one('skid2','f:71740',3,5.75,db=-18,fo=.2,hp=250);one('trunk','m:VEHDoor_CarTrunkClose_OS_01',db=-17)
one('pass1','f:425505',5.2,13,db=-18,fi=1,fo=3,trim=False);one('pass2','f:425868',1.6,9,db=-18,fi=1,fo=3,trim=False);one('pass3','f:425504',0,18,db=-20,fi=1,fo=3,trim=False)
loop('eng_idle','m:VEHCar_CarEngineSlow_LOOP_01',db=-20,xf=.25,stereo=False);loop('eng_mid','f:401555',.1,2.7,db=-20,xf=.5,stereo=False);loop('eng_high','m:VEHCar_CarEngineHigh_LOOP_01',db=-20,xf=.25,stereo=False)
loop('eng_bike','f:432304',.3,10.4,db=-20,xf=.5,stereo=False);loop('eng_boat','f:379915',2,11.8,db=-20,xf=.8,stereo=False);loop('heli','f:181071',.3,21.5,db=-18,xf=1.5)
loop('tyres','f:404975',12,24,db=-22,xf=1.2);loop('skid','f:71739',4.5,13.8,db=-19,xf=.9,hp=350,stereo=False)
loop('siren_wail','f:159753',4.45,14.3,db=-18,xf=.05,hp=250,stereo=False,cycles=(8.9,9.8));loop('siren_yelp','f:159743',1.35,6.95,db=-18,xf=.02,hp=250,stereo=False,cycles=(4.4,5.4));loop('siren_amb','f:421017',6.9,19.2,db=-19,xf=.2,hp=600,lp=5500,stereo=False,cycles=(5,6.4))
# ---- places and weather ----
loop('city','m:AMBUrbn_CityEuroDaytime_LOOP_01',0,42,db=-24);loop('night','m:AMBForst_Night_LOOP_01',0,30,db=-28);loop('country','m:AMBForst_Forest_LOOP_01',0,34,db=-28);loop('wind','m:WINDVege_LightWindTreesBirds_LOOP_01',0,34,db=-26);loop('gale','f:411846',.2,9.9,db=-22,xf=2)
loop('sea','m:WATRWave_OceanWaves_LOOP_01',0,34,db=-22);loop('rain','m:RAIN_CityRain_LOOP_01',0,30,db=-22);loop('rain_in','m:RAINInt_ForestCabinRain_LOOP_01',0,30,db=-24);loop('room','m:AMBHome_RoomTone_LOOP_01',0,20,db=-34);loop('people','m:CRWDConv_Restaurant_LOOP_01',0,34,db=-24)
loop('works','m:AMBInd_RoomToneMachineRoom_LOOP_01',0,20,db=-28);loop('swim','m:WATRLap_WaterLapping_LOOP_01',0,20,db=-24)
# ---- music: the composer's own files, copied untouched ----
MUS={'calm':['Clean Soul','Almost New'],'chase':['Hot Pursuit','Rynos Theme'],'case':['Spy Glass','Deadly Roulette'],'siege':['Drums of the Deep','Crypto']};MAN['music']={}
for m,L in MUS.items():
    MAN['music'][m]=[]
    for t in L:f='music_'+t.replace(' ','_');subprocess.run(['cp',f'{SRC}/mus/{t.replace(" ","_")}.mp3',f'{OUT}/{f}.mp3'],check=True);MAN['music'][m].append(f)
MAN['credits']={'music':[t for L2 in MUS.values() for t in L2],'people':sorted({INFO[r[2:]]['uploader'] for r in USED if r[0]=='f'},key=str.lower)}
json.dump(MAN,open(OUT+'/manifest.json','w'),indent=0)
# ---- credits ----
L=['# Sound credits','','Every sound in the game is a recording or a composed track. None is generated by code. Clips were cut, levelled, filtered and looped for the game.','',
'## Music','','Composed by Kevin MacLeod (https://incompetech.com), licensed under Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/):','']+[f'- "{t}"' for L2 in MUS.values() for t in L2]+['',
'## Sound effects, studio library','','"Oculus Audio Pack 01" by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/), licensed under CC BY 4.0. Files renamed to the UCS naming convention; OGG previews transcoded from the original WAVs. Changes: cut, levelled and re-encoded.','',
'Kenney (https://kenney.nl), CC0 1.0.','','## Field recordings','','From the FSD50K collection (https://zenodo.org/records/4060432), made by the contributors below on Freesound.','','| Recording | Recordist | Licence | Used for |','|---|---|---|---|']
for r in sorted(USED,key=lambda r:r):
    if r[0]!='f':continue
    i=r[2:];v=INFO[i];L.append(f"| [{v['title'].replace('|','/')}](https://freesound.org/s/{i}/) | {v['uploader']} | [{'CC0 1.0' if 'zero' in v['license'] else 'CC BY '+('4.0' if '4.0' in v['license'] else '3.0')}]({v['license']}) | {', '.join(USED[r])} |")
open(OUT+'/../CREDITS-AUDIO.md','w').write('\n'.join(L)+'\n')
print(len(MAN['one']),'one-shots',len(MAN['loop']),'loops')
