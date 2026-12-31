// ===== CRIME =====
// Incident types. cat: cause that produces it. pri: priority. arch: how it plays out on the street. lvl: seriousness 0-3
const INC={
  shoplift:  {n:'Shoplifting',        cat:'food',  pri:3,arch:'suspect',diff:'minor',   lvl:0,at:'shop', dur:9,  w:[8,4],flee:'foot'},
  foodtheft: {n:'Food theft',         cat:'food',  pri:3,arch:'suspect',diff:'minor',   lvl:0,at:'shop', dur:8,  w:[10,0],flee:'foot'},
  pickpocket:{n:'Pickpocketing',      cat:'money', pri:3,arch:'suspect',diff:'standard',lvl:0,at:'cafe', dur:8,  w:[0,5],flee:'foot'},
  burglary:  {n:'Burglary',           cat:'money', pri:2,arch:'scene',  diff:'standard',lvl:1,at:'home', dur:16, w:[0,5],flee:'foot'},
  robbery:   {n:'Shop robbery',       cat:'money', pri:1,arch:'suspect',diff:'serious', lvl:2,at:'shop', dur:7,  w:[0,1.6],flee:'car',armed:.55},
  bankrob:   {n:'Bank robbery',       cat:'money', pri:1,arch:'suspect',diff:'chase',   lvl:3,at:'bank', dur:12, w:[0,.12],flee:'car',armed:.9,gang:2},
  trucktheft:{n:'Truck theft',        cat:'money', pri:2,arch:'vehicle',diff:'serious', lvl:2,at:'plant',dur:8,  w:[0,.6],flee:'car'},
  cartheft:  {n:'Car theft',          cat:'money', pri:2,arch:'vehicle',diff:'standard',lvl:1,at:'street',dur:7, w:[0,3],flee:'car'},
  fraud:     {n:'Fraud',              cat:'money', pri:4,arch:'scene',  diff:'serious', lvl:1,at:'office',dur:30,w:[0,1.2],flee:'none'},
  scam:      {n:'Doorstep scam',      cat:'money', pri:3,arch:'scene',  diff:'standard',lvl:1,at:'home', dur:14, w:[0,1.6],flee:'foot'},
  illfish:   {n:'Illegal fishing',    cat:'food',  pri:4,arch:'suspect',diff:'minor',   lvl:0,at:'shore',dur:40, w:[1.2,.4],flee:'none'},
  fight:     {n:'Fight',              cat:'temper',pri:2,arch:'suspect',diff:'standard',lvl:1,at:'cafe', dur:9,  w:4,flee:'foot',two:1},
  vandal:    {n:'Vandalism',          cat:'temper',pri:3,arch:'suspect',diff:'minor',   lvl:0,at:'street',dur:10,w:4,flee:'foot'},
  arson:     {n:'Arson',              cat:'temper',pri:1,arch:'fire',   diff:'serious', lvl:2,at:'work', dur:14, w:.5,flee:'foot'},
  dispute:   {n:'Neighbour dispute',  cat:'temper',pri:3,arch:'talk',   diff:'standard',lvl:0,at:'homes',dur:22, w:3.5,flee:'none',two:1},
  dangerdrive:{n:'Dangerous driving', cat:'temper',pri:2,arch:'vehicle',diff:'chase',   lvl:1,at:'road', dur:12, w:1.6,flee:'car'},
  threat:    {n:'Threats',            cat:'temper',pri:3,arch:'talk',   diff:'standard',lvl:1,at:'homes',dur:12, w:2,flee:'foot',two:1},
  smuggle:   {n:'Smuggling',          cat:'crew',  pri:3,arch:'suspect',diff:'crew',    lvl:2,at:'shore',dur:26, w:3,flee:'car',gang:2,crew:0},
  racket:    {n:'Protection racket',  cat:'crew',  pri:2,arch:'suspect',diff:'crew',    lvl:2,at:'shop', dur:12, w:2.4,flee:'foot',gang:2},
  chopshop:  {n:'Stolen car trade',   cat:'crew',  pri:3,arch:'vehicle',diff:'crew',    lvl:2,at:'street',dur:10,w:2.6,flee:'car',crew:1},
  counterfeit:{n:'Counterfeit goods', cat:'crew',  pri:4,arch:'suspect',diff:'serious', lvl:1,at:'cafe', dur:30, w:2,flee:'foot',crew:2},
  warehouse: {n:'Warehouse break-in', cat:'crew',  pri:2,arch:'suspect',diff:'crew',    lvl:2,at:'plant',dur:16, w:2.2,flee:'car',gang:2},
  intimidate:{n:'Witness intimidation',cat:'crew', pri:1,arch:'talk',   diff:'serious', lvl:2,at:'homes',dur:10, w:1,flee:'foot',two:1},
  crash:     {n:'Road crash',         cat:'none',  pri:1,arch:'crash',  diff:'standard',at:'road', dur:60, w:4},
  missing:   {n:'Missing person',     cat:'none',  pri:2,arch:'search', diff:'serious', at:'homes',dur:240,w:1.6},
  welfare:   {n:'Welfare check',      cat:'none',  pri:3,arch:'care',   diff:'standard',at:'homes',dur:120,w:4},
  medical:   {n:'Medical emergency',  cat:'none',  pri:1,arch:'care',   diff:'standard',at:'cafe', dur:45, w:4},
  boatrescue:{n:'Boat in trouble',    cat:'none',  pri:1,arch:'boat',   diff:'serious', at:'shore',dur:90, w:.7},
  hiker:     {n:'Lost hiker',         cat:'none',  pri:2,arch:'search', diff:'standard',at:'hill', dur:200,w:.8},
  animal:    {n:'Animal on the road', cat:'none',  pri:3,arch:'animal', diff:'minor',   at:'road', dur:60, w:1.6},
  crowd:     {n:'Crowd safety',       cat:'none',  pri:3,arch:'control',diff:'standard',at:'event',dur:90, w:.6},
  powercut:  {n:'Signals out',        cat:'none',  pri:3,arch:'control',diff:'standard',at:'signal',dur:90,w:.5},
  speeding:  {n:'Speeding',           cat:'traffic',pri:3,arch:'stop',  diff:'traffic', at:'road', dur:14, w:3},
  redlight:  {n:'Red light jumped',   cat:'traffic',pri:3,arch:'stop',  diff:'traffic', at:'road', dur:12, w:1.4},
  unsafe:    {n:'Unsafe vehicle',     cat:'traffic',pri:4,arch:'stop',  diff:'traffic', at:'road', dur:18, w:1.4},
  drinkdrive:{n:'Suspected drink driver',cat:'traffic',pri:2,arch:'stop',diff:'standard',at:'road',dur:14, w:1.2},
  noise:     {n:'Noise complaint',    cat:'none',  pri:4,arch:'talk',   diff:'minor',   at:'homes',dur:60, w:2.2,two:0},
  lost:      {n:'Lost property',      cat:'none',  pri:4,arch:'desk',   diff:'parking', at:'homes',dur:60, w:1.4},
  prank:     {n:'Prank call',         cat:'none',  pri:4,arch:'desk',   diff:'parking', at:'homes',dur:10, w:1},
};
for(const k in INC)INC[k].k=k;
const CRIMES=Object.keys(INC).filter(k=>['food','money','temper','crew'].includes(INC[k].cat)),OTHERS=Object.keys(INC).filter(k=>['none','traffic'].includes(INC[k].cat));
const DISTB=new Map();
function pickPlace(at,near,i){ // a real place for it to happen
  const R1=simRng;const biz=ks=>{let best=null,bd=1e12;const L=BIZ.filter(z=>ks.includes(z.k)&&S.biz[z.id].open);for(let t=0;t<7&&L.length;t++){const z=R1.pick(L),b=W.buildings[z.b];const d=dist2(b.x,b.z,near.x,near.z);if(d<bd){bd=d;best=b}}return best};
  if(at==='shop')return R.forcePlace||biz(['shop']);if(at==='cafe')return biz(['cafe']);if(at==='bank')return W.lm.bank;if(at==='plant')return biz(['plant','port','factory']);if(at==='office')return biz(['office','council','hotel']);
  if(at==='work')return i>=0&&P.gwho[i]<-1?W.buildings[BIZ[-P.gwho[i]-2]?.b]||biz(['shop','factory']):biz(['shop','factory','cafe']);
  if(at==='event')return S.event&&S.event.b!==undefined?W.buildings[S.event.b]:W.lm.gala;
  if(at==='shore'){const q=R1.pick(W.sites.filter(s=>s.k==='jetty'||s.k==='pier'||s.k==='ferryquay'));return{id:-1,x:q.x,z:q.z,out:{x:q.x,z:q.z},dist:nearestDistrict(q.x,q.z),name:q.n}}
  if(at==='hill'){for(let t=0;t<60;t++){const x=R1.r(-2500,-300),z=R1.r(-3000,-1700),h=terrainH(x,z);if(h>110&&h<430&&coastAt(x,z)>60)return{id:-1,x,z,out:{x,z},dist:13,name:'Highcairn slopes'}}}
  if(at==='road'||at==='signal'||at==='street'){for(let t=0;t<50;t++){const e=R1.pick(W.edges);if(e.dist<0||e.bridge||e.cls==='track')continue;const mx=(W.nx[e.a]+W.nx[e.b])/2,mz=(W.nz[e.a]+W.nz[e.b])/2;if(dist2(mx,mz,near.x,near.z)>1500*1500&&t<44)continue;if(at==='signal'&&!W.nsig[e.a])continue;const x=at==='signal'?W.nx[e.a]:mx,z=at==='signal'?W.nz[e.a]:mz;return{id:-1,x,z,out:{x,z},dist:e.dist,edge:e.id,name:streetName(e)}}}
  // homes: somewhere near
  for(let t=0;t<40;t++){const o=Math.floor(R1.f()*P.n);const b=homeB(o);if(o!==i&&(dist2(b.x,b.z,near.x,near.z)<1100*1100||t>30))return Object.assign(Object.create(b),{who:o})}return W.buildings[P.home[0]]}
const STN1=['Anchor','Barley','Chandler','Dock','Elder','Foundry','Garnet','Hawthorn','Ivy','Juniper','Kiln','Lantern','Mercer','Nettle','Orchard','Pilot','Quarry','Ropewalk','Saddler','Tanner','Union','Vicar','Weaver','Yew','Beacon','Cooper','Drift','Ember','Falcon','Gull'],STN2=['Street','Road','Lane','Row','Way','Hill','Street','Avenue','Close','Street'];
const streetName=e=>e.cls==='motorway'?'Ring motorway':STN1[Math.floor(hash1(Math.round((W.nx[e.a]+W.nz[e.a])/220)*37+e.dist*7+(e.cls==='main'?3:0))*30)]+' '+(e.cls==='main'?'Road':STN2[Math.floor(hash1(e.dist*91+Math.round(W.nx[e.a]/300))*10)]);
const placeName=b=>b.name&&b.id===-1?b.name+(b.edge!==undefined?', '+CONFIG.districts[b.dist].name:''):(b.name||(b.edge!==undefined?houseNo(b)+' '+streetName(W.edges[b.edge]):'an address'))+', '+CONFIG.districts[Math.max(0,b.dist)].name;
const houseNo=b=>1+(b.seed%148);
function pressureOf(i,d){const C=CONFIG.crime;const hun=C.hunger*Math.max(0,(C.hungerAt-P.hunger[i])/C.hungerAt);const mon=(P.money[i]<C.brokeMeals*S.food.price?C.broke:0)+(P.work[i]<0&&P.age[i]<65?C.jobless:0)+C.debt*Math.min(1,P.debt[i]/C.debtAt);const tem=P.temper[i]+P.grudge[i],cr=P.crew[i]>=0?C.crew:0;return{hun,mon,tem,cr,p:hun+mon+tem+cr+P.nerve[i]-C.trust*P.trust[i]-C.patrol*S.force.patrol[d]}}
const todK=h=>h>=20||h<3?CONFIG.crime.night:h>=3&&h<7?CONFIG.crime.dawn:1;
function crimeHour(i0,i1,h){const C=CONFIG.crime,k=todK(h);for(let i=i0;i<i1;i++){if(P.age[i]<16||!isFree(i)||P.st[i]===ST_.crime||P.busy[i]||P.cool[i]>S.time)continue;const w=P.work[i];if(w>=0&&BIZ[w].k==='police')continue;const d=Math.max(0,W.buildings[P.home[i]].dist);
    // quick reject keeps this cheap
    const q=pressureOf(i,d);const ch=C.base*Math.exp((q.p-C.mid)/C.k)*k*(P.age[i]>=65?C.retired:1)*(q.hun>4&&q.mon>20?C.hungerUrge:1);if(simRng.f()<ch)commit(i,q)}}
function commit(i,q,force){const hu=q.hun*CONFIG.crime.hungerFirst,m=Math.max(hu,q.mon,q.tem,q.cr);const cause=m===q.cr&&m>0?'crew':m===hu&&m>0?'food':m===q.mon&&m>0?'money':'temper';
  let ks=CRIMES.filter(k=>INC[k].cat===cause||cause==='food'&&Array.isArray(INC[k].w)&&INC[k].w[0]>0||cause==='money'&&k==='shoplift');if(cause==='crew'){const c=P.crew[i];ks=ks.filter(k=>INC[k].crew===undefined||INC[k].crew===c)}
  const ws=ks.map(k=>{const w=INC[k].w;let v=Array.isArray(w)?(cause==='food'?w[0]:w[1]):w;if(INC[k].lvl>=2&&cause!=='crew')v*=0.4+P.nerve[i]/14;return v});const k=force||ks[simRng.weighted(ws)],T=INC[k];
  const near=W.buildings[P.place[i]]||homeB(i),pl=pickPlace(T.at,near,i);if(!pl)return null;
  let par=P.ev[i];if(cause==='food'&&S.food.price>CONFIG.pop.mealPrice*1.2&&S.food.ev)par=par&&logGet(par)&&S.time-logGet(par).t<DAY*20?par:S.food.ev;if(cause==='temper')par=P.grudge[i]>4?P.ev[i]:0;
  if(!par||!logGet(par)){const s=cause==='temper'?(P.grudge[i]>4?'grudge':'temper'):P.work[i]<0&&P.age[i]<65?'nojob':P.debt[i]>300?'debt':P.money[i]<60?'poor':P.nerve[i]>6?'bold':'poor';par=logEv('state',{who:i,s,amt:Math.round(s==='debt'?P.debt[i]:P.money[i])})}
  const gang=[i];if(T.gang){const L=P.crew[i]>=0?P.crewList[P.crew[i]]:P.rel.subarray(i*8,i*8+8);for(const o of L)if(gang.length<=T.gang-1&&o>=0&&o!==i&&P.age[o]>=18&&isFree(o)&&P.st[o]!==ST_.crime&&!(P.work[o]>=0&&BIZ[P.work[o]].k==='police'))gang.push(o)}
  let vic=-1;if(pl.who!==undefined)vic=pl.who;else if(T.at==='shop'||T.at==='plant'||T.at==='office'||T.at==='bank'||T.at==='work'){const L=pl.biz!==undefined?WORKERS[pl.biz]:null;vic=L&&L.length?simRng.pick(L):-1}else{const o=P.rel[i*8+simRng.i(0,7)];vic=o>=0?o:Math.floor(simRng.f()*P.n)}
  if(cause==='temper'&&P.gwho[i]>=0&&T.two)vic=P.gwho[i];if(vic===i)vic=(i+1)%P.n;
  const take=T.cat==='food'?simRng.r(8,30):k==='robbery'?simRng.r(180,900):k==='bankrob'?simRng.r(6000,24000):k==='burglary'?simRng.r(80,700):['trucktheft','cartheft','chopshop','warehouse'].includes(k)?simRng.r(500,3200):T.cat==='temper'?0:simRng.r(40,600);
  const c={id:S.crimeId++,k,t:Math.round(S.time),end:S.time+T.dur,who:gang,vic,b:pl.id>=0?pl.id:-1,x:+pl.out.x.toFixed(1),z:+pl.out.z.toFixed(1),d:Math.max(0,pl.dist),cause,par:par||0,take:Math.round(take),armed:T.armed&&simRng.chance(T.armed)?1:0,st:'plan',lvl:T.lvl,night:hour()>19.5||hour()<6.5?1:0};
  c.ev=logEv('crime',{cr:c.id,c:k,who:i,par:c.par});S.crimes.push(c);S.crimesToday=(S.crimesToday||0)+1;for(const o of gang){P.ev[o]=c.ev;P.cool[o]=S.time+DAY*(cause==='food'?CONFIG.crime.coolFood:cause==='crew'?CONFIG.crime.coolCrew:CONFIG.crime.cool)*simRng.r(0.6,1.4)}
  makeEvidence(c,pl);BUS.emit('crime',c);if(R.live)startCrimeLive(c,pl);else settleCrime(c);return c}
// what truly happened leaves what truly can be found
function makeEvidence(c,pl){const T=INC[c.k],r=simRng,i=c.who[0];const E=[];const add=(k,o={})=>E.push({k,q:+r.r(0.75,1).toFixed(2),...o});const camP={0:.62,1:.36,2:.38,3:.42,4:.18,5:.34,6:.30,7:.45,8:.34,9:.12,10:.06,11:.05,12:.4,13:.05}[c.d]||.2;const indoor=['shop','bank','office','plant','cafe'].includes(T.at);
  if(r.chance(camP*(indoor?1.35:0.8)))add('camera',{who:i});else if(r.chance(camP))add('partial',{who:i});
  if(['burglary','warehouse','cartheft','trucktheft','chopshop','arson','vandal','robbery','bankrob','scam'].includes(c.k)&&r.chance(0.55))add('prints',{who:i});
  if(['burglary','fight','robbery','arson','warehouse','intimidate','cartheft'].includes(c.k)&&r.chance(0.32))add('dna',{who:i});
  if(c.take>0&&r.chance(0.8))add('item',{who:i,at:P.home[i]});
  if(T.flee==='car'&&P.car[i]>=0||['smuggle','chopshop'].includes(c.k)){if(r.chance(0.6))add('plate',{who:i})}
  if(r.chance(0.55))add('phone',{who:i});
  const wn=r.weighted([2,4,3,2]);c.wit=[];for(let w=0;w<wn;w++){const o=w===0&&c.vic>=0?c.vic:nearbyResident(c.x,c.z,i);if(o<0||c.who.includes(o)||c.wit.some(q=>q.i===o))continue;const dist=w===0?r.r(1,6):r.r(5,60);const see=CONFIG.weather[S.wx.kind].see*(c.night?0.6:1);const rel=clamp(1.05-dist/70/see-0.25*r.f()-(w===0?0.1:0),0.12,0.95);c.wit.push({i:o,d:Math.round(dist),rel:+rel.toFixed(2),told:0});if(rel>0.35)add('witness',{who:i,src:o,rel:+rel.toFixed(2)})}
  const mot=c.cause==='food'?'hungry and short of money':c.cause==='money'?(P.work[i]<0?'out of work':P.debt[i]>400?'deep in debt':'short of money'):c.cause==='temper'?'a grudge':'crew orders';add('motive',{who:i,txt:mot});
  // nobody commits a crime without leaving something. top up with the traces most likely to exist
  const max=()=>{let p=1;for(const e of E)p*=1-CONFIG.evidence[e.k]*(e.k==='witness'?clamp((e.rel??0.7)/0.75,0.2,1.15):e.q);return 100*(1-p)};if(!E.some(e=>['camera','partial','plate'].includes(e.k)||e.k==='witness'&&e.rel>=0.45)){const w=nearbyResident(c.x,c.z,i);if(w>=0&&!c.who.includes(w)){const rel=+r.r(0.55,0.85).toFixed(2);const old=c.wit.find(q=>q.i===w);if(old)old.rel=rel;else c.wit.push({i:w,d:Math.round(r.r(8,30)),rel,told:0});add('witness',{who:i,src:w,rel})}}
  for(const k of r.chance(0.5)?['phone','prints','dna','partial']:['prints','phone','partial','dna']){if(max()>=60)break;if(!E.some(e=>e.k===k))add(k,{who:i})}c.evi=E}
function nearbyResident(x,z,not){let b=-1,bd=1e12;for(let t=0;t<26;t++){const i=Math.floor(simRng.f()*P.n);if(i===not||P.age[i]<14||!isFree(i))continue;const q=W.buildings[P.place[i]];const d=dist2(q.x,q.z,x,z);if(d<bd){bd=d;b=i}}return b}
// without anyone watching: the crime runs, then the force clears it up or not
function settleCrime(c){const T=INC[c.k];c.st='done';payOff(c);const p=S.soak?S.soak.solve:clearRate(c);c.solveAt=S.time+DAY*simRng.r(0.1,2.2);c.will=simRng.chance(p)?1:0;if(c.k==='trucktheft')S.food.cut=(S.food.cut||0)+0.02}
function payOff(c){if(c.paid)return;c.paid=1;const n=c.who.length;for(const o of c.who){if(c.cause==='food'){P.hunger[o]=Math.min(100,P.hunger[o]+40);P.money[o]+=c.take*0.4}else P.money[o]+=c.take/n*(P.crew[o]>=0?0.35:0.8)}
  if(P.crew[c.who[0]]>=0){const C=S.crews[P.crew[c.who[0]]];C.money+=c.take*0.6}if(c.vic>=0){P.money[c.vic]=Math.max(0,P.money[c.vic]-Math.min(c.take*0.15,120))}const b=c.b>=0?W.buildings[c.b]:null;if(b&&b.biz!==undefined){S.biz[b.biz].loss=(S.biz[b.biz].loss||0)+c.take*0.5;if(c.k==='arson')S.biz[b.biz].loss+=2600;S.biz[b.biz].hit=c.ev}}
function clearRate(c){const F=S.force;return clamp(CONFIG.crime.solveBase*(0.75+0.25*F.training)*(0.85+0.15*F.kit)*(c.lvl>=2?1.1:0.95)*(c.evi&&c.evi.length>4?1.15:0.9)*(P.crew[c.who[0]]>=0?0.7:1),0.05,0.9)}
function solveCrime(c,how){ // how: charge | caution | help
  if(c.res)return;c.res='solved';c.how=how;S.solvedToday=(S.solvedToday||0)+1;if(c.vic>=0)P.trust[c.vic]=Math.min(1,P.trust[c.vic]+CONFIG.crime.solvedTrust);const ev=logEv('solved',{cr:c.id,par:c.ev});for(const o of c.who){if(o<0)continue;P.nerve[o]=0;if(how==='help')helpPerson(o,c.cause,ev);else if(how==='caution'){P.rec[o]=Math.min(255,P.rec[o]+1);P.st[o]===ST_.crime&&(P.st[o]=ST_.home)}else{const lv=c.lvlOut??simRng.weighted(CONFIG.sentence[c.cause]||CONFIG.sentence.money);jailPerson(o,CONFIG.sentence.days[lv]*(1),ev)}}}
function helpPerson(o,cause,ev){P.st[o]===ST_.crime&&(P.st[o]=ST_.home);P.nerve[o]=0;P.trust[o]=Math.min(1,P.trust[o]+0.12);P.grudge[o]*=0.2;P.temper[o]*=0.72;P.debt[o]*=0.35;P.money[o]=Math.max(P.money[o],85);P.hunger[o]=Math.max(P.hunger[o],85);P.help[o]|=1;P.ev[o]=logEv('helped',{who:o,par:ev})}
function failCrime(c){if(c.res)return;c.res='unsolved';for(const o of c.who)if(o>=0&&isFree(o))P.nerve[o]=Math.min(CONFIG.crime.nerveMax,P.nerve[o]+CONFIG.crime.nerveGain);if(c.vic>=0){P.trust[c.vic]=Math.max(0,P.trust[c.vic]+CONFIG.crime.unsolvedTrust);if(c.lvl>=1){P.grudge[c.vic]=Math.min(CONFIG.crime.grudgeMax,P.grudge[c.vic]+CONFIG.crime.grudgeAdd);P.gwho[c.vic]=c.who[0];P.ev[c.vic]=logEv('wronged',{who:c.vic,cr:c.id,par:c.ev})}}}
function crimeUpkeep(){for(const c of S.crimes){if(c.res||c.st!=='done')continue;if(c.held)continue;if(c.solveAt&&S.time>=c.solveAt){if(c.will){const minor=c.lvl===0||c.cause==='food';const h=S.soak?S.soak.help:S.force.policy==='support'?0.9:S.force.policy==='firm'?0.05:0.25;solveCrime(c,minor&&simRng.chance(h)?'help':c.lvl===0&&simRng.chance(0.35)&&!S.soak?'caution':'charge')}else failCrime(c)}}
  const cut=S.time-DAY*CONFIG.crime.memory;if(S.crimes.length>400||S.time%DAY<70)S.crimes=S.crimes.filter(c=>c.t>cut||!c.res||S.cases.some(k=>k.cr===c.id))}
// ---- one clock for everything. slices the work across frames when live ----
const SIM={hourAt:0,dayAt:0,cur:0,ch:-1,cq:0,ms:0};
function simInit(){SIM.hourAt=Math.floor(S.time/60);SIM.dayAt=day();SIM.cur=0;SIM.ch=-1}
function hourTick(slow){const h=hour();eventTick();if(S.powerBack&&S.time>=S.powerBack){S.power.fill(1);S.powerBack=0;S.dark=0}
  if(slow){for(let i=0;i<P.n;i++){if(!isFree(i)){if(S.time>=P.until[i])release(i);continue}needs(i,1,h)}crimeHour(0,P.n,h)}else{SIM.ch=0;SIM.chH=h}
  crimeUpkeep();if(CREWS_ON)crewHour();if(CELL_ON)cellHour();if(!S.soak)otherCalls(1);BUS.emit('hour',h)}
let CREWS_ON=true,CELL_ON=true;
function dayTick(){dayEconomy();if(CREWS_ON)crewDay();forceDay();if(day()%4===0)pruneLog();BUS.emit('day',day())}
function simStep(){ // called when the clock has moved; whole hours
  const H=Math.floor(S.time/60);while(SIM.hourAt<H){SIM.hourAt++;const D=Math.floor(SIM.hourAt/24);if(D>SIM.dayAt){SIM.dayAt=D;dayTick()}hourTick(!R.live)}}
function simSlice(budget,dtMin){ // live residents, a few per frame
  const t0=nowMs();const per=P.n/CONFIG.sim.farStepMin*dtMin;SIM.acc=(SIM.acc||0)+per;const h=hour(),dh=CONFIG.sim.farStepMin/60;let n=0;while(SIM.acc>=1&&n<2400){SIM.acc--;n++;const i=SIM.cur;SIM.cur=(SIM.cur+1)%P.n;if(isFree(i))needs(i,dh,h);live(i);if((n&15)===0&&nowMs()-t0>budget)break}
  if(SIM.ch>=0){while(SIM.ch<P.n&&nowMs()-t0<budget){crimeHour(SIM.ch,Math.min(P.n,SIM.ch+150),SIM.chH);SIM.ch+=150}if(SIM.ch>=P.n)SIM.ch=-1}
  SIM.ms=lerp(SIM.ms,nowMs()-t0,0.05)}
let otherQ=0;
function otherCalls(dh){otherQ+=CONFIG.crime.otherCalls/24*dh*(hour()>7&&hour()<23?1.25:0.5);while(otherQ>=1||simRng.f()<otherQ){otherQ-=1;if(otherQ<-1)otherQ=0;let ks=OTHERS;const ws=ks.map(k=>k==='crowd'&&!(S.event&&S.event.b!==undefined)?0:k==='powercut'&&!S.power.some(p=>p<1)?0:k==='boatrescue'?INC[k].w*(S.wx.kind==='storm'?3:1):k==='crash'?INC[k].w*(S.wx.wet>0.4?1.8:1):k==='hiker'&&(hour()<8||hour()>21)?0.1:INC[k].w);const k=ks[simRng.weighted(ws)];BUS.emit('other',k);if(otherQ<=0)break}}
