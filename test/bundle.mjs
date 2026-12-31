import * as THREE from 'three';
import { CSM } from 'three/examples/jsm/csm/CSM.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// ===== CONFIG =====
// Every balance number lives here. Units are in the comments.
const VERSION = '1.0.0';
const CONFIG = {
  seed: 4721,                     // default island seed; same seed, same island
  time: {
    realSecPerGameMin: 2,         // 1 game minute = 2 real seconds
    fast: 4,                      // speed-up factor when nothing urgent is happening
    sleepFactor: 60,              // speed while asleep
    startHour: 14.2,              // first shift starts mid-afternoon
  },
  quality: {                      // section 4 budgets
    high:   { fps:60, people:60, mid:170, cars:40, view:2500, dpr:2,   cascades:3, shadow:2048, lights:12, detail:330, texSize:512, trees:52000, treeNear:90, grass:26000, grassR:62, ao:true,  bloom:true, farStep:4 },
    medium: { fps:60, people:28, mid:70,  cars:18, view:1300, dpr:1.5, cascades:2, shadow:1024, lights:6,  detail:210, texSize:256, trees:16000,  treeNear:34, grass:9000,  grassR:40, ao:false, bloom:true, farStep:8 },
    low:    { fps:30, people:16, mid:30,  cars:10, view:700,  dpr:1,   cascades:1, shadow:1024, lights:3,  detail:140, texSize:256, trees:6000,  treeNear:12, grass:0,     grassR:0,  ao:false, bloom:false, farStep:8 },
  },
  render: { near:0.12, dynMin:0.7, dynMax:1.0, slowMs:19, fastMs:14, propR:190, propRShadow:60 },
  sim: {
    hz:60, maxSteps:4,            // fixed step simulation
    budgetMs:2,                   // max background simulation time per frame
    streamMs:4,                   // max streaming time per frame
    farStepMin:10,                // far residents update every 10 game minutes
    nearR:120, midR:500,          // detail tier distances, metres
    awayDaysMax:3,                // catch-up limit, game days
  },
  player: {
    height:1.80, radius:0.32,
    walk:1.65, jog:3.6, sprint:6.6, crouch:1.1,   // m/s
    accel:14, jump:4.3, gravity:9.81, vault:1.15,
    stamina:100, drain:9, regen:14,               // per second
    health:100, vest:50, regenHealth:0.6,         // slow recovery per second when safe
    camDist:3.1, camHeight:1.58, camSide:0.45, fov:62,
    hospitalHours:9,                              // time lost when badly hurt
  },
  island: { size:8192, grid:8, chunk:256, sea:0, scale:1.245 },
  districts: [ // id, name, centre x z, people, radius, street angle, grid spacing x z, style
    { id:0,  name:'Midtown',            x:0,     z:300,   pop:900, r:440, ang:0.06,  gx:104, gz:84, style:'office',  char:'Glass offices and banks' },
    { id:1,  name:'Old Harbour',        x:900,   z:1100,  pop:620, r:345, ang:-0.22, gx:82,  gz:66, style:'brick',   char:'Brick warehouses and bars' },
    { id:2,  name:'Eastgate',           x:1700,  z:200,   pop:980, r:440, ang:0.18,  gx:112, gz:100,style:'towers',  char:'Tower blocks and corner shops' },
    { id:3,  name:'Ferrow Hill',        x:-900,  z:-500,  pop:320, r:340, ang:0.35,  gx:118, gz:104,style:'villas',  char:'Large houses behind gates' },
    { id:4,  name:'Northbank',          x:-200,  z:-1400, pop:760, r:460, ang:-0.12, gx:112, gz:74, style:'suburb',  char:'Suburbs, schools and parks' },
    { id:5,  name:'University Quarter', x:-1100, z:700,   pop:560, r:355, ang:0.12,  gx:96,  gz:88, style:'campus',  char:'Campus, cafes and the hospital' },
    { id:6,  name:'Copper Row',         x:2200,  z:1300,  pop:240, r:370, ang:-0.08, gx:138, gz:112,style:'factory', char:'Factories and the power station' },
    { id:7,  name:'Container Port',     x:2500,  z:2100,  pop:60,  r:300, ang:0.78,  gx:150, gz:120,style:'port',    char:'Cranes and container stacks' },
    { id:8,  name:'Sandpiper Beach',    x:-600,  z:2100,  pop:440, r:350, ang:0.05,  gx:104, gz:70, style:'resort',  char:'Hotels, pier and promenade' },
    { id:9,  name:'Saltwick',           x:-2600, z:1700,  pop:360, r:300, ang:0.5,   gx:74,  gz:62, style:'fishing', char:'Fishing village' },
    { id:10, name:'Greenmarch',         x:-2300, z:-200,  pop:280, r:400, ang:0.0,   gx:210, gz:180,style:'farm',    char:'Farms and grain stores' },
    { id:11, name:'Lowmarsh',           x:1500,  z:-1500, pop:200, r:330, ang:-0.3,  gx:150, gz:130,style:'marsh',   char:'Wetland and scrapyards' },
    { id:12, name:'Larkspur',           x:2400,  z:-2200, pop:160, r:330, ang:0.1,   gx:140, gz:110,style:'airport', char:'Airport and motels' },
    { id:13, name:'Highcairn',          x:-1500, z:-2300, pop:120, r:250, ang:0.25,  gx:110, gz:92, style:'mountain',char:'Mountain pass and reservoir' },
  ],
  roads: { // half width of carriageway, footpath width, speed limit m/s, lanes each way
    motorway: { hw:11,  walk:0,   v:31, lanes:2 },
    main:     { hw:6.6, walk:3.4, v:15, lanes:2 },
    street:   { hw:4.3, walk:2.5, v:11, lanes:1 },
    country:  { hw:3.9, walk:0,   v:22, lanes:1 },
    track:    { hw:2.6, walk:0,   v:9,  lanes:1 },
  },
  pop: {
    n:6000, children:850, retired:600,
    hungerAwake:5, hungerSleep:2,      // hunger lost per hour
    mealRestore:32, eatUnder:68, mealPrice:8,
    wage:120, wageMin:0.75, wageMax:1.35, tax:0.18,
    rent:26, pension:75, dole:50, childSupport:22,
    foodBankMeals:300, foodBankHunger:35,
    billChance:0.012, billMin:150, billMax:900,
    debtCap:1800, debtReset:720,
    spendRate:0.22, spendAbove:300,    // of savings above this, daily
    hireRate:0.35,
    trustMin:0.4, trustMax:0.75, trustHome:0.55, trustDrift:0.02,
    walkSpeed:1.38, driveSpeed:12.5,   // m/s, used for trip lengths
    walkMax:260,                       // walk if a trip is shorter than this, metres
    carOwn:0.52,
  },
  food: {
    farms:9000, boats:3000, importMax:14000, importBase:6000, importExp:1.6,
    targetDays:4, maxDays:7, priceExp:0.5, priceLo:0.6, priceHi:3, priceStep:0.35, demand:18000,
  },
  goods: { // same stock-and-price idea for other goods: daily use, daily supply, base price
    fuel:     { use:4200, supply:4400, base:1.7, exp:0.45 },
    power:    { use:9000, supply:9300, base:0.2, exp:0.6 },
    materials:{ use:2600, supply:2700, base:42,  exp:0.4 },
    medicine: { use:900,  supply:930,  base:14,  exp:0.5 },
  },
  sectors: [ // name, sites, staff per site, wage factor, private business, opening hours
    { k:'farm',    n:'Farm',              sites:14, staff:25, wage:0.95, priv:1, open:[5.5,15.5] },
    { k:'fishing', n:'Fishing boat',      sites:10, staff:12, wage:0.95, priv:1, open:[4.5,13.5] },
    { k:'plant',   n:'Food plant',        sites:8,  staff:25, wage:1.00, priv:1, open:[6,16] },
    { k:'shop',    n:'Shop',              sites:90, staff:5,  wage:0.85, priv:1, open:[7.5,21] },
    { k:'cafe',    n:'Cafe or bar',       sites:70, staff:6,  wage:0.80, priv:1, open:[7,23.5] },
    { k:'port',    n:'Port and logistics',sites:6,  staff:60, wage:1.15, priv:1, open:[6,18] },
    { k:'factory', n:'Factory',           sites:10, staff:45, wage:1.05, priv:1, open:[7,17] },
    { k:'build',   n:'Construction',      sites:12, staff:20, wage:1.10, priv:1, open:[7,16] },
    { k:'office',  n:'Office or bank',    sites:30, staff:18, wage:1.35, priv:1, open:[8.5,17.5] },
    { k:'power',   n:'Power and water',   sites:3,  staff:30, wage:1.20, priv:0, open:[0,24] },
    { k:'hospital',n:'Hospital or clinic',sites:4,  staff:60, wage:1.25, priv:0, open:[0,24] },
    { k:'school',  n:'School',            sites:7,  staff:20, wage:1.10, priv:0, open:[7.5,16] },
    { k:'police',  n:'Police station',    sites:4,  staff:23, wage:1.15, priv:0, open:[0,24] },
    { k:'fire',    n:'Fire and rescue',   sites:3,  staff:20, wage:1.10, priv:0, open:[0,24] },
    { k:'council', n:'Council',           sites:2,  staff:50, wage:1.10, priv:0, open:[8.5,17] },
    { k:'transport',n:'Transport depot',  sites:10, staff:23, wage:0.95, priv:0, open:[5,22] },
    { k:'hotel',   n:'Hotel',             sites:12, staff:15, wage:0.85, priv:1, open:[0,24] },
  ],
  biz: { cashDays:6, redDays:5, reopenAfter:12, reopenChance:0.12, noise:0.16, margin:1.10 },
  crime: { // section 8.3
    base:0.0048, k:14, mid:45,
    hunger:45, hungerAt:35, broke:26, brokeMeals:3, jobless:12, debt:20, debtAt:1500,
    grudgeMax:35, grudgeFade:0.15, crew:42, nerveMax:28, nerveGain:9, nerveFade:0.04,
    trust:20, patrol:25, patrolAvg:0.3,
    night:1.7, dawn:0.5, retired:0.3,
    solvedTrust:0.04, unsolvedTrust:-0.06, grudgeAdd:14,
    solveBase:0.40,               // clear-up rate of the AI force before my work
    otherCalls:24,                // non-crime calls a day
    memory:14,                    // game days before an unsolved case goes cold
  },
  sentence: { // chance of level 0..3 by cause; days served by level
    food:[0.90,0.10,0,0], money:[0.55,0.30,0.12,0.03], temper:[0.60,0.32,0.08,0], crew:[0,0.35,0.45,0.20],
    days:[1,2,4,9],
  },
  comply: { base:45, calm:15, shout:6, officer:10, officerMax:3, robot:12, blocked:14, taser:14, gun:18, tired:12,
            trust:30, desperate:0.35, armed:15, crew:8, yes:65, stall:40 },
  tools: { // damage, range m, capacity, minimum rank index
    cuffs:  { n:'Handcuffs',    dmg:0,  range:1.9, cap:0,  rank:0 },
    spray:  { n:'Pepper spray', dmg:0,  range:4,   cap:6,  rank:0, stun:6 },
    taser:  { n:'Taser',        dmg:0,  range:8,   cap:2,  rank:0, stun:5 },
    baton:  { n:'Baton',        dmg:18, range:1.9, cap:0,  rank:0 },
    beanbag:{ n:'Beanbag gun',  dmg:25, range:25,  cap:6,  rank:2, stun:3 },
    pistol: { n:'Pistol',       dmg:30, range:50,  cap:15, rank:0 },
    carbine:{ n:'Carbine',      dmg:26, range:150, cap:30, rank:3 },
    flash:  { n:'Flash device', dmg:0,  range:20,  cap:2,  rank:3, stun:4 },
    torch:  { n:'Torch',        dmg:0,  range:0,   cap:0,  rank:0 },
  },
  evidence: { dna:0.40, camera:0.35, item:0.35, prints:0.30, plate:0.25, phone:0.18, witness:0.15, partial:0.12, motive:0.12, confession:0.45,
              charge:45, mid:62, k:8, lo:0.05, hi:0.97, rainDecay:0.05, decay:0.012 }, // decay per game hour
  rating: { start:1000, scale:400, kMin:16, kMax:48, kFall:0.4, farm:300,
            diff:{ parking:700, traffic:850, minor:950, standard:1100, serious:1350, chase:1450, crew:1650, siege:2200 } },
  ranks: [
    { n:'Constable',         rating:0,    cases:0,   kinds:0,  pay:140, unlock:'Patrol, traffic and the desk' },
    { n:'Senior Constable',  rating:1050, cases:10,  kinds:4,  pay:180, unlock:'Unmarked car and detective cases' },
    { n:'Sergeant',          rating:1200, cases:25,  kinds:7,  pay:230, unlock:'Command four units, patrol boat, beanbag gun' },
    { n:'Inspector',         rating:1350, cases:50,  kinds:10, pay:290, unlock:'Tactical team, warrants, crew cases' },
    { n:'Superintendent',    rating:1500, cases:90,  kinds:14, pay:350, unlock:'Helicopter, district budgets' },
    { n:'Chief',             rating:1650, cases:150, kinds:18, pay:420, unlock:'Full budget, policy and staffing' },
  ],
  wantedNeeds: ['', 'Foot chase, stop and talk','Car pursuit, two extra units','Roadblocks, spike strips, robot tracking','Helicopter, armed units','Tactical team, district lockdown'],
  crews: [
    { k:'tidewater',  n:'Tidewater',  trade:'Smuggling by sea',        home:[1,9,7],  members:30, colour:'#3f8f9c' },
    { k:'copperline', n:'Copperline', trade:'Cars and warehouses',     home:[6,2,11], members:30, colour:'#b8763a' },
    { k:'ledger',     n:'The Ledger', trade:'Fraud and corruption',    home:[0,3,8],  members:22, colour:'#8b84b8' },
  ],
  crewSim: { opChance:0.16, recruitBase:0.13, income:85, upkeep:46, heatFade:0.92, takeover:0.1, territoryStep:0.03 },
  terror: { firstDay:3, stageDays:0.8, startChance:0.10, cooldown:12, members:[7,11], leadChance:0.5, falseLead:0.25, mistakes:3 },
  force: { n:92, duty:30, stress:0.12, budgetDay:26000, patrolCost:7000, trainCost:3200, kitCost:2600, communityCost:3400 },
  weather: { // chance weight, wet grip, witness range, wind m/s, cloud
    clear:    { w:34, grip:1,    see:1,    wind:3,  cloud:0.18, rain:0,   fog:0.00008 },
    cloudy:   { w:28, grip:1,    see:0.95, wind:5,  cloud:0.62, rain:0,   fog:0.00013 },
    rain:     { w:18, grip:0.75, see:0.75, wind:7,  cloud:0.88, rain:0.7, fog:0.00035 },
    fog:      { w:7,  grip:0.92, see:0.5,  wind:1,  cloud:0.70, rain:0,   fog:0.0042 },
    storm:    { w:6,  grip:0.75, see:0.55, wind:17, cloud:1.0,  rain:1,   fog:0.0007 },
    heatwave: { w:7,  grip:1,    see:1,    wind:1.5,cloud:0.05, rain:0,   fog:0.00016 },
  },
  events: { every:3, list:['festival','match','harvest','ferrystrike','powercut','closure','storm','heatwave','season','march'] },
  life: { hungerPerHour:3.4, energyPerHour:4.2, stressPerCall:4, rentRoom:30, homePrice:14000, carPrice:5200 },
  audio: { master:0.8, sfx:0.9, music:0.45, voice:0.9, ambience:0.7 },
  save: { slots:3, every:60, version:3 },
};
const DAY = 1440; // game minutes in a day
// ===== UTILS + SEEDED RNG =====
const clamp=(v,a,b)=>v<a?a:v>b?b:v, clamp01=v=>v<0?0:v>1?1:v, lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t)};
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const TAU=Math.PI*2;
const wrapPi=a=>{a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI};
const dampAng=(a,b,k,dt)=>a+wrapPi(b-a)*(1-Math.exp(-k*dt));
const dist2=(ax,az,bx,bz)=>{const x=ax-bx,z=az-bz;return x*x+z*z};
const hyp=(x,z)=>Math.sqrt(x*x+z*z);
class RNG{constructor(s){this.s=s>>>0}
  f(){let t=this.s+=0x6D2B79F5;this.s>>>=0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
  r(a,b){return a+(b-a)*this.f()} i(a,b){return a+Math.floor(this.f()*(b-a+1))} pick(a){return a[Math.floor(this.f()*a.length)]}
  chance(p){return this.f()<p} g(){return(this.f()+this.f()+this.f()+this.f()-2)}
  weighted(ws){let t=0;for(const w of ws)t+=w;let r=this.f()*t;for(let i=0;i<ws.length;i++){r-=ws[i];if(r<=0)return i}return ws.length-1}}
const hash1=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296};
const hash2=(x,y)=>hash1((Math.imul(x|0,374761393)+Math.imul(y|0,668265263))|0);
const NOISE_P=new Uint8Array(512);
function seedNoise(seed){const r=new RNG(seed),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r.f()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)NOISE_P[i]=p[i&255]}
seedNoise(CONFIG.seed);
function noise2(x,y){ // gradient noise, about -1..1
  const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,xi=X&255,yi=Y&255,P=NOISE_P;
  const u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
  const g=(h,a,b)=>{h&=7;const p=h<4?a:b,q=h<4?b:a;return((h&1)?-p:p)+((h&2)?-q:q)*0.5};
  const a=P[P[xi]+yi],b=P[P[xi+1]+yi],c=P[P[xi]+yi+1],d=P[P[xi+1]+yi+1];
  return lerp(lerp(g(a,fx,fy),g(b,fx-1,fy),u),lerp(g(c,fx,fy-1),g(d,fx-1,fy-1),u),v);
}
function fbm(x,y,o){let s=0,a=0.5,n=0;for(let i=0;i<o;i++){s+=a*noise2(x,y);n+=a;a*=0.5;x=x*2.03+17.1;y=y*2.03-9.7}return s/n}
function noise3(x,y,z){return(noise2(x+z*0.71,y-z*0.43)+noise2(y+31.7+x*0.37,z*0.93+x*0.21)+noise2(z-11.3,x*0.87-y*0.29))/2.2}
class Grid{ // spatial hash of integer ids or objects
  constructor(cell){this.c=cell;this.m=new Map()}
  key(i,j){return(i+4096)*8192+(j+4096)}
  add(o,x0,z0,x1,z1){const c=this.c;for(let i=Math.floor(x0/c);i<=Math.floor(x1/c);i++)for(let j=Math.floor(z0/c);j<=Math.floor(z1/c);j++){const k=this.key(i,j);let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(o)}}
  at(x,z){return this.m.get(this.key(Math.floor(x/this.c),Math.floor(z/this.c)))||EMPTY}
  query(x,z,r,out){out.length=0;const c=this.c,i0=Math.floor((x-r)/c),i1=Math.floor((x+r)/c),j0=Math.floor((z-r)/c),j1=Math.floor((z+r)/c);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=this.m.get(this.key(i,j));if(a)for(let n=0;n<a.length;n++)if(i1===i0&&j1===j0||!out.includes(a[n]))out.push(a[n])}return out}
  del(o){for(const a of this.m.values()){const i=a.indexOf(o);if(i>=0)a.splice(i,1)}}
}
const EMPTY=Object.freeze([]);
class Heap{constructor(){this.k=[];this.v=[]}get size(){return this.k.length}clear(){this.k.length=0;this.v.length=0}
  push(k,v){const K=this.k,V=this.v;let i=K.length;K.push(k);V.push(v);while(i>0){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v}
  pop(){const K=this.k,V=this.v,r=V[0],k=K.pop(),v=V.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=v}return r}}
function segDist(px,pz,ax,az,bx,bz,o){const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;const t=l?clamp01(((px-ax)*dx+(pz-az)*dz)/l):0;const x=ax+dx*t,z=az+dz*t;if(o){o.t=t;o.x=x;o.z=z}return hyp(px-x,pz-z)}
const BUS={h:{},on(e,f){(this.h[e]||=[]).push(f)},emit(e,a){const l=this.h[e];if(l)for(const f of l)f(a)}};
const fmtMoney=v=>(v<0?'-':'')+'$'+Math.abs(Math.round(v)).toLocaleString('en-US');
const fmtClock=m=>{m=((Math.floor(m)%DAY)+DAY)%DAY;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const nowMs=()=>performance.now();
// ===== STATE =====
// S is everything that is saved. R is what only matters while running.
const S={};
const R={t:0,dt:0,frame:0};
// ===== WORLD GEN =====
// W holds the generated island. It is rebuilt from the seed on every load and never saved.
const W={ready:false};
const GN=CONFIG.island.size/CONFIG.island.grid+1, GC=CONFIG.island.grid, HALF=CONFIG.island.size/2;
// coast radius by compass angle (degrees, x east, z south)
const COAST=[[-180,3420],[-150,3400],[-123,3440],[-95,3150],[-70,3300],[-43,3560],[-20,3330],[0,2950],[20,3000],[31,3060],[37,3160],[43,3170],[47,2950],[52,2080],[58,1590],[64,1555],[72,1640],[80,1960],[92,2180],[106,2250],[120,2480],[135,2900],[147,3040],[160,3240],[180,3420]];
const RIVER=[[-1960,-1960,158],[-1840,-1620,78],[-1770,-1250,24],[-1725,-850,7],[-1690,-450,-1.6],[-1650,200,-2.6],[-1690,800,-2.8],[-1640,1300,-3],[-1530,1900,-3.2],[-1480,2850,-4]];
const RESERVOIR={x:-2090,z:-2130,r:185,y:171};
const RUNWAY={x:1960,z:-2660,len:1080,w:46,ang:0};
function coastR(a){const d=a*180/Math.PI;let i=0;while(i<COAST.length-2&&COAST[i+1][0]<d)i++;const [a0,r0]=COAST[i],[a1,r1]=COAST[i+1];const t=clamp01((d-a0)/(a1-a0));return lerp(r0,r1,t*t*(3-2*t))}
function coastDist(x,z){const r=hyp(x,z)||1,a=Math.atan2(z,x);const s=CONFIG.island.scale;
  return coastR(a)*(0.42+0.58*s)+fbm(x/820,z/820,3)*150+noise2(x/170+9,z/170)*26-r}
function riverInfo(x,z,o){x-=Math.sin((z-175)*0.0069043)*70*smooth(-1250,-500,z);let best=1e9,by=0;const p={};for(let i=0;i<RIVER.length-1;i++){const a=RIVER[i],b=RIVER[i+1];if(best<1e8){const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(hyp(mx-x,mz-z)-520>best)continue}
    const d=segDist(x,z,a[0],a[1],b[0],b[1],p);if(d<best){best=d;by=lerp(a[2],b[2],p.t);o&&(o.x=p.x,o.z=p.z)}}o&&(o.y=by);return best+noise2(x/90,z/90)*7}
const DLEVEL=[9,3.4,10,58,22,16,7,3.4,5.5,4.2,14,3.6,9,208];
function naturalHeight(x,z){
  const d=coastDist(x,z);let h;
  if(d<0)h=Math.max(-42,d*0.085-0.4);
  else{
    h=1.6*smooth(0,34,d)+5.5*smooth(20,300,d)-0.4*(1-smooth(0,10,d));
    const inl=smooth(140,1000,d);
    h+=inl*Math.max(0,15+30*fbm(x/1150+3,z/1150,4)+9*noise2(x/210,z/210));
    const mx=(x+1750)/760,mz=(z+2380)/560,m=Math.exp(-(mx*mx+mz*mz));
    const m2=Math.exp(-(((x+650)/620)**2+((z+2250)/420)**2))*0.42, m3=Math.exp(-(((x+2550)/430)**2+((z+1500)/560)**2))*0.36;
    const mm=(m+m2+m3)*smooth(0,520,d);
    if(mm>0.02){let rg=0,amp=0.55,fx=x/620,fz=z/620;for(let i=0;i<5;i++){rg+=amp*(1-Math.abs(noise2(fx,fz))*1.7);amp*=0.48;fx=fx*2.05+5;fz=fz*2.05-3}
      h+=(mm-0.02)*(222+405*clamp(rg,0,1.15))}
    const fh=Math.exp(-(((x+900)/430)**2+((z+500)/400)**2));h+=fh*36;
  }
  return h}
function genTerrain(){
  const H=new Float32Array(GN*GN),CD=new Float32Array(GN*GN);
  const o={};
  for(let j=0;j<GN;j++){const z=j*GC-HALF;for(let i=0;i<GN;i++){const x=i*GC-HALF,k=j*GN+i;
    const r=hyp(x,z);let cd;
    if(r>4250){cd=-600;CD[k]=cd;H[k]=-42;continue}
    cd=coastDist(x,z);CD[k]=cd;let h=naturalHeight(x,z);
    // districts sit on gentle ground
    for(const D of CONFIG.districts){const q=hyp(x-D.x,z-D.z);if(q<D.r+260){
      const mtn=D.id===13,hard=D.id===7||D.id===1;const w=smooth(D.r+240,D.r*0.92,q)*smooth(hard?-4:0,hard?12:110,cd)*(mtn?0.86:1);
      const lv=DLEVEL[D.id]+noise2(x/260+D.id,z/260)*(mtn?14:D.id===3?7:hard?0.3:1.4);h=lerp(h,lv,w)}}
    { const q=segDist(x,z,RUNWAY.x-RUNWAY.len/2,RUNWAY.z,RUNWAY.x+RUNWAY.len/2,RUNWAY.z);if(q<300)h=lerp(h,9,smooth(280,110,q)*smooth(0,60,cd)) }
    // reservoir bowl
    { const q=hyp(x-RESERVOIR.x,z-RESERVOIR.z)+noise2(x/70,z/70)*16;if(q<420){h=lerp(h,RESERVOIR.y+4,smooth(420,RESERVOIR.r+20,q));if(q<RESERVOIR.r+20)h=lerp(h,RESERVOIR.y-14,smooth(RESERVOIR.r+20,RESERVOIR.r-50,q))} }
    // river valley
    if(x<-1200&&x>-2300&&z>-2100){const q=riverInfo(x,z,o);if(q<230){const bank=o.y+4.2;if(h>bank)h=lerp(h,bank,smooth(230,34,q)*0.93);h=lerp(h,Math.min(h,o.y),smooth(30,15,q))}}
    // marsh ponds
    { const q=hyp(x-1540,z+1560);if(q<760){const n=fbm(x/150,z/150,3)+0.10;if(n>0.12)h=lerp(h,-1.1,smooth(0.12,0.24,n)*smooth(760,560,q)*smooth(40,120,cd))} }
    H[k]=h}}
  W.H=H;W.CD=CD;
}
function terrainH(x,z){ // matches the 8 m mesh triangulation exactly
  let fx=(x+HALF)/GC,fz=(z+HALF)/GC;if(fx<0)fx=0;else if(fx>GN-1.001)fx=GN-1.001;if(fz<0)fz=0;else if(fz>GN-1.001)fz=GN-1.001;
  const i=fx|0,j=fz|0;fx-=i;fz-=j;const H=W.H,k=j*GN+i,a=H[k],b=H[k+1],c=H[k+GN],d=H[k+GN+1];
  return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz)}
function terrainN(x,z,o){const e=4,l=terrainH(x-e,z),r=terrainH(x+e,z),u=terrainH(x,z-e),d=terrainH(x,z+e);const nx=l-r,nz=u-d,ny=2*e,m=Math.hypot(nx,ny,nz);o.x=nx/m;o.y=ny/m;o.z=nz/m;return o}
const coastAt=(x,z)=>{const i=clamp(Math.round((x+HALF)/GC),0,GN-1),j=clamp(Math.round((z+HALF)/GC),0,GN-1);return W.CD[j*GN+i]};
function districtAt(x,z){let b=-1,bd=1e9;for(const D of CONFIG.districts){const q=hyp(x-D.x,z-D.z)-D.r;if(q<bd){bd=q;b=D.id}}return bd<140?b:-1}
function nearestDistrict(x,z){let b=0,bd=1e9;for(const D of CONFIG.districts){const q=hyp(x-D.x,z-D.z)-D.r;if(q<bd){bd=q;b=D.id}}return b}

// ---- buildings ----
// wall: material layer key, roof: flat | gable | hip | saw, win: window style, st: storey height
const BT={
  glass:   {w:[24,34],d:[23,29],fl:[9,20],st:3.7,gf:4.6,wall:'curtain',roof:'flat',win:'curtain',use:'office',tint:['#9fb4bd','#8fa3a8','#b9c2c0','#7d929e']},
  stone:   {w:[17,27],d:[19,27],fl:[4,9],st:3.6,gf:4.6,wall:'stone',roof:'flat',win:'tall',use:'office',tint:['#e3dac8','#c9c4bc','#bfae95','#a9a49c','#d8c3a2','#b9bcbc']},
  mixed:   {w:[10,16],d:[14,20],fl:[3,6],st:3.1,gf:4.4,wall:'brick',roof:'flat',win:'sash',use:'shopflat',tint:['#b5705a','#a9674f','#c6a07c','#d8cdb9']},
  flats:   {w:[20,28],d:[13,16],fl:[4,6],st:3,gf:3.2,wall:'render',roof:'flat',win:'wide',use:'flats',balcony:1,tint:['#d9d3c6','#cbbfae','#c4c8c6','#d8c8b2']},
  slab:    {w:[36,46],d:[13,15],fl:[8,14],st:2.9,gf:3.4,wall:'concrete',roof:'flat',win:'wide',use:'flats',balcony:1,tint:['#c3bfb6','#b8b8b4','#cfc7b6','#b3aca0']},
  corner:  {w:[9,13],d:[10,13],fl:[2,3],st:3,gf:4.2,wall:'brick',roof:'flat',win:'sash',use:'shopflat',tint:['#a8654e','#b98566','#cfc3ae']},
  warehouse:{w:[18,28],d:[18,24],fl:[2,4],st:4,gf:4.6,wall:'brick',roof:'gable',win:'arch',use:'industry',tint:['#96523f','#a35d47','#8c5342']},
  terrace: {w:[7,10],d:[11,15],fl:[3,4],st:3,gf:4.2,wall:'brick',roof:'gable',win:'sash',use:'shopflat',tint:['#a35b45','#b87a5f','#c9b79c','#8f5140']},
  house:   {w:[8.5,11.5],d:[8.5,10.5],fl:[2,2],st:2.9,gf:3,wall:'brick',roof:'gable',win:'house',use:'home',set:6.2,garden:1,tint:['#b4735b','#c7a88a','#d6cdbd','#a8644e','#cbb79a']},
  bungalow:{w:[11,14],d:[8,10],fl:[1,1],st:2.9,gf:3,wall:'render',roof:'hip',win:'house',use:'home',set:7,garden:1,tint:['#ddd5c4','#d3c8b4','#c9cfcb']},
  villa:   {w:[15,21],d:[12,15],fl:[2,3],st:3.3,gf:3.6,wall:'render',roof:'hip',win:'tall',use:'home',set:15,garden:1,gate:1,tint:['#e6dfd1','#d9cdb7','#cfc9bf','#e2d3bd']},
  hall:    {w:[28,38],d:[15,19],fl:[3,4],st:3.6,gf:4,wall:'brick',roof:'gable',win:'tall',use:'office',set:5,tint:['#a4614a','#b0705a','#c1ab8e']},
  shed:    {w:[32,46],d:[24,32],fl:[1,1],st:9,gf:9,wall:'metal',roof:'saw',win:'strip',use:'industry',set:8,yard:1,tint:['#8e9aa0','#a3a69f','#7f8f8a','#b0a896']},
  unit:    {w:[18,26],d:[14,20],fl:[1,2],st:4.2,gf:5,wall:'metal',roof:'gable',win:'strip',use:'industry',set:6,yard:1,tint:['#9aa3a5','#8b9791','#b8a98e']},
  hotel:   {w:[26,38],d:[15,18],fl:[6,11],st:3.1,gf:4.6,wall:'render',roof:'flat',win:'wide',use:'hotel',balcony:1,set:4,tint:['#efe8db','#e6ddcf','#dfe5e4','#ecdcc6']},
  guest:   {w:[9,13],d:[11,14],fl:[3,4],st:3,gf:3.6,wall:'render',roof:'gable',win:'sash',use:'shopflat',tint:['#e2d9c8','#cfdad9','#e5d2bb','#d8dfd2']},
  cottage: {w:[6.5,9],d:[7.5,9.5],fl:[2,2],st:2.6,gf:2.8,wall:'render',roof:'gable',win:'house',use:'home',set:1.5,tint:['#e4ddce','#c9d6d8','#e0cfae','#d9b7a0','#b9c9bc']},
  farmhouse:{w:[11,15],d:[8.5,10],fl:[2,2],st:2.9,gf:3,wall:'stone',roof:'gable',win:'house',use:'home',set:14,garden:1,tint:['#c7bba4','#bcb19b']},
  barn:    {w:[13,17],d:[22,30],fl:[1,1],st:6.5,gf:6.5,wall:'timber',roof:'gable',win:'none',use:'farm',set:18,yard:1,tint:['#7c4a38','#6d5a48','#8a7a66']},
  shack:   {w:[7,10],d:[6,9],fl:[1,1],st:2.8,gf:2.9,wall:'timber',roof:'gable',win:'house',use:'home',set:6,tint:['#8b7f6e','#77705f','#93816a']},
  motel:   {w:[30,40],d:[8.5,10],fl:[2,2],st:2.9,gf:3,wall:'render',roof:'flat',win:'wide',use:'hotel',set:14,yard:1,balcony:1,tint:['#e0d4bf','#cfd8d6']},
  chalet:  {w:[9,13],d:[9,12],fl:[2,2],st:2.8,gf:3,wall:'timber',roof:'gable',win:'house',use:'home',set:6,tint:['#7a5a40','#8d6d4e','#66503c']},
};
const STYLE={ // building mix by district style, weights
  office:{glass:4,stone:5,mixed:5}, brick:{warehouse:2,terrace:7,mixed:3}, towers:{slab:4,corner:4,flats:4},
  villas:{villa:1}, suburb:{house:7,bungalow:2,corner:0.7}, campus:{hall:2,mixed:4,flats:3,terrace:2},
  factory:{shed:4,unit:3,corner:1}, port:{unit:1}, resort:{hotel:3,guest:4,mixed:1}, fishing:{cottage:8,guest:1.4,unit:0.5},
  farm:{farmhouse:2,barn:2}, marsh:{shack:4,unit:2}, airport:{motel:3,unit:2,flats:1}, mountain:{chalet:5,guest:1} };
const LANDMARKS=[ // key, name, district, near x z, template overrides
  {k:'hq',n:'Police Headquarters',d:0,x:40,z:380,w:42,dp:27,fl:6,st:3.7,gf:5,wall:'stone',win:'tall',roof:'flat',tint:'#cfcac0',use:'police'},
  {k:'meridian',n:'Meridian Tower',d:0,x:-40,z:210,w:34,dp:30,fl:33,st:3.8,gf:7,wall:'curtain',win:'curtain',roof:'flat',tint:'#8fa9b4',use:'office'},
  {k:'bank',n:'First Kestrel Bank',d:0,x:110,z:250,w:28,dp:24,fl:4,st:4,gf:6,wall:'stone',win:'tall',roof:'flat',tint:'#ddd3bf',use:'bank'},
  {k:'council',n:'Council House',d:0,x:-150,z:420,w:36,dp:26,fl:4,st:4,gf:5,wall:'stone',win:'tall',roof:'hip',tint:'#d6cbb3',use:'council'},
  {k:'courthouse',n:'Island Court',d:0,x:150,z:470,w:32,dp:25,fl:3,st:4.2,gf:5.5,wall:'stone',win:'tall',roof:'flat',tint:'#d9d2c4',use:'council'},
  {k:'st1',n:'Old Harbour Station',d:1,x:850,z:1060,w:24,dp:17,fl:3,st:3.4,gf:4.2,wall:'brick',win:'sash',roof:'flat',tint:'#a56350',use:'police'},
  {k:'st2',n:'Eastgate Station',d:2,x:1680,z:240,w:26,dp:17,fl:3,st:3.4,gf:4.2,wall:'concrete',win:'wide',roof:'flat',tint:'#c4c3bc',use:'police'},
  {k:'st3',n:'Saltwick Station',d:9,x:-2580,z:1680,w:18,dp:13,fl:2,st:3.1,gf:3.6,wall:'render',win:'sash',roof:'gable',tint:'#dfe3e2',use:'police'},
  {k:'hospital',n:'Kestrel General Hospital',d:5,x:-1080,z:760,w:58,dp:26,fl:6,st:3.6,gf:4.6,wall:'render',win:'wide',roof:'flat',tint:'#e9e8e2',use:'hospital'},
  {k:'clinic1',n:'Harbour Clinic',d:1,x:960,z:980,w:18,dp:15,fl:2,st:3.2,gf:4,wall:'render',win:'wide',roof:'flat',tint:'#e6e6e0',use:'hospital'},
  {k:'clinic2',n:'Eastgate Clinic',d:2,x:1780,z:110,w:20,dp:15,fl:2,st:3.2,gf:4,wall:'render',win:'wide',roof:'flat',tint:'#dfe3e0',use:'hospital'},
  {k:'clinic3',n:'Northbank Clinic',d:4,x:-140,z:-1360,w:20,dp:15,fl:2,st:3.2,gf:4,wall:'brick',win:'wide',roof:'flat',tint:'#b97d64',use:'hospital'},
  {k:'school1',n:'Northbank Primary',d:4,x:-330,z:-1480,w:42,dp:18,fl:2,st:3.4,gf:3.6,wall:'brick',win:'wide',roof:'flat',tint:'#b47a62',use:'school',set:12},
  {k:'school2',n:'Fernway School',d:4,x:20,z:-1300,w:40,dp:18,fl:2,st:3.4,gf:3.6,wall:'brick',win:'wide',roof:'flat',tint:'#c08a6e',use:'school',set:12},
  {k:'school3',n:'Eastgate Academy',d:2,x:1560,z:60,w:44,dp:20,fl:3,st:3.4,gf:3.8,wall:'concrete',win:'wide',roof:'flat',tint:'#c9c4b6',use:'school',set:8},
  {k:'school4',n:'Harbour School',d:1,x:760,z:1000,w:30,dp:16,fl:3,st:3.4,gf:3.8,wall:'brick',win:'tall',roof:'gable',tint:'#a7624c',use:'school'},
  {k:'school5',n:'Saltwick School',d:9,x:-2650,z:1620,w:26,dp:14,fl:1,st:3.6,gf:3.8,wall:'render',win:'tall',roof:'gable',tint:'#dcd6c6',use:'school'},
  {k:'school6',n:'Kestrel University',d:5,x:-1180,z:600,w:60,dp:20,fl:4,st:3.8,gf:4.6,wall:'brick',win:'tall',roof:'gable',tint:'#a8674f',use:'school',set:8},
  {k:'school7',n:'Greenmarch School',d:10,x:-2280,z:-160,w:28,dp:14,fl:1,st:3.4,gf:3.6,wall:'brick',win:'wide',roof:'gable',tint:'#b57c62',use:'school',set:12},
  {k:'power',n:'Copper Row Power Station',d:6,x:2330,z:1390,w:62,dp:34,fl:1,st:21,gf:21,wall:'brick',win:'arch',roof:'flat',tint:'#94604c',use:'power',set:10},
  {k:'water',n:'Water Works',d:6,x:2060,z:1200,w:30,dp:20,fl:1,st:7,gf:7,wall:'concrete',win:'strip',roof:'flat',tint:'#b9bab2',use:'power',set:8},
  {k:'ferry',n:'Ferry Terminal',d:1,x:950,z:1290,w:44,dp:20,fl:2,st:4,gf:5,wall:'curtain',win:'curtain',roof:'flat',tint:'#a9bcc1',use:'ferry'},
  {k:'terminal',n:'Larkspur Airport',d:12,x:2150,z:-2450,w:86,dp:26,fl:2,st:4.6,gf:5.4,wall:'curtain',win:'curtain',roof:'flat',tint:'#b7c4c7',use:'airport',set:16},
  {k:'hangar',n:'Air Support Hangar',d:12,x:2450,z:-2440,w:40,dp:28,fl:1,st:11,gf:11,wall:'metal',win:'strip',roof:'gable',tint:'#a9b1b2',use:'industry',set:12},
  {k:'customs',n:'Customs House',d:7,x:2440,z:2060,w:26,dp:16,fl:3,st:3.5,gf:4.2,wall:'brick',win:'sash',roof:'flat',tint:'#a96a54',use:'office'},
  {k:'fire1',n:'Midtown Fire Station',d:0,x:220,z:160,w:28,dp:20,fl:2,st:3.6,gf:5,wall:'brick',win:'wide',roof:'flat',tint:'#a2503f',use:'fire'},
  {k:'fire2',n:'Eastgate Fire Station',d:2,x:1840,z:330,w:26,dp:18,fl:2,st:3.6,gf:5,wall:'brick',win:'wide',roof:'flat',tint:'#a85a47',use:'fire'},
  {k:'fire3',n:'Sandpiper Rescue',d:8,x:-520,z:2060,w:22,dp:16,fl:2,st:3.4,gf:5,wall:'render',win:'wide',roof:'flat',tint:'#e2dccd',use:'fire'},
  {k:'ranger',n:'Ranger Station',d:13,x:-1480,z:-2330,w:16,dp:11,fl:2,st:3,gf:3.2,wall:'timber',win:'house',roof:'gable',tint:'#7b5c42',use:'council',set:7},
  {k:'gala',n:'Harbour Market Hall',d:1,x:900,z:1130,w:38,dp:22,fl:1,st:8,gf:8,wall:'brick',win:'arch',roof:'gable',tint:'#a7604a',use:'market'},
];
function obbCorners(b,m=0,o=[]){const c=Math.cos(b.rot),s=Math.sin(b.rot),hw=b.w/2+m,hd=b.d/2+m;o.length=0;
  for(const [u,v] of [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]])o.push(b.x+u*c+v*s,b.z-u*s+v*c);return o}
function obbOverlap(a,b,m){ // separating axis on two rotated rectangles
  const dx=b.x-a.x,dz=b.z-a.z,R=(hyp(a.w,a.d)+hyp(b.w,b.d))/2+m;if(dx*dx+dz*dz>R*R)return false;
  const t=(p,q)=>{const c=Math.cos(p.rot),s=Math.sin(p.rot);const e=p.rot-q.rot,ac=Math.abs(Math.cos(e)),as=Math.abs(Math.sin(e));
    const u=Math.abs(dx*c-dz*s),v=Math.abs(dx*s+dz*c);
    return u>p.w/2+q.w/2*ac+q.d/2*as+m||v>p.d/2+q.w/2*as+q.d/2*ac+m};
  return!(t(a,b)||t(b,a))}
function placeBuildings(rng){
  const B=W.buildings=[],G=W.bGrid=new Grid(64),tmp=[];
  const free=(b,pad)=>{ // room for the plot: away from roads, water, other plots
    const cs=obbCorners(b,0.4);
    for(let i=0;i<8;i+=2){if(terrainH(cs[i],cs[i+1])<0.9||coastAt(cs[i],cs[i+1])<(b.quay?4:16))return false}
    const R=hyp(b.w,b.d)/2;for(const e of W.eGrid.query(b.x,b.z,R+22,tmp)){const E=W.edges[e];const c=CONFIG.roads[E.cls];const need=c.hw+c.walk+0.15;
      if(segRectDist(W.nx[E.a],W.nz[E.a],W.nx[E.b],W.nz[E.b],b)<need)return false}
    for(const o of G.query(b.x,b.z,R+30,[]))if(obbOverlap(b,o,pad))return false;
    if(hyp(b.x-RUNWAY.x,b.z-RUNWAY.z)<RUNWAY.len*0.75&&Math.abs(b.z-RUNWAY.z)<b.d/2+75)return false;
    for(const s of W.sites)if(s.r&&hyp(b.x-s.x,b.z-s.z)<s.r+R*0.8)return false;
    return true};
  const add=b=>{b.id=B.length;B.push(b);const R=hyp(b.w,b.d)/2;G.add(b,b.x-R,b.z-R,b.x+R,b.z+R);
    b.y=0;const cs=obbCorners(b);let mx=-1e9,mn=1e9;for(let i=0;i<8;i+=2){const h=terrainH(cs[i],cs[i+1]);mx=Math.max(mx,h);mn=Math.min(mn,h)}
    b.y=Math.max(b.roadY+0.15,lerp(mn,mx,0.75));b.base=mn-1.2;b.h=b.gf+(b.fl-1)*b.st;
    const s=Math.sin(b.rot),c=Math.cos(b.rot);b.doorOff=b.doorOff??0;b.dx=b.x+b.doorOff*c+(b.d/2)*s;b.dz=b.z-b.doorOff*s+(b.d/2)*c; // door faces the street, +d side
    b.out={x:b.dx+s*1.4,z:b.dz+c*1.4};return b};
  const slot=(E,side,s,w,d,set)=>{ // building centred at distance s along the edge
    const ax=W.nx[E.a],az=W.nz[E.a],bx=W.nx[E.b],bz=W.nz[E.b],ux=(bx-ax)/E.len,uz=(bz-az)/E.len,px=-uz*side,pz=ux*side,c=CONFIG.roads[E.cls];
    const o=c.hw+c.walk+0.25+set+d/2;const x=ax+ux*s+px*o,z=az+uz*s+pz*o;
    return{x,z,w,d,rot:Math.atan2(-px,-pz),edge:E.id,es:s,side,roadY:lerp(W.ny[E.a],W.ny[E.b],s/E.len),set}};
  // landmarks first
  for(const L of LANDMARKS){let done=null;
    const es=W.edges.filter(E=>E.dist===L.d&&E.cls!=='motorway'&&!E.bridge).map(E=>[E,hyp((W.nx[E.a]+W.nx[E.b])/2-L.x,(W.nz[E.a]+W.nz[E.b])/2-L.z)]).sort((a,b)=>a[1]-b[1]);
    outer:for(const pass of [0,1,2])for(const [E] of es){const sc=pass===2?0.8:1;const w=L.w*sc,d=L.dp*sc;if(E.len<w*0.75)continue;
      for(const side of[1,-1])for(let f=0;f<7;f++){const s=E.len*(0.5+(f%2?-1:1)*Math.ceil(f/2)*0.1);const b=slot(E,side,s,w,d,(L.set||1.5)*(pass?0.4:1));if(free(b,1.2)){done=b;break outer}}}
    if(!done){W.genNotes.push('no room for '+L.k);continue}
    Object.assign(done,{t:'landmark',k:L.k,name:L.n,dist:L.d,fl:L.fl,st:L.st,gf:L.gf,wall:L.wall,win:L.win,roof:L.roof,tint:L.tint,use:L.use,seed:rng.i(1,1e6)});W.lm[L.k]=add(done)}
  // ordinary plots along every street
  const order=W.edges.filter(E=>E.dist>=0&&E.cls!=='motorway'&&!E.bridge).sort((a,b)=>(a.cls==='main'?0:1)-(b.cls==='main'?0:1)||a.id-b.id);
  for(const E of order){const D=CONFIG.districts[E.dist],mix=STYLE[D.style],keys=Object.keys(mix),ws=keys.map(k=>mix[k]);const c=CONFIG.roads[E.cls];
    const cDist=hyp((W.nx[E.a]+W.nx[E.b])/2-D.x,(W.nz[E.a]+W.nz[E.b])/2-D.z)/D.r;
    if(D.style==='port'&&!rng.chance(0.3))continue;
    for(const side of[1,-1]){let s=E.trimA+1+rng.r(0,3);const end=E.len-E.trimB-1;let guard=0;
      while(s<end-6&&guard++<60){
        if(rng.chance(D.style==='farm'?0.55:D.style==='marsh'?0.45:D.style==='villas'?0.12:0.05)){s+=rng.r(8,22);continue}
        let k=keys[rng.weighted(ws)],T=BT[k];
        if(D.style==='office'&&cDist>0.72&&k==='glass'){k='mixed';T=BT[k]}
        let w=rng.r(...T.w),d=rng.r(...T.d);if(s+w>end){w=end-s;if(w<T.w[0]*0.82){ // try the smallest type that fits
            const alt=keys.filter(q=>BT[q].w[0]<=end-s);if(!alt.length)break;k=rng.pick(alt);T=BT[k];w=Math.min(end-s,rng.r(...T.w));d=rng.r(...T.d)}}
        const set=T.set||0;let ok=null;
        for(const [q,m] of[[1,1],[0.86,0.6],[0.74,0.3]]){const b=slot(E,side,s+w/2,w,d*q,set*m);if(free(b,D.style==='suburb'||D.style==='villas'?1.6:0.12)){ok=b;break}}
        if(!ok){s+=5;continue}
        let fl=rng.i(...T.fl);if(k==='glass')fl=Math.round(lerp(fl+7,Math.max(7,fl-5),cDist));if(k==='stone'&&cDist<0.4)fl+=2;
        Object.assign(ok,{t:k,dist:E.dist,fl,st:T.st,gf:T.gf,wall:rng.chance(0.25)&&T.wall==='brick'?'render':T.wall,win:T.win,roof:T.roof,tint:rng.pick(T.tint),use:T.use,balcony:T.balcony&&rng.chance(0.8),garden:T.garden,gate:T.gate,yard:T.yard,seed:rng.i(1,1e6)});
        add(ok);s+=w+(D.style==='suburb'?rng.r(2.2,4.5):D.style==='villas'?rng.r(9,18):D.style==='farm'?rng.r(18,60):D.style==='marsh'?rng.r(10,30):D.style==='factory'?rng.r(5,12):D.style==='resort'?rng.r(1,5):D.style==='towers'?rng.r(3,12):D.style==='mountain'?rng.r(5,14):rng.chance(0.15)?rng.r(3,5):0.12)}}}
  for(const b of B)b.chunk=chunkKey(b.x,b.z);
}
function segRectDist(ax,az,bx,bz,b){ // distance from a segment to a rotated rectangle
  const c=Math.cos(b.rot),s=Math.sin(b.rot),hw=b.w/2,hd=b.d/2;const L=(x,z)=>{x-=b.x;z-=b.z;return[x*c-z*s,x*s+z*c]};
  const [x0,y0]=L(ax,az),[x1,y1]=L(bx,bz);
  let t0=0,t1=1;const dx=x1-x0,dy=y1-y0;let hit=true;for(const [p,q] of [[-dx,x0+hw],[dx,hw-x0],[-dy,y0+hd],[dy,hd-y0]]){if(Math.abs(p)<1e-9){if(q<0){hit=false;break}}else{const r=q/p;if(p<0){if(r>t1){hit=false;break}t0=Math.max(t0,r)}else{if(r<t0){hit=false;break}t1=Math.min(t1,r)}}}
  if(hit)return 0;let m=1e9;const pr=(x,y)=>{const ex=Math.max(Math.abs(x)-hw,0),ey=Math.max(Math.abs(y)-hd,0);return hyp(ex,ey)};m=Math.min(pr(x0,y0),pr(x1,y1));
  for(const [u,v] of[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]])m=Math.min(m,segDist(u,v,x0,y0,x1,y1));return m}
const chunkKey=(x,z)=>Math.floor((x+HALF)/256)+Math.floor((z+HALF)/256)*32;

// ---- free-standing sites ----
function seaward(x,z,want){ // walk away from the centre until the coast distance matches
  const r=hyp(x,z),ux=x/r,uz=z/r;let q=r;for(let i=0;i<500&&coastAt(ux*q,uz*q)>want;i++)q+=4;for(let i=0;i<500&&coastAt(ux*q,uz*q)<want;i++)q-=4;return{x:ux*q,z:uz*q,ang:Math.atan2(ux,uz)}}
function placeSites(rng){
  const S=W.sites=[];
  const pier=seaward(-560,2300,14);S.push({k:'pier',n:'Sandpiper Pier',x:pier.x,z:pier.z,rot:pier.ang,len:230,w:14,r:26});
  const lh=seaward(-2900,1560,26);S.push({k:'lighthouse',n:'Saltwick Light',x:lh.x,z:lh.z,rot:lh.ang,r:16});
  S.push({k:'dam',n:'Highcairn Dam',x:RESERVOIR.x+128,z:RESERVOIR.z+138,rot:Math.PI*0.75,len:170,r:0});
  S.push({k:'stadium',n:'Kestrel Ground',x:1240,z:-560,rot:0.2,r:88,w:150,d:112});
  for(const [i,a] of[[0,36.5],[1,38.3],[2,40.1],[3,41.9]].entries()){const t=a[1]*Math.PI/180,p=seaward(Math.cos(t)*3000,Math.sin(t)*3000,22);S.push({k:'crane',n:'Quay crane '+(i+1),x:p.x,z:p.z,rot:p.ang,r:17})}
  for(const [k,x,z] of[['jetty',-2700,1850],['jetty',-2560,2010],['jetty',760,1420],['jetty',860,1440],['jetty',1040,1420]]){const p=seaward(x,z,10);S.push({k:'jetty',n:'Jetty',x:p.x,z:p.z,rot:p.ang,len:46,w:3.4,r:7})}
  const fp=seaward(940,1370,8);S.push({k:'ferryquay',n:'Ferry quay',x:fp.x,z:fp.z,rot:fp.ang,len:60,w:16,r:14});
  S.push({k:'runway',n:'Runway',x:RUNWAY.x,z:RUNWAY.z,rot:0,r:0});
}
// ---- scattered things: trees, street furniture, parked cars ----
const PROP={lamp:0,bench:1,bin:2,bollard:3,busstop:4,signal:5,sign:6,hydrant:7,cabinet:8,fence:9,hedge:10,bale:11,silo:12,container:13,pole:14,cone:15,barrel:16,pallet:17,planter:18,boat:19,umbrella:20,goal:21,skip:22,rock:23,reed:24};
const PROPN=Object.keys(PROP);
function scatter(rng){
  const T=[],P=[],PC=[];W.lampPts=[];
  const nearRoad=(x,z,m)=>{for(const e of W.eGrid.at(x,z)){const E=W.edges[e],c=CONFIG.roads[E.cls];if(segDist(x,z,W.nx[E.a],W.nz[E.a],W.nx[E.b],W.nz[E.b])<c.hw+c.walk+m)return true}return false};
  const inB=(x,z,m)=>{for(const b of W.bGrid.at(x,z)){const c=Math.cos(b.rot),s=Math.sin(b.rot),dx=x-b.x,dz=z-b.z;if(Math.abs(dx*c-dz*s)<b.w/2+m&&Math.abs(dx*s+dz*c)<b.d/2+m)return true}return false};
  const prop=(k,x,z,rot,y,s=1)=>P.push({k:PROP[k],x,z,rot,y:y??terrainH(x,z),s});
  // street furniture follows the kerb
  for(const E of W.edges){const c=CONFIG.roads[E.cls],ax=W.nx[E.a],az=W.nz[E.a],ux=(W.nx[E.b]-ax)/E.len,uz=(W.nz[E.b]-az)/E.len;const ya=W.ny[E.a],yb=W.ny[E.b];
    const pt=(s,o)=>({x:ax+ux*s-uz*o,z:az+uz*s+ux*o,y:lerp(ya,yb,s/E.len)+(Math.abs(o)>c.hw?(c.walk?0.15:-0.12):0)});const face=Math.atan2(ux,uz);
    const urban=c.walk>0,D=E.dist>=0?CONFIG.districts[E.dist]:null;
    if(urban||E.cls==='motorway'){const gap=E.cls==='motorway'?44:27;let i=0;for(let s=E.trimA+5;s<E.len-E.trimB-3;s+=gap,i++){const side=E.cls==='main'||E.cls==='motorway'?(i%2?1:-1):1;const o=E.cls==='motorway'?(c.hw+1.1)*side:(c.hw+0.45)*side;const p=pt(s,o);prop('lamp',p.x,p.z,face+(side>0?Math.PI/2:-Math.PI/2)+Math.PI,p.y,E.cls==='street'?0.8:1);
        const h=E.cls==='street'?0.8:1;W.lampPts.push(p.x-(-uz)*side*2.2*h*1,p.y+7.6*h,p.z-ux*side*2.2*h,E.dist)}}
    if(urban&&!E.bridge){
      for(const side of[1,-1])for(let s=E.trimA+7;s<E.len-E.trimB-7;s+=rng.r(6,15)){const p=pt(s,(c.hw+0.55)*side),q=rng.f(),st=D?D.style:'';
        if(q<0.10)prop('bin',p.x,p.z,face,p.y);else if(q<0.17&&c.walk>3)prop('bench',p.x,p.z,face+(side>0?-Math.PI/2:Math.PI/2),p.y);else if(q<0.21)prop('cabinet',p.x,p.z,face+Math.PI/2,p.y);else if(q<0.25)prop('hydrant',p.x,p.z,face,p.y);
        else if(q<0.33&&(st==='office'||st==='brick'))for(let i=0;i<4;i++){const b=pt(s+i*1.5,(c.hw+0.35)*side);prop('bollard',b.x,b.z,0,b.y)}
        else if(q<0.56&&st!=='brick'&&st!=='factory'&&c.walk>2)T.push(p.x,p.y,p.z,rng.r(0.62,0.95),rng.f()<0.7?0:1)}
      if(E.cls==='main'&&E.len>60&&rng.chance(0.45)){const p=pt(E.len*0.5,(c.hw+1.5));prop('busstop',p.x,p.z,face-Math.PI/2,p.y);E.bus=1}
      // parked cars along ordinary streets
      if(E.cls==='street'&&D&&D.style!=='farm'){for(const side of[1,-1])for(let s=E.trimA+8;s<E.len-E.trimB-8;s+=rng.r(6.2,17)){if(rng.chance(0.42)){const p=pt(s,(c.hw-1.02)*side);PC.push({x:p.x,z:p.z,y:p.y,rot:side>0?face+Math.PI:face,m:rng.i(0,11),c:rng.f(),id:PC.length})}}}
    }
    if(!urban&&E.cls==='country'){for(let s=10;s<E.len;s+=42){if(rng.chance(0.75)){const p=pt(s,c.hw+3.2);if(!nearRoad(p.x,p.z,0.6))prop('pole',p.x,p.z,face,terrainH(p.x,p.z))}}}
  }
  // traffic signals at busy junctions
  for(let n=0;n<W.nx.length;n++){const N=W.adj[n];if(W.nsig[n]){for(const e of N){const E=W.edges[e],c=CONFIG.roads[E.cls],o=E.a===n?1:-1,far=E.a===n?E.b:E.a;const ux=(W.nx[far]-W.nx[n])/E.len,uz=(W.nz[far]-W.nz[n])/E.len,t=(E.a===n?E.trimA:E.trimB)+0.6;
      P.push({k:PROP.signal,x:W.nx[n]+ux*t+uz*(c.hw+0.5),z:W.nz[n]+uz*t-ux*(c.hw+0.5),y:W.ny[n]+0.15,rot:Math.atan2(ux,uz),s:1,node:n,edge:e})}}}
  // yards, gardens
  for(const b of W.buildings){const c=Math.cos(b.rot),s=Math.sin(b.rot),L=(u,v)=>[b.x+u*c+v*s,b.z-u*s+v*c];const r=new RNG(b.seed);
    if(b.garden){const f=b.d/2+b.set-0.7;for(let u=-b.w/2-1;u<b.w/2+1;u+=2){if(Math.abs(u-b.doorOff)<1.4)continue;const[x,z]=L(u+1,f);if(!nearRoad(x,z,0.1)&&!inB(x,z,0.3))prop(b.gate?'hedge':r.f()<0.5||b.seed%3?'hedge':'fence',x,z,b.rot,b.y-0.05,b.gate?1.5:0.8)}
      for(let i=0;i<(b.gate?6:2);i++){const[x,z]=L(r.r(-b.w/2-2,b.w/2+2),r.chance(0.4)?b.d/2+r.r(2,Math.max(2.1,b.set-2)):-b.d/2-r.r(3,9));if(!inB(x,z,1.6)&&!nearRoad(x,z,0.8))T.push(x,terrainH(x,z),z,r.r(0.45,0.85),r.i(0,1))}
      if(r.chance(0.55)&&b.set>5){const[x,z]=L(b.w/2-1.4,b.d/2+b.set-3.6);if(!inB(x,z,1))PC.push({x,z,y:b.y-0.02,rot:b.rot,m:r.i(0,11),c:r.f(),id:PC.length})}}
    if(b.yard){for(let i=0;i<7;i++){const[x,z]=L(r.r(-b.w/2,b.w/2),b.d/2+r.r(1.2,Math.max(1.4,b.set-1.2)));if(Math.abs(x-b.dx)+Math.abs(z-b.dz)<5||inB(x,z,0.5)||nearRoad(x,z,0.5))continue;prop(r.pick(b.use==='farm'?['bale','bale','barrel','pallet']:['pallet','barrel','skip','pallet','cone']),x,z,r.r(0,6),terrainH(x,z))}}
    if(b.t==='barn'&&r.chance(0.8)){for(let i=0;i<r.i(1,3);i++){const[x,z]=L(b.w/2+4+i*5.2,-b.d/4);if(!inB(x,z,2.4)&&!nearRoad(x,z,3))prop('silo',x,z,0)}}
    if(b.t==='shed'&&r.chance(0.5)){const[x,z]=L(-b.w/2-3,-b.d/4);if(!inB(x,z,1.6)&&!nearRoad(x,z,2))prop('silo',x,z,0,undefined,0.7)}
  }
  // container stacks in the port
  { const D=CONFIG.districts[7],c=Math.cos(D.ang),s=Math.sin(D.ang);for(let i=-9;i<=9;i++)for(let j=-20;j<=20;j++){const u=i*14.6,v=j*7.2;const x=D.x+u*c+v*s+60,z=D.z-u*s+v*c+60;if(hyp(x-D.x-70,z-D.z-70)>300||coastAt(x,z)<34||nearRoad(x,z,8)||inB(x,z,8)||W.sites.some(q=>q.r&&hyp(q.x-x,q.z-z)<q.r+9)||(j%5===0)||rng.chance(0.22))continue;const n=rng.i(1,4);for(let k=0;k<n;k++)P.push({k:PROP.container,x,z,y:terrainH(x,z)+k*2.6,rot:D.ang,s:1,c:rng.i(0,7)})}}
  // beach
  for(let i=0;i<900;i++){const a=rng.r(92,118)*Math.PI/180,p={x:Math.cos(a),z:Math.sin(a)},r=coastR(a)+rng.r(-140,60),x=p.x*r,z=p.z*r,cd=coastAt(x,z);if(cd>9&&cd<34&&!nearRoad(x,z,2)&&!inB(x,z,2)&&!W.sites.some(q=>q.r&&hyp(q.x-x,q.z-z)<24)&&P.length&&rng.chance(0.3))prop('umbrella',x,z,rng.r(0,6))}
  for(const q of W.sites)if(q.k==='jetty'){for(let i=0;i<5;i++){const v=8+i*8,sd=i%2?1:-1,s=Math.sin(q.rot),c=Math.cos(q.rot);prop('boat',q.x+s*v+c*sd*3.6,q.z+c*v-s*sd*3.6,q.rot,-0.05,rng.r(0.8,1.15))}}
  // woodland, orchards, reeds, rocks
  const nm={};
  for(let i=0;i<330000&&T.length/5<52000;i++){const x=rng.r(-3700,3700),z=rng.r(-3700,3700),cd=coastAt(x,z);if(cd<26)continue;const h=terrainH(x,z);if(h<1.4)continue;
    const d=districtAt(x,z);const f=fbm(x/420+7,z/420,3);let p=smooth(-0.05,0.24,f)*0.95+0.05;
    if(h>330)p*=smooth(470,330,h);else if(h>90)p=Math.max(p,0.5);
    terrainN(x,z,nm);if(nm.y<0.74)continue;
    if(d>=0){const st=CONFIG.districts[d].style;if(hyp(x-CONFIG.districts[d].x,z-CONFIG.districts[d].z)<CONFIG.districts[d].r)p*=st==='villas'||st==='mountain'?0.8:st==='suburb'||st==='campus'?0.2:st==='marsh'?0.22:st==='farm'?0.04:0.05}
    if(hyp(x+2300,z+200)<900)p*=0.12;
    if(!rng.chance(p))continue;if(nearRoad(x,z,2.6)||inB(x,z,3.2)||riverInfo(x,z)<22&&x<-1300)continue;
    if(Math.abs(z-RUNWAY.z)<130&&Math.abs(x-RUNWAY.x)<680)continue;if(W.sites.some(q=>q.r>20&&hyp(q.x-x,q.z-z)<q.r+6))continue;
    if(hyp(x-RESERVOIR.x,z-RESERVOIR.z)<RESERVOIR.r+20)continue;
    const con=h>85||fbm(x/300-9,z/300+4,2)>0.2;T.push(x,h,z,rng.r(0.75,1.3),con?2:(rng.f()<0.62?0:1))}
  for(let i=0;i<9000;i++){const x=rng.r(1000,2150),z=rng.r(-2150,-950),h=terrainH(x,z);if(h>-0.7&&h<0.75&&!nearRoad(x,z,1))prop('reed',x,z,rng.r(0,6),Math.max(h,-0.25),rng.r(0.7,1.3))}
  for(let i=0;i<5000;i++){const x=rng.r(-3700,3700),z=rng.r(-3700,3700),h=terrainH(x,z);if(h<-0.6||h>500)continue;terrainN(x,z,nm);const cd=coastAt(x,z);if((nm.y<0.87||(cd<14&&cd>-6&&Math.abs(Math.atan2(z,x)*57.3-105)>16))&&!nearRoad(x,z,2.5)&&!inB(x,z,2))prop('rock',x,z,rng.r(0,6),h-0.25,rng.r(0.5,2.6))}
  // field hedges in farmland
  W.fields=[];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const x=-2380+i*165+rng.r(-12,12),z=-200+j*150+rng.r(-12,12);if(coastAt(x,z)<150||x>-1830||terrainH(x,z)<2)continue;W.fields.push({x,z,w:rng.r(118,146),d:rng.r(104,132),a:rng.r(-0.1,0.1),crop:rng.i(0,3)})}
  for(const f of W.fields){for(let u=-f.w/2;u<f.w/2;u+=2.05)for(const v of[-f.d/2,f.d/2]){if(rng.chance(0.12))continue;const c=Math.cos(f.a),s=Math.sin(f.a),x=f.x+u*c+v*s,z=f.z-u*s+v*c;if(!nearRoad(x,z,1.4)&&!inB(x,z,2.5)&&terrainH(x,z)>1.5)prop('hedge',x,z,f.a,terrainH(x,z)-0.15,1.15)}
    for(let i=0;i<(f.crop===2?9:0);i++){const x=f.x+rng.r(-f.w/2.4,f.w/2.4),z=f.z+rng.r(-f.d/2.4,f.d/2.4);if(!nearRoad(x,z,3)&&!inB(x,z,3))prop('bale',x,z,rng.r(0,6))}}
  W.trees=new Float32Array(T);W.nTrees=T.length/5;W.props=P;W.parked=PC;
  W.pGrid=new Grid(64);P.forEach((p,i)=>W.pGrid.add(i,p.x,p.z,p.x,p.z));
  W.cGrid=new Grid(64);PC.forEach((p,i)=>W.cGrid.add(i,p.x,p.z,p.x,p.z));
  W.tGrid=new Grid(64);for(let i=0;i<W.nTrees;i++)W.tGrid.add(i,T[i*5],T[i*5+2],T[i*5],T[i*5+2]);
}
// steps so the loading screen can breathe between them
const GEN_STEPS=[
  ['Raising the island',()=>{W.genNotes=[];W.lm={};seedNoise(CONFIG.seed);genTerrain()}],
  ['Laying roads',()=>{buildRoads(new RNG(CONFIG.seed+11))}],
  ['Placing landmarks',()=>{placeSites(new RNG(CONFIG.seed+12))}],
  ['Building fourteen districts',()=>{placeBuildings(new RNG(CONFIG.seed+13))}],
  ['Planting woods and streets',()=>{scatter(new RNG(CONFIG.seed+14));W.ready=true}],
];
// ===== STREAMING =====
// Near chunks (256 m) carry 8 m terrain, real road meshes and detailed buildings.
// Everything further out is one terrain mesh, simple buildings by 1 km region, and tree billboards.
const ST={chunks:new Map(),queue:[],regions:[],far:null,farIdx:null,dirtyFar:true,root:null,props:[],lastProp:[1e9,1e9],lastTree:[1e9,1e9],doorOpen:new Map(),building:null};

// ---- building geometry ----
const DOORS=[];
function wallFrame(b,k){const L=k%2?b.d:b.w,D=(k%2?b.w:b.d)/2;const N=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]][k],T=[[1,0,0],[0,0,-1],[-1,0,0],[0,0,1]][k];return{L,D,N,T,p:(u,y,o=0)=>[T[0]*(u-L/2)+N[0]*(D+o),y,T[2]*(u-L/2)+N[2]*(D+o)]}}
function flatWall(g,b,F,y0,y1,style,wall,tint,floors,seed){const bay=WBAY[style]||3,n=Math.max(1,Math.round(F.L/bay)),h=y1-y0;const nf=style==='none'?1:floors;g.mat(wall,tint,style==='none'?0:(style==='curtain'?5:4),seed,F.L/n*20,h/nf*20,WST[style]);
  if(style==='none')g.quad(F.p(0,y0),F.p(F.L,y0),F.p(F.L,y1),F.p(0,y1));else g.quad(F.p(0,y0),F.p(F.L,y0),F.p(F.L,y1),F.p(0,y1),[0,0,n,0,n,nf,0,nf],F.N)}
const FR='#e8e5dc';
function windowGeo(g,b,F,u0,u1,y0,y1,style,seed,kind=1,rec=0.16,sill=true){ // recessed opening with reveals, sill and glazing
  g.mat(b.wall==='curtain'?'paint':b.wall,b.tint,0,seed);const P=F.p;
  g.quad(P(u0,y0,0),P(u0,y0,-rec),P(u0,y1,-rec),P(u0,y1,0));g.quad(P(u1,y0,-rec),P(u1,y0,0),P(u1,y1,0),P(u1,y1,-rec));g.quad(P(u0,y1,-rec),P(u1,y1,-rec),P(u1,y1,0),P(u0,y1,0));g.quad(P(u0,y0,0),P(u1,y0,0),P(u1,y0,-rec),P(u0,y0,-rec));
  g.mat('plain','#ffffff',kind,seed,(u1-u0)*20,(y1-y0)*20,WST[style]);g.quad(P(u0,y0,-rec),P(u1,y0,-rec),P(u1,y1,-rec),P(u0,y1,-rec),[0,0,1,0,1,1,0,1],F.N);
  if(sill){g.mat('concrete','#d8d4ca',0);const a=u0-0.07,c=u1+0.07,o=0.09;g.quad(P(a,y0-0.09,o),P(c,y0-0.09,o),P(c,y0,o),P(a,y0,o));g.quad(P(a,y0,o),P(c,y0,o),P(c,y0,-rec*0.4),P(a,y0,-rec*0.4));g.quad(P(a,y0-0.09,0),P(c,y0-0.09,0),P(c,y0-0.09,o),P(a,y0-0.09,o))}}
function wallWithHoles(g,b,F,y0,y1,holes,seed){ // holes: [u0,u1,ya,yb] sorted along u
  g.mat(b.wall==='curtain'?'paint':b.wall,b.tint,0,seed);let u=0;const P=F.p,q=(a,c,d,e)=>{if(c-a>0.005&&e-d>0.005)g.quad(P(a,d),P(c,d),P(c,e),P(a,e))};
  for(const h of holes){q(u,h[0],y0,y1);q(h[0],h[1],y0,h[2]);q(h[0],h[1],h[3],y1);u=h[1]}q(u,F.L,y0,y1)}
const isShop=b=>b.shop||['shopflat','market','bank','hotel','ferry','airport'].includes(b.use);
function detailBuilding(g,b){
  g.at(b.x,0,b.z,b.rot);g.dist=b.dist;const r=new RNG(b.seed),y=b.y,style=b.win,seed=b.seed%251;const top=y+b.h,upF=b.fl-1;
  g.mat('concrete','#a8a49b',0);for(let k=0;k<4;k++){const F=wallFrame(b,k);g.quad(F.p(0,b.base,0.03),F.p(F.L,b.base,0.03),F.p(F.L,y+0.18,0.03),F.p(0,y+0.18,0.03));g.quad(F.p(0,y+0.18,0.03),F.p(F.L,y+0.18,0.03),F.p(F.L,y+0.18,0),F.p(0,y+0.18,0))}
  for(let k=0;k<4;k++){const F=wallFrame(b,k),side=k===1||k===3;
    if(k!==0){const st=side&&['shopflat'].includes(b.use)?'none':style;if(b.wall==='curtain')flatWall(g,b,F,y,top,'curtain','plain',b.tint,b.fl,seed);else{flatWall(g,b,F,y,y+b.gf,b.use==='industry'||b.use==='farm'?'none':st,b.wall,b.tint,1,seed+k*7);if(upF>0)flatWall(g,b,F,y+b.gf,top,st,b.wall,b.tint,upF,seed+k*13)}continue}
    // street side
    const P=F.p;groundFloor(g,b,F,r,seed);
    if(b.wall==='curtain'){flatWall(g,b,F,y+b.gf,top,'curtain','plain',b.tint,upF,seed);g.mat('paint','#4c5356',0);for(let f=0;f<=Math.min(upF,14);f++){const q=y+b.gf+f*b.st;g.box(...bx(F,-0.02,F.L+0.02,q-0.09,q+0.09,0,0.09))}const n=Math.max(1,Math.round(F.L/WBAY.curtain/2));for(let i=0;i<=n;i++){const u=F.L*i/n;g.box(...bx(F,u-0.05,u+0.05,y+b.gf,Math.min(top,y+b.gf+14*b.st),0,0.13))}continue}
    if(!upF)continue;
    const nd=Math.min(upF,7),bay=WBAY[style]||3,n=Math.max(1,Math.round(F.L/bay)),bw=F.L/n,R=WRECT[WST[style]];
    for(let f=0;f<nd;f++){const fy=y+b.gf+f*b.st,holes=[];for(let i=0;i<n;i++){const w=bw*R[0],u0=(i+0.5)*bw-w/2;const bal=b.balcony&&(i%2===(b.seed%2));holes.push([u0,u0+w,fy+(bal?0.08:b.st*R[1]),fy+b.st*R[2]])}
      wallWithHoles(g,b,F,fy,fy+b.st,holes,seed);
      holes.forEach((h,i)=>{windowGeo(g,b,F,h[0],h[1],h[2],h[3],style,seed+i*31+f*57,1,b.wall==='render'||b.wall==='timber'?0.12:0.17,!(b.balcony&&i%2===(b.seed%2)));
        if(b.balcony&&i%2===(b.seed%2))balcony(g,F,h[0]-0.55,h[1]+0.55,fy,r,b);
        else if(style==='tall'&&b.wall==='stone'&&f===0){g.mat('stone',b.tint,0);g.box(...bx(F,h[0]-0.16,h[1]+0.16,h[3]+0.02,h[3]+0.2,0,0.16))}
        else if(b.wall==='brick'){g.mat('concrete','#c9c2b2',0);g.box(...bx(F,h[0]-0.08,h[1]+0.08,h[3],h[3]+0.18,0,0.03))}
        if(b.use==='shopflat'&&r.chance(0.10)&&b.win!=='curtain'){g.mat('paint','#dcdcd6',0);g.box(...bx(F,h[0],h[0]+0.78,h[2]-0.72,h[2]-0.15,0.02,0.32));g.mat('plain','#3a3c3e',0);g.box(...bx(F,h[0]+0.08,h[0]+0.5,h[2]-0.66,h[2]-0.21,0.32,0.33))}})}
    if(upF>nd)flatWall(g,b,F,y+b.gf+nd*b.st,top,style,b.wall,b.tint,upF-nd,seed+3);
    if(b.wall==='stone'||b.wall==='brick'&&b.fl>2){g.mat(b.wall==='stone'?'stone':'concrete',b.wall==='stone'?b.tint:'#cbc3b1',0);g.box(...bx(F,0,F.L,y+b.gf-0.14,y+b.gf+0.1,0,0.12));g.box(...bx(F,-0.05,F.L+0.05,top-0.28,top+0.02,0,0.24))}
    // downpipe
    if(b.wall!=='curtain'){g.mat('paint',b.seed%2?'#2c2f31':'#dcd9cf',0);const u=b.seed%2?0.22:F.L-0.22;g.tube(P(u,y+0.2,0.09),P(u,top-0.1,0.09),0.045,6)}
    if(b.t==='mixed'&&b.seed%4===0&&upF>1)fireEscape(g,b,wallFrame(b,2),y+b.gf,upF);
  }
  roofOf(g,b,r,true);
}
const bx=(F,u0,u1,y0,y1,o0,o1)=>{const a=F.p(u0,y0,o0),b=F.p(u1,y1,o1);return[Math.min(a[0],b[0]),y0,Math.min(a[2],b[2]),Math.max(a[0],b[0]),y1,Math.max(a[2],b[2])]};
function balcony(g,F,u0,u1,y,r,b){g.mat('concrete','#cfcac0',0);g.box(...bx(F,u0,u1,y-0.14,y+0.04,0,1.25));const m=b.seed%3;g.mat('paint',m===0?'#30363a':'#dfe0dc',0);const P=F.p;const rail=(a,c)=>{g.beam(a,c,0.05,0.05)};rail(P(u0,y+1.05,1.22),P(u1,y+1.05,1.22));rail(P(u0,y+1.05,0),P(u0,y+1.05,1.22));rail(P(u1,y+1.05,0),P(u1,y+1.05,1.22));
  if(m===1){g.mat('plain','#7f9aa0',0);g.quad(P(u0,y+0.1,1.21),P(u1,y+0.1,1.21),P(u1,y+1,1.21),P(u0,y+1,1.21));g.quad(P(u1,y+0.1,1.19),P(u0,y+0.1,1.19),P(u0,y+1,1.19),P(u1,y+1,1.19))}
  else{const n=Math.floor((u1-u0)/0.22);for(let i=0;i<=n;i++){const u=lerp(u0,u1,i/n);g.quad(P(u-0.012,y,1.22),P(u+0.012,y,1.22),P(u+0.012,y+1.04,1.22),P(u-0.012,y+1.04,1.22));if(i%2)g.quad(P(u+0.012,y,1.2),P(u-0.012,y,1.2),P(u-0.012,y+1.04,1.2),P(u+0.012,y+1.04,1.2))}}
  if(r.chance(0.35)){g.mat('leaves','#7fa05a',0);g.box(...bx(F,u0+0.15,u0+0.7,y+0.05,y+0.62,0.75,1.12))}}
function fireEscape(g,b,F,y0,fl){g.mat('paint','#33302c',0);const u0=F.L*0.3,u1=u0+3.2,P=F.p;for(let f=0;f<fl;f++){const y=y0+f*b.st;g.box(...bx(F,u0,u1,y-0.05,y,0,1.1));g.beam(P(u0,y+1,1.08),P(u1,y+1,1.08),0.04);g.beam(P(u0,y,1.08),P(u0,y+1,1.08),0.04);g.beam(P(u1,y,1.08),P(u1,y+1,1.08),0.04);if(f<fl-1)g.beam(P(f%2?u1-0.4:u0+0.4,y,0.6),P(f%2?u0+0.6:u1-0.6,y+b.st,0.6),0.6,0.05)}}
function doorAt(b,F,u,y,w,h,rec,style){const p=F.p(u-w/2,y,-rec);const c=Math.cos(b.rot),s=Math.sin(b.rot);b.door={x:b.x+p[0]*c+p[2]*s,y,z:b.z-p[0]*s+p[2]*c,rot:b.rot,w,h,style}}
function groundFloor(g,b,F,r,seed){const y=b.y,gf=b.gf,P=F.p,L=F.L,du=L/2+b.doorOff;const use=b.use;
  if(use==='industry'||use==='farm'||use==='fire'){ // big doors
    const n=use==='fire'?3:b.t==='barn'?1:Math.max(1,Math.floor(L/11)),bw=L/n;const holes=[],hh=Math.min(gf-0.7,use==='fire'?4:4.4);for(let i=0;i<n;i++){const w=Math.min(4.2,bw*0.62),c=(i+0.5)*bw+(i===0&&n===1&&L>9?-1:0);holes.push([c-w/2,c+w/2,y,y+hh])}
    const pd=Math.min(L-0.8,holes[n-1][1]+1.2);holes.push([pd-0.5,pd+0.5,y,y+2.15]);b.doorOff2=pd;
    wallWithHoles(g,b,F,y,y+gf,holes,seed);holes.forEach((h,i)=>{g.mat('concrete','#8c8982',0);g.quad(P(h[0],h[2],0),P(h[0],h[2],-0.25),P(h[0],h[3],-0.25),P(h[0],h[3],0));g.quad(P(h[1],h[2],-0.25),P(h[1],h[2],0),P(h[1],h[3],0),P(h[1],h[3],-0.25));g.quad(P(h[0],h[3],-0.25),P(h[1],h[3],-0.25),P(h[1],h[3],0),P(h[0],h[3],0));
      if(i<n){g.mat(b.t==='barn'?'timber':'metal',use==='fire'?'#8c2620':b.t==='barn'?'#6a4a35':['#5f6f78','#7b7568','#486a62'][b.seed%3],0);g.quad(P(h[0],h[2],-0.24),P(h[1],h[2],-0.24),P(h[1],h[3],-0.24),P(h[0],h[3],-0.24),[h[2],h[0],h[2],h[1],h[3],h[1],h[3],h[0]])}else doorAt(b,F,(h[0]+h[1])/2,y,1,2.15,0.12,1)});
    b.dx=b.x+(pd-L/2)*Math.cos(b.rot)+(b.d/2)*Math.sin(b.rot);b.dz=b.z-(pd-L/2)*Math.sin(b.rot)+(b.d/2)*Math.cos(b.rot);
    if(b.t==='shed'||b.t==='unit')sign(g,F,['factory','plant','port'][b.seed%3],L*0.5,y+Math.min(gf-1.3,6),Math.min(7,L*0.4));if(use==='fire')sign(g,F,'fire',L/2,y+gf-0.85,4.4);return}
  if(isShop(b)||use==='office'||use==='police'||use==='hospital'||use==='council'||use==='school'||use==='power'){
    const shop=use==='shopflat'||use==='market'||b.shop,big=!shop;const dw=big?1.9:1.15,dh=big?2.5:2.2;const sh=shop?y+0.45:y+0.5,hd=y+gf-(shop?1.05:0.9);const holes=[];const m=0.45,mw=big?2.2:2.6;
    const fill=(a,c)=>{const n=Math.max(0,Math.round((c-a)/mw));if(!n)return;const q=(c-a)/n;for(let i=0;i<n;i++)holes.push([a+i*q+(big?0.28:0.05),a+(i+1)*q-(big?0.28:0.05),sh,hd])};
    if(use==='school'||use==='council'||use==='police'&&b.k!=='hq'||use==='power'){fill(m,du-dw/2-0.4)}else fill(m,du-dw/2-0.25);const di=holes.length;holes.push([du-dw/2,du+dw/2,y,y+dh]);fill(du+dw/2+0.25,L-m);
    wallWithHoles(g,shop?{...b,wall:'paint',tint:['#2d3d38','#6b2f2a','#2a3646','#dcd4c2','#3c3a36','#5b6a55'][b.seed%6]}:b,F,y,y+gf,holes,seed);
    const pb=shop?{...b,wall:'paint',tint:'#3b3a37'}:b;
    holes.forEach((h,i)=>{if(i===di){const rc=big?0.35:0.75;g.mat(big?b.wall==='curtain'?'paint':b.wall:'paint',big?b.tint:'#4a4640',0);g.quad(P(h[0],h[2],0),P(h[0],h[2],-rc),P(h[0],h[3],-rc),P(h[0],h[3],0));g.quad(P(h[1],h[2],-rc),P(h[1],h[2],0),P(h[1],h[3],0),P(h[1],h[3],-rc));g.quad(P(h[0],h[3],-rc),P(h[1],h[3],-rc),P(h[1],h[3],0),P(h[0],h[3],0));g.mat('paving','#cfcac0',0);g.quad(P(h[0],y+0.02,0),P(h[1],y+0.02,0),P(h[1],y+0.02,-rc),P(h[0],y+0.02,-rc));doorAt(b,F,(h[0]+h[1])/2,y,h[1]-h[0],dh,rc-0.02,big?2:3)}
      else windowGeo(g,pb,F,h[0],h[1],h[2],h[3],big?(b.wall==='curtain'?'curtain':'wide'):'none',seed+i*17,shop?2:1,shop?0.10:0.2,big)});
    if(shop){const k='shop'+(b.sign??b.seed%SHOPN.length);g.mat('paint','#2f2e2b',0);g.box(...bx(F,0.12,L-0.12,y+gf-1.0,y+gf-0.2,0,0.13));sign(g,F,b.use==='market'?'market':k,L/2,y+gf-0.6,Math.min(L*0.82,5.0),0.145);
      if(b.seed%3===0){const c=hexRgb(['#7a2f2a','#2f5147','#2c4260','#a78a4c'][b.seed%4]);g.mat('fabric',c,0);const a=0.35,e=L-0.35,yt=y+gf-1.02,yb=yt-0.62;g.quad(P(a,yb,1.35),P(e,yb,1.35),P(e,yt,0.1),P(a,yt,0.1));g.quad(P(e,yb-0.01,1.35),P(a,yb-0.01,1.35),P(a,yt-0.01,0.1),P(e,yt-0.01,0.1));g.quad(P(a,yb-0.22,1.35),P(e,yb-0.22,1.35),P(e,yb,1.35),P(a,yb,1.35));g.quad(P(e,yb-0.22,1.34),P(a,yb-0.22,1.34),P(a,yb,1.34),P(e,yb,1.34))}
      else{g.mat('plain','#ffdba6',3,0,0,22);for(let i=0;i<3;i++){const u=L*(0.25+0.25*i);g.box(...bx(F,u-0.09,u+0.09,y+gf-0.15,y+gf-0.08,0.2,0.42))}}}
    else{const sk={police:b.k==='hq'?'hq':'st1',hospital:b.k==='hospital'?'hospital':'clinic',bank:'bank',school:'school',council:b.k==='courthouse'?'courthouse':'council',hotel:b.t==='motel'?'motel':'hotel'+(1+b.seed%3),airport:'terminal',ferry:'ferry',power:'power'}[use]||(b.k==='meridian'?'meridian':null);
      g.mat('concrete','#c9c5bb',0);const cw=Math.min(L*0.5,5.4);if(use!=='school'){g.box(...bx(F,du-cw/2,du+cw/2,y+dh+0.22,y+dh+0.42,0,1.7));g.mat('plain','#fff0d4',3,0,1,14);g.box(...bx(F,du-cw/3,du+cw/3,y+dh+0.19,y+dh+0.22,0.5,1.1));g.mat('paint','#777c7f',0);for(const s of[-1,1])g.tube(P(du+s*(cw/2-0.2),y,1.5),P(du+s*(cw/2-0.2),y+dh+0.22,1.5),0.06,8)}
      if(sk)sign(g,F,sk,L/2,y+gf+0.28-(b.fl===1?1.3:0),Math.min(L*0.7,SIGNS[sk]&&SIGNS[sk][2]-SIGNS[sk][0]>0.3?11:5.5),0.16);
      if(use==='police'){g.mat('plain','#4f86e8',3,0,1,16);for(const s of[-1,1])g.box(...bx(F,du+s*(cw/2+0.5)-0.16,du+s*(cw/2+0.5)+0.16,y+2.2,y+2.65,0.02,0.34))}
      if(use==='council'||use==='bank'){g.mat('stone',b.tint,0);for(let i=0;i<4;i++){const u=du+(i-1.5)*2.2;const p=P(u,0,1.5);g.lathe(p[0],p[2],[[0.42,y],[0.42,y+0.25],[0.31,y+0.4],[0.27,y+gf-0.75],[0.42,y+gf-0.5],[0.42,y+gf-0.36]],14)}g.box(...bx(F,du-4.1,du+4.1,y+gf-0.36,y+gf+0.1,0,2))}}
    return}
  // homes
  const dw=0.95,dh=2.1,n=Math.max(1,Math.round(L/WBAY.house)),R=WRECT[4],holes=[],bw=L/n;const di=Math.floor(n/2);const off=(di+0.5)*bw;b.doorOff=off-L/2;b.dx=b.x+b.doorOff*Math.cos(b.rot)+(b.d/2)*Math.sin(b.rot);b.dz=b.z-b.doorOff*Math.sin(b.rot)+(b.d/2)*Math.cos(b.rot);
  for(let i=0;i<n;i++){const c=(i+0.5)*bw;if(i===di)holes.push([c-dw/2,c+dw/2,y+0.16,y+0.16+dh]);else{const w=Math.min(1.9,bw*0.6);holes.push([c-w/2,c+w/2,y+gf*0.30,y+gf*0.80])}}
  wallWithHoles(g,b,F,y,y+gf,holes,seed);holes.forEach((h,i)=>{if(i===di){const rc=0.14;g.mat('paint',FR,0);g.quad(P(h[0],h[2],0),P(h[0],h[2],-rc),P(h[0],h[3],-rc),P(h[0],h[3],0));g.quad(P(h[1],h[2],-rc),P(h[1],h[2],0),P(h[1],h[3],0),P(h[1],h[3],-rc));g.quad(P(h[0],h[3],-rc),P(h[1],h[3],-rc),P(h[1],h[3],0),P(h[0],h[3],0));doorAt(b,F,(h[0]+h[1])/2,y+0.16,dw,dh,rc-0.01,0);
      g.mat('concrete','#b9b4a8',0);g.box(...bx(F,h[0]-0.35,h[1]+0.35,y-0.4,y+0.16,0,0.95));if(b.t!=='cottage'){g.mat('timber','#e3dfd4',0);g.box(...bx(F,h[0]-0.4,h[1]+0.4,h[3]+0.18,h[3]+0.27,0,0.95));for(const s of[h[0]-0.32,h[1]+0.32])g.beam(P(s,y+0.16,0.85),P(s,h[3]+0.18,0.85),0.09)}
      g.mat('plain','#ffd9a0',3,0,0,16);g.box(...bx(F,h[1]+0.16,h[1]+0.28,y+1.85,y+2.07,0.02,0.15))}else windowGeo(g,b,F,h[0],h[1],h[2],h[3],'house',seed+i*31,1,0.13)});
  if(b.garden){g.mat('paving','#c9c1b1',0);const u=off;g.quad(P(u-0.6,y+0.02,0.9),P(u-0.6,y+0.02,b.set),P(u+0.6,y+0.02,b.set),P(u+0.6,y+0.02,0.9),null,[0,1,0])}
}
function sign(g,F,k,u,yc,w,o=0.16){const s=SIGNS[k];if(!s)return;const h=w*(s[3]-s[1])/(s[2]-s[0]);g.mat('plain','#ffffff',6,0,10);const P=F.p;g.quad(P(u-w/2,yc-h/2,o),P(u+w/2,yc-h/2,o),P(u+w/2,yc+h/2,o),P(u-w/2,yc+h/2,o),[s[0],s[1],s[2],s[1],s[2],s[3],s[0],s[3]],F.N);g.mat('paint','#2a2a2a',0);g.box(...bx(F,u-w/2,u+w/2,yc-h/2,yc+h/2,0,o-0.012))}
function roofOf(g,b,r,detail){const t=b.y+b.h,w=b.w/2,d=b.d/2,k=b.roof;
  if(k==='flat'){const pw=0.28,ph=b.wall==='curtain'?1.2:0.8;g.mat('roofflat',['#9a9790','#8c8a86','#a7a39a'][b.seed%3],0);g.quad([-w,t,d],[w,t,d],[w,t,-d],[-w,t,-d]);
    const wl=b.wall==='curtain'?'paint':b.wall,tc=b.wall==='curtain'?'#59636a':b.tint;g.mat(wl,tc,0);
    g.quad([-w,t,d],[w,t,d],[w,t+ph,d],[-w,t+ph,d]);g.quad([w,t,-d],[-w,t,-d],[-w,t+ph,-d],[w,t+ph,-d]);g.quad([w,t,d],[w,t,-d],[w,t+ph,-d],[w,t+ph,d]);g.quad([-w,t,-d],[-w,t,d],[-w,t+ph,d],[-w,t+ph,-d]);
    if(detail){const a=w-pw,c=d-pw;g.quad([a,t,c],[-a,t,c],[-a,t+ph,c],[a,t+ph,c]);g.quad([-a,t,-c],[a,t,-c],[a,t+ph,-c],[-a,t+ph,-c]);g.quad([a,t,-c],[a,t,c],[a,t+ph,c],[a,t+ph,-c]);g.quad([-a,t,c],[-a,t,-c],[-a,t+ph,-c],[-a,t+ph,c]);g.mat('concrete','#c4c0b6',0);g.quad([-w-0.05,t+ph,d+0.05],[w+0.05,t+ph,d+0.05],[a,t+ph,c],[-a,t+ph,c]);g.quad([w+0.05,t+ph,-d-0.05],[-w-0.05,t+ph,-d-0.05],[-a,t+ph,-c],[a,t+ph,-c]);g.quad([w+0.05,t+ph,d+0.05],[w+0.05,t+ph,-d-0.05],[a,t+ph,-c],[a,t+ph,c]);g.quad([-w-0.05,t+ph,-d-0.05],[-w-0.05,t+ph,d+0.05],[-a,t+ph,c],[-a,t+ph,-c]);
      // plant and clutter
      const hx=r.r(-w*0.4,w*0.4),hz=r.r(-d*0.4,d*0.1);g.mat(b.wall==='curtain'?'metal':b.wall,b.wall==='curtain'?'#8b9498':b.tint,0);g.box(hx-1.6,t,hz-1.4,hx+1.6,t+2.5,hz+1.4,'d');g.mat('paint','#5a6468',0);g.quad([hx-0.45,t,hz+1.42],[hx+0.45,t,hz+1.42],[hx+0.45,t+2,hz+1.42],[hx-0.45,t+2,hz+1.42]);
      const m=clamp(Math.floor(b.w*b.d/90),1,7);for(let i=0;i<m;i++){const x=r.r(-w+1.5,w-1.5),z=r.r(-d+1.4,d-1.4);if(Math.abs(x-hx)<2.6&&Math.abs(z-hz)<2.4)continue;if(r.chance(0.65)){g.mat('paint','#b9bcb8',0);const a=r.r(0.5,1.1),h=r.r(0.7,1.3);g.box(x-a,t+0.12,z-0.5,x+a,t+h,z+0.5,'d');g.mat('plain','#2d3032',0);g.lathe(x,z,[[0.36,t+h],[0.36,t+h+0.05]],10)}else{g.mat('metal','#a9adab',0);g.lathe(x,z,[[0.16,t],[0.16,t+0.9],[0.28,t+0.95],[0.05,t+1.15]],8)}}
      if(b.t==='mixed'&&b.seed%3===0){g.mat('timber','#7a6650',0);const x=-w*0.55,z=-d*0.4;g.lathe(x,z,[[1.1,t+1.6],[1.1,t+3.7],[0,t+4.5]],14);g.mat('paint','#3a3834',0);for(const [i,j] of[[-1,-1],[1,-1],[1,1],[-1,1]])g.beam([x+i*0.8,t,z+j*0.8],[x+i*0.8,t+1.7,z+j*0.8],0.1)}
      if(b.fl>12){g.mat('paint','#c8c8c4',0);g.tube([hx,t+2.5,hz],[hx,t+9.5,hz],0.09,6,0.03);g.mat('plain','#ff3322',3,0,1,30);g.box(hx-0.12,t+9.4,hz-0.12,hx+0.12,t+9.65,hz+0.12)}}
    if(b.k==='meridian'){g.mat('curtain'===b.wall?'paint':'paint','#6d7a80',0);g.box(-w*0.62,t,-d*0.62,w*0.62,t+7,d*0.62,'d');g.tube([0,t+7,0],[0,t+30,0],0.5,8,0.08);g.mat('plain','#ff3322',3,0,1,40);g.box(-0.3,t+29.6,-0.3,0.3,t+30.2,0.3)}
    if(b.k==='hospital'){g.mat('concrete','#b9b6ad',0);g.lathe(0,0,[[9.5,t+0.02],[9.5,t+1.3]],24);g.mat('paint','#e9e6d8',0);g.box(-3,t+1.31,-0.5,3,t+1.33,0.5);g.box(-3,t+1.31,-3.6,-2.1,t+1.33,3.6);g.box(2.1,t+1.31,-3.6,3,t+1.33,3.6)}
    if(b.k==='power'){g.mat('brick','#96604c',0);for(const x of[-18,0,18])g.lathe(x,-d-7,[[3.2,b.base],[2.7,b.y+30],[2.2,b.y+62],[2.4,b.y+63]],20);g.mat('plain','#ff3322',3,0,1,40);for(const x of[-18,0,18])g.box(x-0.3,b.y+63,-d-7.3,x+0.3,b.y+63.6,-d-6.7)}
    return}
  const tile=b.wall==='metal'?'metal':b.wall==='timber'&&b.t==='barn'?'metal':'rooftile',tc=b.wall==='metal'?'#8d989c':b.t==='barn'?'#6f6a63':['#8a4b38','#7d4534','#5b5a5c','#6b4a3c','#4e5358'][b.seed%5];const ov=0.38;
  if(k==='saw'){const n=Math.max(2,Math.round(b.w/9)),s=b.w/n,h=2.6;for(let i=0;i<n;i++){const x0=-w+i*s,x1=x0+s;g.mat('metal',tc,0);g.quad([x0,t+0.1,d],[x1,t+h,d],[x1,t+h,-d],[x0,t+0.1,-d]);g.mat('plain','#ffffff',4,b.seed,60,h*20,6);g.quad([x1,t,d],[x1,t,-d],[x1,t+h,-d],[x1,t+h,d],[0,0,Math.round(b.d/3),0,Math.round(b.d/3),1,0,1]);g.mat(b.wall,b.tint,0);g.tri3([x0,t,d],[x1,t,d],[x1,t+h,d]);g.tri3([x1,t,-d],[x0,t,-d],[x1,t+h,-d])}return}
  if(k==='hip'){const h=Math.min(w,d)*0.62,rl=Math.max(0,w-d),rd=Math.max(0,d-w),W=w+ov,D=d+ov,e=t-0.12;g.mat(tile,tc,0);const R1=[rl,t+h,-rd],R2=[-rl,t+h,-rd],R3=[-rl,t+h,rd],R4=[rl,t+h,rd];g.quad([-W,e,D],[W,e,D],R4,R3);g.quad([W,e,-D],[-W,e,-D],R2,R1);g.quad([W,e,D],[W,e,-D],R1,R4);g.quad([-W,e,-D],[-W,e,D],R3,R2);g.mat('paint','#dcd8cc',0);g.quad([-W,e-0.01,-D],[W,e-0.01,-D],[W,e-0.01,D],[-W,e-0.01,D]);if(detail)gutter(g,W,D,e);if(detail)chimney(g,b,w*0.4,0,t+h*0.55,r);return}
  // gable, ridge along the longer side unless it is a terrace
  const along=(b.t==='barn'||b.t==='unit'||b.t==='shed')?b.w<b.d:false;const span=along?w:d,len=along?d:w,h=span*(b.wall==='metal'?0.34:b.t==='chalet'?0.85:0.72);const party=b.t==='terrace'||b.t==='guest';const ol=party?0.02:ov;
  const V=(u,y,v)=>along?[v,y,-u]:[u,y,v];const sl=h/span;const e=t-sl*ov;g.mat(tile,tc,0);g.quad(V(-len-ol,e,span+ov),V(len+ol,e,span+ov),V(len+ol,t+h,0),V(-len-ol,t+h,0));g.quad(V(len+ol,e,-span-ov),V(-len-ol,e,-span-ov),V(-len-ol,t+h,0),V(len+ol,t+h,0));
  if(detail){g.mat('paint','#d9d5c9',0);g.quad(V(len+ol,e-0.03,span+ov),V(-len-ol,e-0.03,span+ov),V(-len-ol,t+h-0.05,0),V(len+ol,t+h-0.05,0));g.quad(V(-len-ol,e-0.03,-span-ov),V(len+ol,e-0.03,-span-ov),V(len+ol,t+h-0.05,0),V(-len-ol,t+h-0.05,0));
    if(!party)for(const s of[-1,1])for(const q of[-1,1])g.beam(V(s*(len+ol),e-0.05,q*(span+ov)),V(s*(len+ol),t+h-0.04,0),0.05,0.2);g.mat(tile==='metal'?'metal':'rooftile',tc,0);g.beam(V(-len-ol,t+h+0.02,0),V(len+ol,t+h+0.02,0),0.24,0.14);g.mat('paint','#2f3133',0);for(const q of[-1,1])g.beam(V(-len-ol,e+0.02,q*(span+ov+0.05)),V(len+ol,e+0.02,q*(span+ov+0.05)),0.11,0.11)}
  g.mat(b.wall,b.tint,0);g.tri3(V(len,t,span),V(len,t,-span),V(len,t+h,0));g.tri3(V(-len,t,-span),V(-len,t,span),V(-len,t+h,0));
  if(detail&&['house','terrace','cottage','guest','farmhouse','chalet','villa'].includes(b.t))chimney(g,b,len*(b.seed%2?0.72:-0.72),0,t+h,r);
  if(detail&&b.t==='terrace'&&b.seed%2){g.mat('render','#ddd8cb',0);const x=0,z=span*0.55,y0=t+h*0.35;g.box(x-0.8,y0-0.8,z-1.4,x+0.8,y0+0.95,z+0.35,'d');g.mat('plain','#fff',1,b.seed,28,22,4);g.quad([x-0.62,y0-0.1,z+0.36],[x+0.62,y0-0.1,z+0.36],[x+0.62,y0+0.8,z+0.36],[x-0.62,y0+0.8,z+0.36],[0,0,1,0,1,1,0,1]);g.mat('rooftile',tc,0);g.box(x-0.95,y0+0.95,z-1.5,x+0.95,y0+1.05,z+0.5)}
}
function gutter(g,W,D,e){g.mat('paint','#2f3133',0);g.beam([-W,e+0.03,D+0.05],[W,e+0.03,D+0.05],0.1);g.beam([-W,e+0.03,-D-0.05],[W,e+0.03,-D-0.05],0.1);g.beam([W+0.05,e+0.03,-D],[W+0.05,e+0.03,D],0.1);g.beam([-W-0.05,e+0.03,-D],[-W-0.05,e+0.03,D],0.1)}
function chimney(g,b,x,z,y,r){g.mat('brick','#9d5b46',0);g.box(x-0.45,y-1.4,z-0.32,x+0.45,y+1.05,z+0.32,'d');g.mat('concrete','#b8b2a4',0);g.box(x-0.52,y+1.05,z-0.39,x+0.52,y+1.17,z+0.39);g.mat('rooftile','#b0603f',0);for(const s of[-0.2,0.2])g.lathe(x+s,z,[[0.13,y+1.17],[0.11,y+1.55]],8)}
function simpleBuilding(g,b){g.at(b.x,0,b.z,b.rot);g.dist=b.dist;const y=b.y,top=y+b.h,seed=b.seed%251;for(let k=0;k<4;k++){const F=wallFrame(b,k),side=(k===1||k===3)&&b.use==='shopflat';const st=b.use==='industry'||b.use==='farm'?(b.t==='shed'?'strip':'none'):side?'none':b.win;if(b.wall==='curtain')flatWall(g,b,F,b.base,top,'curtain','plain',b.tint,b.fl,seed);else flatWall(g,b,F,k===0?b.base:b.base,top,st,b.wall,b.tint,b.fl,seed+k*13)}
  if(isShop(b)){const F=wallFrame(b,0);g.mat('plain','#ffffff',2,seed,Math.min(250,F.L*20/3),(b.gf-1.4)*20,0);const n=3;for(let i=0;i<n;i++)g.quad(F.p(0.4+i*(F.L-0.8)/n,y+0.4,0.06),F.p(0.4+(i+1)*(F.L-0.8)/n-0.15,y+0.4,0.06),F.p(0.4+(i+1)*(F.L-0.8)/n-0.15,y+b.gf-1,0.06),F.p(0.4+i*(F.L-0.8)/n,y+b.gf-1,0.06),[0,0,1,0,1,1,0,1],F.N)}
  roofOf(g,b,new RNG(b.seed),false)}

// ---- free-standing sites ----
function siteGeo(g,s,detail){g.dist=s.k==='pier'?8:s.k==='crane'?7:s.k==='stadium'?0:15;const gy=terrainH(s.x,s.z);g.at(s.x,0,s.z,s.rot||0);
  if(s.k==='pier'){const L=s.len,w=s.w/2,y=3.6;g.mat('planks','#b7a58c',0);g.box(-w,y-0.25,-12,w,y,L);g.mat('timber','#6d5a47',0);for(let z=0;z<L;z+=9)for(const x of[-w+0.5,0,w-0.5])g.tube([x,-12,z],[x,y-0.2,z],0.26,7);g.mat('paint','#e7e4da',0);for(const q of[-w,w]){g.beam([q,y+1.05,-12],[q,y+1.05,L],0.08,0.08);g.beam([q,y+0.55,-12],[q,y+0.55,L],0.05,0.05);if(detail)for(let z=-12;z<=L;z+=2.4)g.beam([q,y,z],[q,y+1.05,z],0.07)}
    g.mat('timber','#e6e0d0',0);g.box(-5.4,y,L-34,5.4,y+4.6,L-12,'d');g.mat('plain','#fff',4,33,62,92,2);g.quad([-5.45,y,L-34],[-5.45,y,L-12],[-5.45,y+4.6,L-12],[-5.45,y+4.6,L-34],[0,0,7,0,7,1,0,1]);g.quad([5.45,y,L-12],[5.45,y,L-34],[5.45,y+4.6,L-34],[5.45,y+4.6,L-12],[0,0,7,0,7,1,0,1]);g.mat('rooftile','#3f6b68',0);g.quad([-6,y+4.5,L-11.4],[6,y+4.5,L-11.4],[0,y+8,L-14],[0,y+8,L-14]);g.quad([6,y+4.5,L-11.4],[6,y+4.5,L-34.6],[0,y+8,L-32],[0,y+8,L-14]);g.quad([-6,y+4.5,L-34.6],[-6,y+4.5,L-11.4],[0,y+8,L-14],[0,y+8,L-32]);g.quad([6,y+4.5,L-34.6],[-6,y+4.5,L-34.6],[0,y+8,L-32],[0,y+8,L-32]);
    g.mat('plain','#ffd9a0',3,0,0,26);for(let z=4;z<L;z+=14)for(const q of[-w+0.2,w-0.2])g.box(q-0.13,y+3.2,z-0.13,q+0.13,y+3.5,z+0.13);g.mat('paint','#3b4447',0);for(let z=4;z<L;z+=14)for(const q of[-w+0.2,w-0.2])g.tube([q,y,z],[q,y+3.2,z],0.05,6)}
  else if(s.k==='lighthouse'){g.mat('stone','#c9c3b4',0);g.lathe(0,0,[[6,gy-2],[6,gy+1.2]],20);g.mat('render','#f0ede4',0);g.lathe(0,0,[[3.4,gy+1.2],[2.9,gy+8]],20,false);g.mat('render','#a8322a',0);g.lathe(0,0,[[2.9,gy+8],[2.6,gy+14]],20,false);g.mat('render','#f0ede4',0);g.lathe(0,0,[[2.6,gy+14],[2.2,gy+21]],20);g.mat('paint','#2f3437',0);g.lathe(0,0,[[3,gy+21],[3,gy+21.3]],20);for(let i=0;i<14;i++){const a=i/14*TAU;g.tube([Math.cos(a)*2.9,gy+21.3,Math.sin(a)*2.9],[Math.cos(a)*2.9,gy+22.3,Math.sin(a)*2.9],0.03,4)}g.mat('plain','#fff4d0',3,0,0,60);g.lathe(0,0,[[1.1,gy+21.6],[1.1,gy+23.4]],12);g.mat('paint','#7e2620',0);g.lathe(0,0,[[1.9,gy+23.8],[1.5,gy+24.7],[0,gy+25.8]],16)}
  else if(s.k==='dam'){const y=RESERVOIR.y+3,L=s.len/2;g.mat('concrete','#bdb9ae',0);for(let i=0;i<10;i++){const a=(i/10-0.5)*2,b=((i+1)/10-0.5)*2,f=t=>-14*(1-t*t);const x0=a*L,x1=b*L,z0=-f(a)*1,z1=-f(b)*1;g.quad([x0,y-62,z0+22],[x1,y-62,z1+22],[x1,y,z1+3],[x0,y,z0+3]);g.quad([x1,y-30,z1-3],[x0,y-30,z0-3],[x0,y,z0-3],[x1,y,z1-3]);g.quad([x0,y,z0+3],[x1,y,z1+3],[x1,y,z1-3],[x0,y,z0-3]);g.quad([x0,y,z0+3.1],[x1,y,z1+3.1],[x1,y+1.1,z1+3.1],[x0,y+1.1,z0+3.1]);g.quad([x1,y,z1-3.1],[x0,y,z0-3.1],[x0,y+1.1,z0-3.1],[x1,y+1.1,z1-3.1])}}
  else if(s.k==='stadium'){const y=gy;g.mat('grass','#a8c98a',0);g.box(-52,y-1,-34,52,y+0.12,34);g.mat('paint','#f2f2ee',0);const Q=(a,b,c,d)=>g.box(a,y+0.12,b,c,y+0.135,d,'d');Q(-50,-32,50,-31.85);Q(-50,31.85,50,32);Q(-50,-32,-49.85,32);Q(49.85,-32,50,32);Q(-0.08,-32,0.08,32);
    for(const sd of[-1,1])for(let k=0;k<9;k++){const h=0.45*(k+1),o=38+k*0.95;g.mat('concrete','#a9a69d',0);g.box(-54,y,sd>0?o:-o-0.95,54,y+h+0.4,sd>0?o+0.95:-o);g.mat('paint',k%3===0?'#c8b24a':'#2f5f49',0);if(detail)for(let x=-53;x<53;x+=0.62)g.box(x,y+h+0.4,(sd>0?o+0.45:-o-0.8),x+0.46,y+h+0.75,(sd>0?o+0.8:-o-0.45),'d')}
    for(const sd of[-1,1]){g.mat('metal','#8f9a9d',0);g.box(-55,y+11,sd>0?37:-49,55,y+11.35,sd>0?49:-37);g.mat('paint','#5c6568',0);for(let x=-54;x<=54;x+=13.5)g.beam([x,y,sd*48.3],[x,y+11,sd*48.3],0.4)}
    for(const x of[-60,60])for(const z of[-46,46]){g.mat('paint','#a9adab',0);g.tube([x,y-1,z],[x,y+26,z],0.4,8,0.25);g.mat('plain','#fff6e4',3,0,0,60);g.box(x-1.8,y+25,z-0.3,x+1.8,y+28,z+0.3)}}
  else if(s.k==='crane'){const c=['#b8452f','#2f5f86','#c79a3a','#b8452f'][s.n.slice(-1)-1]||'#b8452f',y=3.4;g.mat('paint',c,0);for(const x of[-8,8])for(const z of[-9,9])g.beam([x,y,z],[x,y+34,z*0.9],1.1);for(const x of[-8,8]){g.beam([x,y+12,-9],[x,y+12,9],0.9);g.beam([x,y+12,-9],[x,y+33,8],0.5);g.beam([x,y+34,-24],[x,y+34,46],1.0,1.5)}for(const z of[-24,-9,9,24,46])g.beam([-8,y+34,z],[8,y+34,z],0.8);for(const x of[-8,8]){g.beam([x,y+34,-4],[x*0.4,y+50,-2],0.8);g.beam([x*0.4,y+50,-2],[x,y+35,42],0.3);g.beam([x*0.4,y+50,-2],[x,y+35,-23],0.3)}g.mat('metal','#d5d3ca',0);g.box(-3,y+35,-20,3,y+39,-10);g.mat('plain','#fff',4,9,40,50,2);g.box(-1.5,y+30.5,12,1.5,y+33,15);g.mat('paint','#2c2f31',0);for(const x of[-1,1])g.beam([x,y+33,28],[x,y+14,28],0.07);g.box(-1.3,y+13.4,22,1.3,y+14,34);g.mat('metal','#7c3b2e',0);g.box(-1.22,y+10.8,22,1.22,y+13.4,34)}
  else if(s.k==='jetty'||s.k==='ferryquay'){const w=s.w/2,y=1.5;g.mat('planks','#a5937a',0);g.box(-w,y-0.22,-12,w,y,s.len);g.mat('timber','#5f4f3e',0);for(let z=0;z<s.len;z+=6)for(const x of[-w+0.2,w-0.2])g.tube([x,-9,z],[x,y+0.6,z],0.16,6)}
  else if(s.k==='runway'){const L=RUNWAY.len/2,w=RUNWAY.w/2,y=9.14;g.at(s.x,0,s.z,0);g.dist=12;g.mat('asphalt','#c9c9c9',0);g.quad([-L,y,w],[L,y,w],[L,y,-w],[-L,y,-w]);g.mat('paint','#eeeeea',0);for(let x=-L+90;x<L-90;x+=60)g.quad([x,y+0.02,0.45],[x+32,y+0.02,0.45],[x+32,y+0.02,-0.45],[x,y+0.02,-0.45]);for(const q of[-1,1]){for(let i=0;i<8;i++)for(const sd of[-1,1]){const z=sd*(3+i*2.3);g.quad([q*(L-42),y+0.02,z+0.8],[q*(L-42)+30,y+0.02,z+0.8],[q*(L-42)+30,y+0.02,z-0.8],[q*(L-42),y+0.02,z-0.8].map((v,k)=>v))}g.quad([-L,y+0.02,q*(w-1)+0.4],[L,y+0.02,q*(w-1)+0.4],[L,y+0.02,q*(w-1)-0.4],[-L,y+0.02,q*(w-1)-0.4])}
    g.mat('plain','#fff3d0',3,0,0,40);for(let x=-L;x<=L;x+=45)for(const q of[-1,1])g.box(x-0.15,y,q*(w+1.5)-0.15,x+0.15,y+0.35,q*(w+1.5)+0.15);
    // aircraft on the stand
    g.at(s.x+150,0,s.z+112,0.35);airliner(g,9.1);g.at(s.x+260,0,s.z+118,-0.2);airliner(g,9.1)}
}
function airliner(g,y){const c=y+3.6;g.mat('paint','#f2f3f1',0);const P=[];g.tube([0,c,-15],[0,c,12],1.95,18);g.tube([0,c,12],[0,c-0.3,17.5],1.95,18,0.5);g.tube([0,c+0.5,-23],[0,c,-15],0.5,18,1.95);g.mat('paint','#24506b',0);g.box(-0.18,c+1.5,-22.5,0.18,c+7,-18.6);g.mat('paint','#dfe1df',0);for(const s of[-1,1]){const A=[s*1.5,c-0.9,3],B=[s*16,c+0.4,-6],C=[s*16,c+0.4,-8],D=[s*1.5,c-0.9,-4];if(s>0){g.quad(D,A,B,C);g.quad(C,B,A,D)}else{g.quad(A,D,C,B);g.quad(B,C,D,A)}g.tube([s*5.6,c-1.7,-1],[s*5.6,c-1.7,3.4],0.85,12);const E=[s*0.6,c+0.8,-18],F=[s*6,c+1.1,-22];g.beam(E,F,1.6,0.16);g.mat('rubber'==='x'?'plain':'plain','#1a1a1a',0);g.lathe(s*2.6,-2,[[0.1,y],[0.5,y+0.5],[0.1,y+1]],8);g.mat('paint','#dfe1df',0)}g.lathe(0,12,[[0.1,y],[0.4,y+0.4],[0.1,y+0.8]],8);g.mat('paint','#8c9296',0);g.tube([0,y+0.4,12],[0,c-1.7,12],0.12,6);for(const s of[-1,1])g.tube([s*2.6,y+0.5,-2],[s*2,c-1.6,-2],0.14,6);g.mat('plain','#20282c',1,3,30,14,7);g.quad([-1.1,c+0.5,16.3],[1.1,c+0.5,16.3],[1.0,c+1.35,14.7],[-1.0,c+1.35,14.7],[0,0,1,0,1,1,0,1])}

// ---- roads ----
function roadPiece(g,e){const c=CONFIG.roads[e.cls],A=e.a,B=e.b,ax=W.nx[A],az=W.nz[A],ux=(W.nx[B]-ax)/e.len,uz=(W.nz[B]-az)/e.len,ya=W.ny[A],yb=W.ny[B];g.at(0,0,0,0);g.dist=e.dist<0?15:e.dist;
  const end=(n,t,first)=>{ // perpendicular at each end, mitred where two pieces meet
    let px=-uz,pz=ux;if(t===0&&W.adj[n].length===2){const o=W.edges[W.adj[n][0]===e.id?W.adj[n][1]:W.adj[n][0]],far=o.a===n?o.b:o.a;let vx=(W.nx[far]-W.nx[n])/o.len,vz=(W.nz[far]-W.nz[n])/o.len;if(!first){vx=-vx;vz=-vz}else{}const sx=first?-vx:-vx,sz=first?-vz:-vz;let qx=-sz,qz=sx;const mx=px+qx,mz=pz+qz,ml=Math.hypot(mx,mz);if(ml>0.5){const k=2/(ml*ml);px=mx*k;pz=mz*k}}
    const s=first?t:e.len-t;return{x:ax+ux*s,z:az+uz*s,y:lerp(ya,yb,s/e.len),px,pz,s}};
  const p=end(A,e.trimA,true),q=end(B,e.trimB,false);const P=(f,o,h)=>[f.x+f.px*o,f.y+h,f.z+f.pz*o];
  const strip=(o0,o1,h0,h1,uvf)=>{ // o increases to the +perp side; seen from above
    const a=P(p,o0,h0),b=P(p,o1,h1),d=P(q,o0,h0),f=P(q,o1,h1);g.quad(a,b,f,d,uvf?[o0,p.s,o1,p.s,o1,q.s,o0,q.s]:null)};
  const T={motorway:0,main:1,street:2,country:3,track:4}[e.cls];
  g.mat(e.cls==='track'?'dirt':'asphalt',e.cls==='track'?'#c9bda6':e.cls==='motorway'?'#d6d6d6':e.cls==='country'?'#e2ddd4':'#e6e6e6',8,0,c.hw*10,T);
  strip(c.hw,-c.hw,0,0,true);
  if(c.walk){for(const s of[1,-1]){const k=(a,b,h0,h1)=>s>0?strip(b,a,h1,h0):strip(-a,-b,h0,h1);g.mat('concrete','#b4b1a9',0);k(c.hw,c.hw+0.16,0.15,0.15);const a=P(p,s*c.hw,-0.02),b=P(q,s*c.hw,-0.02),d=P(q,s*c.hw,0.15),f=P(p,s*c.hw,0.15);if(s>0)g.quad(a,b,d,f);else g.quad(b,a,f,d);g.mat('paving','#e4dfd6',0);k(c.hw+0.16,c.hw+c.walk,0.15,0.15);const o=s*(c.hw+c.walk),h=P(p,o,-0.7),i=P(q,o,-0.7),j=P(q,o,0.15),l=P(p,o,0.15);g.mat('concrete','#a5a198',0);if(s>0)g.quad(i,h,l,j);else g.quad(h,i,j,l);
      // drains
      g.mat('plain','#2a2c2d',0);for(let t=e.trimA+9;t<e.len-e.trimB-4;t+=34){const y=lerp(ya,yb,t/e.len)+0.012,o1=s*(c.hw-0.42),x=ax+ux*t-uz*o1,z=az+uz*t+ux*o1,w=0.22,l2=0.28;g.quad([x-ux*l2-uz*w,y,z-uz*l2+ux*w],[x+ux*l2-uz*w,y,z+uz*l2+ux*w],[x+ux*l2+uz*w,y,z+uz*l2-ux*w],[x-ux*l2+uz*w,y,z-uz*l2-ux*w],null,[0,1,0])}}}
  else{g.mat('dirt','#a59c88',0);strip(c.hw+1.5,c.hw,-0.42,-0.01);strip(-c.hw,-c.hw-1.5,-0.01,-0.42)}
  const mid=(t,o,h)=>[ax+ux*t-uz*o,lerp(ya,yb,t/e.len)+h,az+uz*t+ux*o];
  if(e.cls==='motorway'){const t0=e.trimA>0?e.trimA+3:0,t1=e.len-(e.trimB>0?e.trimB+3:0);g.mat('concrete','#b9b7af',0);if(t1>t0){g.beam(mid(t0,0,0.36),mid(t1,0,0.36),0.46,0.74);g.mat('metal','#a8adad',0);for(const s of[-1,1])g.beam(mid(t0,s*(c.hw+0.5),0.55),mid(t1,s*(c.hw+0.5),0.55),0.1,0.3)}}
  if(e.bridge){g.mat('concrete','#b5b2a8',0);const a=P(p,c.hw+0.5,-0.02),b=P(p,-c.hw-0.5,-0.02),d=P(q,c.hw+0.5,-0.02),f=P(q,-c.hw-0.5,-0.02);const dn=v=>[v[0],v[1]-1.4,v[2]];g.quad(dn(a),dn(d),d,a);g.quad(d,dn(d),dn(a),a);g.quad(dn(f),dn(b),b,f);g.quad(dn(b),dn(f),f,b);g.quad(dn(a),dn(b),dn(f),dn(d));g.quad(dn(d),dn(f),dn(b),dn(a));for(const s of[-1,1]){g.beam(mid(0,s*(c.hw+0.35),0.55),mid(e.len,s*(c.hw+0.35),0.55),0.35,1.1);}for(let t=e.len*0.2;t<e.len;t+=e.len*0.3)for(const s of[-1,1])g.tube(mid(t,s*c.hw*0.7,-1.3),mid(t,s*c.hw*0.7,-18),0.75,12)}
  // stop lines and crossings at signals
  for(const [n,t,dir] of[[A,e.trimA,1],[B,e.len-e.trimB,-1]])if(W.nsig[n]&&c.walk&&e.len>40){g.mat('paint','#d8d6cc',0);const bar=(t0,t1,o0,o1)=>{const a=mid(t0,o0,0.014),b=mid(t1,o0,0.014),d=mid(t1,o1,0.014),f=mid(t0,o1,0.014);g.quad(a,b,d,f,null,[0,1,0]);const i=g.ni;const ux1=b[0]-a[0],uz1=b[2]-a[2],vx=f[0]-a[0],vz=f[2]-a[2];if(uz1*vx-ux1*vz<0){const k=g.i;[k[i-6],k[i-5]]=[k[i-5],k[i-6]];[k[i-3],k[i-2]]=[k[i-2],k[i-3]]}};
    for(let o=-c.hw+0.5;o<c.hw-0.4;o+=1.1)bar(t+dir*0.6,t+dir*3.2,o,o+0.55);const sgn=dir>0?1:-1;bar(t+dir*4.3,t+dir*4.65,sgn*0.2*1,sgn*(c.hw-0.3))}
}
function junctionPiece(g,n){const arms=W.arms[n],m=arms.length;if(m<1)return;if(m===2&&arms[0].t===0)return;g.at(0,0,0,0);const cx=W.nx[n],cz=W.nz[n],y=W.ny[n];const d=arms[0].e.dist;g.dist=d<0?15:d;
  const ay=a=>{const e=a.e,o=e.a===n?e.b:e.a;return lerp(y,W.ny[o],a.t/e.len)};const track=arms.every(a=>a.e.cls==='track');
  if(m===1){const a=arms[0],c=CONFIG.roads[a.e.cls],R=c.hw+0.0;g.mat(track?'dirt':'asphalt',track?'#c9bda6':'#e2e2e2',0);const pts=[];for(let i=0;i<=8;i++){const t=a.ang+Math.PI/2+i/8*Math.PI;pts.push([cx+Math.cos(t)*R,y,cz+Math.sin(t)*R])}for(let i=0;i<8;i++)g.tri3([cx,y,cz],pts[i+1],pts[i],[0,1,0]);if(c.walk){g.mat('paving','#e4dfd6',0);const w=c.walk;for(let i=0;i<8;i++){const f=(p,k,h)=>[cx+(p[0]-cx)*k,y+h,cz+(p[2]-cz)*k],k=(R+w)/R;g.quad(f(pts[i+1],1,0.15),f(pts[i],1,0.15),f(pts[i],k,0.15),f(pts[i+1],k,0.15),null,[0,1,0]);fixUp(g);g.quad(f(pts[i],1,-0.02),f(pts[i+1],1,-0.02),f(pts[i+1],1,0.15),f(pts[i],1,0.15));g.quad(f(pts[i+1],k,-0.7),f(pts[i],k,-0.7),f(pts[i],k,0.15),f(pts[i+1],k,0.15))}}else skirt(g,pts,cx,cz);return}
  const ring=[],outer=[];
  for(let k=0;k<m;k++){const A=arms[k],B=arms[(k+1)%m],ca=CONFIG.roads[A.e.cls],cb=CONFIG.roads[B.e.cls],ya=ay(A),yb=ay(B);const pt=(a,o,t=a.t)=>[cx+a.ux*t-a.uz*o,0,cz+a.uz*t+a.ux*o];
    const a0=pt(A,-ca.hw),a1=pt(A,ca.hw),b0=pt(B,-cb.hw);a0[1]=ya;a1[1]=ya;b0[1]=yb;ring.push(a0,a1);
    let gap=B.ang-A.ang;if(gap<=0)gap+=TAU;const o1=pt(A,ca.hw+ca.walk),o0=pt(B,-cb.hw-cb.walk);o1[1]=ya;o0[1]=yb;
    // control point where the two kerb lines cross
    const X=(p,ua,q,ub)=>{const d=ua[0]*ub[1]-ua[1]*ub[0];if(Math.abs(d)<0.12)return[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2];const t=((q[0]-p[0])*ub[1]-(q[2]-p[2])*ub[0])/d;return[p[0]+ua[0]*t,(ya+yb)/2,p[2]+ua[1]*t]};
    const S=gap>Math.PI*0.97?1:5;const c1=X(a1,[A.ux,A.uz],b0,[B.ux,B.uz]),c2=X(o1,[A.ux,A.uz],o0,[B.ux,B.uz]);const bz=(p,c,q,t)=>[0,1,2].map(i=>S===1?lerp(p[i],q[i],t):(1-t)*(1-t)*p[i]+2*(1-t)*t*c[i]+t*t*q[i]);
    let pi=a1,po=o1;for(let i=1;i<=S;i++){const t=i/S,qi=bz(a1,c1,b0,t),qo=bz(o1,c2,o0,t);if(i<S)ring.push(qi);
      const up=(p,h)=>[p[0],p[1]+h,p[2]];
      if(ca.walk||cb.walk){g.mat('paving','#e4dfd6',0);g.quad(up(pi,0.15),up(qi,0.15),up(qo,0.15),up(po,0.15),null,[0,1,0]);fixUp(g);g.mat('concrete','#b4b1a9',0);g.quad(up(qi,-0.02),up(pi,-0.02),up(pi,0.15),up(qi,0.15));flipToward(g,cx,cz);g.quad(up(po,-0.7),up(qo,-0.7),up(qo,0.15),up(po,0.15));flipToward(g,cx,cz,true)}
      else{g.mat('dirt','#a59c88',0);const ox=(p)=>{const l=Math.hypot(p[0]-cx,p[2]-cz)||1;return[p[0]+(p[0]-cx)/l*1.6,p[1]-0.45,p[2]+(p[2]-cz)/l*1.6]};g.quad(pi,qi,ox(qi),ox(pi),null,[0,1,0]);fixUp(g)}
      pi=qi;po=qo}}
  g.mat(track?'dirt':'asphalt',track?'#c9bda6':'#dedede',0);const cy=ring.reduce((s,p)=>s+p[1],0)/ring.length;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];g.tri3([cx,cy,cz],b,a,[0,1,0]);fixUp3(g)}
}
function skirt(g,pts,cx,cz){g.mat('dirt','#a59c88',0);for(let i=0;i<pts.length-1;i++){const f=p=>{const l=Math.hypot(p[0]-cx,p[2]-cz)||1;return[p[0]+(p[0]-cx)/l*1.5,p[1]-0.45,p[2]+(p[2]-cz)/l*1.5]};g.quad(pts[i+1],pts[i],f(pts[i]),f(pts[i+1]),null,[0,1,0]);fixUp(g)}}
function triUpY(g,i){const a=g.i[i]*3,b=g.i[i+1]*3,c=g.i[i+2]*3,p=g.p;return(p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2])}
function fixUp(g){for(const k of[6,3]){const i=g.ni-k;if(triUpY(g,i)<0){const t=g.i[i];g.i[i]=g.i[i+1];g.i[i+1]=t}}}
function fixUp3(g){const i=g.ni-3;if(triUpY(g,i)<0){const t=g.i[i];g.i[i]=g.i[i+1];g.i[i+1]=t}}
function flipToward(g,cx,cz,away=false){const i=g.ni-6,a=g.i[i]*3,p=g.p,k=g.i[i];const nx=g.nr[k*4],nz=g.nr[k*4+2];const dx=cx-p[a],dz=cz-p[a+2];const dot=nx*dx+nz*dz;if(away?dot>0:dot<0){for(const q of[6,3]){const j=g.ni-q,t=g.i[j];g.i[j]=g.i[j+1];g.i[j+1]=t}for(let v=k;v<k+4;v++){g.nr[v*4]=-g.nr[v*4];g.nr[v*4+2]=-g.nr[v*4+2]}}}

// ---- terrain meshes ----
let terrMat=null,worldMat=null,farGeoAll=null;
function terrainChunk(cx,cz){const n=33,sk=n*4,V=n*n+sk;const p=new Float32Array(V*3),nr=new Int8Array(V*4);const i0=cx*32,j0=cz*32,H=W.H;const at=(i,j)=>H[clamp(j,0,GN-1)*GN+clamp(i,0,GN-1)];
  let k=0;const put=(i,j,dy)=>{const x=i*GC-HALF,z=j*GC-HALF;p[k*3]=x;p[k*3+1]=at(i,j)+dy;p[k*3+2]=z;let nx=at(i-1,j)-at(i+1,j),nz=at(i,j-1)-at(i,j+1),ny=16;const m=Math.hypot(nx,ny,nz);nr[k*4]=nx/m*127;nr[k*4+1]=ny/m*127;nr[k*4+2]=nz/m*127;k++};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)put(i0+i,j0+j,0);const idx=[];for(let j=0;j<32;j++)for(let i=0;i<32;i++){const a=j*n+i;idx.push(a,a+n,a+1,a+1,a+n,a+n+1)}
  const side=(f,flip)=>{const s=k;for(let q=0;q<n;q++){const[i,j]=f(q);put(i0+i,j0+j,-9)}for(let q=0;q<32;q++){const[i,j]=f(q),[a,b]=f(q+1);const u=j*n+i,v=b*n+a;if(flip)idx.push(u,s+q,v,v,s+q,s+q+1);else idx.push(u,v,s+q,v,s+q+1,s+q)}};
  side(q=>[q,0],false);side(q=>[q,32],true);side(q=>[0,q],true);side(q=>[32,q],false);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx),1));return g}
function buildFar(step){ // whole island, coarse, indexed by chunk so near chunks can be cut out
  const per=32/step,n=(GN-1)/step+1;const V=n*n,blocks=1024,sv=blocks*(per+1)*4;const p=new Float32Array((V+sv)*3),nr=new Int8Array((V+sv)*4);const H=W.H,at=(i,j)=>H[clamp(j,0,GN-1)*GN+clamp(i,0,GN-1)];
  let k=0;const put=(i,j,dy)=>{p[k*3]=i*GC-HALF;p[k*3+1]=at(i,j)+dy;p[k*3+2]=j*GC-HALF;const nx=at(i-step,j)-at(i+step,j),nz=at(i,j-step)-at(i,j+step),ny=2*step*GC,m=Math.hypot(nx,ny,nz);nr[k*4]=nx/m*127;nr[k*4+1]=ny/m*127;nr[k*4+2]=nz/m*127;return k++};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)put(i*step,j*step,0);
  const B=[];for(let cz=0;cz<32;cz++)for(let cx=0;cx<32;cx++){const id=[];let deep=true;for(let j=0;j<per;j++)for(let i=0;i<per;i++){const a=(cz*per+j)*n+cx*per+i;id.push(a,a+n,a+1,a+1,a+n,a+n+1)}
    for(let j=0;j<=32&&deep;j+=4)for(let i=0;i<=32;i+=4)if(at(cx*32+i,cz*32+j)>-36){deep=false;break}
    const side=(f,flip)=>{const s=k;for(let q=0;q<=per;q++){const[i,j]=f(q);put((cx*per+i)*step,(cz*per+j)*step,-14)}for(let q=0;q<per;q++){const[i,j]=f(q),[a,b]=f(q+1);const u=(cz*per+j)*n+cx*per+i,v=(cz*per+b)*n+cx*per+a;if(flip)id.push(u,s+q,v,v,s+q,s+q+1);else id.push(u,v,s+q,v,s+q+1,s+q)}};
    side(q=>[q,0],false);side(q=>[q,per],true);side(q=>[0,q],true);side(q=>[per,q],false);B.push(deep?null:new Uint32Array(id))}
  const tot=B.reduce((s,b)=>s+(b?b.length:0),0);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,4,true));const ib=new THREE.BufferAttribute(new Uint32Array(tot),1);ib.setUsage(THREE.DynamicDrawUsage);g.setIndex(ib);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),7000);ST.farIdx=B;const m=new THREE.Mesh(g,terrMat);m.receiveShadow=true;m.frustumCulled=false;ST.far=m;ST.root.add(m);ST.dirtyFar=true}
function refreshFar(){let o=0;const a=ST.far.geometry.index.array;for(let i=0;i<1024;i++){const b=ST.farIdx[i];if(!b||ST.chunks.get(i)?.ready)continue;a.set(b,o);o+=b.length}ST.far.geometry.index.needsUpdate=true;ST.far.geometry.setDrawRange(0,o);ST.dirtyFar=false}
// ---- splat, height and lamp maps ----
function buildMaps(q){
  const n=1024,s=new Uint8Array(n*n*4),px=CONFIG.island.size/n;const nm={};
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){const x=(i+0.5)*px-HALF,z=(j+0.5)*px-HALF,cd=W.CD[j*GN+i];if(cd<-80)continue;const h=W.H[j*GN+i];const d=districtAt(x,z);let pav=0,sand=0,wood=0;
    sand=h<0.6?1:smooth(34,18,cd)*(Math.abs(Math.atan2(z,x)*57.3-105)<18?1:0.75);if(d===7||d===1)sand*=smooth(-6,-30,cd);
    if(d>=0){const D=CONFIG.districts[d],q2=smooth(D.r+30,D.r-40,hyp(x-D.x,z-D.z));pav=q2*({office:0.95,brick:0.95,towers:0.55,campus:0.35,factory:0.85,port:1,resort:0.5,fishing:0.55,airport:0.4,marsh:0.1,suburb:0.06,villas:0,farm:0,mountain:0.12}[D.style])}
    wood=smooth(0.0,0.3,fbm(x/420+7,z/420,3))*(d>=0?0.25:0.8);s[k*4]=pav*255;s[k*4+2]=wood*255;s[k*4+3]=sand*255}
  for(const f of W.fields){const c=Math.cos(f.a),q2=Math.sin(f.a),R=hyp(f.w,f.d)/2;for(let z=f.z-R;z<f.z+R;z+=px*0.7)for(let x=f.x-R;x<f.x+R;x+=px*0.7){const dx=x-f.x,dz=z-f.z,u=dx*c-dz*q2,v=dx*q2+dz*c;if(Math.abs(u)<f.w/2-3&&Math.abs(v)<f.d/2-3){const i=Math.floor((x+HALF)/px),j=Math.floor((z+HALF)/px);s[(j*n+i)*4+1]=70+f.crop*55}}}
  const t=new THREE.DataTexture(s,n,n,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;U.uSplat.value=t;W.splat=s;
  // roads for the distance view
  const C=document.createElement('canvas');const S=C.width=C.height=q==='high'?4096:2048;const g=C.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,S,S);const k=S/CONFIG.island.size;g.lineCap='round';
  for(const e of W.edges){const c=CONFIG.roads[e.cls];const L=(w,st)=>{g.strokeStyle=st;g.lineWidth=Math.max(w*k,0.8);g.beginPath();g.moveTo((W.nx[e.a]+HALF)*k,(W.nz[e.a]+HALF)*k);g.lineTo((W.nx[e.b]+HALF)*k,(W.nz[e.b]+HALF)*k);g.stroke()};if(c.walk)L((c.hw+c.walk)*2,'#00ff00')}
  for(const e of W.edges){const c=CONFIG.roads[e.cls];g.strokeStyle=e.cls==='track'?'#0000ff':'#ff0000';g.lineWidth=Math.max(c.hw*2*k,0.9);g.beginPath();g.moveTo((W.nx[e.a]+HALF)*k,(W.nz[e.a]+HALF)*k);g.lineTo((W.nx[e.b]+HALF)*k,(W.nz[e.b]+HALF)*k);g.stroke()}
  const rt=new THREE.CanvasTexture(C);rt.flipY=false;rt.colorSpace=THREE.NoColorSpace;rt.anisotropy=8;rt.onUpdate=()=>{rt.image={width:S,height:S};rt.onUpdate=null};U.uIsland.value=rt;
  // lamp glow map: red = light, green = ground height
  const m=1024,l=new Float32Array(m*m),mp=CONFIG.island.size/m*1;const P=W.lampPts;for(let i=0;i<P.length;i+=4){const cx=(P[i]+HALF)/mp,cz=(P[i+2]+HALF)/mp;for(let j=Math.floor(cz-2.5);j<=cz+2.5;j++)for(let q2=Math.floor(cx-2.5);q2<=cx+2.5;q2++){const d=hyp((q2+0.5-cx)*mp,(j+0.5-cz)*mp);if(j>=0&&q2>=0&&j<m&&q2<m)l[j*m+q2]+=0.55*Math.exp(-d*d/90)}}
  const hf=new Uint16Array(m*m*4);for(let j=0,i=0;j<m;j++)for(let a=0;a<m;a++,i++){hf[i*4]=THREE.DataUtils.toHalfFloat(Math.min(1.4,l[i]));hf[i*4+1]=THREE.DataUtils.toHalfFloat(W.H[j*GN+a]);hf[i*4+3]=THREE.DataUtils.toHalfFloat(1)}
  const lt=new THREE.DataTexture(hf,m,m,THREE.RGBAFormat,THREE.HalfFloatType);lt.magFilter=lt.minFilter=THREE.LinearFilter;lt.needsUpdate=true;U.uLampMap.value=lt;
  const ht=new THREE.DataTexture(W.H,GN,GN,THREE.RedFormat,THREE.FloatType);ht.magFilter=ht.minFilter=THREE.NearestFilter;ht.needsUpdate=true;U.uHeight.value=ht;
}
function makeTerrainMaterial(){return lit(new THREE.MeshStandardMaterial({color:'#ffffff'}),{key:'terr',
  vertHead:'varying vec3 vWP,vWN;',vert:'vWN=normal;',
  fragHead:'uniform sampler2D uSplat,uIsland;uniform float uLS[22];varying vec3 vWP,vWN;vec3 gN2;float gR2,gA2;vec3 gE2;\n'+/*glsl*/`
  void lay(float l,vec2 m,float s,out vec3 c,out vec4 n,out float r){vec4 a=texture(uAlb,vec3(m/uLS[int(l)]*s,l));n=texture(uNrm,vec3(m/uLS[int(l)]*s,l));c=toLin(a.rgb);r=a.a;}
  vec3 ground(){vec2 p=vWP.xz;vec4 s=texture2D(uSplat,(p+4096.)/8192.);float dist=length(vWP-cameraPosition);float slope=1.-normalize(vWN).y;
    float n1=fb(p*.021),n2=fb(p*.13+4.),far=smoothstep(40.,260.,dist);vec3 c,c2;vec4 n,m;float r,r2;
    lay(10.,p,1.,c,n,r);vec3 cb;vec4 nb;float rb;lay(10.,p.yx*.23+9.,1.,cb,nb,rb);c=mix(c*(cb/.09)*.8+c*.2,cb*1.05,far*.7)*vec3(1.34,1.16,1.05);c=mix(c,c*vec3(1.35,1.16,.72),smoothstep(.45,.72,n1)*.8);c=mix(c,c*vec3(.72,.86,.66),smoothstep(.5,.3,n1)*.7);c*=.82+.4*n2;
    // woodland floor
    lay(11.,p,1.,c2,m,r2);float w=clamp((s.b*1.5-.55+(n2-.5)*1.2),0.,1.)*.8;c=mix(c,mix(c2*vec3(.55,.5,.4),c*.7,.35),w);n=mix(n,m,w);
    float bare=smoothstep(.66,.74,n2+.06*(n1-.5))*.65;c=mix(c,c2*.85,bare);n=mix(n,m,bare);
    // fields
    if(s.g>.1){float cr=s.g*255.;vec3 fc=cr<100.?vec3(.40,.29,.17):cr<150.?vec3(.60,.49,.20):cr<205.?vec3(.50,.44,.22):vec3(.13,.23,.07);vec3 f;vec4 fm;float fr;lay(19.,p,1.,f,fm,fr);float k=smoothstep(.12,.22,s.g);c=mix(c,fc*(.4+f*2.2)*(.75+.5*n1),k);n=mix(n,fm,k);}
    // sand
    if(s.a>.01){lay(12.,p,1.,c2,m,r2);float k=smoothstep(.3,.62,s.a+(n2-.5)*.4);c2*=mix(.52,1.,smoothstep(.15,1.3,vWP.y+(n2-.5)*.4));c=mix(c,c2,k);n=mix(n,m,k);r=mix(r,mix(.35,r2,smoothstep(.1,.9,vWP.y)),k);}
    // rock on steep and high ground
    float rk=smoothstep(.17,.30,slope+(n2-.5)*.13)+smoothstep(360.,440.,vWP.y+(n1-.5)*120.)*.85;rk=clamp(rk,0.,1.);if(rk>.01){vec3 an=abs(vWN);vec2 q=an.y>.72?p:an.x>an.z?vWP.zy:vWP.xy;lay(13.,q,1.,c2,m,r2);vec3 c3;vec4 m3;float r3;lay(13.,q*.17,1.,c3,m3,r3);c=mix(c,mix(c2,c3,.5+.3*far)*(.8+.4*n1),rk);n=mix(n,mix(m,m3,.4),rk);r=mix(r,r2,rk);}
    // paving in towns
    if(s.r>.02){lay(2.,p,1.,c2,m,r2);float k=smoothstep(.25,.6,s.r+(n2-.5)*.7);c2=c2*vec3(.62,.60,.56)*(.72+.5*n1);c=mix(c,c2,k);n=mix(n,m,k);r=mix(r,r2,k);}
    // road network when far away
    vec4 rd=texture2D(uIsland,(p+4096.)/8192.);float fk=smoothstep(110.,240.,dist);c=mix(c,vec3(.30,.29,.27),rd.g*fk*.9);c=mix(c,vec3(.085,.085,.088),rd.r*fk);c=mix(c,vec3(.27,.22,.15),rd.b*fk);
    vec4 lm=lampAt(vWP);gE2=c*vec3(1.,.66,.34)*lm.r*uNight*4.6;
    if(uWet>.01){float pud=smoothstep(.60,.72,n2+.05*uWet)*smoothstep(.06,.02,slope);c*=mix(1.,.62,uWet);r=mix(r,r*.6,uWet);r=mix(r,.06,pud*uWet);n.xyz=mix(n.xyz,vec3(.5,.5,1.),pud*uWet);}
    gR2=r;gA2=mix(.55,1.,n.z);gN2=vec3(n.xy*2.-1.,0.)*mix(1.,.25,far);return c;}`,
  replace:{'#include <map_fragment>':'diffuseColor.rgb=ground();','#include <roughnessmap_fragment>':'float roughnessFactor=gR2;',
    '#include <normal_fragment_maps>':'{vec3 N=normalize(vWN);vec3 t=normalize(cross(N,vec3(0,0,1)));vec3 b=cross(N,t);normal=normalize((viewMatrix*vec4(N+vec3(1,0,0)*gN2.x+vec3(0,0,1)*gN2.y,0.)).xyz);}',
    '#include <emissivemap_fragment>':'totalEmissiveRadiance+=gE2;','#include <aomap_fragment>':'reflectedLight.indirectDiffuse*=gA2;reflectedLight.indirectSpecular*=gA2*.6;'}})}

// ---- chunk life cycle ----
const _scratch=new Map();
function* buildChunk(key){const cx=key%32,cz=Math.floor(key/32);const C={key,ready:false,meshes:[]};
  const tm=new THREE.Mesh(terrainChunk(cx,cz),terrMat);tm.receiveShadow=true;C.meshes.push(tm);yield;
  const g=new GB(30000);let k=0;for(const ei of ST.edgesBy.get(key)||EMPTY){roadPiece(g,W.edges[ei]);if(++k%10===0)yield}
  for(const n of ST.nodesBy.get(key)||EMPTY){junctionPiece(g,n);if(++k%14===0)yield}
  C.doors=[];for(const bi of ST.bldBy.get(key)||EMPTY){const b=W.buildings[bi];detailBuilding(g,b);if(b.door)C.doors.push(b);if(++k%3===0)yield}
  for(const s of W.sites)if(chunkKey(s.x,s.z)===key){siteGeo(g,s,true);yield}
  if(g.ni){const geo=g.geo();yield;geo.computeBoundingSphere();const m=new THREE.Mesh(geo,worldMat);m.castShadow=m.receiveShadow=true;C.meshes.push(m)}
  return C}
function initStreaming(q){
  ST.root=new THREE.Group();R.scene.add(ST.root);worldMat=makeWorldMaterial();MAT.world=worldMat;terrMat=makeTerrainMaterial();MAT.terr=terrMat;
  ST.edgesBy=new Map();ST.nodesBy=new Map();ST.bldBy=new Map();const put=(m,k,v)=>{let a=m.get(k);if(!a)m.set(k,a=[]);a.push(v)};
  W.edges.forEach((e,i)=>put(ST.edgesBy,chunkKey((W.nx[e.a]+W.nx[e.b])/2,(W.nz[e.a]+W.nz[e.b])/2),i));for(let n=0;n<W.nx.length;n++)put(ST.nodesBy,chunkKey(W.nx[n],W.nz[n]),n);W.buildings.forEach((b,i)=>put(ST.bldBy,b.chunk,i));
  buildFar(q.farStep);
}
function* buildRegions(){ // simple buildings for the skyline, 8 x 8 regions
  const by=new Map();for(const b of W.buildings){const k=Math.floor((b.x+HALF)/1024)+Math.floor((b.z+HALF)/1024)*8;let a=by.get(k);if(!a)by.set(k,a=[]);a.push(b)}
  for(const s of W.sites){const k=Math.floor((s.x+HALF)/1024)+Math.floor((s.z+HALF)/1024)*8;let a=by.get(k);if(!a)by.set(k,a=[]);a.push(s)}
  for(const [k,list] of by){const g=new GB(list.length*90);const parts=new Map();list.sort((a,b)=>chunkKey(a.x,a.z)-chunkKey(b.x,b.z));
    for(const b of list){const c=chunkKey(b.x,b.z),i0=g.ni;if(b.use)simpleBuilding(g,b);else siteGeo(g,b,false);let p=parts.get(c);if(!p)parts.set(c,p=[i0,0]);p[1]=g.ni}
    const geo=g.geo();geo.computeBoundingSphere();geo.index.setUsage(THREE.DynamicDrawUsage);const m=new THREE.Mesh(geo,worldMat);m.receiveShadow=true;m.castShadow=true;ST.root.add(m);ST.regions.push({m,parts,all:geo.index.array.slice(),x:(k%8)*1024-HALF+512,z:Math.floor(k/8)*1024-HALF+512,dirty:false});yield}}
function refreshRegion(r){const a=r.m.geometry.index.array;let o=0;for(const [c,[i0,i1]] of r.parts){if(ST.chunks.get(c)?.ready)continue;a.set(r.all.subarray(i0,i1),o);o+=i1-i0}r.m.geometry.index.needsUpdate=true;r.m.geometry.setDrawRange(0,o);r.m.visible=o>0;r.dirty=false}
function wantChunks(x,z,r){const o=[];const i0=Math.floor((x-r+HALF)/256),i1=Math.floor((x+r+HALF)/256),j0=Math.floor((z-r+HALF)/256),j1=Math.floor((z+r+HALF)/256);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(i<0||j<0||i>31||j>31)continue;const x0=i*256-HALF,z0=j*256-HALF;const d=hyp(Math.max(x0-x,0,x-x0-256),Math.max(z0-z,0,z-z0-256));if(d<r)o.push([d,i+j*32])}o.sort((a,b)=>a[0]-b[0]);return o}
function streamUpdate(px,pz,budget){ // returns true when everything near is loaded
  const t0=nowMs(),q=R.q,want=wantChunks(px,pz,q.detail);
  const keep=new Set(wantChunks(px,pz,q.detail+90).map(v=>v[1]));
  for(const [k,c] of ST.chunks)if(!keep.has(k)){for(const m of c.meshes){ST.root.remove(m);m.geometry.dispose()}ST.chunks.delete(k);if(c.ready){ST.dirtyFar=true;markRegion(k)}if(ST.building?.key===k)ST.building=null;ST.doorsDirty=true}
  while(nowMs()-t0<budget){
    if(!ST.building){const n=want.find(v=>!ST.chunks.has(v[1]));if(!n)break;ST.chunks.set(n[1],{key:n[1],ready:false,meshes:[]});ST.building={key:n[1],it:buildChunk(n[1])}}
    const s=ST.building.it.next();if(s.done){const c=s.value;c.ready=true;for(const m of c.meshes){m.matrixAutoUpdate=false;ST.root.add(m)}ST.chunks.set(c.key,c);ST.building=null;ST.dirtyFar=true;markRegion(c.key);ST.doorsDirty=true;break}}
  if(ST.dirtyFar&&(R.frame%6===0||budget>50)){refreshFar();for(const r of ST.regions)if(r.dirty)refreshRegion(r)}
  R.streamMs=nowMs()-t0;return!ST.building&&want.every(v=>ST.chunks.get(v[1])?.ready)}
function markRegion(k){for(const r of ST.regions)if(r.parts.has(k))r.dirty=true}

// ---- props ----
const PRANGE={lamp:230,signal:220,container:900,silo:900,busstop:220,boat:420,hedge:210,pole:260,reed:90,rock:260,umbrella:300,bale:260,skip:180,tree:0,bin:110,bench:120,bollard:80,cabinet:110,hydrant:80,pallet:120,barrel:120,cone:90,fence:160};
function propGeo(k){const g=new GB(600);g.dist=15;
  if(k==='lamp'){g.mat('paint','#4a5154',0);g.lathe(0,0,[[0.16,0],[0.13,0.9],[0.075,1.1],[0.055,7.4]],8);g.beam([0,7.35,0],[0,7.75,2.0],0.07);g.mat('paint','#5d6568',0);g.box(-0.14,7.66,1.55,0.14,7.8,2.45);g.mat('plain','#ffd09a',3,0,0,70);g.box(-0.11,7.635,1.6,0.11,7.66,2.4)}
  else if(k==='bench'){g.mat('timber','#8a6a4a',0);for(let i=0;i<4;i++)g.box(-0.85,0.44,-0.2+i*0.12,0.85,0.47,-0.1+i*0.12);for(let i=0;i<3;i++)g.box(-0.85,0.55+i*0.13,-0.29-i*0.03,0.85,0.65+i*0.13,-0.26-i*0.03);g.mat('paint','#26292b',0);for(const s of[-0.68,0.68]){g.beam([s,0,0.2],[s,0.44,0.16],0.05);g.beam([s,0,-0.2],[s,0.95,-0.34],0.05);g.beam([s,0.42,0.2],[s,0.42,-0.25],0.05)}}
  else if(k==='bin'){g.mat('paint','#2c3a35',0);g.lathe(0,0,[[0.25,0],[0.27,0.05],[0.27,0.92],[0.3,0.96],[0.3,1.0],[0.17,1.08]],14);g.mat('plain','#111213',0);g.box(-0.16,0.74,0.24,0.16,0.88,0.29)}
  else if(k==='bollard'){g.mat('paint','#303437',0);g.lathe(0,0,[[0.1,0],[0.085,0.12],[0.085,0.88],[0.105,0.92],[0.06,1.02],[0,1.04]],10);g.mat('paint','#dcdcd2',0);g.lathe(0,0,[[0.087,0.72],[0.087,0.82]],10,false)}
  else if(k==='busstop'){g.mat('paint','#3e474b',0);for(const x of[-1.9,1.9])for(const z of[-0.65,0.55])g.beam([x,0,z],[x,2.4,z],0.08);g.box(-2.1,2.4,-0.85,2.1,2.5,0.9);g.mat('plain','#93a9ad',0);const q=(a,b,c,d)=>{g.quad(a,b,c,d);g.quad(b,a,d,c)};q([-1.85,0.3,-0.66],[1.85,0.3,-0.66],[1.85,2.2,-0.66],[-1.85,2.2,-0.66]);g.mat('timber','#7b5f45',0);g.box(-1.2,0.45,-0.55,1.2,0.5,-0.15);const s=SIGNS.poster1;g.mat('plain','#ffffff',6,0,10);g.quad([-1.91,0.5,0.45],[-1.91,0.5,-0.55],[-1.91,2.1,-0.55],[-1.91,2.1,0.45].map(v=>v),[s[0],s[1],s[2],s[1],s[2],s[3],s[0],s[3]]);g.quad([-1.86,0.5,-0.55],[-1.86,0.5,0.45],[-1.86,2.1,0.45],[-1.86,2.1,-0.55],[s[0],s[1],s[2],s[1],s[2],s[3],s[0],s[3]]);const b=SIGNS.bus;g.quad([2.2,2.1,0.6],[2.75,2.1,0.6],[2.75,2.65,0.6],[2.2,2.65,0.6],[b[0],b[1],b[2],b[1],b[2],b[3],b[0],b[3]]);g.quad([2.75,2.1,0.58],[2.2,2.1,0.58],[2.2,2.65,0.58],[2.75,2.65,0.58],[b[0],b[1],b[2],b[1],b[2],b[3],b[0],b[3]]);g.mat('paint','#3e474b',0);g.tube([2.47,0,0.59],[2.47,2.1,0.59],0.04,6)}
  else if(k==='signal'){g.mat('paint','#2b2f31',0);g.lathe(0,0,[[0.11,0],[0.075,0.3],[0.06,3.6]],8);g.box(-0.17,2.55,0.06,0.17,3.5,0.3);g.mat('plain','#111',0);for(let i=0;i<3;i++)g.box(-0.13,2.66+i*0.28,0.3,0.13,2.7+i*0.28,0.42)}
  else if(k==='hydrant'){g.mat('paint','#9b2a22',0);g.lathe(0,0,[[0.16,0],[0.16,0.06],[0.11,0.09],[0.11,0.55],[0.14,0.58],[0.11,0.7],[0.04,0.78]],10);g.tube([-0.2,0.42,0],[0.2,0.42,0],0.055,8)}
  else if(k==='cabinet'){g.mat('paint','#5c6b62',0);g.box(-0.5,0.08,-0.2,0.5,1.25,0.2);g.mat('concrete','#9b988f',0);g.box(-0.55,0,-0.25,0.55,0.08,0.25);g.mat('plain','#2b322e',0);g.box(-0.005,0.15,0.2,0.005,1.2,0.206)}
  else if(k==='fence'){g.mat('timber','#a08a6e',0);for(let i=0;i<13;i++)g.box(-0.98+i*0.155,0.08,-0.012,-0.85+i*0.155,1.15,0.012);g.box(-1.0,0.3,-0.05,1.0,0.38,-0.012);g.box(-1.0,0.85,-0.05,1.0,0.93,-0.012);g.box(-1.04,0,-0.09,-0.94,1.2,0.02)}
  else if(k==='hedge'){g.mat('leaves','#8fae62',0);const r=new RNG(5);const pts=[];for(let j=0;j<4;j++)for(let i=0;i<7;i++){}g.box(-1.04,-0.1,-0.42,1.04,1.02,0.42);for(let i=0;i<16;i++){const x=r.r(-0.9,0.9),y=r.r(0.2,1.0),z=r.r(-0.3,0.3),s=r.r(0.16,0.3);g.box(x-s,y-s*0.6,z-s,x+s,y+s*0.6,z+s)}}
  else if(k==='bale'){g.mat('field','#d9b765',0);g.tube([-0.6,0.65,0],[0.6,0.65,0],0.65,18);for(const s of[-1,1]){const c=[];for(let i=0;i<18;i++){const t=i/18*TAU,u=(i+1)/18*TAU;const A=[s*0.6,0.65,0],B=[s*0.6,0.65+Math.cos(t)*0.65,Math.sin(t)*0.65],D=[s*0.6,0.65+Math.cos(u)*0.65,Math.sin(u)*0.65];s>0?g.tri3(A,B,D,[1,0,0]):g.tri3(A,D,B,[-1,0,0])}}}
  else if(k==='silo'){g.mat('metal','#d0d4d2',0);g.lathe(0,0,[[2.2,-1],[2.2,9.5],[1.4,10.8],[0.3,11.5],[0,11.5]],22);g.mat('paint','#7d8688',0);for(const x of[-0.22,0.22])g.beam([x,0,2.32],[x,9.6,2.32],0.05);for(let y=0.4;y<9.6;y+=0.4)g.beam([-0.22,y,2.32],[0.22,y,2.32],0.03)}
  else if(k==='container'){g.mat('metal','#ffffff',0);g.box(-6.05,0.05,-1.22,6.05,2.59,1.22);g.mat('paint','#e9e9e9',0);for(const x of[-6.06,6.06])for(const z of[-1.22,1.22])g.beam([x,0.03,z],[x,2.6,z],0.16);for(const z of[-1.22,1.22])for(const y of[0.08,2.55])g.beam([-6.06,y,z],[6.06,y,z],0.14);g.mat('plain','#333',0);for(const z of[-0.7,-0.35,0.35,0.7])g.beam([6.1,0.2,z],[6.1,2.45,z],0.05)}
  else if(k==='pole'){g.mat('timber','#6f5d4a',0);g.lathe(0,0,[[0.15,-0.4],[0.11,8]],8);g.beam([-1,7.4,0],[1,7.4,0],0.12);g.mat('plain','#8a9a92',0);for(const x of[-0.85,0,0.85])g.lathe(x,0,[[0.05,7.46],[0.07,7.55],[0.03,7.66]],6);g.mat('plain','#17181a',0);for(const x of[-0.85,0.85]){let p=[x,7.6,0];for(let i=1;i<=6;i++){const t=i/6,q=[x,7.6-4*t*(1-t)*0.9,42*t];g.beam(p,q,0.025);p=q}}}
  else if(k==='cone'){g.mat('paint','#d8571f',0);g.box(-0.2,0,-0.2,0.2,0.04,0.2);g.lathe(0,0,[[0.15,0.04],[0.1,0.3]],10,false);g.mat('paint','#f0efe8',0);g.lathe(0,0,[[0.1,0.3],[0.07,0.46]],10,false);g.mat('paint','#d8571f',0);g.lathe(0,0,[[0.07,0.46],[0.03,0.7]],10)}
  else if(k==='barrel'){g.mat('paint','#4a6b7c',0);g.lathe(0,0,[[0.28,0],[0.29,0.02],[0.28,0.3],[0.3,0.32],[0.28,0.34],[0.28,0.6],[0.3,0.62],[0.28,0.64],[0.29,0.88],[0.27,0.88],[0.27,0.85]],14)}
  else if(k==='pallet'){g.mat('timber','#b89a72',0);for(let i=0;i<7;i++)g.box(-0.6,0.12,-0.5+i*0.15,0.6,0.145,-0.4+i*0.15);for(const z of[-0.48,-0.05,0.38])g.box(-0.6,0,z,0.6,0.12,z+0.1);g.mat('paint','#b08f62',0);g.box(-0.5,0.15,-0.42,0.1,0.72,0.2);g.box(-0.1,0.15,-0.1,0.52,0.6,0.42);g.box(-0.42,0.72,-0.35,0.05,1.1,0.1)}
  else if(k==='planter'){g.mat('concrete','#b5b1a6',0);g.box(-0.7,0,-0.35,0.7,0.5,0.35);g.mat('leaves','#7f9f5a',0);g.box(-0.6,0.5,-0.27,0.6,0.85,0.27)}
  else if(k==='boat'){const H=(z,w,y)=>[[-w,y,z],[w,y,z]];const st=[[-3.4,1.05,0.85],[-1.5,1.25,0.85],[1,1.2,0.95],[2.8,0.7,1.15],[3.9,0.03,1.35]];const kb=[[-3.4,0.7],[-1.5,0.85],[1,0.75],[2.8,0.35],[3.7,0.02]];g.mat('paint','#e6e3d8',0);for(let i=0;i<4;i++){const a=st[i],b=st[i+1],c=kb[i],d=kb[i+1];g.quad([c[1],-0.25,c[0]],[d[1],-0.1,d[0]],[b[1],b[2],b[0]],[a[1],a[2],a[0]]);g.quad([-d[1],-0.1,d[0]],[-c[1],-0.25,c[0]],[-a[1],a[2],a[0]],[-b[1],b[2],b[0]]);g.mat('planks','#b59a74',0);g.quad([-a[1],0.45,a[0]],[a[1],0.45,a[0]],[b[1],0.5,b[0]],[-b[1],0.5,b[0]],null,[0,1,0]);fixUp(g);g.mat('paint','#e6e3d8',0)}g.quad([-0.7,-0.25,-3.4],[0.7,-0.25,-3.4].map(v=>v),[1.05,0.85,-3.4],[-1.05,0.85,-3.4]);g.quad([0.7,-0.25,-3.4],[-0.7,-0.25,-3.4],[-1.05,0.85,-3.4],[1.05,0.85,-3.4]);g.mat('paint','#2f5b6e',0);g.beam([-1.1,0.88,-3.4],[-1.22,0.9,0.5],0.09);g.beam([1.1,0.88,-3.4],[1.22,0.9,0.5],0.09);g.mat('timber','#e9e5da',0);g.box(-0.75,0.5,-0.6,0.75,2.0,1.1);g.mat('plain','#ffffff',1,7,28,14,2);g.quad([-0.65,1.2,1.12],[0.65,1.2,1.12],[0.65,1.85,1.12],[-0.65,1.85,1.12],[0,0,1,0,1,1,0,1]);g.mat('paint','#5b6165',0);g.tube([0,2,0.2],[0,4.2,0.2],0.03,6)}
  else if(k==='umbrella'){g.mat('paint','#e9e6dc',0);g.tube([0,0,0],[0,2.2,0],0.025,6);const n=10;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU;g.mat('fabric',i%2?'#e9e3d2':'#b3483a',0);const A=[Math.cos(a)*1.25,1.9,Math.sin(a)*1.25],B=[Math.cos(b)*1.25,1.9,Math.sin(b)*1.25];g.tri3([0,2.35,0],B,A);g.tri3([0,2.33,0],A,B)}g.mat('fabric','#3e7f95',0);g.box(0.6,0.02,-0.9,1.3,0.05,0.9);g.mat('fabric','#d8b45a',0);g.box(-1.5,0.02,-0.8,-0.8,0.05,1)}
  else if(k==='skip'){g.mat('paint','#b58a2f',0);const q=[[-1.8,0.1,-0.8],[1.8,0.1,-0.8],[1.8,0.1,0.8],[-1.8,0.1,0.8]],t=[[-2.2,1.2,-0.9],[2.2,1.2,-0.9],[2.2,1.2,0.9],[-2.2,1.2,0.9]];for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(q[j],q[i],t[i],t[j]);g.quad(q[i],q[j],t[j],t[i])}g.mat('dirt','#a89a86',0);g.quad([-2,0.95,0.85],[2,0.95,0.85],[2,0.95,-0.85],[-2,0.95,-0.85])}
  else if(k==='rock'){g.mat('rock','#cfcabf',0);const n=9,m=6,P=(i,j)=>{const a=(i%n)/n*TAU,p=j/m*Math.PI;const x=Math.sin(p)*Math.cos(a),y=Math.cos(p),z=Math.sin(p)*Math.sin(a);const r=0.62+0.34*noise3(x*1.7+3,y*1.7,z*1.7)+(j===0||j===m?0:0);return[x*r*1.15,y*r*0.72+0.2,z*r]};for(let j=0;j<m;j++)for(let i=0;i<n;i++)g.quad(P(i+1,j+1),P(i,j+1),P(i,j),P(i+1,j))}
  else if(k==='reed'){g.mat('grass','#c3bd7a',0);const r=new RNG(3);for(let i=0;i<22;i++){const x=r.r(-0.7,0.7),z=r.r(-0.7,0.7),h=r.r(1,1.9),a=r.r(0,6),w=0.022,bx2=r.r(-0.25,0.25),bz=r.r(-0.25,0.25);const c=Math.cos(a)*w,s=Math.sin(a)*w;g.quad([x-c,0,z-s],[x+c,0,z+s],[x+bx2+c*0.3,h,z+bz+s*0.3],[x+bx2-c*0.3,h,z+bz-s*0.3]);g.quad([x+c,0,z+s],[x-c,0,z-s],[x+bx2-c*0.3,h,z+bz-s*0.3],[x+bx2+c*0.3,h,z+bz+s*0.3])}}
  else{g.mat('paint','#888888',0);g.box(-0.2,0,-0.2,0.2,0.5,0.2)}
  return g.geo()}
const CONTC=['#8e3b2d','#2e5872','#4c6b4a','#a87b36','#6d6f70','#7a2f3d','#2f7276','#b9b5a8'].map(h=>new THREE.Color(h));
const PCAP={hedge:1500,lamp:260,reed:900,rock:260,container:900,fence:420,bollard:120,bin:90,umbrella:220,pole:80};
let DOORM=null;
function initProps(){ST.props=[];const g0=new THREE.Color(1,1,1);PROPN.forEach((k,i)=>{if(!W.props.some(p=>p.k===i)){ST.props[i]=null;return}const m=new THREE.InstancedMesh(propGeo(k),worldMat,PCAP[k]||140);m.count=0;m.frustumCulled=false;m.castShadow=!['reed','bollard','bin','cone','hydrant'].includes(k);m.receiveShadow=true;m.setColorAt(0,g0);R.scene.add(m);ST.props[i]=m});
  const g=new GB(300);DOORM=[];const mk=(f)=>{g.reset();g.dist=15;f(g);const m=new THREE.InstancedMesh(g.geo(),worldMat,260);m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.setColorAt(0,g0);R.scene.add(m);DOORM.push(m)};
  // unit doors: 1 m wide, 1 m tall, hinge at x=0
  mk(g=>{g.mat('paint','#ffffff',0);g.box(0.01,0,-0.045,0.99,1,0);for(const [y0,y1] of[[0.08,0.4],[0.47,0.93]])for(const [x0,x1] of[[0.12,0.46],[0.54,0.88]]){g.box(x0,y0,0,x1,y1,0.012)}g.mat('paint','#d9c07a',0);g.box(0.87,0.45,0,0.92,0.5,0.06)});
  mk(g=>{g.mat('metal','#dfe2e0',0);g.box(0,0,-0.05,1,1,0);g.mat('paint','#2b2e30',0);g.box(0.84,0.42,0,0.92,0.52,0.05)});
  mk(g=>{g.mat('paint','#4b5358',0);for(const x of[0,0.485,0.95])g.box(x,0,-0.05,x+0.05,1,0);g.box(0,0,-0.05,1,0.05,0);g.box(0,0.95,-0.05,1,1,0);g.mat('plain','#ffffff',1,40,17,48,7);g.quad([0.05,0.05,-0.025],[0.95,0.05,-0.025],[0.95,0.95,-0.025],[0.05,0.95,-0.025],[0,0,1,0,1,1,0,1]);g.mat('paint','#cfd3d4',0);for(const x of[0.44,0.55])g.box(x,0.35,0,x+0.02,0.6,0.05)});
  mk(g=>{g.mat('paint','#ffffff',0);g.box(0,0,-0.05,0.12,1,0);g.box(0.88,0,-0.05,1,1,0);g.box(0,0,-0.05,1,0.18,0);g.box(0,0.92,-0.05,1,1,0);g.mat('plain','#ffffff',2,9,20,30,0);g.quad([0.12,0.18,-0.025],[0.88,0.18,-0.025],[0.88,0.92,-0.025],[0.12,0.92,-0.025],[0.05,0.05,0.95,0.05,0.95,0.95,0.05,0.95]);g.mat('paint','#d0c9b6',0);g.box(0.9,0.42,0,0.95,0.58,0.05)});
}
const _m4=new THREE.Matrix4(),_qt=new THREE.Quaternion(),_v3=new THREE.Vector3(),_s3=new THREE.Vector3(),_e3=new THREE.Euler(),_col=new THREE.Color();const YAX=new THREE.Vector3(0,1,0);
const DOORC=['#27463c','#5c2420','#22324a','#d8d2c2','#6b4a2c','#30302e','#7b8a80'].map(h=>new THREE.Color(h));
const _pq=[];
function refreshProps(x,z){const full=PROPN.map((_,i)=>0),scale=R.q.view/2500*0.5+0.5;
  const R0=900*scale;const c=64;for(let i=Math.floor((x-R0)/c);i<=Math.floor((x+R0)/c);i++)for(let j=Math.floor((z-R0)/c);j<=Math.floor((z+R0)/c);j++){const a=W.pGrid.m.get(W.pGrid.key(i,j));if(!a)continue;for(let n=0;n<a.length;n++){const p=W.props[a[n]];if(p.gone)continue;const k=p.k,m=ST.props[k],r=(PRANGE[PROPN[k]]||120)*scale;const d=dist2(p.x,p.z,x,z);if(d>r*r||full[k]>=m.instanceMatrix.count)continue;
      _qt.setFromAxisAngle(YAX,p.rot);const s=p.s;_m4.compose(_v3.set(p.x,p.y,p.z),_qt,_s3.set(PROPN[k]==='hedge'?1:s,s,PROPN[k]==='hedge'?Math.max(0.8,s*0.8):s));m.setMatrixAt(full[k],_m4);if(k===PROP.container)m.setColorAt(full[k],CONTC[p.c]);full[k]++}}
  for(let k=0;k<full.length;k++){const m=ST.props[k];if(!m)continue;m.count=full[k];m.visible=full[k]>0;m.instanceMatrix.needsUpdate=true;if(k===PROP.container)m.instanceColor.needsUpdate=true}
  // signal lenses follow the nearest junctions
  ST.sigs=[];for(const i of W.pGrid.query(x,z,150,_pq)){const p=W.props[i];if(p.k===PROP.signal)ST.sigs.push(p)}
  ST.doorsDirty=true}
function refreshDoors(){const n=[0,0,0,0];for(const c of ST.chunks.values()){if(!c.doors)continue;for(const b of c.doors){const D=b.door,k=D.style;const m=DOORM[k];if(n[k]>=260||dist2(D.x,D.z,R.cam.x,R.cam.z)>130*130)continue;const op=ST.doorOpen.get(b.id)||0;_qt.setFromAxisAngle(YAX,D.rot+(k===2?0:op*1.65));let ox=0,oz=0,sw=D.w;if(k===2&&op>0){ox=Math.cos(D.rot)*D.w*0.92*op;oz=-Math.sin(D.rot)*D.w*0.92*op}
      _m4.compose(_v3.set(D.x+ox,D.y,D.z+oz),_qt,_s3.set(sw,D.h,1));m.setMatrixAt(n[k],_m4);m.setColorAt(n[k],k===2||k===1?WHITE:DOORC[b.seed%DOORC.length]);n[k]++}}
  for(let k=0;k<4;k++){DOORM[k].count=n[k];DOORM[k].visible=n[k]>0;DOORM[k].instanceMatrix.needsUpdate=true;DOORM[k].instanceColor.needsUpdate=true}ST.doorsDirty=false}
const WHITE=new THREE.Color(1,1,1);
// ===== ROADS + NAV =====
const RING=[[330,-800],[980,-700],[1330,-330],[1255,120],[1240,560],[1130,735],[620,790],[330,905],[60,1080],[-330,1180],[-760,1170],[-1180,1150],[-1480,960],[-1500,520],[-1480,40],[-1400,-420],[-1330,-820],[-900,-930],[-300,-880]];
const LINKS=[ // class, from district, to district, via points; a pair marked B is a bridge
  ['main',0,2,[]],['main',0,1,[]],['main',0,3,[]],['main',0,5,[]],['main',0,4,[]],
  ['country',1,6,[]],['main',2,6,[]],['country',6,7,[]],['country',8,5,[]],['country',8,1,[[60,1420],[420,1250]]],
  ['country',5,10,[[-1590,160],'B',[-1712,190],[-1850,130]]],['country',8,9,[[-1100,1900],[-1520,1560],'B',[-1668,1520],[-1850,1540]]],
  ['country',9,10,[[-2950,1000],[-2900,350]]],['country',10,13,[[-2850,-900],[-2820,-1700],[-2450,-2480]]],['country',13,4,[]],['country',13,3,[]],
  ['country',4,11,[]],['country',11,12,[]],['country',11,2,[]],['country',12,2,[[2720,-1300],[2560,-500]]],['country',2,6,[[2560,300],[2700,900]]],
  ['track',11,11,[[1250,-1900],[1700,-1950]]],['track',13,13,[[-1150,-2650],[-1750,-2720]]],['country',4,13,[[-500,-2300],[-950,-2700]]],['country',4,12,[[300,-2350],[1150,-2350]]],
];
function buildRoads(rng){
  const nx=[],nz=[],E=[];const node=(x,z)=>{nx.push(x);nz.push(z);return nx.length-1};
  const edge=(a,b,cls,dist,bridge)=>E.push({a,b,cls,dist,bridge:bridge||0});
  const dn=CONFIG.districts.map(()=>[]);const ringPts=catmullLoop(RING,46);
  const ringD=(x,z)=>{let m=1e9;for(let i=0;i<ringPts.length;i++){const p=ringPts[i],q=ringPts[(i+1)%ringPts.length];m=Math.min(m,segDist(x,z,p[0],p[1],q[0],q[1]))}return m};
  // district grids
  for(const D of CONFIG.districts){const m=new Map(),c=Math.cos(D.ang),s=Math.sin(D.ang),ni=Math.ceil(D.r/D.gx)+1,nj=Math.ceil(D.r/D.gz)+1;const org=['fishing','mountain','marsh','villas'].includes(D.style)?0.2:D.style==='suburb'?0.12:0.05;
    const jx=[],jz=[];for(let i=-ni;i<=ni;i++)jx[i+ni]=rng.r(-0.16,0.16)*D.gx;for(let j=-nj;j<=nj;j++)jz[j+nj]=rng.r(-0.14,0.14)*D.gz;
    for(let i=-ni;i<=ni;i++)for(let j=-nj;j<=nj;j++){let u=i*D.gx+jx[i+ni],v=j*D.gz+jz[j+nj];u+=rng.r(-1,1)*org*D.gx;v+=rng.r(-1,1)*org*D.gz;if(D.style==='suburb')v+=Math.sin(u/130)*16;
      if((Math.abs(u/D.r)**2.6+Math.abs(v/D.r)**2.6)>1)continue;const x=D.x+u*c+v*s,z=D.z-u*s+v*c;
      const cd=coastAt(x,z);if(cd<(D.style==='port'||D.style==='brick'?38:46)||terrainH(x,z)<1.6)continue;if(x<-1300&&riverInfo(x,z)<60)continue;if(ringD(x,z)<44)continue;if(Math.abs(z-RUNWAY.z)<110&&Math.abs(x-RUNWAY.x)<680)continue;if(hyp(x-RESERVOIR.x,z-RESERVOIR.z)<RESERVOIR.r+60)continue;
      const id=node(x,z);m.set(i+','+j,id);dn[D.id].push(id)}
    const rural=['farm','marsh','mountain'].includes(D.style);const drop=rural?0.24:D.style==='port'?0.2:0.09;
    for(const [k,a] of m){const [i,j]=k.split(',').map(Number);for(const [di,dj] of[[1,0],[0,1]]){const b=m.get((i+di)+','+(j+dj));if(b===undefined)continue;const main=di?j===0:i===0;if(!main&&rng.chance(drop))continue;
      let wet=0;for(let t=0.2;t<1;t+=0.2)if(terrainH(lerp(nx[a],nx[b],t),lerp(nz[a],nz[b],t))<0.8)wet=1;if(wet)continue;
      edge(a,b,rural?(main?'country':'track'):main?'main':'street',D.id)}}}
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
    if(e.cls==='street'&&e.dist>=0&&['farm','marsh','mountain'].includes(CONFIG.districts[e.dist].style))e.cls='country'});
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
}
const CW=new Float32Array(GN*GN);
// ground height including roads, kerbs and bridge decks. y is where the asker stands, so people can pass under bridges
const _g={};
function groundH(x,z,y=1e9){
  let h=terrainH(x,z),road=-1e9,kind=0,bd=1e9;
  for(const ei of W.eGrid.at(x,z)){const e=W.edges[ei],c=CONFIG.roads[e.cls];const d=segDist(x,z,W.nx[e.a],W.nz[e.a],W.nx[e.b],W.nz[e.b],_g);const lim=c.hw+(c.walk||0);if(d>lim)continue;
    const ry=lerp(W.ny[e.a],W.ny[e.b],_g.t);if(e.bridge&&y<ry-2.2)continue;const on=d<=c.hw;
    if(on){if(kind!==1||d<bd){road=kind===1?Math.max(road,ry):ry;kind=1;bd=d}}else if(kind!==1){road=Math.max(road,ry+0.15);kind=2}}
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
function signalState(n,e){const E=W.edges[e],o=E.a===n?E.b:E.a;const a=Math.atan2(W.nz[o]-W.nz[n],W.nx[o]-W.nx[n]);const first=W.arms[n][0].ang;let k=Math.abs(wrapPi((a-first)*2))<Math.PI/2?0:1;const T=26,t=((R.t+n*7.3)%T);const p=t<T/2?0:1,q=t%(T/2);if(k!==p)return 0;return q<T/2-3.4?2:q<T/2-1.4?1:0}
// ===== RENDER =====
const PIPE={};
const FSV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function initRenderer(canvas){
  const r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,depth:true});
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.toneMapping=THREE.NoToneMapping;r.outputColorSpace=THREE.LinearSRGBColorSpace;r.info.autoReset=false;
  R.renderer=r;R.scene=new THREE.Scene();R.camera=new THREE.PerspectiveCamera(CONFIG.player.fov,1,CONFIG.render.near,9000);R.scene.fog=new THREE.Fog(0xffffff,1,2);R.cam=R.camera.position;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();BUS.emit('contextlost')});
}
function initPipe(){const q=R.q;const T=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o});
  PIPE.main=T({depthBuffer:true,samples:q===CONFIG.quality.low?0:4});PIPE.main.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);PIPE.main.depthTexture.minFilter=PIPE.main.depthTexture.magFilter=THREE.NearestFilter;
  PIPE.ao=T({type:THREE.UnsignedByteType});PIPE.bloom=[T(),T(),T(),T(),T()];
  PIPE.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);PIPE.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));PIPE.quad.frustumCulled=false;PIPE.sc=new THREE.Scene();PIPE.sc.add(PIPE.quad);
  const S=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:FSV,fragmentShader:f,depthTest:false,depthWrite:false});
  PIPE.mAO=S({tD:{value:null},uP:{value:new THREE.Vector4()},uRes:{value:new THREE.Vector2()},uNF:{value:new THREE.Vector2()}},/*glsl*/`
    varying vec2 vUv;uniform sampler2D tD;uniform vec4 uP;uniform vec2 uRes,uNF;
    float ld(vec2 u){float z=texture2D(tD,u).x;return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
    vec3 vp(vec2 u){float d=ld(u);return vec3((u*2.-1.)*uP.xy*d,-d);}
    void main(){vec3 p=vp(vUv);if(-p.z>160.){gl_FragColor=vec4(1.);return;}
      vec2 px=1./uRes;vec3 a=vp(vUv+vec2(px.x,0.)),b=vp(vUv-vec2(px.x,0.)),c=vp(vUv+vec2(0.,px.y)),d=vp(vUv-vec2(0.,px.y));
      vec3 dx=abs(a.z-p.z)<abs(b.z-p.z)?a-p:p-b,dy=abs(c.z-p.z)<abs(d.z-p.z)?c-p:p-d;vec3 n=normalize(cross(dx,dy));
      float rnd=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;float occ=0.;float rad=.75;
      for(int i=0;i<12;i++){float fi=float(i)+.5;float r=sqrt(fi/12.);float t=fi*2.39996+rnd;vec2 o=vec2(cos(t),sin(t))*r*rad/(-p.z)/uP.xy*.5;vec3 q=vp(vUv+o)-p;float l=dot(q,q);float h=max(dot(q,n)-.02-.0015*(-p.z),0.);occ+=h*max(0.,1.-l/(rad*rad*2.2))/(l+.02)*.62;}
      float ao=max(0.,1.-occ/12.*2.6);gl_FragColor=vec4(mix(ao,1.,smoothstep(70.,160.,-p.z)));}`);
  PIPE.mPre=S({tC:{value:null},uT:{value:1.1},uPx:{value:new THREE.Vector2()}},`varying vec2 vUv;uniform sampler2D tC;uniform float uT;uniform vec2 uPx;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 c=min(texture2D(tC,vUv+o*uPx).rgb,vec3(14.));float l=max(c.r,max(c.g,c.b));if(!(l>=0.&&l<=20.)){c=vec3(0.);l=0.;}float k=1./(1.+l);s+=c*max(0.,l-uT)/max(l,1e-4)*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`);
  PIPE.mDown=S({tC:{value:null},uPx:{value:new THREE.Vector2()}},`varying vec2 vUv;uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 s=texture2D(tC,vUv).rgb*4.;s+=texture2D(tC,vUv+uPx).rgb+texture2D(tC,vUv-uPx).rgb+texture2D(tC,vUv+vec2(uPx.x,-uPx.y)).rgb+texture2D(tC,vUv+vec2(-uPx.x,uPx.y)).rgb;gl_FragColor=vec4(s/8.,1.);}`);
  PIPE.mUp=S({tC:{value:null},uPx:{value:new THREE.Vector2()},uK:{value:1}},`varying vec2 vUv;uniform sampler2D tC;uniform vec2 uPx;uniform float uK;void main(){vec3 s=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);s+=texture2D(tC,vUv+vec2(float(x),float(y))*uPx).rgb*w;}gl_FragColor=vec4(s/16.*uK,1.);}`);PIPE.mUp.blending=THREE.AdditiveBlending;PIPE.mUp.transparent=true;
  PIPE.mOut=S({tC:{value:null},tA:{value:null},tB:{value:null},tD:{value:null},uDbgNaN:{value:0},uAOk:{value:0},uBk:{value:0},uPx:{value:new THREE.Vector2()},uExpo:U.uExpo,uHurt:{value:0},uStun:{value:0},uTime:U.uTime,uCB:{value:0},uFade:{value:0},uWetLens:{value:0}},`varying vec2 vUv;uniform sampler2D tC,tA,tB;uniform float uDbgNaN,uAOk,uBk,uHurt,uStun,uTime,uFade;uniform vec2 uPx;`+GL_TONE+`
    float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 u=vUv;vec3 c=texture2D(tC,u).rgb;if(!(c.r+c.g+c.b<1e6))c=vec3(uDbgNaN,0.,uDbgNaN);if(uAOk>.5){float a=0.;for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++)a+=texture2D(tA,u+(vec2(float(x),float(y))-.5)*uPx).r;a/=16.;float l=dot(c,vec3(.333));c*=mix(a,1.,smoothstep(.8,3.5,l)*.7);}
      if(uBk>0.)c+=texture2D(tB,u).rgb*uBk;c=toneAll(c);float v=length((u-.5)*vec2(1.05,1.));c*=1.-smoothstep(.45,.95,v)*.20;
      c=mix(c,vec3(.45,.02,.0)*c+vec3(.10,0.,0.),uHurt*smoothstep(.2,.8,v));c=mix(c,vec3(1.),uStun);c*=1.-uFade;c+=(hsh(u*913.+fract(uTime))-.5)/255.;gl_FragColor=vec4(c,1.);}`);
  resize()}
function resize(){if(!R.renderer||!PIPE.main)return;const w=Math.max(2,innerWidth),h=Math.max(2,innerHeight);R.w=w;R.h=h;const pr=Math.min(devicePixelRatio||1,R.q.dpr)*(R.dyn||1)*(R.shotScale||1);R.renderer.setPixelRatio(1);R.renderer.setSize(Math.round(w*pr),Math.round(h*pr),false);R.camera.aspect=w/h;R.camera.updateProjectionMatrix();
  const W0=Math.round(w*pr),H0=Math.round(h*pr);PIPE.main.setSize(W0,H0);PIPE.ao.setSize(W0>>1,H0>>1);let a=W0>>1,b=H0>>1;for(const t of PIPE.bloom){t.setSize(Math.max(2,a),Math.max(2,b));a>>=1;b>>=1}if(csm)csm.updateFrustums()}
function pass(m,t,clear=true){PIPE.quad.material=m;R.renderer.setRenderTarget(t);R.renderer.autoClear=clear;R.renderer.render(PIPE.sc,PIPE.cam);R.renderer.autoClear=true}
function renderFrame(){const r=R.renderer,q=R.q;r.info.reset();
  if(csm){csm.update();const f=R.frame;csm.lights.forEach((l,i)=>{l.shadow.autoUpdate=false;l.shadow.needsUpdate=R.forceShadow||i===0||(f%(i===1?2:4)===i%2)})}
  r.setRenderTarget(PIPE.main);r.clear();r.render(R.scene,R.camera);R.drawCalls=r.info.render.calls;R.tris=r.info.render.triangles;
  if(q.ao){const m=PIPE.mAO,p=R.camera;m.uniforms.tD.value=PIPE.main.depthTexture;const t=Math.tan(p.fov*Math.PI/360);m.uniforms.uP.value.set(t*p.aspect,t,0,0);m.uniforms.uRes.value.set(PIPE.ao.width,PIPE.ao.height);m.uniforms.uNF.value.set(p.near,p.far);pass(m,PIPE.ao)}
  if(q.bloom){const B=PIPE.bloom;PIPE.mPre.uniforms.tC.value=PIPE.main.texture;PIPE.mPre.uniforms.uPx.value.set(0.5/B[0].width,0.5/B[0].height);pass(PIPE.mPre,B[0]);for(let i=1;i<B.length;i++){PIPE.mDown.uniforms.tC.value=B[i-1].texture;PIPE.mDown.uniforms.uPx.value.set(0.5/B[i].width,0.5/B[i].height);pass(PIPE.mDown,B[i])}
    for(let i=B.length-1;i>0;i--){PIPE.mUp.uniforms.tC.value=B[i].texture;PIPE.mUp.uniforms.uPx.value.set(1/B[i].width,1/B[i].height);pass(PIPE.mUp,B[i-1],false)}}
  const o=PIPE.mOut.uniforms;o.tC.value=PIPE.main.texture;o.tA.value=PIPE.ao.texture;o.tB.value=PIPE.bloom[0].texture;o.uAOk.value=q.ao?1:0;o.uBk.value=q.bloom?0.055+0.05*U.uNight.value:0;o.uPx.value.set(1/PIPE.ao.width,1/PIPE.ao.height);pass(PIPE.mOut,null)}
function initShadows(){const q=R.q;csm=new CSM({maxFar:q===CONFIG.quality.high?380:q===CONFIG.quality.medium?190:110,cascades:q.cascades,mode:'custom',customSplitsCallback:(n,near,far,b)=>{const s=n===3?[0.06,0.26,1]:n===2?[0.16,1]:[1];for(const v of s)b.push(v)},parent:R.scene,shadowMapSize:q.shadow,lightDirection:new THREE.Vector3(-0.4,-0.7,-0.3).normalize(),camera:R.camera,lightMargin:260,shadowBias:-0.00018,lightNear:1,lightFar:1500,lightIntensity:3});csm.fade=false;csm.lights.forEach((l,i)=>{l.shadow.normalBias=[0.035,0.09,0.3][i]||0.05;l.shadow.radius=[2.2,1.6,1.2][i]||1.5})}
// pooled lights: brightest requests near the camera win
const LP={list:[],req:[]};
function initLights(){for(let i=0;i<R.q.lights;i++){const l=new THREE.PointLight(0xffffff,0,20,2);l.position.set(0,-999,0);R.scene.add(l);LP.list.push(l)}LP.spots=[];for(let i=0;i<2;i++){const s=new THREE.SpotLight(0xffffff,0,75,0.52,0.55,1.7);s.position.set(0,-999,0);R.scene.add(s,s.target);LP.spots.push(s)}}
function wantLight(x,y,z,r,g,b,power,range){const d=dist2(x,z,R.cam.x,R.cam.z);if(d>110*110)return;LP.req.push({x,y,z,r,g,b,power,range,s:power/(20+d)})}
function flushLights(){const q=LP.req;q.sort((a,b)=>b.s-a.s);for(let i=0;i<LP.list.length;i++){const l=LP.list[i],w=q[i];if(w){l.position.set(w.x,w.y,w.z);l.color.setRGB(w.r,w.g,w.b);l.intensity=w.power;l.distance=w.range}else l.intensity=0}q.length=0}

// ---- trees ----
const TR={near:[],far:null,mats:[]};
function leafTexture(kind){const s=256,C=document.createElement('canvas');C.width=C.height=s;const g=C.getContext('2d');const r=new RNG(50+kind);
  const cols=[['#4f6b2c','#5f7d34','#3f5a26','#6f8a3c'],['#6a8240','#7b9148','#587238','#8a9c50'],['#2c4a30','#355638','#24402a','#3f6340']][kind];
  if(kind<2){for(let i=0;i<(kind?95:120);i++){const a=r.f()*TAU,q=Math.sqrt(r.f())*s*0.43,x=s/2+Math.cos(a)*q,y=s/2+Math.sin(a)*q,l=r.r(13,24)*(kind?0.82:1);g.save();g.translate(x,y);g.rotate(r.f()*TAU);g.fillStyle=r.pick(cols);g.beginPath();g.moveTo(-l/2,0);g.quadraticCurveTo(0,-l*0.42,l/2,0);g.quadraticCurveTo(0,l*0.42,-l/2,0);g.fill();g.strokeStyle='rgba(20,30,8,.28)';g.lineWidth=1;g.beginPath();g.moveTo(-l/2,0);g.lineTo(l/2,0);g.stroke();g.restore()}}
  else{g.lineCap='round';g.strokeStyle='#4a3a28';g.lineWidth=4;g.beginPath();g.moveTo(s/2,s*0.98);g.lineTo(s/2,s*0.1);g.stroke();for(let i=0;i<26;i++){const y=s*(0.95-i*0.033),w=(s*0.44)*(1-i/30)*r.r(0.8,1.1);for(const d of[-1,1]){g.strokeStyle='#40331f';g.lineWidth=2;g.beginPath();g.moveTo(s/2,y);g.lineTo(s/2+d*w,y-w*0.28);g.stroke();for(let k=2;k<16;k++){const x=s/2+d*w*k/15,yy=y-w*0.28*k/15;g.strokeStyle=r.pick(cols);g.lineWidth=2.4;const l=r.r(8,15);g.beginPath();g.moveTo(x,yy);g.lineTo(x+d*l*0.6,yy+l*0.8);g.moveTo(x,yy);g.lineTo(x+d*l*0.7,yy-l*0.75);g.stroke()}}}}
  const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function treeGeometry(kind){ // trunk uses uv.x>2, leaves 0..1
  const P=[],N=[],UV=[],SW=[],I=[];const r=new RNG(100+kind*7);const v=(p,n,u,w,s)=>{P.push(...p);N.push(...n);UV.push(u,w);SW.push(s);return P.length/3-1};
  const limb=(a,b,r0,r1,seg,s0,s1)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1;const f=d.map(q=>q/l),t=Math.abs(f[1])>0.9?[1,0,0]:[0,1,0];let u=[f[1]*t[2]-f[2]*t[1],f[2]*t[0]-f[0]*t[2],f[0]*t[1]-f[1]*t[0]];const ul=Math.hypot(...u);u=u.map(q=>q/ul);const w=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];const i0=P.length/3;for(const [p,q,s,y] of[[a,r0,s0,0],[b,r1,s1,l]])for(let k=0;k<=seg;k++){const h=k/seg*TAU,n=[0,1,2].map(i=>u[i]*Math.cos(h)+w[i]*Math.sin(h));v([p[0]+n[0]*q,p[1]+n[1]*q,p[2]+n[2]*q],n,3+k/seg,y*0.5,s)}for(let k=0;k<seg;k++){const x=i0+k,y=x+seg+1;I.push(x,x+1,y,x+1,y+1,y)}};
  const card=(c,size,n,up,s,cen)=>{const a=r.f()*TAU;let ux=Math.cos(a),uz=Math.sin(a);const tilt=r.r(-0.7,0.7);const U1=[ux,0,uz],V1=[-uz*Math.sin(tilt),Math.cos(tilt),ux*Math.sin(tilt)];const q=(i,j)=>[0,1,2].map(k=>c[k]+U1[k]*i*size+V1[k]*j*size);const nn=p=>{const d=[p[0]-cen[0],(p[1]-cen[1])*1.1+0.25,p[2]-cen[2]],l=Math.hypot(...d)||1;return d.map(k=>k/l)};const c4=[q(-0.5,-0.5),q(0.5,-0.5),q(0.5,0.5),q(-0.5,0.5)];const i=v(c4[0],nn(c4[0]),0,0,s);v(c4[1],nn(c4[1]),1,0,s);v(c4[2],nn(c4[2]),1,1,s);v(c4[3],nn(c4[3]),0,1,s);I.push(i,i+1,i+2,i,i+2,i+3)};
  if(kind<2){const H=kind?10.5:8.6,tr=kind?0.2:0.27;let p=[0,-0.5,0];const top=[r.r(-0.3,0.3),H*0.42,r.r(-0.3,0.3)];limb([0,-0.5,0],[0,0.35,0],tr*1.7,tr*1.12,9,0,0);limb([0,0.35,0],top,tr*1.12,tr*0.72,9,0,0.1);const cen=[0,H*0.66,0],crown=kind?[2.3,3.9,2.3]:[3.4,2.9,3.4];const tips=[];const n=kind?7:8;
    for(let i=0;i<n;i++){const a=i/n*TAU+r.r(-0.3,0.3),y=H*r.r(0.5,0.82),q=r.r(0.55,0.8);const b=[Math.cos(a)*crown[0]*q,y,Math.sin(a)*crown[2]*q];const m=[top[0]*0.6+b[0]*0.42,(top[1]+y)/2-0.1,top[2]*0.6+b[2]*0.42];limb([top[0]*0.8,top[1]*r.r(0.75,1),top[2]*0.8],m,tr*0.42,tr*0.25,6,0.1,0.3);limb(m,b,tr*0.25,tr*0.08,5,0.3,0.7);tips.push(b,m);for(let k=0;k<2;k++){const e=[b[0]+r.r(-1,1),b[1]+r.r(0,1.3),b[2]+r.r(-1,1)];limb(m,e,tr*0.14,0.02,4,0.3,0.8);tips.push(e)}}
    limb(top,[0,H*0.86,0],tr*0.7,0.05,7,0.1,0.6);tips.push([0,H*0.88,0]);const cards=kind?130:165;for(let i=0;i<cards;i++){let c;if(i<tips.length*2){const t=tips[i%tips.length];c=[t[0]+r.r(-0.6,0.6),t[1]+r.r(-0.4,0.7),t[2]+r.r(-0.6,0.6)]}else{const a=r.f()*TAU,u=r.r(-0.75,1),q=Math.sqrt(1-u*u)*r.r(0.62,1);c=[Math.cos(a)*crown[0]*q,cen[1]+u*crown[1],Math.sin(a)*crown[2]*q];const lump=0.86+0.22*noise3(c[0]*0.6,c[1]*0.6,c[2]*0.6);c[0]*=lump;c[2]*=lump}card(c,r.r(1.5,2.3)*(kind?0.85:1),0,0,0.8,cen)}}
  else{const H=13;limb([0,-0.5,0],[0,H*0.95,0],0.27,0.03,8,0,0.5);for(let j=0;j<17;j++){const y=1.5+j*0.68,w=(1-j/18.5)*3.0+0.25,n=Math.max(4,Math.round(8-j*0.25));for(let i=0;i<n;i++){const a=i/n*TAU+j*0.9+r.r(-0.15,0.15),c=Math.cos(a),s=Math.sin(a),l=w*r.r(0.85,1.12);const A=[c*0.08,y,s*0.08],B=[c*l,y-l*0.24,s*l];const wd=l*0.5,px=-s*wd,pz=c*wd;const nn=[c*0.55,0.8,s*0.55];const i0=v([A[0]-px,A[1]-0.05,A[2]-pz],nn,0,0,0.2);v([A[0]+px,A[1]-0.05,A[2]+pz],nn,1,0,0.2);v([B[0]+px*0.8,B[1]-0.1,B[2]+pz*0.8],nn,1,1,0.8);v([B[0]-px*0.8,B[1]-0.1,B[2]-pz*0.8],nn,0,1,0.8);I.push(i0,i0+1,i0+2,i0,i0+2,i0+3)}}card([0,H*0.95,0],1.4,0,0,0.6,[0,H*0.8,0])}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setAttribute('aSway',new THREE.Float32BufferAttribute(SW,1));g.setIndex(I);return g}
const WINDV=/*glsl*/`{vec3 ip=vec3(0.);
#ifdef USE_INSTANCING
ip=instanceMatrix[3].xyz;
#endif
float w=length(uWind);float ph=dot(ip.xz,vec2(.13,.17));float sw=sin(uTime*1.1+ph)*.5+sin(uTime*2.3+ph*1.7+position.y)*.25;transformed.xz+=uWind/max(w,.1)*(sw+.45)*aSway*w*.014;transformed+=normal*sin(uTime*6.+position.x*7.+position.z*5.+ph)*aSway*step(uv.x,2.)*w*.0035;}`;
function initTrees(){TR.geo=[0,1,2].map(treeGeometry);TR.tex=[0,1,2].map(leafTexture);
  const near=R.q.treeNear;TR.cap=[near,near,near];
  TR.near=[0,1,2].map(k=>{const mat=lit(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:0.85}),{key:'tree',uniforms:{uLeaf:{value:TR.tex[k]}},vertHead:'attribute float aSway;uniform float uTime;uniform vec2 uWind;varying vec2 vTU;varying vec3 vWP;varying float vTint;',vert:'vTU=uv;\n#ifdef USE_INSTANCING\nvTint=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);\n#endif\n'+WINDV,
      fragHead:'uniform sampler2D uLeaf;varying vec2 vTU;varying float vTint;varying vec3 vWP;bool gBark;',replace:{'#include <map_fragment>':'gBark=vTU.x>2.;if(gBark){vec4 b=texture(uAlb,vec3(vec2(vTU.x*1.,vTU.y),14.));diffuseColor.rgb=toLin(b.rgb)*.95;}else{vec4 l=texture2D(uLeaf,vTU);if(l.a<.45)discard;diffuseColor.rgb=l.rgb*mix(vec3(.82,.88,.78),vec3(1.22,1.12,.92),vTint);}',
        '#include <normal_fragment_begin>':'#include <normal_fragment_begin>\nif(!gBark){normal=normalize(vNormal);}',
        '#include <aomap_fragment>':'if(!gBark){float tr=max(dot(normalize(vWP-cameraPosition),uSun),0.);totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*(pow(tr,4.)*.55+.10)*(1.-uNight)*(1.-uCloud*.6);vec4 lm=lampAt(vWP);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*lm.r*uNight*1.2;reflectedLight.indirectSpecular*=.3;}else reflectedLight.indirectDiffuse*=.6;',
        }});
    const m=new THREE.InstancedMesh(TR.geo[k],mat,near);m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});m.customDepthMaterial.onBeforeCompile=s=>{s.uniforms.uLeaf={value:TR.tex[k]};s.uniforms.uTime=U.uTime;s.uniforms.uWind=U.uWind;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aSway;uniform float uTime;uniform vec2 uWind;varying vec2 vTU;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTU=uv;'+WINDV);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uLeaf;varying vec2 vTU;').replace('#include <map_fragment>','if(vTU.x<2.&&texture2D(uLeaf,vTU).a<.45)discard;')};R.scene.add(m);return m});
  // impostors are photographed from the real trees
  const rt=new THREE.WebGLRenderTarget(1536,512,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-7,7,14,0,0.1,60);cam.position.set(0,0,30);const old=R.renderer.getClearColor(new THREE.Color()),oa=R.renderer.getClearAlpha();R.renderer.setClearColor(0x2c3a1c,0);R.renderer.setRenderTarget(rt);R.renderer.clear();
  for(let k=0;k<3;k++){const m=new THREE.Mesh(TR.geo[k],new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{t:{value:TR.tex[k]}},vertexShader:'varying vec2 v;varying vec3 n;varying vec3 p;void main(){v=uv;n=normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;varying vec3 n;varying vec3 p;uniform sampler2D t;void main(){vec4 c=vec4(.16,.13,.10,1.);if(v.x<2.){c=texture2D(t,v);if(c.a<.4)discard;c.rgb*=.62+.55*clamp(n.y*.5+.5+n.z*.15,0.,1.);}gl_FragColor=vec4(c.rgb,1.);}'}));sc.add(m);rt.viewport.set(k*512,0,512,512);R.renderer.setRenderTarget(rt);R.renderer.autoClear=false;R.renderer.render(sc,cam);sc.remove(m)}
  rt.viewport.set(0,0,1536,512);R.renderer.autoClear=true;R.renderer.setRenderTarget(null);R.renderer.setClearColor(old,oa);TR.imp=rt;
  const n=Math.min(R.q.trees,W.nTrees),g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-0.5,0,0,0.5,0,0,0.5,1,0,-0.5,1,0],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*4),b=new Float32Array(n);const st=W.nTrees/n;for(let i=0;i<n;i++){const t=Math.floor(i*st)*5;a[i*4]=W.trees[t];a[i*4+1]=W.trees[t+1];a[i*4+2]=W.trees[t+2];a[i*4+3]=W.trees[t+3];b[i]=W.trees[t+4]}
  g.setAttribute('aT',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('aK',new THREE.InstancedBufferAttribute(b,1));g.instanceCount=n;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),8000);U.uTreeNear={value:40};
  const fm=lit(new THREE.MeshStandardMaterial({roughness:0.95,side:THREE.DoubleSide}),{key:'treefar',ownWP:true,uniforms:{uImp:{value:rt.texture}},vertHead:'attribute vec4 aT;attribute float aK;uniform float uTreeNear;varying vec2 vTU;varying vec3 vWP;varying float vTint;varying vec2 vB;',
    vert:'vec3 cp=aT.xyz;vec2 vd=normalize(cameraPosition.xz-cp.xz);float dd=distance(cameraPosition.xz,cp.xz);float ks=step(uTreeNear,dd);vec2 rt=vec2(vd.y,-vd.x);float sz=14.*aT.w*ks;transformed=cp+vec3(rt.x,0.,rt.y)*position.x*sz+vec3(0.,position.y*sz,0.);vTU=vec2((uv.x+aK)/3.,uv.y);vB=uv;vWP=transformed;vTint=fract(sin(dot(cp.xz,vec2(12.98,78.23)))*4375.5);',
    replaceV:{'#include <defaultnormal_vertex>':'vec3 on=normalize(vec3((position.x)*1.6*normalize(cameraPosition.xz-aT.xz).y,.75,-(position.x)*1.6*normalize(cameraPosition.xz-aT.xz).x)+vec3(normalize(cameraPosition.xz-aT.xz).x,0.,normalize(cameraPosition.xz-aT.xz).y)*.55);vec3 transformedNormal=(viewMatrix*vec4(on,0.)).xyz;'},
    fragHead:'uniform sampler2D uImp;varying vec2 vTU;varying vec3 vWP;varying float vTint;varying vec2 vB;',replace:{'#include <map_fragment>':'vec4 l=texture2D(uImp,vTU);if(l.a<.36)discard;diffuseColor.rgb=l.rgb*mix(vec3(.80,.88,.76),vec3(1.24,1.12,.92),vTint)*mix(.6,1.1,vB.y);','#include <normal_fragment_begin>':'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;','#include <aomap_fragment>':'reflectedLight.indirectSpecular*=.2;'}});
  TR.far=new THREE.Mesh(g,fm);TR.far.frustumCulled=false;TR.far.receiveShadow=true;R.scene.add(TR.far)}
const _tq=[];
function refreshTrees(x,z){const cap=R.q.treeNear,L=[];let rad=64;for(;;){W.tGrid.query(x,z,rad,_tq);if(_tq.length>=cap*1.6||rad>420)break;rad*=1.6}for(const i of _tq){const t=i*5;L.push([dist2(W.trees[t],W.trees[t+2],x,z),t])}L.sort((a,b)=>a[0]-b[0]);const n=Math.min(cap,L.length);const c=[0,0,0];const st=W.nTrees/Math.min(R.q.trees,W.nTrees);
  for(let i=0;i<n;i++){const t=L[i][1],k=W.trees[t+4],s=W.trees[t+3];_qt.setFromAxisAngle(YAX,W.trees[t]*7.3);_m4.compose(_v3.set(W.trees[t],W.trees[t+1]-0.1,W.trees[t+2]),_qt,_s3.setScalar(s));TR.near[k].setMatrixAt(c[k]++,_m4)}
  for(let k=0;k<3;k++){TR.near[k].count=c[k];TR.near[k].visible=c[k]>0;TR.near[k].instanceMatrix.needsUpdate=true}U.uTreeNear.value=n<L.length?Math.sqrt(L[n][0]):Math.min(rad,n?Math.sqrt(L[n-1][0])+1:rad)}
// ---- grass: blades wrap around the camera, height comes from the terrain map ----
function initGrass(){const n=R.q.grass;if(!n)return;const g=new THREE.InstancedBufferGeometry();const P=[],UVs=[],I=[];for(let b=0;b<4;b++){const a=b*1.7,c=Math.cos(a),s=Math.sin(a),ox=(hash1(b*3)-0.5)*0.34,oz=(hash1(b*5+1)-0.5)*0.34,w=0.021;const i=P.length/3;for(const [x,y] of[[-w,0],[w,0],[w*0.7,0.55],[-w*0.7,0.55],[0,1]]){P.push(ox+x*c,y,oz+x*s);UVs.push(b,y)}I.push(i,i+1,i+2,i,i+2,i+3,i+3,i+2,i+4)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UVs,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setIndex(I);const o=new Float32Array(n*3);const r=new RNG(77);for(let i=0;i<n;i++){o[i*3]=r.f();o[i*3+1]=r.f();o[i*3+2]=r.f()}g.setAttribute('aO',new THREE.InstancedBufferAttribute(o,3));g.instanceCount=n;
  const m=lit(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:0.9}),{key:'grass',ownWP:true,uniforms:{uR:{value:R.q.grassR}},vertHead:/*glsl*/`attribute vec3 aO;uniform highp sampler2D uHeight;uniform sampler2D uSplat,uIsland;uniform float uR,uTime;uniform vec2 uWind;varying vec3 vWP;varying float vY,vT;
    float hAt(vec2 p){vec2 g=(p+4096.)/8.;ivec2 i=ivec2(floor(g));vec2 f=fract(g);float a=texelFetch(uHeight,i,0).r,b=texelFetch(uHeight,i+ivec2(1,0),0).r,c=texelFetch(uHeight,i+ivec2(0,1),0).r,d=texelFetch(uHeight,i+ivec2(1,1),0).r;return f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}
    float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float vno(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`,
    vert:/*glsl*/`vec2 cell=vec2(uR*2.);vec2 wp2=aO.xy*cell;wp2=cameraPosition.xz+mod(wp2-cameraPosition.xz,cell)-uR;vec2 suv=(wp2+4096.)/8192.;vec4 sp=texture2D(uSplat,suv);vec4 rd=texture2D(uIsland,suv);float h=hAt(wp2);float dist=distance(wp2,cameraPosition.xz);
      float k=(1.-smoothstep(.2,.5,sp.r))*(1.-smoothstep(.3,.6,sp.a))*(1.-step(.1,sp.g)*.85)*(1.-smoothstep(.05,.2,rd.r+rd.b+rd.g))*smoothstep(1.,.55,dist/uR)*step(.5,h)*smoothstep(400.,300.,h);float cl=vno(wp2*.35);k*=smoothstep(.18,.5,cl+aO.z*.35);
      float sz=(.16+.34*aO.z*cl)*k;float a=aO.z*40.;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xz*(1.+dist*.035);float wv=sin(uTime*1.8+wp2.x*.35+wp2.y*.28)*.5+.5;vec2 bend=uWind*.035*(wv+.4)*position.y*position.y;transformed=vec3(wp2.x+q.x*step(.02,k)+bend.x*sz*2.,h-.03+position.y*sz,wp2.y+q.y*step(.02,k)+bend.y*sz*2.);if(k<.03)transformed.y=-50.;vWP=transformed;vY=position.y;vT=cl*.6+aO.z*.4;`,
    fragHead:'varying vec3 vWP;varying float vY,vT;',replace:{'#include <map_fragment>':'diffuseColor.rgb=mix(vec3(.050,.075,.022),mix(vec3(.13,.17,.05),vec3(.27,.24,.11),vT*vT),vY)*1.15;','#include <normal_fragment_begin>':'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;','#include <aomap_fragment>':'reflectedLight.indirectSpecular*=.15;vec4 lm=lampAt(vWP);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*lm.r*uNight*2.;'}});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;R.scene.add(mesh);R.grass=mesh}
// ===== MATERIALS =====
// All surfaces are generated at load into two texture arrays:
//   albedo + roughness, and normal + occlusion + height. One shader draws every static thing on the island.
const LAYERS=['asphalt','paving','concrete','brick','render','stone','metal','rooftile','roofflat','timber','grass','dirt','sand','rock','bark','paint','fabric','planks','tile','field','leaves','plain'];
const LY={};LAYERS.forEach((k,i)=>LY[k]=i);
const LSIZE={asphalt:5,paving:2.4,concrete:4.2,brick:1.8,render:3.6,stone:2.6,metal:2.4,rooftile:2.4,roofflat:4,timber:2.2,grass:3.4,dirt:4,sand:4.4,rock:6,bark:1.2,paint:2,fabric:0.5,planks:2.2,tile:1.6,field:4.8,leaves:2.4,plain:2};
const WST={none:0,sash:1,wide:2,tall:3,house:4,arch:5,strip:6,curtain:7}; // window styles
const WRECT=[[0,0,0],[.44,.28,.82],[.64,.30,.84],[.48,.18,.86],[.42,.31,.80],[.5,.22,.82],[.88,.62,.84],[1,0,1]]; // width share, sill, head
const WBAY={none:4,sash:2.3,wide:3.1,tall:2.7,house:2.8,arch:3.3,strip:4.4,curtain:1.55};
let TEX=null;
function tileNoise(n,cells,oct,seed){ // tileable fbm field, 0..1
  const o=new Float32Array(n*n);let amp=0.5,tot=0;for(let k=0;k<oct;k++){const c=cells<<k;if(c>n/2)break;const g=new Float32Array(c*c);for(let i=0;i<c*c;i++)g[i]=hash1(i*7+seed*131+k*977);
    const s=c/n;for(let y=0;y<n;y++){const fy=y*s,y0=Math.floor(fy)%c,y1=(y0+1)%c;let v=fy-Math.floor(fy);v=v*v*(3-2*v);for(let x=0;x<n;x++){const fx=x*s,x0=Math.floor(fx)%c,x1=(x0+1)%c;let u=fx-Math.floor(fx);u=u*u*(3-2*u);const a=g[y0*c+x0],b=g[y0*c+x1],d=g[y1*c+x0],e=g[y1*c+x1];o[y*n+x]+=amp*(a+(b-a)*u+(d-a)*v+(a-b-d+e)*u*v)}}tot+=amp;amp*=0.55}
  for(let i=0;i<o.length;i++)o[i]/=tot;return o}
function tileWorley(n,cells,seed){ // tileable cell field: distance to edge
  const o=new Float32Array(n*n),id=new Float32Array(n*n);const px=[],pz=[];for(let i=0;i<cells*cells;i++){px.push(hash1(i*3+seed));pz.push(hash1(i*5+seed+77))}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const fx=x/n*cells,fy=y/n*cells,cx=Math.floor(fx),cy=Math.floor(fy);let a=9,b=9,w=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const k=((cy+j+cells)%cells)*cells+(cx+i+cells)%cells;const dx=cx+i+px[k]-fx,dy=cy+j+pz[k]-fy,d=Math.sqrt(dx*dx+dy*dy);if(d<a){b=a;a=d;w=k}else if(d<b)b=d}o[y*n+x]=b-a;id[y*n+x]=hash1(w*9+seed)}return{e:o,id}}
function* genTextures(n){
  const N=LAYERS.length,A=new Uint8Array(n*n*4*N),M=new Uint8Array(n*n*4*N);
  const f4=tileNoise(n,4,6,1),f8=tileNoise(n,8,5,2),f16=tileNoise(n,16,4,3),f64=tileNoise(n,64,2,4),f128=tileNoise(n,128,1,5),f2=tileNoise(n,2,6,6),str=new Float32Array(n*n);
  const w12=tileWorley(n,12,3),w5=tileWorley(n,5,8),w40=tileWorley(n,40,12);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)str[y*n+x]=f64[((y>>4)%n)*n+x];
  yield;
  const S=(f,x,y)=>f[((y%n+n)%n)*n+((x%n+n)%n)];
  const defs={ // returns [r,g,b (0..1 linear-ish sRGB), rough, height]
    asphalt:(x,y,i)=>{const s=f128[i],a=f4[i],crack=smooth(0.028,0.0,w5.e[i]+(f16[i]-0.5)*0.05)*smooth(0.45,0.62,f2[i]);const patch=smooth(0.60,0.615,f2[(i+n*37)%(n*n)]);let v=0.235+(a-0.5)*0.12+(s-0.5)*0.17+(f64[i]-0.5)*0.06-patch*0.055;v-=crack*0.12;const st=s>0.86?0.10:0;return[v+st,v+st,v*1.015+st,0.92-patch*0.06-(1-s)*0.05,0.5+(s-0.5)*0.5-crack*0.9]},
    paving:(x,y,i)=>{const cs=n/4,row=Math.floor(y/cs),ox=(x+(row%2)*cs/2),c=Math.floor(ox/cs)%4,u=(ox%cs)/cs,v=(y%cs)/cs,e=Math.min(u,1-u,v,1-v);const j=smooth(0.0,0.022,e),t=hash1(row*31+c*7+5);let g=0.56+(t-0.5)*0.09+(f8[i]-0.5)*0.12+(f128[i]-0.5)*0.05;g*=0.62+0.38*j;const gum=smooth(0.72,0.78,f16[(i*3)%(n*n)])*0.05;return[g-gum,g*0.985-gum,g*0.95-gum,0.86,j*0.8+(f64[i]-0.5)*0.12+t*0.06]},
    concrete:(x,y,i)=>{let g=0.62+(f4[i]-0.5)*0.2+(f16[i]-0.5)*0.08;const pit=f128[i]>0.9?0.10:0;const seam=Math.min(1,Math.abs((y/n*2%1)-0.5)*90);g-=pit+(1-Math.min(1,seam))*0.10;const st=smooth(0.55,0.8,str[i])*0.05;return[g-st,g*0.99-st,g*0.96-st,0.87,0.6-pit*2-(1-Math.min(1,seam))*0.4+(f16[i]-0.5)*0.1]},
    brick:(x,y,i)=>{const rows=24,cols=8,rh=n/rows,cw=n/cols,r=Math.floor(y/rh),ox=x+(r%2)*cw/2,c=Math.floor(ox/cw)%cols,u=(ox%cw),v=(y%rh);const m=Math.min(u,cw-u,v,rh-v)/(n/512);const j=smooth(0.9,2.4,m+(f64[i]-0.5)*1.1),t=hash1(r*53+c*17),t2=hash1(r*19+c*71+3);const b=0.80+(t-0.5)*0.30+(f16[i]-0.5)*0.20-(t2>0.93?0.22:0);const q=0.74+(f8[i]-0.5)*0.12;return[lerp(q,b,j),lerp(q*0.97,b*(0.98+t2*0.04),j),lerp(q*0.9,b*(0.97+t2*0.05),j),lerp(0.95,0.84,j),j*0.75+t*0.12+(f128[i]-0.5)*0.12]},
    render:(x,y,i)=>{let g=0.88+(f4[i]-0.5)*0.10+(f128[i]-0.5)*0.05;const cr=smooth(0.02,0,w5.e[i]+(f16[i]-0.5)*0.06)*smooth(0.66,0.74,f2[i])*0.2;return[g-cr,g-cr,g*0.985-cr,0.9,0.5+(f128[i]-0.5)*0.35+(f64[i]-0.5)*0.2-cr]},
    stone:(x,y,i)=>{const rows=5,rh=n/rows,r=Math.floor(y/rh),cols=3,cw=n/cols,ox=x+(r%2)*cw/2,c=Math.floor(ox/cw)%cols,u=ox%cw,v=y%rh,m=Math.min(u,cw-u,v,rh-v)/(n/512),j=smooth(1,4,m),t=hash1(r*13+c*29);const g=(0.84+(t-0.5)*0.12+(f8[i]-0.5)*0.16+(f64[i]-0.5)*0.05)*(0.66+0.34*j);return[g,g*0.985,g*0.955,0.8,j*0.8+(f16[i]-0.5)*0.12]},
    metal:(x,y,i)=>{const p=Math.sin(x/n*TAU*16);const h=0.5+0.5*clamp(p*1.6,-1,1);const rust=smooth(0.62,0.80,f4[i])*smooth(0.35,0.7,f16[i]);const g=0.80+(f8[i]-0.5)*0.08+(h-0.5)*0.05;return[lerp(g,0.46,rust*0.6),lerp(g,0.30,rust*0.6),lerp(g,0.2,rust*0.6),lerp(0.48,0.9,rust),h]},
    rooftile:(x,y,i)=>{const rows=10,cols=8,rh=n/rows,r=Math.floor(y/rh),v=(y%rh)/rh,cw=n/cols,ox=x+(r%2)*cw/2,c=Math.floor(ox/cw)%cols,u=(ox%cw)/cw,t=hash1(r*37+c*11);const e=Math.min(u,1-u);const h=(1-v)*0.75*smooth(0,0.05,e);let g=0.70+(t-0.5)*0.24+(f16[i]-0.5)*0.16;g*=0.6+0.4*smooth(0,0.12,1-v)*smooth(0,0.04,e);const mo=smooth(0.62,0.75,f8[i])*0.25;return[lerp(g,0.36,mo),lerp(g,0.40,mo),lerp(g,0.27,mo),0.88,h]},
    roofflat:(x,y,i)=>{const g=0.45+(f4[i]-0.5)*0.18+(f128[i]-0.5)*0.12;const s=Math.min(1,Math.abs((x/n*3%1)-0.5)*70);return[g*(0.8+0.2*s),g*(0.8+0.2*s),g*0.98*(0.8+0.2*s),0.94,0.5+(f128[i]-0.5)*0.4+(1-s)*0.3]},
    timber:(x,y,i)=>{const b=12,bh=n/b,r=Math.floor(y/bh),v=(y%bh)/bh,t=hash1(r*7+2);const gr=S(f64,(x>>4)+r*31,y*2);const g=(0.74+(t-0.5)*0.2+(gr-0.5)*0.30+(f8[i]-0.5)*0.1)*(0.55+0.45*smooth(0,0.09,v));return[g,g*0.96,g*0.9,0.86,smooth(0,0.09,v)*0.5+v*0.3+(gr-0.5)*0.2]},
    grass:(x,y,i)=>{const b=S(f128,x,(y>>1)),a=f4[i],c=f16[i];const g=0.30+(a-0.5)*0.14+(b-0.5)*0.22+(c-0.5)*0.08;const dry=smooth(0.52,0.78,f8[i]);return[lerp(g*0.82,g*1.12,dry),lerp(g*1.02,g*1.04,dry),lerp(g*0.42,g*0.62,dry),0.97,b*0.7+c*0.3]},
    dirt:(x,y,i)=>{const g=0.42+(f4[i]-0.5)*0.22+(f64[i]-0.5)*0.12;const p=w40.e[i]>0.5&&w40.id[i]>0.7?0.10:0;return[g*1.05+p,g*0.90+p,g*0.70+p,0.96,0.45+(f16[i]-0.5)*0.6+p*3]},
    sand:(x,y,i)=>{const rp=Math.sin((y/n*TAU*10)+(f4[i]-0.5)*9)*0.5+0.5;const g=0.76+(f8[i]-0.5)*0.08+(f128[i]-0.5)*0.07+rp*0.02;return[g,g*0.895,g*0.72,0.95,0.4+rp*0.25+(f128[i]-0.5)*0.1]},
    rock:(x,y,i)=>{const r=1-Math.abs(f4[i]-0.5)*2,c=smooth(0,0.09,w5.e[i]+(f16[i]-0.5)*0.12);const g=(0.36+r*0.16+(f16[i]-0.5)*0.22+(f64[i]-0.5)*0.08)*(0.7+0.3*c);const l=smooth(0.62,0.72,f8[i])*0.05;return[g*1.02+l,g*0.99+l,g*0.93,0.92,(f4[i]*0.7+f16[i]*0.5)*(0.6+0.4*c)]},
    bark:(x,y,i)=>{const w=S(f16,x*2,(y>>2));const v=smooth(0.3,0.7,w);const g=0.24+v*0.22+(f64[i]-0.5)*0.12;return[g*1.05,g*0.94,g*0.80,0.96,v]},
    paint:(x,y,i)=>{const sc=smooth(0.80,0.86,S(f128,(x>>3),y))*0.05;const ch=smooth(0.80,0.84,f16[i])*0.18;const g=0.93+(f4[i]-0.5)*0.06-sc;return[g-ch,g-ch,g-ch,0.44+(f8[i]-0.5)*0.16+ch,0.5-ch+(f64[i]-0.5)*0.03]},
    fabric:(x,y,i)=>{const p=n/64,a=Math.sin(x/p*TAU)*0.5+0.5,b=Math.sin(y/p*TAU)*0.5+0.5,k=((x/p|0)+(y/p|0))%2?a:b;const g=0.86+(k-0.5)*0.12+(f16[i]-0.5)*0.08;return[g,g,g,0.95,k]},
    planks:(x,y,i)=>{const b=9,bw=n/b,r=Math.floor(y/bw),v=(y%bw)/bw,off=hash1(r*5)*n,u=((x+off)%(n*0.75))/(n*0.75),t=hash1(r*11+Math.floor((x+off)/(n*0.75))*3);const gr=S(f128,(x>>4)+r*17,y);const e=Math.min(v*bw,(1-v)*bw,u*n*0.75)/(n/512);const j=smooth(0.3,1.8,e);const g=(0.62+(t-0.5)*0.2+(gr-0.5)*0.2)*(0.5+0.5*j);return[g*1.08,g*0.84,g*0.58,0.55+gr*0.12,j*0.6]},
    tile:(x,y,i)=>{const c=n/4,u=x%c,v=y%c,e=Math.min(u,c-u,v,c-v)/(n/512),j=smooth(1,2.6,e),t=hash1((x/c|0)*7+(y/c|0)*13);const g=lerp(0.6,0.88+(t-0.5)*0.05+(f4[i]-0.5)*0.05,j);return[g,g,g*0.98,lerp(0.9,0.28,j),j]},
    field:(x,y,i)=>{const p=Math.sin(x/n*TAU*7+(f16[i]-0.5)*1.2)*0.5+0.5;const g=0.5+(f64[i]-0.5)*0.25+(p-0.5)*0.22;return[g,g,g,0.97,p*0.8+f64[i]*0.2]},
    leaves:(x,y,i)=>{const c=w40.id[i],e=smooth(0.02,0.3,w40.e[i]);const g=0.34+c*0.2+(f16[i]-0.5)*0.14;return[g*(0.72+e*0.3),g*(0.92+e*0.2),g*0.44,0.85,e*0.7+c*0.3]},
    plain:(x,y,i)=>{const g=0.95+(f4[i]-0.5)*0.04;return[g,g,g,0.6,0.5+(f64[i]-0.5)*0.04]},
  };
  const NS={asphalt:1.3,paving:2.2,concrete:1.2,brick:2.6,render:1.0,stone:2.2,metal:5,rooftile:4,roofflat:1.2,timber:2.4,grass:2.2,dirt:2.4,sand:1.5,rock:5,bark:3.5,paint:0.5,fabric:0.9,planks:1.0,tile:1.3,field:4.5,leaves:3.6,plain:0.2};
  const H=new Float32Array(n*n);
  for(let l=0;l<N;l++){const k=LAYERS[l],f=defs[k],o=l*n*n*4;for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const c=f(x,y,i),p=o+i*4;A[p]=clamp01(c[0])*255;A[p+1]=clamp01(c[1])*255;A[p+2]=clamp01(c[2])*255;A[p+3]=clamp01(c[3])*255;H[i]=c[4]}
    const q=NS[k]*n/512;for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const p=o+i*4;const dx=(H[y*n+(x+1)%n]-H[y*n+(x+n-1)%n])*q,dy=(H[((y+1)%n)*n+x]-H[((y+n-1)%n)*n+x])*q,m=1/Math.sqrt(dx*dx+dy*dy+1);M[p]=(-dx*m*0.5+0.5)*255;M[p+1]=(-dy*m*0.5+0.5)*255;M[p+2]=clamp01(0.62+H[i]*0.5)*255;M[p+3]=clamp01(H[i])*255}
    yield}
  const mk=(d,srgb)=>{const t=new THREE.DataArrayTexture(d,n,n,N);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t};
  TEX={alb:mk(A,true),nrm:mk(M,false)};
}
// ---- shared uniforms ----
const U={
  uAlb:{value:null},uNrm:{value:null},uTime:{value:0},uNight:{value:0},uLit:{value:0},uWet:{value:0},uWind:{value:new THREE.Vector2(1,0.3)},
  uSun:{value:new THREE.Vector3(0.4,0.7,0.3)},uSunCol:{value:new THREE.Color(1,0.95,0.85)},uZen:{value:new THREE.Color(0.2,0.4,0.8)},uHor:{value:new THREE.Color(0.7,0.8,0.9)},uGlow:{value:new THREE.Color(1,0.6,0.3)},uGround:{value:new THREE.Color(0.2,0.2,0.18)},
  uFog:{value:0.0001},uCloud:{value:0.3},uStars:{value:0},uLampMap:{value:null},uPower:{value:new Float32Array(16).fill(1)},uSplat:{value:null},uIsland:{value:null},uHeight:{value:null},uFlash:{value:0},uSnowT:{value:0},uInside:{value:0},uHour:{value:12},uCrop:{value:0},
};
const GL_COMMON=/*glsl*/`
precision highp sampler2DArray;
uniform sampler2DArray uAlb,uNrm;uniform float uTime,uNight,uLit,uWet,uFog,uCloud,uStars,uFlash,uInside,uHour;uniform vec3 uSun,uSunCol,uZen,uHor,uGlow,uGround;uniform sampler2D uLampMap;uniform float uPower[16];uniform vec2 uWind;
float h11(float n){return fract(sin(n*12.9898)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1-3.3)*.15+vn(p*8.3+1.7)*.08;}
vec3 toLin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
vec3 skyBase(vec3 d){float y=clamp(d.y,0.,1.);float s=clamp(dot(d,uSun),0.,1.);
  float t=pow(1.-y,4.2);vec3 c=mix(uZen,uHor,t*.92+.03);
  float low=pow(1.-y,9.);c+=uGlow*(pow(s,5.)*.42*low+pow(s,28.)*.30+pow(s,240.)*.8*(1.-uCloud*.85));
  return c;}
vec3 skyHaze(vec3 d){d.y=max(d.y,0.02);return skyBase(normalize(d));}
vec3 aerial(vec3 col,vec3 wp){vec3 v=wp-cameraPosition;float l=length(v);float hf=exp(-max(0.,min(wp.y,cameraPosition.y))*.0035);float f=1.-exp(-pow(l*uFog*(.35+.65*hf)*1.25,1.15));return mix(col,skyHaze(v/max(l,.001)),clamp(f,0.,1.));}
vec4 lampAt(vec3 wp){return texture2D(uLampMap,(wp.xz+4096.)/8192.);}
`;
const GL_WORLD=/*glsl*/`
varying vec2 vUvM;varying vec3 vWP,vWN;flat varying vec4 vM,vW;
uniform float uLS[22];
vec3 gAlb;float gRough,gMetal,gAO;vec3 gEm;vec3 gNt;
void layerAt(float l,vec2 uv,out vec4 a,out vec4 n){a=texture(uAlb,vec3(uv,l));n=texture(uNrm,vec3(uv,l));a.rgb=toLin(a.rgb);}
// breaks up repetition with a second, larger, rotated copy
void layerMix(float l,vec2 m,out vec4 a,out vec4 n){vec2 uv=m/uLS[int(l)];layerAt(l,uv,a,n);}
struct Win{vec3 col;vec3 em;float rough,metal;};
vec3 roomRay(vec2 q,vec2 dim,float depth,vec3 d,float seed,float shop,float lit,out vec3 em){
  vec3 p=vec3(q*dim,0.);vec3 id=1./(abs(d)+1e-4);
  float tx=(d.x>0.?dim.x-p.x:p.x)*id.x,ty=(d.y>0.?dim.y-p.y:p.y)*id.y,tz=depth*id.z;float t=min(tz,min(tx,ty));vec3 h=p+d*t;h.z=abs(h.z);
  float a=h11(seed*3.1),b=h11(seed*7.7);vec3 wall=mix(vec3(.62,.56,.48),vec3(.50,.56,.58),a);wall=mix(wall,vec3(.66,.60,.42),step(.8,b));vec3 c;float fall=1.;
  if(t==tz){c=wall;vec2 r=h.xy/dim;
    if(shop>.5){float sh=step(.12,r.y)*step(r.y,.78);vec2 g=vec2(r.x*dim.x*3.2,r.y*dim.y*2.4);vec2 gi=floor(g),gf=fract(g);float it=h21(gi+seed);vec3 item=.5+.5*cos(6.28*(it*.7+h11(seed)*.5+vec3(0.,.12,.3)));item=mix(item,vec3(.72,.66,.56),.62)*(.55+.6*h21(gi+9.));float on=step(.08,gf.x)*step(gf.x,.9)*step(.12,gf.y)*step(gf.y,.35+.5*h21(gi+3.));c=mix(c,mix(vec3(.18,.13,.09),item,on),sh);}
    else{vec2 pc=vec2(.3+.4*a,.6);vec2 pd=abs(r-pc)/vec2(.16,.13);if(max(pd.x,pd.y)<1.)c=mix(vec3(.25,.2,.16),.45+.4*cos(6.28*(b+vec3(0.,.2,.4)+r.y)),step(max(pd.x,pd.y),.86));float so=step(r.y,.30)*step(abs(r.x-.5-.2*(b-.5)),.34);c=mix(c,mix(vec3(.30,.22,.18),vec3(.22,.28,.32),a),so);float dr=step(abs(r.x-.88),.09)*step(r.y,.74);c=mix(c,vec3(.36,.27,.2),dr*step(.5,b));}
  }else if(t==ty){c=d.y>0.?vec3(.78,.76,.72):mix(vec3(.32,.22,.14),vec3(.38,.36,.34),step(.5,a));if(d.y<0.&&shop<.5){vec2 rr=(h.xz-vec2(dim.x*.5,depth*.55))/vec2(dim.x*.3,depth*.26);if(max(abs(rr.x),abs(rr.y))<1.)c=mix(vec3(.4,.2,.17),vec3(.2,.27,.33),b);}
    if(d.y>0.&&shop>.5){float lp=step(abs(fract(h.x*.55)-.5),.12);c+=lp*3.*max(lit,.35);}}
  else c=wall*.86;
  fall=mix(1.,.30,clamp(h.z/depth,0.,1.));
  float lampd=length(h-vec3(dim.x*.5,dim.y*.86,depth*.5));float gl=1.15/(1.+lampd*lampd*.34);
  vec3 warm=mix(vec3(1.,.70,.40),vec3(.92,.95,1.),step(shop>.5?.25:.82,h11(seed*5.3)));
  em=c*warm*gl*lit*1.35;
  return c*fall*.11;}
Win windowAt(vec2 q,vec2 dim,float seed,vec3 V,float style,float shop,float dist){ // V: view direction in wall space, pointing into the building
  Win w;float power=uPower[int(clamp(dist,0.,15.))];
  float mullX=style==1.?.5:style==2.?.5:style==3.?.5:style==6.?.25:style==7.?1.:.5;
  vec2 e=min(q,1.-q)*dim;float fr=step(min(e.x,e.y),shop>.5?.05:.055);
  float mx=abs(fract(q.x/mullX+.5)-.5)*mullX*dim.x;if(style!=7.&&q.x>.06&&q.x<.94)fr=max(fr,step(mx,.022));
  if(style==1.||style==4.||style==5.)fr=max(fr,step(abs(q.y-.52)*dim.y,.028));
  if(shop>.5)fr=max(fr,step(abs(q.y-.80)*dim.y,.03));
  float r1=h11(seed*1.7+.3),r2=h11(seed*2.9+.7);
  float evening=uLit*(shop>.5?1.25:1.);float lit=step(r1,evening)*power*uNight+ (shop>.5?.32*power*(1.-uNight)*step(.02,evening+.3):0.);
  vec3 em;vec3 room=roomRay(q,dim+vec2(shop>.5?0.:.9,.7),shop>.5?6.5:4.2,V,seed,shop,lit,em);
  // curtains and blinds
  if(shop<.5){float cw=r2<.55?.10+.32*h11(seed*9.1):0.;float cu=step(q.x,cw)+step(1.-cw,q.x);if(r2>.80&&r2<.93)cu=step(1.-.25-.65*h11(seed*4.4),q.y);if(cu>.5){float fold=.78+.22*sin(q.x*dim.x*46.);vec3 cc=mix(vec3(.75,.71,.64),.45+.3*cos(6.28*(h11(seed*6.6)+vec3(0.,.25,.5))),.35)*fold;room=cc*.20*(1.-uNight*.9);em=cc*vec3(1.,.72,.44)*lit*.34;}}
  w.col=vec3(.17,.19,.20);w.rough=.05;w.metal=.88;w.em=em+room*(1.-uNight*.94)*uSunCol*1.25;
  vec3 frc=h11(floor(seed/7.)*3.3)>.45?vec3(.80,.79,.76):vec3(.10,.11,.12);
  if(style==7.)frc=vec3(.16,.17,.18);
  w.col=mix(w.col,frc,fr);w.metal*=1.-fr;w.rough=mix(w.rough,.5,fr);w.em*=1.-fr;
  return w;}
vec3 wallSpaceV(){vec3 N=normalize(vWN);vec3 T=normalize(cross(vec3(0,1,0),N));vec3 d=normalize(vWP-cameraPosition);return vec3(dot(d,T),d.y,abs(dot(d,N)));}
void surface(inout vec4 diffuse){
  float layer=floor(vM.x+.5),kind=floor(vM.y+.5),seed=vM.z,dist=vM.w;vec4 a,n;vec3 tint=diffuse.rgb;gEm=vec3(0.);gMetal=0.;gAO=1.;gNt=vec3(0,0,1);
  float up=vWN.y;vec4 lm=lampAt(vWP);float hg=vWP.y-lm.g;float fw=length(fwidth(vUvM));
  if(kind<.5||kind==8.||kind==10.||kind==9.){
    layerMix(layer,vUvM,a,n);gAlb=a.rgb*tint;gRough=a.a;gNt=n.xyz*2.-1.;gNt.z=sqrt(max(.05,1.-dot(gNt.xy,gNt.xy)));gAO=n.z;
    float big=fb(vWP.xz*.045+vWP.y*.06)*.55+fb(vWP.zx*.31)*.45;gAlb*=.80+.40*big;
    if(layer==15.||layer==6.)gMetal=layer==6.?.35:.12;
    if(kind==8.){ // road markings, uv = metres across from the centre, metres along
      float x=vUvM.x,y=vUvM.y,hw=vW.x*.1,t=vW.y,ax=abs(x);float aa=max(fwidth(x),.004);float wear=smoothstep(.22,.55,fb(vUvM*2.6))*.75+.25;float ln=0.;
      #define LN(c,w) (1.-smoothstep((w)*.5-aa*.5,(w)*.5+aa*.5,abs(ax-(c))))
      float dash=step(fract(y/6.),.5),dash2=step(fract(y/9.),.33);
      if(t==0.){ln=max(LN(hw-.35,.16),max(LN(hw-4.05,.12)*dash2,0.));ln=max(ln,LN(.75,.14));}
      else if(t==1.){ln=max(LN(.12,.10),LN(3.25,.10)*dash);ln=max(ln,LN(hw-.28,.10)*.8);}
      else if(t==2.){ln=LN(0.,.12)*dash;ln=max(ln,LN(hw-2.05,.08)*step(fract(y/3.),.5)*.0);}
      else if(t==3.){ln=max(LN(0.,.10)*dash2,LN(hw-.22,.09));}
      float seg=vW.z*4.;float en=vUvM.y; // stop bars are separate geometry
      gAlb=mix(gAlb,vec3(.62,.61,.56),ln*wear*.9);gRough=mix(gRough,.6,ln*.6);
      float tr=exp(-pow((ax-(t==0.?5.:t==1.?3.4:1.9)-.75)*2.6,2.))+exp(-pow((ax-(t==0.?5.:t==1.?3.4:1.9)+.75)*2.6,2.));gAlb*=1.-.13*min(tr,1.);
      float oil=smoothstep(.62,.8,fb(vUvM*vec2(.9,.22)+3.))*exp(-pow(ax-(t==2.?1.9:3.4),2.)*1.4);gAlb*=1.-.35*oil;
      if(t==4.){float gr=exp(-pow((ax-.95)*2.2,2.));gAlb=mix(gAlb,gAlb*vec3(.7,.95,.55),(1.-gr)*.35);}
    }else if(up<.5&&kind<.5){float dirt=smoothstep(1.4,0.,hg+(fb(vUvM*1.3)-.5)*1.4);gAlb*=mix(vec3(1.),vec3(.58,.54,.48),dirt*.65);float st=smoothstep(.52,.85,vn(vec2(vUvM.x*3.1,vUvM.y*.16)));gAlb*=1.-.16*st;gAO*=mix(.62,1.,smoothstep(0.,1.7,hg));}
    if(kind==10.){gAO*=.10;}
  }else if(kind==4.||kind==5.){ // whole wall with a window grid. uv counts bays and storeys
    vec2 dim=vec2(vW.x,vW.y)*.05;float st=vW.z;vec2 cell=floor(vUvM),f=fract(vUvM);vec3 V=wallSpaceV();
    vec2 m=vUvM*dim;layerMix(layer,m,a,n);vec3 wall=a.rgb*tint;float wr=a.a;vec3 nt=n.xyz*2.-1.;nt.z=sqrt(max(.05,1.-dot(nt.xy,nt.xy)));
    float big=fb(vWP.xz*.045+vWP.y*.06);wall*=.84+.32*big;float str=smoothstep(.5,.85,vn(vec2(m.x*2.6,m.y*.12)));wall*=1.-.17*str;
    vec4 rc=st==1.?vec4(.28,.28,.72,.82):st==2.?vec4(.18,.30,.82,.84):st==3.?vec4(.26,.18,.74,.86):st==4.?vec4(.29,.31,.71,.80):st==5.?vec4(.25,.22,.75,.82):st==6.?vec4(.06,.62,.94,.84):st==7.?vec4(0.,.0,1.,.80):vec4(2.);
    float s2=h21(cell+seed*.37)*251.;vec2 q=(f-rc.xy)/(rc.zw-rc.xy);bool in_=q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.;
    float lodk=smoothstep(.35,1.1,max(fwidth(vUvM.x),fwidth(vUvM.y)));
    vec3 col=wall;float rg=wr;vec3 em=vec3(0.);
    if(st==7.){vec3 sp=tint*.34;col=sp;rg=.25;nt=vec3(0,0,1);}
    if(in_){Win w=windowAt(q,(rc.zw-rc.xy)*dim,s2,V,st,0.,dist);col=w.col;rg=w.rough;em=w.em;nt=vec3((h11(s2)-.5)*.03,(h11(s2+4.)-.5)*.03,1.);gMetal=w.metal;
      vec2 e=q*(rc.zw-rc.xy)*dim;if(st!=7.){float sh=smoothstep(.0,.16,(1.-q.y)*(rc.w-rc.y)*dim.y);em*=.4+.6*sh;}}
    else if(st!=7.&&st>0.){vec2 dd=(vec2(f.x,f.y)-vec2(clamp(f.x,rc.x,rc.z),rc.y))*dim;if(dd.y<0.&&dd.y>-.10&&f.x>rc.x-.03&&f.x<rc.z+.03)col=mix(col,vec3(.55,.53,.5),.7);else if(dd.y<-.1&&dd.y>-.55&&f.x>rc.x-.02&&f.x<rc.z+.02)col*=.86;
      float lt=(f.y-rc.w)*dim.y;if(lt>0.&&lt<.16&&f.x>rc.x-.02&&f.x<rc.z+.02&&layer!=4.)col=mix(col,vec3(.5,.47,.42),.45);}
    if(st>0.){float cov=(rc.z-rc.x)*(rc.w-rc.y);vec3 avg=mix(wall,vec3(.10,.11,.12),cov);if(st==7.)avg=mix(tint*.45,vec3(.22,.25,.27),.5);gMetal=mix(gMetal,st==7.?.8:cov*.4,lodk);vec3 aem=vec3(1.,.74,.45)*.20*cov*uNight*clamp(uLit,0.,1.)*uPower[int(clamp(dist,0.,15.))];col=mix(col,avg,lodk);em=mix(em,aem*step(.35,h21(floor(cell*.5)+seed)),lodk);rg=mix(rg,mix(wr,.12,cov*1.2),lodk);nt=mix(nt,vec3(0,0,1),lodk);}
    gAlb=col;gRough=rg;gEm=em;gNt=nt;gAO=mix(.66,1.,smoothstep(0.,2.4,hg));
  }else if(kind==1.||kind==2.){
    vec2 dim=vec2(vW.x,vW.y)*.05;Win w=windowAt(vUvM,dim,seed+floor(vWP.y)*1.7,wallSpaceV(),vW.z,kind==2.?1.:0.,dist);gAlb=w.col;gRough=w.rough;gEm=w.em;gMetal=w.metal;gNt=vec3((h11(seed)-.5)*.02,0.,1.);
    float sh=smoothstep(0.,.22,(1.-vUvM.y)*dim.y);gEm*=.45+.55*sh;
  }else if(kind==3.){ // lamps and lit things. vW.x: 0 night only, 1 always
    float pw=uPower[int(clamp(dist,0.,15.))];gAlb=tint*.6;gRough=.4;gEm=tint*(vW.x>.5?1.:uNight)*pw*(vW.y*.1);
  }else if(kind==6.){vec4 s=texture2D(uSigns,vUvM);if(s.a<.4)discard;gAlb=toLin(s.rgb);gRough=.45;gEm=gAlb*vW.x*.1*uNight*uPower[int(clamp(dist,0.,15.))];gAlb*=tint;}
  else{gAlb=tint;gRough=.6;}
  if(kind!=10.){
    vec3 lampc=vec3(1.,.66,.34);float hf=smoothstep(9.,0.,hg)*(up<.4?.75:1.);gEm+=gAlb*lampc*lm.r*uNight*hf*4.6;
    if(uWet>.01){float puddle=up>.8&&(layer<3.)?smoothstep(.50,.66,fb(vWP.xz*.42)+.10*uWet):0.;float k=uWet*(up>.3?1.:.45);gAlb*=mix(1.,.62,k*step(2.,20.-layer));gRough=mix(gRough,gRough*.46,k);gRough=mix(gRough,.05,puddle*uWet);gNt=normalize(mix(gNt,vec3(0,0,1),puddle*uWet*.92));}
  }
  diffuse.rgb=gAlb;}
vec3 worldNormal(vec3 geo){vec3 N=normalize(vWN)*(gl_FrontFacing?1.:-1.);vec3 T,B;if(abs(N.y)>.7){T=vec3(1,0,0);B=vec3(0,0,1);}else{T=normalize(cross(vec3(0,1,0),N));B=cross(N,T);}
  float fade=1.;return normalize((viewMatrix*vec4(normalize(T*gNt.x*fade+B*gNt.y*fade+N*gNt.z),0.)).xyz);}
`;
let csm=null;const LITMATS=[];
// adds the sun cascades, shared uniforms and aerial haze to a standard material
function lit(mat,o={}){
  if(csm)csm.setupMaterial(mat);const base=mat.onBeforeCompile;
  mat.onBeforeCompile=(s,r)=>{base&&base.call(mat,s,r);Object.assign(s.uniforms,U,o.uniforms||{});
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GL_COMMON+(o.fragHead||'')).replace('#include <fog_fragment>',(o.preFog||'')+'gl_FragColor.rgb=aerial(gl_FragColor.rgb,vWP);').replace('#include <tonemapping_fragment>',(o.end||''));
    if(!/varying vec3 vWP/.test(o.fragHead||''))s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;');
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(o.vertHead||'')+(/varying vec3 vWP/.test(o.vertHead||'')?'':'\nvarying vec3 vWP;'));
    if(o.vert)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+o.vert);
    if(o.vertNormal)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+o.vertNormal);
    if(!o.ownWP)s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wpq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpq=instanceMatrix*wpq;\n#endif\nvWP=(modelMatrix*wpq).xyz;');
    for(const [k,v] of Object.entries(o.replace||{}))s.fragmentShader=s.fragmentShader.replace(k,v);
    for(const [k,v] of Object.entries(o.replaceV||{}))s.vertexShader=s.vertexShader.replace(k,v);
    if(o.tone===undefined&&R.directTone)s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor.rgb=toneAll(gl_FragColor.rgb);\n').replace('#include <common>','#include <common>\n'+GL_TONE);
  };
  mat.customProgramCacheKey=()=>(o.key||'lit')+(R.directTone?'T':'');mat.fog=true;LITMATS.push(mat);return mat}
const GL_TONE=/*glsl*/`
uniform float uExpo;
vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
vec3 toneAll(vec3 c){c*=uExpo/.6;c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=rrt(c);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;c=clamp(c,0.,1.);
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.06);c=mix(c,c*vec3(1.02,1.0,.97),smoothstep(.4,1.,l));c+=vec3(-.002,.0,.004)*(1.-l);
 return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
`;
U.uExpo={value:1};U.uSigns={value:null};U.uLS={value:LAYERS.map(k=>LSIZE[k])};
let MAT={};
const WORLD_OPTS={key:'world',
  vertHead:'attribute vec4 aM,aW;varying vec2 vUvM;varying vec3 vWP,vWN;flat varying vec4 vM,vW;',
  vert:'vUvM=uv;vM=aM;vW=aW;vec3 wnq=normal;\n#ifdef USE_INSTANCING\nwnq=mat3(instanceMatrix)*wnq;\n#endif\nvWN=normalize(mat3(modelMatrix)*wnq);',
  fragHead:'uniform sampler2D uSigns;\n'+GL_WORLD,
  replace:{
    '#include <map_fragment>':'','#include <color_fragment>':'#include <color_fragment>\nsurface(diffuseColor);',
    '#include <roughnessmap_fragment>':'float roughnessFactor=clamp(gRough,.04,1.);','#include <metalnessmap_fragment>':'float metalnessFactor=gMetal;',
    '#include <normal_fragment_maps>':'normal=worldNormal(normal);','#include <emissivemap_fragment>':'totalEmissiveRadiance+=gEm;',
    '#include <aomap_fragment>':'reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=mix(1.,gAO,.6);if(vM.y==10.){reflectedLight.indirectSpecular*=.3;reflectedLight.indirectDiffuse+=gAlb*mix(vec3(.30,.27,.23),vec3(.34,.30,.24),uNight)*uPower[int(clamp(vM.w,0.,15.))];}',
  }};
function makeWorldMaterial(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,...o});return lit(m,WORLD_OPTS)}

// ---- geometry builder shared by everything static ----
class GB{
  constructor(n=4096){this.cap=n;this.n=0;this.ni=0;this.p=new Float32Array(n*3);this.nr=new Int8Array(n*4);this.uv=new Float32Array(n*2);this.c=new Uint8Array(n*4);this.m=new Uint8Array(n*4);this.w=new Uint8Array(n*4);this.i=new Uint32Array(n*2);
    this.col=[255,255,255];this.lay=0;this.kind=0;this.seed=0;this.dist=15;this.wx=0;this.wy=0;this.wz=0;this.ox=0;this.oy=0;this.oz=0;this.cs=1;this.sn=0;this.stack=[]}
  grow(v,i){if(this.n+v>this.cap){this.cap=Math.max(this.cap*2,this.n+v);for(const k of['p','nr','uv','c','m','w']){const a=this[k],s=a.length/ (this._oc||a.length)|0;const per=k==='p'?3:k==='uv'?2:4;const b=new a.constructor(this.cap*per);b.set(a);this[k]=b}}if(this.ni+i>this.i.length){const b=new Uint32Array(Math.max(this.i.length*2,this.ni+i));b.set(this.i);this.i=b}}
  at(x,y,z,rot=0){this.ox=x;this.oy=y;this.oz=z;this.cs=Math.cos(rot);this.sn=Math.sin(rot);return this}
  mat(layer,col='#ffffff',kind=0,seed=0,wx=0,wy=0,wz=0){this.lay=typeof layer==='string'?LY[layer]:layer;this.kind=kind;this.seed=seed&255;this.wx=clamp(wx,0,255);this.wy=clamp(wy,0,255);this.wz=wz;const c=typeof col==='string'?hexRgb(col):col;this.col=c;return this}
  v(x,y,z,nx,ny,nz,u,v){const k=this.n++;const X=x*this.cs+z*this.sn,Z=-x*this.sn+z*this.cs;this.p[k*3]=X+this.ox;this.p[k*3+1]=y+this.oy;this.p[k*3+2]=Z+this.oz;const NX=nx*this.cs+nz*this.sn,NZ=-nx*this.sn+nz*this.cs;this.nr[k*4]=NX*127;this.nr[k*4+1]=ny*127;this.nr[k*4+2]=NZ*127;this.uv[k*2]=u;this.uv[k*2+1]=v;const c=this.col;this.c[k*4]=c[0];this.c[k*4+1]=c[1];this.c[k*4+2]=c[2];this.c[k*4+3]=255;this.m[k*4]=this.lay;this.m[k*4+1]=this.kind;this.m[k*4+2]=this.seed;this.m[k*4+3]=this.dist;this.w[k*4]=this.wx;this.w[k*4+1]=this.wy;this.w[k*4+2]=this.wz;return k}
  tri(a,b,c){this.i[this.ni++]=a;this.i[this.ni++]=b;this.i[this.ni++]=c}
  // four corners anticlockwise seen from the front
  quad(a,b,c,d,uv,n){this.grow(4,6);if(!n){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const l=Math.hypot(...n)||1;n=[n[0]/l,n[1]/l,n[2]/l]}
    const q=uv||autoUV(a,b,c,d,n);const i=this.v(a[0],a[1],a[2],n[0],n[1],n[2],q[0],q[1]);this.v(b[0],b[1],b[2],n[0],n[1],n[2],q[2],q[3]);this.v(c[0],c[1],c[2],n[0],n[1],n[2],q[4],q[5]);this.v(d[0],d[1],d[2],n[0],n[1],n[2],q[6],q[7]);this.tri(i,i+1,i+2);this.tri(i,i+2,i+3)}
  tri3(a,b,c,n){this.grow(3,3);if(!n){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const l=Math.hypot(...n)||1;n=[n[0]/l,n[1]/l,n[2]/l]}const q=autoUV(a,b,c,c,n);const i=this.v(...a,...n,q[0],q[1]);this.v(...b,...n,q[2],q[3]);this.v(...c,...n,q[4],q[5]);this.tri(i,i+1,i+2)}
  box(x0,y0,z0,x1,y1,z1,skip=''){const A=[x0,y0,z1],B=[x1,y0,z1],C=[x1,y1,z1],D=[x0,y1,z1],E=[x0,y0,z0],F=[x1,y0,z0],G=[x1,y1,z0],H=[x0,y1,z0];
    if(!skip.includes('f'))this.quad(A,B,C,D);if(!skip.includes('b'))this.quad(F,E,H,G);if(!skip.includes('r'))this.quad(B,F,G,C);if(!skip.includes('l'))this.quad(E,A,D,H);if(!skip.includes('t'))this.quad(D,C,G,H);if(!skip.includes('d'))this.quad(E,F,B,A);return this}
  // box between two points, for rails, struts and cables
  beam(a,b,w,h=w){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1,f=[dx/l,dy/l,dz/l];let r=Math.abs(f[1])>0.95?[1,0,0]:[f[2],0,-f[0]];const rl=Math.hypot(...r);r=r.map(v=>v/rl*w/2);const u=[f[1]*r[2]-f[2]*r[1],f[2]*r[0]-f[0]*r[2],f[0]*r[1]-f[1]*r[0]].map(v=>v/(w/2)*h/2);
    const P=(p,i,j)=>[p[0]+r[0]*i+u[0]*j,p[1]+r[1]*i+u[1]*j,p[2]+r[2]*i+u[2]*j];const s=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let k=0;k<4;k++){const p=s[k],q=s[(k+1)%4];this.quad(P(b,...p),P(b,...q),P(a,...q),P(a,...p))}this.quad(P(a,1,-1),P(a,-1,-1),P(a,-1,1),P(a,1,1));this.quad(P(b,-1,-1),P(b,1,-1),P(b,1,1),P(b,-1,1));return this}
  // lathe: profile is [radius,y] from bottom to top
  lathe(x,z,prof,seg=12,capTop=true){const m=prof.length;this.grow((seg+1)*m+seg+2,seg*m*6);const i0=this.n;for(let j=0;j<m;j++){const p=prof[j],a=prof[Math.max(0,j-1)],b=prof[Math.min(m-1,j+1)];let nr=b[1]-a[1],ny=a[0]-b[0];const l=Math.hypot(nr,ny)||1;nr/=l;ny/=l;for(let s=0;s<=seg;s++){const t=s/seg*TAU,c=Math.cos(t),q=Math.sin(t);this.v(x+c*p[0],p[1],z+q*p[0],c*nr,ny,q*nr,s/seg*TAU*Math.max(p[0],0.15),p[1])}}
    for(let j=0;j<m-1;j++)for(let s=0;s<seg;s++){const a=i0+j*(seg+1)+s,b=a+1,c=a+seg+1,d=c+1;this.tri(a,c,b);this.tri(b,c,d)}
    if(capTop&&prof[m-1][0]>0.001){const p=prof[m-1],k=this.v(x,p[1],z,0,1,0,x,z);const e=this.n;for(let s=0;s<=seg;s++){const t=s/seg*TAU;this.grow(1,3);this.v(x+Math.cos(t)*p[0],p[1],z+Math.sin(t)*p[0],0,1,0,x+Math.cos(t)*p[0],z+Math.sin(t)*p[0])}for(let s=0;s<seg;s++){this.grow(0,3);this.tri(k,e+s+1,e+s)}}return this}
  tube(a,b,r,seg=8,r2=r){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1,f=[dx/l,dy/l,dz/l];const t=Math.abs(f[1])>0.9?[1,0,0]:[0,1,0];let u=[f[1]*t[2]-f[2]*t[1],f[2]*t[0]-f[0]*t[2],f[0]*t[1]-f[1]*t[0]];const ul=Math.hypot(...u);u=u.map(v=>v/ul);const w=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];this.grow((seg+1)*2,seg*6);const i0=this.n;for(const [p,q,v] of[[a,r,0],[b,r2,l]])for(let s=0;s<=seg;s++){const h=s/seg*TAU,c=Math.cos(h),d=Math.sin(h),n=[u[0]*c+w[0]*d,u[1]*c+w[1]*d,u[2]*c+w[2]*d];this.v(p[0]+n[0]*q,p[1]+n[1]*q,p[2]+n[2]*q,...n,h*r,v)}for(let s=0;s<seg;s++){const p=i0+s,q=p+seg+1;this.tri(p,p+1,q);this.tri(p+1,q+1,q)}return this}
  geo(){const g=new THREE.BufferGeometry(),n=this.n;g.setAttribute('position',new THREE.BufferAttribute(this.p.slice(0,n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(this.nr.slice(0,n*4),4,true));g.setAttribute('uv',new THREE.BufferAttribute(this.uv.slice(0,n*2),2));g.setAttribute('color',new THREE.BufferAttribute(this.c.slice(0,n*4),4,true));g.setAttribute('aM',new THREE.BufferAttribute(this.m.slice(0,n*4),4));g.setAttribute('aW',new THREE.BufferAttribute(this.w.slice(0,n*4),4));g.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(this.i.subarray(0,this.ni)):this.i.slice(0,this.ni),1));return g}
  reset(){this.n=this.ni=0;this.at(0,0,0,0);return this}
}
function autoUV(a,b,c,d,n){if(Math.abs(n[1])>0.7)return[a[0],a[2],b[0],b[2],c[0],c[2],d[0],d[2]];const l=Math.hypot(n[0],n[2])||1,tx=n[2]/l,tz=-n[0]/l;const f=p=>p[0]*tx+p[2]*tz;const s=1/Math.max(0.35,Math.sqrt(1-n[1]*n[1]));return[f(a),a[1]*s,f(b),b[1]*s,f(c),c[1]*s,f(d),d[1]*s]}
const _hex=new Map();function hexRgb(h){let c=_hex.get(h);if(!c){const v=parseInt(h.slice(1),16);const L=x=>{x/=255;return Math.round(255*Math.pow(x,2.2)**(1/1))};c=[v>>16&255,v>>8&255,v&255];const gy=c[0]*0.3+c[1]*0.55+c[2]*0.15,sat=Math.max(...c)-Math.min(...c),ds=sat>45?0.26:0.06;c=c.map(q=>L(lerp(q,gy,ds)));_hex.set(h,c)}return c}

// ---- sign and decal atlas, drawn on a canvas ----
const SIGNS={};let signPlates=[];
const SHOPN=['Maple & Rye','Tolland Books','Harbour Bakes','Finch Hardware','The Copper Kettle','Brightwater','Osprey Outdoors','Larch & Co','Penny Row Grocer','Saltbox','Ferrow Dental','Moss Lane Florist','Quill Stationers','Gannet Fish Bar','Tideline Cafe','Eastgate Minimart','Northbank Pharmacy','Lantern Noodles','Bramble Deli','Kiln Pottery','Second Page','Redwing Bikes','The Anchor Rest','Pebble Shoes','Orchard Foods','Wick Laundry','Corner Larder','Juniper Hair','Beacon Phones','Slate Records','Marlow Tailors','Puffin Toys','Cedar Optics','Old Mill Bread','Fernway Vets','Compass Travel','Harrow Kebab','Blue Door Bar','Tern Antiques','Kestrel Mutual'];
function buildSigns(){const C=document.createElement('canvas');C.width=C.height=2048;const g=C.getContext('2d');g.clearRect(0,0,2048,2048);
  const put=(k,x,y,w,h)=>{SIGNS[k]=[x/2048,1-(y+h)/2048,(x+w)/2048,1-y/2048]};const F='"Segoe UI","Helvetica Neue",Arial,sans-serif';
  const pal=[['#1d3b33','#efe6d0'],['#7a2b25','#f3e6d2'],['#20324a','#f0ead9'],['#e9e2d0','#2b2b2b'],['#3a3a38','#e8c98a'],['#5a3b52','#f2e6ee'],['#2f5a63','#f4efe2'],['#c79a4a','#2a2018'],['#f2f0ea','#8a2f2a'],['#4a5a2f','#f1ecd8']];
  SHOPN.forEach((n,i)=>{const x=(i%4)*512,y=Math.floor(i/4)*76;const p=pal[i%pal.length];g.fillStyle=p[0];g.fillRect(x,y,512,76);g.strokeStyle=p[1];g.globalAlpha=0.35;g.strokeRect(x+6,y+6,500,64);g.globalAlpha=1;g.fillStyle=p[1];g.textAlign='center';g.textBaseline='middle';g.font=(i%3===0?'italic 600 ':'700 ')+'40px '+(i%2?'Georgia,serif':F);g.fillText(n,x+256,y+40,470);for(let k=0;k<50;k++){g.fillStyle='rgba(0,0,0,'+Math.random()*0.10+')';g.fillRect(x+Math.random()*512,y+Math.random()*76,Math.random()*30,2)}put('shop'+i,x,y,512,76)});
  let y=780;const big=(k,t,bg,fg,w=512,h=80,font='700 44px '+F)=>{if(big.x+w>2048){big.x=0;y+=big.h+2}g.fillStyle=bg;g.fillRect(big.x,y,w,h);g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(t,big.x+w/2,y+h/2+2,w-24);put(k,big.x,y,w,h);big.x+=w;big.h=h};big.x=0;big.h=80;
  big('hq','KESTREL ISLAND POLICE','#17325c','#ffffff',1024,96,'700 62px '+F);big('st1','POLICE','#17325c','#ffffff');big('hospital','KESTREL GENERAL HOSPITAL','#1c6a73','#ffffff',1024,96,'700 56px '+F);big('clinic','CLINIC','#1c6a73','#ffffff');big('fire','FIRE AND RESCUE','#8c2620','#ffffff');big('bank','FIRST KESTREL BANK','#24312c','#dcc890');big('school','SCHOOL','#35506b','#ffffff');big('hotel1','PROMENADE HOTEL','#f3efe6','#30414f');big('hotel2','THE SANDPIPER','#24414d','#efe6cf');big('hotel3','HARBOUR LIGHTS HOTEL','#40332b','#eecf96');big('market','MARKET HALL','#5a2a22','#f1e4c9');big('meridian','MERIDIAN','#10161a','#dfe8ea');big('council','COUNCIL HOUSE','#4a463c','#efe9d9');big('courthouse','ISLAND COURT','#4a463c','#efe9d9');big('terminal','LARKSPUR AIRPORT','#1c3644','#ffffff',1024,96,'700 60px '+F);big('ferry','FERRY TERMINAL','#1c3644','#ffffff');big('power','COPPER ROW POWER','#3b2a22','#e8c89a');big('plant','TERN FOODS','#e8e4da','#2d5a46');big('factory','HALYARD WORKS','#d9d5ca','#7a3327');big('port','KESTREL CONTAINER PORT','#1d3a52','#f0f0ea');big('motel','SKYLARK MOTEL','#7a2f2a','#f7ead0');
  y+=100;big.x=0;
  // livery and small marks
  g.fillStyle='#f3f5f6';g.fillRect(0,y,512,128);g.fillStyle='#12305e';g.font='800 74px '+F;g.textAlign='center';g.fillText('POLICE',256,y+68);put('polside',0,y,512,128);
  g.clearRect(512,y,256,256);crest(g,640,y+128,110);put('crest',512,y,256,256);
  g.fillStyle='#12305e';g.fillRect(768,y,512,96);g.fillStyle='#fff';g.font='800 72px '+F;g.fillText('POLICE',1024,y+52);put('polroof',768,y,512,96);
  const road=(k,x,draw)=>{g.save();g.translate(x+64,y+64);draw();g.restore();put(k,x,y,128,128)};
  road('speed30',1280,()=>disc(g,'30'));road('speed50',1408,()=>disc(g,'50'));road('speed110',1536,()=>disc(g,'110'));
  road('giveway',1664,()=>{g.beginPath();g.moveTo(-56,-46);g.lineTo(56,-46);g.lineTo(0,54);g.closePath();g.fillStyle='#fff';g.fill();g.lineWidth=13;g.strokeStyle='#b5251e';g.stroke()});
  road('bus',1792,()=>{g.fillStyle='#1c4f7c';g.fillRect(-54,-54,108,108);g.fillStyle='#fff';g.font='800 46px '+F;g.fillText('BUS',0,4)});
  road('parking',1920,()=>{g.fillStyle='#1c4f7c';g.fillRect(-54,-54,108,108);g.fillStyle='#fff';g.font='800 80px '+F;g.fillText('P',0,6)});
  y+=262;
  signPlates=[];for(let i=0;i<48;i++){const x=(i%12)*168,yy=y+Math.floor(i/12)*44;g.fillStyle='#f2f1ea';g.fillRect(x+2,yy+2,162,38);g.fillStyle='#1c2b45';g.fillRect(x+2,yy+2,16,38);g.fillStyle='#14161a';g.font='700 30px "Consolas","Courier New",monospace';const t=plateFor(i);g.fillText(t,x+92,yy+23,138);put('plate'+i,x+2,yy+2,162,38);signPlates.push(t)}
  y+=180;big.x=0;big('taxi','TAXI','#e9b93a','#1c1c1c',256,64,'800 44px '+F);big('ambulance','AMBULANCE','#e6d23c','#1f5a3c',512,80,'800 54px '+F);big('firetruck','FIRE','#f0e9dc','#8c1f1a',512,80,'800 60px '+F);big('busnum','4  HARBOUR','#14181a','#f0b64a',512,80,'700 50px '+F);
  y+=84;big.x=0;for(let i=0;i<4;i++)big('poster'+i,['HARVEST FAIR','RIDE THE COAST','MISSING: TABBY CAT','KESTREL FC SATURDAY'][i],['#a9772c','#2b6470','#e7e2d4','#23402f'][i],['#fff4d8','#eef6f4','#2a2a2a','#f3ecd4'][i],384,120,'700 34px Georgia,serif');
  const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;U.uSigns.value=t}
function plateFor(i){const r=new RNG(9000+i*17),L='ABCDEFGHJKLMNPRSTUVWXY';return'K'+L[r.i(0,L.length-1)]+r.i(10,99)+' '+L[r.i(0,L.length-1)]+L[r.i(0,L.length-1)]+L[r.i(0,L.length-1)]}
function disc(g,t){g.beginPath();g.arc(0,0,56,0,TAU);g.fillStyle='#fff';g.fill();g.lineWidth=13;g.strokeStyle='#b5251e';g.stroke();g.fillStyle='#17181a';g.font='800 '+(t.length>2?40:54)+'px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,3)}
function crest(g,x,y,r){g.save();g.translate(x,y);g.beginPath();g.moveTo(-r*0.8,-r*0.75);g.quadraticCurveTo(0,-r*1.05,r*0.8,-r*0.75);g.lineTo(r*0.8,r*0.1);g.quadraticCurveTo(r*0.65,r*0.8,0,r);g.quadraticCurveTo(-r*0.65,r*0.8,-r*0.8,r*0.1);g.closePath();g.fillStyle='#17325c';g.fill();g.lineWidth=r*0.07;g.strokeStyle='#d8c27a';g.stroke();
  g.fillStyle='#e9e4d2';g.beginPath();g.moveTo(0,r*0.35);g.quadraticCurveTo(-r*0.12,0,-r*0.68,-r*0.32);g.quadraticCurveTo(-r*0.2,-r*0.3,-r*0.06,-r*0.18);g.lineTo(0,-r*0.42);g.lineTo(r*0.06,-r*0.18);g.quadraticCurveTo(r*0.2,-r*0.3,r*0.68,-r*0.32);g.quadraticCurveTo(r*0.12,0,0,r*0.35);g.fill();g.strokeStyle='#d8c27a';g.lineWidth=r*0.05;for(const k of[0.52,0.66]){g.beginPath();g.moveTo(-r*0.4,r*k);g.quadraticCurveTo(-r*0.2,r*(k-0.09),0,r*k);g.quadraticCurveTo(r*0.2,r*(k+0.09),r*0.4,r*k);g.stroke()}g.restore()}
// ===== SKY + WEATHER =====
const SKY={env:null,pm:null,lastEnv:-1e9,flash:0};
// colours by sun height: [sin elevation, zenith, horizon, glow, sun colour, sun power, ground]
const SKYK=[
  [-0.30,[.0055,.0088,.020],[.018,.022,.036],[0,0,0],[.55,.68,1],.20,[.010,.011,.014]],
  [-0.12,[.012,.022,.062],[.060,.062,.095],[.10,.05,.03],[.55,.68,1],.10,[.012,.013,.018]],
  [-0.02,[.045,.082,.205],[.36,.26,.24],[1.0,.40,.13],[1,.45,.20],.02,[.05,.045,.045]],
  [0.07,[.095,.175,.40],[.62,.47,.36],[1.25,.62,.26],[1,.56,.28],1.7,[.11,.095,.08]],
  [0.25,[.105,.235,.56],[.56,.64,.70],[.80,.58,.36],[1,.80,.58],3.0,[.17,.155,.13]],
  [0.60,[.085,.225,.60],[.47,.64,.82],[.40,.37,.30],[1,.93,.83],3.7,[.20,.19,.16]],
  [1.00,[.070,.200,.58],[.44,.63,.84],[.32,.31,.27],[1,.95,.88],3.9,[.21,.20,.17]]];
const SKYFRAG=/*glsl*/`
${GL_COMMON}
varying vec3 vD;uniform float uEnv;
void main(){vec3 d=normalize(vD);
  if(d.y<0.&&uEnv>.5){gl_FragColor=vec4(mix(uGround*1.5,uHor*.6,exp(d.y*7.)),1.);return;}
  vec3 c=skyBase(d);float y=clamp(d.y,0.,1.);float s=clamp(dot(d,uSun),0.,1.);
  if(uEnv>.5){float g=dot(c,vec3(.33));c=mix(c,vec3(g)*vec3(1.05,1.,.93),.42);}
  // stars and moon
  if(uStars>.01){vec3 q=d*170.;vec3 i=floor(q);float h=fract(sin(dot(i,vec3(12.98,78.23,37.7)))*43758.5);float st=step(.9965,h)*smoothstep(.55,.0,length(fract(q)-.5));c+=st*uStars*vec3(.75,.82,1.)*(.35+.65*fract(h*91.))*smoothstep(.02,.25,y)*.9;}
  // clouds on a high plane
  float cov=uCloud;if(y>.012){vec2 p=d.xz/(y+.085)*1.15+uWind*uTime*.0016;float n=fb(p*.9)*.62+fb(p*2.7+5.)*.27+fb(p*7.9)*.11;float th=mix(.70,.27,cov);float den=smoothstep(th,th+.20,n);
    vec2 sd=normalize(uSun.xz+1e-4)*.16;float n2=fb((p+sd)*.9)*.62+fb((p+sd)*2.7+5.)*.27;float shade=clamp(.5+(n-n2)*2.6,0.,1.);float thick=smoothstep(th,th+.42,n);
    vec3 sunl=uSunCol*(.36+.30*shade)*(1.-cov*.55);vec3 amb=mix(uHor,uZen,.35)*(.95-.45*cov);vec3 cc=amb+sunl*(1.-.55*thick)+uGlow*pow(s,6.)*.5*(1.-thick*.6);cc*=mix(1.,.55,smoothstep(.75,1.,cov)*thick);cc=mix(cc,cc*.12+vec3(.014,.013,.014),uStars*.9);cc+=uFlash*vec3(.8,.85,1.)*thick;
    float fadeh=smoothstep(.012,.15,y);c=mix(c,cc,den*fadeh*.96);}
  // sun disc
  float disc=smoothstep(.99990,.99996,dot(d,uSun))*(1.-uStars);c+=uSunCol*disc*26.*(1.-smoothstep(.4,.9,cov));
  float md=smoothstep(.99985,.99990,dot(d,uSun))*uStars;c+=vec3(.75,.80,.88)*md*1.3;
  float hz=1.-exp(-uFog*6500./(y*9.+.35));c=mix(c,skyHaze(d),clamp(hz,0.,1.)*.9);
  gl_FragColor=vec4(c+uFlash*vec3(.16,.18,.24),1.);}`;
function initSky(){R.hemi=new THREE.HemisphereLight(0xffffff,0x888888,1);R.scene.add(R.hemi);
  const mk=e=>new THREE.ShaderMaterial({uniforms:{...U,uEnv:{value:e}},side:THREE.BackSide,depthWrite:false,depthTest:e<0.5,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*1000.,1.);gl_Position=p.xyww;}',fragmentShader:SKYFRAG});
  const g=new THREE.IcosahedronGeometry(1,3);SKY.mesh=new THREE.Mesh(g,mk(0));SKY.mesh.frustumCulled=false;SKY.mesh.renderOrder=5;R.scene.add(SKY.mesh);
  SKY.esc=new THREE.Scene();const em=new THREE.Mesh(g,mk(1));em.frustumCulled=false;SKY.esc.add(em);SKY.pm=new THREE.PMREMGenerator(R.renderer);
  // water
  const P=[],I=[];const rings=[0,2,4.5,8,13,20,30,44,64,92,130,185,260,370,520,740,1050,1500,2200,3300,5000,8600],seg=72;for(const r of rings)for(let s=0;s<seg;s++){const a=s/seg*TAU;P.push(Math.cos(a)*r,0,Math.sin(a)*r)}for(let j=0;j<rings.length-1;j++)for(let s=0;s<seg;s++){const a=j*seg+s,b=j*seg+(s+1)%seg,c=a+seg,d=b+seg;I.push(a,b,c,b,d,c)}
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));wg.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));wg.setIndex(I);
  const wm=MAT.water=lit(new THREE.MeshStandardMaterial({roughness:0.06,metalness:0,color:'#ffffff'}),{key:'water',vertHead:'uniform float uTime;uniform vec2 uWind;varying vec3 vWP;',vert:'{vec3 w0=(modelMatrix*vec4(position,1.)).xyz;float am=(.05+.012*length(uWind))*exp(-distance(w0,cameraPosition)*.004);transformed.y+=am*(sin(w0.x*.31+uTime*1.1)+sin(w0.z*.27-uTime*.9+w0.x*.12)*.8+sin((w0.x+w0.z)*.7+uTime*1.9)*.3);}',
    fragHead:/*glsl*/`varying vec3 vWP;uniform highp sampler2D uHeight;vec3 gWN;float gFoam;
      float hAt(vec2 p){vec2 g=clamp((p+4096.)/8.,vec2(0.),vec2(1023.));ivec2 i=ivec2(floor(g));vec2 f=fract(g);float a=texelFetch(uHeight,i,0).r,b=texelFetch(uHeight,i+ivec2(1,0),0).r,c=texelFetch(uHeight,i+ivec2(0,1),0).r,d=texelFetch(uHeight,i+ivec2(1,1),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
      vec2 wn(vec2 p,float t){float e=.08;float a=fb(p+vec2(t,t*.6)),b=fb(p+vec2(e,0.)+vec2(t,t*.6)),c=fb(p+vec2(0.,e)+vec2(t,t*.6));return vec2(a-b,a-c)/e;}
      vec3 water(){vec2 p=vWP.xz;float dist=distance(vWP,cameraPosition);float fr=max(abs(p.x),abs(p.y));float h=fr<4080.?hAt(p):-42.;float dep=max(vWP.y-h,0.);float ws=length(uWind);
        vec2 n=wn(p*.55,uTime*.16)*.10*exp(-dist*.012)+wn(p.yx*.11+3.,-uTime*.06)*.22*exp(-dist*.0022)+wn(p*.021,uTime*.012)*.16;n*=.55+ws*.085;gWN=normalize(vec3(n.x,1.,n.y));
        vec3 deep=vec3(.006,.030,.044),mid=vec3(.012,.085,.095),sand=vec3(.30,.26,.17);vec3 c=mix(mid,deep,1.-exp(-dep*.20));c=mix(sand*mix(vec3(1.),vec3(.35,.75,.72),1.-exp(-dep*1.1)),c,1.-exp(-dep*.62));
        float wv=sin(dep*5.2-uTime*1.15+fb(p*.06)*7.)*.5+.5;float edge=smoothstep(1.15,.0,dep);gFoam=edge*smoothstep(.52,.86,wv*.62+fb(p*1.9+uTime*.05)*.62)*.85+smoothstep(.16,.02,dep)*.5;gFoam+=smoothstep(.70,.80,fb(p*.10+uTime*.03)*.6+fb(p*.9)*.35+ws*.008-.03)*step(9.,ws)*.5*exp(-dist*.002);gFoam=clamp(gFoam,0.,1.);
        return mix(c,vec3(.74,.78,.78),gFoam);}`,
    replace:{'#include <map_fragment>':'diffuseColor.rgb=water();','#include <roughnessmap_fragment>':'float roughnessFactor=mix(.07+.05*smoothstep(50.,900.,distance(vWP,cameraPosition)),.8,gFoam);','#include <normal_fragment_maps>':'normal=normalize((viewMatrix*vec4(gWN,0.)).xyz);','#include <emissivemap_fragment>':'{vec4 lm=lampAt(vWP);totalEmissiveRadiance+=vec3(1.,.66,.34)*lm.r*uNight*.04;}'}});
  SKY.sea=new THREE.Mesh(wg,wm);SKY.sea.frustumCulled=false;SKY.sea.receiveShadow=true;R.scene.add(SKY.sea);
  const lake=new THREE.Mesh(new THREE.CircleGeometry(RESERVOIR.r+40,48).rotateX(-Math.PI/2),wm);lake.position.set(RESERVOIR.x,RESERVOIR.y,RESERVOIR.z);R.scene.add(lake);
  // upper river ribbon
  { const p=[],n=[],ix=[];const pts=[];for(let i=0;i<5;i++){const a=RIVER[i],b=RIVER[i+1];for(let t=0;t<1;t+=0.1){let z=lerp(a[1],b[1],t),x=lerp(a[0],b[0],t);x+=Math.sin((z-175)*0.0069043)*70*smooth(-1250,-500,z);pts.push([x,Math.max(lerp(a[2],b[2],t)+1.0,0.02),z])}}pts.forEach((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=hyp(dx,dz)||1;for(const s of[-19,19]){p.push(q[0]-dz/l*s,q[1],q[2]+dx/l*s);n.push(0,1,0)}if(i)ix.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)});const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g2.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g2.setIndex(ix);const m=new THREE.Mesh(g2,wm);m.material.side=THREE.DoubleSide;R.scene.add(m) }
  // rain
  { const n=R.q===CONFIG.quality.high?7000:2600,g3=new THREE.BufferGeometry(),a=new Float32Array(n*2*4);const r=new RNG(8);for(let i=0;i<n;i++){const x=r.f(),y=r.f(),z=r.f();for(let k=0;k<2;k++)a.set([x,y,z,k],(i*2+k)*4)}g3.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));g3.setAttribute('aR',new THREE.BufferAttribute(a,4));SKY.rain=new THREE.LineSegments(g3,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,uK:{value:0},uWind:U.uWind,uHor:U.uHor,uNight:U.uNight},vertexShader:'attribute vec4 aR;uniform float uTime;uniform vec2 uWind;varying float vA;void main(){vec3 b=vec3(34.,18.,34.);vec3 v=vec3(uWind.x*.45,-15.,uWind.y*.45);vec3 p=aR.xyz*b+v*uTime;p=cameraPosition+mod(p-cameraPosition,b)-b*.5;p-=normalize(v)*aR.w*.55;vA=(1.-aR.w)*smoothstep(17.,5.,length(p-cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float uK,uNight;uniform vec3 uHor;varying float vA;void main(){gl_FragColor=vec4(uHor*.8+vec3(.10,.10,.11)*(1.-uNight*.6),vA*uK*.42);}'}));SKY.rain.frustumCulled=false;SKY.rain.visible=false;R.scene.add(SKY.rain) }
}
const _sa=[new THREE.Color(),new THREE.Color(),new THREE.Color(),new THREE.Color(),new THREE.Color()];
function sunDir(h,o){const t=(h-6.1)/13.2*Math.PI;return o.set(Math.cos(t)*0.88,Math.sin(t)*0.86,0.42*Math.max(0.25,Math.sin(t))+0.12).normalize()}
function updateSky(dt){ // hour of day and weather to light
  const h=(S.time%DAY)/60;const s=U.uSun.value;sunDir(h,s);const el=s.y;let i=0;while(i<SKYK.length-2&&SKYK[i+1][0]<el)i++;const a=SKYK[i],b=SKYK[i+1],t=clamp01((el-a[0])/(b[0]-a[0]));const C=(k,o)=>o.setRGB(lerp(a[k][0],b[k][0],t),lerp(a[k][1],b[k][1],t),lerp(a[k][2],b[k][2],t));
  const wx=S.wx;const cl=wx.cloud,ov=smooth(0.45,1,cl);C(1,U.uZen.value);C(2,U.uHor.value);C(3,U.uGlow.value);C(6,U.uGround.value);C(4,U.uSunCol.value);let pw=lerp(a[5],b[5],t);
  const lum=(U.uHor.value.r+U.uHor.value.g+U.uHor.value.b)/3;_col.setRGB(lum*0.92,lum*0.98,lum*1.06);U.uHor.value.lerp(_col,ov*0.8).multiplyScalar(1-ov*0.38);_col.setRGB(lum*0.62,lum*0.70,lum*0.82);U.uZen.value.lerp(_col,ov*0.75).multiplyScalar(1-ov*0.30);U.uGlow.value.multiplyScalar(1-ov*0.8);U.uGround.value.multiplyScalar(1-ov*0.3);
  const night=smooth(0.07,-0.10,el);U.uNight.value=Math.max(night,ov*0.0);U.uStars.value=smooth(-0.04,-0.16,el)*(1-ov);
  const hr=h;U.uLit.value=hr>17?lerp(0.55,0.72,smooth(17,20,hr))*lerp(1,0.32,smooth(21.8,24,hr)):hr<5?lerp(0.23,0.10,smooth(0,3,hr)):lerp(0.12,0.45,smooth(5,7,hr))*smooth(9,7.5,hr);
  U.uCloud.value=cl;U.uFog.value=wx.fog*(1+0.6*smooth(0.3,0.0,el));U.uHour.value=h;
  const pwl=pw*(1-ov*0.86);if(csm){if(el>-0.05)csm.lightDirection.copy(s).negate();else{s.set(-0.35,0.75,0.45).normalize();csm.lightDirection.copy(s).negate()}for(const l of csm.lights){l.color.copy(U.uSunCol.value);l.intensity=pwl}}
  {const n=U.uNight.value,z=U.uZen.value,o=U.uHor.value,g=(o.r+o.g+o.b)/3;R.hemi.color.setRGB(lerp(o.r,g,.5),lerp(o.g,g,.5)*0.99,lerp(o.b,g,.5));R.hemi.groundColor.copy(U.uGround.value).multiplyScalar(1.5);R.hemi.groundColor.r*=1.12;R.hemi.intensity=lerp(1.25,1.9,n)*(1+ov*0.25)}
  U.uExpo.value=(R.expo||1)*lerp(0.80,1.75,smooth(0.12,-0.12,el))*(1+ov*0.22*(1-night));
  U.uSunCol.value.multiplyScalar(Math.min(1.1,0.25+pwl*0.26));
  SKY.flash=Math.max(0,SKY.flash-dt*3.2);U.uFlash.value=SKY.flash*(0.6+0.4*Math.sin(R.t*70));U.uWind.value.set(wx.wind*0.8,wx.wind*0.5);SKY.rain.visible=wx.rain>0.03&&!R.indoors;SKY.rain.material.uniforms.uK.value=wx.rain;
  if(Math.abs(S.time-SKY.lastEnv)>12||R.t-(SKY.envT||0)>40||SKY.dirty){SKY.lastEnv=S.time;SKY.envT=R.t;SKY.dirty=false;const old=SKY.env;SKY.env=SKY.pm.fromScene(SKY.esc,0,0.1,2000);R.scene.environment=SKY.env.texture;if(old)old.dispose()}
}
// ---- weather ----
function weatherTick(dtMin){const w=S.wx,T=CONFIG.weather[w.kind];const k=1-Math.exp(-dtMin/22);w.cloud+=(T.cloud-w.cloud)*k;w.rain+=(T.rain-w.rain)*k;w.fog+=(T.fog-w.fog)*k;w.wind+=(T.wind-w.wind)*k;w.wet=clamp01(w.wet+dtMin*(w.rain>0.15?w.rain*0.035:-0.006*(1+(w.kind==='heatwave'?2:0))));U.uWet.value=w.wet;
  w.left-=dtMin;if(w.left<=0){const r=simRng,ks=Object.keys(CONFIG.weather);const ws=ks.map(q=>q===w.kind?0:q==='storm'||q==='heatwave'?CONFIG.weather[q].w*(S.event?0:0.5):CONFIG.weather[q].w);setWeather(ks[r.weighted(ws)],r.r(180,620))}
  if(w.kind==='storm'&&w.rain>0.5&&Math.random()<dtMin*0.10&&S.settings&&!S.settings.lessFlash){SKY.flash=1;R.thunderAt=R.t+0.6+Math.random()*4}}
function setWeather(k,mins){const w=S.wx;if(w.kind!==k){w.kind=k;BUS.emit('weather',k)}w.left=mins}
const grip=()=>lerp(1,CONFIG.weather.rain.grip,S.wx.wet), sightK=()=>Math.min(CONFIG.weather[S.wx.kind].see,1)*(U.uNight.value>0.5?0.6:1);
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
export {CONFIG,W,R,S,GEN_STEPS,terrainH,groundH,route,nearNode,routeLen,RNG,hyp,navInit,coastAt};
export const ev=s=>eval(s);
