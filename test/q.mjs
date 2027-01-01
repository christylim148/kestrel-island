import {open,wait} from './lib.mjs';const g=await open({q:'low',fast:true});await g.E('newGame()');await wait(800);
for(const e of process.argv.slice(2)){try{console.log(e.slice(0,60),'=>',await g.p.evaluate(s=>{try{const r=KE(s);return typeof r==='object'?JSON.stringify(r):r}catch(x){return x.stack.slice(0,700)}},e))}catch(x){console.log('ERR',String(x).slice(0,400))}}await g.close();
