import {W,GEN_STEPS,CONFIG,S,setupWork,newPopulation,newEconomy,freshState,simInit,runSoak,ev} from './bundle.mjs';
for(const [,f] of GEN_STEPS.slice(0,4))f();setupWork();freshState(CONFIG.seed);newEconomy();newPopulation();simInit();
const P=ev('P');const q=(f,k)=>{const a=[];for(let i=0;i<P.n;i++)if(f(i))a.push(P[k][i]);a.sort((x,y)=>x-y);return a.length+': '+[0.05,.25,.5,.75,.95].map(t=>a[Math.floor(a.length*t)]?.toFixed(0)).join(' ')};
const un=i=>P.age[i]>=18&&P.age[i]<65&&P.work[i]<0&&P.st[i]!==5,wk=i=>P.work[i]>=0,old=i=>P.age[i]>=65;
for(const n of [25,6,5]){runSoak(n,n===6?{storm:0}:{});console.log('day',S.time/1440|0,'price',S.food.price.toFixed(1),'unemp money',q(un,'money'),'debt',q(un,'debt'),'hunger',q(un,'hunger'));console.log('  worker money',q(wk,'money'),'hunger',q(wk,'hunger'),'| old',q(old,'money'),'| nerve crew',q(i=>P.crew[i]>=0,'nerve'),'grudge>5',q(i=>P.grudge[i]>5,'grudge'),'jail',q(i=>P.st[i]===5,'age').split(':')[0])}
