// ===== INPUT =====
// One place for keys, mouse, touch. IN holds the live state; actions arrive through press(name) and hold flags.
const IN={keys:new Set(),mx:0,my:0,lx:0,ly:0,sprint:false,fire:false,aim:false,gas:0,brake:0,hb:false,touch:false,hybrid:false,locked:false,stick:null,look:null,pads:new Map(),held:{}};
const KEYMAP={KeyE:'use',KeyQ:'talk',KeyR:'radio',KeyT:'phone',KeyM:'map',KeyJ:'cases',KeyC:'crouch',KeyV:'camera',KeyF:'siren',KeyG:'lights',Tab:'wheel',Escape:'pause',Space:'jump',KeyH:'horn',KeyN:'speed',F3:'debug',KeyX:'putaway',KeyL:'torch',KeyZ:'geardown',KeyK:'skipdrive'};
function releaseAllInputs(){ // the only way input state is ever cleared, called on every interruption
  IN.keys.clear();IN.mx=IN.my=IN.lx=IN.ly=0;IN.sprint=IN.fire=IN.hb=false;if(!S.settings||!S.settings.aimToggle||!IN.touch)IN.aim=false;IN.gas=IN.brake=0;IN.px=IN.py=IN.pg=IN.pb=0;IN.phb=IN.psp=false;IN.held={};
  if(IN.stick){const el=IN.stick.el;try{el.releasePointerCapture(IN.stick.id)}catch(e){}IN.stick=null}if(IN.look){IN.look=null}
  for(const [id,p] of IN.pads){try{p.el.releasePointerCapture(id)}catch(e){}p.el.classList.remove('on')}IN.pads.clear();
  if(typeof document!=='undefined'){const k=document.getElementById('knob');if(k)k.style.transform='translate(-50%,-50%)';for(const e of document.querySelectorAll('.pad.on'))e.classList.remove('on')}
  IN.rel=(IN.rel||0)+1}
const uiOpen=()=>!!R.screen;
function press(n){BUS.emit('press',n)}
function setTouchMode(t){if(IN.touch===t)return;IN.touch=t;document.body.classList.toggle('touch',t);if(!t)document.body.classList.remove('hybrid')}
function initInput(){
  const cv=document.getElementById('view'),stick=document.getElementById('stick'),knob=document.getElementById('knob');
  addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&e.code!=='Escape')return;const a=KEYMAP[e.code];if(a&&(e.code==='Tab'||e.code==='F3'||e.code==='Space'&&!uiOpen()))e.preventDefault();if(e.repeat)return;
    if(IN.touch&&!IN.hybrid){IN.hybrid=true;document.body.classList.add('hybrid')}
    if(uiOpen()){if(e.code==='Escape'||a&&(a==='map'||a==='phone'||a==='cases'||a==='radio')&&R.screen!=='title')BUS.emit('uikey',a);return}
    if(!R.playing)return;IN.keys.add(e.code);if(a){IN.held[a]=nowMs();press(a)}if(/^Digit[1-9]$/.test(e.code))press('num'+e.code.slice(5))});
  addEventListener('keyup',e=>{IN.keys.delete(e.code);const a=KEYMAP[e.code];if(a&&IN.held[a]){const t=nowMs()-IN.held[a];delete IN.held[a];BUS.emit('lift',{a,t})}});
  cv.addEventListener('pointerdown',e=>{if(!R.playing||uiOpen())return;cv.focus();if(e.pointerType==='mouse'){setTouchMode(false);if(CON.on)return;if(!IN.locked){lockPointer();return}if(e.button===0){IN.fire=true;press('fire')}if(e.button===2){IN.aim=true}return}
    setTouchMode(true);if(!IN.look){IN.look={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:nowMs()};try{cv.setPointerCapture(e.pointerId)}catch(q){}}});
  cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){if(IN.locked){IN.lx+=e.movementX||0;IN.ly+=e.movementY||0}else if(e.buttons&1&&R.playing&&!uiOpen()&&IN.nolock){IN.lx+=e.movementX||0;IN.ly+=e.movementY||0}return}
    const L=IN.look;if(L&&L.id===e.pointerId){IN.lx+=(e.clientX-L.x)*1.7;IN.ly+=(e.clientY-L.y)*1.7;L.x=e.clientX;L.y=e.clientY}});
  const upc=e=>{if(e.pointerType==='mouse'){if(e.type==='pointerup'){if(e.button===0)IN.fire=false;if(e.button===2)IN.aim=false}else IN.fire=IN.aim=false;return}
    const L=IN.look;if(L&&L.id===e.pointerId){const tap=e.type==='pointerup'&&nowMs()-L.t<260&&hyp(e.clientX-L.x0,e.clientY-L.y0)<12;IN.look=null;if(tap)BUS.emit('tap',{x:e.clientX,y:e.clientY})}if(IN.stick&&IN.stick.id===e.pointerId)dropStick();const p=IN.pads.get(e.pointerId);if(p)liftPad(e.pointerId)};
  for(const t of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(t,upc);
  for(const t of['pointerup','pointercancel'])addEventListener(t,upc,true);
  // joystick
  const moveStick=e=>{const s=IN.stick;if(!s)return;const r=s.r;let dx=(e.clientX-s.cx)/r,dy=(e.clientY-s.cy)/r;const d=hyp(dx,dy);if(d>1){dx/=d;dy/=d}IN.mx=Math.abs(dx)<0.08?0:dx;IN.my=Math.abs(dy)<0.08?0:-dy;IN.sprint=d>0.93;knob.style.transform=`translate(calc(-50% + ${dx*r}px),calc(-50% + ${dy*r}px))`;stick.classList.toggle('run',IN.sprint)};
  const dropStick=()=>{IN.stick=null;IN.mx=IN.my=0;IN.sprint=false;knob.style.transform='translate(-50%,-50%)';stick.classList.remove('run','on')};
  stick.addEventListener('pointerdown',e=>{if(!R.playing||uiOpen())return;e.preventDefault();setTouchMode(true);const b=stick.getBoundingClientRect();IN.stick={id:e.pointerId,el:stick,cx:b.left+b.width/2,cy:b.top+b.height/2,r:Math.max(24,b.width*0.38)};stick.classList.add('on');try{stick.setPointerCapture(e.pointerId)}catch(q){}moveStick(e)});
  stick.addEventListener('pointermove',e=>{if(IN.stick&&IN.stick.id===e.pointerId)moveStick(e)});for(const t of['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(t,e=>{if(IN.stick&&IN.stick.id===e.pointerId)dropStick()});
  // on-screen buttons: data-a = action, data-h = held state
  const liftPad=id=>{const p=IN.pads.get(id);if(!p)return;IN.pads.delete(id);p.el.classList.remove('on');if(p.h){if(p.h==='gas')IN.gas=0;else if(p.h==='brake')IN.brake=0;else if(p.h==='hb')IN.hb=false;else if(p.h==='fire')IN.fire=false;}if(p.a)BUS.emit('lift',{a:p.a,t:nowMs()-p.t})};
  document.getElementById('pads').addEventListener('pointerdown',e=>{const el=e.target.closest('.pad');if(!el||!R.playing||uiOpen())return;e.preventDefault();if(e.pointerType!=='mouse')setTouchMode(true);const a=el.dataset.a,h=el.dataset.h;IN.pads.set(e.pointerId,{el,a,h,t:nowMs()});el.classList.add('on');try{el.setPointerCapture(e.pointerId)}catch(q){}
    if(h==='gas')IN.gas=1;else if(h==='brake')IN.brake=1;else if(h==='hb')IN.hb=true;else if(h==='fire'){IN.fire=true;press('fire')}else if(h==='aim'){IN.aim=!IN.aim;el.classList.toggle('sel',IN.aim)}if(a)press(a)});
  for(const t of['pointerup','pointercancel','lostpointercapture'])document.getElementById('pads').addEventListener(t,e=>liftPad(e.pointerId));
  // every way the page can take a finger or key away from us
  for(const t of['blur','pagehide','resize','orientationchange'])addEventListener(t,()=>{releaseAllInputs();if(t==='blur'||t==='pagehide')BUS.emit('away',t)});
  document.addEventListener('visibilitychange',()=>{releaseAllInputs();if(document.hidden)BUS.emit('away','hidden')});
  document.addEventListener('pointerlockchange',()=>{const was=IN.locked;IN.locked=document.pointerLockElement===cv;if(IN.locked&&(uiOpen()||CON.on)){unlockPointer();return}if(was&&!IN.locked){releaseAllInputs();if(R.playing&&!uiOpen()&&!R.expectUnlock)press('pause')}R.expectUnlock=false});
  document.addEventListener('pointerlockerror',()=>{IN.nolock=true});
  addEventListener('contextmenu',e=>e.preventDefault());addEventListener('wheel',e=>{if(R.playing&&!uiOpen())BUS.emit('scroll',Math.sign(e.deltaY))},{passive:true});
  for(const t of['gesturestart','gesturechange','dblclick'])document.addEventListener(t,e=>e.preventDefault());
  setTouchMode(matchMedia('(pointer:coarse)').matches);addEventListener('resize',()=>resize())}
function lockPointer(){if(IN.touch||IN.nolock)return;const cv=document.getElementById('view');try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{IN.nolock=true})}catch(e){IN.nolock=true}}
function unlockPointer(){if(document.pointerLockElement){R.expectUnlock=true;document.exitPointerLock()}}
function readMove(o){ // merged keyboard and stick
  const K=IN.keys;let x=IN.mx,y=IN.my;if(K.has('KeyD')||K.has('ArrowRight'))x+=1;if(K.has('KeyA')||K.has('ArrowLeft'))x-=1;if(K.has('KeyW')||K.has('ArrowUp'))y+=1;if(K.has('KeyS')||K.has('ArrowDown'))y-=1;x+=IN.px||0;y+=IN.py||0;const l=hyp(x,y);if(l>1){x/=l;y/=l}o.x=x;o.y=y;o.run=IN.sprint||IN.psp||K.has('ShiftLeft')||K.has('ShiftRight');return o}
