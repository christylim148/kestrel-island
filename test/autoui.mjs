// quick drive the way a person uses it: open the map, tap a place, press the button. node test/autoui.mjs w h [touch]
import {open,wait} from './lib.mjs';const [w,h,touch]=[+(process.argv[2]||1180),+(process.argv[3]||820),process.argv[4]==='touch'];const g=await open({q:'low',w,h,touch,fast:true});const tag='auto_'+w;
await g.E(`newGame();closeScreen();S.pl.tut=0;R.tutInc=null;DSP.ring=[];1`);await wait(600);
await g.E(`openMap()`);await wait(500);const bx=await g.p.evaluate(()=>{const r=document.getElementById('mapc').getBoundingClientRect();return[r.x+r.width*.68,r.y+r.height*.35]});
touch?await g.p.touchscreen.tap(...bx):await g.p.mouse.click(...bx);await wait(500);await g.shot(tag+'_map');
const b=g.p.locator('#wayft button');console.log('button',await b.innerText());touch?await b.tap():await b.click();await wait(3500);
console.log(JSON.stringify(await g.E(`({on:AD.on,mode:AD.mode,seat:S.pl.seat,car:R.car&&R.car.k,name:AD.name,end:AD.L&&AD.L.end|0})`)));await g.E(`globalThis.B0=0;BUS.on('bump',e=>{if(e.car===R.car)B0++});for(let i=0;i<1500;i++)update(1/60);1`);await wait(400);await g.shot(tag+'_drive');
console.log(JSON.stringify(await g.E(`({on:AD.on,s:AD.s|0,why:AD.why,v:R.car?(R.car.speed*3.6)|0:0,bumps:B0,txt:document.getElementById('auto').innerText})`)));
const k=g.p.locator('#auto [data-ad=skip]');touch?await k.tap():await k.click();await wait(2500);console.log(JSON.stringify(await g.E(`({on:AD.on,left:hyp(ME.x-AD.tx,ME.z-AD.tz)|0,v:R.car&&R.car.speed.toFixed(1),hud:document.getElementById('auto').className,fade:R.fadeTo})`)));await g.shot(tag+'_end');
// taking over
await g.E(`quickDrive(ME.x+900,ME.z+300);1`);await wait(1200);const on=await g.E(`AD.on`);await g.E(`IN.keys.add('KeyW');for(let i=0;i<5;i++)update(1/60);IN.keys.clear();1`);console.log('take over by the pedal',on,'->',await g.E(`AD.on`));
console.log('errors',g.errs.length,g.errs.join('|').slice(0,500));await g.close();
