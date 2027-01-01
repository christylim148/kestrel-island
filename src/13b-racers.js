// ===== RACING CARS =====
// Ten cars supplied as finished models. Each one is a small file in cars/, fetched the first time it is needed and drawn through the same paint, glass and lamp shader as everything else.
const EXO={
  'apex-zero': {n:'Apex Zero', kg:1020,top:330,acc:2.9,q:3.3,about:'Endurance prototype'},
  'brick-84':  {n:'Brick 84',  kg:1390,top:292,acc:4.1,q:4.3,about:'Eighties wedge'},
  'helios-r':  {n:'Helios R',  kg:1180,top:312,acc:3.2,q:3.5,about:'Track car with a tall wing'},
  'hornet-07': {n:'Hornet 07', kg:1290,top:324,acc:3.2,q:3.6,about:'Twin-turbo street racer'},
  'iron-mule': {n:'Iron Mule', kg:1660,top:276,acc:3.9,q:4.6,about:'Muscle car, all torque'},
  'kestrel-lt':{n:'Kestrel LT',kg:1210,top:346,acc:3.0,q:3.4,about:'Long tail, made for high speed'},
  'nova-x':    {n:'Nova X',    kg:1560,top:322,acc:2.5,q:2.8,about:'Electric, all four wheels'},
  'obsidian':  {n:'Obsidian',  kg:1330,top:336,acc:2.9,q:3.6,about:'Low, black and quiet about it'},
  'sleet-rs':  {n:'Sleet RS',  kg:1340,top:288,acc:3.1,q:3.2,about:'Rally grip on all four'},
  'vanta':     {n:'Vanta',     kg:1260,top:350,acc:2.8,q:3.5,about:'The fastest thing on the island'},
};
const EXOK=Object.keys(EXO);for(const k of EXOK)VSPEC[k]=Object.assign(EXO[k],{k,exo:1,hp:850,doors:2,L:5.1,W:2.1,H:1.2,wb:2.82,r:.357,hood:.66,belt:.72,boot:.80,ws:[1.45,2.3],rs:[3.2,4.3],fw:1.42,rw:-1.40,tw:.94,tws:[.905,.975]});
const isMotor=k=>k in CARS||k in EXO;
const EXR=new Map();let exoShader=null;
function exoReady(k){ // the finished meshes, or null while the file is on its way
  let q=EXR.get(k);if(q)return q.e||null;q={e:null};EXR.set(k,q);if(typeof fetch==='undefined')return null;
  Promise.all([fetch('cars/'+k+'.bin').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}),new Promise((ok,no)=>new THREE.TextureLoader().load('cars/'+k+'.webp',ok,undefined,no))]).then(([b,tx])=>{q.e=exoBuild(k,b,tx)}).catch(()=>{setTimeout(()=>EXR.delete(k),15000)});return null}
function exoBuild(k,buf,tx){const C=EXO[k],dv=new DataView(buf),hl=dv.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));let o=4+hl;const M={};const W0=h.wheels['Front left wheel'],W1=h.wheels['Rear left wheel'];
  C.fw=W0[2];C.rw=W1[2];C.wb=W0[2]-W1[2];C.r=h.r;C.tws=[W0[0],W1[0]];C.tw=(W0[0]+W1[0])/2;C.W=h.size[0]-.08;C.H=h.max[1];C.L=h.size[2];DYNS[k]=null;C.colour=new THREE.Color(...h.colour);
  for(const part of['body','lo','wheel']){const[n,ni]=h.m[part];const P=new Int16Array(buf,o,n*3);o+=n*6;const T=new Uint16Array(buf,o,n*2);o+=n*4;const I=new Uint16Array(buf,o,ni);o+=ni*2;const N=new Int8Array(buf,o,n*3);o+=n*3;const K=new Uint8Array(buf,o,n);o+=n;const Q=new Uint8Array(buf,o,n*3);o+=n*3;if(o%2)o++;
    const p=new Float32Array(n*3),a=new Float32Array(n*4),c=new Float32Array(n*4),hw=C.W/2,L2=C.L/2;for(let i=0;i<n;i++){const x=P[i*3]/32767*3.2,y=P[i*3+1]/32767*3.2,z=P[i*3+2]/32767*3.2;p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;if(part==='wheel'){a[i*4+1]=.5;a[i*4+2]=a[i*4+3]=9}else{a[i*4]=x/hw;a[i*4+1]=y/.9;a[i*4+2]=Math.max(0,L2-z);a[i*4+3]=Math.max(0,z+L2)}c[i*4]=K[i]===8?1:Q[i*3]*65536+Q[i*3+1]*256+Q[i*3+2];c[i*4+1]=K[i];c[i*4+2]=T[i*2]/65535;c[i*4+3]=T[i*2+1]/65535}
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(N),3,true));g.setAttribute('aN',new THREE.Float32BufferAttribute(a,4));g.setAttribute('aC',new THREE.Float32BufferAttribute(c,4));g.setIndex(new THREE.BufferAttribute(new Uint16Array(I),1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);M[part]=g}
  tx.colorSpace=THREE.NoColorSpace;tx.flipY=false;tx.anisotropy=8;tx.needsUpdate=true;const mat=carMaterial({},'x',{uLiv:{value:tx},uLivP:{value:new THREE.Vector3(h.metal,h.rough,h.iri)}});const lo2=M.lo.clone();lo2.boundingSphere=M.lo.boundingSphere;
  const e={hi:VR.mk(M.body,mat,4,false),lo:VR.mk(M.lo,VR.m0,16,true),sh:VR.mk(lo2,VR.shm,4,true),wh:VR.mk(M.wheel,VR.m0,16,true)};VR.mesh[k]=e;return e}
// ---- having one ----
function racerSlot(){const e=nearEdge(ME.x,ME.z,q=>q.cls==='street'||q.cls==='main');if(!e)return null;const c=CONFIG.roads[e.cls],ux=(W.nx[e.b]-W.nx[e.a])/e.len,uz=(W.nz[e.b]-W.nz[e.a])/e.len,t0=nearEdge.t*e.len;let best=null,bd=1e9;
  for(const side of[1,-1])for(let t=e.trimA+6;t<e.len-e.trimB-6;t+=2){const o=side*(c.hw-1.25),x=W.nx[e.a]+ux*t+uz*o,z=W.nz[e.a]+uz*t-ux*o,d=Math.abs(t-t0)+(side===1?0:.5);if(d>=bd||d<4)continue;let ok=true;for(const f of[-3.2,-1.6,0,1.6,3.2]){const px=x+ux*f,pz=z+uz*f;if(collide(px,pz,1.15,groundH(px,pz),{x:0,z:0,hit:0}).hit>.01||R.fleet.concat(LV.cars).some(q=>dist2(q.x,q.z,px,pz)<10)){ok=false;break}}if(ok){bd=d;best={x,z,yaw:side>0?Math.atan2(ux,uz):Math.atan2(-ux,-uz)}}}
  if(!best){const t=clamp(t0,e.trimA+4,e.len-e.trimB-4),o=laneOff(e,0);best={x:W.nx[e.a]+ux*t+uz*o,z:W.nz[e.a]+uz*t-ux*o,yaw:Math.atan2(ux,uz)}}return best}
function bringRacer(k){const s=racerSlot();if(!s)return toastMsg('There is no street near you.');exoReady(k);const mine=R.fleet.filter(c=>c.C.exo&&c!==R.car);if(mine.length>2)R.fleet=R.fleet.filter(c=>c!==mine[0]);const c=new CarBody(k,s.x,s.z,s.yaw);c.own=1;c.station=1;c.id=700+Math.floor(Math.random()*200);R.fleet.push(c);R.way={x:s.x,z:s.z};closeScreen();SFX.pay();const d=hyp(s.x-ME.x,s.z-ME.z);toastMsg(`${EXO[k].n} is parked ${d<25?'just outside':Math.round(d/10)*10+' m away'}, marked on your map.`)}
// now and then one of them is simply out there, being driven
const exoLuck=D=>({office:.05,brick:.025,resort:.06,villas:.09,campus:.02,airport:.04}[CONFIG.districts[D]?.style]||.01);
const anyExo=()=>EXOK[Math.floor(Math.random()*EXOK.length)];
