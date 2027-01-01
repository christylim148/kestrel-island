// ===== POPULATION SIM =====
// 6,000 residents in typed arrays. The same record drives them near, middle and far.
let P=null; // population arrays
const PF={ // field, type
  age:Uint8Array,sex:Uint8Array,home:Uint16Array,work:Int16Array,wageF:Float32Array,money:Float32Array,debt:Float32Array,hunger:Float32Array,energy:Float32Array,temper:Float32Array,trust:Float32Array,
  grudge:Float32Array,gwho:Int16Array,nerve:Float32Array,crew:Int8Array,car:Int8Array,rec:Uint8Array,st:Uint8Array,place:Uint16Array,from:Uint16Array,t0:Float64Array,t1:Float64Array,why:Uint8Array,until:Float64Array,cool:Float64Array,ev:Int32Array,fam:Int16Array,known:Uint8Array,help:Uint8Array,busy:Uint16Array,mood:Int8Array};
const ST_={home:0,work:1,travel:2,eat:3,out:4,jail:5,hosp:6,school:7,crime:8,shop:9,gone:10};
const STN=['at home','at work','travelling','eating','out and about','in prison','in hospital','at school','up to something','shopping','away'];
const WHY={none:0,work:1,home:2,eat:3,shop:4,fun:5,school:6,crime:7,flee:8,visit:9};
const FIRSTM=['Adan','Bram','Cato','Dov','Elias','Finn','Gareth','Hugo','Idris','Jonas','Kofi','Luca','Marek','Nils','Oren','Pavel','Quinn','Rafi','Soren','Tomas','Uri','Viktor','Wes','Yusuf','Zane','Amit','Bilal','Cyrus','Dario','Emeka','Farid','Goran','Haru','Ivo','Jamal','Kenji','Leif','Mateo','Nikhil','Omar'],
  FIRSTF=['Anya','Bea','Clara','Dara','Esme','Freya','Greta','Hana','Imani','June','Kaya','Lena','Mira','Nadia','Odette','Priya','Ruth','Sana','Tess','Uma','Vera','Willa','Yara','Zofia','Amara','Brisa','Chloe','Devi','Elif','Farah','Gwen','Hiba','Ines','Joy','Keiko','Leila','Maren','Noor','Oona','Petra'],
  LAST=['Venn','Halloran','Okoro','Lind','Marsh','Castellan','Dray','Eskil','Farrow','Gant','Hask','Ivers','Jarrow','Kell','Lomax','Mbeki','Nakata','Orme','Pell','Quist','Rowe','Sato','Tarrant','Usman','Vance','Wray','Yildiz','Zeller','Achebe','Brandt','Corley','Dhillon','Ekman','Fontane','Grieve','Haddad','Iqbal','Jensen','Kowal','Laird','Moreau','Novak','Osei','Patel','Reyes','Sorrel','Thorne','Varga','Weir','Yoon'];
const nameOf=i=>i<0?'Someone unknown':(P.sex[i]?FIRSTF:FIRSTM)[Math.floor(hash1(i*7+3)*40)]+' '+LAST[Math.floor(hash1(P.fam[i]*13+5)*50)];
const firstOf=i=>nameOf(i).split(' ')[0];
const they=i=>P.sex[i]?'she':'he', them=i=>P.sex[i]?'her':'him', their=i=>P.sex[i]?'her':'his';
function unitsOf(b){return b.t==='row'?Math.max(2,Math.round(b.w/5.5)):b.use==='flats'?Math.min(60,b.fl*Math.floor(b.w/8)):b.use==='shopflat'?Math.max(1,b.fl-1)*(b.w>12?2:1):b.use==='home'?1:0}
let BIZ=[]; // workplaces; fixed details here, changing numbers in S.biz
function setupWork(){ // choose real buildings for every workplace. depends only on the island seed
  const r=new RNG(CONFIG.seed+77);BIZ=[];const used=new Set();
  const byD=CONFIG.districts.map(()=>[]);for(const b of W.buildings)if(b.dist>=0&&hyp(b.x-CONFIG.districts[b.dist].x,b.z-CONFIG.districts[b.dist].z)<CONFIG.districts[b.dist].r*1.25)byD[b.dist].push(b);
  const pickB=(ds,f)=>{for(let t=0;t<900;t++){const d=r.pick(ds),L=byD[d];if(!L.length)continue;const b=r.pick(L);if(!used.has(b.id)&&f(b))return b}for(const b of W.buildings)if(!used.has(b.id)&&f(b))return b;return null};
  const lm=k=>W.lm[k];const plan={farm:[[10],b=>b.t==='barn'||b.t==='farmhouse'],fishing:[[9,1],b=>['cottage','unit','warehouse','guest','row'].includes(b.t)],plant:[[6,11,9],b=>['shed','unit','warehouse'].includes(b.t)],shop:[[0,1,2,4,5,8,9,3,12,13,10,11],b=>b.use==='shopflat'||b.t==='corner'],cafe:[[0,1,5,8,1,8,2,4,9,13],b=>b.use==='shopflat'],port:[[7,7,6,1],b=>['unit','warehouse','shed'].includes(b.t)],factory:[[6],b=>b.t==='shed'||b.t==='unit'],build:[[6,2,11,12,4],b=>['unit','shed','warehouse'].includes(b.t)],office:[[0,0,0,5,1],b=>b.t==='glass'||b.t==='stone'],transport:[[0,2,6,7,12,1],b=>['unit','stone','shed','warehouse','flats'].includes(b.t)],hotel:[[8,8,12,0,1],b=>['hotel','motel','guest','stone'].includes(b.t)]};
  const fixed={power:['power','water'],hospital:['hospital','clinic1','clinic2','clinic3'],school:['school1','school2','school3','school4','school5','school6','school7'],police:['hq','st1','st2','st3'],fire:['fire1','fire2','fire3'],council:['council','ranger']};
  CONFIG.sectors.forEach((s,si)=>{for(let n=0;n<s.sites;n++){let b=null;const f=fixed[s.k]&&fixed[s.k][n];if(f)b=lm(f);if(s.k==='office'&&n===0)b=lm('bank');if(s.k==='office'&&n===1)b=lm('meridian');if(s.k==='shop'&&n<2)b=n?null:lm('gala');if(s.k==='port'&&n===0)b=lm('customs');if(s.k==='transport'&&n<2)b=lm(n?'terminal':'ferry');
      if(!b)b=pickB(...(plan[s.k]||[[6,2],b=>['unit','shed'].includes(b.t)]));if(!b)continue;used.add(b.id);const id=BIZ.length;b.biz=id;
      let nm;if(b.name)nm=b.name;else if(s.k==='shop'||s.k==='cafe'){b.shop=1;const cafe=s.k==='cafe';const pool=cafe?[4,8,13,14,17,18,22,26,36,37]:[0,1,2,3,7,9,12,15,16,19,20,21,23,24,25,27,28,29,31,33,38];b.sign=pool[n%pool.length];nm=SHOPN[b.sign]+(n>=pool.length?' '+CONFIG.districts[b.dist].name.split(' ')[0]:'')}
      else{const A=['Halyard','Tern','Copper Row','Greyline','Marram','Northgate','Oxbow','Saltwind','Tideway','Birch','Kittiwake','Longshore','Fennel','Stonecrop'];nm=A[(n*5+si)%A.length]+' '+({farm:'Farm',fishing:'Boats',plant:'Foods',port:'Freight',factory:'Works',build:'Builders',office:'Partners',transport:'Transit',hotel:'Hotel',power:'Water'}[s.k]||s.n)}
      b.name=b.name||nm;BIZ.push({id,s:si,k:s.k,b:b.id,n:nm,staff:s.staff,priv:s.priv,d:b.dist})}});
  W.shops=BIZ.filter(z=>z.k==='shop');W.cafes=BIZ.filter(z=>z.k==='cafe');
}
function newPopulation(){
  const n=CONFIG.pop.n,r=new RNG(S.seed+501),C=CONFIG.pop;P={n,rel:new Int16Array(n*8).fill(-1)};for(const k in PF)P[k]=new PF[k](n);
  const homes=CONFIG.districts.map(()=>[]);for(const b of W.buildings){if(b.biz!==undefined&&b.use==='home')continue;const u=unitsOf(b);if(u&&b.dist>=0){const D=CONFIG.districts[b.dist];const q=hyp(b.x-D.x,b.z-D.z)/D.r;homes[b.dist].push([b.id,u,q<0.75?3:q<1.15?1.5:q<1.9?0.22:0.05])}}
  for(let d=0;d<14;d++)if(!homes[d].length){const D=CONFIG.districts[d];homes[d]=W.buildings.filter(b=>unitsOf(b)&&hyp(b.x-D.x,b.z-D.z)<1500).map(b=>[b.id,unitsOf(b),3])}
  // one shuffled list of ages so the totals match the spec exactly
  let i=0,fam=0;let kids=C.children,old=C.retired;const pops=CONFIG.districts.map(d=>d.pop);
  for(let d=0;d<14;d++){let left=pops[d];const H=homes[d],free=[];let tw=0;for(const h of H){tw+=h[2]}const pickH=()=>{for(let t=0;t<40;t++){const h=H[Math.floor(r.f()*H.length)];if(h[1]>0&&r.f()*3<h[2]){h[1]--;return h[0]}}const h=r.pick(H);return h[0]};
    const dk=Math.round(kids*left/pops.slice(d).reduce((a,b)=>a+b,0)),dold=Math.round(old*left/pops.slice(d).reduce((a,b)=>a+b,0));kids-=dk;old-=dold;let K=dk,O=dold;
    while(left>0){const h=pickH();const members=[];const isOld=O>0&&r.chance(O/left*0.62);const two=left>1&&r.chance(isOld?0.6:0.58);const a0=isOld?r.i(65,86):r.i(19,63);members.push(a0);if(two)members.push(isOld?r.i(65,86):clamp(a0+r.i(-7,7),18,64));let ks=0;if(!isOld&&K>0&&a0>22&&a0<56){ks=Math.min(K,left-members.length,r.weighted([4,3.2,2.6,1]))}
      let adultsLeft=left-K-O;if(isOld){if(members.length>O)members.length=Math.max(1,O)}else if(adultsLeft<members.length){members.length=Math.max(0,adultsLeft);if(!members.length){if(K>0){members.push(-1);ks=0}else members.push(r.i(65,86))}}
      const f0=i;for(const a of members){if(i>=n)break;P.age[i]=a===-1?r.i(3,16):a;if(a===-1)K--;else if(a>=65)O--;P.sex[i]=r.chance(0.5)?1:0;P.home[i]=h;P.fam[i]=fam;i++;left--}
      for(let k=0;k<ks&&i<n;k++){P.age[i]=clamp(a0-r.i(22,34),3,17);P.sex[i]=r.chance(0.5)?1:0;P.home[i]=h;P.fam[i]=fam;i++;K--;left--}
      for(let a=f0;a<i;a++){let c=0;for(let b=f0;b<i&&c<4;b++)if(b!==a)P.rel[a*8+c++]=b}fam++}}
  // exact totals: nudge ages if rounding left a gap
  const cnt=()=>{let c=0,o=0;for(let q=0;q<n;q++){if(P.age[q]<18)c++;else if(P.age[q]>=65)o++}return[c,o]};let[c0,o0]=cnt();for(let q=0;q<n&&c0<C.children;q++)if(P.age[q]>=18&&P.age[q]<24){P.age[q]=17;c0++}for(let q=0;q<n&&c0>C.children;q++)if(P.age[q]<18){P.age[q]=18+q%6;c0--}for(let q=0;q<n&&o0<C.retired;q++)if(P.age[q]>58&&P.age[q]<65){P.age[q]=66;o0++}for(let q=0;q<n&&o0>C.retired;q++)if(P.age[q]>=65){P.age[q]=60;o0--}
  for(let q=0;q<n;q++){P.work[q]=-1;P.wageF[q]=r.r(C.wageMin,C.wageMax);P.money[q]=P.age[q]<18?r.r(2,30):Math.max(10,60+420*r.f()*r.f()*2);P.debt[q]=r.chance(0.2)?r.r(50,900):0;P.hunger[q]=r.r(60,98);P.energy[q]=80;P.temper[q]=30*Math.pow(r.f(),CONFIG.crime.temperPow);P.trust[q]=r.r(C.trustMin,C.trustMax);P.gwho[q]=-1;P.crew[q]=-1;P.car[q]=P.age[q]>=18&&r.chance(C.carOwn)?r.i(0,10):-1;P.place[q]=P.home[q];P.from[q]=P.home[q];P.st[q]=ST_.home;P.nerve[q]=0;
    let c=0;while(c<8&&P.rel[q*8+c]>=0)c++;const want=r.i(3,8);for(;c<want;c++){const o=clamp(q+r.i(-220,220),0,n-1);if(o!==q)P.rel[q*8+c]=o}}
  // jobs go to people who live fairly close
  const pool=[];for(let q=0;q<n;q++)if(P.age[q]>=18&&P.age[q]<65)pool.push(q);for(let q=pool.length-1;q>0;q--){const j=r.i(0,q);[pool[q],pool[j]]=[pool[j],pool[q]]}
  S.biz=BIZ.map(b=>({cash:CONFIG.biz.cashDays*payroll(b,b.staff),open:1,red:0,closed:0,n:0,f:1,ev:0}));
  const jobs=[];for(const b of BIZ)for(let k=0;k<b.staff;k++)jobs.push(b.id);for(let q=jobs.length-1;q>0;q--){const j=r.i(0,q);[jobs[q],jobs[j]]=[jobs[j],jobs[q]]}
  for(const j of jobs){const w=W.buildings[BIZ[j].b];let best=-1,bd=1e12;for(let t=0;t<26&&t<pool.length;t++){const k=Math.floor(r.f()*pool.length),h=W.buildings[P.home[pool[k]]],d=dist2(h.x,h.z,w.x,w.z);if(d<bd){bd=d;best=k}}if(best<0)break;const q=pool[best];pool[best]=pool[pool.length-1];pool.pop();P.work[q]=j;S.biz[j].n++}
  // criminal crews and officers are residents too
  CONFIG.crews.forEach((c,ci)=>{const cand=[];for(let q=0;q<n;q++)if(P.age[q]>=18&&P.age[q]<62&&P.crew[q]<0&&c.home.includes(W.buildings[P.home[q]].dist)&&!(P.work[q]>=0&&BIZ[P.work[q]].k==='police'))cand.push([q,P.temper[q]*0.6-P.money[q]*0.02+(P.work[q]<0?14:0)+r.r(0,24)]);cand.sort((a,b)=>b[1]-a[1]);const mem=cand.slice(0,c.members).map(v=>v[0]);const e=logEv('crewstart',{crew:ci});for(const q of mem){P.crew[q]=ci;P.ev[q]=e;P.cool[q]=S.time+DAY*r.r(0,9)}
    S.crews.push({k:c.k,boss:mem[0],lts:mem.slice(1,4),money:c.k==='ledger'?26000:18000,heat:0,terr:Object.fromEntries(c.home.map((d,i)=>[d,i?0.3:0.6])),stash:pickStash(c.home[0],r),gear:3,down:0,ops:0,intel:0})});
  S.force.officers=[];for(let q=0;q<n;q++)if(P.work[q]>=0&&BIZ[P.work[q]].k==='police')S.force.officers.push({r:q,st:BIZ[P.work[q]].b,skill:r.r(0.42,0.82),talk:r.r(0.3,0.9),fit:r.r(0.4,0.95),stress:r.r(5,30),xp:0,shift:S.force.officers.length%3,out:0,rank:S.force.officers.length%11===0?1:0,rel:r.r(0.4,0.6)});
  FAMS=null;rebuildPop()}
function pickStash(d,r){const L=W.buildings.filter(b=>b.dist===d&&['warehouse','unit','shed','cottage','row','shack','terrace'].includes(b.t)&&b.biz===undefined);return L.length?r.pick(L).id:0}
let FAMS=null,WORKERS=[];
function rebuildPop(){WORKERS=BIZ.map(()=>[]);for(let i=0;i<P.n;i++)if(P.work[i]>=0)WORKERS[P.work[i]].push(i);P.crewList=CONFIG.crews.map(()=>[]);for(let i=0;i<P.n;i++)if(P.crew[i]>=0)P.crewList[P.crew[i]].push(i)}
const isFree=i=>P.st[i]!==ST_.jail&&P.st[i]!==ST_.hosp&&P.st[i]!==ST_.gone;
const homeB=i=>W.buildings[P.home[i]],workB=i=>P.work[i]>=0?W.buildings[BIZ[P.work[i]].b]:null;
// ---- needs: hunger, meals, energy. h = hours passed ----
function asleepAt(i,h){const w=P.work[i];let s=22.6+hash1(i*3)*1.6,e=6+hash1(i*5)*1.5;if(w>=0){const k=BIZ[w].k;if((k==='police'||k==='hospital'||k==='power'||k==='hotel')&&i%3===2){s=8;e=15.5}else if(k==='fishing'){s=20.5;e=3.6}else if(k==='cafe'){s=24.3;e=7.5}}s%=24;return s>e?(h>=s||h<e):(h>=s&&h<e)}
function needs(i,dh,h){const C=CONFIG.pop,sl=asleepAt(i,h);P.hunger[i]=Math.max(0,P.hunger[i]-(sl?C.hungerSleep:C.hungerAwake)*dh);P.energy[i]=clamp(P.energy[i]+(sl?11:-5)*dh,0,100);if(!sl&&P.hunger[i]<C.eatUnder)eat(i)}
function eat(i){const C=CONFIG.pop,F=S.food,kid=P.age[i]<18;let pay=i;if(kid){for(let c=0;c<4;c++){const q=P.rel[i*8+c];if(q>=0&&P.fam[q]===P.fam[i]&&P.age[q]>=18&&isFree(q)&&(pay===i||P.money[q]>P.money[pay]))pay=q}}
  const price=F.price*(kid?0.6:1);const sc=F.stock/(F.need*CONFIG.food.scarceDays);if(sc<1&&simRng.f()>Math.max(CONFIG.food.scarceMin,sc))return false;if(F.stock>=1&&P.money[pay]>=price){P.money[pay]-=price;const sz=kid?0.6:1;F.stock-=sz;F.eaten+=sz;F.takings+=price;P.hunger[i]=Math.min(100,P.hunger[i]+C.mealRestore);return true}
  if(P.hunger[i]<C.foodBankHunger&&F.bank>0&&F.stock>=1){F.bank--;F.stock-=1;F.eaten++;P.hunger[i]=Math.min(100,P.hunger[i]+C.mealRestore);return true}return false}
// ---- where people are. called every 10 game minutes per resident while the game is live ----
const tripMin=(d,car)=>Math.max(1.5,d*1.28/(car?CONFIG.pop.driveSpeed:CONFIG.pop.walkSpeed)/CONFIG.time.realSecPerGameMin);
function go(i,to,why){const b=W.buildings[to],a=W.buildings[P.place[i]];if(!b||!a)return;if(to===P.place[i]){arrive(i,why);return}const d=hyp(a.x-b.x,a.z-b.z);const car=d>CONFIG.pop.walkMax;P.from[i]=a.id;P.place[i]=to;P.st[i]=ST_.travel;P.why[i]=why;P.t0[i]=S.time;P.t1[i]=S.time+tripMin(d,car);BUS.emit('trip',i)}
const byCar=i=>{const a=W.buildings[P.from[i]],b=W.buildings[P.place[i]];return hyp(a.x-b.x,a.z-b.z)>CONFIG.pop.walkMax};
function arrive(i,why){P.st[i]=why===WHY.work?ST_.work:why===WHY.eat?ST_.eat:why===WHY.shop?ST_.shop:why===WHY.fun||why===WHY.visit?ST_.out:why===WHY.school?ST_.school:why===WHY.crime?ST_.crime:ST_.home;P.until[i]=S.time+(why===WHY.eat?18+hash1(i+S.time)*22:why===WHY.shop?14+hash1(i+S.time)*20:why===WHY.fun?45+hash1(i+S.time)*90:why===WHY.visit?70:0)}
function shiftOf(i){const z=BIZ[P.work[i]],s=CONFIG.sectors[z.s];const o=s.open;if(o[1]-o[0]>=23){const k=i%3;return k===0?[7,15.2]:k===1?[14.8,23]:[22.8,31.2]}const len=o[1]-o[0];if(len>11){const e=(i%2)*(len-8.2);return[o[0]+e,o[0]+e+8.2]}return[o[0]+hash1(i*11)*0.5,o[1]-hash1(i*13)*0.5]}
function nearBiz(list,i,b){let best=null,bd=1e12;for(let t=0;t<9;t++){const z=list[Math.floor(hash1(i*17+t*31+day())*list.length)];if(!S.biz[z.id].open)continue;const q=W.buildings[z.b],d=dist2(q.x,q.z,b.x,b.z);if(d<bd){bd=d;best=z}}return best}
function live(i){ // decide what this person does next
  const s=P.st[i],h=hour(),now=S.time;if(P.busy[i])return;
  if(s===ST_.travel){if(now>=P.t1[i])arrive(i,P.why[i]);return}
  if(s===ST_.jail||s===ST_.hosp||s===ST_.gone){if(now>=P.until[i])release(i);return}
  if(s===ST_.crime)return;
  if((s===ST_.eat||s===ST_.shop||s===ST_.out)&&now<P.until[i])return;
  const sl=asleepAt(i,h),b=W.buildings[P.place[i]];
  if(P.work[i]>=0&&S.biz[P.work[i]].open){const [a,e]=shiftOf(i);const on=h>=a&&h<e||h+24>=a&&h+24<e;const wb=BIZ[P.work[i]].b;const tr=tripMin(hyp(b.x-W.buildings[wb].x,b.z-W.buildings[wb].z),1)/60;const soon=h+tr>=a&&h<a;if((on||soon)&&P.place[i]!==wb){go(i,wb,WHY.work);return}if(on){P.st[i]=ST_.work;if(P.hunger[i]<CONFIG.pop.eatUnder+4&&h>11&&h<14.5&&hash1(i+day())<0.4){const c=nearBiz(W.cafes,i,b);if(c&&hyp(b.x-W.buildings[c.b].x,b.z-W.buildings[c.b].z)<420)go(i,c.b,WHY.eat)}return}}
  if(P.age[i]<18){const on=h>=8.3&&h<15.2&&P.age[i]>=5;if(on){const sc=schoolOf(i);if(P.place[i]!==sc)go(i,sc,WHY.school);return}}
  if(sl){if(P.place[i]!==P.home[i])go(i,P.home[i],WHY.home);else P.st[i]=ST_.home;return}
  const q=hash1(i*31+Math.floor(now/40)*17);const small=P.age[i]<11;
  if(s!==ST_.home&&P.place[i]!==P.home[i]&&q<0.55){go(i,P.home[i],WHY.home);return}
  if(small)return;const rate=S.event&&(S.event.k==='festival'||S.event.k==='match')&&S.event.on?0.30:0.17;const wet=S.wx.rain>0.4?0.45:1;
  if(q<0.05*wet&&h>7.5&&h<21){const c=nearBiz(W.shops,i,b);if(c)go(i,c.b,WHY.shop)}
  else if(q<0.10*wet&&h>7.5&&h<23){const c=nearBiz(W.cafes,i,b);if(c)go(i,c.b,WHY.eat)}
  else if(q<rate*wet&&h>8&&h<22.5){let to=null;if(S.event&&S.event.on&&S.event.b!==undefined&&hash1(i*3+day())<0.55)to=S.event.b;else if(q<0.13){const f=P.rel[i*8+Math.floor(q*700)%8];if(f>=0&&isFree(f))to=P.home[f]}else{to=funSpot(i)}if(to!==null&&to!==P.place[i])go(i,to,WHY.fun)}}
function schoolOf(i){const h=homeB(i);let best=0,bd=1e12;for(const k of['school1','school2','school3','school4','school5','school7']){const b=W.lm[k];if(!b)continue;const d=dist2(b.x,b.z,h.x,h.z);if(d<bd){bd=d;best=b.id}}return best}
function funSpot(i){const c=[W.lm.gala,W.lm.school6,W.lm.ferry,W.lm.council];const b=c[Math.floor(hash1(i*7+day()*3+Math.floor(hour()))*c.length*1.0)];if(hash1(i+day())<0.35&&b)return b.id;const z=W.cafes[Math.floor(hash1(i*19+day())*W.cafes.length)];return z.b}
function jailPerson(i,days,ev){P.st[i]=ST_.jail;P.until[i]=S.time+days*DAY;P.place[i]=W.lm.hq.id;P.nerve[i]=0;P.rec[i]=Math.min(255,P.rec[i]+1);P.busy[i]=0;if(days>=2&&P.work[i]>=0&&BIZ[P.work[i]].k!=='police'){S.biz[P.work[i]].n--;P.work[i]=-1}}
function release(i){const was=P.st[i];P.st[i]=ST_.home;P.place[i]=was===ST_.hosp?W.lm.hospital.id:P.place[i];P.hunger[i]=80;if(was===ST_.jail){P.trust[i]=Math.max(0.05,P.trust[i]-0.05);BUS.emit('released',i)}if(R.live)go(i,P.home[i],WHY.home);else P.place[i]=P.home[i]}
function posOf(i,o){ // a position for the map or the search, true to the moment
  if(P.busy[i]){const a=BODY.get(i);if(a){o.x=a.x;o.z=a.z;return o}}if(P.st[i]===ST_.travel){const a=W.buildings[P.from[i]].out,b=W.buildings[P.place[i]].out,t=clamp01((S.time-P.t0[i])/(P.t1[i]-P.t0[i]||1));const tr=TRIPS.get(i);if(tr){pathAt(tr,t*tr.len,o);return o}o.x=lerp(a.x,b.x,t);o.z=lerp(a.z,b.z,t);return o}const b=W.buildings[P.place[i]];o.x=b.out.x;o.z=b.out.z;return o}
const BODY=new Map(),TRIPS=new Map(); // visible people and routes in use
