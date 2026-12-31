import {W,GEN_STEPS,CONFIG,S,setupWork,newPopulation,newEconomy,freshState,simInit,runSoak,ev} from './bundle.mjs';
for(const [,f] of GEN_STEPS.slice(0,4))f();setupWork();
const fresh=()=>{freshState(CONFIG.seed);newEconomy();newPopulation();simInit()};
const av=(r,k,a,b)=>{const q=r.slice(a,b);return(q.reduce((s,x)=>s+x[k],0)/q.length).toFixed(1)};
const T={base:()=>{const r=runSoak(60,{solve:.4});console.log('first5',av(r,'crimes',0,5),'(22) settled',av(r,'crimes',25,60),'(34-46) jobless',av(r,'jobless',30,60),'price',av(r,'price',30,60),'food',av(r,'food',30,60),'money',av(r,'money',30,60),'temper',av(r,'temper',30,60),'crew',av(r,'crew',30,60),'hungry',av(r,'hungry',30,60),'trust',r[59].trust,'shut',r[59].shut)},
 low:()=>{const r=runSoak(60,{solve:.15});console.log('solve15',av(r,'crimes',25,60),'(49-65)')},
 help:()=>{const r=runSoak(60,{solve:.65,help:1});console.log('solve65+help',av(r,'crimes',25,60),'(26-30)')},
 patrol:()=>{const r=runSoak(60,{solve:.4,patrol:.5});console.log('patrol.5',av(r,'crimes',25,60),'(24-33)')},
 storm:()=>{const r=runSoak(60,{solve:.4,storm:25});console.log('storm price max',Math.max(...r.slice(25,45).map(x=>x.price)),'(~12) food theft before',av(r,'food',15,25),'peak10',av(r,'food',29,39),'(~48) after',av(r,'food',50,60),'series',r.slice(25,48).map(x=>x.food).join(','),'price',r.slice(25,48).map(x=>x.price).join(' '),'stock',r.slice(25,40).map(x=>x.stock).join(' '))},
 fac:()=>{const r=runSoak(100,{solve:.4,factories:25,shut:38});console.log('factories jobless before',av(r,'jobless',15,25),'peak',Math.max(...r.slice(25,70).map(x=>x.jobless)),'(16) end',av(r,'jobless',90,100),'money before',av(r,'money',15,25),'during',av(r,'money',40,60),'end',av(r,'money',88,100))},
 long:()=>{const t=performance.now();const r=runSoak(120,{solve:.4,noEvents:false});console.log('120 days ms',Math.round(performance.now()-t),'price',r.filter((_,i)=>i%12===11).map(x=>x.price).join(' '),'stock',r.filter((_,i)=>i%12===11).map(x=>x.stock).join(' '),'crimes',r.filter((_,i)=>i%12===11).map(x=>x.crimes).join(' '),'jobless',r.filter((_,i)=>i%12===11).map(x=>x.jobless).join(' '))}};
for(const k of process.argv.slice(2)){fresh();if(process.argv[2]===k&&k==='base'){const P=ev('P');let c=0,o=0,j=0;for(let i=0;i<P.n;i++){if(P.age[i]<18)c++;if(P.age[i]>=65)o++;if(P.work[i]>=0)j++}console.log('children',c,'old',o,'jobs',j,'sites',BIZn())}T[k]()}
function BIZn(){return ev('BIZ.length')}
