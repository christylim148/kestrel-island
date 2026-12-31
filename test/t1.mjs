import {open,wait} from './lib.mjs';const g=await open({q:'low'});await wait(2500);await g.shot('g_title');console.log(await g.E('JSON.stringify({t:R.title,b:LV.bodies.length,c:LV.cars.length,fps:R.fps,calls:R.drawCalls,tris:R.tris})'));
await g.E('newGame()');await wait(4000);await g.shot('g_desk');console.log(await g.E('JSON.stringify({seat:S.pl.seat,ring:DSP.ring.length,tut:S.pl.tut,ctx:R.ctx&&R.ctx.t})'));
await g.p.keyboard.press('KeyE');await wait(1500);await g.shot('g_call');console.log('screen',await g.E('R.screen'));await g.close();
