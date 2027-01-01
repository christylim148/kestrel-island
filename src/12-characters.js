// ===== CHARACTERS =====
// Bodies, faces, hair and clothes are sculpted as distance fields at load, meshed, and skinned to one 27-bone skeleton.
// Everyone on screen is drawn by a few instanced meshes; bone matrices and colours live in two small textures.
const BN={hips:0,spine:1,chest:2,neck:3,head:4,jaw:5,eyeL:6,eyeR:7,lid:8,clavL:9,armL:10,foreL:11,handL:12,fingL:13,clavR:14,armR:15,foreR:16,handR:17,fingR:18,thighL:19,shinL:20,footL:21,toeL:22,thighR:23,shinR:24,footR:25,toeR:26};
const NB=27,BPAR=[-1,0,1,2,3,4,4,4,4,2,9,10,11,12,2,14,15,16,17,0,19,20,21,0,23,24,25];
const EYEY=1.640,EYEZ=0.070;
const BPOS=[[0,.95,0],[0,1.06,-.008],[0,1.24,-.014],[0,1.455,-.022],[0,1.545,-.004],[0,1.605,.012],[.0312,EYEY,EYEZ],[-.0312,EYEY,EYEZ],[0,EYEY,EYEZ],
  [.03,1.415,-.005],[.172,1.405,-.014],[.358,1.183,-.018],[.524,.985,-.002],[.582,.916,.006],[-.03,1.415,-.005],[-.172,1.405,-.014],[-.358,1.183,-.018],[-.524,.985,-.002],[-.582,.916,.006],
  [.093,.915,0],[.101,.500,.006],[.107,.086,-.014],[.114,.026,.112],[-.093,.915,0],[-.101,.500,.006],[-.107,.086,-.014],[-.114,.026,.112]];
const ARMD=[.642,-.7667],ARMA=Math.atan2(.642,.7667); // rest arm direction
const PART={skin:0,head:1,top:2,bottom:3,shoe:4,hair:5,eye:6,leather:7,metal:8,vis:9,under:10,vest:11,cap:12,lidp:13};
// ---- distance helpers ----
const sMin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*0.25}, sMax=(a,b,k)=>-sMin(-a,-b,k);
const dEll=(x,y,z,cx,cy,cz,a,b,c)=>{const X=(x-cx),Y=(y-cy),Z=(z-cz);const k0=Math.sqrt(X*X/(a*a)+Y*Y/(b*b)+Z*Z/(c*c)),k1=Math.sqrt(X*X/(a*a*a*a)+Y*Y/(b*b*b*b)+Z*Z/(c*c*c*c));return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1};
const dCone=(x,y,z,ax,ay,az,ra,bx2,by,bz,rb)=>{const dx=bx2-ax,dy=by-ay,dz=bz-az,l=dx*dx+dy*dy+dz*dz;const t=clamp01(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/l);return Math.hypot(x-ax-dx*t,y-ay-dy*t,z-az-dz*t)-lerp(ra,rb,t)};
const dBox=(x,y,z,cx,cy,cz,a,b,c,r)=>{const X=Math.abs(x-cx)-a+r,Y=Math.abs(y-cy)-b+r,Z=Math.abs(z-cz)-c+r;return Math.hypot(Math.max(X,0),Math.max(Y,0),Math.max(Z,0))+Math.min(Math.max(X,Y,Z),0)-r};
// ---- surface nets mesher ----
function meshSDF(f,b,h){ // b = [x0,y0,z0,x1,y1,z1]
  const nx=Math.ceil((b[3]-b[0])/h)+1,ny=Math.ceil((b[4]-b[1])/h)+1,nz=Math.ceil((b[5]-b[2])/h)+1;const V=new Float32Array(nx*ny*nz);let i=0;for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)V[i++]=f(b[0]+x*h,b[1]+y*h,b[2]+z*h);
  const id=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[];const sx=1,sy=nx,sz=nx*ny;const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];const o=[0,sx,sy,sx+sy,sz,sx+sz,sy+sz,sx+sy+sz];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const c=x+y*sy+z*sz;let m=0;for(let k=0;k<8;k++)if(V[c+o[k]]<0)m|=1<<k;if(m===0||m===255)continue;let X=0,Y=0,Z=0,n=0;for(const [a,d] of E){const ia=(m>>a)&1,ib=(m>>d)&1;if(ia===ib)continue;const va=V[c+o[a]],vb=V[c+o[d]],t=va/(va-vb);X+=lerp(a&1,d&1,t);Y+=lerp((a>>1)&1,(d>>1)&1,t);Z+=lerp((a>>2)&1,(d>>2)&1,t);n++}
    id[c]=P.length/3;P.push(b[0]+(x+X/n)*h,b[1]+(y+Y/n)*h,b[2]+(z+Z/n)*h)}
  const q=(a,b2,c,d,fl)=>{if(a<0||b2<0||c<0||d<0)return;if(fl)I.push(a,b2,c,a,c,d);else I.push(a,c,b2,a,d,c)};
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const c=x+y*sy+z*sz,v=V[c]<0;if(v!==V[c+sx]<0)q(id[c-sy-sz],id[c-sz],id[c],id[c-sy],v);if(v!==V[c+sy]<0)q(id[c-sx-sz],id[c-sx],id[c],id[c-sz],v);if(v!==V[c+sz]<0)q(id[c-sx-sy],id[c-sy],id[c],id[c-sx],v)}
  const N=new Float32Array(P.length),e=h*0.6;for(let k=0;k<P.length;k+=3){const x=P[k],y=P[k+1],z=P[k+2];const a=f(x+e,y,z)-f(x-e,y,z),b2=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(a,b2,c)||1;N[k]=a/l;N[k+1]=b2/l;N[k+2]=c/l;let d=clamp(f(x,y,z),-h*0.5,h*0.5);P[k]-=a/l*d;P[k+1]-=b2/l*d;P[k+2]-=c/l*d;
    for(let it=0;it<2;it++){const X=P[k],Y=P[k+1],Z=P[k+2],v=f(X,Y,Z);if(Math.abs(v)<h*.03)break;const g0=f(X+e*.5,Y,Z)-f(X-e*.5,Y,Z),g1=f(X,Y+e*.5,Z)-f(X,Y-e*.5,Z),g2=f(X,Y,Z+e*.5)-f(X,Y,Z-e*.5),q2=Math.hypot(g0,g1,g2)||1;d=clamp(v,-h*.4,h*.4);P[k]-=g0/q2*d;P[k+1]-=g1/q2*d;P[k+2]-=g2/q2*d}}
  return{P,N,I}}
// ---- anatomy ----
// b: body build {f female 0..1, fat, mus, sh shoulder width}
function torsoD(x,y,z,b,o=0){const ax=Math.abs(x),F=b.f,g=b.fat;
  let d=dEll(x,y,z,0,1.285,-.006,.158*b.sh+o+g*.018,.165+o,.108+o+g*.02);
  d=sMin(d,dCone(ax,y,z,0,1.432,-.022,.050+o,.138*b.sh,1.370,-.014,.041+o*.8),.045);
  d=sMin(d,dEll(x,y,z,0,1.10,.002+g*.022,.134-F*.014+o+g*.045,.16+o,.092+o+g*.055),.07);
  d=sMin(d,dEll(x,y,z,0,.955,-.006,.150+F*.012+o+g*.03,.115+o,.104+o+g*.03),.07);
  d=sMin(d,dEll(ax,y,z,.070,.905,-.045,.080+o+F*.006+g*.015,.085+o,.074+o+g*.015),.045);
  if(F<.5)d=sMin(d,dEll(ax,y,z,.068,1.315,.062,.072+o,.052+o,.040+o+b.mus*.008),.05);else d=sMin(d,dEll(ax,y,z,.066,1.285,.074,.060+o,.060+o,.052+o),.045);
  return d}
function armD(x,y,z,b,o=0){const X=Math.abs(x),m=b.mus,g=b.fat;let d=dCone(X,y,z,.160,1.372,-.014,.042+m*.005+o*.8+g*.006,.358,1.183,-.018,.036+o+g*.006);d=sMin(d,dEll(X,y,z,.172,1.352,-.014,.042+m*.006+o*.7,.058+o*.7,.048+o*.7),.03);d=sMin(d,dCone(X,y,z,.358,1.183,-.018,.038+o+g*.004,.524,.985,-.002,.0245+o),.03);d=sMin(d,dEll(X,y,z,.400,1.133,-.014,.040+o,.052+o,.038+o),.03);return d}
function legD(x,y,z,b,o=0,ob=o){const X=Math.abs(x),g=b.fat;const t=clamp01((.92-y)/.85);const k=lerp(o,ob,t);let d=dCone(X,y,z,.090,.90,-.002,.082+k+g*.016+b.f*.004,.101,.500,.006,.050+k+g*.006);d=sMin(d,dCone(X,y,z,.101,.500,.006,.049+k,.107,.086,-.014,.033+k),.03);d=sMin(d,dEll(X,y,z,.105,.365,-.022,.046+k,.105+k,.044+k),.04);return d}
const neckD=(x,y,z,b,o=0)=>dCone(x,y,z,0,1.38,-.026,.054+o-b.f*.009+b.fat*.008,0,1.56,-.006,.046+o-b.f*.008+b.fat*.008);
function handD(x,y,z){const X=Math.abs(x);const a=ARMD,wx=.524,wy=.985,wz=-.002;const u=(X-wx)*a[0]+(y-wy)*a[1],v=(X-wx)*-a[1]+(y-wy)*a[0],w=z-wz; // u along the arm, v outward across thickness, w forward
  let d=dBox(u,v,w,.050,0,.003,.045,.0125,.038,.0115);d=sMin(d,dCone(u,v,w,-.02,0,0,.0235,.02,0,0,.021),.02);
  for(let i=0;i<4;i++){const q=-.0295+i*.0208,l=[.062,.078,.082,.071][i],r=[.0074,.0084,.0087,.0085][i];d=sMin(d,dCone(u,v,w,.088,0,q,r+.0008,.088+l,-.010,q*1.08+.001,r*.82),.006)}
  d=sMin(d,dCone(u,v,w,.022,-.004,.032,.0125,.074,-.014,.066,.0085),.012);return d}
function foldN(x,y,z,k){return Math.sin(y*88+Math.sin(x*31+z*23)*2.2+noise2(x*16,y*16+z*9)*3)*k}
// ---- heads. local origin at eye level, z forward ----
function headF(h){return(x,y0,z)=>{const y=y0-EYEY,X=Math.abs(x);const w=h.w,j=h.jaw,n=h.nose;
  let d=dEll(x,y,z,0,.037,-.018,.0735*w,.081,.094);d=sMin(d,dEll(x,y,z,0,-.034,.022,.0585*w,.080*h.len,.064),.045);
  d=sMin(d,dCone(X,y,z,.049*j,-.052*h.len,-.004,.020,.016*j,-.097*h.len,.054,.0185),.028);d=sMin(d,dEll(x,y,z,0,-.1015*h.len,.0635+h.chin,.0185*j,.0145,.0165),.02);
  d=sMin(d,dEll(X,y,z,.0425*w,-.022,.050,.021,.017,.020+h.cheek),.026);
  d=sMin(d,dCone(X,y,z,.012,.0205,.0755+h.brow*.5,.0095,.044,.0195,.0585,.0085+h.brow),.02);
  d=sMax(d,-dEll(X,y,z,.0312,-.001,.0895,.0185,.0128,.0150),.013);
  // eyelids: a shell round each eye with an almond opening
  d=sMin(d,Math.hypot(X-.0312,y,z-.0700)-.0147,.006);d=sMax(d,-dEll(X,y+(X-.0312)*-.10,z,.0312,-.0008,.0870,.0131,.0045*h.eye,.0150),.0022);
  // nose
  d=sMin(d,dCone(x,y,z,0,.012,.0790,.0072,0,-.029,.0985+n*.006,.0098),.014);d=sMin(d,dEll(x,y,z,0,-.0325,.1005+n*.006,.0112*h.nw,.0100,.0110),.009);d=sMin(d,dEll(X,y,z,.0112*h.nw,-.0365,.0905+n*.003,.0082,.0076,.0094),.007);d=sMax(d,-dEll(X,y,z,.0060*h.nw,-.0445,.0955+n*.004,.0033,.0042,.0052),.004);
  // mouth
  d=sMin(d,dEll(x,y,z,0,-.0605,.0700,.0300,.0235,.0170),.018);d=sMin(d,dEll(x,y+X*X*3.2,z,0,-.0555,.0845,.0235,.0046*h.lip,.0066),.006);d=sMin(d,dEll(x,y-X*X*5,z,0,-.0665,.0832,.0205,.0060*h.lip,.0072),.006);
  d=sMax(d,-dCone(X,y+X*.03,z,0,-.0610,.0935,.0016,.0245,-.0610,.0830,.0012),.0045);d=sMax(d,-dEll(x,y,z,0,-.0785,.0905,.020,.0045,.0075),.012);
  // ears
  { const ey=y+.004,ez=z+.010;const c=Math.cos(.28),s=Math.sin(.28);const a=X-.0745*w,yy=ey*c-ez*s,zz=ey*s+ez*c;let e=dEll(a-yy*.05,yy,zz,0.0035,0,0,.0075,.0305,.0175);e=sMax(e,-dEll(a-yy*.05,yy,zz,.0115,.003,.003,.0070,.0195,.0100),.004);d=sMin(d,e,.007) }
  if(h.age>.4){d+=Math.max(0,Math.sin(y*620)-.3)*.0004*smooth(.03,.055,y)*h.age;d+=.0012*h.age*smooth(.006,.0,Math.abs(X-.030+y*.35+.002))*smooth(-.065,-.03,y)*smooth(-.028,-.04,y)*0+0}
  return d}}
const HEADS=[ // four male, four female
  {f:0,w:.97,jaw:.96,nose:.4,nw:1.05,len:1,chin:.002,cheek:0,brow:.0018,eye:.98,lip:.9,age:.2},{f:0,w:1.0,jaw:1.06,nose:-.2,nw:1.22,len:.98,chin:.001,cheek:.002,brow:.0024,eye:.92,lip:1.25,age:.2},
  {f:0,w:.94,jaw:.90,nose:.9,nw:.95,len:1.05,chin:.003,cheek:-.001,brow:.0014,eye:1,lip:.8,age:.8},{f:0,w:.985,jaw:.94,nose:.0,nw:1.12,len:1.0,chin:0,cheek:.001,brow:.0008,eye:.86,lip:1.05,age:.3},
  {f:1,w:.92,jaw:.76,nose:.0,nw:.92,len:.95,chin:-.002,cheek:.002,brow:-.0014,eye:1.18,lip:1.22,age:0},{f:1,w:.945,jaw:.82,nose:-.4,nw:1.12,len:.94,chin:-.001,cheek:.003,brow:-.0012,eye:1.10,lip:1.45,age:.1},
  {f:1,w:.915,jaw:.78,nose:.5,nw:.90,len:.99,chin:0,cheek:.001,brow:-.0008,eye:1.12,lip:1.0,age:.75},{f:1,w:.95,jaw:.80,nose:-.3,nw:1.05,len:.95,chin:-.002,cheek:.003,brow:-.0014,eye:.96,lip:1.15,age:.1}];
// ---- hair and hats ----
const strand=(x,y,z,k,a=1)=>{const t=Math.atan2(x,z+.02);return(Math.sin(t*46+y*30*a+noise2(x*60,y*40)*2.4)*.5+Math.sin(t*97+y*50*a)*.3)*k};
const HAIR={
  crop:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.043,-.020,.0785,.0855,.0995)+strand(x,h,z,.0022);const line=.056+.010*smooth(.018,.045,Math.abs(x))-.030*smooth(.052,.070,Math.abs(x))+noise2(x*150,3)*.003-smooth(.02,-.05,z)*.125;d+=smooth(.022,0,h-line)*.0045;return sMax(d,line-h,.004)},
  part:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x-.004,h,z,0,.050,-.016,.0835,.0885,.1035)+strand(x*1.4,h,z,.0030);d=sMin(d,dEll(x,h,z,.022,.098,.040,.050,.024,.046)+strand(x,h,z,.002),.02);const line=.058-.016*smooth(-.01,.05,x)-.026*smooth(.054,.070,Math.abs(x))+noise2(x*120,7)*.003-smooth(.03,-.04,z)*.125;d+=smooth(.018,0,h-line)*.0040;return sMax(d,line-h,.005)},
  curly:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.055,-.022,.098,.100,.112)+noise3(x*70,h*70,z*70)*.010;const line=.046-smooth(.03,-.03,z)*.115;return sMax(d,line-h,.012)},
  bob:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.046,-.018,.0835,.0885,.102)+strand(x,h,z,.0026);let s=dEll(x,h,z,0,-.045,-.032,.094,.105,.080)+strand(x,h,z,.0035);s=sMax(s,-.118-h,.012);s=sMax(s,z-.034+Math.max(0,h)*.2,.012);d=sMin(d,s,.02);const f=sMax(-(h-.046-.02*Math.abs(x)*4*.2),z-.028,.004);const pt=.060-.020*smooth(.0,.05,Math.abs(x-.022))-smooth(.050,.074,Math.abs(x))*.10;return sMax(d,z>.015?pt-h:-1,.006)},
  long:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.046,-.018,.0835,.0885,.102)+strand(x,h,z,.0026);let s=dBox(x,h,z,0,-.115,-.066,.088-smooth(-.1,-.27,h)*.020,.165,.040,.034)+strand(x*1.2,h*.4,z,.0050,.3);s=sMin(s,dCone(Math.abs(x),h,z,.074,.02,-.005,.022,.082,-.20,.010,.017)+strand(x,h*.4,z,.003,.3),.02);d=sMin(d,s,.03);const pt=.062-.018*smooth(.0,.05,Math.abs(x-.015))-smooth(.050,.073,Math.abs(x))*.34;return sMax(d,z>.015?pt-h:-1,.006)},
  tail:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.043,-.020,.0785,.0855,.0995)+strand(z*.6,h,x,.0018);d=sMax(d,.050-h-smooth(.03,-.05,z)*.115,.006);d=sMin(d,dCone(x,h,z,0,.055,-.110,.020,0,-.02,-.150,.026)+strand(x,h*.4,z,.003,.3),.012);return sMin(d,dCone(x,h,z,0,-.02,-.150,.026,0,-.150,-.135,.010)+strand(x,h*.4,z,.003,.3),.01)},
  bun:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.043,-.020,.0785,.0855,.0995)+strand(z*.6,h,x,.0018);d=sMax(d,.050-h-smooth(.03,-.05,z)*.115,.006);return sMin(d,dEll(x,h,z,0,.060,-.120,.034,.032,.030)+strand(x,z*2,h,.003),.012)},
  recede:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.040,-.020,.0785,.082,.0985)+strand(x,h,z,.0018);d=sMax(d,-.060-h,.01);d=sMax(d,-(dEll(x,h,z,0,.125,.03,.064,.085,.115)),.012);return sMax(d,z>.0?.050-h-smooth(.05,.075,Math.abs(x))*.09:-.07-h,.008)},
  cap:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.070,-.016,.0865,.056,.104);d=sMax(d,.042-h,.004);d=sMin(d,sMax(dEll(x,h,z,0,.108,-.010,.120,.028,.128),.098-h,.01),.012);const br=sMax(sMax(Math.abs(h-.047+(z-.09)*.42)-.0028,hyp(x*.92,z-.052)-.098,.003),.072-z,.003);return Math.min(d,br)},
  beanie:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.048,-.018,.0850,.0930,.1025)+Math.sin(Math.atan2(x,z+.02)*60)*.0011;d=sMax(d,.030-h-smooth(.02,-.05,z)*.03,.006);return sMin(d,sMax(dEll(x,h,z,0,.045,-.018,.0895,.095,.107),Math.abs(h-.046+smooth(.02,-.05,z)*.02)-.016,.004),.004)},
  ball:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.046,-.018,.0845,.0885,.1025);d=sMax(d,.044-h-smooth(.02,-.06,z)*.03,.004);const br=sMax(sMax(Math.abs(h-.049+x*x*3.2+(z-.09)*.12)-.0026,hyp(x*1.05,z-.070)-.082,.003),.060-z,.003);return Math.min(d,br)},
  hard:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.050,-.016,.097,.098,.118);d=Math.min(d,sMax(Math.abs(x)-.012,dEll(x,h,z,0,.050,-.016,.102,.106,.124),.004));d=sMax(d,.044-h,.004);return Math.min(d,sMax(Math.abs(h-.046)-.003,hyp(x,(z+.004)*.84)-.112,.003))},
  helm:y=>(x,Y,z)=>{const h=Y-EYEY;let d=dEll(x,h,z,0,.045,-.018,.103,.102,.122);d=sMax(d,.034-h-smooth(.03,-.02,z)*.085,.008);return d},
};
const HAIRK=['none','crop','part','curly','bob','long','tail','bun','recede','cap','beanie','ball','hard','helm'];
// ---- outfits: list of layers ----
const cuffAt=(x,y,t)=>(Math.abs(x)-.172)*ARMD[0]+(y-1.405)*ARMD[1]-t; // >0 beyond distance t along the arm
function outfitLayers(k,b){const L=[];const add=(part,f,box,h=.0145)=>L.push({part,f,box,h});const T=[-.70,.80,-.24,.70,1.60,.26];
  const top=(o,hem,cuff,neck,fold,extra,flare=k==='shirt'||k==='police'||k==='tactical'||k==='worker'||k==='skirt'?0:.013)=>(x,y,z)=>{let d=torsoD(x,y,z,b,o);d=sMin(d,sMax(armD(x,y,z,b,o),cuffAt(x,y,cuff),.006),.030);d-=flare*smooth(1.06,.93,y);d=sMin(d,neckD(x,y,z,b,o*.7),.03);const nk=y-neck-Math.abs(x)*.16+Math.max(0,z+.02)*.42,ed=Math.min(Math.abs(nk),Math.abs(hem-y),Math.abs(cuffAt(x,y,cuff)));d-=.0035*smooth(.026,.014,ed);d+=smooth(.012,.05,ed)*foldN(x,y,z,fold)*(.35+smooth(.06,.0,Math.abs(cuffAt(x,y,.29)))+smooth(1.12,1.0,y)*.6);if(extra)d=extra(d,x,y,z);d=sMax(d,hem-y,.008);return sMax(d,nk,.006)};
  const legs=(o,ob,waist,ankle,fold)=>(x,y,z)=>{let d=sMin(torsoD(x,y,z,b,o),legD(x,y,z,b,o,ob),.035);d+=foldN(x,y,z,fold)*(.3+smooth(.08,0,Math.abs(y-.5))+smooth(.2,.08,y));d=sMax(d,y-waist,.006);d=sMax(d,ankle-y,.006);if(y<.80)d=Math.max(d,.006-Math.abs(x));return d};
  const shoe=(o,ank)=>(x,y,z)=>{const X=Math.abs(x);let d=dCone(X,y,z,.108,.052,-.030,.040+o,.116,.036,.120,.032+o*.8);d=sMin(d,dEll(X,y,z,.118,.036,.140,.041+o,.032+o,.052+o),.03);d=sMin(d,dCone(X,y,z,.107,ank,-.016,.040+o,.108,.05,-.020,.043+o),.03);d=sMax(d,y-ank,.005);d=sMax(d,-y+.004,.003);return Math.min(d,sMax(sMax(dEll(X,y,z,.114,.012,.050,.049+o,.10,.140+o),y-.022,.003),.001-y,.002))};
  const skin=cuff=>{add('skin',(x,y,z)=>{let d=armD(x,y,z,b,0);d=sMin(d,handD(x,y,z),.012);return sMax(d,-cuffAt(x,y,cuff-.03),.004)},[-.72,.76,-.09,.72,1.42,.10],.0082);add('skin',(x,y,z)=>sMax(sMax(sMin(neckD(x,y,z,b,0),torsoD(x,y,z,b,-.004),.03),1.30-y,.004),y-1.60,.004),[-.16,1.28,-.15,.16,1.62,.14],.011)};
  const collar=(p,o,y0)=>add(p,(x,y,z)=>{let d=Math.abs(neckD(x,y,z,b,o))-.004;const yy=y+Math.max(0,z+.02)*.42;d=sMax(d,y0-yy,.004);d=sMax(d,yy-y0-.034,.004);return z>.02?sMax(d,.010-Math.abs(x)+(1.44-y)*.2,.004):d},[-.12,1.34,-.13,.12,1.54,.10],.0075);
  if(k==='tee'){skin(.17);add('top',top(.011,.90,.165,1.462,.0022),T);add('bottom',legs(.012,.020,.945,.075,.0030),[-.26,.05,-.2,.26,1.02,.18]);add('shoe',shoe(.004,.10),[-.18,-.01,-.10,.18,.12,.21],.0095)}
  else if(k==='shirt'){skin(.55);add('top',top(.013,.945,.535,1.468,.0026),T);collar('top',.013,1.445);add('bottom',legs(.012,.022,.995,.062,.0024),[-.26,.04,-.2,.26,1.03,.18]);add('leather',(x,y,z)=>sMax(Math.abs(y-.975)-.018,torsoD(x,y,z,b,.0185),.003),[-.24,.94,-.2,.24,1.01,.2],.010);add('shoe',shoe(.003,.09),[-.18,-.01,-.10,.18,.12,.21],.0095)}
  else if(k==='hoodie'){skin(.56);add('top',top(.026,.88,.545,1.475,.0036,(d,x,y,z)=>{d=sMin(d,sMax(dEll(x,y,z,0,1.455,-.060,.118,.070,.085),-(dEll(x,y,z,0,1.51,-.045,.085,.062,.062)),.012),.02);return sMin(d,dBox(x,y,z,0,1.0,.135+b.fat*.05,.105,.062,.022,.02),.014)}),T);add('bottom',legs(.013,.022,.945,.075,.0032),[-.26,.05,-.2,.26,1,.18]);add('shoe',shoe(.007,.11),[-.19,-.01,-.11,.19,.13,.22],.0095)}
  else if(k==='jacket'){skin(.56);add('under',top(.012,1.0,.30,1.462,.001),[-.32,.98,-.2,.32,1.6,.24],.013);add('top',top(.028,.865,.55,1.470,.0032,(d,x,y,z)=>{if(z>0){const open=.012+Math.max(0,y-1.08)*.16;d=sMax(d,open-Math.abs(x),.006)}return d}),T);collar('top',.026,1.440);add('bottom',legs(.012,.021,.945,.065,.0026),[-.26,.04,-.2,.26,1.02,.18]);add('shoe',shoe(.004,.10),[-.18,-.01,-.10,.18,.12,.21],.0095)}
  else if(k==='coat'){skin(.57);add('under',top(.012,1.05,.25,1.475,.001),[-.32,1.02,-.2,.32,1.6,.24],.013);add('top',top(.032,.50,.56,1.478,.0036,(d,x,y,z)=>{if(y<1.0){const t=clamp01((1.02-y)/.5);d=sMin(d,(hyp(x/1.28,z)-lerp(.128,.172,t)-b.fat*.035)*.9,.03)}if(z>0){const open=.008+Math.max(0,y-1.18)*.20;d=sMax(d,open-Math.abs(x),.006)}return d}),[-.70,.46,-.26,.70,1.62,.28],.016);collar('top',.032,1.440);add('bottom',legs(.011,.019,.945,.065,.002),[-.26,.04,-.2,.26,1.02,.18]);add('shoe',shoe(.004,.12),[-.18,-.01,-.10,.18,.14,.21],.0095)}
  else if(k==='dress'){skin(.17);add('skin',(x,y,z)=>sMax(sMax(legD(x,y,z,b,0),y-.62,.004),.06-y,.004),[-.18,.05,-.12,.18,.64,.1],.011);add('top',top(.010,.94,.13,1.448,.0014),T);add('top',(x,y,z)=>{const t=clamp01((1.02-y)/.5),r=lerp(.150,.215,Math.sqrt(t)),a=Math.atan2(x,z);let d=(hyp(x,z*1.25)-r-Math.sin(a*11)*.010*t)*.8;return sMax(sMax(d,y-1.03,.01),.52-y,.006)},[-.27,.49,-.24,.27,1.06,.24],.014);add('shoe',shoe(.0,.055),[-.18,-.01,-.10,.18,.09,.21],.0095)}
  else if(k==='skirt'){skin(.55);add('skin',(x,y,z)=>sMax(sMax(legD(x,y,z,b,.001),y-.60,.004),.06-y,.004),[-.18,.05,-.12,.18,.62,.1],.011);add('top',top(.012,.965,.54,1.468,.0022),T);collar('top',.012,1.445);add('bottom',(x,y,z)=>{const t=clamp01((1.0-y)/.46);let d=(hyp(x,z*1.22)-lerp(.158,.176,t))*.85+foldN(x,y,z,.001);return sMax(sMax(d,y-1.0,.01),.515-y,.006)},[-.24,.48,-.22,.24,1.03,.22],.014);add('shoe',shoe(.0,.055),[-.18,-.01,-.10,.18,.09,.21],.0095)}
  else if(k==='shorts'){skin(.17);add('skin',(x,y,z)=>sMax(sMax(legD(x,y,z,b,0),y-.62,.004),.05-y,.004),[-.18,.04,-.12,.18,.64,.1],.011);add('top',top(.012,.89,.17,1.462,.0024),T);add('bottom',legs(.016,.044,.945,.52,.0034),[-.28,.48,-.2,.28,1.02,.2]);add('shoe',shoe(.004,.08),[-.18,-.01,-.10,.18,.11,.21],.0095)}
  else if(k==='police'||k==='tactical'){const tac=k==='tactical';skin(tac?.57:.555);add('top',top(.015,.955,.54,1.468,.0026),T,.0125);collar('top',.015,1.445);add('bottom',legs(.015,.026,.99,.075,.0030),[-.27,.05,-.2,.27,1.03,.19]);
    add('vest',(x,y,z)=>{let d=torsoD(x,y,z,b,.040);d=sMax(d,1.02-y+Math.abs(x)*.05,.010);d=sMax(d,y-1.425+smooth(.05,.12,Math.abs(x))*-.0+smooth(.0,.07,.095-Math.abs(x))*.085*(z>0?1:.5),.012);d=sMax(d,Math.abs(x)-.176*b.sh,.02);d=Math.min(d,dBox(x,y,z,.075,1.20,.145+b.f*.016+b.fat*.05,.040,.050,.018,.010));d=Math.min(d,dBox(x,y,z,-.078,1.17,.140+b.f*.014+b.fat*.05,.034,.040,.018,.010));if(tac)d=Math.min(d,dBox(x,y,z,0,1.12,.145+b.fat*.05,.13,.055,.022,.010));return Math.min(d,dBox(x,y,z,-.092,1.355,.108+b.f*.012,.021,.045,.016,.008))},[-.24,.98,-.22,.24,1.47,.24],.0105);
    add('leather',(x,y,z)=>{let d=sMax(Math.abs(y-.965)-.027,torsoD(x,y,z,b,.027),.004);for(const [a,w,h] of[[.35,.026,.045],[.85,.022,.05],[-.55,.030,.042],[-1.0,.02,.055],[2.2,.028,.045],[-2.3,.028,.04]]){const R=.168+b.fat*.045,cx=Math.sin(a)*R,cz=Math.cos(a)*R*.78;const u=(x-cx)*Math.cos(a)-(z-cz)*Math.sin(a),v=(x-cx)*Math.sin(a)+(z-cz)*Math.cos(a);d=Math.min(d,dBox(u,y,v,0,.945,.006,w,h,.024,.009))}const X=-x;d=Math.min(d,dBox(X,y,z,.205+b.fat*.035,.905,-.005,.021,.078,.040,.012));return d},[-.29,.80,-.24,.29,1.03,.24],.0105);
    add('metal',(x,y,z)=>Math.min(dBox(x,y,z,.072,1.335,.122+b.f*.022,.021,.026,.006,.004),dBox(X2(x),y,z,.205+b.fat*.035,1.0-.012,-.028,.013,.035,.014,.007)),[-.25,.93,-.06,.12,1.38,.17],.0062);add('shoe',shoe(.008,.17),[-.19,-.01,-.11,.19,.19,.22],.0095)}
  else if(k==='worker'){skin(.56);add('top',top(.016,.93,.545,1.468,.0028),T);collar('top',.016,1.445);add('vis',(x,y,z)=>{let d=torsoD(x,y,z,b,.032);d=sMax(d,.90-y,.006);d=sMax(d,y-1.44+smooth(0,.06,.085-Math.abs(x))*.10*(z>0?1:.4),.01);d=sMax(d,Math.abs(x)-.172*b.sh,.012);return z>0?sMax(d,.006-Math.abs(x),.004):d},[-.24,.87,-.22,.24,1.47,.24],.013);add('bottom',legs(.016,.028,.985,.075,.0034),[-.27,.05,-.2,.27,1.02,.19]);add('shoe',shoe(.009,.15),[-.19,-.01,-.11,.19,.17,.22],.0095)}
  return L}
const X2=x=>-x;
const OUTFITS=['tee','shirt','hoodie','jacket','coat','dress','skirt','shorts','police','worker','tactical'];
const BUILDS=[{f:0,fat:.05,mus:1,sh:1.04},{f:0,fat:.95,mus:.4,sh:1.05},{f:1,fat:0,mus:0,sh:.90},{f:1,fat:.75,mus:0,sh:.95}];
function skinWeights(x,y,z,part,out){ // up to 4 bones
  const X=Math.abs(x),L=x>=0,o=out;o.length=0;const add=(b,w)=>{if(w>.004)o.push([b,w])};
  const s=(X-.172)*ARMD[0]+(y-1.405)*ARMD[1],pd=Math.hypot((X-.172)*-ARMD[1]+(y-1.405)*ARMD[0],z+.01);
  let arm=smooth(.112,.072,pd)*smooth(-.035,.085,s);if(X>.30&&y>.72)arm=1;if(part==='shoe'||part==='bottom')arm=0;
  const A=L?10:15;
  if(arm>0){const e=smooth(.255,.325,s),w=smooth(.535,.565,s),f=smooth(.640,.668,s);add(A,arm*(1-e));add(A+1,arm*e*(1-w));add(A+2,arm*w*(1-f));add(A+3,arm*f)}
  const r=1-arm;if(r>.004){
    if(y>.985&&part!=='bottom'||y>1.02){const h=smooth(1.00,1.10,y),c=smooth(1.13,1.28,y),n=smooth(1.435,1.485,y),hd=smooth(1.51,1.575,y);const cl=smooth(.05,.13,X)*smooth(1.30,1.39,y)*(1-n)*.55;add(0,r*(1-h));add(1,r*h*(1-c));add(2,r*c*(1-n)*(1-cl));add(L?9:14,r*c*cl);add(3,r*n*(1-hd));add(4,r*hd)}
    else{const lg=smooth(.985,.80,y),sd=y<.78&&(part==='top')||part==='bottom'&&y>.5?smooth(-.07,.07,x):(L?1:0);add(0,r*(1-lg));for(const [T,w] of[[19,sd],[23,1-sd]]){if(w<.004)continue;const k=smooth(.555,.445,y),a=smooth(.125,.070,y),t=part==='shoe'?smooth(.085,.125,z):0;const loose=(part==='top')?.35:1;add(T,r*lg*w*(1-k*loose));add(T+1,r*lg*w*k*loose*(1-a));add(T+2,r*lg*w*k*loose*a*(1-t));add(T+3,r*lg*w*k*loose*a*t)}}}
  if(part==='hair'||part==='head'||part==='cap'){o.length=0;const n=smooth(1.555,1.47,y);o.push([4,1-n]);if(n>0)o.push([3,n]);if(part==='head'){const j=smooth(1.582,1.566,y)*smooth(.015,.05,z)*smooth(1.47,1.50,y);if(j>0){o.length=0;o.push([4,1-j*.9],[5,j*.9])}}}
  o.sort((a,b)=>b[1]-a[1]);if(o.length>4)o.length=4;let t=0;for(const q of o)t+=q[1];for(const q of o)q[1]/=t||1;return o}
function packGeo(parts){ // parts: [{m,part}] -> one buffer geometry
  let nv=0,ni=0;for(const p of parts){nv+=p.m.P.length/3;ni+=p.m.I.length}const P=new Float32Array(nv*3),N=new Int8Array(nv*4),pt=new Uint8Array(nv*4),B=new Uint8Array(nv*4),G=new Uint8Array(nv*4),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,i=0;const w=[];
  for(const {m,part,bone} of parts){const v0=v;for(let k=0;k<m.P.length;k+=3,v++){P[v*3]=m.P[k];P[v*3+1]=m.P[k+1];P[v*3+2]=m.P[k+2];N[v*4]=m.N[k]*127;N[v*4+1]=m.N[k+1]*127;N[v*4+2]=m.N[k+2]*127;pt[v*4]=PART[part];if(bone!==undefined){B[v*4]=typeof bone==='function'?bone(m.P[k]):bone;G[v*4]=255}else{skinWeights(m.P[k],m.P[k+1],m.P[k+2],part,w);let left=255;for(let q=0;q<w.length;q++){B[v*4+q]=w[q][0];const g=q===w.length-1?left:Math.round(w[q][1]*255);G[v*4+q]=g;left-=g}}}for(const q of m.I)I[i++]=q+v0}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('aPart',new THREE.BufferAttribute(pt,4));g.setAttribute('aB',new THREE.BufferAttribute(B,4));g.setAttribute('aG',new THREE.BufferAttribute(G,4,true));g.setIndex(new THREE.BufferAttribute(I,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);return g}
function sphereMesh(cx,cy,cz,r,n,m,sel){const P=[],N=[],I=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=i/n*TAU,p=j/m*Math.PI,x=Math.sin(p)*Math.cos(a),y=Math.cos(p),z=Math.sin(p)*Math.sin(a);P.push(cx+x*r,cy+y*r,cz+z*r);N.push(x,y,z)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;if(sel&&!sel(P[a*3]-cx,P[a*3+1]-cy,P[a*3+2]-cz))continue;I.push(a,b,c,b,d,c)}return{P,N,I}}
const CR={rows:0,max:340,meshes:new Map(),geos:new Map(),free:[],org:new THREE.Vector3(),q:0};
function headGeo(i,lod){const h=HEADS[i],f=headF(h);const cell=[.0044,.0088,.022][lod];const parts=[{m:meshSDF((x,y,z)=>sMax(f(x,y,z),1.50-y,.01),[-.10,1.49,-.13,.10,1.78,.13],cell),part:'head'}];
  // neck joins the collar
  if(lod<2){for(const s of[1,-1]){parts.push({m:sphereMesh(s*.0312,EYEY,EYEZ,.0130,lod?10:20,lod?8:14,(x,y,z)=>z>-.004),part:'eye',bone:s>0?6:7});parts.push({m:sphereMesh(s*.0312,EYEY,EYEZ,.0139,lod?10:18,lod?8:14,(x,y,z)=>y>-.0015&&z>-.004),part:'lidp',bone:8})}}
  return packGeo(parts)}
function hairGeo(k,lod){const cell=[.0062,.0120,.027][lod];const hat=['cap','beanie','ball','hard','helm'].includes(k);const low=k==='long'?1.34:k==='bob'?1.50:k==='tail'?1.47:1.53;return packGeo([{m:meshSDF(HAIR[k](0),[-.15,low,-.20,.15,1.79,.17],cell),part:hat?'cap':'hair'}])}
function bodyGeo(o,bi,lod){const b=BUILDS[bi],L=outfitLayers(o,b),parts=[];const k=[1,2.1,4.6][lod];for(const l of L){if(lod===2&&['metal','under'].includes(l.part))continue;parts.push({m:meshSDF(l.f,l.box,Math.max(l.h*k,lod===2?.056:0)),part:l.part})}return packGeo(parts)}
// ---- shader ----
const GL_SKIN=/*glsl*/`
uniform highp sampler2D uBones;uniform sampler2D uLook;attribute vec4 aPart,aB,aG;attribute float aRow;varying vec3 vRest,vRN;flat varying float vPart;flat varying int vRow;varying vec3 vWP;
mat4 bm(float b){int x=int(b+.5)*3,y=int(aRow+.5);vec4 a=texelFetch(uBones,ivec2(x,y),0),c=texelFetch(uBones,ivec2(x+1,y),0),d=texelFetch(uBones,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 skinM(){return bm(aB.x)*aG.x+(aG.y>.001?bm(aB.y)*aG.y:mat4(0.))+(aG.z>.001?bm(aB.z)*aG.z:mat4(0.))+(aG.w>.001?bm(aB.w)*aG.w:mat4(0.));}
`;
function crowdMaterial(){return lit(new THREE.MeshPhysicalMaterial({roughness:0.8,sheen:0.0,specularIntensity:0.8}),{key:'crowd',uniforms:{uBones:{value:CR.bt},uLook:{value:CR.lt}},vertHead:GL_SKIN,
  vertNormal:'mat4 sk=skinM();objectNormal=mat3(sk)*objectNormal;',vert:'vRest=position;vRN=normal;vPart=aPart.x;vRow=int(aRow+.5);transformed=(sk*vec4(position,1.)).xyz;',
  fragHead:/*glsl*/`varying vec3 vRest,vRN;flat varying float vPart;flat varying int vRow;varying vec3 vWP;uniform sampler2D uLook,uSigns;uniform vec4 uPol;float cR,cM,cAO;vec3 cE;vec3 cN;
  vec4 lk(int i){return texelFetch(uLook,ivec2(i,vRow),0);}
  vec3 fab(float l,vec2 uv,float s,out vec3 n){vec4 a=texture(uAlb,vec3(uv*s,l)),m=texture(uNrm,vec3(uv*s,l));n=vec3(m.xy*2.-1.,1.);return a.rgb;}
  float ln(float d,float w){return 1.-smoothstep(w*.6,w*1.4,abs(d));}
  vec3 person(){vec3 p=vRest;float part=floor(vPart+.5);vec4 l0=lk(0),l1=lk(1),l2=lk(2),l3=lk(3),l4=lk(4),l5=lk(5);cM=0.;cAO=1.;cE=vec3(0.);cN=vec3(0.);
    vec3 skin=l0.rgb*l0.rgb,top=l1.rgb*l1.rgb,bot=l2.rgb*l2.rgb,hair=l3.rgb*l3.rgb,sho=l4.rgb*l4.rgb;float pat=floor(l1.a*255.+.5),age=l0.a,sex=l3.a,stub=l2.a,out1=floor(l4.a*255.+.5);
    float side=atan(p.x,p.z);vec2 cuv=vec2(abs(p.x)>.22?length(p.xz):side*.16,p.y);vec3 n;
    if(part==0.||part==1.||part==13.){
      vec3 c=skin;float X=abs(p.x),y=p.y-${EYEY.toFixed(3)};cR=.52;float mott=fb(p.xy*46.+p.z*31.);c*=.93+.14*mott;vec3 red=vec3(1.10,.82,.76);
      if(part==1.){
        float ck=exp(-(pow((X-.040)/.020,2.)+pow((y+.030)/.020,2.)))*step(.03,p.z);c*=mix(vec3(1.),red,ck*.55);c*=mix(vec3(1.),red,exp(-(pow(X/.014,2.)+pow((y+.034)/.012,2.)))*step(.085,p.z)*.55);
        float eyeS=exp(-(pow((X-.0312)/.019,2.)+pow((y-.001)/.0125,2.)))*step(.05,p.z);c*=mix(vec3(1.),vec3(.80,.70,.68),eyeS*(.45+.35*age));
        float lx=X/.0245;float tp=sqrt(max(0.,1.-lx*lx));float lipU=smoothstep(1.15,.75,abs(y+.0572+X*X*2.2-.0009*cos(X*300.))/(.0052*tp+.0002)),lipL=smoothstep(1.15,.70,abs(y+.0662-X*X*6.)/(.0066*tp+.0002));float lp=clamp(lipU+lipL,0.,1.)*step(.06,p.z)*smoothstep(1.,.86,lx);vec3 lipc=mix(skin*vec3(1.02,.66,.62),vec3(.40,.085,.085)*(.6+skin.r),sex*l5.r*.8);c=mix(c,lipc,lp*.85);cR=mix(cR,.36,lp);
        c*=1.-.55*ln(y+.0612+X*.03,.0011)*step(lx,1.05)*step(.06,p.z);
        // eyebrows, drawn as short strokes
        float bx=(X-.0330)/.0215,by=y-(.0205-.0050*bx*bx+.0018*bx);float br=smoothstep(.0052-.0014*sex,.0018,abs(by)*(1.+.55*max(bx,0.)))*smoothstep(1.,.80,abs(bx))*step(.03,p.z);br*=.55+.45*vn(vec2(p.x*900.+p.y*500.,p.y*300.));c=mix(c,hair*.55+.004,br*.86);
        // lashes
        float la=ln(y-.0050+pow((X-.0312)*7.,2.)*.10,.0008)*step(abs(X-.0312),.0128)*step(.06,p.z);c=mix(c,vec3(.012),la*(.45+.45*sex));
        // stubble and scalp
        float jaw=smoothstep(-.036,-.052,y+.10*(X-.045)*step(.045,X))*step(-.03,p.z);jaw=max(jaw,smoothstep(.026,.020,X)*smoothstep(-.050,-.044,y)*step(y,-.040));float dots=.55+.45*vn(p.xy*1500.+p.z*900.);c=mix(c,hair*.5+skin*.18,jaw*(1.-lp)*stub*dots*.80);
        float sc=smoothstep(.046,.060,y+smoothstep(.02,-.05,p.z)*.115-.010*smoothstep(.02,.06,X));sc*=step(.5,l5.g)*(.6+.4*vn(p.xy*1200.+p.z*1100.));c=mix(c,hair*.6+skin*.10,sc*.88);
        c*=1.-.10*age*smoothstep(.45,.9,vn(vec2(p.x*60.,y*520.)))*smoothstep(.028,.045,y);c*=1.-.07*age*exp(-pow((X-.029-(-.036-y)*.5)/.004,2.))*smoothstep(-.030,-.040,y)*smoothstep(-.066,-.052,y);
      }else{ // hands: knuckles and nails
        cR=.55;}
      if(part==13.){c*=.92;}
      cN=vec3(vn(p.xy*820.+p.z*600.)-.5,vn(p.yz*820.+p.x*600.)-.5,0.)*.16;return c;}
    if(part==6.){vec2 e=vec2(p.x-sign(p.x)*.0312,p.y-${EYEY.toFixed(3)});float r=length(e);vec3 ir=l5.b<.45?mix(vec3(.10,.045,.02),vec3(.20,.10,.04),l5.b*2.):l5.b<.7?vec3(.10,.17,.08):vec3(.10,.19,.30);float st=.7+.5*vn(vec2(atan(e.y,e.x)*9.,r*600.));vec3 c=mix(vec3(.66,.62,.58),vec3(.60,.40,.36),smoothstep(.0085,.0125,abs(e.x)));c=mix(c,ir*st*1.5,smoothstep(.0061,.0056,r));c*=1.-.75*ln(r-.0058,.0005);c=mix(c,vec3(.004),smoothstep(.0027,.0023,r));cR=.05;c*=mix(.42,1.,smoothstep(.0062,.0005,e.y));return c;}
    if(part==5.){float s=vn(vec2(side*60.,p.y*22.+side*3.))*.6+vn(vec2(side*170.,p.y*30.))*.4;cR=.42+.25*s;cAO=.55+.45*s;cN=vec3((s-.5)*1.1,0.,0.);return hair*(.45+1.0*s);}
    if(part==12.){fab(16.,cuv*2.,3.,n);cN=n*.5;vec3 c=l5.a>.5?vec3(.020,.026,.042):top;float y=p.y-${EYEY.toFixed(3)};if(out1==8.){c=vec3(.012,.016,.028);if(y>.050&&y<.074){float q=fract(side*6.)<.5?1.:0.;float r2=y>.062?1.:0.;c=mix(vec3(.55),vec3(.015,.03,.09),abs(q-r2));}if(y<.052&&p.z>.07){c=vec3(.006);cR=.18;return c;}if(abs(p.x)<.016&&y>.052&&y<.094&&p.z>.05){c=vec3(.62,.58,.42);cM=.8;cR=.3;return c;}}if(out1==9.){c=vec3(.80,.50,.05);cR=.35;return c;}if(out1==10.){c=vec3(.02,.022,.024);cR=.6;return c;}cR=.9;return c;}
    if(part==4.){cR=.42;vec3 c=sho;if(p.y<.023)c=mix(vec3(.02),sho*.2+vec3(.35)*step(.35,sho.g),step(.3,sho.g));else{float lc=step(abs(p.x)-.116+.0*p.z,.016)*step(.100,abs(p.x))*step(.02,p.z)*step(p.z,.105);c=mix(c,c*.4+.03,lc*step(.5,fract(p.z*70.)));}return c;}
    if(part==7.){cR=.45;vec3 c=vec3(.016,.015,.014);if(out1!=8.&&out1!=10.){c=vec3(.05,.028,.015);if(abs(p.x)<.022&&p.z>0.){c=vec3(.5,.46,.36);cM=.9;cR=.3;}}fab(15.,cuv,1.5,n);cN=n*.4;return c;}
    if(part==8.){cM=.9;cR=.28;return p.x>0.?vec3(.72,.68,.52):vec3(.03);}
    vec3 f=fab(16.,cuv*2.,part==3.?2.2:2.,n);cN=n*.55;cR=.92;vec3 c;
    if(part==11.){c=out1==10.?vec3(.030,.034,.034):vec3(.014,.019,.034);cR=.8;bool front=p.z>0.;if(!front&&p.y>1.20&&p.y<1.275&&abs(p.x)<.105){vec4 s=texture2D(uSigns,mix(uPol.xy,uPol.zw,vec2(.5+p.x/.21*-1.,(p.y-1.20)/.075)));c=mix(c,vec3(.72),step(.4,s.b-s.r));cR=.4;}if(front&&p.x>.028&&p.x<.125&&p.y>1.262&&p.y<1.290){vec4 s=texture2D(uSigns,mix(uPol.xy,uPol.zw,vec2((p.x-.028)/.097,(p.y-1.262)/.028)));c=mix(c,vec3(.72),step(.4,s.b-s.r));}float zip=ln(p.x,.003)*step(0.,p.z);c*=1.-.5*zip;float web=step(.72,fract(p.y*26.))*step(p.y,1.24);c*=1.+.5*web;if(p.y>1.045&&p.y<1.075&&out1!=10.){float ck=mod(floor(side*9.)+floor((p.y-1.045)*66.6),2.);c=mix(vec3(.02,.05,.17),vec3(.70),ck);cE=c*uNight*.10;}return c*f;}
    if(part==9.){c=vec3(.62,.78,.03);float b=step(abs(p.y-1.03),.024)+step(abs(p.y-1.15),.024)+step(abs(abs(p.x)-.105),.02)*step(1.03,p.y);if(b>.5){c=vec3(.62);cR=.3;cE=vec3(.10)*uNight;}else cE=c*.05*(1.-uNight);return c*f;}
    if(part==10.){c=mix(vec3(.62),top.gbr*.6+.2,step(.6,l5.r));return c*f;}
    if(part==3.){c=bot;bool den=pat>99.;float se=ln(abs(p.x)-.098-.012*step(p.y,.5),.0016)*step(abs(p.z),.012);if(l5.a<.5){c*=.86+.22*vn(vec2(p.x*24.,p.y*7.));c=mix(c,c*1.7,smoothstep(.5,.95,vn(p.xy*7.))*.25*step(.02,p.z));}c*=1.-.4*ln(p.x,.0014)*step(.0,p.z)*step(.86,p.y);float pk=ln(p.y-.93+(.14-abs(p.x))*.6,.0016)*step(.06,abs(p.x))*step(0.,p.z);c*=1.-.45*pk;if(p.y>.955){c*=.86;}return c*f;}
    c=top;float pt=pat;if(pt==1.){float s=step(.5,fract(p.y*15.));c=mix(c,vec3(.55,.54,.50),s*.85);}else if(pt==2.){float a=step(.55,fract(p.y*16.)),b=step(.55,fract(cuv.x*16.));c=mix(c,c*.42,a*.55+b*.45);c=mix(c,vec3(.6),ln(fract(p.y*16.)-.2,.04)*.25);}else if(pt==3.){float q=step(length(vec2(p.x-.0,(p.y-1.235))),.052)*step(0.,p.z);c=mix(c,vec3(.6,.58,.52),q*step(.5,vn(p.xy*90.+l5.r*40.)));}else if(pt==4.){c=mix(c,c*.35+.02,step(1.29,p.y)*step(abs(p.x),.4));}else if(pt==5.){vec2 g=fract(cuv*34.)-.5;c=mix(c,vec3(.62),step(length(g),.17));}
    if(out1==1.||out1==6.||out1==8.){float pl=ln(p.x-.012,.0014)*step(0.,p.z);c*=1.-.4*pl;float bt=smoothstep(.0052,.0040,length(vec2(p.x,mod(p.y,.085)-.0425)))*step(0.,p.z)*step(p.y,1.42);c=mix(c,vec3(.55),bt*.8);}
    if(out1==3.||out1==4.){float bt=smoothstep(.0085,.0065,length(vec2(abs(p.x)-.034,mod(p.y,.115)-.0575)))*step(0.,p.z)*step(p.y,1.16)*step(.88,p.y);c=mix(c,vec3(.03),bt);c*=1.-.35*ln(p.y-.985+abs(p.x)*.1,.0022)*step(.07,abs(p.x))*step(abs(p.x),.15)*step(0.,p.z);}
    if(out1==2.){c*=1.-.35*ln(p.x,.0022)*step(0.,p.z)*l5.r;if(p.y<.905)c*=.82+.18*sin(side*150.);}
    float hem=ln(p.y-.915,.0014)+ln(abs(p.x)-.158,.0016)*step(1.32,p.y);c*=1.-.25*clamp(hem,0.,1.);
    if(out1==8.||out1==10.){if(out1==8.&&p.y>1.33&&p.y<1.385&&abs(p.x)>.20){c=mix(c,vec3(.02,.05,.16),.8);}}
    return c*f;}`,
  replace:{'#include <map_fragment>':'diffuseColor.rgb=person();float pq=floor(vPart+.5);','#include <roughnessmap_fragment>':'float roughnessFactor=mix(cR,cR*.6,uWet*.6);diffuseColor.rgb*=mix(1.,.72,uWet*step(1.5,pq)*step(pq,5.));','#include <metalnessmap_fragment>':'float metalnessFactor=cM;',
    '#include <normal_fragment_maps>':'{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 t=normalize(cross(vec3(0.,1.,0.),normal)+vec3(1e-4));vec3 b=cross(normal,t);normal=normalize(normal+t*cN.x*.5+b*cN.y*.5);}',
    '#include <emissivemap_fragment>':'totalEmissiveRadiance+=cE;',
    // soft light through skin, lamp glow and grounding
    '#include <aomap_fragment>':/*glsl*/`{vec4 lm=lampAt(vWP);float hg=vWP.y-lm.g;reflectedLight.indirectDiffuse*=cAO*mix(.62,1.,smoothstep(0.,.9,hg));reflectedLight.indirectSpecular*=pq==6.?1.:.55;
      if(pq<1.5||pq==13.){vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz);float w=dot(normalize(vNormal),L);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.55,.16,.09)*smoothstep(-.35,.15,w)*smoothstep(.45,.05,w)*uSunCol*.10;}
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*lm.r*uNight*smoothstep(7.,1.,hg)*2.6;if(uInside>.5)reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.20,.18,.15);}`}})}
function initCrowd(){const W2=NB*3;CR.bd=new Float32Array(W2*CR.max*4);CR.bt=new THREE.DataTexture(CR.bd,W2,CR.max,THREE.RGBAFormat,THREE.FloatType);CR.bt.minFilter=CR.bt.magFilter=THREE.NearestFilter;CR.ld=new Uint8Array(8*CR.max*4);CR.lt=new THREE.DataTexture(CR.ld,8,CR.max,THREE.RGBAFormat);CR.lt.minFilter=CR.lt.magFilter=THREE.NearestFilter;CR.bt.needsUpdate=CR.lt.needsUpdate=true;
  const s=SIGNS.polside;U.uPol={value:new THREE.Vector4(s[0],s[1],s[2],s[3])};CR.mat=crowdMaterial();const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});d.onBeforeCompile=q=>{q.uniforms.uBones={value:CR.bt};q.uniforms.uLook={value:CR.lt};q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\n'+GL_SKIN).replace('#include <begin_vertex>','vec3 transformed=(skinM()*vec4(position,1.)).xyz;')};CR.depth=d;for(let i=CR.max-1;i>=0;i--)CR.free.push(i)}
function crowdGeo(key){let g=CR.geos.get(key);if(!g){const [t,a,b,l]=key.split('|');g=t==='b'?bodyGeo(a,+b,+l):t==='h'?headGeo(+a,+l):hairGeo(a,+l);CR.geos.set(key,g)}return g}
function crowdMesh(key){let m=CR.meshes.get(key);if(!m){const g=crowdGeo(key);const a=new THREE.InstancedBufferAttribute(new Float32Array(CR.max),1);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aRow',a);g.instanceCount=0;m=new THREE.Mesh(g,CR.mat);m.customDepthMaterial=CR.depth;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=key.startsWith('b|')&&(R.q.sh>0||!key.endsWith('2'))||key.startsWith('r|')&&key.endsWith('0');m.n=0;m.row=a;shadowBand(m,key.endsWith('2'));R.scene.add(m);CR.meshes.set(key,m)}return m}
function* warmCrowd(){for(const o of OUTFITS)for(let b=0;b<4;b++){const f=b>1;if((o==='dress'||o==='skirt')&&!f)continue;for(const l of[1,2]){if(l===2&&(b===1||b===3))continue;crowdGeo('b|'+o+'|'+b+'|'+l);yield}}for(let i=0;i<8;i++){crowdGeo('h|'+i+'|0|1');yield}for(let i=0;i<8;i+=4)crowdGeo('h|'+i+'|0|2');for(const k of HAIRK){if(k==='none')continue;crowdGeo('r|'+k+'|0|1');crowdGeo('r|'+k+'|0|2');yield}crowdGeo('b|police|0|0');crowdGeo('b|police|2|0');for(let i=0;i<8;i++){crowdGeo('h|'+i+'|0|0');yield}for(const k of['crop','part','bob','tail','bun','long','curly','cap']){crowdGeo('r|'+k+'|0|0');yield}}
// ---- looks ----
const SKINS=['#e4b899','#dba685','#cc936f','#b87f5f','#99694e','#7d5542','#624335','#4a342b'],HAIRC=['#1a1412','#2b1d15','#4a3020','#6b4628','#96693a','#c09a5e','#7a3419','#8d8882','#d8d3ca'],EYEC=[.05,.15,.3,.5,.6,.85,.95];
const TOPC=['#efe7d8','#2f4d73','#7fa3b5','#a8443a','#3f6b56','#d1a24a','#86739c','#c4714a','#c5d3d6','#4a749c','#94573a','#dcb5a6','#2a2e34','#7f9560','#b96a80','#4b8a84','#e8dcae','#7d3b50'],BOTC=['#2b3c55','#3f5877','#23262b','#6b6355','#8f8470','#1b1c20','#4d4a45','#5c6d86'],SHOEC=['#1c1a18','#3a2618','#e8e5de','#5b5148','#22262e'];
const hx=h=>{const v=parseInt(h.slice(1),16);return[v>>16&255,v>>8&255,v&255]};
// a stable look from a seed. role only changes clothes, never skin or face
function makeLook(seed,sex,age,role){const r=new RNG(seed*7919+13);const L={skin:Math.floor(r.f()*SKINS.length),sj:r.r(.93,1.06),sex,head:(sex?4:0)+r.i(0,3),height:sex?r.r(1.56,1.76):r.r(1.66,1.92),build:0,age};
  const fat=r.f()+(age>45?.15:0);L.build=(sex?2:0)+(fat>.72?1:0);const old=age>=62;if(old)L.head=(sex?6:2);
  L.hairc=old?r.pick([7,7,8]):r.weighted(L.skin>4?[6,3,1,0,0,0,.2,0,0]:[4,4,3,3,1.6,1.4,.7,.2,0]);
  L.hair=sex?r.pick(['bob','long','tail','bun','long','bob',L.skin>3?'curly':'tail']):old&&r.chance(.6)?r.pick(['recede','recede','crop','none']):r.pick(['crop','crop','part','part',L.skin>3?'curly':'crop','none','recede']);L.scalp=L.hair==='none'&&r.chance(.6)?1:L.hair==='crop'||L.hair==='recede'?1:0;
  L.outfit=sex?r.pick(['tee','shirt','hoodie','jacket','coat','dress','skirt','tee']):r.pick(['tee','shirt','hoodie','jacket','coat','shorts','tee','jacket']);
  L.top=r.pick(TOPC);L.bot=r.pick(BOTC);L.shoe=r.pick(SHOEC);L.pat=r.pick([0,0,0,0,1,2,3,4,5]);if(['coat','jacket','hoodie'].includes(L.outfit)&&L.pat!==0)L.pat=0;if(L.outfit==='shorts')L.bot=r.pick(['#8f8470','#5c6d86','#6b6355','#2b3c55']);
  L.stub=sex?0:r.pick([0,.25,.5,.9,0]);L.lip=r.f();L.eye=L.skin>4?r.pick([.05,.15,.3]):r.pick(EYEC);L.uni=0;L.kid=age<16;if(L.kid){L.height=lerp(1.02,1.62,clamp01((age-5)/11));L.stub=0;L.build=sex?2:0;if(['coat','skirt','shirt'].includes(L.outfit))L.outfit='tee'}
  if(role==='police'){Object.assign(L,{outfit:'police',top:'#8fa3b8',bot:'#1a2130',shoe:'#141416',pat:0,uni:1,hat:r.chance(.55)?'cap':null})}
  else if(role==='tactical')Object.assign(L,{outfit:'tactical',top:'#2a3136',bot:'#23292d',shoe:'#141416',pat:0,uni:1,hat:'helm'});
  else if(role==='worker')Object.assign(L,{outfit:'worker',top:'#54616c',bot:'#39414c',shoe:'#4a3524',pat:0,hat:r.chance(.75)?'hard':null});
  else if(role==='office')Object.assign(L,{outfit:sex&&r.chance(.4)?'skirt':r.chance(.5)?'jacket':'shirt',top:r.pick(['#2c3440','#4a4a4c','#e9e6dd','#b9c6d3','#1f2226']),bot:r.pick(['#23262b','#1b1c20','#4d4a45']),shoe:'#1c1a18',pat:0});
  else if(role==='medic')Object.assign(L,{outfit:'shirt',top:'#3c7f86',bot:'#2d5f66',shoe:'#e8e5de',pat:0});
  else if(role==='fire')Object.assign(L,{outfit:'worker',top:'#7c5a2e',bot:'#5b4526',shoe:'#1c1a18',hat:'hard',pat:0});
  return castLookTo(L,seed,role)}
function writeLook(row,L){if(L.av&&!AV.off)return writeAvLook(row,L);const d=CR.ld,o=row*32,s=(i,c,a)=>{d[o+i*4]=c[0];d[o+i*4+1]=c[1];d[o+i*4+2]=c[2];d[o+i*4+3]=a};const L8=c=>c.map(v=>Math.round(Math.pow(v/255,1.1)*255));
  s(0,L8(hx(SKINS[L.skin]).map(v=>clamp(v*L.sj,0,255))),L.age>=60?230:L.age>40?110:10);s(1,L8(hx(L.top)),L.pat);s(2,L8(hx(L.bot)),L.stub*255);s(3,L8(hx(HAIRC[L.hairc])),L.sex*255);s(4,L8(hx(L.shoe)),OUTFITS.indexOf(L.outfit));s(5,[L.lip*255,L.scalp*255,L.eye*255],L.uni*255);CR.lt.needsUpdate=true}
// ---- skeleton evaluation ----
const BPOSE=BPOS,REL=BPOS.map((p,i)=>BPAR[i]<0?p:[p[0]-BPOS[BPAR[i]][0],p[1]-BPOS[BPAR[i]][1],p[2]-BPOS[BPAR[i]][2]]);const RELE=REL;
const P3=NB*3; // pose: euler xyz per bone, then root x,y,z offset, root pitch, root roll
const PN=P3+5;
const newPose=()=>new Float32Array(PN);
const _q=new Float32Array(NB*4),_mq=new Float32Array(NB*4),_mp=new Float32Array(NB*3);
function eq(o,k,x,y,z){const a=x*.5,b=y*.5,c=z*.5,cx=Math.cos(a),sx=Math.sin(a),cy=Math.cos(b),sy=Math.sin(b),cz=Math.cos(c),sz=Math.sin(c);o[k]=sx*cy*cz+cx*sy*sz;o[k+1]=cx*sy*cz-sx*cy*sz;o[k+2]=cx*cy*sz+sx*sy*cz;o[k+3]=cx*cy*cz-sx*sy*sz} // y * x * z order
function qm(o,k,a,i,b,j){const ax=a[i],ay=a[i+1],az=a[i+2],aw=a[i+3],bx=b[j],by=b[j+1],bz=b[j+2],bw=b[j+3];o[k]=aw*bx+ax*bw+ay*bz-az*by;o[k+1]=aw*by-ax*bz+ay*bw+az*bx;o[k+2]=aw*bz+ax*by-ay*bx+az*bw;o[k+3]=aw*bw-ax*bx-ay*by-az*bz}
const HANG=ARMA-0.10,_zl=new Float32Array(4),_zr=new Float32Array(4),_t4=new Float32Array(4),_t5=new Float32Array(4);eq(_zl,0,0,0,-HANG);eq(_zr,0,0,0,HANG);const _zlc=Float32Array.of(-_zl[0],-_zl[1],-_zl[2],_zl[3]),_zrc=Float32Array.of(-_zr[0],-_zr[1],-_zr[2],_zr[3]);
function solvePose(P,row,x,y,z,yaw,sc,headSc,sk){const BPOS=sk?sk.P:BPOSE,REL=sk?sk.R:RELE; // writes 3x4 matrices relative to CR.org
  for(let b=0;b<NB;b++){eq(_q,b*4,P[b*3],P[b*3+1],P[b*3+2]);if(b>=10&&b<=13||b>=15&&b<=18){const l=b<14,n=l?_zl:_zr,c=l?_zlc:_zrc;if(b===10||b===15){qm(_t4,0,_q,b*4,n,0)}else{qm(_t5,0,c,0,_q,b*4);qm(_t4,0,_t5,0,n,0)}_q.set(_t4,b*4)}}
  const D=CR.bd,o0=row*NB*12;const rx=P[P3+3],rz=P[P3+4];
  eq(_t4,0,rx,0,rz);eq(_t5,0,0,yaw,0);const rq=_rq;qm(rq,0,_t5,0,_t4,0);const ox=x-CR.org.x,oy=y-CR.org.y,oz=z-CR.org.z;
  for(let b=0;b<NB;b++){const p=BPAR[b],k=b*4;let px,py,pz;if(p<0){qm(_mq,0,rq,0,_q,0);const rlx=P[P3],rly=REL[0][1]+P[P3+1],rlz=P[P3+2];rot(rq,0,rlx,rly,rlz);px=_r[0];py=_r[1];pz=_r[2]}else{qm(_mq,k,_mq,p*4,_q,k);const h=b===4&&headSc!==1?1:1;rot(_mq,p*4,REL[b][0],REL[b][1],REL[b][2]);const s=p===4&&headSc!==1?headSc:1;px=_mp[p*3]+_r[0]*s;py=_mp[p*3+1]+_r[1]*s;pz=_mp[p*3+2]+_r[2]*s}
    _mp[b*3]=px;_mp[b*3+1]=py;_mp[b*3+2]=pz;const s=sc*(b>=4&&b<=8?headSc:1);const qx=_mq[k],qy=_mq[k+1],qz=_mq[k+2],qw=_mq[k+3];const m0=(1-2*(qy*qy+qz*qz))*s,m1=2*(qx*qy-qw*qz)*s,m2=2*(qx*qz+qw*qy)*s,m4=2*(qx*qy+qw*qz)*s,m5=(1-2*(qx*qx+qz*qz))*s,m6=2*(qy*qz-qw*qx)*s,m8=2*(qx*qz-qw*qy)*s,m9=2*(qy*qz+qw*qx)*s,m10=(1-2*(qx*qx+qy*qy))*s;const B=BPOS[b],o=o0+b*12;
    D[o]=m0;D[o+1]=m1;D[o+2]=m2;D[o+3]=px*sc+ox-(m0*B[0]+m1*B[1]+m2*B[2]);D[o+4]=m4;D[o+5]=m5;D[o+6]=m6;D[o+7]=py*sc+oy-(m4*B[0]+m5*B[1]+m6*B[2]);D[o+8]=m8;D[o+9]=m9;D[o+10]=m10;D[o+11]=pz*sc+oz-(m8*B[0]+m9*B[1]+m10*B[2])}}
const _rq=new Float32Array(4),_r=[0,0,0];
function rot(q,i,x,y,z){const qx=q[i],qy=q[i+1],qz=q[i+2],qw=q[i+3];const tx=2*(qy*z-qz*y),ty=2*(qz*x-qx*z),tz=2*(qx*y-qy*x);_r[0]=x+qw*tx+qy*tz-qz*ty;_r[1]=y+qw*ty+qz*tx-qx*tz;_r[2]=z+qw*tz+qx*ty-qy*tx}
function boneWorld(a,b,o,lx=0,ly=0,lz=0){const D=CR.bd,k=a.row*NB*12+b*12,B=(a.sk?a.sk.P:BPOS)[b];const x=B[0]+lx,y=B[1]+ly,z=B[2]+lz;return o.set(D[k]*x+D[k+1]*y+D[k+2]*z+D[k+3]+CR.org.x,D[k+4]*x+D[k+5]*y+D[k+6]*z+D[k+7]+CR.org.y,D[k+8]*x+D[k+9]*y+D[k+10]*z+D[k+11]+CR.org.z)}
// ---- animation. every clip is a function of time; legs are solved so planted feet do not slide ----
const L1=.415,L2=.415,HIPY=.915;
function legIK(P,side,fy,fz,footPitch,hipDrop,out=0){const t=side?23:19;let y=-(HIPY-hipDrop-(fy+.086)),z=fz;let d=Math.hypot(y,z);const m=L1+L2-.004;if(d>m){d=m}const c=clamp((L1*L1+L2*L2-d*d)/(2*L1*L2),-1,1),kn=Math.PI-Math.acos(c);const a=Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1));const th=-(Math.atan2(z,-y)+a);P[t*3]=th;P[t*3+2]=(side?-1:1)*out;P[(t+1)*3]=kn;P[(t+2)*3]=-(th+kn)+footPitch}
function gaitPose(P,ph,v,o){ // v metres per second
  const run=smooth(2.0,3.3,v),str=lerp(lerp(.55,1.46,clamp01(v/1.5)),lerp(2.0,3.7,clamp01((v-2.6)/4)),run),duty=lerp(.62,.36,run);const A=str*duty/2;
  const drop=lerp(.022,.055,run)+(o.crouch||0)*.26;const bob=run>.5?Math.abs(Math.sin((ph+.18)*TAU))*.055:Math.cos(ph*2*TAU+.4)*-.014*clamp01(v);P[P3+1]=-drop+bob;P[P3]=Math.sin(ph*TAU)*.018*(1-run);
  for(let s=0;s<2;s++){const p=(ph+(s?.5:0))%1;let fz,fy=0,fp=0;if(p<duty){const t=p/duty;fz=A*(1-2*t);const h=smooth(.62,1,t);fy=h*.075*lerp(1,1.4,run);fp=lerp(-.22*(1-run),0,smooth(0,.14,t))+h*.72;P[(s?26:22)*3]=-h*.5}else{const t=(p-duty)/(1-duty),e=t*t*(3-2*t);fz=lerp(-A,A,e);fy=lerp(.075,0,t)+Math.sin(t*Math.PI)*lerp(.055,.23,run)*lerp(.6,1,clamp01(v/1.2));fp=lerp(.72,-.22*(1-run),smooth(0,.7,t));P[(s?26:22)*3]=0}
    legIK(P,s,fy,fz+(run*.04),fp,-P[P3+1],0.02)}
  const c=Math.cos(ph*TAU),am=lerp(.34,.95,run)*clamp01(v/1.1);P[30]=c*am*1.0+.04;P[45]=-c*am+.04;P[32]=.04+run*.10;P[47]=-.04-run*.10;const el=lerp(.18,1.45,run);P[33]=-el-Math.max(0,-c)*.30*(1-run*.3);P[48]=-el-Math.max(0,c)*.30*(1-run*.3);
  P[1]=c*lerp(.07,.13,run)*-1;P[4]=c*.05;P[7]=c*lerp(.09,.20,run);P[10]=-c*.05;P[13]=-c*.06;P[2]=Math.sin(ph*TAU)*.035;P[5]=-Math.sin(ph*TAU)*.03;P[0]=lerp(.02,.10,run);P[3]=lerp(.01,.07,run);P[6]=lerp(.0,.05,run);P[9]=lerp(0,-.10,run);P[12]=lerp(0,-.08,run);P[39]=P[54]=-.35-run*.7;
  return str}
function idleLegs(P,w,wide=.0,drop=.012){P[P3+1]=-drop;P[P3]=w*.022;legIK(P,0,0,.02,0,drop,.045+wide+w*.02);legIK(P,1,0,-.015,0,drop,.045+wide-w*.02);P[19*3+1]=.12;P[23*3+1]=-.12;P[21*3+2]=-(.045+wide);P[25*3+2]=.045+wide}
const CLIP={
  idle(P,t,a){const b=Math.sin(t*1.5+a.sd),w=Math.sin(t*.31+a.sd*3);idleLegs(P,w);P[3]=.012*b;P[6]=.02*b;P[2]=-w*.03;P[5]=w*.035;P[8]=w*.01;P[30]=.03+.012*b;P[45]=.02+.012*b;P[32]=.05;P[47]=-.05;P[33]=-.22;P[48]=-.2;P[39]=P[54]=-.38;P[13]=Math.sin(t*.23+a.sd*5)*.25;P[12]=Math.sin(t*.37+a.sd)*.05},
  arms(P,t,a){CLIP.idle(P,t,a);P[30]=-.62;P[31]=-.55;P[32]=-.05;P[33]=-1.72;P[45]=-.58;P[46]=.55;P[47]=.05;P[48]=-1.80;P[39]=P[54]=-.6;P[6]=-.03},
  talk(P,t,a){CLIP.idle(P,t,a);const q=t*1.9+a.sd*4,g=Math.sin(q),g2=Math.sin(q*.63+1.3);P[45]=-.55-.25*g;P[48]=-1.15-.35*g2;P[46]=-.15+.25*g2;P[51]=-.2*g;P[30]=-.25-.14*g2;P[33]=-.85-.25*g;P[12]+=.05*Math.sin(q*1.3);P[13]=.06*g;P[54]=-.25;P[15]=(Math.sin(t*13+a.sd)*.5+.5)*(Math.sin(t*3.1)*.5+.6)*.13},
  phone(P,t,a){CLIP.idle(P,t,a);P[45]=-.75;P[46]=-.35;P[47]=-.35;P[48]=-2.25;P[51]=.1;P[54]=-1.0;P[14]=-.12;P[15]=Math.max(0,Math.sin(t*9+a.sd))*Math.max(0,Math.sin(t*.8+a.sd))*.1},
  scroll(P,t,a){CLIP.idle(P,t,a);P[45]=-.55;P[46]=-.25;P[48]=-1.55;P[54]=-.8;P[12]=.42;P[9]=.1;P[30]=-.35;P[33]=-1.2},
  sit(P,t,a){const b=Math.sin(t*1.3+a.sd);P[P3+1]=-.47;P[P3+2]=0;P[0]=-.06;P[3]=.05+.012*b;P[6]=.02;for(const s of[19,23]){P[s*3]=-1.50;P[(s+1)*3]=1.42;P[(s+2)*3]=.08;P[s*3+2]=(s===19?1:-1)*.06}P[30]=-.42;P[45]=-.42;P[33]=-.75;P[48]=-.75;P[31]=.1;P[46]=-.1;P[39]=P[54]=-.3;P[13]=Math.sin(t*.2+a.sd*3)*.3;P[12]=.05},
  desk(P,t,a){CLIP.sit(P,t,a);P[3]=.12;P[30]=-.72;P[45]=-.72;P[31]=-.18;P[46]=.18;P[33]=-.95+Math.sin(t*7+a.sd)*.03;P[48]=-.95+Math.sin(t*8.3)*.03;P[12]=.10;P[13]=Math.sin(t*.35)*.2},
  drive(P,t,a){CLIP.sit(P,t,a);P[P3+1]=-.50;P[0]=-.28;P[19*3]=P[23*3]=-1.32;P[20*3]=P[24*3]=1.02;const s=a.steer||0;P[30]=-1.02+s*.25;P[45]=-1.02-s*.25;P[31]=-.22;P[46]=.22;P[33]=-.62;P[48]=-.62;P[39]=P[54]=-1.2;P[9]=.12;P[12]=.10;P[13]=s*.35},
  handsup(P,t,a){CLIP.idle(P,t,a);const q=Math.sin(t*5+a.sd)*.02;P[30]=-.35;P[32]=1.95;P[45]=-.35;P[47]=-1.95;P[33]=0;P[35]=.85+q;P[48]=0;P[50]=-.85-q;P[39]=P[54]=0;P[12]=.08},
  kneel(P,t,a){P[P3+1]=-.415;P[19*3]=P[23*3]=.02;P[20*3]=P[24*3]=1.55;P[21*3]=P[25*3]=.95;P[19*3+2]=.07;P[23*3+2]=-.07;P[30]=-.35;P[32]=1.95;P[45]=-.35;P[47]=-1.95;P[35]=1.35;P[50]=-1.35;P[39]=P[54]=0;P[12]=.18;P[3]=.04},
  kneelcuff(P,t,a){CLIP.kneel(P,t,a);CLIP._cuff(P)},
  _cuff(P){P[30]=.62;P[31]=-.35;P[32]=-.05;P[33]=-.55;P[35]=-.35;P[34]=0;P[45]=.62;P[46]=.35;P[47]=.05;P[48]=-.55;P[50]=.35;P[39]=P[54]=-.4;P[6]=.10;P[12]=.22},
  cuffed(P,t,a){CLIP.idle(P,t,a);CLIP._cuff(P)},
  crouch(P,t,a){P[P3+1]=-.36;legIK(P,0,0,.18,0,.36,.08);legIK(P,1,.0,-.16,.35,.36,.08);P[0]=.22;P[3]=.18;P[6]=.08;P[9]=-.2;P[12]=-.15;P[30]=-.4;P[45]=-.4;P[33]=-1.1;P[48]=-1.1;P[39]=P[54]=-.4},
  look(P,t,a){CLIP.crouch(P,t,a);P[12]=.25;P[45]=-1.0;P[48]=-.6+Math.sin(t*1.3)*.12;P[46]=Math.sin(t*.9)*.2},
  aim(P,t,a){CLIP.idle(P,t,a);const p=a.pitch||0;idleLegs(P,0,.05,.03);P[4]=0;P[45]=-1.48-p;P[46]=.16;P[47]=.0;P[48]=-.10;P[30]=-1.38-p;P[31]=-.62;P[33]=-.42;P[39]=P[54]=-1.1;P[6]=.05;P[13]=0;P[12]=-p*.5},
  aimlong(P,t,a){CLIP.aim(P,t,a);const p=a.pitch||0;P[7]=-.42;P[45]=-.95-p;P[46]=.25;P[48]=-1.35;P[30]=-1.25-p;P[31]=-.15;P[33]=-.55;P[13]=.40;P[14]=-.12},
  strike(P,t,a){CLIP.idle(P,t,a);const k=clamp01(a.at/.42),s=k<.35?smooth(0,.35,k):1-smooth(.35,.75,k)*1.6;P[45]=-1.9*Math.max(s,0)-.4;P[47]=-.6*s;P[48]=-.9+s*.3;P[7]=s*.45-.2;P[0]=.08;idleLegs(P,0,.08,.05);P[54]=-1.2},
  punch(P,t,a){CLIP.idle(P,t,a);const q=(t*1.7+a.sd)%1,l=((t*1.7+a.sd)|0)%2,s=Math.sin(clamp01(q*2.2)*Math.PI);idleLegs(P,0,.09,.07);const A=l?45:30,B=l?30:45;P[A]=-.9-.65*s;P[A+3]=-1.95*(1-s)-.15;P[B]=-.75;P[B+3]=-2.15;P[7]=(l?1:-1)*.4*s;P[39]=P[54]=-1.5;P[3]=.12},
  cower(P,t,a){CLIP.crouch(P,t,a);P[30]=-1.7;P[45]=-1.7;P[33]=-2.0;P[48]=-2.0;P[31]=-.3;P[46]=.3;P[12]=.4;P[3]=.4;P[0]=.3},
  dazed(P,t,a){CLIP.idle(P,t,a);const q=Math.sin(t*3.1);P[P3+4]=q*.05;P[3]=.35;P[30]=-1.35;P[45]=-1.35;P[33]=-2.1;P[48]=-2.1;P[31]=-.35;P[46]=.35;P[12]=.35;idleLegs(P,q,.08,.09)},
  down(P,t,a){const k=smooth(0,.75,a.at),b=Math.sin(t*1.2)*.01;P[P3+3]=-Math.PI/2*k;P[P3+1]=lerp(0,-.84,k);P[P3+2]=0;P[19*3]=-.35*k;P[20*3]=.55*k;P[23*3]=-.08*k;P[24*3]=.15*k;P[32]=.75*k;P[47]=-.55*k;P[33]=-.55*k;P[48]=-.3*k;P[13]=.35*k;P[3]=b;P[39]=P[54]=-.5},
  prone(P,t,a){const k=smooth(0,.7,a.at);P[P3+3]=Math.PI/2*k;P[P3+1]=lerp(0,-.82,k);CLIP._cuff(P);P[12]=-.3;P[13]=.7*k},
  carry(P,t,a){CLIP.idle(P,t,a);P[30]=P[45]=-.75;P[33]=P[48]=-.95;P[31]=.05;P[46]=-.05;P[39]=P[54]=-.9;P[0]=-.05},
  sweep(P,t,a){CLIP.idle(P,t,a);const q=Math.sin(t*2.4+a.sd);P[4]=q*.2;P[7]=q*.25;P[3]=.18;P[30]=-.85+q*.1;P[33]=-.6;P[45]=-.5+q*.1;P[48]=-1.1;P[39]=P[54]=-1.2;P[12]=.3},
  fish(P,t,a){CLIP.idle(P,t,a);P[30]=-.7;P[33]=-.9;P[45]=-.75;P[48]=-.85;P[39]=P[54]=-1.1;P[31]=-.2;P[46]=.2},
  wave(P,t,a){CLIP.idle(P,t,a);P[45]=-.3;P[47]=-2.35;P[48]=0;P[50]=-.35+Math.sin(t*8)*.35;P[54]=0;P[13]=.1},
  cheer(P,t,a){CLIP.idle(P,t,a);const q=Math.abs(Math.sin(t*4+a.sd));P[32]=2.5;P[47]=-2.5;P[35]=.3+q*.3;P[50]=-.3-q*.3;P[P3+1]=q*.05-.02},
  swim(P,t,a){const q=t*2.6;P[P3+3]=1.25;P[P3+1]=-.75+Math.sin(q)*.03;P[30]=-2.4+Math.sin(q)*1.4;P[45]=-2.4+Math.sin(q+Math.PI)*1.4;P[33]=P[48]=-.4;P[19*3]=Math.sin(q*2)*.3;P[23*3]=-Math.sin(q*2)*.3;P[20*3]=P[24*3]=.25;P[12]=-1.0},
  jump(P,t,a){CLIP.idle(P,t,a);const u=clamp((a.vy||0)/4,-1,1);P[19*3]=-.7;P[20*3]=1.0;P[23*3]=-.15;P[24*3]=.6;P[21*3]=.3;P[25*3]=.35;P[32]=.5;P[47]=-.5;P[33]=P[48]=-.8;P[3]=.1-u*.1},
  stumble(P,t,a){CLIP.idle(P,t,a);const k=Math.sin(clamp01(a.at/.7)*Math.PI);P[0]=.6*k;P[3]=.3*k;P[30]=-1.4*k;P[45]=-1.2*k;P[33]=P[48]=-.5;P[P3+1]=-.12*k;legIK(P,0,0,.35*k,0,.12*k,.05);legIK(P,1,0,-.25*k,.4*k,.12*k,.05)},
};
const _pa=newPose(),_pb=newPose();let uidN=1;
class Actor{ // one visible person
  constructor(look){this.look=look;this.row=CR.free.pop();this.id=uidN++;this.x=this.y=this.z=0;this.yaw=0;this.v=0;this.ph=Math.random();this.clip='idle';this.prev=null;this.bt=1;this.at=0;this.t=Math.random()*50;this.sd=look.sd||Math.random()*6;this.P=newPose();this.F=newPose();this.sk=look.av&&!AV.off?skOf(look.av):null;this.sc=look.height/(this.sk?this.sk.h:1.775);this.fy=this.sk?CASTD[look.av][6]*this.sc:0;this.hsc=look.kid&&!this.sk?lerp(1.32,1.06,clamp01((look.height-1.02)/.6)):1;this.lookAt=null;this.hy=0;this.hp=0;this.blink=Math.random()*4;this.lod=1;this.up=null;this.talk=0;this.vis=true;if(this.row===undefined){this.row=-1;this.vis=false}else writeLook(this.row,look)}
  dispose(){if(this.row>=0){CR.free.push(this.row);this.row=-1}}
  relook(){if(this.row>=0)writeLook(this.row,this.look)}
  play(c,hold){if(this.clip===c)return;this.from=(this.from||newPose());this.from.set(this.F);this.bt=0;this.clip=c;this.at=0}
  update(dt,far){if(this.row<0)return;this.t+=dt;this.at+=dt;this.bt=Math.min(1,this.bt+dt*(this.clip==='down'?9:5));const P=this.P;P.fill(0);const mv=this.v>.12&&(this.clip==='idle'||this.clip==='cuffed'||this.clip==='phone'||this.clip==='aim'||this.clip==='aimlong'||this.clip==='carry'||this.clip==='talk'||this.clip==='crouch'||this.clip==='arms'||this.clip==='handsup'||this.clip==='scroll');
    if(mv){const cr=this.clip==='crouch';const str=gaitPose(P,this.ph,this.v,{crouch:cr?1:0});this.ph=(this.ph+this.v*dt/(str*this.sc))%1;if(this.clip!=='idle'&&!cr){_pa.fill(0);CLIP[this.clip](_pa,this.t,this);for(let i=3;i<57;i++)if(i!==7&&i!==4)P[i]=_pa[i]}if(cr){P[0]+=.25;P[3]+=.18;P[9]-=.25;P[12]-=.12}}
    else{(CLIP[this.clip]||CLIP.idle)(P,this.t,this);this.ph=.05}
    if(this.moving!==mv){this.moving=mv;if(this.bt>=1){this.from=(this.from||newPose());this.from.set(this.F);this.bt=0}}
    if(this.up&&CLIP[this.up]){_pa.fill(0);CLIP[this.up](_pa,this.t,this);for(let i=27;i<57;i++)P[i]=_pa[i]}
    if(!far){ // eyes, blink, head turn, speech
      let ty=0,tp=0;if(this.lookAt&&this.clip!=='down'&&this.clip!=='prone'){const l=this.lookAt;const dx=l.x-this.x,dz=l.z-this.z,d=hyp(dx,dz)||1;ty=clamp(wrapPi(Math.atan2(dx,dz)-this.yaw),-1.25,1.25);if(Math.abs(wrapPi(Math.atan2(dx,dz)-this.yaw))>2.2)ty=0;tp=clamp(-Math.atan2((l.y??this.y)+(l.h??1.6)-(this.y+1.63*this.sc),d),-.5,.6)}
      this.hy=damp(this.hy,ty,7,dt);this.hp=damp(this.hp,tp,7,dt);if(this.lookAt){P[13]=P[13]*.15+this.hy*.62;P[10]+=this.hy*.22;P[12]=P[12]*.3+this.hp*.7}
      P[19]=P[22]=clamp(ty-this.hy,-.5,.5)*.7+(this.lookAt?0:Math.sin(this.t*.7+this.sd)*.12);P[18]=P[21]=clamp(tp-this.hp,-.3,.3)*.5;this.blink-=dt;if(this.blink<-.13)this.blink=1.6+Math.random()*4;const sleepy=this.clip==='down'?1:0;P[24]=lerp(this.sk?0:-.95,this.sk?.50:.62,Math.max(sleepy,this.blink<0?Math.sin(clamp01(-this.blink/.13)*Math.PI):0));if(this.talk>0){this.talk-=dt;P[15]=(Math.sin(this.t*14)*.5+.5)*(.4+.6*Math.abs(Math.sin(this.t*3.7)))*.16}}
    const F=this.F;if(this.bt<1&&this.from){const k=this.bt*this.bt*(3-2*this.bt);for(let i=0;i<PN;i++)F[i]=this.from[i]+(P[i]-this.from[i])*k}else F.set(P);
    if(this.lean)F[P3+4]+=this.lean;if(this.sk){F[41]+=F[39];F[39]=0;F[56]-=F[54];F[54]=0} // real hands close towards the palm
    solvePose(F,this.row,this.x,this.y-this.fy,this.z,this.yaw,this.sc,this.hsc,this.sk);if(this.grip&&this.clip==='drive')gripWheel(this)}
}
const CROWD=[];
function drawCrowd(list,cam){ // sorts everyone into instanced meshes by outfit, head and hair
  for(const m of CR.meshes.values())m.n=0;const q=R.q.lod;avTick();const put=(key,row)=>{const m=typeof key==='string'?crowdMesh(key):key;m.row.array[m.n++]=row};
  for(const a of list){if(a.row<0||!a.vis||a.hidden||!inCone(a.x,a.z,9))continue;const d=hyp(a.x-cam.x,a.z-cam.z)+Math.abs(a.y-cam.y)*.5;const L=a.look;if(drawAvatar(a,d,q,put))continue;const l=d<7*q?0:d<30*q?1:2;const near0=l===0;const bl=near0&&CR.geos.has('b|'+L.outfit+'|'+L.build+'|0')?0:Math.max(1,l);const b=l===2?(L.build&2):L.build;put('b|'+L.outfit+'|'+b+'|'+bl,a.row);const hl=l;if(!a.noHead){put('h|'+(l===2?(L.sex?4:0):L.head)+'|0|'+hl,a.row);const hk=L.hat||L.hair;if(hk!=='none'){const hh=hl===0&&!CR.geos.has('r|'+hk+'|0|0')?1:hl;put('r|'+hk+'|0|'+hh,a.row);if(L.hat==='cap'&&L.hair==='tail'||L.hat==='cap'&&L.hair==='bun'){}}}}
  for(const m of CR.meshes.values()){m.geometry.instanceCount=m.n;m.visible=m.n>0;if(m.n)m.row.needsUpdate=true;m.position.copy(CR.org)}CR.bt.needsUpdate=true}
function setCrowdOrigin(x,z){CR.org.set(Math.round(x/64)*64,0,Math.round(z/64)*64)}
