// ===== STORY =====
// Main plot, personal stories, plaques and voices. Progress lives in S.story and is saved with everything else.
const storyNew=()=>({ch:0,st:0,got:[],fl:{},life:{},pl:{},done:[],end:null,follow:1});
const ST0=()=>S.story||(S.story=storyNew());
const handled=()=>S.pl.handled||0;
const chNow=()=>STORY[ST0().ch]||null;
const stepNow=()=>{const s=ST0(),c=chNow();return c&&handled()>=c.need&&!S.pl.tut?c.steps[s.st]||null:null};
const SPOT=new Map();
function storyPlace(at){const k=at.join(',');if(SPOT.has(k))return SPOT.get(k);let x,z;const[t,a,b=0,c=0]=at;
  if(t[0]==='x'){x=a;z=b}else if(t==='c'){const C=W.centres[a]||CONFIG.districts[a];x=C.x+Math.cos(b)*c;z=C.z+Math.sin(b)*c}
  else if(t==='lm'){const B=W.lm[a];const s=B.out;x=s.x+Math.cos(B.rot)*b;z=s.z-Math.sin(B.rot)*b}
  else{const q=W.sites.filter(s=>s.k===a)[c]||W.sites.find(s=>s.k===a)||W.centres[1];const r=q.rot||0;x=q.x+Math.sin(r)*(a==='lighthouse'?b:-b);z=q.z+Math.cos(r)*(a==='lighthouse'?b:-b)}
  const o={x,z};for(let i=0;i<420;i++){const q=i*.085,g=i*2.4,X=x+Math.cos(g)*q,Z=z+Math.sin(g)*q;if(terrainH(X,Z)<.7||onRoadAt(X,Z,.7))continue;let bad=false;for(const s of SPOT.values())if(hyp(s.x-X,s.z-Z)<1.3)bad=true;if(bad||collide(X,Z,.55,terrainH(X,Z),_sp).hit>.001)continue;terrainN(X,Z,_dn);if(_dn.y<.9)continue;o.x=X;o.z=Z;break}
  o.y=groundH(o.x,o.z);SPOT.set(k,o);return o}
const _sp={};
const castAt=k=>{const q=stepNow();return q&&q.k==='talk'&&q.w===k&&q.at||CAST[k].at};
function castHere(k){const s=ST0();if(k==='ada')return s.ch===6||s.ch>=8;if(k==='corwin')return s.end!=='publish';return true}
function findAt(q,n){if(q.at[0]==='site'&&q.n>1)return storyPlace([q.at[0],q.at[1],q.at[2],n]);if(q.n===1)return storyPlace(q.at);const A=storyPlace(q.at),r=q.at[0]==='c'?q.at[3]:16;const k='f'+q.o+n;if(SPOT.has(k))return SPOT.get(k);const a=n/q.n*TAU+.6,o=storyPlace(['xy'+k,A.x+Math.cos(a)*r,A.z+Math.sin(a)*r]);return o}
function storyGoal(){const q=stepNow();if(!q)return null;if(q.k==='talk')return storyPlace(castAt(q.w));let b=null,bd=1e12;for(let n=0;n<q.n;n++){if(ST0().got.includes(n))continue;const o=findAt(q,n),d=dist2(o.x,o.z,ME.x,ME.z);if(d<bd){bd=d;b=o}}return b}
// ---- personal stories ----
function lifePart(k){const L=LIVES[k];if(!L)return null;const s=ST0().life[k]||{n:0,t:0};return s.n<L.length&&S.time>=s.t?s.n:null}
const hasNews=k=>{const q=stepNow();return q&&q.k==='talk'&&q.w===k?2:lifePart(k)!==null?1:0};
// ---- what a choice changes ----
function storyFx(f,k){if(!f)return;const s=ST0();if(f.who>=0){if(f.trust)P.trust[f.who]=clamp01(P.trust[f.who]+f.trust*3);if(f.money)S.pl.money=Math.max(0,S.pl.money+f.money);if(f.stress)S.pl.stress=clamp(S.pl.stress+f.stress,0,100);return}if(f.flag)s.fl[f.flag]=1;if(f.trust){for(let i=0;i<P.n;i++)if(homeB(i).dist===f.trust[0])P.trust[i]=clamp01(P.trust[i]+f.trust[1])}if(f.trustAll)for(let i=0;i<P.n;i++)P.trust[i]=clamp01(P.trust[i]+f.trustAll);if(f.money)S.pl.money+=f.money;if(f.budget)S.force.budget+=f.budget;if(f.stress)S.pl.stress=clamp(S.pl.stress+f.stress,0,100);if(f.intel&&S.crews[f.intel[0]])S.crews[f.intel[0]].intel=Math.min(100,S.crews[f.intel[0]].intel+f.intel[1]);if(f.news)news('story',f.news);if(f.rate)S.pl.rating+=4}
function storyAdvance(){const s=ST0(),c=chNow();s.st++;s.got=[];if(s.st<c.steps.length){SFX.ok();return}
  s.done.push(Math.round(S.time));const was=s.ch;s.ch++;s.st=0;SFX.win();if(was===6)s.end=s.fl.publish?'publish':s.fl.deal?'deal':'bury';
  if(was===7){S.wx.left=20;setTimeout(()=>{if(!DSP.sel||DSP.sel.over)goSleep(7.2)},2600)}if(was===8){news('story',{publish:'Island mourns a wall and not one person',deal:'Halyard pumps praised after surge. All safe',bury:'Lucky escape for Lowmarsh'}[s.end]);setTimeout(()=>OPEN.ending(),900)}else toastMsg('Chapter finished: '+c.n,5,'am');
  const n=chNow();if(n&&n.storm)stormNow();saveGame('auto')}
function stormNow(){S.wx.kind='storm';S.wx.left=420;if(R.live)toastMsg('The wind turns. This is the storm Ada meant.',6,'am')}
// ---- a conversation, line by line ----
let SCN=null;
function playScene(k,lines,choices,done,name,role){const c=CAST[k]||{n:name,r:role||''};SCN={k,lines,choices:choices||[],i:0,done,name:name||c.n,role:c.r};sceneDraw()}
function sceneDraw(){const q=SCN;if(!q)return;const last=q.i>=q.lines.length-1,ch=last&&q.choices.length;const b=castBody.get(q.k)||(q.k[0]==='#'?R.dialog:null);if(b&&!b.dead)b.a.talk=1.2+q.lines[q.i].length*.045;
  if(b&&!b.dead&&!R.cine){const a=Math.atan2(ME.x-b.x,ME.z-b.z),h=b.y+(b.look.height||1.7)*.93,c=Math.cos(a),s2=Math.sin(a);let D=1.55;const w=rayWalls(b.x,b.z,s2,c,2);if(w<D+.3)D=Math.max(.9,w-.3);R.cine=R.talkCam=()=>({x:b.x+s2*D+c*.34,y:h+.03,z:b.z+c*D-s2*.34,tx:b.x-c*.26,ty:h-.13,tz:b.z+s2*.26,fov:40})}
  show('scene',`<div class="panel gl sm scene"><div class="hd"><div><h2>${esc(q.name)}</h2><p class="dim">${esc(q.role)}</p></div><button class="ib" data-do="close" aria-label="Leave">${ic('x')}</button></div><div class="bd"><p class="quote">${esc(q.lines[q.i])}</p>${ch?`<div class="picks">${q.choices.map(([t],n)=>btn(esc(t),'pickline',n,'l full','data-n')).join('')}</div>`:`<div class="row end"><button class="b p" data-do="nextline" data-v="" data-n>${last?'Done':'Next'}</button><span class="dim">${q.lines.length>1?(q.i+1)+' of '+q.lines.length:''}</span></div>`}</div></div>`,{side:true,live:true});voice(q.k,q.lines[q.i]);const nx=q.lines[q.i+1]&&vId(q.k,q.lines[q.i+1]);if(nx&&AU.on&&VO.has?.has(nx))sound('voice/'+nx).catch(()=>{})}
UI.act.nextline=()=>{const q=SCN;if(!q)return;if(q.i<q.lines.length-1){q.i++;sceneDraw()}else{const f=q.done;SCN=null;closeScreen();f&&f()}};
UI.act.pickline=n=>{const q=SCN;if(!q)return;const[,re,fx]=q.choices[+n];storyFx(fx,q.k);const f=q.done;q.done=null;q.choices=[];if(f)f();SCN=q;q.lines=re;q.i=0;sceneDraw()};
BUS.on('screenclosed',n=>{if(n==='scene'){SCN=null;if(R.cine===R.talkCam)R.cine=null;voiceStop();const b=R.dialog;R.dialog=null;if(b&&!b.dead)b.face=null}});
function storyTalk(k){const b=castBody.get(k);if(b){R.dialog=b;b.face=ME;ME.look=dampAng(ME.look,Math.atan2(b.x-ME.x,b.z-ME.z),20,.1)}const q=stepNow(),s=ST0();
  if(q&&q.k==='talk'&&q.w===k){if(q.s==='ending'){const E=ENDINGS[s.end||'bury'];playScene(k,E.l,[],storyAdvance);return}playScene(k,q.s[0],q.s.slice(1),storyAdvance);return}
  const n=lifePart(k);if(n!==null){const L=LIVES[k][n];playScene(k,L[0],L.slice(1),()=>{const was=s.life[k]?.n||0;s.life[k]={n:was+1,t:S.time+DAY*.8};P&&(S.pl.stress=Math.max(0,S.pl.stress-4));if(was+1>=LIVES[k].length){SFX.win();toastMsg(CAST[k].n+'\u2019s story is complete.',5,'am');S.pl.rating+=3}else SFX.ok()});return}
  const c=s.life[k]?.n||0;const L=LIVES[k]?LIVES[k][Math.max(0,c-1)][0]:null;playScene(k,[c&&L?L[L.length-1]:IDLE[k]||'Not now. Come and find me later.'],[],null)}
const IDLE={ines:'Nothing new from me. Keep your ears open, and keep this quiet.',peg:'Wipe your feet next time.',orrin:'Mind the third step. It has been going to break since 1960.',nell:'Still here. That is the main thing, at my age.',sefa:'Keep walking. I do not know you.',corwin:'Officer. Always a pleasure.',quill:'Busy. Ship in at four.',ada:'Go on. I am all right. I have had worse weeks.'};
// ---- people of the story, standing in the world ----
const castBody=new Map();let stoT=0;
function castLook(k){const c=CAST[k];const L=makeLook(k.length*97+k.charCodeAt(0)*13+k.charCodeAt(1),c.sex,c.age,c.o==='police'?'police':c.o==='worker'?'worker':null);L.outfit=c.o;if(c.t&&c.o!=='police')L.top=c.t;L.pat=0;L.hair=c.h[0];L.hairc=c.h[1];if(c.s!==undefined)L.skin=c.s;if(['hard','beanie','ball','cap'].includes(c.h[0])){L.hat=c.h[0]==='ball'||c.h[0]==='beanie'||c.h[0]==='hard'?c.h[0]:null;L.hair=c.sex?'bob':'crop'}else L.hat=null;L.kid=false;return L}
function storyTick(){if(R.title||!P||!W.centres)return;const s=ST0();
  for(const k in CAST){const on=castHere(k),b=castBody.get(k);if(!on){if(b&&!b.dead)b.free();castBody.delete(k);continue}const o=storyPlace(castAt(k)),d=hyp(o.x-ME.x,o.z-ME.z);if(b&&(b.dead||d>110||hyp(b.x-o.x,b.z-o.z)>9&&d>45)){if(!b.dead)b.free();castBody.delete(k);continue}
    if(!b&&d<80&&!R.indoors){const q=new Body(-1,o.x,o.z,castLook(k));q.label=CAST[k].n;q.role='cast';q.cast=k;q.st='idle';q.fixed=true;q.yaw=Math.atan2(ME.x-o.x,ME.z-o.z);q.y=o.y;q.a.play(['idle','arms','idle'][k.length%3]);castBody.set(k,q)}
    else if(b&&!b.dead){b.hp=100;if(d<9&&!R.dialog)b.yaw=dampAng(b.yaw,Math.atan2(ME.x-b.x,ME.z-b.z),3,.25)}}
  const q=stepNow();if(q&&s.seen!==s.ch*10+s.st){s.seen=s.ch*10+s.st;if(s.st===0&&R.playing)toastMsg('Story: '+chNow().n,6,'am');UI.th=null}
  if(chNow()?.storm&&stepNow()&&S.wx.kind!=='storm')stormNow()}
function storyCtx(set,n){const s=ST0();const q=stepNow();
  if(q&&q.k==='find')for(let i=0;i<q.n;i++){if(s.got.includes(i))continue;const o=findAt(q,i);if(dist2(o.x,o.z,ME.x,ME.z)<2.6*2.6)set(q.sfx?'Turn the siren':'Take a look',q.sfx?'Siren':'Look',()=>doing(q.sfx?'Turning the handle':'Searching',q.sfx?2.4:1.8,'look',()=>takeFind(q,i)),6)}
  if(n&&n.role==='cast'&&hyp(n.x-ME.x,n.z-ME.z)<2.8){set('Talk to '+CAST[n.cast].n,'Talk',()=>storyTalk(n.cast),5);return}
  for(let i=0;i<W.plaques.length;i++){const p=W.plaques[i];if(dist2(p.x,p.z,ME.x,ME.z)<2.3*2.3){set('Read the plaque','Read',()=>readPlaque(i),1.4);break}}}
function takeFind(q,i){const s=ST0();if(s.got.includes(i)||stepNow()!==q)return;s.got.push(i);if(q.sfx)play('foghorn',{v:1});else SFX.ok();let t=q.t;
  if(q.at[1]==='water')t=['Page 4. "The bank at Lowmarsh will fail in any surge above four metres."','Page 9. "Cost of full repair: £11,000. Cost of warning the public: nothing."','Page 11. "I ask that this be read aloud to the families. T. Renn."'][i]||t;
  const all=s.got.length>=q.n;if(q.v&&q.v[1]&&all){const c=CAST[q.v[0]];SCN={k:q.v[0],lines:q.v[1].split(/(?<=[.?!]) (?=They turned off)/),choices:[],i:0,done:storyAdvance,name:q.t,role:'In the voice of '+c.n};sceneDraw()}else{toastMsg(t+(all?'':` (${s.got.length} of ${q.n})`),6);if(all)storyAdvance()}}
// ---- history ----
const plaqueText=p=>p.lm?PLQL[p.lm]:PLQ[p.d];
function readPlaque(i){const p=W.plaques[i],T=plaqueText(p);if(!T)return;const s=ST0(),first=!s.pl[i];s.pl[i]=1;const n=Object.keys(s.pl).length;if(first){SFX.ok();S.pl.stress=Math.max(0,S.pl.stress-2)}show('plaque',panel(esc(T[0]),`<p class="quote">${esc(T[1])}</p><p class="dim">History ${n} of ${W.plaques.length}</p>`,'','sm'),{live:true});voice('plq',T[1]);if(first&&n===W.plaques.length){S.pl.money+=1000;toastMsg('You have read every plaque on the island. The museum sends its thanks, and $1,000.',8,'am')}}
BUS.on('screenclosed',n=>{if(n==='plaque')voiceStop()});
// ---- the story book ----
APPS.splice(4,0,['story','book','Story']);IC.book='M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14';
OPEN.story=()=>{const s=ST0(),c=chNow(),q=stepNow(),T=[['now','Now'],['past','So far'],['people','People'],['hist','History']],t=tabOf('story',T);let h='';
  if(t==='now'){if(s.end&&!c)h=`<h3>${ENDINGS[s.end].n}</h3><p class="quote">${ENDINGS[s.end].t}</p><p class="dim">The people of the island still have stories of their own.</p>`;else h=`<p class="dim">Chapter ${s.ch+1} of ${STORY.length}</p><h3 class="big">${c.n}</h3><p>${c.d}</p>${q?`<div class="goal"><b>${q.o}</b>${q.k==='find'&&q.n>1?`<span class="dim">${s.got.length} of ${q.n} found</span>`:''}</div>`:`<p class="dim">${S.pl.tut?'Finish your first shift to begin.':`Opens after you handle ${c.need-handled()} more call${c.need-handled()===1?'':'s'}.`}</p>`}`}
  else if(t==='past')h=STORY.slice(0,s.ch).map((C,n)=>`<div class="li"><div><h3>${C.n}</h3><p>${n===6&&s.end?ENDINGS[s.end].n+'. '+{publish:'You sent everything to the Courier.',deal:'You made a deal with Halyard for pumps.',bury:'You warned of the storm and kept the reason quiet.'}[s.end]:C.end||{7:'Three sirens, one street at a time. Lowmarsh emptied before the water came.',8:'The wall broke. Nobody died.'}[n]||''}</p></div></div>`).join('')||'<p class="dim">Nothing yet.</p>';
  else if(t==='people')h=Object.keys(LIVES).map(k=>{const l=s.life[k]?.n||0,m=LIVES[k].length;return`<div class="li"><div><h3>${CAST[k].n}</h3><p>${CAST[k].r}, ${CONFIG.districts[CAST[k].d].name}. ${l>=m?'Story complete':l?(lifePart(k)!==null?'Has more to tell you':'Come back tomorrow'):'You have not met'}</p></div>${l<m&&lifePart(k)!==null?btn('Find','castmap',k):`<span class="dim">${l} of ${m}</span>`}</div>`}).join('');
  else h=`<p class="dim">${Object.keys(s.pl).length} of ${W.plaques.length} plaques read. Look for brass plates near landmarks.</p>`+W.plaques.map((p,i)=>s.pl[i]&&plaqueText(p)?`<div class="li"><div><h3>${plaqueText(p)[0]}</h3><p>${plaqueText(p)[1]}</p></div></div>`:'').join('');
  show('story',panel('Story',tabs('story',T)+h,t==='now'&&q?btn('Show me the way','storyway','','p')+btn(s.follow?'Hide from the screen':'Keep on the screen','storyfol'):'','md','phone'),{live:true})};
Object.assign(UI.act,{castmap(k){const o=storyPlace(castAt(k));R.way={x:o.x,z:o.z};routeT=0;closeScreen();toastMsg(CAST[k].n+' is marked on your map.')},storyway(){const o=storyGoal();ST0().follow=1;if(o){R.way={x:o.x,z:o.z,story:1};routeT=0}closeScreen()},storyfol(){const s=ST0();s.follow=s.follow?0:1;UI.th=null;OPEN.story()}});
OPEN.ending=()=>{const E=ENDINGS[ST0().end];if(!E)return;show('ending',panel(E.n,`<p class="quote">${E.t}</p><p class="dim">Ada Fenwick is back at work. Six thousand people are still here, and most of them want to talk to you.</p>`,btn('Back to the island','close','','p'),'md'),{live:true})};
const storyCard=()=>{const s=S.story,q=s&&s.follow?stepNow():null;if(!q)return'';const o=storyGoal();const d=o?hyp(o.x-ME.x,o.z-ME.z):0;return`<b>${chNow().n}</b><span>${q.o}${q.k==='find'&&q.n>1?` (${s.got.length} of ${q.n})`:''}${d>30?'<br>'+(d>950?(d/1000).toFixed(1)+' km':Math.round(d/10)*10+' m')+' away':''}</span>`};
// ---- markers over people and things worth finding ----
let MKS=null;function storyMarks(t){if(!MKS){MKS=[];const g=new THREE.OctahedronGeometry(.13,0),m=new THREE.MeshBasicMaterial({color:'#ffc94a',fog:false}),m2=new THREE.MeshBasicMaterial({color:'#8fd0ff',fog:false}),beam=new THREE.CylinderGeometry(.05,.34,5,12,1,true),bm=new THREE.MeshBasicMaterial({color:'#ffc94a',transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});for(let i=0;i<8;i++){const q=new THREE.Group(),a=new THREE.Mesh(g,m),b=new THREE.Mesh(beam,bm);a.scale.y=1.6;b.position.y=.9;q.add(a,b);q.a=a;q.b=b;q.m=[m,m2];q.visible=false;R.scene.add(q);MKS.push(q)}}
  let n=0;const put2=(x,y,z,k,beam)=>{if(n>=8)return;const q=MKS[n++];q.visible=true;q.position.set(x,y+Math.sin(t*2.2+x)*.05,z);q.a.rotation.y=t*1.4;q.a.material=q.m[k];q.b.visible=beam};
  if(!R.title&&!R.cine){for(const[k,b]of castBody){if(b.dead||SCN?.k===k)continue;const h=hasNews(k);if(h)put2(b.x,b.y+(b.look.height||1.75)+.36,b.z,h===2?0:1,false)}const q=stepNow();if(q&&q.k==='find')for(let i=0;i<q.n;i++)if(!ST0().got.includes(i)){const o=findAt(q,i);if(dist2(o.x,o.z,ME.x,ME.z)<160*160)put2(o.x,o.y+1.15,o.z,0,true)}}
  for(;n<8;n++)MKS[n].visible=false}
function storyDots(dot,full){if(R.title||!S.story&&!full)return;const o=storyGoal();if(o&&ST0().follow)dot(o.x,o.z,'#ffc94a',full?6:5);if(!full)return;for(const k in LIVES)if(castHere(k)&&lifePart(k)!==null){const q=storyPlace(castAt(k));dot(q.x,q.z,'#8fd0ff',3.4)}}
// ---- a resident talks about their own life ----
const V1={is:'am',has:'have',wants:'want',leaves:'leave',keeps:'keep',walks:'walk',sends:'send',sets:'set',knows:'know',talks:'talk',writes:'write',votes:'vote',remembers:'remember',tells:'tell',comes:'come',smells:'smell',sleeps:'sleep',lives:'live',likes:'like',shares:'share'};
function firstP(t){return'I '+t.replace(/^(still |once )?(\w+)/,(m,a,w)=>(a||'')+(V1[w]||w)).replace(/ and (still )?(is|has|smells|sleeps|keeps|tells)\b/g,(m,a,w)=>' and '+(a||'')+(V1[w]||w))}
function lifeSay(b){const i=b.i,T=tale(i);if(T)return taleSay(b,T);const L=lifeOf(i),n=b.lq=(b.lq||0);const fr=S.pl.friends[i]||0;const ks=['born','past','want',...(fr>1||P.trust[i]>.72?['secret']:[])];const k=ks[n%ks.length];b.lq=n+1;if(n===0){P.trust[i]=Math.min(1,P.trust[i]+.01)}return firstP(L.raw[k])+'.'}
// ---- written lives ----
// stories/done holds a file for each block of about 100 residents. A block is fetched the first time somebody in it is near.
const TALE={ix:null,got:new Map(),by:new Map()};
function taleInit(){if(TALE.ix)return;TALE.ix=[];fetch('stories/index.json').then(r=>r.ok?r.json():[]).then(a=>{TALE.ix=a}).catch(()=>{})}
function tale(i){if(i<0)return null;const T=TALE.by.get(i);if(T)return T;const B=TALE.ix&&TALE.ix.find(b=>i>=b[0]&&i<=b[1]);if(B&&!TALE.got.has(B[2])){TALE.got.set(B[2],1);fetch('stories/done/'+B[2]+'.json').then(r=>r.json()).then(L=>{for(const t of L)TALE.by.set(t.id,t)}).catch(()=>TALE.got.delete(B[2]))}return null}
function taleSay(b,T){ // ordinary things first, then what friends hear, and the secret last of all
  const i=b.i,fr=S.pl.friends[i]||0,m=S.pl.told=S.pl.told||{},n=m[i]||0,L=[...T.life];T.ties.forEach((t,k)=>L.splice(1+k*2,0,t.line));if(fr>1)L.push(...T.friend);if(fr>3&&P.trust[i]>.6)L.push(T.secret);m[i]=n+1;if(n<L.length)P.trust[i]=Math.min(1,P.trust[i]+.008);if(L[n%L.length]===T.secret&&!(m['s'+i])){m['s'+i]=1;S.pl.rating+=1;toastMsg(firstOf(i)+' has never told anyone that before.',5)}return L[n%L.length]}
const talePart=i=>{const T=TALE.by.get(i);if(!T||!T.arc)return null;const s=(ST0().arc=ST0().arc||{})[i]||{n:0,t:0};return s.n<3&&S.time>=s.t?s.n:null};
function taleArc(b){const i=b.i,T=tale(i),n=talePart(i);if(n===null)return;const A=T.arc[n];endTalk();R.dialog=b;b.face=ME;playScene('#'+i,A.lines,(A.choices||[]).map(c=>[c.say,c.reply,{...c.fx,who:i}]),()=>{const s=ST0().arc;s[i]={n:n+1,t:S.time+DAY*.8};P.trust[i]=Math.min(1,P.trust[i]+.03);S.pl.friends[i]=(S.pl.friends[i]||0)+1;b.known=1;if(n===2){SFX.win();S.pl.rating+=2;toastMsg(nameOf(i)+'\u2019s story is complete.',5,'am')}else SFX.ok()},nameOf(i),P.work[i]>=0?BIZ[P.work[i]].n:P.age[i]>=65?'Retired':CONFIG.districts[Math.max(0,homeB(i).dist)].name)}
BUS.on('screenclosed',n=>{if(n==='scene'){for(const b of LV.bodies)if(b.talking&&b!==R.dialog){b.talking=0;b.face=null;if(b.role==='ped'&&b.st==='pause')b.leave=S.time+1}}});
function isleSay(b){const W0=tale(b.i);if(W0&&!(b.iq%2))  {const t=W0.island[((b.iq||0)>>1)%W0.island.length];b.iq=(b.iq||0)+1;return t}const d=nearestDistrict(b.x,b.z);const T=b.iq?ISLE[(b.i+b.iq)%ISLE.length]:PLQ[d][1];b.iq=(b.iq||0)+1;return T}
const ISLE=['They say the lights went out in 1941, all of them, for forty-one minutes. My nan never slept without a candle after that.','You know why it is called Kestrel? Nor does anybody. Ask nine people.','My family lost someone in the sixty-two flood. Everybody\'s did.','There is a policewoman gone missing. You would know more about that than me. Or maybe you would not.','That new seawall is a lovely colour. That is all I will say about it.','The Halyards own the hill, the trees on the hill, and the view from the hill.','If you hear the ferry bell in the evening, that is for the Marigold. You take your hat off.','My grandad was on strike with the Nine of Kiln Street. He said they were the quietest people he ever met. And then one day they were not.'];
// ===== VOICES =====
// Recorded ahead of time by tools/build_voices.py. A line is found by its speaker and its exact words.
const vId=(who,t)=>{let h=2166136261;const s=who+'|'+t;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
const VO={has:null,src:null,n:0};
function voiceInit(){if(VO.has)return;VO.has=new Set();fetch('audio/voice/list.json').then(r=>r.ok?r.json():[]).then(a=>{VO.has=new Set(a)}).catch(()=>{})}
const duck=on=>{if(!AU.on)return;if(on)AU.music.gain.setTargetAtTime((S.settings?.vol?.music??CONFIG.audio.music)*.2,AU.ctx.currentTime,.15);else applyVolumes()};
function voiceStop(){VO.n++;duck(0);if(VO.src){try{VO.src.stop()}catch(e){}VO.src=null}}
function voicePlay(ids,o={}){ // ids are spoken one after another
  if(!AU.on||!VO.has)return 0;const L=ids.filter(i=>VO.has.has(i));if(!L.length||L.length<ids.length&&o.all)return 0;voiceStop();const me=VO.n;Promise.all(L.map(i=>sound('voice/'+i))).then(B=>{if(me!==VO.n)return;let k=0;const next=()=>{if(me!==VO.n)return;if(k>=B.length){VO.src=null;duck(0);for(const i of L){AU.buf.delete('voice/'+i);AU.get.delete('voice/'+i)}return}const b=B[k++];if(!b)return next();const s=AU.ctx.createBufferSource(),g=AU.ctx.createGain();s.buffer=b;s.playbackRate.value=o.rate||1;let d=s;if(o.radio){const h=AU.ctx.createBiquadFilter(),l=AU.ctx.createBiquadFilter();h.type='highpass';h.frequency.value=420;l.type='lowpass';l.frequency.value=3100;s.connect(h);h.connect(l);d=l}let v=(o.v||1)*(o.radio?1.25:1);if(o.b&&o.b!==ME)v*=clamp(1.25-hyp(o.b.x-ME.x,o.b.z-ME.z)/26,0,1);g.gain.value=v;d.connect(g);g.connect(AU.voice);s.onended=next;VO.src=s;s.start()};duck(1);next()}).catch(()=>{});return 1}
const voice=(who,t)=>voicePlay([vId(who,t)]);
// anyone else: a man's or woman's voice, shifted a little so two people rarely sound the same
function voiceOf(b,t){if(b===ME)return voicePlay([vId(S.pl.sex?'f':'m',t)],{rate:1.02});if(!b||b.cast)return 0;const sx=b.look?b.look.sex:b.i>=0?P.sex[b.i]:0,a=b.look?b.look.age||35:35;const id=b.i>=0?b.i:(b.id||7);return voicePlay([vId(sx?'f':'m',t)],{b:b.x!==undefined?b:null,rate:(a<16?1.16:a>64?.93:1)*(.95+hash1(id*3+1)*.1)})}
function voiceRadio(t){if(voicePlay([vId('rd',t)],{radio:1}))return;const m=t.match(/^All units, ([^,]+), /);if(m){const d=CONFIG.districts.find(D=>t.includes(D.name));voicePlay([vId('rd','All units.'),vId('rd',cap(m[1])+'.'),...(d?[vId('rd','In '+d.name+'.')]:[])],{radio:1})}}
BUS.on('say',({b,t})=>{if(!R.title)voiceOf(b,t)});BUS.on('radio',t=>{if(!R.title)voiceRadio(t)});
