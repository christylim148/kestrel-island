// ===== DEBUG =====
function runSoak(days,pol={}){ // headless days with a fixed clear-up rate; returns the table of section 8.4
  const wasLive=R.live;R.live=false;S.soak={solve:pol.solve??0.4,help:pol.help??0,quiet:pol.noEvents!==false};if(pol.patrol!==undefined)S.force.patrol.fill(pol.patrol);const rows=[];if(pol.noEvents!==false)S.eventAt=1e12;const start=day();let last=0;
  for(let d=0;d<days;d++){const c0=S.crimeId;let food=0;if(pol.storm===d){startEvent('storm',6)}if(pol.factories===d){for(const b of BIZ)if(b.k==='factory'||pol.wide&&b.k==='plant'){closeBiz(b.id,0);S.biz[b.id].hold=day()+pol.shut}}
    for(let h=0;h<24;h++){S.time+=60;simStep()}
    let ft=0,mc=0,tc=0,cc=0;for(const c of S.crimes)if(c.id>=c0){if(c.cause==='food')ft++;if(c.cause==='money')mc++;if(c.cause==='temper')tc++;if(c.cause==='crew')cc++}let hun=0;for(let i=0;i<P.n;i++)if(P.hunger[i]<20)hun++;rows.push({d:d+1,crimes:S.crimeId-c0,food:ft,money:mc,temper:tc,crew:cc,price:+S.food.price.toFixed(2),stock:+(S.food.stock/S.food.need).toFixed(2),jobless:unemployment(),trust:avgTrust(),hungry:hun,shut:S.biz.filter(b=>!b.open).length})}
  S.soak=null;R.live=wasLive;return rows}
