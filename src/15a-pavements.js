// ===== PAVEMENTS =====
// People on foot keep to the pavement. They go round corners on the corner, and cross a road only at a crossing:
// with the green man where there are lights, and when nothing is coming where there are none.
// Corner k of a junction lies between arm k and the next arm round. An arm's "+" side borders corner k, its "-" side corner k-1.
const SIGT={go:13.5,walk:14.6,step:3.2}; // seconds: each traffic stage, the walking stage, and how long people may still set off in it
function sigClock(n){const T=SIGT.go*2+SIGT.walk;return(R.t+n*7.3)%T}
const walkStage=n=>{const t=sigClock(n)-SIGT.go*2;return t<0?-1:t}; // seconds into the walking stage, or -1
const greenMan=n=>{const t=walkStage(n);return t>1.2&&t<SIGT.step+1.2};
const litNode=n=>!!W.nsig[n]&&S.power[Math.max(0,W.edges[W.adj[n][0]].dist)]>0;
const armIx=(n,eid)=>W.arms[n].findIndex(a=>a.e.id===eid);
function armPt(n,a,t,o,x){return{x:W.nx[n]+a.ux*t-a.uz*o,z:W.nz[n]+a.uz*t+a.ux*o,e:a.e.id,n,...x}}
const offOf=e=>walkOff(e,1);
function addCross(out,n,ix,from,J){ // cross arm ix, starting on its + or - side
  const a=W.arms[n][ix],e=a.e,c=CONFIG.roads[e.cls],room=(a.t+(e.len-(e.a===n?e.trimB:e.trimA)))/2,t=Math.min(a.t+1.9+J*.75,Math.max(a.t,room)),o=c.hw+.55+Math.abs(J)*.5;
  out.push(armPt(n,a,t,from*offOf(e)),armPt(n,a,t,from*o,{cross:{n,e:e.id,w:c.hw*2+1.1}}),armPt(n,a,t,-from*o,{over:1}),armPt(n,a,t,-from*offOf(e)))}
function roundCorner(out,n,k,rev){ // the pavement between arm k and the next one, along its curve
  const A=W.arms[n],m=A.length,a=A[k],b=A[(k+1)%m],oa=offOf(a.e),ob=-offOf(b.e);const p=armPt(n,a,a.t,oa),q=armPt(n,b,b.t,ob);let gap=b.ang-a.ang;if(gap<=0)gap+=TAU;const L=[p];
  if(m>1&&(gap<Math.PI*.97||m===2&&gap>Math.PI*1.03)){const d=a.ux*b.uz-a.uz*b.ux;let cx=(p.x+q.x)/2,cz=(p.z+q.z)/2;if(Math.abs(d)>.12){const s=((q.x-p.x)*b.uz-(q.z-p.z)*b.ux)/d;cx=p.x+a.ux*s;cz=p.z+a.uz*s}for(const t of[.25,.5,.75]){const u=1-t;L.push({x:u*u*p.x+2*u*t*cx+t*t*q.x,z:u*u*p.z+2*u*t*cz+t*t*q.z,e:a.e.id,n})}}
  L.push(q);if(rev)L.reverse();out.push(...L)}
// from the side of one arm to another arm. want: the side needed there (+1, -1) or 0 for whichever is nearer. returns the side reached
function throughNode(out,n,i0,s0,i1,want,J){const m=W.arms[n].length;if(m<2)return s0; // dead end: turn round on the same side is not possible, the path simply ends
  const plan=dir=>{let i=i0,s=s0,cr=0;const L=[];for(let g=0;g<m*2+2;g++){if(i===i1&&(!want||s===want)&&(i1!==i0||g))return{L,cr,s};if(s===dir){L.push(['c',dir>0?i:(i-1+m)%m,dir<0]);i=(i+dir+m)%m;s=-dir}else{L.push(['x',i,s]);cr+=CONFIG.roads[W.arms[n][i].e.cls].hw;s=-s}}return null};
  const A=plan(1),B=plan(-1),P0=!A?B:!B?A:A.cr<B.cr||A.cr===B.cr&&A.L.length<=B.L.length?A:B;if(!P0)return s0;for(const[k,a,b]of P0.L)k==='c'?roundCorner(out,n,a,b):addCross(out,n,a,b,J);return P0.s}
function kerbSpot(x,z){const e=nearEdge(x,z,q=>q.cls!=='motorway');if(!e||nearEdge.d>70)return null;const ux=(W.nx[e.b]-W.nx[e.a])/e.len,uz=(W.nz[e.b]-W.nz[e.a])/e.len,t=clamp(nearEdge.t*e.len,Math.min(e.trimA,e.len/2),Math.max(e.len-e.trimB,e.len/2));const l=-(x-W.nx[e.a])*uz+(z-W.nz[e.a])*ux;return{e,t,s:l>=0?1:-1}} // s: + is the side towards (-uz, ux), seen from end a
const sideAt=(e,n,s)=>e.a===n?s:-s; // the same side, as that end's arm counts it
function spotPt(q){const e=q.e,ux=(W.nx[e.b]-W.nx[e.a])/e.len,uz=(W.nz[e.b]-W.nz[e.a])/e.len,o=q.s*offOf(e);return{x:W.nx[e.a]+ux*q.t-uz*o,z:W.nz[e.a]+uz*q.t+ux*o,e:e.id,n:e.a}}
// the whole walk. nodes: junctions to pass, or null to find the way
function footWay(x0,z0,x1,z1,J=0,nodes=null){const A=kerbSpot(x0,z0);if(!A)return null;const B=nodes?null:kerbSpot(x1,z1);if(!nodes&&!B)return null;const out=[];
  if(B&&A.e===B.e&&A.s===B.s){out.push(spotPt(A),spotPt(B),{x:x1,z:z1,e:B.e.id,n:B.e.a});return out}
  let r=nodes;if(!r){if(A.e===B.e){const ta=A.t+B.t,tb=A.e.len*2-ta;r=[ta<tb?A.e.a:A.e.b]}else{const D=(n,q)=>hyp(W.nx[n]-q.x,W.nz[n]-q.z),pb=spotPt(B),pa=spotPt(A);const sn=D(A.e.a,pb)+A.t<D(A.e.b,pb)+A.e.len-A.t?A.e.a:A.e.b,dn=D(B.e.a,pa)+B.t<D(B.e.b,pa)+B.e.len-B.t?B.e.a:B.e.b;r=route(sn,dn,false);if(!r)return null;r=r.slice();const oa=A.e.a===r[0]?A.e.b:A.e.a;if(r[1]===oa&&edgeBetween(r[0],r[1])===A.e)r.shift();const ob=B.e.a===r[r.length-1]?B.e.b:B.e.a;if(r.length>1&&r[r.length-2]===ob&&edgeBetween(r[r.length-2],r[r.length-1])===B.e)r.pop()}}
  out.push(spotPt(A));let e=A.e,s=sideAt(A.e,r[0],A.s);
  for(let k=0;k<r.length;k++){const n=r[k],i0=armIx(n,e.id);if(i0<0)return out.length>1?out:null;const last=k===r.length-1,ne=last?(B?B.e:null):edgeBetween(n,r[k+1]);if(last&&!B){out.push(armPt(n,W.arms[n][i0],W.arms[n][i0].t,s*offOf(e)));break}if(!ne)return null;
    const i1=armIx(n,ne.id);if(i1<0)return null;const want=last?sideAt(ne,n,B.s):0;if(W.arms[n].length<2){const a=W.arms[n][0];out.push(armPt(n,a,a.t,s*offOf(e)));if(last&&want&&want!==s)addCross(out,n,0,s,J);break}
    s=throughNode(out,n,i0,s,i1,want,J);if(!last){e=ne;s=-s}} // the far end counts sides the other way round
  if(B)out.push(spotPt(B),{x:x1,z:z1,e:B.e.id,n:B.e.a});
  // drop points that lie on top of each other, or that turn back on the same pavement just before a crossing
  const L=[];for(const q of out){const p=L[L.length-1];if(p&&!q.cross&&!q.over&&!p.cross&&!p.over&&dist2(p.x,p.z,q.x,q.z)<.16)continue;L.push(q)}for(let i=1;i<L.length-1;i++){const a=L[i-1],b=L[i],c=L[i+1];if(b.cross||b.over||a.over)continue;const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-b.x,vz=c.z-b.z,d=(ux*vx+uz*vz)/((Math.hypot(ux,uz)*Math.hypot(vx,vz))||1);if(d<-.9){L.splice(i,1);i=Math.max(0,i-2)}}return L}
// may this person step off the kerb?
function mayCross(b,q){const c=q.cross,v=Math.max(b.want||1.3,1.5),need=c.w/v;if(b.scare>0)return roadClear(q,need*.5);if(litNode(c.n)){const t=walkStage(c.n);if(greenMan(c.n)&&t+need<SIGT.walk-.3)return roadClear(q,1.4);return false}return roadClear(q,need+.8)}
const _cars=[];function roadClear(q,need){const E=W.edges[q.cross.e],n=q.cross.n,far=E.a===n?E.b:E.a,ux=(W.nx[far]-W.nx[n])/E.len,uz=(W.nz[far]-W.nz[n])/E.len,hw=CONFIG.roads[E.cls].hw,t=(q.x-W.nx[n])*ux+(q.z-W.nz[n])*uz,mx=W.nx[n]+ux*t,mz=W.nz[n]+uz*t; // middle of the crossing
  const ck=c=>{const v=c.v??c.speed??0;if(c.parked||v<.6)return hyp(c.x-mx,c.z-mz)>hw*.2+(c.C?.L||4.5)/2||Math.abs((c.x-mx)*ux+(c.z-mz)*uz)>(c.C?.L||4.5)/2+1;const dx=mx-c.x,dz=mz-c.z,d=Math.hypot(dx,dz);if(d>75)return true;if(d<hw+3)return v<.6||(Math.sin(c.yaw)*dx+Math.cos(c.yaw)*dz)<-2;
    if(c.p){let ax=c.x,az=c.z,acc=0;for(let j=c.pi;j<c.p.length&&acc<v*need+9;j++){const b=c.p[j],L=Math.hypot(b.x-ax,b.z-az);if(L>.2){const s=clamp(((mx-ax)*(b.x-ax)+(mz-az)*(b.z-az))/L,0,L);if(Math.hypot(ax+(b.x-ax)*s/L-mx,az+(b.z-az)*s/L-mz)<hw+.5)return acc+s>v*need+6}acc+=L;ax=b.x;az=b.z}return true}
    const f=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw),l=Math.abs(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw));return f<0||l>hw+4+f*.15||f>v*need+8};
  for(const c of LV.cars)if(!ck(c))return false;if(R.car&&!R.car.C.fly&&!R.car.C.sea&&!ck(R.car))return false;return true}
