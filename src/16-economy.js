// ===== ECONOMY =====
const payroll=(b,n)=>n*CONFIG.pop.wage*CONFIG.sectors[b.s].wage*1.02;
function newEconomy(){S.food={stock:CONFIG.food.demand*CONFIG.food.targetDays,price:CONFIG.pop.mealPrice,eaten:0,takings:0,bank:CONFIG.pop.foodBankMeals,made:0,need:CONFIG.food.demand,cut:0,ev:0,transit:0};S.goods={};for(const k in CONFIG.goods){const g=CONFIG.goods[k];S.goods[k]={stock:g.use*4,price:g.base}}S.shock={farm:1,boat:1,import:1,factory:1,port:1,shop:1,ev:0,until:0}}
function openShare(k){let a=0,n=0;for(const b of BIZ)if(b.k===k){a+=S.biz[b.id].open?S.biz[b.id].n/b.staff:0;n++}return n?a/n:1}
function wages(){ // daily pay, tax, rent and support
  const C=CONFIG.pop,util=C.utilities*(S.goods.power.price/CONFIG.goods.power.base+S.goods.fuel.price/CONFIG.goods.fuel.base)/2;let tax=0;for(let i=0;i<P.n;i++){const a=P.age[i];if(a<18)continue;if(!isFree(i)){P.debt[i]=Math.max(0,P.debt[i]-4);continue}let pay=0;const w=P.work[i];
    if(w>=0){pay=C.wage*CONFIG.sectors[BIZ[w].s].wage*P.wageF[i];const t=pay*C.tax;tax+=t;pay-=t}else pay=a>=65?C.pension:C.dole;
    for(let c=0;c<4;c++){const k=P.rel[i*8+c];if(k>=0&&P.fam[k]===P.fam[i]&&P.age[k]<18&&k>i){let first=true;for(let d=0;d<c;d++);for(let e=0;e<4;e++){const o=P.rel[k*8+e];if(o>=0&&o<i&&P.fam[o]===P.fam[i]&&P.age[o]>=18)first=false}if(first)pay+=C.childSupport}}
    P.money[i]+=pay;P.money[i]=Math.max(0,P.money[i]-util);if(P.money[i]>=C.rent)P.money[i]-=C.rent;else{P.debt[i]+=C.rent-P.money[i]*0;}
    if(P.debt[i]>0&&P.money[i]>90){const q=Math.min(P.debt[i],(P.money[i]-90)*0.35);P.debt[i]-=q;P.money[i]-=q}
    if(simRng.chance(C.billChance)){const b=simRng.r(C.billMin,C.billMax);if(P.money[i]>=b)P.money[i]-=b;else{P.debt[i]+=b-P.money[i];P.money[i]=0;P.ev[i]=logEv('bill',{who:i,amt:Math.round(b)})}}
    if(P.debt[i]>C.debtCap)P.debt[i]=C.debtReset;
    const keep=w<0&&a<65?C.spendAboveJobless:C.spendAbove;if(P.money[i]>keep){const sp=(P.money[i]-keep)*C.spendRate;P.money[i]-=sp;S.spend=(S.spend||0)+sp}
    const broke=P.money[i]<S.food.price*CONFIG.crime.brokeMeals;if(broke&&!(P.known[i]&8)){P.known[i]|=8;let par=P.ev[i];const pe=logGet(par);if(!pe||S.time-pe.t>DAY*25)par=S.food.price>CONFIG.pop.mealPrice*1.25?S.food.ev:0;P.ev[i]=logEv('broke',{who:i,par})}else if(!broke&&P.money[i]>120)P.known[i]&=~8;
    P.trust[i]+=(C.trustHome+0.05*(S.force.community-1)-P.trust[i])*C.trustDrift;P.grudge[i]*=1-CONFIG.crime.grudgeFade;P.nerve[i]*=1-CONFIG.crime.nerveFade}
  S.tax=tax}
function closeBiz(j,par){const B=S.biz[j],z=BIZ[j];if(!B.open)return;B.open=0;B.closed=day();B.red=0;const ev=B.ev=logEv('closed',{biz:j,par:par||0});for(const i of WORKERS[j]){if(P.work[i]!==j)continue;P.work[i]=-1;P.ev[i]=logEv('jobloss',{who:i,biz:j,par:ev})}WORKERS[j]=[];B.n=0;news('closure',z.n+' closes, '+z.staff+' jobs at risk',{biz:j});BUS.emit('biz',j)}
function openBiz(j){const B=S.biz[j];B.open=1;B.cash=CONFIG.biz.cashDays*payroll(BIZ[j],BIZ[j].staff);B.red=0;logEv('reopened',{biz:j});news('open',BIZ[j].n+' opens its doors again',{biz:j});BUS.emit('biz',j)}
function dayEconomy(){
  const F=S.food,C=CONFIG.food,K=S.shock;if(K.until&&day()>=K.until){Object.assign(K,{farm:1,boat:1,import:1,factory:1,port:1,shop:1,until:0})}
  // food arrives by truck and boat
  const roads=1-Math.min(0.5,(F.cut||0));F.cut=0;const farms=C.farms*Math.min(1,openShare('farm')*1.02)*K.farm*roads,boats=C.boats*Math.min(1,openShare('fishing')*1.02)*K.boat,imp=Math.min(C.importMax,C.importBase*Math.pow(F.price/CONFIG.pop.mealPrice,C.importExp))*K.import*(0.35+0.65*Math.min(1,openShare('port')*1.02));
  F.made=farms+boats+imp;F.need=lerp(F.need,Math.max(6000,F.eaten||C.demand),0.25);F.stock=Math.min(F.need*C.maxDays,F.stock+F.made);F.eaten=0;const target=F.need*C.targetDays;const tp=CONFIG.pop.mealPrice*clamp(Math.pow(target/Math.max(1,F.stock),C.priceExp),C.priceLo,C.priceHi);const old=F.price;F.price+=(tp-F.price)*C.priceStep;F.bank=CONFIG.pop.foodBankMeals*clamp((F.stock/F.need-0.9)/2.6,0.05,1)+(S.aid?.meals||0);
  if(F.price>CONFIG.pop.mealPrice*1.25&&old<=CONFIG.pop.mealPrice*1.25){F.ev=logEv('pricey',{v:+F.price.toFixed(2),par:K.ev});news('price','Meal prices pass '+fmtMoney(F.price)+' as stocks run low')}
  for(const k in CONFIG.goods){const g=CONFIG.goods[k],G=S.goods[k];const sup=g.supply*(k==='materials'||k==='fuel'?lerp(0.3,1,K.port):1)*(k==='power'?avg(S.power):1);G.stock=clamp(G.stock+sup-g.use*(0.94+simRng.f()*0.12),g.use*0.2,g.use*7);const t=g.base*clamp(Math.pow(g.use*4/G.stock,g.exp),0.6,3);G.price+=(t-G.price)*0.3}
  wages();
  // businesses live or die on their own cash
  const vac=[];const spend=(S.spend||0);S.spend=0;const mood=clamp(spend/90000,0.75,1.15);
  for(const z of BIZ){const B=S.biz[z.id];if(!B.open){if(day()-B.closed>=CONFIG.biz.reopenAfter&&(!B.hold||day()>=B.hold)&&simRng.chance(CONFIG.biz.reopenChance+(S.aid?.jobs?0.1:0)))openBiz(z.id);else continue}
    if(z.priv){const full=payroll(z,z.staff),cur=payroll(z,B.n);B.f=clamp(B.f+(1-B.f)*0.18+simRng.g()*CONFIG.biz.noise,0.45,1.4);let k=1;if(z.k==='farm')k=K.farm;else if(z.k==='fishing')k=K.boat;else if(z.k==='port')k=K.port;else if(z.k==='factory')k=K.factory*lerp(1,0.9,clamp01(S.goods.materials.price/42-1));else if(z.k==='shop'||z.k==='cafe'||z.k==='hotel')k=K.shop*lerp(0.93,1.05,mood);k*=lerp(0.4,1,S.power[z.d]);const loss=B.loss||0;B.loss=0;B.cash+=full*CONFIG.biz.margin*B.f*k*lerp(0.45,1,B.n/z.staff)-cur-full*0.04-loss;B.cash=Math.min(B.cash,full*9);
      if(B.cash<0){B.red++;if(B.red>=CONFIG.biz.redDays){closeBiz(z.id,B.hit||(k<0.8?K.ev:0));continue}}else B.red=0}
    if(B.n<z.staff)vac.push(z.id)}
  hire(vac);
  if(day()%5===0)rebuildPop();
  S.hist.push([day(),+F.price.toFixed(2),Math.round(F.stock/F.need*100)/100,unemployment(),S.crimesToday||0,avgTrust(),S.solvedToday||0]);if(S.hist.length>240)S.hist.shift();S.crimesYesterday=S.crimesToday;S.crimesToday=0;S.solvedToday=0}
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
function hire(vac){if(!vac.length)return;const seek=[];for(let i=0;i<P.n;i++)if(P.work[i]<0&&P.age[i]>=18&&P.age[i]<65&&isFree(i))seek.push(i);for(let q=seek.length-1;q>0;q--){const j=Math.floor(simRng.f()*(q+1));[seek[q],seek[j]]=[seek[j],seek[q]]}seek.sort((a,b)=>(P.help[b]&1)-(P.help[a]&1));let k=0;const rate=CONFIG.pop.hireRate*(S.aid?.jobs?1.4:1);for(const j of vac){let need=BIZ[j].staff-S.biz[j].n;while(need-->0&&k<seek.length){if(simRng.f()<rate){const i=seek[k++];P.work[i]=j;S.biz[j].n++;WORKERS[j].push(i);P.help[i]&=~1;P.ev[i]=logEv('hired',{who:i,biz:j})}}}}
function unemployment(){let u=0,t=0;for(let i=0;i<P.n;i++)if(P.age[i]>=18&&P.age[i]<65){t++;if(P.work[i]<0)u++}return+(u/t*100).toFixed(1)}
function avgTrust(d=-1){let s=0,n=0;for(let i=0;i<P.n;i++){if(P.age[i]<18||d>=0&&W.buildings[P.home[i]].dist!==d)continue;s+=P.trust[i];n++}return+(s/n).toFixed(3)}
function news(k,t,o={}){S.news.unshift({t:Math.round(S.time),k,txt:t,...o});if(S.news.length>80)S.news.length=80;BUS.emit('news',S.news[0])}
// ---- island events ----
const EVN={festival:'Harbour festival',match:'Kestrel FC home match',harvest:'Harvest week',ferrystrike:'Ferry strike',powercut:'Power cut',closure:'Factory closure',storm:'Severe storm',heatwave:'Heatwave',season:'Hotel season',march:'Protest march'};
function startEvent(k,days){const K=S.shock;const ev=logEv('event',{ev:k});S.event={k,start:S.time,end:S.time+days*DAY,ev,on:1};K.ev=ev;const u=day()+Math.ceil(days);
  if(k==='storm'){Object.assign(K,{boat:0,import:0,farm:0.5,port:0.1,until:u});if(R.live)setWeather('storm',days*DAY)}
  else if(k==='ferrystrike')Object.assign(K,{import:0.45,port:0.6,until:u});else if(k==='harvest')Object.assign(K,{farm:1.35,until:u});else if(k==='heatwave'){Object.assign(K,{farm:0.8,until:u});if(R.live)setWeather('heatwave',days*DAY)}
  else if(k==='season')Object.assign(K,{shop:1.15,until:u});else if(k==='festival')S.event.b=W.lm.gala.id;else if(k==='match')S.event.b=W.lm.meridian?nearestB(1240,-560):0;else if(k==='march')S.event.b=W.lm.council.id;
  else if(k==='closure'){const L=BIZ.filter(b=>b.k==='factory'&&S.biz[b.id].open);if(L.length)closeBiz(simRng.pick(L).id,ev)}
  else if(k==='powercut'){const d=simRng.i(0,13);S.event.d=d;S.power[d]=0;S.powerBack=S.event.end}
  news('event',EVN[k]+(k==='powercut'?' in '+CONFIG.districts[S.event.d].name:'')+(k==='storm'?': boats stay in harbour':''));BUS.emit('event',S.event)}
function endEvent(){if(S.event.k==='powercut')S.power.fill(1);news('calm',EVN[S.event.k]+' is over');S.event=null;S.eventAt=S.soak&&S.soak.quiet?1e12:S.time+DAY*CONFIG.events.every*simRng.r(0.6,1.4);BUS.emit('event',null)}
const nearestB=(x,z)=>{let b=0,bd=1e12;for(const q of W.buildings){const d=dist2(q.x,q.z,x,z);if(d<bd){bd=d;b=q.id}}return b};
function eventTick(){if(S.event){if(S.time>=S.event.end)endEvent()}else if(S.time>=S.eventAt&&!(S.cell&&S.cell.stage>=5)){const k=simRng.pick(CONFIG.events.list);startEvent(k,{festival:1.2,match:0.35,harvest:4,ferrystrike:3,powercut:0.6,closure:0.5,storm:simRng.r(1.5,3),heatwave:4,season:7,march:0.4}[k])}}
