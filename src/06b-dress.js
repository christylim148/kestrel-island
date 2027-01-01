// ===== DRESSING =====
// Gives every district its own colours, trees, wall paintings, centrepiece and street life.
// It runs after the city is laid out and uses its own random numbers, so streets, homes and old saves stay as they were.
const DRESS={ // by style. wall colours by material, shopfronts, roofs, doors, pavement, trees and what stands on the street
  office:{w:{stone:['#f0e6d0','#dcd2c0','#e9d6b0','#d3dade','#e6cba6'],brick:['#c65a42','#d99a62','#b5503c','#efe2c6'],render:['#f3e7cf','#3f8d94','#e4b04a','#d8e4e6','#c9543f'],curtain:['#5fb4d0','#4f9fc0','#7cc8d8','#6fa4dc','#58bfae']},roof:['#5d6266'],front:['#123a5c','#e8b23c','#1f2a33','#c8392b','#2f8c86'],walk:['stone','#e9e4da'],tree:[0,5,0],gable:['mural','win','ad','win'],
    st:{flowerB:4,flowerA:3,kiosk:1,column:2,aboard:2,cafe:3,bench:2,bikes:2,topiary:3,postbox:1}},
  brick:{w:{brick:['#b05a42','#a04c38','#c4704e','#8f4a3c','#d69468'],render:['#1f7a80','#e0a83a','#f2e6cb','#2f5f8a','#c8492f']},roof:['#7a4030','#5a4a46','#8a5038'],front:['#0f5f66','#d99a2b','#7a1f1a','#1e3350','#e9dcc0','#2f6b3f'],walk:['brick','#c79a82'],tree:[5,0],gable:['mural','ad','mural','ivy'],
    st:{crates:4,barrel:2,aboard:3,cafe:4,stall:4,flowerB:2,lobster:2,bikes:1,phonebox:1,postbox:1,bench:1}},
  towers:{w:{concrete:['#dcd6ca','#cdd6dc','#e8d9c0','#d4cbe0'],render:['#ffb55a','#5cc4c0','#f07f6a','#8f7fd0','#f7e0a0','#7fc27a'],brick:['#c86a4a','#dca06a','#a8503c']},roof:['#6a5a58'],front:['#5b2a86','#ffb02e','#0f8f8a','#e4473a','#2457a6','#3f8f3f'],walk:['paving','#ded6e2'],tree:[0,3,0],gable:['mural','mural','win'],
    st:{stall:5,crates:4,aboard:2,flowerC:3,bikes:3,bench:3,kiosk:1,vend:2,phonebox:1}},
  villas:{w:{render:['#fff6e6','#f6dcc6','#f2e0e4','#e6efe8','#fbeac0'],brick:['#c8785a','#e0b08a']},roof:['#3f4a52','#8a4a36','#54616a'],front:['#1f5a43','#d9788f'],walk:['stone','#f0e6d8'],tree:[3,0,3,0],gable:['win','ivy','ivy'],
    st:{flowerA:5,topiary:5,bush:6,bench:2,postbox:1}},
  suburb:{w:{brick:['#c87458','#dc9c78','#b66650','#e6c39c','#d08a6a'],render:['#fff0cf','#cfe6ee','#f7cfc0','#dcecc8','#f9e39a']},roof:['#9a4a34','#6f4a40','#4e5a62','#8a5a3a'],front:['#2f6fa8','#ffd95a','#c8392b','#2f8c5a'],walk:['paving','#e8dfd0'],tree:[0,3,1,0],gable:['win','ivy','win'],
    st:{bush:7,flowerA:3,flowerB:3,flowerC:2,bench:2,postbox:2,bikes:1}},
  campus:{w:{brick:['#b25a46','#c27050','#dcae84','#9c4f40'],render:['#fff1d8','#e9c25a','#7fb0a0','#e58a6a']},roof:['#7f3f30','#4f5a55'],front:['#a33b2c','#2b4a3a','#f6e7c8','#e0a030','#3a5f9c'],walk:['brick','#d8b49a'],tree:[3,3,0,5],gable:['ivy','mural','win'],
    st:{bikes:6,cafe:5,aboard:4,bench:3,flowerA:4,column:2,kiosk:1,books:3}},
  factory:{w:{metal:['#c4663a','#3a8f90','#d9a23a','#6f8f9c','#a8503c'],brick:['#a85a44','#c07a54'],render:['#e9c07a','#d97a4a']},roof:['#7a4a38','#5f6a6a'],front:['#b5531d','#2f8c86'],walk:['paving','#d8cbb8'],tree:[5,1],gable:['mural','ad','ad'],
    st:{barrel:4,pallet:5,spool:4,gear:2,flowerB:2,vend:1,cone:2}},
  port:{w:{metal:['#1f6f90','#ff7a2f','#d8dde0','#2f9a8a','#c8392b'],brick:['#b0553a','#8f4030'],render:['#dfe9ee','#f2b04a']},roof:['#4f5f68'],front:['#0f4d68','#ff7a2f'],walk:['concrete','#cfd2d0'],tree:[1],gable:['mural','ad','ad'],
    st:{spool:4,lobster:3,pallet:4,cone:3,barrel:3,anchor:1}},
  resort:{w:{render:['#ffd9c9','#fff2cc','#bfeae6','#ffc8d2','#d6ecff','#fff8ee','#f9d27a'],brick:['#e89a78','#f2c9a0']},roof:['#d9694a','#3fa0a0','#c9573a'],front:['#1aa3a8','#ff8a5c','#ffd166','#ef476f','#118ab2'],walk:['planks','#f0cfa0'],tree:[4,4,4,0],gable:['mural','win','mural'],
    st:{deck:6,cafe:5,surf:3,flowerA:2,flowerB:3,icecart:3,scope:2,aboard:2,bench:2,stall:2}},
  fishing:{w:{render:['#ffb7a8','#8fd0d8','#fff3c9','#a8dcc0','#f7c95a','#ff9a7a','#c9d8ff','#ffffff'],brick:['#e9a07a','#f2d2a0']},roof:['#4a5a66','#8a4a3a','#3f6a70'],front:['#1f7f9c','#e4572e','#f7c95a','#2f6b4a'],walk:['stone','#e6ddc9'],tree:[1,0],gable:['mural','win','ivy'],
    st:{lobster:8,buoys:5,nets:4,flowerA:3,flowerB:2,bench:2,barrel:1,anchor:1}},
  farm:{w:{timber:['#b5332a','#c8453a','#8f2c26','#d9a04a'],stone:['#e6d2a8','#d9c08e'],brick:['#c8684a','#e0a070'],render:['#fff2d0','#f2dca0'],metal:['#c8453a','#8fa86a']},roof:['#5a6a5a','#8a4a30'],front:['#3f7a2e','#f4c542'],walk:['dirt','#e6cfa4'],tree:[0,5,0,3],gable:['ad','none','ivy'],
    st:{sun:7,hive:3,crates:4,scare:1,flowerB:3,churn:3}},
  marsh:{w:{timber:['#3f8f8a','#c98a2b','#7fa86a','#b5573a','#5f7f9c'],metal:['#8f6a4a','#4f8f8a','#b5883a'],brick:['#a86a4a','#c9956a'],render:['#dfe6c9','#c9d8c0']},roof:['#5a5a4a','#6a4a38'],front:['#2f6b62','#c98a2b'],walk:['planks','#b8ac8a'],tree:[1,5,1],gable:['mural','ivy','none'],
    st:{boatup:3,barrel:4,nets:3,spool:3,flowerC:3,lantern:4,pallet:2}},
  airport:{w:{render:['#ffd0d8','#bfeeea','#fff0d0','#ffe08a','#e9dcff'],metal:['#dfe6ea','#58b8bc','#ff8aa0'],brick:['#e08a68','#f0c090']},roof:['#4f6a72','#c9556a'],front:['#d6336c','#27b3b8','#ffb02e'],walk:['paving','#ece4e0'],tree:[4,4,1],gable:['mural','none','win'],
    st:{deck:2,flowerB:3,flowerC:2,vend:3,bench:2,column:2,flag:2}},
  mountain:{w:{timber:['#b5713a','#8f5228','#c98a4a','#7a4020'],render:['#fff4e0','#f0dcc0'],stone:['#d8d4cc'],brick:['#b0644a']},roof:['#4a5560','#6a3a30','#3f5a4a'],front:['#3c4f7a','#c0392b'],walk:['stone','#d6d4d0'],tree:[2,2,5],gable:['win','none'],
    st:{logs:6,sled:2,lantern:4,flowerA:4,bench:3,cairn:3}}};
for(const k of['flowerA','flowerB','flowerC','cafe','stall','kiosk','column','postbox','phonebox','bikes','aboard','topiary','bush','crates','lobster','buoys','nets','surf','deck','icecart','scope','vend','spool','gear','sun','hive','scare','churn','lantern','logs','sled','cairn','boatup','anchor','books','flag','basket','lights','bunting','plaque','monbase','walkpole'])PROP[k]=Object.keys(PROP).length;
for(let i=0;i<14;i++)PROP['ban'+i]=Object.keys(PROP).length;
PROPN.length=0;PROPN.push(...Object.keys(PROP));
const MONN=['The Hour Glass','The Anchor of the Kestrel','The Loom','The Glasshouse Fountain','The Bandstand','The Open Book','The Great Gear','The Crane Dancer','The Shell Fountain','The Fishwives','The Wheatsheaf','The Water Line','The First Flight','The Beacon'];
function wallOpen(b,k){ // can this side be seen, or does a neighbour stand against it
  const c=Math.cos(b.rot),s=Math.sin(b.rot),u=(k===1?1:-1)*(b.w/2+1.6);for(const v of[-b.d*.28,b.d*.12,b.d*.38]){const x=b.x+u*c+v*s,z=b.z-u*s+v*c;for(const o of W.bGrid.at(x,z)){if(o===b)continue;const C=Math.cos(o.rot),Q=Math.sin(o.rot),dx=x-o.x,dz=z-o.z;if(Math.abs(dx*C-dz*Q)<o.w/2&&Math.abs(dx*Q+dz*C)<o.d/2)return false}}return true}
function dressIsland(rng){
  const ds=i=>CONFIG.districts[i]?.style||'suburb';let mi=0,wi=0;
  // ---- colours and side walls ----
  for(const b of W.buildings){const D=DRESS[ds(b.dist)],r=new RNG(b.seed*3+17);b.front=r.pick(D.front);b.roofc=r.pick(D.roof);b.trim=r.f();
    if(b.t!=='landmark'){const L=D.w[b.wall]||D.w.render;if(L)b.tint=r.pick(L)}
    if(b.t==='landmark'&&b.k!=='gala'||b.wall==='curtain')continue;b.side=[0,0,0,0];
    for(const k of[1,3]){if(!wallOpen(b,k))continue;const bare=b.use==='shopflat'||b.use==='industry'||b.use==='farm'||b.t==='row'||b.t==='court'||b.t==='slab'||b.t==='flats';let q=r.pick(D.gable);if(!bare&&q!=='ivy')q='win';if(b.h<5.4&&(q==='mural'||q==='ad'))q='ivy';
      if(q==='mural'&&r.chance(b.t==='slab'?0.75:0.62))b.side[k]=b.d>b.h*1.25&&b.d>13?'w'+(wi++%3):'m'+(mi++*7+b.dist*3)%15;else if(q==='ad')b.side[k]=b.d>b.h*1.25?'w'+(wi++%3):'m'+(mi++*7+b.dist*5+4)%15;else if(q==='ivy'&&r.chance(.7))b.side[k]='ivy';else if(q!=='none'&&b.use==='shopflat')b.side[k]='win'}}
  // ---- trees that belong to the place ----
  for(let i=0;i<W.nTrees;i++){const t=i*5,x=W.trees[t],z=W.trees[t+2],k=W.trees[t+4];if(k===2)continue;const d=districtAt(x,z);if(d<0)continue;const D=CONFIG.districts[d],near=hyp(x-D.x,z-D.z)<D.r*1.5;const h=hash1(i*13+5);if(near||h<.25){const L=DRESS[D.style].tree;W.trees[t+4]=L[Math.floor(hash1(i*7+1)*L.length)];if(W.trees[t+4]===4)W.trees[t+3]*=1.15}}
  // ---- street life ----
  const nearRoad=(x,z,m)=>{for(const e of W.eGrid.at(x,z)){const E=W.edges[e],c=CONFIG.roads[E.cls];if(segDist(x,z,W.nx[E.a],W.nz[E.a],W.nx[E.b],W.nz[E.b])<c.hw+c.walk+m)return true}return false};
  const inB=(x,z,m)=>{for(const b of W.bGrid.at(x,z)){const c=Math.cos(b.rot),s=Math.sin(b.rot),dx=x-b.x,dz=z-b.z;if(Math.abs(dx*c-dz*s)<b.w/2+m&&Math.abs(dx*s+dz*c)<b.d/2+m)return true}return false};
  const used=new Grid(8),clear=(x,z,r)=>{for(const q of used.query(x,z,r+3.2,[]))if(hyp(q.x-x,q.z-z)<r+q.r)return false;for(const i of W.pGrid.at(x,z)){const p=W.props[i];if(hyp(p.x-x,p.z-z)<r+.5)return false}for(const i of W.tGrid.at(x,z)){if(hyp(W.trees[i*5]-x,W.trees[i*5+2]-z)<r+.4)return false}for(const i of W.cGrid.at(x,z)){const p=W.parked[i];if(hyp(p.x-x,p.z-z)<r+2.4)return false}return true};
  const add=(k,x,z,rot,y,s=1,r=.8,o)=>{const p={k:PROP[k],x,z,rot,y:y??terrainH(x,z),s,...o};const i=W.props.push(p)-1;W.pGrid.add(i,x,z,x,z);if(r)used.add({x,z,r},x,z,x,z);return p};
  const SZ={cafe:1.5,stall:1.7,kiosk:1.4,column:.7,bikes:1.2,topiary:.5,bush:.7,crates:.8,lobster:.8,nets:1,surf:.9,deck:1,icecart:1,boatup:2,logs:1.1,spool:.8,gear:1,sun:.9,flowerA:.8,flowerB:.8,flowerC:.8,books:.9,phonebox:.6};
  W.plaques=[];W.centres=[];
  // one centrepiece per district, in the open and close to a footpath
  for(const D of CONFIG.districts){let best=null;for(let i=0;i<2600&&!best;i++){const q=12+i*.1*Math.min(1,D.r/340),a=i*2.4,x=D.x+Math.cos(a)*q,z=D.z+Math.sin(a)*q;if(terrainH(x,z)<(i<1900?1.4:.9)||nearRoad(x,z,5.4)||inB(x,z,i<1900?5.6:4.6)||!nearRoad(x,z,i<1300?17:34))continue;terrainN(x,z,_dn);if(_dn.y<(i<1600?.985:.95))continue;best={x,z}}
    for(let i=0;i<6000&&!best;i++){const q=i*.12,a=i*2.4,x=D.x+Math.cos(a)*q,z=D.z+Math.sin(a)*q;if(terrainH(x,z)<.75||nearRoad(x,z,5)||inB(x,z,4.4)||!nearRoad(x,z,60))continue;terrainN(x,z,_dn);if(_dn.y>.93)best={x,z}}
    if(!best){W.genNotes.push('no centre for '+D.name);continue}
    for(let i=W.props.length-1;i>=0;i--){const p=W.props[i];if(hyp(p.x-best.x,p.z-best.z)<5.6)p.gone=1}for(let i=0;i<W.nTrees;i++)if(hyp(W.trees[i*5]-best.x,W.trees[i*5+2]-best.z)<6.2)W.trees[i*5+1]=-90;W.parked.forEach(p=>{if(hyp(p.x-best.x,p.z-best.z)<7.5)p.gone=1});
    const y=terrainH(best.x,best.z);W.sites.push({k:'mon',n:MONN[D.id],x:best.x,z:best.z,y,rot:D.ang,r:5.2,i:D.id});used.add({x:best.x,z:best.z,r:5},best.x,best.z,best.x,best.z);add('monbase',best.x,best.z,0,y,1,0);W.centres[D.id]=best;
    for(let i=0;i<8;i++){const a=i*TAU/8+.39,x=best.x+Math.cos(a)*6.6,z=best.z+Math.sin(a)*6.6;if(nearRoad(x,z,.5)||inB(x,z,.8))continue;if(i%2)add('bench',x,z,Math.atan2(best.x-x,best.z-z),undefined,1,1);else add(['flowerA','flowerB','flowerC'][(i/2+D.id)%3],x,z,-a,undefined,1,1)}
    W.plaques.push({x:best.x+Math.cos(.9)*4.4,z:best.z+Math.sin(.9)*4.4,d:D.id,n:0})}
  // the kerb side of every walkable street
  for(const E of W.edges){const c=CONFIG.roads[E.cls];if(!c.walk||E.bridge||E.dist<0)continue;const st=ds(E.dist),D=DRESS[st],ks=Object.keys(D.st),ws=ks.map(k=>D.st[k]);const ax=W.nx[E.a],az=W.nz[E.a],ux=(W.nx[E.b]-ax)/E.len,uz=(W.nz[E.b]-az)/E.len,ya=W.ny[E.a],yb=W.ny[E.b],face=Math.atan2(ux,uz);const mx=(ax+W.nx[E.b])/2,mz=(az+W.nz[E.b])/2,DD=CONFIG.districts[E.dist],core=hyp(mx-DD.x,mz-DD.z)<DD.r*1.25;
    const pt=(s,o)=>({x:ax+ux*s-uz*o,z:az+uz*s+ux*o,y:lerp(ya,yb,s/E.len)+.15});
    for(const sd of[1,-1]){const toRoad=Math.atan2(uz*sd,-ux*sd);
      // the kerb line: things that fit a narrow strip
      for(let s=E.trimA+8;s<E.len-E.trimB-8;s+=rng.r(core?7:15,core?16:34)){const k=rng.pick(['flowerA','flowerB','flowerC','postbox','bikes','aboard','column','bench','topiary'].filter(q=>D.st[q]).concat(['flowerB']));const p=pt(s,(c.hw+(c.walk>3?.75:.6))*sd);if(!clear(p.x,p.z,1))continue;if((k==='bikes'||k==='column')&&c.walk<3)continue;add(k,p.x,p.z,k==='bench'||k==='postbox'?toRoad+Math.PI:face,p.y,.92,1)}
      // against the buildings: stalls, tables, crates
      for(let s=E.trimA+7;s<E.len-E.trimB-7;s+=rng.r(core?5:12,core?13:30)){const k=ks[rng.weighted(ws)];const need=SZ[k]||.6;const off=c.hw+c.walk+(c.walk>3?-.95:.35)+need*.25;const p=pt(s,off*sd);if(onRoadAt(p.x,p.z,.9)||!clear(p.x,p.z,need))continue;if(inB(p.x,p.z,.15))continue;if(c.walk<=3&&Math.abs(terrainH(p.x,p.z)-p.y)>.7)continue;add(k,p.x,p.z,toRoad+(k==='bikes'?0:0),c.walk>3?p.y:terrainH(p.x,p.z),1,need)}}
    // banners and baskets on the lamps, lights and bunting across the street
    if(core){const gap=E.cls==='main'?27:27;let i=0;for(let s=E.trimA+5;s<E.len-E.trimB-3;s+=gap,i++){const sd=E.cls==='main'?(i%2?1:-1):1,p=pt(s,(c.hw+.45)*sd);add((i+E.id)%3===2?'basket':'ban'+E.dist,p.x,p.z,face,p.y,E.cls==='street'?.9:1,0)}
      const hang={brick:.9,towers:.55,campus:.7,resort:.9,fishing:.9,office:.35,suburb:.25,marsh:.5,mountain:.6,farm:.4,airport:.3,factory:.25,villas:.1,port:0}[st];
      if(rng.chance(hang))for(let s=E.trimA+12;s<E.len-E.trimB-12;s+=rng.r(17,26)){const p=pt(s,0);add(rng.chance(.55)?'lights':'bunting',p.x,p.z,face,p.y-.15,1,0,{sx:(c.hw+c.walk)*2/20,c:E.id%4})}}}
  // yards, corners and open ground inside the districts
  for(const D of CONFIG.districts){const T=DRESS[D.style],ks=Object.keys(T.st),ws=ks.map(k=>T.st[k]);for(let i=0;i<1500;i++){const a=rng.f()*TAU,q=Math.sqrt(rng.f())*D.r*1.15,x=D.x+Math.cos(a)*q,z=D.z+Math.sin(a)*q;if(terrainH(x,z)<1.3||nearRoad(x,z,1.1)||inB(x,z,1.1)||Math.abs(z-RUNWAY.z)<90&&Math.abs(x-RUNWAY.x)<640)continue;const k=ks[rng.weighted(ws)],need=SZ[k]||.7;if(!clear(x,z,need+.6))continue;const n=['bush','sun','flowerA','flowerB','flowerC','lobster','deck','logs'].includes(k)?rng.i(1,4):1;for(let j=0;j<n;j++){const X=x+(j?rng.r(-2.4,2.4):0),Z=z+(j?rng.r(-2.4,2.4):0);if(j&&(!clear(X,Z,need)||nearRoad(X,Z,.9)||inB(X,Z,.8)))continue;add(k,X,Z,rng.r(0,6.2),undefined,rng.r(.85,1.15),need)}}}
  // front gardens in flower
  for(const b of W.buildings){if(!b.garden&&b.t!=='cottage')continue;const r=new RNG(b.seed+9),c=Math.cos(b.rot),s=Math.sin(b.rot);for(let i=0;i<(b.gate?7:4);i++){const u=r.r(-b.w/2,b.w/2),v=b.d/2+r.r(.7,Math.max(.9,Math.min(4,b.set-1)));if(Math.abs(u-b.doorOff)<1.5)continue;const x=b.x+u*c+v*s,z=b.z-u*s+v*c;if(nearRoad(x,z,.3)||inB(x,z,.35)||!clear(x,z,.5))continue;add(r.pick(['bush','bush','sun','topiary','flowerA','flowerB']),x,z,r.r(0,6),undefined,r.r(.7,1),.5)}}
  // history plaques: one at each centrepiece, more beside the landmarks
  for(const k of['hq','meridian','bank','council','courthouse','st1','hospital','school6','power','water','ferry','terminal','customs','gala','ranger','school1','st3','st2']){const b=W.lm[k];if(!b)continue;const c=Math.cos(b.rot),s=Math.sin(b.rot);for(const u of[b.doorOff+3.1,b.doorOff-3.1,b.doorOff+5,b.doorOff-5]){const x=b.x+u*c+(b.d/2+1.1)*s,z=b.z-u*s+(b.d/2+1.1)*c;if(onRoadAt(x,z,.3)||inB(x,z,.2))continue;W.plaques.push({x,z,lm:k,rot:b.rot});break}}
  for(const q of W.sites){const k={pier:'pier',lighthouse:'lighthouse',dam:'dam',stadium:'stadium',ferryquay:'quay',runway:null}[q.k];if(!k)continue;const a=q.rot,R=q.k==='stadium'?64:q.k==='lighthouse'?8:q.k==='dam'?24:-9;let x=q.x+Math.sin(a)*R,z=q.z+Math.cos(a)*R;if(q.k==='pier'||q.k==='ferryquay'){x+=Math.cos(a)*(q.w/2+1.4);z-=Math.sin(a)*(q.w/2+1.4)}if(terrainH(x,z)<.8)continue;W.plaques.push({x,z,lm:k,rot:a+Math.PI})}
  for(const q of W.plaques)add('plaque',q.x,q.z,q.rot??Math.atan2(q.x-(W.centres[q.d]?.x??0),q.z-(W.centres[q.d]?.z??0)),undefined,1,.4)}
const _dn={};
function onRoadAt(x,z,m){for(const e of W.eGrid.at(x,z)){const E=W.edges[e];if(segDist(x,z,W.nx[E.a],W.nz[E.a],W.nx[E.b],W.nz[E.b])<CONFIG.roads[E.cls].hw+m)return true}return false}
GEN_STEPS.push(['Painting walls and planting flowers',()=>dressIsland(new RNG(CONFIG.seed+15))]);
