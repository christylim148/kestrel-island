// ===== PHYSICS =====
const _c={x:0,z:0,hit:0,nx:0,nz:0};
function inPoly(b,x,z,m){const c=Math.cos(b.rot),s=Math.sin(b.rot),dx=x-b.x,dz=z-b.z;return Math.abs(dx*c-dz*s)<b.w/2+m&&Math.abs(dx*s+dz*c)<b.d/2+m}
function pushBox(x,z,r,cx,cz,rot,hw,hd,o){const c=Math.cos(rot),s=Math.sin(rot),dx=x-cx,dz=z-cz;let u=dx*c-dz*s,v=dx*s+dz*c;const qx=clamp(u,-hw,hw),qz=clamp(v,-hd,hd);let ex=u-qx,ez=v-qz;const d2=ex*ex+ez*ez;if(d2>=r*r)return false;let nu,nv,p;if(d2>1e-8){const d=Math.sqrt(d2);nu=ex/d;nv=ez/d;p=r-d}else{const a=hw-Math.abs(u),b=hd-Math.abs(v);if(a<b){nu=Math.sign(u)||1;nv=0;p=a+r}else{nu=0;nv=Math.sign(v)||1;p=b+r}}o.x+=(nu*c+nv*s)*p;o.z+=(-nu*s+nv*c)*p;o.nx=nu*c+nv*s;o.nz=-nu*s+nv*c;o.hit=Math.max(o.hit,p);return true}
function collide(x,z,r,y=0,o=_c,skip){ // keeps a circle out of walls, furniture and parked cars
  o.x=x;o.z=z;o.hit=0;for(let it=0;it<2;it++){
    const L=W.bGrid.at(o.x,o.z);for(let k=0;k<L.length;k++){const b=L[k],I=INTS.get(b.id);if(I){const c=Math.cos(b.rot),s=Math.sin(b.rot),dx=o.x-b.x,dz=o.z-b.z,u=dx*c-dz*s,v=dx*s+dz*c;const inside=u>I.x0-0.02&&u<I.x1+0.02&&v>I.z0-0.02&&v<b.d/2+0.6&&(v<I.z1+0.02||Math.abs(u-I.dxl)<I.dw+0.25);if(inside){for(const q of I.boxes){if(q[4]<0.3)continue;const hx=(q[2]-q[0])/2,hz=(q[3]-q[1])/2,bxu=(q[0]+q[2])/2,bzv=(q[1]+q[3])/2;pushBox(o.x,o.z,r,b.x+bxu*c+bzv*s,b.z-bxu*s+bzv*c,b.rot,hx,hz,o)}continue}}
      if(y>b.y+b.h)continue;pushBox(o.x,o.z,r,b.x,b.z,b.rot,b.w/2,b.d/2,o)}}
  for(const i of W.cGrid.at(o.x,o.z)){const p=W.parked[i];if(p.gone||i===skip)continue;const C=VSPEC[CIV[p.m]];if(y<p.y+1.3)pushBox(o.x,o.z,r,p.x,p.z,p.rot,C.W/2,C.L/2,o)}
  for(const i of W.pGrid.at(o.x,o.z)){const p=W.props[i];if(p.gone)continue;const h=PSOLID[p.k];if(!h)continue;if(h<0)pushBox(o.x,o.z,r,p.x,p.z,p.rot,...PBOX[p.k],o);else{const dx=o.x-p.x,dz=o.z-p.z,d=hyp(dx,dz),m=h*p.s+r;if(d<m&&d>1e-4&&y<p.y+3){o.x+=dx/d*(m-d);o.z+=dz/d*(m-d);o.nx=dx/d;o.nz=dz/d;o.hit=Math.max(o.hit,m-d)}}}
  for(const i of W.tGrid.at(o.x,o.z)){const t=i*5,dx=o.x-W.trees[t],dz=o.z-W.trees[t+2],d=hyp(dx,dz),m=0.27*W.trees[t+3]+r;if(d<m&&d>1e-4){o.x+=dx/d*(m-d);o.z+=dz/d*(m-d);o.nx=dx/d;o.nz=dz/d;o.hit=Math.max(o.hit,m-d)}}
  return o}
const PSOLID={},PBOX={};for(const [k,v] of Object.entries({lamp:.12,bin:.28,bollard:.1,signal:.1,hydrant:.14,silo:2.2,pole:.15,barrel:.3,rock:.55}))PSOLID[PROP[k]]=v;for(const [k,v] of Object.entries({bench:[.85,.25],busstop:[2,.7],cabinet:[.5,.22],hedge:[1.02,.42],fence:[1.02,.06],bale:[.6,.65],container:[6.06,1.24],skip:[2.1,.9],planter:[.7,.35],pallet:[.6,.5]})){PSOLID[PROP[k]]=-1;PBOX[PROP[k]]=v}
// line of sight against buildings. returns distance to the first wall or max
function rayWalls(x,z,dx,dz,max,y=1.5){const st=1.0;for(let t=0;t<max;t+=st){const px=x+dx*t,pz=z+dz*t;const L=W.bGrid.at(px,pz);for(let k=0;k<L.length;k++){const b=L[k];if(y>b.y+b.h||!inPoly(b,px,pz,0))continue;const I=INTS.get(b.id);if(I&&interiorAt(px,pz)===I)continue;if(I){const c=Math.cos(b.rot),s=Math.sin(b.rot),u=(px-b.x)*c-(pz-b.z)*s;if(Math.abs(u-I.dxl)<I.dw)continue}return t}}return max}
function canSee(a,b,max=90){const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz);if(d>max)return false;if(d<1.5)return true;return rayWalls(a.x,a.z,dx/d,dz/d,d,(a.y||0)+1.5)>=d-1.2}
// ---- cars under player or pursuit control ----
// ---- how each vehicle is built under the skin ----
// dr: driven wheels (f front, r rear, a all). mu: tyre grip. fq: spring stiffness in bounces a second. wf: share of weight on the front
const CHAS={hatch:{dr:'f',mu:1.02,fq:1.55,wf:.61,gr:5},sedan:{dr:'f',mu:1.03,fq:1.45,wf:.59,gr:6},estate:{dr:'f',mu:1.02,fq:1.45,wf:.57,gr:6},suv:{dr:'a',mu:.99,fq:1.35,wf:.56,gr:6},bigsuv:{dr:'a',mu:.96,fq:1.25,wf:.54,gr:6},coupe:{dr:'r',mu:1.16,fq:1.95,wf:.52,gr:7,df:.5},pickup:{dr:'r',mu:.93,fq:1.45,wf:.57,gr:6},van:{dr:'f',mu:.93,fq:1.4,wf:.57,gr:6},mpv:{dr:'f',mu:.98,fq:1.35,wf:.59,gr:6},city:{dr:'f',mu:1.0,fq:1.55,wf:.62,gr:5},classic:{dr:'r',mu:.88,fq:1.2,wf:.54,gr:4},taxi:{dr:'r',mu:1.0,fq:1.4,wf:.53,gr:6},patrol:{dr:'r',mu:1.12,fq:1.75,wf:.53,gr:7,df:.25},unmarked:{dr:'a',mu:1.14,fq:1.8,wf:.54,gr:7,df:.3},psuv:{dr:'a',mu:1.05,fq:1.5,wf:.54,gr:7},tacvan:{dr:'r',mu:.95,fq:1.5,wf:.50,gr:6},ambulance:{dr:'r',mu:.95,fq:1.45,wf:.50,gr:6},bus:{dr:'r',mu:.85,fq:1.25,wf:.38,gr:6},truck:{dr:'r',mu:.85,fq:1.4,wf:.45,gr:6},engine:{dr:'r',mu:.88,fq:1.45,wf:.42,gr:6},bike:{dr:'r',mu:1.14,fq:2.0,wf:.50,gr:6}};
const TQ=r=>Math.max(0,1-Math.pow((r-.58)/.74,2)),TQP=(()=>{let m=0;for(let r=0;r<1;r+=.01)m=Math.max(m,r*TQ(r));return m})();
const tyreF=s=>s<1?2*s/(1+s*s):.76+.24*2*s/(1+s*s); // grip against slip: climbs, peaks at 1, then falls away as the tyre lets go
const KP=.095;const DYNS={};
function chassis(k){let D=DYNS[k];if(D)return D;const C=VSPEC[k],H=CHAS[k]||CHAS.sedan,g=9.81,m=C.kg;D=DYNS[k]={...H,m};D.top=C.top/3.6;D.lr=C.wb*H.wf;D.lf=C.wb-D.lr;D.h=C.two?.52:C.H*(C.H>1.6?.33:.355)+.02;D.tr=C.two?0:(C.W-.25)*.5;D.Iz=m*(C.L*C.L+C.W*C.W)/12*1.04;D.Iy=m*Math.pow(C.L*.27,2);D.Ix=m*Math.pow(C.W*.40,2);
  D.k=Math.pow(TAU*H.fq,2)*m/4;D.c=2*.50*Math.sqrt(D.k*m/4);D.arb=D.k*(C.H>1.9?.9:.55);D.Nf=m*g*H.wf/2;D.Nr=m*g*(1-H.wf)/2;D.ap=C.two?.14:C.H>1.6?.135:.115;
  D.q=D.gr>6?.765:D.gr>4?.735:.66;D.vg=[0];for(let i=1;i<=D.gr;i++)D.vg[i]=D.top*1.05*Math.pow(D.q,D.gr-i);
  // find the engine power that gives the quoted 0 to 100 time, then the drag that gives the quoted top speed
  const run=Pw=>{const cd=Math.max(0,(Pw*.93/D.top-.013*m*g)/(D.top*D.top));let v=0,t=0,gr=1,cut=0;const dv=H.dr==='f'?H.wf:H.dr==='r'?1-H.wf:1;while(v<27.78&&t<60){const r=v/D.vg[gr];if(cut>0)cut-=.01;else if(r>.94&&gr<D.gr){gr++;cut=.17}const re=Math.max(r,.34),a0=D.la||0;let F=cut>0?0:Pw*TQ(Math.min(re,1))/(TQP*D.vg[gr]);const N=m*g*dv+(H.dr==='f'?-1:H.dr==='r'?1:0)*m*a0*D.h/C.wb;F=Math.min(F,H.mu*.93*N);const a=(F-.013*m*g-cd*v*v)/(m*1.05);D.la=a;v+=a*.01;t+=.01}return t};
  let lo=m*4,hi=m*700;if(C.top<130){D.P=m*g*.013*D.top*1.1+.5*m*Math.pow(D.top*.8,2)/(C.acc)}else{for(let i=0;i<22;i++){const P0=(lo+hi)/2;run(P0)>C.acc*(C.two?.62:.94)?lo=P0:hi=P0}D.P=hi}D.cd=Math.max(.2,(D.P*.93/D.top-.013*m*g)/(D.top*D.top));
  D.Bt=m*g*1.18*C.r;D.Iw=C.two?.5:m>4000?9:1.3;return D}
const _gk=[0,0,0,0],_N=[0,0,0,0];
class CarBody{ // a sprung body on four wheels. each wheel has its own load, grip, slip and speed
  constructor(k,x,z,yaw,o={}){this.k=k;this.C=VSPEC[k];this.x=x;this.z=z;this.y=groundH(x,z);this.yaw=yaw;this.vx=0;this.vz=0;this.vy=0;this.w=0;this.steer=0;this.spin=0;this.pitch=0;this.roll=0;this.heave=0;this.pv=0;this.rv=0;this.hp=o.hp??this.C.hp;this.fuel=o.fuel??1;this.id=o.id??(uidN++);this.sus=[0,0,0,0];this.lights=0;this.siren=0;this.brk=0;this.ind=0;this.rpm=0.12;this.gear=1;this.slip=0;this.air=0;this.dirt=o.dirt??0.25;this.colour=o.colour;this.plate=o.plate;this.dyn=true;this.grass=0;
    this.wv=[0,0,0,0];this.wa=[0,0,0,0];this.sk=[0,0,0,0];this.ty=[1,1,1,1];this.kind=[1,1,1,1];this.dz=[0,0,0,0];this.gh=null;this.cut=0;this.abs=0;this.tcs=0;this.esc=0;this.ax=0;this.ay=0}
  get speed(){return hyp(this.vx,this.vz)}
  get fwd(){return this.vx*Math.sin(this.yaw)+this.vz*Math.cos(this.yaw)}
  settle(){this.gh=null;this.wv.fill(0);this.pv=this.rv=this.vy=0}
  shift(d){const D=chassis(this.k);const g=clamp(this.gear+d,-1,D.gr);if(g===0)return;if(d>0&&this.gear===-1)return;if(d<0&&g>0&&this.speed/D.vg[g]>1.02){SFX.no?.();return}this.gear=g;this.cut=.14;this.man=R.t}
  step(dt,gas,brake,steer,hb,assist=true){const C=this.C;if(C.fly)return this.fly(dt,gas,brake,steer,hb);if(C.sea)return this.sail(dt,gas,brake,steer);
    const D=chassis(this.k),g=9.81,m=D.m,wet=grip(),alive=this.hp>0&&this.fuel>0,hurt=lerp(.42,1,clamp01(this.hp/C.hp*1.6))*(1-.45*smooth(.55,1,this.dz[0]));
    let s=Math.sin(this.yaw),c=Math.cos(this.yaw),u=this.vx*s+this.vz*c,v=this.vx*c-this.vz*s;const spd=Math.abs(u);
    // the pedals: the brake becomes reverse once the car has stopped
    let th=gas,bk=brake,rev=this.gear===-1;const manual=this.manual&&this===R.car;
    if(!manual){if(brake>.05&&gas<.05&&u<.7)rev=true;else if(gas>.05&&u>-.7)rev=false;if(rev){if(u<.7){th=brake;bk=gas}}}
    if(!alive)th=0;if(!manual)this.gear=rev?-1:Math.max(1,this.gear);
    // steering: the wheels only turn as far as the front tyres can use at this speed
    const muR=D.mu*wet;const full=C.two?.55:C.L>7?.66:.60,use=Math.atan(C.wb*muR*g/Math.max(1,u*u))+D.ap*(assist?1.0:1.35),lim=Math.min(full,use);let want=steer*lim;
    if(spd>6&&this.onRoad!==undefined){const bt=Math.atan2(v+this.w*D.lf*.4,spd);if(Math.abs(bt)>.09)want+=clamp((Math.abs(bt)-.09)*Math.sign(bt)*(assist?.85:.45),-.42,.42)} // hands let the wheel run towards the slide
    want+=clamp((this.dz[2]-this.dz[3])*.035+(this.ty[0]-this.ty[1])*-.05,-.06,.06);this.steer=damp(this.steer,clamp(want,-full,full),spd<6?9:assist?8.5:10,dt);
    // the ground under each wheel, at the place it will reach in this frame
    const X=D.tr,px=this.x+this.vx*dt,pz=this.z+this.vz*dt,G=[0,0,0,0];let on=0;
    for(let i=0;i<4;i++){const zz=i<2?D.lf:-D.lr,xx=i%2?-X:X;const wx=px+s*zz+c*xx,wz=pz+c*zz-s*xx;let h=groundH(wx,wz,this.y+1.3);const kd=groundH.kind;this.kind[i]=kd;if(kd>0)on++;else if(h>-3)h+=.030*(noise2(wx*.9,wz*.9)-.5)*Math.min(1,spd/5)+.016*(noise2(wx*3.1,wz*3.1)-.5)*Math.min(1,spd/5);G[i]=h}
    this.onRoad=on>=2;const g0=this.gh||G.slice(),n=4,h=dt/n;if(!this.gh){this.y=(G[0]+G[1]+G[2]+G[3])/4}this.gh=G;this.slopeF=((G[0]+G[1])-(G[2]+G[3]))/2/C.wb;
    // gearbox
    const dF=D.dr==='f',dR=D.dr==='r';let wD=dF?(this.wv[0]+this.wv[1])/2:dR?(this.wv[2]+this.wv[3])/2:(this.wv[0]+this.wv[1]+this.wv[2]+this.wv[3])/4;
    if(this.cut>0)this.cut-=dt;else if(!manual&&!rev){const r=Math.abs(wD*C.r)/D.vg[this.gear],up=lerp(.50,.945,th);if(r>up&&this.gear<D.gr&&this.air<.05&&spd>D.vg[this.gear]*.35){this.gear++;this.cut=.17}else if(this.gear>1){const r2=spd/D.vg[this.gear-1];if(r2<lerp(.34,.74,th)||bk>.4&&r2<.66){this.gear--;this.cut=.12}}}
    const gi=Math.max(1,this.gear),vmax=rev?D.vg[1]*1.05:D.vg[gi],dir=rev?-1:1;let fxS=0,fyS=0;this.abs=0;this.tcs=0;this.esc=0;const wasAir=this.air;let Nsum=0;const hbk=hb?1:0;const inertia=D.Iw+(D.Iw*.75)*Math.pow(D.top*1.05/vmax,2)/(dF||dR?2:4);
    for(let q=0;q<n;q++){const t=(q+1)/n;u=this.vx*s+this.vz*c;v=this.vx*c-this.vz*s;
      // springs, dampers and anti-roll bars
      const sp=Math.sin(this.pitch),sr=Math.sin(this.roll),cp=[0,0,0,0];for(let i=0;i<4;i++){const zz=i<2?D.lf:-D.lr,xx=i%2?-X:X;const gy=lerp(g0[i],G[i],t),by=this.y-sp*zz+sr*xx;cp[i]=clamp(gy-by,-.13,.17);const cv=clamp((G[i]-g0[i])/dt-(this.vy-this.pv*zz+this.rv*xx),-2.6,2.6);_gk[i]=cv}
      Nsum=0;for(let i=0;i<4;i++){const f=i<2,mate=i^1,st=f?D.Nf:D.Nr;let N=st+D.k*(f?D.wf:1-D.wf)*2*cp[i]+D.c*(_gk[i]>0?.8:1.25)*_gk[i]+D.arb*(cp[i]-cp[mate])*(f?1.1:.9);if(cp[i]>.085)N+=D.k*9*(cp[i]-.085);if(cp[i]<-.10)N*=clamp01(1-(-.10-cp[i])/.03);_N[i]=Math.max(0,Math.min(N,m*g*1.6));Nsum+=_N[i]}
      const df=(D.df||0)*u*u*1.1;
      // engine
      wD=dF?(this.wv[0]+this.wv[1])/2:dR?(this.wv[2]+this.wv[3])/2:(this.wv[0]+this.wv[1]+this.wv[2]+this.wv[3])/4;const r=Math.max(0,dir*wD*C.r/vmax),re=Math.max(r,th>.05?.34+.10*th:.10);this.er=re;let F=0;if(this.cut<=0){F=r>1.02?0:D.P*hurt*th*TQ(Math.min(re,1))/(TQP*vmax);if(th<.05&&r>.12)F=-D.P*.055/vmax*Math.min(1,r*1.5)}const Td=F*C.r*dir;
      let Fx=0,Fy=0,Mz=0;for(let i=0;i<4;i++){const f=i<2,zz=f?D.lf:-D.lr,xx=i%2?-X:X;let dl=f?this.steer:0;if(f&&X&&Math.abs(dl)>.02){const Rt=C.wb/Math.tan(dl);dl=Math.atan(C.wb/(Rt-xx*.7))}const cd2=Math.cos(dl),sd=Math.sin(dl);const lo=u-this.w*xx,la=v+this.w*zz;const L0=lo*cd2+la*sd,A0=la*cd2-lo*sd;
        const sf=this.kind[i]===0?.60:this.kind[i]===3?.85:1,aq=wet<.9&&spd>24?1-Math.min(.32,(spd-24)*.025):1,st=f?D.Nf:D.Nr;const N=_N[i]+df/4;let mu=D.mu*wet*sf*aq*this.ty[i]*(1-.07*(N/st-1));mu=Math.max(.15,mu);const cap2=mu*N;
        const den=Math.max(Math.abs(L0),2.2),sy=Math.tan(Math.atan2(A0,den))/D.ap;let T=dF&&f||dR&&!f?Td/2:!dF&&!dR?Td*(f?.2:.3):0;
        // a limited slip differential pulls a spinning wheel back towards its partner
        if(T&&X)T+=clamp((this.wv[i^1]-this.wv[i])*D.Iw*9,-cap2*.25,cap2*.25);
        const room=Math.sqrt(Math.max(.12,1-Math.min(1,sy*sy)*.85))*cap2*C.r;if(assist&&Math.abs(T)>room*.96&&T){this.tcs=1;T=clamp(T,-room*.96,room*.96)}
        let Tb=bk*D.Bt*(f?.62:.38)/2;if(Tb>room*.97&&spd>2){this.abs=1;Tb=room*.97}if(hbk&&!f)Tb=Math.max(Tb,cap2*C.r*1.7);
        let om=this.wv[i];const ka=(om*C.r-L0)/den,sx=ka/KP,S0=Math.hypot(sx,sy)||1e-6,fm=tyreF(S0);let fx=cap2*fm*sx/S0;const Kd=cap2*C.r/(KP*den)*(S0<1?2/(1+S0*S0):.12)*C.r;
        const I=D.Iw+(T||dF&&f||dR&&!f||!dF&&!dR?inertia-D.Iw:0),eff=I+h*Kd;om+=h*(T-fx*C.r)/eff;const db=h*Tb/eff;om=Math.abs(om)<=db?0:om-Math.sign(om)*db;this.wv[i]=om;
        const k3=(om*C.r-L0)/den/KP,S1=Math.hypot(k3,sy)||1e-6,f2=tyreF(S1)*cap2;fx=f2*k3/S1;let fy=-f2*sy/S1;fx-=Math.sign(L0)*Math.min(1,Math.abs(L0))*N*(this.kind[i]===0?.055:.013)*(this.ty[i]<1?4:1);
        this.sk[i]=this.sk[i]*.9+.1*(N>50?clamp01((S1-1.15)/1.6)*clamp01(Math.hypot(A0,om*C.r-L0)/3.5):0);
        const bx=fx*cd2-fy*sd,by=fx*sd+fy*cd2;Fx+=bx;Fy+=by;Mz+=by*zz-bx*xx}
      Fx-=D.cd*u*Math.abs(u);
      // stability control: brakes one wheel to bring the nose back
      if(assist&&!hbk&&spd>7&&Nsum>m*3){const wr=clamp(u*Math.tan(clamp(this.steer,-lim,lim))/C.wb,-muR*g/spd,muR*g/spd),er=this.w-wr;if(Math.abs(er)>.07){if(Math.abs(er)>.16)this.esc=1;Mz-=clamp(er*(C.two?9:3.6),-3.4,3.4)*D.Iz;Fx-=Math.sign(u)*m*.5}}
      const sl=clamp(this.slopeF,-.6,.6),ax=Fx/m-g*sl*(Nsum>0?1:0)*.96,ay=Fy/m;fxS+=Fx/n;fyS+=Fy/n;this.vx+=(ax*s+ay*c)*h;this.vz+=(ax*c-ay*s)*h;this.w+=Mz/D.Iz*h;
      // body: height, pitch and roll
      this.vy+=(Nsum/m-g)*h;let Tp=-Fx*D.h,Tr=Fy*D.h;for(let i=0;i<4;i++){Tp-=_N[i]*(i<2?D.lf:-D.lr);Tr+=_N[i]*(i%2?-X:X)}this.pv+=Tp/D.Iy*h;this.pv*=1-.6*h;this.pitch+=this.pv*h;if(!C.two){this.rv+=Tr/D.Ix*h;this.rv*=1-.6*h;this.roll+=this.rv*h}this.y+=this.vy*h;this.yaw+=this.w*h;this.x+=this.vx*h;this.z+=this.vz*h;s=Math.sin(this.yaw);c=Math.cos(this.yaw)}
    u=this.vx*s+this.vz*c;v=this.vx*c-this.vz*s;
    // standing still: the brakes or the parking lock hold the car
    if(Math.abs(u)<.5&&Math.hypot(u,v)<.6&&th<.05){const k0=Math.exp(-dt*14);this.vx*=k0;this.vz*=k0;this.w*=k0;for(let i=0;i<4;i++)this.wv[i]*=k0}
    const gm=(G[0]+G[1]+G[2]+G[3])/4,hi2=Math.max(...G);if(this.y<gm-.16){if(this.vy<-7.5)this.damage((-this.vy-7.5)*42,0,-1);this.y=gm-.16;this.vy=Math.max(0,this.vy)}if(this.y<hi2-.42)this.y=hi2-.42;
    const gp=-Math.atan(this.slopeF),gr2=X?Math.atan2((G[0]+G[2]-G[1]-G[3])/2,2*X):0;this.pitch=clamp(this.pitch,gp-.30,gp+.30);if(C.two){const ln=clamp(-Math.atan2(u*this.w,g)*1.02,-.95,.95);this.roll=damp(this.roll,ln,7,dt)}else{const a=clamp(this.roll,gr2-.24,gr2+.24);if(a!==this.roll){this.roll=a;this.rv*=.3}}
    this.air=Nsum<m*.5?this.air+dt:0;if(wasAir>.25&&this.air===0&&this===R.car){R.shake=Math.max(R.shake||0,clamp01(wasAir));SFX.thud?.()}
    for(let i=0;i<4;i++){this.wa[i]+=this.wv[i]*dt;const zz=i<2?D.lf:-D.lr,xx=i%2?-X:X;this.sus[i]=damp(this.sus[i],clamp(G[i]-(this.y-Math.sin(this.pitch)*zz+Math.sin(this.roll)*xx),-.10,.10),30,dt)}this.spin=this.wa[2];
    this.slip=Math.max(...this.sk);this.ax=damp(this.ax,fxS/m,8,dt);this.ay=damp(this.ay,fyS/m,8,dt);this.th=th;this.brk=brake>0&&u>.4||hb||bk>.05&&!rev?1:0;this.rev=rev&&alive?1:0;
    const r1=this.cut>0?this.rpm-.5*dt:clamp(Math.max(this.er*.95,.11+(th>.05&&spd<1?.25*th:0)),.10,1);this.rpm=damp(this.rpm,alive?r1:0,14,dt);
    this.fuel=Math.max(0,this.fuel-(Math.abs(u)*.0000028+gas*.0000035)*dt*8);this.dirt=clamp01(this.dirt+(this.onRoad?0:.004)*Math.abs(u)*dt*.1-(S.wx.rain>.4?.001*dt:0));
    this.collide(dt)}
  damage(d,lx,lz){this.hp=Math.max(0,this.hp-d);this.hit=[clamp(lx,-1,1)*this.C.W/2,.7,clamp(lz,-1,1)*this.C.L/2];const k=d/this.C.hp*2.1,z=this.dz;if(Math.abs(lz)>.45)z[lz>0?0:1]=clamp01(z[lz>0?0:1]+k*Math.abs(lz));if(Math.abs(lx)>.35){const i=lx>0?2:3;z[i]=clamp01(z[i]+k*Math.abs(lx));const w=(lz>=0?0:2)+(lx>0?0:1);if(z[i]>.85&&this.ty[w]===1&&d>60&&!this.C.two){this.ty[w]=.5;if(this===R.car)toastMsg('A tyre has gone. The car pulls to one side.')}}}
  fix(){this.hp=this.C.hp;this.fuel=1;this.hit=null;this.deadSaid=0;this.dz.fill(0);this.ty.fill(1)}
  impulse(nx,nz,rest,px,pz,fr=.32){ // a push at a point: it slows, turns and scrapes the car
    const D=this.C.fly||this.C.sea?null:chassis(this.k),m=this.C.kg,Iz=D?D.Iz:m*6;const rx=px-this.x,rz=pz-this.z;const vx=this.vx+this.w*rz,vz=this.vz-this.w*rx,vn=vx*nx+vz*nz;if(vn>=0)return 0;const cr=rz*nx-rx*nz;const j=-(1+rest)*vn/(1/m+cr*cr/Iz);this.vx+=nx*j/m;this.vz+=nz*j/m;this.w+=cr*j/Iz;
    const tx=-nz,tz=nx,vt=vx*tx+vz*tz,ct=rz*tx-rx*tz;const jt=clamp(-vt/(1/m+ct*ct/Iz),-fr*j,fr*j);this.vx+=tx*jt/m;this.vz+=tz*jt/m;this.w=clamp(this.w+ct*jt/Iz,-4.5,4.5);return-vn}
  collide(){const C=this.C,s=Math.sin(this.yaw),c=Math.cos(this.yaw),r=C.W/2;const n=C.L>7?4:3;for(let i=0;i<n;i++){const o=lerp(C.L/2-r*0.8,-C.L/2+r*0.8,i/(n-1));const px=this.x+s*o,pz=this.z+c*o;const q=collide(px,pz,r*0.93,this.y,_c2,this.skipParked);if(q.hit>0.001){this.breakProps(px,pz,r);const dx=q.x-px,dz=q.z-pz,l=hyp(dx,dz)||1;this.x+=dx;this.z+=dz;const imp=this.impulse(dx/l,dz/l,0.16,px+(px-this.x)*.3,pz+(pz-this.z)*.3);if(imp>.8&&imp<=3&&this.speed>4)this.scrape=R.t;if(imp>3){this.damage(Math.pow(imp-2,1.65)*2.6,-(dx*c-dz*s)/l,-(dx*s+dz*c)/l*(i===0?1:i===n-1?1:0.2));BUS.emit('bump',{v:imp,car:this,x:px,z:pz})}}}
    const h=terrainH(this.x,this.z);if(h<-0.9&&!groundH.kind){this.vx*=0.9;this.vz*=0.9;this.sunk=(this.sunk||0)+0.016;}else this.sunk=0}
  breakProps(x,z,r){const v=this.speed;if(v<4.5)return;for(const i of W.pGrid.at(x,z)){const p=W.props[i];if(p.gone)continue;const n=PROPN[p.k];if(!SMASH.has(n))continue;if(hyp(p.x-x,p.z-z)<r+1.1){if(['bollard','signal','busstop','cabinet','kiosk','column','phonebox','postbox'].includes(n)&&v<9)continue;p.gone=R.t;R.propsDirty=true;const kl=clamp((SMASHK[n]||30)/this.C.kg*2.2,.01,.35);this.damage(v*(1+kl*9),0,1);this.vx*=1-kl;this.vz*=1-kl;BUS.emit('smash',{x:p.x,z:p.z,y:p.y,n})}}}
  fly(dt,gas,brake,steer,hb){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);const I=this.ctl||{x:0,y:0};this.w=damp(this.w,(steer||0)*-1.0*-1,3,dt);this.yaw+=this.w*dt;const top=this.C.top/3.6;const up=(gas-brake)*7;const g=Math.max(groundH(this.x,this.z),0);const agl=this.y-g;this.vy=damp(this.vy,this.on?up-(agl<1&&gas<0.1?1.5:0):-4,1.8,dt);const f=(I.y||0)*top*clamp01(agl/3),l=(I.x||0)*top*0.35*clamp01(agl/3);this.vx=damp(this.vx,s*f-c*l,0.55,dt);this.vz=damp(this.vz,c*f+s*l,0.55,dt);this.x+=this.vx*dt;this.z+=this.vz*dt;this.y+=this.vy*dt;let fl=g;for(const b of W.bGrid.at(this.x,this.z))if(inPoly(b,this.x,this.z,2.2)){const t=b.y+b.h+(b.roof==='flat'?0.1:2.5);if(this.y>t-1.6)fl=Math.max(fl,t);else{const q=pushBox(this.x,this.z,2.4,b.x,b.z,b.rot,b.w/2,b.d/2,Object.assign(_c2,{x:this.x,z:this.z,hit:0}));this.x=_c2.x;this.z=_c2.z;if(this.speed>8)this.damage(this.speed*6,0,1);this.vx*=-0.2;this.vz*=-0.2}}
    if(this.y<fl){if(this.vy<-6)this.damage((-this.vy-6)*60,0,0);this.y=fl;this.vy=Math.max(0,this.vy);this.vx*=0.9;this.vz*=0.9}this.y=Math.min(this.y,620);this.pitch=damp(this.pitch,clamp((this.vx*s+this.vz*c)*0.0065,-0.3,0.42),2.5,dt);this.roll=damp(this.roll,clamp((I.x||0)*-0.22-this.w*0.18,-0.4,0.4),2.5,dt);this.rot=(this.rot||0)+dt*(this.on?30:Math.max(0,(this.rs=(this.rs??0)-dt*2)));this.agl=agl;this.rpm=this.on?0.6+gas*0.2:0.05;const R3=3900;this.x=clamp(this.x,-R3-600,R3+600);this.z=clamp(this.z,-R3-600,R3+600)}
  sail(dt,gas,brake,steer){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);let u=this.vx*s+this.vz*c,v=this.vx*c-this.vz*s;const top=this.C.top/3.6;u+=((gas-brake*0.6)*4.2-u*Math.abs(u)*4.2/(top*top)-u*0.05)*dt;v*=1-Math.min(1,dt*1.7);this.w=damp(this.w,steer*clamp(u/7,-0.6,1)*0.75,2.2,dt);this.yaw+=this.w*dt;this.vx=u*s+v*c;this.vz=u*c-v*s;const nx=this.x+this.vx*dt,nz=this.z+this.vz*dt;const b=s*3.6,d=c*3.6;if(terrainH(nx+b,nz+d)>-0.75||terrainH(nx-b,nz-d)>-0.75){const imp=this.speed;if(imp>5)this.damage(imp*8,0,1);this.vx*=-0.25;this.vz*=-0.25}else{this.x=nx;this.z=nz}const w=0.05+0.012*S.wx.wind;this.y=0.32+Math.sin(R.t*1.1+this.x*0.3)*w*1.6;this.pitch=-clamp(u*0.0085,0,0.16)+Math.sin(R.t*1.4)*w*0.25;this.roll=-this.w*0.22+Math.sin(R.t*1.05+1)*w*0.3;this.rpm=0.15+Math.abs(u)/top*0.85}
}
const SMASH=new Set(['bin','bollard','cone','fence','hedge','hydrant','bench','cabinet','pallet','umbrella','barrel','signal','busstop','flowerA','flowerB','flowerC','cafe','stall','kiosk','column','postbox','phonebox','bikes','aboard','topiary','bush','crates','lobster','buoys','nets','surf','deck','icecart','spool','sun','hive','scare','churn','lantern','logs','sled','books','plaque','vend']),SMASHK={signal:180,busstop:260,bollard:60,cabinet:140,kiosk:420,column:300,postbox:160,phonebox:260,stall:160,bikes:60,hedge:70,bench:70,vend:220,logs:300,spool:90,icecart:120};
const _c2={x:0,z:0,hit:0,nx:0,nz:0};
function carsTouch(a,b){ // two moving vehicles as circles strung along their length
  const A=a.C||VSPEC[a.k],B=b.C||VSPEC[b.k];const R0=(A.L+B.L)/2+0.4;if(dist2(a.x,a.z,b.x,b.z)>R0*R0||Math.abs(a.y-b.y)>2.4)return null;const ra=A.W/2*0.96,rb=B.W/2*0.96;let best=null,bp=0;for(let i=0;i<3;i++){const oa=(A.L/2-ra)*(1-i),ax=a.x+Math.sin(a.yaw)*oa,az=a.z+Math.cos(a.yaw)*oa;for(let j=0;j<3;j++){const ob=(B.L/2-rb)*(1-j),bx=b.x+Math.sin(b.yaw)*ob,bz=b.z+Math.cos(b.yaw)*ob;const dx=ax-bx,dz=az-bz,d=hyp(dx,dz),p=ra+rb-d;if(p>bp){bp=p;best={nx:dx/(d||1),nz:dz/(d||1),p,x:(ax+bx)/2,z:(az+bz)/2}}}}return best}
