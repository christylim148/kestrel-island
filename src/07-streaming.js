// ===== STREAMING =====
// Near chunks (256 m) carry 8 m terrain, real road meshes and detailed buildings.
// Everything further out is one terrain mesh, simple buildings by 1 km region, and tree billboards.
const ST={chunks:new Map(),queue:[],regions:[],far:null,farIdx:null,dirtyFar:true,root:null,props:[],lastProp:[1e9,1e9],lastTree:[1e9,1e9],doorOpen:new Map(),building:null};

// ---- building geometry ----
const DOORS=[];
function wallFrame(b,k){const L=k%2?b.d:b.w,D=(k%2?b.w:b.d)/2;const N=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]][k],T=[[1,0,0],[0,0,-1],[-1,0,0],[0,0,1]][k];return{L,D,N,T,p:(u,y,o=0)=>[T[0]*(u-L/2)+N[0]*(D+o),y,T[2]*(u-L/2)+N[2]*(D+o)]}}
function flatWall(g,b,F,y0,y1,style,wall,tint,floors,seed){const bay=WBAY[style]||3,n=Math.max(1,Math.round(F.L/bay)),h=y1-y0;const nf=style==='none'?1:floors;g.mat(wall,tint,style==='none'?0:(style==='curtain'?5:4),seed,F.L/n*20,h/nf*20,WST[style]);
  if(style==='none')g.quad(F.p(0,y0),F.p(F.L,y0),F.p(F.L,y1),F.p(0,y1));else g.quad(F.p(0,y0),F.p(F.L,y0),F.p(F.L,y1),F.p(0,y1),[0,0,n,0,n,nf,0,nf],F.N)}
const FR='#e8e5dc';
function windowGeo(g,b,F,u0,u1,y0,y1,style,seed,kind=1,rec=0.16,sill=true){ // recessed opening with reveals, sill and glazing
  g.mat(b.wall==='curtain'?'paint':b.wall,b.tint,0,seed);const P=F.p;
  g.quad(P(u0,y0,0),P(u0,y0,-rec),P(u0,y1,-rec),P(u0,y1,0));g.quad(P(u1,y0,-rec),P(u1,y0,0),P(u1,y1,0),P(u1,y1,-rec));g.quad(P(u0,y1,-rec),P(u1,y1,-rec),P(u1,y1,0),P(u0,y1,0));g.quad(P(u0,y0,0),P(u1,y0,0),P(u1,y0,-rec),P(u0,y0,-rec));
  g.mat('plain','#ffffff',kind,seed,(u1-u0)*20,(y1-y0)*20,WST[style]);g.quad(P(u0,y0,-rec),P(u1,y0,-rec),P(u1,y1,-rec),P(u0,y1,-rec),[0,0,1,0,1,1,0,1],F.N);
  if(sill){g.mat('concrete','#d8d4ca',0);const a=u0-0.07,c=u1+0.07,o=0.09;g.quad(P(a,y0-0.09,o),P(c,y0-0.09,o),P(c,y0,o),P(a,y0,o));g.quad(P(a,y0,o),P(c,y0,o),P(c,y0,-rec*0.4),P(a,y0,-rec*0.4));g.quad(P(a,y0-0.09,0),P(c,y0-0.09,0),P(c,y0-0.09,o),P(a,y0-0.09,o))}}
function wallWithHoles(g,b,F,y0,y1,holes,seed){ // holes: [u0,u1,ya,yb] sorted along u
  g.mat(b.wall==='curtain'?'paint':b.wall,b.tint,0,seed);let u=0;const P=F.p,q=(a,c,d,e)=>{if(c-a>0.005&&e-d>0.005)g.quad(P(a,d),P(c,d),P(c,e),P(a,e))};
  for(const h of holes){q(u,h[0],y0,y1);q(h[0],h[1],y0,h[2]);q(h[0],h[1],h[3],y1);u=h[1]}q(u,F.L,y0,y1)}
const isShop=b=>b.shop||['shopflat','market','bank','hotel','ferry','airport'].includes(b.use);
const fineFloors=()=>R.q?.floors??5;
function detailBuilding(g,b){
  g.at(b.x,0,b.z,b.rot);g.dist=b.dist;const r=new RNG(b.seed),y=b.y,style=b.win,seed=b.seed%251;const top=y+b.h,upF=b.fl-1;
  g.mat('concrete','#a8a49b',0);for(let k=0;k<4;k++){const F=wallFrame(b,k);g.quad(F.p(0,b.base,0.03),F.p(F.L,b.base,0.03),F.p(F.L,y+0.18,0.03),F.p(0,y+0.18,0.03));g.quad(F.p(0,y+0.18,0.03),F.p(F.L,y+0.18,0.03),F.p(F.L,y+0.18,0),F.p(0,y+0.18,0))}
  for(let k=0;k<4;k++){const F=wallFrame(b,k),side=k===1||k===3;
    if(k!==0){const st=side&&['shopflat'].includes(b.use)?'none':style;if(b.wall==='curtain')flatWall(g,b,F,y,top,'curtain','plain',b.tint,b.fl,seed);else{flatWall(g,b,F,y,y+b.gf,b.use==='industry'||b.use==='farm'?'none':st,b.wall,b.tint,1,seed+k*7);if(upF>0)flatWall(g,b,F,y+b.gf,top,st,b.wall,b.tint,upF,seed+k*13)}continue}
    // street side
    const P=F.p;groundFloor(g,b,F,r,seed);
    if(b.wall==='curtain'){flatWall(g,b,F,y+b.gf,top,'curtain','plain',b.tint,upF,seed);g.mat('paint','#4c5356',0);const fl=fineFloors();for(let f=0;f<=Math.min(upF,fl*2);f++){const q=y+b.gf+f*b.st;g.box(...bx(F,-0.02,F.L+0.02,q-0.09,q+0.09,0,0.09))}const n=Math.max(1,Math.round(F.L/WBAY.curtain/2));if(fl)for(let i=0;i<=n;i++){const u=F.L*i/n;g.box(...bx(F,u-0.05,u+0.05,y+b.gf,Math.min(top,y+b.gf+14*b.st),0,0.13))}continue}
    if(!upF)continue;
    const nd=Math.min(upF,fineFloors()),bay=WBAY[style]||3,n=Math.max(1,Math.round(F.L/bay)),bw=F.L/n,R=WRECT[WST[style]];
    for(let f=0;f<nd;f++){const fy=y+b.gf+f*b.st,holes=[];for(let i=0;i<n;i++){const w=bw*R[0],u0=(i+0.5)*bw-w/2;const bal=b.balcony&&(i%2===(b.seed%2));holes.push([u0,u0+w,fy+(bal?0.08:b.st*R[1]),fy+b.st*R[2]])}
      wallWithHoles(g,b,F,fy,fy+b.st,holes,seed);
      holes.forEach((h,i)=>{windowGeo(g,b,F,h[0],h[1],h[2],h[3],style,seed+i*31+f*57,1,b.wall==='render'||b.wall==='timber'?0.12:0.17,!(b.balcony&&i%2===(b.seed%2)));
        if(b.balcony&&i%2===(b.seed%2))balcony(g,F,h[0]-0.55,h[1]+0.55,fy,r,b);
        else if(style==='tall'&&b.wall==='stone'&&f===0){g.mat('stone',b.tint,0);g.box(...bx(F,h[0]-0.16,h[1]+0.16,h[3]+0.02,h[3]+0.2,0,0.16))}
        else if(b.wall==='brick'){g.mat('concrete','#c9c2b2',0);g.box(...bx(F,h[0]-0.08,h[1]+0.08,h[3],h[3]+0.18,0,0.03))}
        if(b.use==='shopflat'&&r.chance(0.10)&&b.win!=='curtain'){g.mat('paint','#dcdcd6',0);g.box(...bx(F,h[0],h[0]+0.78,h[2]-0.72,h[2]-0.15,0.02,0.32));g.mat('plain','#3a3c3e',0);g.box(...bx(F,h[0]+0.08,h[0]+0.5,h[2]-0.66,h[2]-0.21,0.32,0.33))}})}
    if(upF>nd)flatWall(g,b,F,y+b.gf+nd*b.st,top,style,b.wall,b.tint,upF-nd,seed+3);
    if(b.wall==='stone'||b.wall==='brick'&&b.fl>2){g.mat(b.wall==='stone'?'stone':'concrete',b.wall==='stone'?b.tint:'#cbc3b1',0);g.box(...bx(F,0,F.L,y+b.gf-0.14,y+b.gf+0.1,0,0.12));g.box(...bx(F,-0.05,F.L+0.05,top-0.28,top+0.02,0,0.24))}
    // downpipe
    if(b.wall!=='curtain'){g.mat('paint',b.seed%2?'#2c2f31':'#dcd9cf',0);const u=b.seed%2?0.22:F.L-0.22;g.tube(P(u,y+0.2,0.09),P(u,top-0.1,0.09),0.045,6)}
    if(b.t==='mixed'&&b.seed%4===0&&upF>1)fireEscape(g,b,wallFrame(b,2),y+b.gf,upF);
  }
  if(b.side)for(const k of[1,3])sideArt(g,b,wallFrame(b,k),k,true);frontDress(g,b,wallFrame(b,0));
  roofOf(g,b,r,(fineFloors())>0||b.fl<3);
}
const bx=(F,u0,u1,y0,y1,o0,o1)=>{const a=F.p(u0,y0,o0),b=F.p(u1,y1,o1);return[Math.min(a[0],b[0]),y0,Math.min(a[2],b[2]),Math.max(a[0],b[0]),y1,Math.max(a[2],b[2])]};
function balcony(g,F,u0,u1,y,r,b){g.mat('concrete','#cfcac0',0);g.box(...bx(F,u0,u1,y-0.14,y+0.04,0,1.25));const m=b.seed%3;g.mat('paint',m===0?'#30363a':'#dfe0dc',0);const P=F.p;const rail=(a,c)=>{g.beam(a,c,0.05,0.05)};rail(P(u0,y+1.05,1.22),P(u1,y+1.05,1.22));rail(P(u0,y+1.05,0),P(u0,y+1.05,1.22));rail(P(u1,y+1.05,0),P(u1,y+1.05,1.22));
  if(m===1){g.mat('plain','#7f9aa0',0);g.quad(P(u0,y+0.1,1.21),P(u1,y+0.1,1.21),P(u1,y+1,1.21),P(u0,y+1,1.21));g.quad(P(u1,y+0.1,1.19),P(u0,y+0.1,1.19),P(u0,y+1,1.19),P(u1,y+1,1.19))}
  else{const n=Math.floor((u1-u0)/0.22);for(let i=0;i<=n;i++){const u=lerp(u0,u1,i/n);g.quad(P(u-0.012,y,1.22),P(u+0.012,y,1.22),P(u+0.012,y+1.04,1.22),P(u-0.012,y+1.04,1.22));if(i%2)g.quad(P(u+0.012,y,1.2),P(u-0.012,y,1.2),P(u-0.012,y+1.04,1.2),P(u+0.012,y+1.04,1.2))}}
  if(r.chance(0.35)){g.mat('leaves','#eef2dc',0);g.box(...bx(F,u0+0.15,u0+0.7,y+0.05,y+0.62,0.75,1.12))}}
function fireEscape(g,b,F,y0,fl){g.mat('paint','#33302c',0);const u0=F.L*0.3,u1=u0+3.2,P=F.p;for(let f=0;f<fl;f++){const y=y0+f*b.st;g.box(...bx(F,u0,u1,y-0.05,y,0,1.1));g.beam(P(u0,y+1,1.08),P(u1,y+1,1.08),0.04);g.beam(P(u0,y,1.08),P(u0,y+1,1.08),0.04);g.beam(P(u1,y,1.08),P(u1,y+1,1.08),0.04);if(f<fl-1)g.beam(P(f%2?u1-0.4:u0+0.4,y,0.6),P(f%2?u0+0.6:u1-0.6,y+b.st,0.6),0.6,0.05)}}
function doorAt(b,F,u,y,w,h,rec,style){const p=F.p(u-w/2,y,-rec);const c=Math.cos(b.rot),s=Math.sin(b.rot);b.door={x:b.x+p[0]*c+p[2]*s,y,z:b.z-p[0]*s+p[2]*c,rot:b.rot,w,h,style}}
function groundFloor(g,b,F,r,seed){const y=b.y,gf=b.gf,P=F.p,L=F.L,du=L/2+b.doorOff;const use=b.use;
  if(use==='industry'||use==='farm'||use==='fire'){ // big doors
    const n=use==='fire'?3:b.t==='barn'?1:Math.max(1,Math.floor(L/11)),bw=L/n;const holes=[],hh=Math.min(gf-0.7,use==='fire'?4:4.4);for(let i=0;i<n;i++){const w=Math.min(4.2,bw*0.62),c=(i+0.5)*bw+(i===0&&n===1&&L>9?-1:0);holes.push([c-w/2,c+w/2,y,y+hh])}
    const pd=Math.min(L-0.8,holes[n-1][1]+1.2);holes.push([pd-0.5,pd+0.5,y,y+2.15]);b.doorOff2=pd;
    wallWithHoles(g,b,F,y,y+gf,holes,seed);holes.forEach((h,i)=>{g.mat('concrete','#8c8982',0);g.quad(P(h[0],h[2],0),P(h[0],h[2],-0.25),P(h[0],h[3],-0.25),P(h[0],h[3],0));g.quad(P(h[1],h[2],-0.25),P(h[1],h[2],0),P(h[1],h[3],0),P(h[1],h[3],-0.25));g.quad(P(h[0],h[3],-0.25),P(h[1],h[3],-0.25),P(h[1],h[3],0),P(h[0],h[3],0));
      if(i<n){g.mat(b.t==='barn'?'timber':'metal',use==='fire'?'#8c2620':b.t==='barn'?'#6a4a35':['#5f6f78','#7b7568','#486a62'][b.seed%3],0);g.quad(P(h[0],h[2],-0.24),P(h[1],h[2],-0.24),P(h[1],h[3],-0.24),P(h[0],h[3],-0.24),[h[2],h[0],h[2],h[1],h[3],h[1],h[3],h[0]])}else doorAt(b,F,(h[0]+h[1])/2,y,1,2.15,0.12,1)});
    b.dx=b.x+(pd-L/2)*Math.cos(b.rot)+(b.d/2)*Math.sin(b.rot);b.dz=b.z-(pd-L/2)*Math.sin(b.rot)+(b.d/2)*Math.cos(b.rot);
    if(b.t==='shed'||b.t==='unit')sign(g,F,['factory','plant','port'][b.seed%3],L*0.5,y+Math.min(gf-1.3,6),Math.min(7,L*0.4));if(use==='fire')sign(g,F,'fire',L/2,y+gf-0.85,4.4);return}
  if(isShop(b)||use==='office'||use==='police'||use==='hospital'||use==='council'||use==='school'||use==='power'){
    const shop=use==='shopflat'||use==='market'||b.shop,big=!shop;const dw=big?1.9:1.15,dh=big?2.5:2.2;const sh=shop?y+0.45:y+0.5,hd=y+gf-(shop?1.05:0.9);const holes=[];const m=0.45,mw=big?2.2:2.6;
    const fill=(a,c)=>{const n=Math.max(0,Math.round((c-a)/mw));if(!n)return;const q=(c-a)/n;for(let i=0;i<n;i++)holes.push([a+i*q+(big?0.28:0.05),a+(i+1)*q-(big?0.28:0.05),sh,hd])};
    if(use==='school'||use==='council'||use==='police'&&b.k!=='hq'||use==='power'){fill(m,du-dw/2-0.4)}else fill(m,du-dw/2-0.25);const di=holes.length;holes.push([du-dw/2,du+dw/2,y,y+dh]);fill(du+dw/2+0.25,L-m);
    wallWithHoles(g,shop?{...b,wall:'paint',tint:b.front||'#2d3d38'}:b,F,y,y+gf,holes,seed);
    const pb=shop?{...b,wall:'paint',tint:'#3b3a37'}:b;
    holes.forEach((h,i)=>{if(i===di){const rc=big?0.35:0.75;g.mat(big?b.wall==='curtain'?'paint':b.wall:'paint',big?b.tint:'#4a4640',0);g.quad(P(h[0],h[2],0),P(h[0],h[2],-rc),P(h[0],h[3],-rc),P(h[0],h[3],0));g.quad(P(h[1],h[2],-rc),P(h[1],h[2],0),P(h[1],h[3],0),P(h[1],h[3],-rc));g.quad(P(h[0],h[3],-rc),P(h[1],h[3],-rc),P(h[1],h[3],0),P(h[0],h[3],0));g.mat('paving','#cfcac0',0);g.quad(P(h[0],y+0.02,0),P(h[1],y+0.02,0),P(h[1],y+0.02,-rc),P(h[0],y+0.02,-rc));doorAt(b,F,(h[0]+h[1])/2,y,h[1]-h[0],dh,rc-0.02,big?2:3)}
      else windowGeo(g,pb,F,h[0],h[1],h[2],h[3],big?(b.wall==='curtain'?'curtain':'wide'):'none',seed+i*17,shop?2:1,shop?0.10:0.2,big)});
    if(shop){const k='shop'+(b.sign??b.seed%SHOPN.length);g.mat('paint','#2f2e2b',0);g.box(...bx(F,0.12,L-0.12,y+gf-1.0,y+gf-0.2,0,0.13));sign(g,F,b.use==='market'?'market':k,L/2,y+gf-0.6,Math.min(L*0.82,5.0),0.145);
      if(b.seed%5<3){const a=0.35,e=L-0.35,yt=y+gf-1.02,yb=yt-0.62,aw=b.front||'#7a2f2a',sn=Math.max(4,Math.round((e-a)/.42));for(let i=0;i<sn;i++){const p0=lerp(a,e,i/sn),p1=lerp(a,e,(i+1)/sn);g.mat('fabric',b.seed%2?(i%2?'#fff6e6':aw):aw,0);g.quad(P(p0,yb,1.35),P(p1,yb,1.35),P(p1,yt,0.1),P(p0,yt,0.1));g.quad(P(p1,yb-0.01,1.35),P(p0,yb-0.01,1.35),P(p0,yt-0.01,0.1),P(p1,yt-0.01,0.1));g.tri3(P(p0,yb,1.352),P((p0+p1)/2,yb-0.24,1.352),P(p1,yb,1.352));g.quad(P(p0,yb-0.10,1.351),P(p1,yb-0.10,1.351),P(p1,yb,1.351),P(p0,yb,1.351))}if(0){g.quad(P(a,yb,1.35),P(e,yb,1.35),P(e,yt,0.1),P(a,yt,0.1));g.quad(P(e,yb-0.01,1.35),P(a,yb-0.01,1.35),P(a,yt-0.01,0.1),P(e,yt-0.01,0.1));g.quad(P(a,yb-0.22,1.35),P(e,yb-0.22,1.35),P(e,yb,1.35),P(a,yb,1.35));g.quad(P(e,yb-0.22,1.34),P(a,yb-0.22,1.34),P(a,yb,1.34),P(e,yb,1.34))}}
      else{g.mat('plain','#ffdba6',3,0,0,22);for(let i=0;i<3;i++){const u=L*(0.25+0.25*i);g.box(...bx(F,u-0.09,u+0.09,y+gf-0.15,y+gf-0.08,0.2,0.42))}}}
    else{const sk={police:b.k==='hq'?'hq':'st1',hospital:b.k==='hospital'?'hospital':'clinic',bank:'bank',school:'school',council:b.k==='courthouse'?'courthouse':'council',hotel:b.t==='motel'?'motel':'hotel'+(1+b.seed%3),airport:'terminal',ferry:'ferry',power:'power'}[use]||(b.k==='meridian'?'meridian':null);
      g.mat('concrete','#c9c5bb',0);const cw=Math.min(L*0.5,5.4);if(use!=='school'){g.box(...bx(F,du-cw/2,du+cw/2,y+dh+0.22,y+dh+0.42,0,1.7));g.mat('plain','#fff0d4',3,0,1,14);g.box(...bx(F,du-cw/3,du+cw/3,y+dh+0.19,y+dh+0.22,0.5,1.1));g.mat('paint','#777c7f',0);for(const s of[-1,1])g.tube(P(du+s*(cw/2-0.2),y,1.5),P(du+s*(cw/2-0.2),y+dh+0.22,1.5),0.06,8)}
      if(sk)sign(g,F,sk,L/2,y+gf+0.28-(b.fl===1?1.3:0),Math.min(L*0.7,SIGNS[sk]&&SIGNS[sk][2]-SIGNS[sk][0]>0.3?11:5.5),0.16);
      if(use==='police'){g.mat('plain','#4f86e8',3,0,1,16);for(const s of[-1,1])g.box(...bx(F,du+s*(cw/2+0.5)-0.16,du+s*(cw/2+0.5)+0.16,y+2.2,y+2.65,0.02,0.34))}
      if(use==='council'||use==='bank'){g.mat('stone',b.tint,0);for(let i=0;i<4;i++){const u=du+(i-1.5)*2.2;const p=P(u,0,1.5);g.lathe(p[0],p[2],[[0.42,y],[0.42,y+0.25],[0.31,y+0.4],[0.27,y+gf-0.75],[0.42,y+gf-0.5],[0.42,y+gf-0.36]],14)}g.box(...bx(F,du-4.1,du+4.1,y+gf-0.36,y+gf+0.1,0,2))}}
    return}
  // homes
  const dw=0.95,dh=2.1,n=Math.max(1,Math.round(L/WBAY.house)),R=WRECT[4],holes=[],bw=L/n;const di=Math.floor(n/2);const off=(di+0.5)*bw;b.doorOff=off-L/2;b.dx=b.x+b.doorOff*Math.cos(b.rot)+(b.d/2)*Math.sin(b.rot);b.dz=b.z-b.doorOff*Math.sin(b.rot)+(b.d/2)*Math.cos(b.rot);
  const many=b.t==='row'?3:99;const isD=i=>i===di||Math.abs(i-di)%many===0;for(let i=0;i<n;i++){const c=(i+0.5)*bw;if(isD(i))holes.push([c-dw/2,c+dw/2,y+0.16,y+0.16+dh]);else{const w=Math.min(1.9,bw*0.6);holes.push([c-w/2,c+w/2,y+gf*0.30,y+gf*0.80])}}
  wallWithHoles(g,b,F,y,y+gf,holes,seed);holes.forEach((h,i)=>{if(isD(i)){const rc=0.14;g.mat('paint',FR,0);g.quad(P(h[0],h[2],0),P(h[0],h[2],-rc),P(h[0],h[3],-rc),P(h[0],h[3],0));g.quad(P(h[1],h[2],-rc),P(h[1],h[2],0),P(h[1],h[3],0),P(h[1],h[3],-rc));g.quad(P(h[0],h[3],-rc),P(h[1],h[3],-rc),P(h[1],h[3],0),P(h[0],h[3],0));if(i===di)doorAt(b,F,(h[0]+h[1])/2,y+0.16,dw,dh,rc-0.01,0);else{g.mat('paint',['#27463c','#5c2420','#22324a','#d8d2c2','#6b4a2c','#30302e'][(b.seed+i)%6],0);g.quad(P(h[0],h[2],-rc),P(h[1],h[2],-rc),P(h[1],h[3],-rc),P(h[0],h[3],-rc));for(const [q0,q1] of[[0.1,0.4],[0.47,0.93]])g.box(...bx(F,h[0]+0.14,h[1]-0.14,h[2]+dh*q0,h[2]+dh*q1,-rc,-rc+0.015))}
      g.mat('concrete','#b9b4a8',0);g.box(...bx(F,h[0]-0.35,h[1]+0.35,y-0.4,y+0.16,0,0.95));if(b.t!=='cottage'&&b.t!=='row'){g.mat('timber','#e3dfd4',0);g.box(...bx(F,h[0]-0.4,h[1]+0.4,h[3]+0.18,h[3]+0.27,0,0.95));for(const s of[h[0]-0.32,h[1]+0.32])g.beam(P(s,y+0.16,0.85),P(s,h[3]+0.18,0.85),0.09)}
      g.mat('plain','#ffd9a0',3,0,0,16);g.box(...bx(F,h[1]+0.16,h[1]+0.28,y+1.85,y+2.07,0.02,0.15))}else windowGeo(g,b,F,h[0],h[1],h[2],h[3],'house',seed+i*31,1,0.13)});
  if(b.garden){g.mat('paving','#c9c1b1',0);const u=off;g.quad(P(u-0.6,y+0.02,0.9),P(u-0.6,y+0.02,b.set),P(u+0.6,y+0.02,b.set),P(u+0.6,y+0.02,0.9),null,[0,1,0])}
}
function sign(g,F,k,u,yc,w,o=0.16){const s=SIGNS[k];if(!s)return;const h=w*(s[3]-s[1])/(s[2]-s[0]);g.mat('plain','#ffffff',6,0,10);const P=F.p;g.quad(P(u-w/2,yc-h/2,o),P(u+w/2,yc-h/2,o),P(u+w/2,yc+h/2,o),P(u-w/2,yc+h/2,o),[s[0],s[1],s[2],s[1],s[2],s[3],s[0],s[3]],F.N);g.mat('paint','#2a2a2a',0);g.box(...bx(F,u-w/2,u+w/2,yc-h/2,yc+h/2,0,o-0.012))}
function roofOf(g,b,r,detail){const t=b.y+b.h,w=b.w/2,d=b.d/2,k=b.roof;
  if(k==='flat'){const pw=0.28,ph=b.wall==='curtain'?1.2:0.8;g.mat('roofflat',['#9a9790','#8c8a86','#a7a39a'][b.seed%3],0);g.quad([-w,t,d],[w,t,d],[w,t,-d],[-w,t,-d]);
    const wl=b.wall==='curtain'?'paint':b.wall,tc=b.wall==='curtain'?'#59636a':b.tint;g.mat(wl,tc,0);
    g.quad([-w,t,d],[w,t,d],[w,t+ph,d],[-w,t+ph,d]);g.quad([w,t,-d],[-w,t,-d],[-w,t+ph,-d],[w,t+ph,-d]);g.quad([w,t,d],[w,t,-d],[w,t+ph,-d],[w,t+ph,d]);g.quad([-w,t,-d],[-w,t,d],[-w,t+ph,d],[-w,t+ph,-d]);
    if(detail){const a=w-pw,c=d-pw;g.quad([a,t,c],[-a,t,c],[-a,t+ph,c],[a,t+ph,c]);g.quad([-a,t,-c],[a,t,-c],[a,t+ph,-c],[-a,t+ph,-c]);g.quad([a,t,-c],[a,t,c],[a,t+ph,c],[a,t+ph,-c]);g.quad([-a,t,c],[-a,t,-c],[-a,t+ph,-c],[-a,t+ph,c]);g.mat('concrete','#c4c0b6',0);g.quad([-w-0.05,t+ph,d+0.05],[w+0.05,t+ph,d+0.05],[a,t+ph,c],[-a,t+ph,c]);g.quad([w+0.05,t+ph,-d-0.05],[-w-0.05,t+ph,-d-0.05],[-a,t+ph,-c],[a,t+ph,-c]);g.quad([w+0.05,t+ph,d+0.05],[w+0.05,t+ph,-d-0.05],[a,t+ph,-c],[a,t+ph,c]);g.quad([-w-0.05,t+ph,-d-0.05],[-w-0.05,t+ph,d+0.05],[-a,t+ph,c],[-a,t+ph,-c]);
      // plant and clutter
      const hx=r.r(-w*0.4,w*0.4),hz=r.r(-d*0.4,d*0.1);g.mat(b.wall==='curtain'?'metal':b.wall,b.wall==='curtain'?'#8b9498':b.tint,0);g.box(hx-1.6,t,hz-1.4,hx+1.6,t+2.5,hz+1.4,'d');g.mat('paint','#5a6468',0);g.quad([hx-0.45,t,hz+1.42],[hx+0.45,t,hz+1.42],[hx+0.45,t+2,hz+1.42],[hx-0.45,t+2,hz+1.42]);
      const m=clamp(Math.floor(b.w*b.d/90),1,7);for(let i=0;i<m;i++){const x=r.r(-w+1.5,w-1.5),z=r.r(-d+1.4,d-1.4);if(Math.abs(x-hx)<2.6&&Math.abs(z-hz)<2.4)continue;if(r.chance(0.65)){g.mat('paint','#b9bcb8',0);const a=r.r(0.5,1.1),h=r.r(0.7,1.3);g.box(x-a,t+0.12,z-0.5,x+a,t+h,z+0.5,'d');g.mat('plain','#2d3032',0);g.lathe(x,z,[[0.36,t+h],[0.36,t+h+0.05]],10)}else{g.mat('metal','#a9adab',0);g.lathe(x,z,[[0.16,t],[0.16,t+0.9],[0.28,t+0.95],[0.05,t+1.15]],8)}}
      if(b.t==='mixed'&&b.seed%3===0){g.mat('timber','#7a6650',0);const x=-w*0.55,z=-d*0.4;g.lathe(x,z,[[1.1,t+1.6],[1.1,t+3.7],[0,t+4.5]],14);g.mat('paint','#3a3834',0);for(const [i,j] of[[-1,-1],[1,-1],[1,1],[-1,1]])g.beam([x+i*0.8,t,z+j*0.8],[x+i*0.8,t+1.7,z+j*0.8],0.1)}
      if(b.fl>12){g.mat('paint','#c8c8c4',0);g.tube([hx,t+2.5,hz],[hx,t+9.5,hz],0.09,6,0.03);g.mat('plain','#ff3322',3,0,1,30);g.box(hx-0.12,t+9.4,hz-0.12,hx+0.12,t+9.65,hz+0.12)}}
    if(b.k==='meridian'){g.mat('curtain'===b.wall?'paint':'paint','#6d7a80',0);g.box(-w*0.62,t,-d*0.62,w*0.62,t+7,d*0.62,'d');g.tube([0,t+7,0],[0,t+30,0],0.5,8,0.08);g.mat('plain','#ff3322',3,0,1,40);g.box(-0.3,t+29.6,-0.3,0.3,t+30.2,0.3)}
    if(b.k==='hospital'){g.mat('concrete','#b9b6ad',0);g.lathe(0,0,[[9.5,t+0.02],[9.5,t+1.3]],24);g.mat('paint','#e9e6d8',0);g.box(-3,t+1.31,-0.5,3,t+1.33,0.5);g.box(-3,t+1.31,-3.6,-2.1,t+1.33,3.6);g.box(2.1,t+1.31,-3.6,3,t+1.33,3.6)}
    if(b.k==='power'){g.mat('brick','#96604c',0);for(const x of[-18,0,18])g.lathe(x,-d-7,[[3.2,b.base],[2.7,b.y+30],[2.2,b.y+62],[2.4,b.y+63]],20);g.mat('plain','#ff3322',3,0,1,40);for(const x of[-18,0,18])g.box(x-0.3,b.y+63,-d-7.3,x+0.3,b.y+63.6,-d-6.7)}
    return}
  const tile=b.wall==='metal'?'metal':b.wall==='timber'&&b.t==='barn'?'metal':'rooftile',tc=b.wall==='metal'?'#8d989c':b.t==='barn'?'#6f6a63':b.roofc||['#8a4b38','#7d4534','#5b5a5c','#6b4a3c','#4e5358'][b.seed%5];const ov=0.38;
  if(k==='saw'){const n=Math.max(2,Math.round(b.w/9)),s=b.w/n,h=2.6;for(let i=0;i<n;i++){const x0=-w+i*s,x1=x0+s;g.mat('metal',tc,0);g.quad([x0,t+0.1,d],[x1,t+h,d],[x1,t+h,-d],[x0,t+0.1,-d]);g.mat('plain','#ffffff',4,b.seed,60,h*20,6);g.quad([x1,t,d],[x1,t,-d],[x1,t+h,-d],[x1,t+h,d],[0,0,Math.round(b.d/3),0,Math.round(b.d/3),1,0,1]);g.mat(b.wall,b.tint,0);g.tri3([x0,t,d],[x1,t,d],[x1,t+h,d]);g.tri3([x1,t,-d],[x0,t,-d],[x1,t+h,-d])}return}
  if(k==='hip'){const h=Math.min(w,d)*0.62,rl=Math.max(0,w-d),rd=Math.max(0,d-w),W=w+ov,D=d+ov,e=t-0.12;g.mat(tile,tc,0);const R1=[rl,t+h,-rd],R2=[-rl,t+h,-rd],R3=[-rl,t+h,rd],R4=[rl,t+h,rd];g.quad([-W,e,D],[W,e,D],R4,R3);g.quad([W,e,-D],[-W,e,-D],R2,R1);g.quad([W,e,D],[W,e,-D],R1,R4);g.quad([-W,e,-D],[-W,e,D],R3,R2);g.mat('paint','#dcd8cc',0);g.quad([-W,e-0.01,-D],[W,e-0.01,-D],[W,e-0.01,D],[-W,e-0.01,D]);if(detail)gutter(g,W,D,e);if(detail)chimney(g,b,w*0.4,0,t+h*0.55,r);return}
  // gable, ridge along the longer side unless it is a terrace
  const along=(b.t==='barn'||b.t==='unit'||b.t==='shed')?b.w<b.d:false;const span=along?w:d,len=along?d:w,h=span*(b.wall==='metal'?0.34:b.t==='chalet'?0.85:0.72);const party=b.t==='terrace'||b.t==='guest';const ol=party?0.02:ov;
  const V=(u,y,v)=>along?[v,y,-u]:[u,y,v];const sl=h/span;const e=t-sl*ov;g.mat(tile,tc,0);g.quad(V(-len-ol,e,span+ov),V(len+ol,e,span+ov),V(len+ol,t+h,0),V(-len-ol,t+h,0));g.quad(V(len+ol,e,-span-ov),V(-len-ol,e,-span-ov),V(-len-ol,t+h,0),V(len+ol,t+h,0));
  if(detail){g.mat('paint','#d9d5c9',0);g.quad(V(len+ol,e-0.03,span+ov),V(-len-ol,e-0.03,span+ov),V(-len-ol,t+h-0.05,0),V(len+ol,t+h-0.05,0));g.quad(V(-len-ol,e-0.03,-span-ov),V(len+ol,e-0.03,-span-ov),V(len+ol,t+h-0.05,0),V(-len-ol,t+h-0.05,0));
    if(!party)for(const s of[-1,1])for(const q of[-1,1])g.beam(V(s*(len+ol),e-0.05,q*(span+ov)),V(s*(len+ol),t+h-0.04,0),0.05,0.2);g.mat(tile==='metal'?'metal':'rooftile',tc,0);g.beam(V(-len-ol,t+h+0.02,0),V(len+ol,t+h+0.02,0),0.24,0.14);g.mat('paint','#2f3133',0);for(const q of[-1,1])g.beam(V(-len-ol,e+0.02,q*(span+ov+0.05)),V(len+ol,e+0.02,q*(span+ov+0.05)),0.11,0.11)}
  g.mat(b.wall,b.tint,0);g.tri3(V(len,t,span),V(len,t,-span),V(len,t+h,0));g.tri3(V(-len,t,-span),V(-len,t,span),V(-len,t+h,0));
  if(detail&&b.t==='row')for(let u=-len+4.5;u<len-1;u+=10.4)chimney(g,b,u,0,t+h,r);
  if(detail&&['house','terrace','cottage','guest','farmhouse','chalet','villa'].includes(b.t))chimney(g,b,len*(b.seed%2?0.72:-0.72),0,t+h,r);
  if(detail&&b.t==='terrace'&&b.seed%2){g.mat('render','#ddd8cb',0);const x=0,z=span*0.55,y0=t+h*0.35;g.box(x-0.8,y0-0.8,z-1.4,x+0.8,y0+0.95,z+0.35,'d');g.mat('plain','#fff',1,b.seed,28,22,4);g.quad([x-0.62,y0-0.1,z+0.36],[x+0.62,y0-0.1,z+0.36],[x+0.62,y0+0.8,z+0.36],[x-0.62,y0+0.8,z+0.36],[0,0,1,0,1,1,0,1]);g.mat('rooftile',tc,0);g.box(x-0.95,y0+0.95,z-1.5,x+0.95,y0+1.05,z+0.5)}
}
function gutter(g,W,D,e){g.mat('paint','#2f3133',0);g.beam([-W,e+0.03,D+0.05],[W,e+0.03,D+0.05],0.1);g.beam([-W,e+0.03,-D-0.05],[W,e+0.03,-D-0.05],0.1);g.beam([W+0.05,e+0.03,-D],[W+0.05,e+0.03,D],0.1);g.beam([-W-0.05,e+0.03,-D],[-W-0.05,e+0.03,D],0.1)}
function chimney(g,b,x,z,y,r){g.mat('brick','#9d5b46',0);g.box(x-0.45,y-1.4,z-0.32,x+0.45,y+1.05,z+0.32,'d');g.mat('concrete','#b8b2a4',0);g.box(x-0.52,y+1.05,z-0.39,x+0.52,y+1.17,z+0.39);g.mat('rooftile','#b0603f',0);for(const s of[-0.2,0.2])g.lathe(x+s,z,[[0.13,y+1.17],[0.11,y+1.55]],8)}
function shadowBox(g,b){g.at(b.x,0,b.z,b.rot);const w=b.w/2,d=b.d/2,y0=b.base,t=b.y+b.h+(b.roof==='flat'?0.8:0);g.box(-w,y0,-d,w,t,d,'d');if(b.roof!=='flat'&&b.roof!=='saw')roofOf(g,b,new RNG(1),false)}
function simpleBuilding(g,b){g.at(b.x,0,b.z,b.rot);g.dist=b.dist;const y=b.y,top=y+b.h,seed=b.seed%251;for(let k=0;k<4;k++){const F=wallFrame(b,k),side=(k===1||k===3)&&b.use==='shopflat';const st=b.use==='industry'||b.use==='farm'?(b.t==='shed'?'strip':'none'):side?'none':b.win;if(b.wall==='curtain')flatWall(g,b,F,b.base,top,'curtain','plain',b.tint,b.fl,seed);else flatWall(g,b,F,k===0?b.base:b.base,top,st,b.wall,b.tint,b.fl,seed+k*13)}
  if(isShop(b)){const F=wallFrame(b,0);g.mat('plain','#ffffff',2,seed,Math.min(250,F.L*20/3),(b.gf-1.4)*20,0);const n=3;for(let i=0;i<n;i++)g.quad(F.p(0.4+i*(F.L-0.8)/n,y+0.4,0.06),F.p(0.4+(i+1)*(F.L-0.8)/n-0.15,y+0.4,0.06),F.p(0.4+(i+1)*(F.L-0.8)/n-0.15,y+b.gf-1,0.06),F.p(0.4+i*(F.L-0.8)/n,y+b.gf-1,0.06),[0,0,1,0,1,1,0,1],F.N)}
  if(b.side)for(const k of[1,3])sideArt(g,b,wallFrame(b,k),k,false);roofOf(g,b,new RNG(b.seed),false)}

// ---- free-standing sites ----
function siteGeo(g,s,detail){if(s.k==='mon'){g.dist=s.i;g.at(s.x,0,s.z,s.rot||0);monumentGeo(g,s,detail);return}g.dist=s.k==='pier'?8:s.k==='crane'?7:s.k==='stadium'?0:15;const gy=terrainH(s.x,s.z);g.at(s.x,0,s.z,s.rot||0);
  if(s.k==='pier'){const L=s.len,w=s.w/2,y=3.6;g.mat('planks','#b7a58c',0);g.box(-w,y-0.25,-12,w,y,L);g.mat('timber','#6d5a47',0);for(let z=0;z<L;z+=9)for(const x of[-w+0.5,0,w-0.5])g.tube([x,-12,z],[x,y-0.2,z],0.26,7);g.mat('paint','#e7e4da',0);for(const q of[-w,w]){g.beam([q,y+1.05,-12],[q,y+1.05,L],0.08,0.08);g.beam([q,y+0.55,-12],[q,y+0.55,L],0.05,0.05);if(detail)for(let z=-12;z<=L;z+=2.4)g.beam([q,y,z],[q,y+1.05,z],0.07)}
    g.mat('timber','#e6e0d0',0);g.box(-5.4,y,L-34,5.4,y+4.6,L-12,'d');g.mat('plain','#fff',4,33,62,92,2);g.quad([-5.45,y,L-34],[-5.45,y,L-12],[-5.45,y+4.6,L-12],[-5.45,y+4.6,L-34],[0,0,7,0,7,1,0,1]);g.quad([5.45,y,L-12],[5.45,y,L-34],[5.45,y+4.6,L-34],[5.45,y+4.6,L-12],[0,0,7,0,7,1,0,1]);g.mat('rooftile','#3f6b68',0);g.quad([-6,y+4.5,L-11.4],[6,y+4.5,L-11.4],[0,y+8,L-14],[0,y+8,L-14]);g.quad([6,y+4.5,L-11.4],[6,y+4.5,L-34.6],[0,y+8,L-32],[0,y+8,L-14]);g.quad([-6,y+4.5,L-34.6],[-6,y+4.5,L-11.4],[0,y+8,L-14],[0,y+8,L-32]);g.quad([6,y+4.5,L-34.6],[-6,y+4.5,L-34.6],[0,y+8,L-32],[0,y+8,L-32]);
    g.mat('plain','#ffd9a0',3,0,0,26);for(let z=4;z<L;z+=14)for(const q of[-w+0.2,w-0.2])g.box(q-0.13,y+3.2,z-0.13,q+0.13,y+3.5,z+0.13);g.mat('paint','#3b4447',0);for(let z=4;z<L;z+=14)for(const q of[-w+0.2,w-0.2])g.tube([q,y,z],[q,y+3.2,z],0.05,6)}
  else if(s.k==='lighthouse'){g.mat('stone','#c9c3b4',0);g.lathe(0,0,[[6,gy-2],[6,gy+1.2]],20);g.mat('render','#f0ede4',0);g.lathe(0,0,[[3.4,gy+1.2],[2.9,gy+8]],20,false);g.mat('render','#a8322a',0);g.lathe(0,0,[[2.9,gy+8],[2.6,gy+14]],20,false);g.mat('render','#f0ede4',0);g.lathe(0,0,[[2.6,gy+14],[2.2,gy+21]],20);g.mat('paint','#2f3437',0);g.lathe(0,0,[[3,gy+21],[3,gy+21.3]],20);for(let i=0;i<14;i++){const a=i/14*TAU;g.tube([Math.cos(a)*2.9,gy+21.3,Math.sin(a)*2.9],[Math.cos(a)*2.9,gy+22.3,Math.sin(a)*2.9],0.03,4)}g.mat('plain','#fff4d0',3,0,0,60);g.lathe(0,0,[[1.1,gy+21.6],[1.1,gy+23.4]],12);g.mat('paint','#7e2620',0);g.lathe(0,0,[[1.9,gy+23.8],[1.5,gy+24.7],[0,gy+25.8]],16)}
  else if(s.k==='dam'){const y=RESERVOIR.y+3,L=s.len/2;g.mat('concrete','#bdb9ae',0);for(let i=0;i<10;i++){const a=(i/10-0.5)*2,b=((i+1)/10-0.5)*2,f=t=>-14*(1-t*t);const x0=a*L,x1=b*L,z0=-f(a)*1,z1=-f(b)*1;g.quad([x0,y-62,z0+22],[x1,y-62,z1+22],[x1,y,z1+3],[x0,y,z0+3]);g.quad([x1,y-30,z1-3],[x0,y-30,z0-3],[x0,y,z0-3],[x1,y,z1-3]);g.quad([x0,y,z0+3],[x1,y,z1+3],[x1,y,z1-3],[x0,y,z0-3]);g.quad([x0,y,z0+3.1],[x1,y,z1+3.1],[x1,y+1.1,z1+3.1],[x0,y+1.1,z0+3.1]);g.quad([x1,y,z1-3.1],[x0,y,z0-3.1],[x0,y+1.1,z0-3.1],[x1,y+1.1,z1-3.1])}}
  else if(s.k==='stadium'){const y=gy;g.mat('grass','#a8c98a',0);g.box(-52,y-1,-34,52,y+0.12,34);g.mat('paint','#f2f2ee',0);const Q=(a,b,c,d)=>g.box(a,y+0.12,b,c,y+0.135,d,'d');Q(-50,-32,50,-31.85);Q(-50,31.85,50,32);Q(-50,-32,-49.85,32);Q(49.85,-32,50,32);Q(-0.08,-32,0.08,32);
    for(const sd of[-1,1])for(let k=0;k<9;k++){const h=0.45*(k+1),o=38+k*0.95;g.mat('concrete','#a9a69d',0);g.box(-54,y,sd>0?o:-o-0.95,54,y+h+0.4,sd>0?o+0.95:-o);g.mat('paint',k%3===0?'#c8b24a':'#2f5f49',0);if(detail)for(let x=-53;x<53;x+=0.62)g.box(x,y+h+0.4,(sd>0?o+0.45:-o-0.8),x+0.46,y+h+0.75,(sd>0?o+0.8:-o-0.45),'d')}
    for(const sd of[-1,1]){g.mat('metal','#8f9a9d',0);g.box(-55,y+11,sd>0?37:-49,55,y+11.35,sd>0?49:-37);g.mat('paint','#5c6568',0);for(let x=-54;x<=54;x+=13.5)g.beam([x,y,sd*48.3],[x,y+11,sd*48.3],0.4)}
    for(const x of[-60,60])for(const z of[-46,46]){g.mat('paint','#a9adab',0);g.tube([x,y-1,z],[x,y+26,z],0.4,8,0.25);g.mat('plain','#fff6e4',3,0,0,60);g.box(x-1.8,y+25,z-0.3,x+1.8,y+28,z+0.3)}}
  else if(s.k==='crane'){const c=['#b8452f','#2f5f86','#c79a3a','#b8452f'][s.n.slice(-1)-1]||'#b8452f',y=3.4;g.mat('paint',c,0);for(const x of[-8,8])for(const z of[-9,9])g.beam([x,y,z],[x,y+34,z*0.9],1.1);for(const x of[-8,8]){g.beam([x,y+12,-9],[x,y+12,9],0.9);g.beam([x,y+12,-9],[x,y+33,8],0.5);g.beam([x,y+34,-24],[x,y+34,46],1.0,1.5)}for(const z of[-24,-9,9,24,46])g.beam([-8,y+34,z],[8,y+34,z],0.8);for(const x of[-8,8]){g.beam([x,y+34,-4],[x*0.4,y+50,-2],0.8);g.beam([x*0.4,y+50,-2],[x,y+35,42],0.3);g.beam([x*0.4,y+50,-2],[x,y+35,-23],0.3)}g.mat('metal','#d5d3ca',0);g.box(-3,y+35,-20,3,y+39,-10);g.mat('plain','#fff',4,9,40,50,2);g.box(-1.5,y+30.5,12,1.5,y+33,15);g.mat('paint','#2c2f31',0);for(const x of[-1,1])g.beam([x,y+33,28],[x,y+14,28],0.07);g.box(-1.3,y+13.4,22,1.3,y+14,34);g.mat('metal','#7c3b2e',0);g.box(-1.22,y+10.8,22,1.22,y+13.4,34)}
  else if(s.k==='jetty'||s.k==='ferryquay'){const w=s.w/2,y=1.5;g.mat('planks','#a5937a',0);g.box(-w,y-0.22,-12,w,y,s.len);g.mat('timber','#5f4f3e',0);for(let z=0;z<s.len;z+=6)for(const x of[-w+0.2,w-0.2])g.tube([x,-9,z],[x,y+0.6,z],0.16,6)}
  else if(s.k==='runway'){const L=RUNWAY.rl/2,w=RUNWAY.w/2,y=9.14;g.at(RUNWAY.rx,0,s.z,0);g.dist=12;g.mat('asphalt','#c9c9c9',0);g.quad([-L,y,w],[L,y,w],[L,y,-w],[-L,y,-w]);g.mat('paint','#eeeeea',0);for(let x=-L+90;x<L-90;x+=60)g.quad([x,y+0.02,0.45],[x+32,y+0.02,0.45],[x+32,y+0.02,-0.45],[x,y+0.02,-0.45]);for(const q of[-1,1]){for(let i=0;i<8;i++)for(const sd of[-1,1]){const z=sd*(3+i*2.3);g.quad([q*(L-42),y+0.02,z+0.8],[q*(L-42)+30,y+0.02,z+0.8],[q*(L-42)+30,y+0.02,z-0.8],[q*(L-42),y+0.02,z-0.8].map((v,k)=>v))}g.quad([-L,y+0.02,q*(w-1)+0.4],[L,y+0.02,q*(w-1)+0.4],[L,y+0.02,q*(w-1)-0.4],[-L,y+0.02,q*(w-1)-0.4])}
    g.mat('plain','#fff3d0',3,0,0,40);for(let x=-L;x<=L;x+=45)for(const q of[-1,1])g.box(x-0.15,y,q*(w+1.5)-0.15,x+0.15,y+0.35,q*(w+1.5)+0.15);
    // aircraft on the stand
    g.at(s.x+150,0,s.z+112,0.35);airliner(g,9.1);g.at(s.x+260,0,s.z+118,-0.2);airliner(g,9.1)}
}
function airliner(g,y){const c=y+3.6;g.mat('paint','#f2f3f1',0);const P=[];g.tube([0,c,-15],[0,c,12],1.95,18);g.tube([0,c,12],[0,c-0.3,17.5],1.95,18,0.5);g.tube([0,c+0.5,-23],[0,c,-15],0.5,18,1.95);g.mat('paint','#24506b',0);g.box(-0.18,c+1.5,-22.5,0.18,c+7,-18.6);g.mat('paint','#dfe1df',0);for(const s of[-1,1]){const A=[s*1.5,c-0.9,3],B=[s*16,c+0.4,-6],C=[s*16,c+0.4,-8],D=[s*1.5,c-0.9,-4];if(s>0){g.quad(D,A,B,C);g.quad(C,B,A,D)}else{g.quad(A,D,C,B);g.quad(B,C,D,A)}g.tube([s*5.6,c-1.7,-1],[s*5.6,c-1.7,3.4],0.85,12);const E=[s*0.6,c+0.8,-18],F=[s*6,c+1.1,-22];g.beam(E,F,1.6,0.16);g.mat('rubber'==='x'?'plain':'plain','#1a1a1a',0);g.lathe(s*2.6,-2,[[0.1,y],[0.5,y+0.5],[0.1,y+1]],8);g.mat('paint','#dfe1df',0)}g.lathe(0,12,[[0.1,y],[0.4,y+0.4],[0.1,y+0.8]],8);g.mat('paint','#8c9296',0);g.tube([0,y+0.4,12],[0,c-1.7,12],0.12,6);for(const s of[-1,1])g.tube([s*2.6,y+0.5,-2],[s*2,c-1.6,-2],0.14,6);g.mat('plain','#20282c',1,3,30,14,7);g.quad([-1.1,c+0.5,16.3],[1.1,c+0.5,16.3],[1.0,c+1.35,14.7],[-1.0,c+1.35,14.7],[0,0,1,0,1,1,0,1])}

// ---- roads ----
function walkOf(g){const D=CONFIG.districts[g.dist],w=D&&DRESS[D.style]?.walk||['paving','#e4dfd6'];g.mat(w[0],w[1],0)}
function roadPiece(g,e){const c=CONFIG.roads[e.cls],A=e.a,B=e.b,ax=W.nx[A],az=W.nz[A],ux=(W.nx[B]-ax)/e.len,uz=(W.nz[B]-az)/e.len,ya=W.ny[A],yb=W.ny[B];g.at(0,0,0,0);g.dist=e.dist<0?15:e.dist;
  const end=(n,t,first)=>{ // perpendicular at each end, mitred where two pieces meet
    let px=-uz,pz=ux;if(t===0&&W.adj[n].length===2){const o=W.edges[W.adj[n][0]===e.id?W.adj[n][1]:W.adj[n][0]],far=o.a===n?o.b:o.a;let vx=(W.nx[far]-W.nx[n])/o.len,vz=(W.nz[far]-W.nz[n])/o.len;if(!first){vx=-vx;vz=-vz}else{}const sx=first?-vx:-vx,sz=first?-vz:-vz;let qx=-sz,qz=sx;const mx=px+qx,mz=pz+qz,ml=Math.hypot(mx,mz);if(ml>0.5){const k=2/(ml*ml);px=mx*k;pz=mz*k}}
    const s=first?t:e.len-t;return{x:ax+ux*s,z:az+uz*s,y:lerp(ya,yb,s/e.len),px,pz,s}};
  const p=end(A,e.trimA,true),q=end(B,e.trimB,false);const P=(f,o,h)=>[f.x+f.px*o,f.y+h,f.z+f.pz*o];
  const strip=(o0,o1,h0,h1,uvf)=>{ // o increases to the +perp side; seen from above
    const a=P(p,o0,h0),b=P(p,o1,h1),d=P(q,o0,h0),f=P(q,o1,h1);g.quad(a,b,f,d,uvf?[o0,p.s,o1,p.s,o1,q.s,o0,q.s]:[a[0],a[2],b[0],b[2],f[0],f[2],d[0],d[2]],[0,1,0]);fixUp(g)};
  const T={motorway:0,main:1,street:2,country:3,track:4}[e.cls];
  g.mat(e.cls==='track'?'dirt':'asphalt',e.cls==='track'?'#c9bda6':e.cls==='motorway'?'#d6d6d6':e.cls==='country'?'#e2ddd4':'#e6e6e6',8,0,c.hw*10,T);
  strip(c.hw,-c.hw,0,0,true);
  if(c.walk){for(const s of[1,-1]){const k=(a,b,h0,h1)=>s>0?strip(b,a,h1,h0):strip(-a,-b,h0,h1);g.mat('concrete','#b4b1a9',0);k(c.hw,c.hw+0.16,0.15,0.15);const a=P(p,s*c.hw,-0.02),b=P(q,s*c.hw,-0.02),d=P(q,s*c.hw,0.15),f=P(p,s*c.hw,0.15);if(s>0)g.quad(a,b,d,f);else g.quad(b,a,f,d);walkOf(g);k(c.hw+0.16,c.hw+c.walk,0.15,0.15);const o=s*(c.hw+c.walk),h=P(p,o,-0.7),i=P(q,o,-0.7),j=P(q,o,0.15),l=P(p,o,0.15);g.mat('concrete','#a5a198',0);if(s>0)g.quad(i,h,l,j);else g.quad(h,i,j,l);
      // drains
      g.mat('plain','#2a2c2d',0);for(let t=e.trimA+9;t<e.len-e.trimB-4;t+=34){const y=lerp(ya,yb,t/e.len)+0.012,o1=s*(c.hw-0.42),x=ax+ux*t-uz*o1,z=az+uz*t+ux*o1,w=0.22,l2=0.28;g.quad([x-ux*l2-uz*w,y,z-uz*l2+ux*w],[x+ux*l2-uz*w,y,z+uz*l2+ux*w],[x+ux*l2+uz*w,y,z+uz*l2-ux*w],[x-ux*l2+uz*w,y,z-uz*l2-ux*w],null,[0,1,0])}}}
  else{g.mat('dirt','#a59c88',0);strip(c.hw+1.5,c.hw,-0.42,-0.01);strip(-c.hw,-c.hw-1.5,-0.01,-0.42)}
  const mid=(t,o,h)=>[ax+ux*t-uz*o,lerp(ya,yb,t/e.len)+h,az+uz*t+ux*o];
  if(e.cls==='motorway'){const t0=e.trimA>0?e.trimA+3:0,t1=e.len-(e.trimB>0?e.trimB+3:0);g.mat('concrete','#b9b7af',0);if(t1>t0){g.beam(mid(t0,0,0.36),mid(t1,0,0.36),0.46,0.74);g.mat('metal','#a8adad',0);for(const s of[-1,1])g.beam(mid(t0,s*(c.hw+0.5),0.55),mid(t1,s*(c.hw+0.5),0.55),0.1,0.3)}}
  if(e.bridge){g.mat('concrete','#b5b2a8',0);const a=P(p,c.hw+0.5,-0.02),b=P(p,-c.hw-0.5,-0.02),d=P(q,c.hw+0.5,-0.02),f=P(q,-c.hw-0.5,-0.02);const dn=v=>[v[0],v[1]-1.4,v[2]];g.quad(dn(a),dn(d),d,a);g.quad(d,dn(d),dn(a),a);g.quad(dn(f),dn(b),b,f);g.quad(dn(b),dn(f),f,b);g.quad(dn(a),dn(b),dn(f),dn(d));g.quad(dn(d),dn(f),dn(b),dn(a));for(const s of[-1,1]){g.beam(mid(0,s*(c.hw+0.35),0.55),mid(e.len,s*(c.hw+0.35),0.55),0.35,1.1);}for(let t=e.len*0.2;t<e.len;t+=e.len*0.3)for(const s of[-1,1])g.tube(mid(t,s*c.hw*0.7,-1.3),mid(t,s*c.hw*0.7,-18),0.75,12)}
  // stop lines and crossings at signals
  for(const [n,t,dir] of[[A,e.trimA,1],[B,e.len-e.trimB,-1]])if(W.nsig[n]&&c.walk&&e.len>40){g.mat('paint','#d8d6cc',0);const bar=(t0,t1,o0,o1)=>{const a=mid(t0,o0,0.014),b=mid(t1,o0,0.014),d=mid(t1,o1,0.014),f=mid(t0,o1,0.014);g.quad(a,b,d,f,null,[0,1,0]);const i=g.ni;const ux1=b[0]-a[0],uz1=b[2]-a[2],vx=f[0]-a[0],vz=f[2]-a[2];if(uz1*vx-ux1*vz<0){const k=g.i;[k[i-6],k[i-5]]=[k[i-5],k[i-6]];[k[i-3],k[i-2]]=[k[i-2],k[i-3]]}};
    for(let o=-c.hw+0.5;o<c.hw-0.4;o+=1.1)bar(t+dir*0.6,t+dir*3.2,o,o+0.55);const sgn=dir>0?1:-1;bar(t+dir*4.3,t+dir*4.65,sgn*0.2*1,sgn*(c.hw-0.3))}
}
function junctionPiece(g,n){const arms=W.arms[n],m=arms.length;if(m<1)return;if(m===2&&arms[0].t===0)return;g.at(0,0,0,0);const cx=W.nx[n],cz=W.nz[n],y=W.ny[n];const d=arms[0].e.dist;g.dist=d<0?15:d;
  const ay=a=>{const e=a.e,o=e.a===n?e.b:e.a;return lerp(y,W.ny[o],a.t/e.len)};const track=arms.every(a=>a.e.cls==='track');
  if(m===1){const a=arms[0],c=CONFIG.roads[a.e.cls],R=c.hw+0.0;g.mat(track?'dirt':'asphalt',track?'#c9bda6':'#e2e2e2',0);const pts=[];for(let i=0;i<=8;i++){const t=a.ang+Math.PI/2+i/8*Math.PI;pts.push([cx+Math.cos(t)*R,y,cz+Math.sin(t)*R])}for(let i=0;i<8;i++)g.tri3([cx,y,cz],pts[i+1],pts[i],[0,1,0]);if(c.walk){walkOf(g);const w=c.walk;for(let i=0;i<8;i++){const f=(p,k,h)=>[cx+(p[0]-cx)*k,y+h,cz+(p[2]-cz)*k],k=(R+w)/R;g.quad(f(pts[i+1],1,0.15),f(pts[i],1,0.15),f(pts[i],k,0.15),f(pts[i+1],k,0.15),null,[0,1,0]);fixUp(g);g.quad(f(pts[i],1,-0.02),f(pts[i+1],1,-0.02),f(pts[i+1],1,0.15),f(pts[i],1,0.15));g.quad(f(pts[i+1],k,-0.7),f(pts[i],k,-0.7),f(pts[i],k,0.15),f(pts[i+1],k,0.15))}}else skirt(g,pts,cx,cz);return}
  const ring=[],outer=[];
  for(let k=0;k<m;k++){const A=arms[k],B=arms[(k+1)%m],ca=CONFIG.roads[A.e.cls],cb=CONFIG.roads[B.e.cls],ya=ay(A),yb=ay(B);const pt=(a,o,t=a.t)=>[cx+a.ux*t-a.uz*o,0,cz+a.uz*t+a.ux*o];
    const a0=pt(A,-ca.hw),a1=pt(A,ca.hw),b0=pt(B,-cb.hw);a0[1]=ya;a1[1]=ya;b0[1]=yb;ring.push(a0,a1);
    let gap=B.ang-A.ang;if(gap<=0)gap+=TAU;const o1=pt(A,ca.hw+ca.walk),o0=pt(B,-cb.hw-cb.walk);o1[1]=ya;o0[1]=yb;
    // control point where the two kerb lines cross
    const X=(p,ua,q,ub)=>{const d=ua[0]*ub[1]-ua[1]*ub[0];if(Math.abs(d)<0.12)return[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2];const t=((q[0]-p[0])*ub[1]-(q[2]-p[2])*ub[0])/d;return[p[0]+ua[0]*t,(ya+yb)/2,p[2]+ua[1]*t]};
    const S=gap>Math.PI*.97&&!(m===2&&gap>Math.PI*1.03)?1:5;const c1=X(a1,[A.ux,A.uz],b0,[B.ux,B.uz]),c2=X(o1,[A.ux,A.uz],o0,[B.ux,B.uz]);const bz=(p,c,q,t)=>[0,1,2].map(i=>S===1?lerp(p[i],q[i],t):(1-t)*(1-t)*p[i]+2*(1-t)*t*c[i]+t*t*q[i]);
    let pi=a1,po=o1;for(let i=1;i<=S;i++){const t=i/S,qi=bz(a1,c1,b0,t),qo=bz(o1,c2,o0,t);if(i<S)ring.push(qi);
      const up=(p,h)=>[p[0],p[1]+h,p[2]];
      if(ca.walk||cb.walk){walkOf(g);g.quad(up(pi,0.15),up(qi,0.15),up(qo,0.15),up(po,0.15),null,[0,1,0]);fixUp(g);g.mat('concrete','#b4b1a9',0);g.quad(up(qi,-0.02),up(pi,-0.02),up(pi,0.15),up(qi,0.15));flipToward(g,cx,cz);g.quad(up(po,-0.7),up(qo,-0.7),up(qo,0.15),up(po,0.15));flipToward(g,cx,cz,true)}
      else{g.mat('dirt','#a59c88',0);const ox=(p)=>{const l=Math.hypot(p[0]-cx,p[2]-cz)||1;return[p[0]+(p[0]-cx)/l*1.6,p[1]-0.45,p[2]+(p[2]-cz)/l*1.6]};g.quad(pi,qi,ox(qi),ox(pi),null,[0,1,0]);fixUp(g)}
      pi=qi;po=qo}}
  g.mat(track?'dirt':'asphalt',track?'#c9bda6':'#dedede',0);const cy=ring.reduce((s,p)=>s+p[1],0)/ring.length;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];g.tri3([cx,cy,cz],b,a,[0,1,0]);fixUp3(g)}
}
function skirt(g,pts,cx,cz){g.mat('dirt','#a59c88',0);for(let i=0;i<pts.length-1;i++){const f=p=>{const l=Math.hypot(p[0]-cx,p[2]-cz)||1;return[p[0]+(p[0]-cx)/l*1.5,p[1]-0.45,p[2]+(p[2]-cz)/l*1.5]};g.quad(pts[i+1],pts[i],f(pts[i]),f(pts[i+1]),null,[0,1,0]);fixUp(g)}}
function triUpY(g,i){const a=g.i[i]*3,b=g.i[i+1]*3,c=g.i[i+2]*3,p=g.p;return(p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2])}
function fixUp(g){for(const k of[6,3]){const i=g.ni-k;if(triUpY(g,i)<0){const t=g.i[i];g.i[i]=g.i[i+1];g.i[i+1]=t}}}
function fixUp3(g){const i=g.ni-3;if(triUpY(g,i)<0){const t=g.i[i];g.i[i]=g.i[i+1];g.i[i+1]=t}}
function flipToward(g,cx,cz,away=false){const i=g.ni-6,a=g.i[i]*3,p=g.p,k=g.i[i];const nx=g.nr[k*4],nz=g.nr[k*4+2];const dx=cx-p[a],dz=cz-p[a+2];const dot=nx*dx+nz*dz;if(away?dot>0:dot<0){for(const q of[6,3]){const j=g.ni-q,t=g.i[j];g.i[j]=g.i[j+1];g.i[j+1]=t}for(let v=k;v<k+4;v++){g.nr[v*4]=-g.nr[v*4];g.nr[v*4+2]=-g.nr[v*4+2]}}}

// ---- terrain meshes ----
let terrMat=null,worldMat=null,farGeoAll=null;
function terrainChunk(cx,cz){const n=33,sk=n*4,V=n*n+sk;const p=new Float32Array(V*3),nr=new Int8Array(V*4);const i0=cx*32,j0=cz*32,H=W.H;const at=(i,j)=>H[clamp(j,0,GN-1)*GN+clamp(i,0,GN-1)];
  let k=0;const put=(i,j,dy)=>{const x=i*GC-HALF,z=j*GC-HALF;p[k*3]=x;p[k*3+1]=at(i,j)+dy;p[k*3+2]=z;let nx=at(i-1,j)-at(i+1,j),nz=at(i,j-1)-at(i,j+1),ny=16;const m=Math.hypot(nx,ny,nz);nr[k*4]=nx/m*127;nr[k*4+1]=ny/m*127;nr[k*4+2]=nz/m*127;k++};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)put(i0+i,j0+j,0);const idx=[];for(let j=0;j<32;j++)for(let i=0;i<32;i++){const a=j*n+i;idx.push(a,a+n,a+1,a+1,a+n,a+n+1)}
  const side=(f,flip)=>{const s=k;for(let q=0;q<n;q++){const[i,j]=f(q);put(i0+i,j0+j,-9)}for(let q=0;q<32;q++){const[i,j]=f(q),[a,b]=f(q+1);const u=j*n+i,v=b*n+a;if(flip)idx.push(u,s+q,v,v,s+q,s+q+1);else idx.push(u,v,s+q,v,s+q+1,s+q)}};
  side(q=>[q,0],false);side(q=>[q,32],true);side(q=>[0,q],true);side(q=>[32,q],false);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx),1));return g}
function buildFar(step){ // whole island, coarse, indexed by chunk so near chunks can be cut out
  const per=32/step,n=(GN-1)/step+1;const V=n*n,blocks=1024,sv=blocks*(per+1)*4;const p=new Float32Array((V+sv)*3),nr=new Int8Array((V+sv)*4);const H=W.H,at=(i,j)=>H[clamp(j,0,GN-1)*GN+clamp(i,0,GN-1)];
  let k=0;const put=(i,j,dy)=>{p[k*3]=i*GC-HALF;p[k*3+1]=at(i,j)+dy;p[k*3+2]=j*GC-HALF;const nx=at(i-step,j)-at(i+step,j),nz=at(i,j-step)-at(i,j+step),ny=2*step*GC,m=Math.hypot(nx,ny,nz);nr[k*4]=nx/m*127;nr[k*4+1]=ny/m*127;nr[k*4+2]=nz/m*127;return k++};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)put(i*step,j*step,0);
  const B=[];for(let cz=0;cz<32;cz++)for(let cx=0;cx<32;cx++){const id=[];let deep=true;for(let j=0;j<per;j++)for(let i=0;i<per;i++){const a=(cz*per+j)*n+cx*per+i;id.push(a,a+n,a+1,a+1,a+n,a+n+1)}
    for(let j=0;j<=32&&deep;j+=4)for(let i=0;i<=32;i+=4)if(at(cx*32+i,cz*32+j)>-36){deep=false;break}
    const side=(f,flip)=>{const s=k;for(let q=0;q<=per;q++){const[i,j]=f(q);put((cx*per+i)*step,(cz*per+j)*step,-14)}for(let q=0;q<per;q++){const[i,j]=f(q),[a,b]=f(q+1);const u=(cz*per+j)*n+cx*per+i,v=(cz*per+b)*n+cx*per+a;if(flip)id.push(u,s+q,v,v,s+q,s+q+1);else id.push(u,v,s+q,v,s+q+1,s+q)}};
    side(q=>[q,0],false);side(q=>[q,per],true);side(q=>[0,q],true);side(q=>[per,q],false);let flat=!deep;if(flat)for(let j=0;j<=32&&flat;j+=4)for(let i=0;i<=32;i+=4){const a=i>>3<<3,b=j>>3<<3,a1=Math.min(32,a+8),b1=Math.min(32,b+8),fx=a1>a?(i-a)/(a1-a):0,fz=b1>b?(j-b)/(b1-b):0;const h=lerp(lerp(at(cx*32+a,cz*32+b),at(cx*32+a1,cz*32+b),fx),lerp(at(cx*32+a,cz*32+b1),at(cx*32+a1,cz*32+b1),fx),fz);if(Math.abs(h-at(cx*32+i,cz*32+j))>2.6){flat=false;break}}
    if(flat){const sk=id.slice(per*per*6);id.length=0;for(let j=0;j<per;j+=2)for(let i=0;i<per;i+=2){const a=(cz*per+j)*n+cx*per+i;id.push(a,a+2*n,a+2,a+2,a+2*n,a+2*n+2)}for(const q of sk)id.push(q)}B.push(deep?null:new Uint32Array(id))}
  const tot=B.reduce((s,b)=>s+(b?b.length:0),0);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,4,true));const ib=new THREE.BufferAttribute(new Uint32Array(tot),1);ib.setUsage(THREE.DynamicDrawUsage);g.setIndex(ib);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),7000);ST.farIdx=B;const m=new THREE.Mesh(g,terrMat);m.receiveShadow=true;m.frustumCulled=false;ST.far=m;ST.root.add(m);ST.dirtyFar=true}
const blockSeen=(k,far)=>{const x=(k%32)*256-HALF+128,z=Math.floor(k/32)*256-HALF+128;return(!far||hyp(x-VIEWC.x,z-VIEWC.z)<far+181)&&inCone(x,z,320)}; // is any of this 256 m block worth drawing
const sendIndex=(m,o)=>{const q=m.geometry.index;q.clearUpdateRanges();q.addUpdateRange(0,o);q.needsUpdate=true;m.geometry.setDrawRange(0,o)};
function refreshFar(){let o=0;const a=ST.far.geometry.index.array;for(let i=0;i<1024;i++){const b=ST.farIdx[i];if(!b||ST.chunks.get(i)?.ready||!blockSeen(i,0))continue;a.set(b,o);o+=b.length}sendIndex(ST.far,o);ST.dirtyFar=false}
// ---- splat, height and lamp maps ----
function buildMaps(q){
  const n=1024,s=new Uint8Array(n*n*4),px=CONFIG.island.size/n;const nm={};
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){const x=(i+0.5)*px-HALF,z=(j+0.5)*px-HALF,cd=W.CD[j*GN+i];if(cd<-80)continue;const h=W.H[j*GN+i];const d=districtAt(x,z);let pav=0,sand=0,wood=0;
    sand=h<0.6?1:smooth(34,18,cd)*(Math.abs(Math.atan2(z,x)*57.3-105)<18?1:0.75);if(d===7||d===1)sand*=smooth(-6,-30,cd);
    if(d>=0){const D=CONFIG.districts[d],q2=smooth(D.r+30,D.r-40,hyp(x-D.x,z-D.z));pav=Math.max(parkAt(x,z)||!urbanLand(x,z)?0:({office:0.6,brick:0.6,towers:0.42,campus:0.34,factory:0.8,port:0.95,resort:0.36,fishing:0.36,airport:0.5}[D.style]||0.22)*(0.7+0.5*fbm(x/70,z/70,2)),q2*({office:0.95,brick:0.95,towers:0.55,campus:0.35,factory:0.85,port:1,resort:0.5,fishing:0.55,airport:0.4,marsh:0.1,suburb:0.06,villas:0,farm:0,mountain:0.12}[D.style]))}
    wood=smooth(0.0,0.3,fbm(x/420+7,z/420,3))*(d>=0?0.25:0.8);s[k*4]=pav*255;s[k*4+2]=wood*255;s[k*4+3]=sand*255}
  for(const f of W.fields){const c=Math.cos(f.a),q2=Math.sin(f.a),R=hyp(f.w,f.d)/2;for(let z=f.z-R;z<f.z+R;z+=px*0.7)for(let x=f.x-R;x<f.x+R;x+=px*0.7){const dx=x-f.x,dz=z-f.z,u=dx*c-dz*q2,v=dx*q2+dz*c;if(Math.abs(u)<f.w/2-3&&Math.abs(v)<f.d/2-3){const i=Math.floor((x+HALF)/px),j=Math.floor((z+HALF)/px);s[(j*n+i)*4+1]=70+f.crop*55}}}
  const t=new THREE.DataTexture(s,n,n,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;U.uSplat.value=t;W.splat=s;
  // roads for the distance view
  const C=document.createElement('canvas');const S=C.width=C.height=q==='high'?4096:2048;const g=C.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,S,S);const k=S/CONFIG.island.size;g.lineCap='round';
  for(const e of W.edges){const c=CONFIG.roads[e.cls];const L=(w,st)=>{g.strokeStyle=st;g.lineWidth=Math.max(w*k,0.8);g.beginPath();g.moveTo((W.nx[e.a]+HALF)*k,(W.nz[e.a]+HALF)*k);g.lineTo((W.nx[e.b]+HALF)*k,(W.nz[e.b]+HALF)*k);g.stroke()};if(c.walk)L((c.hw+c.walk)*2,'#00ff00')}
  for(const e of W.edges){const c=CONFIG.roads[e.cls];g.strokeStyle=e.cls==='track'?'#0000ff':'#ff0000';g.lineWidth=Math.max(c.hw*2*k,0.9);g.beginPath();g.moveTo((W.nx[e.a]+HALF)*k,(W.nz[e.a]+HALF)*k);g.lineTo((W.nx[e.b]+HALF)*k,(W.nz[e.b]+HALF)*k);g.stroke()}
  const rt=new THREE.CanvasTexture(C);rt.flipY=false;rt.colorSpace=THREE.NoColorSpace;rt.anisotropy=8;rt.onUpdate=()=>{rt.image={width:S,height:S};rt.onUpdate=null};U.uIsland.value=rt;
  // lamp glow map: red = light, green = ground height
  const m=1024,l=new Float32Array(m*m),mp=CONFIG.island.size/m*1;const P=W.lampPts;for(let i=0;i<P.length;i+=4){const cx=(P[i]+HALF)/mp,cz=(P[i+2]+HALF)/mp;for(let j=Math.floor(cz-2.5);j<=cz+2.5;j++)for(let q2=Math.floor(cx-2.5);q2<=cx+2.5;q2++){const d=hyp((q2+0.5-cx)*mp,(j+0.5-cz)*mp);if(j>=0&&q2>=0&&j<m&&q2<m)l[j*m+q2]+=0.55*Math.exp(-d*d/90)}}
  const hf=new Uint16Array(m*m*4);for(let j=0,i=0;j<m;j++)for(let a=0;a<m;a++,i++){hf[i*4]=THREE.DataUtils.toHalfFloat(Math.min(1.4,l[i]));hf[i*4+1]=THREE.DataUtils.toHalfFloat(W.H[j*GN+a]);hf[i*4+3]=THREE.DataUtils.toHalfFloat(1)}
  const lt=new THREE.DataTexture(hf,m,m,THREE.RGBAFormat,THREE.HalfFloatType);lt.magFilter=lt.minFilter=THREE.LinearFilter;lt.needsUpdate=true;U.uLampMap.value=lt;
  const ht=new THREE.DataTexture(W.H,GN,GN,THREE.RedFormat,THREE.FloatType);ht.magFilter=ht.minFilter=THREE.NearestFilter;ht.needsUpdate=true;U.uHeight.value=ht;
}
function makeTerrainMaterial(){return lit(new THREE.MeshStandardMaterial({color:'#ffffff'}),{key:'terr',
  vertHead:'varying vec3 vWP,vWN;',vert:'vWN=normal;',
  fragHead:'uniform sampler2D uSplat,uIsland;uniform float uLS[23];varying vec3 vWP,vWN;vec3 gN2;float gR2,gA2;vec3 gE2;\n'+/*glsl*/`
  void lay(float l,vec2 m,float s,out vec3 c,out vec4 n,out float r){vec4 a=texture(uAlb,vec3(m/uLS[int(l)]*s,l));n=texture(uNrm,vec3(m/uLS[int(l)]*s,l));c=toLin(a.rgb);r=a.a;}
  vec3 ground(){vec2 p=vWP.xz;vec4 s=texture2D(uSplat,(p+4096.)/8192.);float dist=length(vWP-cameraPosition);float slope=1.-normalize(vWN).y;
    float n1=fb(p*.021),n2=fb(p*.13+4.),far=smoothstep(40.,260.,dist);vec3 c,c2;vec4 n,m;float r,r2;
    lay(10.,p,1.,c,n,r);vec3 cb;vec4 nb;float rb;lay(10.,mat2(.799,.602,-.602,.799)*p*.63+9.,1.,cb,nb,rb);{float kb=smoothstep(.42,.58,fb(p*.31+20.));c=mix(c,cb,kb);n=mix(n,nb,kb);c=mix(c,vec3(.066,.110,.0150),far*.75);}c*=vec3(1.42,1.18,1.5);c=mix(c,c*vec3(1.22,1.10,.86),smoothstep(.45,.72,n1)*.8);c=mix(c,c*vec3(.72,.86,.66),smoothstep(.5,.3,n1)*.7);c*=.82+.4*n2;
    // meadow flowers seen from further off, in the same drifts as the real ones
    {float pt=fb(p*.027+3.);float mk=smoothstep(.44,.62,pt+(n2-.5)*.3)*(1.-smoothstep(.3,.5,s.r))*(1.-step(.1,s.g))*smoothstep(.10,.03,slope)*smoothstep(1.2,2.5,vWP.y)*smoothstep(330.,260.,vWP.y);vec2 q=mat2(.8,-.6,.6,.8)*p*4.3+fb(p*1.9)*2.5;vec2 iq=floor(q);float hq=h21(iq);float dot1=smoothstep(.20,.10,length((fract(q)-.5)*vec2(1.,.8+hq*.5)-.55*(vec2(fract(hq*13.1),fract(hq*7.3))-.5)))*step(.6,hq)*smoothstep(9.,20.,dist);float hu=fb(p*.011+40.)*3.+fract(hq*31.)*1.2;vec3 fc=hu<1.1?vec3(.80,.06,.04):hu<1.7?vec3(.90,.58,.05):hu<2.3?vec3(.82,.80,.72):hu<3.?vec3(.30,.18,.66):vec3(.84,.26,.48);c=mix(c,fc,mk*mix(dot1*.8,.16,smoothstep(22.,80.,dist)));}
    // woodland floor
    lay(11.,p,1.,c2,m,r2);float w=clamp((s.b*1.5-.55+(n2-.5)*1.2),0.,1.)*.8;c=mix(c,mix(c2*vec3(.55,.5,.4),c*.7,.35),w);n=mix(n,m,w);
    float bare=smoothstep(.66,.74,n2+.06*(n1-.5))*.65;c=mix(c,c2*.85,bare);n=mix(n,m,bare);
    // fields
    if(s.g>.1){float cr=s.g*255.;vec3 fc=cr<100.?vec3(.40,.29,.17):cr<150.?vec3(.60,.49,.20):cr<205.?vec3(.50,.44,.22):vec3(.17,.22,.09);vec3 f;vec4 fm;float fr;lay(19.,p,1.,f,fm,fr);float k=smoothstep(.12,.22,s.g);c=mix(c,fc*(.4+f*2.2)*(.75+.5*n1),k);n=mix(n,fm,k);}
    // sand
    if(s.a>.01){lay(12.,p,1.,c2,m,r2);float k=smoothstep(.3,.62,s.a+(n2-.5)*.4);c2*=mix(.52,1.,smoothstep(.15,1.3,vWP.y+(n2-.5)*.4));c=mix(c,c2,k);n=mix(n,m,k);r=mix(r,mix(.35,r2,smoothstep(.1,.9,vWP.y)),k);}
    // rock on steep and high ground
    float rk=smoothstep(.17,.30,slope+(n2-.5)*.13)+smoothstep(360.,440.,vWP.y+(n1-.5)*120.)*.85;rk=clamp(rk,0.,1.);if(rk>.01){vec3 an=abs(vWN);vec2 q=an.y>.72?p:an.x>an.z?vWP.zy:vWP.xy;lay(13.,q,1.,c2,m,r2);vec3 c3;vec4 m3;float r3;lay(13.,q*.17,1.,c3,m3,r3);c=mix(c,mix(c2,c3,.5+.3*far)*(.8+.4*n1),rk);n=mix(n,mix(m,m3,.4),rk);r=mix(r,r2,rk);}
    // paving in towns
    if(s.r>.2){vec2 sl=vec2(uLS[1]*.25);float rw=floor(p.y/sl.y);vec2 q=vec2((floor(p.x/sl.x+mod(rw,2.)*.5)+.5-mod(rw,2.)*.5)*sl.x,(rw+.5)*sl.y);float sq=texture2D(uSplat,(q+4096.)/8192.).r;float k=mix(step(.5,sq+(h21(floor(q/sl+.5))-.5)*.10),smoothstep(.4,.6,s.r),smoothstep(30.,90.,dist));lay(1.,p,1.,c2,m,r2);c2=c2*vec3(.98,.90,.78)*(.78+.45*n1);c=mix(c,c2,k);n=mix(n,m,k);r=mix(r,r2,k);}
    // road network when far away
    vec4 rd=texture2D(uIsland,(p+4096.)/8192.);float fk=smoothstep(110.,240.,dist);c=mix(c,vec3(.30,.29,.27),rd.g*fk*.9);c=mix(c,vec3(.085,.085,.088),rd.r*fk);c=mix(c,vec3(.27,.22,.15),rd.b*fk);
    vec4 lm=lampAt(vWP);gE2=c*vec3(1.,.73,.46)*lm.r*uNight*3.1;
    if(uWet>.01){float pud=smoothstep(.60,.72,n2+.05*uWet)*smoothstep(.06,.02,slope);c*=mix(1.,.62,uWet);r=mix(r,r*.6,uWet);r=mix(r,.06,pud*uWet);n.xyz=mix(n.xyz,vec3(.5,.5,1.),pud*uWet);}
    gR2=r;gA2=mix(.55,1.,n.z);gN2=vec3(n.xy*2.-1.,0.)*mix(1.,.25,far);return c;}`,
  replace:{'#include <map_fragment>':'diffuseColor.rgb=ground();','#include <roughnessmap_fragment>':'float roughnessFactor=gR2;',
    '#include <normal_fragment_maps>':'{vec3 N=normalize(vWN);vec3 t=normalize(cross(N,vec3(0,0,1)));vec3 b=cross(N,t);normal=normalize((viewMatrix*vec4(N+vec3(1,0,0)*gN2.x+vec3(0,0,1)*gN2.y,0.)).xyz);}',
    '#include <emissivemap_fragment>':'totalEmissiveRadiance+=gE2;','#include <aomap_fragment>':'reflectedLight.indirectDiffuse*=gA2;reflectedLight.indirectSpecular*=gA2*.6;'}})}

// ---- chunk life cycle ----
const _scratch=new Map();
function* buildChunk(key){const cx=key%32,cz=Math.floor(key/32);const C={key,ready:false,meshes:[]};
  const tm=new THREE.Mesh(terrainChunk(cx,cz),terrMat);tm.receiveShadow=true;C.meshes.push(tm);yield;
  const g=new GB(30000);let k=0;for(const ei of ST.edgesBy.get(key)||EMPTY){roadPiece(g,W.edges[ei]);if(++k%10===0)yield}
  for(const n of ST.nodesBy.get(key)||EMPTY){junctionPiece(g,n);if(++k%14===0)yield}
  C.doors=[];for(const bi of ST.bldBy.get(key)||EMPTY){const b=W.buildings[bi];detailBuilding(g,b);if(b.door)C.doors.push(b);if(++k%3===0)yield}
  for(const s of W.sites)if(chunkKey(s.x,s.z)===key){siteGeo(g,s,true);yield}
  if(g.ni){const geo=g.geo();yield;geo.computeBoundingSphere();const m=new THREE.Mesh(geo,worldMat);m.receiveShadow=true;C.meshes.push(m);C.main=m}
  if(C.doors.length){const s=new GB(3000);for(const bi of ST.bldBy.get(key)||EMPTY)shadowBox(s,W.buildings[bi]);const geo=s.geo();geo.computeBoundingSphere();ST.proxyMat=ST.proxyMat||new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});const m=new THREE.Mesh(geo,ST.proxyMat);m.castShadow=true;C.meshes.push(m);C.proxy=m}
  return C}
function initStreaming(q){
  ST.root=new THREE.Group();R.scene.add(ST.root);worldMat=makeWorldMaterial();MAT.world=worldMat;terrMat=makeTerrainMaterial();MAT.terr=terrMat;
  ST.edgesBy=new Map();ST.nodesBy=new Map();ST.bldBy=new Map();const put=(m,k,v)=>{let a=m.get(k);if(!a)m.set(k,a=[]);a.push(v)};
  W.edges.forEach((e,i)=>put(ST.edgesBy,chunkKey((W.nx[e.a]+W.nx[e.b])/2,(W.nz[e.a]+W.nz[e.b])/2),i));for(let n=0;n<W.nx.length;n++)put(ST.nodesBy,chunkKey(W.nx[n],W.nz[n]),n);W.buildings.forEach((b,i)=>put(ST.bldBy,b.chunk,i));
  buildFar(q.farStep);
}
function* buildRegions(){ // simple buildings for the skyline, 8 x 8 regions
  const by=new Map();for(const b of W.buildings){const k=Math.floor((b.x+HALF)/1024)+Math.floor((b.z+HALF)/1024)*8;let a=by.get(k);if(!a)by.set(k,a=[]);a.push(b)}
  for(const s of W.sites){const k=Math.floor((s.x+HALF)/1024)+Math.floor((s.z+HALF)/1024)*8;let a=by.get(k);if(!a)by.set(k,a=[]);a.push(s)}
  for(const [k,list] of by){const g=new GB(list.length*90);const parts=new Map();list.sort((a,b)=>chunkKey(a.x,a.z)-chunkKey(b.x,b.z));
    for(const b of list){const c=chunkKey(b.x,b.z),i0=g.ni;if(b.use)simpleBuilding(g,b);else siteGeo(g,b,false);let p=parts.get(c);if(!p)parts.set(c,p=[i0,0]);p[1]=g.ni}
    const geo=g.geo();geo.computeBoundingSphere();geo.index.setUsage(THREE.DynamicDrawUsage);const m=new THREE.Mesh(geo,worldMat);m.receiveShadow=true;m.castShadow=true;ST.root.add(m);ST.regions.push({m,parts,all:geo.index.array.slice(),x:(k%8)*1024-HALF+512,z:Math.floor(k/8)*1024-HALF+512,dirty:false});yield}}
function refreshRegion(r){const a=r.m.geometry.index.array;let o=0;for(const [c,[i0,i1]] of r.parts){if(ST.chunks.get(c)?.ready||!blockSeen(c,R.q.view))continue;a.set(r.all.subarray(i0,i1),o);o+=i1-i0}r.n=o;sendIndex(r.m,o);r.m.visible=o>0;r.dirty=false}
function wantChunks(x,z,r){const o=[];const i0=Math.floor((x-r+HALF)/256),i1=Math.floor((x+r+HALF)/256),j0=Math.floor((z-r+HALF)/256),j1=Math.floor((z+r+HALF)/256);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(i<0||j<0||i>31||j>31)continue;const x0=i*256-HALF,z0=j*256-HALF;const d=hyp(Math.max(x0-x,0,x-x0-256),Math.max(z0-z,0,z-z0-256));if(d<r)o.push([d,i+j*32])}o.sort((a,b)=>a[0]-b[0]);return o}
function streamUpdate(px,pz,budget){ // returns true when everything near is loaded
  const t0=nowMs(),q=R.q,want=wantChunks(px,pz,q.detail);
  const keep=new Set(wantChunks(px,pz,q.detail+90).map(v=>v[1]));
  for(const [k,c] of ST.chunks)if(!keep.has(k)){for(const m of c.meshes){ST.root.remove(m);m.geometry.dispose()}ST.chunks.delete(k);if(c.ready){ST.dirtyFar=true;markRegion(k)}if(ST.building?.key===k)ST.building=null;ST.doorsDirty=true}
  while(nowMs()-t0<budget){
    if(!ST.building){const n=want.find(v=>!ST.chunks.has(v[1]));if(!n)break;ST.chunks.set(n[1],{key:n[1],ready:false,meshes:[]});ST.building={key:n[1],it:buildChunk(n[1])}}
    let s;try{s=ST.building.it.next()}catch(e){console.error('chunk',ST.building.key,e);s={done:true,value:{key:ST.building.key,meshes:[],doors:[]}}}if(s.done){const c=s.value;c.ready=true;for(const m of c.meshes){m.matrixAutoUpdate=false;ST.root.add(m)}ST.chunks.set(c.key,c);ST.building=null;ST.dirtyFar=true;markRegion(c.key);ST.doorsDirty=true;break}}
  if(ST.dirtyFar&&(R.frame%6===0||budget>50)){refreshFar();for(const r of ST.regions)if(r.dirty)refreshRegion(r)}
  if(R.frame%15===0||budget>50)for(const r of ST.regions){const d=hyp(Math.max(0,Math.abs(r.x-px)-512),Math.max(0,Math.abs(r.z-pz)-512));r.m.visible=d<q.view&&r.m.geometry.drawRange.count>0;r.m.castShadow=d<420&&q.sh>1}
  if(R.frame%15===3||budget>50)for(const c of ST.chunks.values())if(c.main&&c.proxy){const x0=(c.key%32)*256-HALF,z0=Math.floor(c.key/32)*256-HALF;const near=px>x0-30&&px<x0+286&&pz>z0-30&&pz<z0+286;const fine=near&&q.sh>1;c.main.castShadow=fine;c.proxy.castShadow=!fine;c.proxy.visible=!fine}
  R.streamMs=nowMs()-t0;return!ST.building&&want.every(v=>ST.chunks.get(v[1])?.ready)}
function markRegion(k){for(const r of ST.regions)if(r.parts.has(k))r.dirty=true}

// ---- props ----
// the box with the red and green man, facing across the road, and the push button under it. side: which way the road lies
function walkHead(g,s){g.mat('paint','#15181a',0);const a=s*.07,b=s*.25;g.box(Math.min(a,b),2.02,-.13,Math.max(a,b),2.62,.13);g.mat('paint','#e8c21c',0);g.box(Math.min(a,s*.16),1.02,-.07,Math.max(a,s*.16),1.24,.07);g.mat('plain','#d8dcdc',0);g.box(Math.min(s*.16,s*.175),1.09,-.03,Math.max(s*.16,s*.175),1.15,.03)}
const PRANGE={lamp:230,signal:220,walkpole:130,container:900,silo:900,busstop:220,boat:420,hedge:150,pole:260,reed:90,rock:260,umbrella:300,bale:260,skip:180,tree:0,bin:110,bench:120,bollard:80,cabinet:110,hydrant:80,pallet:120,barrel:120,cone:90,fence:160};
function propGeo(k){const g=new GB(600);g.dist=15;
  if(k==='lamp'){g.mat('paint','#4a5154',0);g.lathe(0,0,[[0.16,0],[0.13,0.9],[0.075,1.1],[0.055,7.4]],8);g.beam([0,7.35,0],[0,7.75,2.0],0.07);g.mat('paint','#5d6568',0);g.box(-0.14,7.66,1.55,0.14,7.8,2.45);g.mat('plain','#ffd09a',3,0,0,70);g.box(-0.11,7.635,1.6,0.11,7.66,2.4)}
  else if(k==='bench'){g.mat('timber','#8a6a4a',0);for(let i=0;i<4;i++)g.box(-0.85,0.44,-0.2+i*0.12,0.85,0.47,-0.1+i*0.12);for(let i=0;i<3;i++)g.box(-0.85,0.55+i*0.13,-0.29-i*0.03,0.85,0.65+i*0.13,-0.26-i*0.03);g.mat('paint','#26292b',0);for(const s of[-0.68,0.68]){g.beam([s,0,0.2],[s,0.44,0.16],0.05);g.beam([s,0,-0.2],[s,0.95,-0.34],0.05);g.beam([s,0.42,0.2],[s,0.42,-0.25],0.05)}}
  else if(k==='bin'){g.mat('paint','#2c3a35',0);g.lathe(0,0,[[0.25,0],[0.27,0.05],[0.27,0.92],[0.3,0.96],[0.3,1.0],[0.17,1.08]],14);g.mat('plain','#111213',0);g.box(-0.16,0.74,0.24,0.16,0.88,0.29)}
  else if(k==='bollard'){g.mat('paint','#303437',0);g.lathe(0,0,[[0.1,0],[0.085,0.12],[0.085,0.88],[0.105,0.92],[0.06,1.02],[0,1.04]],10);g.mat('paint','#dcdcd2',0);g.lathe(0,0,[[0.087,0.72],[0.087,0.82]],10,false)}
  else if(k==='busstop'){g.mat('paint','#727c80',0);for(const x of[-1.9,1.9])for(const z of[-0.65,0.55])g.beam([x,0,z],[x,2.4,z],0.08);g.box(-2.1,2.4,-0.85,2.1,2.5,0.9);g.mat('plain','#93a9ad',0);const q=(a,b,c,d)=>{g.quad(a,b,c,d);g.quad(b,a,d,c)};q([-1.85,0.3,-0.66],[1.85,0.3,-0.66],[1.85,2.2,-0.66],[-1.85,2.2,-0.66]);g.mat('timber','#7b5f45',0);g.box(-1.2,0.45,-0.55,1.2,0.5,-0.15);const s=SIGNS.poster1;g.mat('plain','#ffffff',6,0,10);g.quad([-1.91,0.5,0.45],[-1.91,0.5,-0.55],[-1.91,2.1,-0.55],[-1.91,2.1,0.45].map(v=>v),[s[0],s[1],s[2],s[1],s[2],s[3],s[0],s[3]]);g.quad([-1.86,0.5,-0.55],[-1.86,0.5,0.45],[-1.86,2.1,0.45],[-1.86,2.1,-0.55],[s[0],s[1],s[2],s[1],s[2],s[3],s[0],s[3]]);const b=SIGNS.bus;g.quad([2.2,2.1,0.6],[2.75,2.1,0.6],[2.75,2.65,0.6],[2.2,2.65,0.6],[b[0],b[1],b[2],b[1],b[2],b[3],b[0],b[3]]);g.quad([2.75,2.1,0.58],[2.2,2.1,0.58],[2.2,2.65,0.58],[2.75,2.65,0.58],[b[0],b[1],b[2],b[1],b[2],b[3],b[0],b[3]]);g.mat('paint','#727c80',0);g.tube([2.47,0,0.59],[2.47,2.1,0.59],0.04,6)}
  else if(k==='signal'){g.mat('paint','#2b2f31',0);g.lathe(0,0,[[0.11,0],[0.075,0.3],[0.06,3.6]],8);g.box(-0.17,2.55,0.06,0.17,3.5,0.3);g.mat('plain','#111',0);for(let i=0;i<3;i++)g.box(-0.13,2.66+i*0.28,0.3,0.13,2.7+i*0.28,0.42);walkHead(g,-1)}
  else if(k==='walkpole'){g.mat('paint','#2b2f31',0);g.lathe(0,0,[[0.09,0],[0.06,0.25],[0.05,2.72],[0.055,2.76],[0,2.78]],8);walkHead(g,1)}
  else if(k==='hydrant'){g.mat('paint','#9b2a22',0);g.lathe(0,0,[[0.16,0],[0.16,0.06],[0.11,0.09],[0.11,0.55],[0.14,0.58],[0.11,0.7],[0.04,0.78]],10);g.tube([-0.2,0.42,0],[0.2,0.42,0],0.055,8)}
  else if(k==='cabinet'){g.mat('paint','#5c6b62',0);g.box(-0.5,0.08,-0.2,0.5,1.25,0.2);g.mat('concrete','#9b988f',0);g.box(-0.55,0,-0.25,0.55,0.08,0.25);g.mat('plain','#2b322e',0);g.box(-0.005,0.15,0.2,0.005,1.2,0.206)}
  else if(k==='fence'){g.mat('timber','#a08a6e',0);for(let i=0;i<13;i++)g.box(-0.98+i*0.155,0.08,-0.012,-0.85+i*0.155,1.15,0.012);g.box(-1.0,0.3,-0.05,1.0,0.38,-0.012);g.box(-1.0,0.85,-0.05,1.0,0.93,-0.012);g.box(-1.04,0,-0.09,-0.94,1.2,0.02)}
  else if(k==='hedge'){g.mat('leaves','#f2f4e4',0);const r=new RNG(5);const pts=[];for(let j=0;j<4;j++)for(let i=0;i<7;i++){}g.box(-1.04,-0.1,-0.42,1.04,1.02,0.42);for(let i=0;i<4;i++){const x=r.r(-0.9,0.9),y=r.r(0.2,1.0),z=r.r(-0.3,0.3),s=r.r(0.16,0.3);g.box(x-s,y-s*0.6,z-s,x+s,y+s*0.6,z+s)}}
  else if(k==='bale'){g.mat('field','#d9b765',0);g.tube([-0.6,0.65,0],[0.6,0.65,0],0.65,18);for(const s of[-1,1]){const c=[];for(let i=0;i<18;i++){const t=i/18*TAU,u=(i+1)/18*TAU;const A=[s*0.6,0.65,0],B=[s*0.6,0.65+Math.cos(t)*0.65,Math.sin(t)*0.65],D=[s*0.6,0.65+Math.cos(u)*0.65,Math.sin(u)*0.65];s>0?g.tri3(A,B,D,[1,0,0]):g.tri3(A,D,B,[-1,0,0])}}}
  else if(k==='silo'){g.mat('metal','#d0d4d2',0);g.lathe(0,0,[[2.2,-1],[2.2,9.5],[1.4,10.8],[0.3,11.5],[0,11.5]],22);g.mat('paint','#7d8688',0);for(const x of[-0.22,0.22])g.beam([x,0,2.32],[x,9.6,2.32],0.05);for(let y=0.4;y<9.6;y+=0.4)g.beam([-0.22,y,2.32],[0.22,y,2.32],0.03)}
  else if(k==='container'){g.mat('metal','#ffffff',0);g.box(-6.05,0.05,-1.22,6.05,2.59,1.22);g.mat('paint','#e9e9e9',0);for(const x of[-6.06,6.06])for(const z of[-1.22,1.22])g.beam([x,0.03,z],[x,2.6,z],0.16);for(const z of[-1.22,1.22])for(const y of[0.08,2.55])g.beam([-6.06,y,z],[6.06,y,z],0.14);g.mat('plain','#333',0);for(const z of[-0.7,-0.35,0.35,0.7])g.beam([6.1,0.2,z],[6.1,2.45,z],0.05)}
  else if(k==='pole'){g.mat('timber','#6f5d4a',0);g.lathe(0,0,[[0.15,-0.4],[0.11,8]],8);g.beam([-1,7.4,0],[1,7.4,0],0.12);g.mat('plain','#8a9a92',0);for(const x of[-0.85,0,0.85])g.lathe(x,0,[[0.05,7.46],[0.07,7.55],[0.03,7.66]],6);g.mat('plain','#17181a',0);for(const x of[-0.85,0.85]){let p=[x,7.6,0];for(let i=1;i<=6;i++){const t=i/6,q=[x,7.6-4*t*(1-t)*0.9,42*t];g.beam(p,q,0.025);p=q}}}
  else if(k==='cone'){g.mat('paint','#d8571f',0);g.box(-0.2,0,-0.2,0.2,0.04,0.2);g.lathe(0,0,[[0.15,0.04],[0.1,0.3]],10,false);g.mat('paint','#f0efe8',0);g.lathe(0,0,[[0.1,0.3],[0.07,0.46]],10,false);g.mat('paint','#d8571f',0);g.lathe(0,0,[[0.07,0.46],[0.03,0.7]],10)}
  else if(k==='barrel'){g.mat('paint','#4a6b7c',0);g.lathe(0,0,[[0.28,0],[0.29,0.02],[0.28,0.3],[0.3,0.32],[0.28,0.34],[0.28,0.6],[0.3,0.62],[0.28,0.64],[0.29,0.88],[0.27,0.88],[0.27,0.85]],14)}
  else if(k==='pallet'){g.mat('timber','#b89a72',0);for(let i=0;i<7;i++)g.box(-0.6,0.12,-0.5+i*0.15,0.6,0.145,-0.4+i*0.15);for(const z of[-0.48,-0.05,0.38])g.box(-0.6,0,z,0.6,0.12,z+0.1);g.mat('paint','#b08f62',0);g.box(-0.5,0.15,-0.42,0.1,0.72,0.2);g.box(-0.1,0.15,-0.1,0.52,0.6,0.42);g.box(-0.42,0.72,-0.35,0.05,1.1,0.1)}
  else if(k==='planter'){g.mat('concrete','#b5b1a6',0);g.box(-0.7,0,-0.35,0.7,0.5,0.35);g.mat('leaves','#f2f4e4',0);g.box(-0.6,0.5,-0.27,0.6,0.85,0.27)}
  else if(k==='boat'){const H=(z,w,y)=>[[-w,y,z],[w,y,z]];const st=[[-3.4,1.05,0.85],[-1.5,1.25,0.85],[1,1.2,0.95],[2.8,0.7,1.15],[3.9,0.03,1.35]];const kb=[[-3.4,0.7],[-1.5,0.85],[1,0.75],[2.8,0.35],[3.7,0.02]];g.mat('paint','#e6e3d8',0);for(let i=0;i<4;i++){const a=st[i],b=st[i+1],c=kb[i],d=kb[i+1];g.quad([c[1],-0.25,c[0]],[d[1],-0.1,d[0]],[b[1],b[2],b[0]],[a[1],a[2],a[0]]);g.quad([-d[1],-0.1,d[0]],[-c[1],-0.25,c[0]],[-a[1],a[2],a[0]],[-b[1],b[2],b[0]]);g.mat('planks','#b59a74',0);g.quad([-a[1],0.45,a[0]],[a[1],0.45,a[0]],[b[1],0.5,b[0]],[-b[1],0.5,b[0]],null,[0,1,0]);fixUp(g);g.mat('paint','#e6e3d8',0)}g.quad([-0.7,-0.25,-3.4],[0.7,-0.25,-3.4].map(v=>v),[1.05,0.85,-3.4],[-1.05,0.85,-3.4]);g.quad([0.7,-0.25,-3.4],[-0.7,-0.25,-3.4],[-1.05,0.85,-3.4],[1.05,0.85,-3.4]);g.mat('paint','#2f5b6e',0);g.beam([-1.1,0.88,-3.4],[-1.22,0.9,0.5],0.09);g.beam([1.1,0.88,-3.4],[1.22,0.9,0.5],0.09);g.mat('timber','#e9e5da',0);g.box(-0.75,0.5,-0.6,0.75,2.0,1.1);g.mat('plain','#ffffff',1,7,28,14,2);g.quad([-0.65,1.2,1.12],[0.65,1.2,1.12],[0.65,1.85,1.12],[-0.65,1.85,1.12],[0,0,1,0,1,1,0,1]);g.mat('paint','#5b6165',0);g.tube([0,2,0.2],[0,4.2,0.2],0.03,6)}
  else if(k==='umbrella'){g.mat('paint','#e9e6dc',0);g.tube([0,0,0],[0,2.2,0],0.025,6);const n=10;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU;g.mat('fabric',i%2?'#e9e3d2':'#b3483a',0);const A=[Math.cos(a)*1.25,1.9,Math.sin(a)*1.25],B=[Math.cos(b)*1.25,1.9,Math.sin(b)*1.25];g.tri3([0,2.35,0],B,A);g.tri3([0,2.33,0],A,B)}g.mat('fabric','#3e7f95',0);g.box(0.6,0.02,-0.9,1.3,0.05,0.9);g.mat('fabric','#d8b45a',0);g.box(-1.5,0.02,-0.8,-0.8,0.05,1)}
  else if(k==='skip'){g.mat('paint','#b58a2f',0);const q=[[-1.8,0.1,-0.8],[1.8,0.1,-0.8],[1.8,0.1,0.8],[-1.8,0.1,0.8]],t=[[-2.2,1.2,-0.9],[2.2,1.2,-0.9],[2.2,1.2,0.9],[-2.2,1.2,0.9]];for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(q[j],q[i],t[i],t[j]);g.quad(q[i],q[j],t[j],t[i])}g.mat('dirt','#a89a86',0);g.quad([-2,0.95,0.85],[2,0.95,0.85],[2,0.95,-0.85],[-2,0.95,-0.85])}
  else if(k==='rock'){g.mat('rock','#cfcabf',0);const n=9,m=6,P=(i,j)=>{const a=(i%n)/n*TAU,p=j/m*Math.PI;const x=Math.sin(p)*Math.cos(a),y=Math.cos(p),z=Math.sin(p)*Math.sin(a);const r=0.62+0.34*noise3(x*1.7+3,y*1.7,z*1.7)+(j===0||j===m?0:0);return[x*r*1.15,y*r*0.72+0.2,z*r]};for(let j=0;j<m;j++)for(let i=0;i<n;i++)g.quad(P(i+1,j+1),P(i,j+1),P(i,j),P(i+1,j))}
  else if(k==='reed'){g.mat('grass','#c3bd7a',0);const r=new RNG(3);for(let i=0;i<22;i++){const x=r.r(-0.7,0.7),z=r.r(-0.7,0.7),h=r.r(1,1.9),a=r.r(0,6),w=0.022,bx2=r.r(-0.25,0.25),bz=r.r(-0.25,0.25);const c=Math.cos(a)*w,s=Math.sin(a)*w;g.quad([x-c,0,z-s],[x+c,0,z+s],[x+bx2+c*0.3,h,z+bz+s*0.3],[x+bx2-c*0.3,h,z+bz-s*0.3]);g.quad([x+c,0,z+s],[x-c,0,z-s],[x+bx2-c*0.3,h,z+bz-s*0.3],[x+bx2+c*0.3,h,z+bz+s*0.3])}}
  else return propGeo2(k);
  return g.geo()}
const CONTC=['#8e3b2d','#2e5872','#4c6b4a','#a87b36','#6d6f70','#7a2f3d','#2f7276','#b9b5a8'].map(h=>new THREE.Color(h));
const PCAP={hedge:620,lamp:260,reed:900,rock:260,container:900,fence:420,bollard:120,bin:90,umbrella:220,pole:80};
let DOORM=null;
function initProps(){ST.props=[];const g0=new THREE.Color(1,1,1);PROPN.forEach((k,i)=>{if(!W.props.some(p=>p.k===i)){ST.props[i]=null;return}const m=new THREE.InstancedMesh(propGeo(k),worldMat,Math.ceil((PCAP[k]||(i>24?40:140))*(i>24?R.q.dress:1)));m.count=0;m.frustumCulled=false;m.castShadow=!(i>24&&R.q.sh<2&&/^(flower|bush|sun|basket|crates|lobster|topiary|nets|bikes)/.test(k))&&!['reed','bollard','bin','cone','hydrant','lights','bunting','plaque','monbase','aboard','churn','sled'].includes(k);m.receiveShadow=true;m.setColorAt(0,g0);m.instanceColor.array.fill(1);R.scene.add(m);ST.props[i]=m});
  const g=new GB(300);DOORM=[];const mk=(f)=>{g.reset();g.dist=15;f(g);const m=new THREE.InstancedMesh(g.geo(),worldMat,260);m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.setColorAt(0,g0);R.scene.add(m);DOORM.push(m)};
  // unit doors: 1 m wide, 1 m tall, hinge at x=0
  mk(g=>{g.mat('paint','#ffffff',0);g.box(0.01,0,-0.045,0.99,1,0);for(const [y0,y1] of[[0.08,0.4],[0.47,0.93]])for(const [x0,x1] of[[0.12,0.46],[0.54,0.88]]){g.box(x0,y0,0,x1,y1,0.012)}g.mat('paint','#d9c07a',0);g.box(0.87,0.45,0,0.92,0.5,0.06)});
  mk(g=>{g.mat('metal','#dfe2e0',0);g.box(0,0,-0.05,1,1,0);g.mat('paint','#2b2e30',0);g.box(0.84,0.42,0,0.92,0.52,0.05)});
  mk(g=>{g.mat('paint','#4b5358',0);for(const x of[0,0.485,0.95])g.box(x,0,-0.05,x+0.05,1,0);g.box(0,0,-0.05,1,0.05,0);g.box(0,0.95,-0.05,1,1,0);g.mat('plain','#ffffff',1,40,17,48,7);g.quad([0.05,0.05,-0.025],[0.95,0.05,-0.025],[0.95,0.95,-0.025],[0.05,0.95,-0.025],[0,0,1,0,1,1,0,1]);g.mat('paint','#cfd3d4',0);for(const x of[0.44,0.55])g.box(x,0.35,0,x+0.02,0.6,0.05)});
  mk(g=>{g.mat('paint','#ffffff',0);g.box(0,0,-0.05,0.12,1,0);g.box(0.88,0,-0.05,1,1,0);g.box(0,0,-0.05,1,0.18,0);g.box(0,0.92,-0.05,1,1,0);g.mat('plain','#ffffff',2,9,20,30,0);g.quad([0.12,0.18,-0.025],[0.88,0.18,-0.025],[0.88,0.92,-0.025],[0.12,0.92,-0.025],[0.05,0.05,0.95,0.05,0.95,0.95,0.05,0.95]);g.mat('paint','#d0c9b6',0);g.box(0.9,0.42,0,0.95,0.58,0.05)});
}
const _m4=new THREE.Matrix4(),_qt=new THREE.Quaternion(),_v3=new THREE.Vector3(),_s3=new THREE.Vector3(),_e3=new THREE.Euler(),_col=new THREE.Color();const YAX=new THREE.Vector3(0,1,0);
const DOORC=['#27463c','#5c2420','#22324a','#d8d2c2','#6b4a2c','#30302e','#7b8a80'].map(h=>new THREE.Color(h));
const _pq=[];
function refreshProps(x,z){const full=PROPN.map((_,i)=>0),scale=R.q.view/2500*0.5+0.5;
  const R0=900*scale;const c=64;for(let i=Math.floor((x-R0)/c);i<=Math.floor((x+R0)/c);i++)for(let j=Math.floor((z-R0)/c);j<=Math.floor((z+R0)/c);j++){const a=W.pGrid.m.get(W.pGrid.key(i,j));if(!a)continue;for(let n=0;n<a.length;n++){const p=W.props[a[n]];if(p.gone)continue;const k=p.k,m=ST.props[k],r=(PRANGE[PROPN[k]]||120)*scale;const d=dist2(p.x,p.z,x,z);if(d>r*r||full[k]>=m.instanceMatrix.count||!inCone(p.x,p.z,26))continue;
      _qt.setFromAxisAngle(YAX,p.rot);const s=p.s;_m4.compose(_v3.set(p.x,p.y,p.z),_qt,_s3.set(PROPN[k]==='hedge'?1:p.sx||s,s,PROPN[k]==='hedge'?Math.max(0.8,s*0.8):s));m.setMatrixAt(full[k],_m4);if(k===PROP.container)m.setColorAt(full[k],CONTC[p.c]);full[k]++}}
  for(let k=0;k<full.length;k++){const m=ST.props[k];if(!m)continue;m.count=full[k];m.visible=full[k]>0;m.instanceMatrix.needsUpdate=true;if(k===PROP.container)m.instanceColor.needsUpdate=true}
  // signal lenses follow the nearest junctions
  ST.sigs=[];ST.walks=[];for(const i of W.pGrid.query(x,z,150,_pq)){const p=W.props[i];if(p.gone)continue;if(p.k===PROP.signal)ST.sigs.push(p);if((p.k===PROP.signal||p.k===PROP.walkpole)&&dist2(p.x,p.z,x,z)<90*90)ST.walks.push(p)}
  ST.doorsDirty=true}
function refreshDoors(){const n=[0,0,0,0];for(const c of ST.chunks.values()){if(!c.doors)continue;for(const b of c.doors){const D=b.door,k=D.style;const m=DOORM[k];if(n[k]>=260||dist2(D.x,D.z,R.cam.x,R.cam.z)>130*130)continue;const op=ST.doorOpen.get(b.id)||0;_qt.setFromAxisAngle(YAX,D.rot+(k===2?0:op*1.65));let ox=0,oz=0,sw=D.w;if(k===2&&op>0){ox=Math.cos(D.rot)*D.w*0.92*op;oz=-Math.sin(D.rot)*D.w*0.92*op}
      _m4.compose(_v3.set(D.x+ox,D.y,D.z+oz),_qt,_s3.set(sw,D.h,1));m.setMatrixAt(n[k],_m4);m.setColorAt(n[k],k===2||k===1?WHITE:DOORC[b.seed%DOORC.length]);n[k]++}}
  for(let k=0;k<4;k++){DOORM[k].count=n[k];DOORM[k].visible=n[k]>0;DOORM[k].instanceMatrix.needsUpdate=true;DOORM[k].instanceColor.needsUpdate=true}ST.doorsDirty=false}
const WHITE=new THREE.Color(1,1,1);
