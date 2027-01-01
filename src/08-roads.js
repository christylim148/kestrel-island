// ===== ROADS + NAV =====
const RING=[[330,-800],[980,-700],[1330,-330],[1255,120],[1240,560],[1130,735],[620,790],[330,905],[60,1080],[-330,1180],[-760,1170],[-1180,1150],[-1480,960],[-1500,520],[-1480,40],[-1400,-420],[-1330,-820],[-900,-930],[-300,-880]];
const LINKS=[ // hill roads: class, from district, to district, via points
  ['country',10,13,[[-2850,-900],[-2820,-1700],[-2450,-2480]]],['country',13,4,[]],['country',13,3,[]],
  ['track',13,13,[[-1150,-2650],[-1750,-2720]]],['country',4,13,[[-500,-2300],[-950,-2700]]],
];
const BRIDGES=[[[-1590,160],[-1712,190],5,10],[[-1540,1560],[-1668,1520],8,9]]; // east bank, west bank, districts served
function buildRoads(rng){
  const nx=[],nz=[],E=[];const node=(x,z)=>{nx.push(x);nz.push(z);return nx.length-1};
  const edge=(a,b,cls,dist,bridge)=>E.push({a,b,cls,dist,bridge:bridge||0});
  const dn=CONFIG.districts.map(()=>[]);const ringPts=catmullLoop(RING,46);
  const ringD=(x,z)=>{let m=1e9;for(let i=0;i<ringPts.length;i++){const p=ringPts[i],q=ringPts[(i+1)%ringPts.length];m=Math.min(m,segDist(x,z,p[0],p[1],q[0],q[1]))}return m};
  // every district's street grid runs on until it meets its neighbour
  const own=[],cross=(x1,z1,x2,z2,x3,z3,x4,z4)=>{const d=(x2-x1)*(z4-z3)-(z2-z1)*(x4-x3);if(Math.abs(d)<1e-6)return false;const t=((x3-x1)*(z4-z3)-(z3-z1)*(x4-x3))/d,u=((x3-x1)*(z2-z1)-(z3-z1)*(x2-x1))/d;return t>0.001&&t<0.999&&u>0.001&&u<0.999};
  const hitsRing=(a,b)=>{for(let i=0;i<ringPts.length;i++){const p=ringPts[i],q=ringPts[(i+1)%ringPts.length];if(Math.abs(p[0]-nx[a])<260&&Math.abs(p[1]-nz[a])<260&&cross(nx[a],nz[a],nx[b],nz[b],p[0],p[1],q[0],q[1]))return true}return false};
  const dry=(a,b)=>{for(let t=0.1;t<1;t+=0.1){const x=lerp(nx[a],nx[b],t),z=lerp(nz[a],nz[b],t);if(terrainH(x,z)<0.9||(x<-1300&&z>-2050&&riverInfo(x,z)<44))return false}return true};
  const nm={};
  for(const D of CONFIG.districts){const m=new Map(),c=Math.cos(D.ang),s=Math.sin(D.ang),ni=Math.ceil(2600/D.gx),nj=Math.ceil(2600/D.gz);const rural=['farm','marsh'].includes(D.style);const org=['fishing','mountain','marsh','villas'].includes(D.style)?0.2:D.style==='suburb'?0.12:0.05;
    const jx=[],jz=[];for(let i=-ni;i<=ni;i++)jx[i+ni]=rng.r(-0.16,0.16)*D.gx;for(let j=-nj;j<=nj;j++)jz[j+nj]=rng.r(-0.14,0.14)*D.gz;const outStep=D.gx<100?2:1;
    for(let i=-ni;i<=ni;i++)for(let j=-nj;j<=nj;j++){let u=i*D.gx+jx[i+ni],v=j*D.gz+jz[j+nj];const o1=rng.r(-1,1),o2=rng.r(-1,1);
      let x=D.x+u*c+v*s,z=D.z-u*s+v*c;const far=smooth(D.r*0.9,D.r+260,hyp(u,v));
      u+=o1*lerp(org,0.09,far)*D.gx;v+=o2*lerp(org,0.09,far)*D.gz;if(D.style==='suburb')v+=Math.sin(u/130)*16;u+=far*46*noise2(x/420+D.id,z/420);v+=far*46*noise2(x/420,z/420+30);x=D.x+u*c+v*s;z=D.z-u*s+v*c;
      if(Math.abs(x)>3900||Math.abs(z)>3900)continue;const core=(Math.abs(u/D.r)**2.6+Math.abs(v/D.r)**2.6)<=1;const step=core?(rural?2:1):outStep;if(step===2&&(i%2||j%2))continue;
      if(nearestDistrict(x,z)!==D.id)continue;
      if(!core){if(!urbanLand(x,z)||terrainN(x,z,nm).y<0.972)continue;if(D.style==='mountain'&&terrainH(x,z)>90)continue}
      const cd=coastAt(x,z);if(cd<(D.style==='port'||D.style==='brick'?38:46)||terrainH(x,z)<1.6)continue;if(x<-1300&&riverInfo(x,z)<60)continue;if(ringD(x,z)<44)continue;if(Math.abs(z-RUNWAY.z)<110&&Math.abs(x-RUNWAY.x)<680)continue;if(hyp(x-RESERVOIR.x,z-RESERVOIR.z)<RESERVOIR.r+60)continue;if(hyp(x-1240,z+560)<118)continue;
      const id=node(x,z);own[id]=D.id;m.set(i+','+j,id);dn[D.id].push(id)}
    for(const [k,a] of m){const [i,j]=k.split(',').map(Number);const outer=hyp(nx[a]-D.x,nz[a]-D.z)>D.r;
      for(const [di,dj] of[[1,0],[0,1]]){const main=(di?j:i)%6===0;let b,n=0;for(n=1;n<=(main?3:2);n++){b=m.get((i+di*n)+','+(j+dj*n));if(b!==undefined)break}if(b===undefined)continue;
        const rur=rural&&!outer;const drop=rur?0.2:D.style==='mountain'?0.24:D.style==='port'?0.16:outer?0.2:0.09;if(!main&&rng.chance(drop))continue;if(!dry(a,b))continue;const ring=hitsRing(a,b);if(ring&&!main)continue;
        edge(a,b,rur||D.style==='mountain'&&!outer?(main?'country':'track'):main?'main':'street',D.id)}}}
  // stitch neighbouring districts together
  { const NG=new Grid(128),EG=new Grid(128),near=[],es=[];for(let n=0;n<nx.length;n++)NG.add(n,nx[n],nz[n],nx[n],nz[n]);const put=i=>{const e=E[i];EG.add(i,Math.min(nx[e.a],nx[e.b]),Math.min(nz[e.a],nz[e.b]),Math.max(nx[e.a],nx[e.b]),Math.max(nz[e.a],nz[e.b]))};E.forEach((_,i)=>put(i));
    const dg=new Uint8Array(nx.length);for(const e of E){dg[e.a]++;dg[e.b]++}
    for(let n=0;n<own.length;n++){if(own[n]===undefined||dg[n]>=4)continue;const c=NG.query(nx[n],nz[n],190,near).filter(k=>own[k]!==own[n]&&dg[k]<5).map(k=>[hyp(nx[k]-nx[n],nz[k]-nz[n]),k]).filter(k=>k[0]<190).sort((a,b)=>a[0]-b[0]);let made=0;
      for(const [,k] of c.slice(0,5)){if(made>=1||!dry(n,k)||hitsRing(n,k))continue;let bad=false;for(const i of EG.query((nx[n]+nx[k])/2,(nz[n]+nz[k])/2,100,es)){const e=E[i];if(e.a===n&&e.b===k||e.a===k&&e.b===n||cross(nx[n],nz[n],nx[k],nz[k],nx[e.a],nz[e.a],nx[e.b],nz[e.b])){bad=true;break}
          for(const [p,q] of[[n,k],[k,n]])if(e.a===p||e.b===p){const o=e.a===p?e.b:e.a;const d=((nx[q]-nx[p])*(nx[o]-nx[p])+(nz[q]-nz[p])*(nz[o]-nz[p]))/(hyp(nx[q]-nx[p],nz[q]-nz[p])*hyp(nx[o]-nx[p],nz[o]-nz[p]));if(d>0.8)bad=true}}
        if(bad)continue;edge(n,k,'street',own[n]);put(E.length-1);dg[n]++;dg[k]++;made++}}}
  // ring motorway with a bridge-free course
  { let first=-1,prev=-1;for(const p of ringPts){const n=node(p[0],p[1]);if(prev>=0)edge(prev,n,'motorway',-1);else first=n;prev=n}edge(prev,first,'motorway',-1) }
  // country and main links found by a cost search over the land
  const deg=n=>{let c=0;for(const e of E)if(e.a===n||e.b===n)c++;return c};
  const gate=(d,tx,tz)=>{const D=CONFIG.districts[d];const l=hyp(tx-D.x,tz-D.z)||1,ux=(tx-D.x)/l,uz=(tz-D.z)/l;let b=-1,bs=-1e9;for(const n of dn[d]){const x=nx[n]-D.x,z=nz[n]-D.z,k=x*ux+z*uz,o=Math.abs(-x*uz+z*ux);const q=k-o*0.75-deg(n)*14;if(q>bs){bs=q;b=n}}return b};
  const used=new Uint8Array(256*256);
  for(const [cls,A,B,via] of LINKS){const da=CONFIG.districts[A],db=CONFIG.districts[B];const pts=via.filter(p=>p!=='B');const f=pts[0]||[db.x,db.z],l=pts[pts.length-1]||[da.x,da.z];
    const a=gate(A,...f);let b=gate(B,...l);if(a<0||b<0||a===b)continue;
    let cur=a,cx=nx[a],cz=nz[a];const seq=[...via,[nx[b],nz[b],b]];
    for(let i=0;i<seq.length;i++){let br=false;if(seq[i]==='B'){br=true;i++}const t=seq[i];const last=t.length===3;
      if(br){const n=node(t[0],t[1]);edge(cur,n,cls,-1,1);cur=n;cx=t[0];cz=t[1];continue}
      const path=landPath(cx,cz,t[0],t[1],used);const rs=resample(path,cls==='track'?38:46);
      for(let k=1;k<rs.length;k++){const end=k===rs.length-1;const n=end&&last?t[2]:node(rs[k][0],rs[k][1]);edge(cur,n,cls,-1);cur=n}cx=t[0];cz=t[1]}
  }
  for(const [e,w,de,dw] of BRIDGES){const a=node(e[0],e[1]),b=node(w[0],w[1]);edge(a,b,'main',-1,1);
    for(const [n,d,xmin,xmax] of[[a,de,-1430,9e9],[b,dw,-9e9,-1740]]){let k=-1,bd=1e9;for(const m of dn[d]){if(nx[m]<xmin||nx[m]>xmax)continue;const q=hyp(nx[m]-nx[n],nz[m]-nz[n]);if(q<bd){bd=q;k=m}}if(k<0)continue;const rs=resample(landPath(nx[n],nz[n],nx[k],nz[k],used),46);let cur=n;for(let i=1;i<rs.length;i++){const q=i===rs.length-1?k:node(rs[i][0],rs[i][1]);edge(cur,q,'main',-1);cur=q}}}
  planarise(nx,nz,E);
  finishGraph(nx,nz,E,rng);
}
function catmullLoop(P,step){const n=P.length,o=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];const L=hyp(c[0]-b[0],c[1]-b[1]),m=Math.max(2,Math.round(L/step));for(let k=0;k<m;k++){const t=k/m,t2=t*t,t3=t2*t;const f=j=>0.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3);o.push([f(0),f(1)])}}return o}
function resample(p,step){let L=0;const cum=[0];for(let i=1;i<p.length;i++){L+=hyp(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);cum.push(L)}const n=Math.max(1,Math.round(L/step)),o=[];let j=0;for(let k=0;k<=n;k++){const s=L*k/n;while(j<p.length-2&&cum[j+1]<s)j++;const t=(s-cum[j])/((cum[j+1]-cum[j])||1);o.push([lerp(p[j][0],p[j+1][0],t),lerp(p[j][1],p[j+1][1],t)])}return o}
function landPath(ax,az,bx,bz,used){ // A* over 32 m cells
  const N=256,C=32,ci=(x,z)=>clamp(Math.floor((x+HALF)/C),0,N-1)+clamp(Math.floor((z+HALF)/C),0,N-1)*N,cx=i=>(i%N)*C-HALF+C/2,cz=i=>Math.floor(i/N)*C-HALF+C/2;
  const s=ci(ax,az),e=ci(bx,bz),g=new Float32Array(N*N).fill(1e9),from=new Int32Array(N*N).fill(-1),h=new Heap();g[s]=0;h.push(0,s);
  const cost=i=>{const x=cx(i),z=cz(i),y=terrainH(x,z);if(y<1.2)return 60;let c=1;const cd=coastAt(x,z);if(cd<60)c+=4;if(x<-1300&&x>-2200&&z>-2050&&riverInfo(x,z)<62)c+=70;const d=nearestDistrict(x,z),D=CONFIG.districts[d];if(hyp(x-D.x,z-D.z)<D.r*0.98)c+=5;if(Math.abs(z-RUNWAY.z)<120&&Math.abs(x-RUNWAY.x)<690)c+=80;if(hyp(x-RESERVOIR.x,z-RESERVOIR.z)<RESERVOIR.r+70)c+=80;if(hyp(x-1240,z+560)<130)c+=60;if(used[i])c+=1.4;return c};
  while(h.size){const i=h.pop();if(i===e)break;const xi=i%N,zi=Math.floor(i/N),yi=terrainH(cx(i),cz(i));for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;const X=xi+dx,Z=zi+dz;if(X<0||Z<0||X>=N||Z>=N)continue;const j=X+Z*N,l=(dx&&dz?1.414:1)*C;const sl=Math.abs(terrainH(cx(j),cz(j))-yi)/l;const q=g[i]+l*(cost(j)+sl*sl*170+sl*4);if(q<g[j]-1e-3){g[j]=q;from[j]=i;h.push(q+hyp(cx(j)-bx,cz(j)-bz),j)}}}
  let p=[];for(let i=e;i>=0&&i!==s;i=from[i]){p.push([cx(i),cz(i)]);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=i+a+b*N;if(k>=0&&k<N*N)used[k]=1}}p.push([ax,az]);p.reverse();p[p.length-1]=[bx,bz];
  for(let k=0;k<7;k++){const q=p.map(v=>v.slice());for(let i=1;i<p.length-1;i++)for(const c of[0,1])q[i][c]=(p[i-1][c]+p[i][c]*2+p[i+1][c])/4;p=q}return p}
const CLSP={motorway:0,main:1,country:2,street:3,track:4};
function planarise(nx,nz,E){
  // 1. split crossings
  const G=new Grid(96);const box=e=>[Math.min(nx[e.a],nx[e.b]),Math.min(nz[e.a],nz[e.b]),Math.max(nx[e.a],nx[e.b]),Math.max(nz[e.a],nz[e.b])];
  E.forEach((e,i)=>G.add(i,...box(e)));const cuts=E.map(()=>[]);const seen=new Set();
  for(const c of G.m.values())for(let p=0;p<c.length;p++)for(let q=p+1;q<c.length;q++){const i=Math.min(c[p],c[q]),j=Math.max(c[p],c[q]),k=i*1e5+j;if(seen.has(k))continue;seen.add(k);const e=E[i],f=E[j];if(e.a===f.a||e.a===f.b||e.b===f.a||e.b===f.b||e.bridge||f.bridge)continue;
    const x1=nx[e.a],z1=nz[e.a],x2=nx[e.b],z2=nz[e.b],x3=nx[f.a],z3=nz[f.a],x4=nx[f.b],z4=nz[f.b];const d=(x2-x1)*(z4-z3)-(z2-z1)*(x4-x3);if(Math.abs(d)<1e-6)continue;
    const t=((x3-x1)*(z4-z3)-(z3-z1)*(x4-x3))/d,u=((x3-x1)*(z2-z1)-(z3-z1)*(x2-x1))/d;if(t>=0&&t<=1&&u>=0&&u<=1){nx.push(lerp(x1,x2,t));nz.push(lerp(z1,z2,t));const n=nx.length-1;cuts[i].push([t,n]);cuts[j].push([u,n])}}
  const out=[];E.forEach((e,i)=>{if(!cuts[i].length){out.push(e);return}cuts[i].sort((a,b)=>a[0]-b[0]);let a=e.a;for(const [,n] of cuts[i]){out.push({...e,a,b:n});a=n}out.push({...e,a,b:e.b})});
  // 2. end points that nearly touch another road join it
  E.length=0;E.push(...out);
  // 3. merge nodes that sit on top of each other
  const par=nx.map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i};
  const NG=new Grid(48);nx.forEach((x,i)=>NG.add(i,x,nz[i],x,nz[i]));const near=[];const fixed=new Set();for(const e of E)if(e.bridge){fixed.add(e.a);fixed.add(e.b)}
  const used=new Set();for(const e of E){used.add(e.a);used.add(e.b)}
  const mw=new Set();for(const e of E)if(e.cls==='motorway'){mw.add(e.a);mw.add(e.b)}
  const big=new Set();for(const e of E)if(e.cls==='motorway'||e.cls==='main'){big.add(e.a);big.add(e.b)}
  for(const i of used)for(const j of NG.query(nx[i],nz[i],30,near))if(j>i&&used.has(j)){const lim=big.has(i)||big.has(j)?29:20;if(hyp(nx[i]-nx[j],nz[i]-nz[j])<lim){const a=find(i),b=find(j);if(a!==b){const pr=n=>fixed.has(n)?3:mw.has(n)?2:big.has(n)?1:0;if(pr(b)>pr(a))par[a]=b;else par[b]=a}}}
  for(const e of E){e.a=find(e.a);e.b=find(e.b)}
  const uniq=new Map();for(const e of E){if(e.a===e.b)continue;const k=Math.min(e.a,e.b)+'_'+Math.max(e.a,e.b),o=uniq.get(k);if(!o||CLSP[e.cls]<CLSP[o.cls])uniq.set(k,e)}
  E.length=0;E.push(...uniq.values());
  // 4. drop roads that run almost on top of a better one
  const EG=new Grid(96);E.forEach((e,i)=>EG.add(i,...box(e)));const dead=new Set(),tmp=[];
  E.forEach((e,i)=>{if(e.bridge||e.cls==='motorway')return;const mx=(nx[e.a]+nx[e.b])/2,mz=(nz[e.a]+nz[e.b])/2,L=hyp(nx[e.b]-nx[e.a],nz[e.b]-nz[e.a]);for(const j of EG.query(mx,mz,30,tmp)){if(j===i||dead.has(j))continue;const f=E[j];if(CLSP[f.cls]>CLSP[e.cls]||(f.cls===e.cls&&j>i))continue;const M=hyp(nx[f.b]-nx[f.a],nz[f.b]-nz[f.a]);const dot=Math.abs(((nx[e.b]-nx[e.a])*(nx[f.b]-nx[f.a])+(nz[e.b]-nz[e.a])*(nz[f.b]-nz[f.a]))/(L*M));if(dot>0.9&&segDist(mx,mz,nx[f.a],nz[f.a],nx[f.b],nz[f.b])<CONFIG.roads[f.cls].hw+CONFIG.roads[e.cls].hw+3){dead.add(i);break}}});
  const keep=E.filter((_,i)=>!dead.has(i));E.length=0;E.push(...keep);
}
function finishGraph(nx,nz,E,rng){
  // reconnect loose pieces with short links, then keep the main network
  const comp=()=>{const adj=new Map();E.forEach((e,i)=>{for(const n of[e.a,e.b]){let a=adj.get(n);if(!a)adj.set(n,a=[]);a.push(i)}});const id=new Map();const cs=[];for(const n of adj.keys()){if(id.has(n))continue;const st=[n],l=[];id.set(n,cs.length);while(st.length){const q=st.pop();l.push(q);for(const ei of adj.get(q)){const e=E[ei],o=e.a===q?e.b:e.a;if(!id.has(o)){id.set(o,cs.length);st.push(o)}}}cs.push(l)}return{id,cs}};
  for(let pass=0;pass<40;pass++){const{cs}=comp();if(cs.length<2)break;cs.sort((a,b)=>b.length-a.length);const main=cs[0],c=cs[1];if(!c)break;let b=[1e9];for(const i of c)for(const j of main){const d=hyp(nx[i]-nx[j],nz[i]-nz[j]);if(d<b[0])b=[d,i,j]}
    let wet=false;for(let t=0;t<=1;t+=0.05)if(terrainH(lerp(nx[b[1]],nx[b[2]],t),lerp(nz[b[1]],nz[b[2]],t))<0.8)wet=true;
    if(b[0]<420&&!wet&&c.length>1)E.push({a:b[1],b:b[2],cls:'street',dist:-1,bridge:0});else{const s=new Set(c);for(let i=E.length-1;i>=0;i--)if(s.has(E[i].a))E.splice(i,1)}}
  // stubs of important roads reach out to the next junction
  for(let pass=0;pass<2;pass++){const dg=new Map();for(const e of E)for(const n of[e.a,e.b])dg.set(n,(dg.get(n)||0)+1);
    for(const e of [...E]){if(e.cls==='street'||e.cls==='track'||e.bridge)continue;for(const [n,o] of[[e.a,e.b],[e.b,e.a]]){if(dg.get(n)!==1)continue;let b=-1,bs=170;for(const m of dg.keys()){if(m===n||m===o)continue;const d=hyp(nx[m]-nx[n],nz[m]-nz[n]);if(d>=bs)continue;const f=((nx[m]-nx[n])*(nx[n]-nx[o])+(nz[m]-nz[n])*(nz[n]-nz[o]))/(d*hyp(nx[n]-nx[o],nz[n]-nz[o])+1e-6);if(f<-0.2)continue;let wet=false;for(let t=0;t<=1;t+=0.1)if(terrainH(lerp(nx[n],nx[m],t),lerp(nz[n],nz[m],t))<1)wet=true;if(!wet){bs=d;b=m}}
      if(b>=0){E.push({a:n,b,cls:e.cls,dist:-1,bridge:0});dg.set(n,2);dg.set(b,dg.get(b)+1)}}}}
  // compact ids
  const map=new Map(),X=[],Z=[];for(const e of E)for(const k of['a','b']){if(!map.has(e[k])){map.set(e[k],X.length);X.push(nx[e[k]]);Z.push(nz[e[k]])}e[k]=map.get(e[k])}
  const n=X.length;W.nx=Float32Array.from(X);W.nz=Float32Array.from(Z);W.ny=new Float32Array(n);W.adj=X.map(()=>[]);W.edges=E;
  E.forEach((e,i)=>{e.id=i;e.len=hyp(X[e.b]-X[e.a],Z[e.b]-Z[e.a]);W.adj[e.a].push(i);W.adj[e.b].push(i);if(e.dist<0){const d=districtAt((X[e.a]+X[e.b])/2,(Z[e.a]+Z[e.b])/2);e.dist=d>=0&&e.cls!=='motorway'?d:-1;}
    if(e.cls==='street'&&terrainH(X[e.a],Z[e.a])>120)e.cls='country'});
  // heights: follow the land, but smooth
  const fix=new Uint8Array(n);for(let i=0;i<n;i++)W.ny[i]=Math.max(2.2,terrainH(X[i],Z[i]));
  for(const e of E)if(e.bridge){fix[e.a]=fix[e.b]=1;const y=Math.max(8.6,W.ny[e.a],W.ny[e.b]);W.ny[e.a]=W.ny[e.b]=y}
  const T0=W.ny.slice();for(let k=0;k<160;k++){const o=W.ny.slice();for(let i=0;i<n;i++){if(fix[i])continue;let s=0,w=0;for(const ei of W.adj[i]){const e=E[ei],j=e.a===i?e.b:e.a,q=1/Math.max(12,e.len);s+=o[j]*q;w+=q}const steep=W.adj[i].some(ei=>{const e=E[ei];return Math.abs(o[e.a]-o[e.b])/e.len>0.085});W.ny[i]=lerp(T0[i],s/w,steep||k>110?0.985:0.6)}}
  for(let k=0;k<260;k++)for(const e of E){const d=W.ny[e.b]-W.ny[e.a],lim=e.len*0.115;if(Math.abs(d)>lim){const x=(Math.abs(d)-lim)*Math.sign(d)*0.5;if(!fix[e.a]&&!fix[e.b]){W.ny[e.a]+=x;W.ny[e.b]-=x}else if(!fix[e.a])W.ny[e.a]+=2*x;else if(!fix[e.b])W.ny[e.b]-=2*x}}
  // junction trims so arms do not overlap
  W.eGrid=new Grid(32);
  for(const e of E){e.trimA=e.trimB=0}
  W.arms=[];
  for(let i=0;i<n;i++){const arms=W.adj[i].map(ei=>{const e=E[ei],o=e.a===i?e.b:e.a;return{e,ang:Math.atan2(Z[o]-Z[i],X[o]-X[i]),ux:(X[o]-X[i])/e.len,uz:(Z[o]-Z[i])/e.len,t:0}}).sort((a,b)=>a.ang-b.ang);const m=arms.length;W.arms.push(arms);
    if(m===2){let t=Math.abs(wrapPi(arms[1].ang-arms[0].ang));const w=e=>CONFIG.roads[e.cls].hw+CONFIG.roads[e.cls].walk;const q=t<0.2?20:Math.max(w(arms[0].e),w(arms[1].e))/Math.tan(t/2);const tr=Math.min(q,arms[0].e.len*0.42,arms[1].e.len*0.42)+0.02;arms[0].t=arms[1].t=clamp(tr,0.02,26);if(Math.abs(t-Math.PI)<0.35&&arms[0].e.cls===arms[1].e.cls)arms[0].t=arms[1].t=0.0}
    else if(m>2)for(let k=0;k<m;k++){const A=arms[k],B=arms[(k+1)%m];let t=B.ang-A.ang;if(t<=0)t+=TAU;if(t>Math.PI*0.97)continue;const wa=CONFIG.roads[A.e.cls],wb=CONFIG.roads[B.e.cls],a=wa.hw+wa.walk,b=wb.hw+wb.walk,s=Math.sin(t),c=Math.cos(t);A.t=Math.max(A.t,(b+a*c)/s);B.t=Math.max(B.t,(a+b*c)/s)}
    for(const A of arms){if(m>2)A.t=clamp(A.t+0.6,2,Math.min(34,A.e.len*0.46));if(A.e.a===i)A.e.trimA=A.t;else A.e.trimB=A.t}}
  for(const e of E){const c=CONFIG.roads[e.cls],r=c.hw+c.walk+4;W.eGrid.add(e.id,Math.min(X[e.a],X[e.b])-r,Math.min(Z[e.a],Z[e.b])-r,Math.max(X[e.a],X[e.b])+r,Math.max(Z[e.a],Z[e.b])+r)}
  W.nGrid=new Grid(128);for(let i=0;i<n;i++)W.nGrid.add(i,X[i],Z[i],X[i],Z[i]);
  W.nsig=new Uint8Array(n);for(let i=0;i<n;i++){const ms=W.adj[i].filter(ei=>E[ei].cls==='main'||E[ei].cls==='motorway').length;if(W.adj[i].length>=3&&ms>=2)W.nsig[i]=1}
  carve();
}
function carve(){ // press the terrain to the roads
  const best=new Float32Array(GN*GN).fill(1e9),by=new Float32Array(GN*GN),o={};
  for(const e of W.edges){if(e.bridge)continue;const c=CONFIG.roads[e.cls],full=c.hw+c.walk+9,R=full+(e.dist>=0?26:42);const ax=W.nx[e.a],az=W.nz[e.a],bx=W.nx[e.b],bz=W.nz[e.b];
    const i0=Math.floor((Math.min(ax,bx)-R+HALF)/GC),i1=Math.ceil((Math.max(ax,bx)+R+HALF)/GC),j0=Math.floor((Math.min(az,bz)-R+HALF)/GC),j1=Math.ceil((Math.max(az,bz)+R+HALF)/GC);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=segDist(i*GC-HALF,j*GC-HALF,ax,az,bx,bz,o);if(d>R)continue;const k=j*GN+i,q=Math.max(0,(d-full)/(R-full));if(q===0){const w=1/(0.5+d);if(best[k]!==0||!W.cw)
          {if(best[k]>0){best[k]=0;by[k]=0;CW[k]=0}}by[k]+=lerp(W.ny[e.a],W.ny[e.b],o.t)*w*w;CW[k]+=w*w}else if(q<best[k]&&best[k]>0){best[k]=q;by[k]=lerp(W.ny[e.a],W.ny[e.b],o.t);CW[k]=1}}}
  for(let k=0;k<best.length;k++)if(best[k]<1){const y=by[k]/CW[k]-0.22;W.H[k]=lerp(y,W.H[k],smooth(0,1,best[k]))}
  pressRoads();
}
function pressRoads(){const o={};for(const up of[1,0]) // never let the ground rise through a carriageway or footpath
  for(const e of W.edges){if(e.bridge)continue;const c=CONFIG.roads[e.cls],R=c.hw+c.walk+13;const ax=W.nx[e.a],az=W.nz[e.a],bx=W.nx[e.b],bz=W.nz[e.b];
    const i0=Math.floor((Math.min(ax,bx)-R+HALF)/GC),i1=Math.ceil((Math.max(ax,bx)+R+HALF)/GC),j0=Math.floor((Math.min(az,bz)-R+HALF)/GC),j1=Math.ceil((Math.max(az,bz)+R+HALF)/GC);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=segDist(i*GC-HALF,j*GC-HALF,ax,az,bx,bz,o);if(d>R)continue;const k=j*GN+i,y=lerp(W.ny[e.a],W.ny[e.b],o.t)-0.16;if(up){const g=y-0.05-Math.max(0,d-c.hw-c.walk-1.5)*0.13;if(W.H[k]<g)W.H[k]=g}else if(d<c.hw+c.walk+7&&W.H[k]>y)W.H[k]=y}}
}
const CW=new Float32Array(GN*GN);
// ground height including roads, kerbs and bridge decks. y is where the asker stands, so people can pass under bridges
const _g={};
function groundH(x,z,y=1e9){
  let h=terrainH(x,z),road=-1e9,kind=0,bd=1e9;
  for(const ei of W.eGrid.at(x,z)){const e=W.edges[ei],c=CONFIG.roads[e.cls];const d=segDist(x,z,W.nx[e.a],W.nz[e.a],W.nx[e.b],W.nz[e.b],_g);const lim=c.hw+(c.walk||0);if(d>lim)continue;
    const ry=lerp(W.ny[e.a],W.ny[e.b],_g.t);if(e.bridge&&y<ry-2.2)continue;const on=d<=c.hw;
    if(on){if(kind!==1||d<bd){road=kind===1?Math.max(road,ry):ry;kind=1;bd=d}}else if(kind!==1){road=Math.max(road,ry+0.15);kind=2}}
  if(Math.abs(z-RUNWAY.z)<RUNWAY.w/2&&Math.abs(x-RUNWAY.rx)<RUNWAY.rl/2){road=9.14;kind=1}
  for(const s of W.sites)if(s.len&&s.w){const c=Math.cos(s.rot),q=Math.sin(s.rot),dx=x-s.x,dz=z-s.z,v=dx*q+dz*c,u=dx*c-dz*q;if(v>-12&&v<s.len&&Math.abs(u)<s.w/2){const top=s.k==='pier'?3.6:1.5;if(top>road&&y>top-1.6){road=top;kind=3}}}
  groundH.kind=kind;return kind?Math.max(road,kind===3?road:h):h}
groundH.kind=0;
// ---- path finding on the road graph ----
const NAV={g:null,from:null,st:null,tick:0,heap:new Heap(),cache:new Map()};
function navInit(){const n=W.nx.length;NAV.g=new Float32Array(n);NAV.from=new Int32Array(n);NAV.st=new Int32Array(n);NAV.tick=0;NAV.cache.clear()}
function nearNode(x,z,car){let b=-1,bd=1e9;for(let r=128;r<3000&&b<0;r*=2){for(const n of W.nGrid.query(x,z,r,_nn)){const d=dist2(x,z,W.nx[n],W.nz[n]);if(d<bd){bd=d;b=n}}}return b}
const _nn=[];
function nearEdge(x,z,filter){let b=null,bd=1e9;for(let r=40;r<900&&!b;r*=2.2)for(const ei of W.eGrid.query(x,z,r,_ne)){const e=W.edges[ei];if(filter&&!filter(e))continue;const d=segDist(x,z,W.nx[e.a],W.nz[e.a],W.nx[e.b],W.nz[e.b],_g);if(d<bd){bd=d;b=e;nearEdge.t=_g.t;nearEdge.d=d}}return b}
const _ne=[];
// returns a list of node ids from a to b; blocked is an optional set of edge ids
function route(a,b,car=true,blocked=null){
  if(a<0||b<0)return null;if(a===b)return[a];const key=blocked?null:(car?1e8:0)+a*1e4+b;if(key!==null){const c=NAV.cache.get(key);if(c)return c}
  const{g,from,st,heap}=NAV,T=++NAV.tick,tx=W.nx[b],tz=W.nz[b],vm=car?26:1.4;heap.clear();g[a]=0;st[a]=T;from[a]=-1;heap.push(0,a);let ok=false;
  while(heap.size){const i=heap.pop();if(i===b){ok=true;break}const gi=g[i];for(const ei of W.adj[i]){const e=W.edges[ei];if(blocked&&blocked.has(ei))continue;const j=e.a===i?e.b:e.a;const v=car?CONFIG.roads[e.cls].v*0.85:(e.cls==='motorway'?0.5:1.4);const q=gi+e.len/v+(car&&W.nsig[j]?3:0);if(st[j]!==T||q<g[j]-1e-4){st[j]=T;g[j]=q;from[j]=i;heap.push(q+hyp(W.nx[j]-tx,W.nz[j]-tz)/vm,j)}}}
  if(!ok)return null;const p=[];for(let i=b;i>=0;i=from[i])p.push(i);p.reverse();if(key!==null){if(NAV.cache.size>1500)NAV.cache.delete(NAV.cache.keys().next().value);NAV.cache.set(key,p)}return p}
const edgeBetween=(a,b)=>{for(const ei of W.adj[a]){const e=W.edges[ei];if(e.a===b||e.b===b)return e}return null};
function routeLen(p){let l=0;for(let i=1;i<p.length;i++)l+=hyp(W.nx[p[i]]-W.nx[p[i-1]],W.nz[p[i]]-W.nz[p[i-1]]);return l}
function pathLane(p,off,out=[]){ // node path to points kept to one side of the road. off<0 is the left-hand lane offset factor
  out.length=0;for(let i=0;i<p.length-1;i++){const e=edgeBetween(p[i],p[i+1]);if(!e)continue;const f=e.a===p[i];const ax=W.nx[p[i]],az=W.nz[p[i]],bx=W.nx[p[i+1]],bz=W.nz[p[i+1]],ux=(bx-ax)/e.len,uz=(bz-az)/e.len;const t0=f?e.trimA:e.trimB,t1=f?e.trimB:e.trimA;const o=off(e);
    out.push({x:ax+ux*t0+uz*o,z:az+uz*t0-ux*o,e:e.id,n:p[i],v:CONFIG.roads[e.cls].v});out.push({x:bx-ux*t1+uz*o,z:bz-uz*t1-ux*o,e:e.id,n:p[i+1],stop:1,v:CONFIG.roads[e.cls].v})}return out}
// traffic keeps left. lane offset measured to the driver's left
const laneOff=(e,lane=0)=>{const c=CONFIG.roads[e.cls];return e.cls==='motorway'?3.2+lane*3.7:e.cls==='main'?1.7+lane*3.0:e.cls==='street'?1.35:c.hw*0.46};
const walkOff=(e,side)=>{const c=CONFIG.roads[e.cls];return side*(c.walk?c.hw+c.walk*0.55:c.hw+0.9)};
// signals: arms pointing the same way share a phase
function signalState(n,e){const E=W.edges[e],o=E.a===n?E.b:E.a;const a=Math.atan2(W.nz[o]-W.nz[n],W.nx[o]-W.nx[n]);const first=W.arms[n][0].ang;let k=Math.abs(wrapPi((a-first)*2))<Math.PI/2?0:1;const G=SIGT.go,t=sigClock(n);if(t>=G*2)return 0;const p=t<G?0:1,q=t%G;if(k!==p)return 0;return q<G-3.6?2:q<G-1.6?1:0} // then everyone stops and people walk
