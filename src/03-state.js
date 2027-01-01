// ===== STATE =====
// S is everything that is saved. R is what only matters while running.
const S={};
const R={t:0,dt:0,frame:0,live:false};
function freshState(seed){
  Object.assign(S,{v:CONFIG.save.version,seed,rng:seed*31+7,time:DAY+CONFIG.time.startHour*60,played:0,
    wx:{kind:'clear',cloud:0.2,rain:0,fog:0.0001,wind:3,wet:0,left:360},event:null,eventAt:DAY*3.4,
    log:[],logId:1,crimes:[],crimeId:1,cases:[],caseId:1,news:[],hist:[],calls:[],
    pl:{x:0,y:0,z:0,yaw:0,hp:100,vest:50,stam:100,food:82,energy:88,stress:10,money:240,bank:900,duty:1,tool:'cuffs',ammo:{},rating:CONFIG.rating.start,handled:0,rank:0,kinds:{},cases:0,home:-1,car:-1,partner:1,outfit:'uniform',friends:{},ia:{open:null,strikes:0,suspendedUntil:0},stats:{arrests:0,helped:0,calls:0,force:0,saved:0,dist:0},notes:[],tut:0},
    force:{patrol:new Array(14).fill(CONFIG.crime.patrolAvg),training:1,kit:1,community:1,policy:'balanced',priorities:{},budget:CONFIG.force.budgetDay*3,extra:new Array(14).fill(0),officers:[]},
    crews:[],cell:null,cellAt:0,power:new Array(14).fill(1),powerBack:0,closedPort:0,story:null});
  simRng=new RNG(S.rng)}
let simRng=new RNG(1);
const day=()=>Math.floor(S.time/DAY), hour=()=>(S.time%DAY)/60;
// the simulation log. every entry can name the entry that caused it, which is what The Thread follows
function logEv(k,o={}){const e={id:S.logId++,t:Math.round(S.time),k,...o};S.log.push(e);LOGMAP.set(e.id,e);return e.id}
const LOGMAP=new Map();
const logGet=id=>LOGMAP.get(id)||null;
function pruneLog(){const keep=new Set();const mark=id=>{while(id&&!keep.has(id)){keep.add(id);id=logGet(id)?.par}};const cut=S.time-DAY*30;for(const e of S.log)if(e.t>cut)mark(e.id);for(const c of S.cases)mark(c.ev);if(P&&P.ev)for(let i=0;i<P.n;i++)if(P.ev[i])mark(P.ev[i]);S.log=S.log.filter(e=>{if(keep.has(e.id))return true;LOGMAP.delete(e.id);return false})}
