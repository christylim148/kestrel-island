import {W,GEN_STEPS,CONFIG,ev} from './bundle.mjs';import fs from 'fs';
for(const [n,f] of GEN_STEPS){const t=performance.now();f();console.log(n,Math.round(performance.now()-t)+'ms')}
let land=0,mx=0;for(const h of W.H){if(h>0)land++;mx=Math.max(mx,h)}
console.log('land km2',(land*64/1e6).toFixed(1),'peak',mx.toFixed(0),'nodes',W.nx.length,'edges',W.edges.length,'buildings',W.buildings.length,'trees',W.nTrees,'props',W.props.length,'parked',W.parked.length,'lamps',W.lampPts.length/4);
const by={};for(const b of W.buildings){(by[b.dist]??={n:0});by[b.dist].n++}console.log(Object.entries(by).map(([k,v])=>CONFIG.districts[k].name+':'+v.n).join(' '));
console.log(W.genNotes);let st=0;for(const e of W.edges)st=Math.max(st,Math.abs(W.ny[e.a]-W.ny[e.b])/e.len);console.log('max grade',st.toFixed(3));
fs.writeFileSync('/tmp/h.bin',Buffer.from(W.H.buffer));
fs.writeFileSync('/tmp/w.json',JSON.stringify({nx:[...W.nx],nz:[...W.nz],e:W.edges.map(e=>[e.a,e.b,e.cls,e.bridge]),b:W.buildings.map(b=>[b.x,b.z,b.w,b.d,b.rot,b.k||b.t]),s:W.sites,t:[...W.trees].filter((_,i)=>i%5==0||i%5==2)}));
