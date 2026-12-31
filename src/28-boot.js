// ===== BOOT =====
let simRng=new RNG(1);
if(typeof document!=='undefined'&&globalThis.KI_VIEW){(async()=>{
  for(const [n,f] of GEN_STEPS){f()}
  R.q=CONFIG.quality[KI_VIEW.q||'high'];S.time=14.2*60;S.wx={kind:'clear',cloud:.2,rain:0,fog:.0001,wind:3,wet:0,left:999};S.settings={};
  initRenderer(document.getElementById('view'));for(const _ of genTextures(R.q.texSize));U.uAlb.value=TEX.alb;U.uNrm.value=TEX.nrm;buildSigns();initShadows();initLights();initPipe();buildMaps(KI_VIEW.q||'high');initSky();initStreaming(R.q);for(const _ of buildRegions());initProps();initTrees();initGrass();
  globalThis.shot=(x,y,z,tx,ty,tz,h,wx)=>{if(h!==undefined)S.time=h*60;if(wx)Object.assign(S.wx,{cloud:.2,rain:0,fog:.0001,wet:0,wind:3},wx);U.uWet.value=S.wx.wet;R.camera.position.set(x,y,z);R.camera.lookAt(tx,ty,tz);R.camera.updateMatrixWorld();SKY.sea.position.set(x,0,z);SKY.dirty=true;updateSky(.016);
    while(!streamUpdate(x,z,1e9));if(ST.dirtyFar)refreshFar();for(const r of ST.regions)if(r.dirty)refreshRegion(r);refreshProps(x,z);refreshTrees(x,z);refreshDoors();R.forceShadow=true;R.frame++;U.uTime.value=10;renderFrame();return[R.drawCalls,R.tris]};
  globalThis.KI={W,S,R,ST,U,CONFIG,groundH,terrainH};PIPE.mOut.uniforms.uDbgNaN.value=5;globalThis.READY=true;
})().catch(e=>{console.error(e.stack||e);globalThis.READY='fail'})}
