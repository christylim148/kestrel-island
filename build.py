#!/usr/bin/env python3
"""Joins src/*.js into the single index.html. Not needed to play the game."""
import glob,re,sys
files=sorted(glob.glob('src/[0-9]*.js'))
js='\n'.join(open(f).read().rstrip('\n') for f in files)
head=open('src/head.html').read() if glob.glob('src/head.html') else ''
names=re.findall(r'^// ===== (.+?) =====$',js,re.M)
idx='// Index: '+', '.join(names)
imp=open('src/imports.js').read().rstrip('\n') if glob.glob('src/imports.js') else ''
if head:
    css=open('src/style.css').read();body=open('src/body.html').read()
    out=head.replace('/*__STYLE__*/',css).replace('<!--__BODY__-->',body).replace('/*__SCRIPT__*/',idx+'\n'+imp+'\n'+js)
    open('index.html','w').write(out)
ex='S,BIZ,setupWork,newPopulation,newEconomy,freshState,simInit,runSoak,CONFIG,W,R,GEN_STEPS,terrainH,groundH,route,nearNode,routeLen,RNG,hyp,navInit,coastAt'
open('test/bundle.mjs','w').write(imp.replace("'three/addons/","'three/examples/jsm/")+'\n'+js+'\nexport {'+ex+'};\nexport const ev=s=>eval(s);\n')
print(len(js.splitlines()),'lines',len(js)//1024,'KB',len(files),'files')

# which blocks of residents have written stories
import json,glob,os
def _ids(f):
    L=json.load(open(f));I=[x['id'] for x in L];return [min(I),max(I),os.path.basename(f)[:2]]
if os.path.isdir('stories'):json.dump([_ids(f) for f in sorted(glob.glob('stories/done/[0-9][0-9].json'))],open('stories/index.json','w'))
