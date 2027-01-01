import {W,GEN_STEPS,terrainH,groundH} from './bundle.mjs';
for(const [n,f] of GEN_STEPS)f();
let bad=0,tot=0,mx=-9,sum=0;for(const e of W.edges){if(e.bridge)continue;const c=e;for(const t of [.2,.5,.8])for(const o of [-1,1]){const ux=(W.nx[e.b]-W.nx[e.a])/e.len,uz=(W.nz[e.b]-W.nz[e.a])/e.len;const x=W.nx[e.a]+ux*e.len*t-uz*o*5,z=W.nz[e.a]+uz*e.len*t+ux*o*5;const d=terrainH(x,z)-(W.ny[e.a]+(W.ny[e.b]-W.ny[e.a])*t);tot++;sum+=d;if(d>0)bad++;mx=Math.max(mx,d)}}
console.log('terrain above road',bad,'/',tot,'max',mx.toFixed(2),'mean',(sum/tot).toFixed(2));
