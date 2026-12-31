// ===== UTILS + SEEDED RNG =====
const clamp=(v,a,b)=>v<a?a:v>b?b:v, clamp01=v=>v<0?0:v>1?1:v, lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t)};
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const TAU=Math.PI*2;
const wrapPi=a=>{a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI};
const dampAng=(a,b,k,dt)=>a+wrapPi(b-a)*(1-Math.exp(-k*dt));
const dist2=(ax,az,bx,bz)=>{const x=ax-bx,z=az-bz;return x*x+z*z};
const hyp=(x,z)=>Math.sqrt(x*x+z*z);
class RNG{constructor(s){this.s=s>>>0}
  f(){let t=this.s+=0x6D2B79F5;this.s>>>=0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
  r(a,b){return a+(b-a)*this.f()} i(a,b){return a+Math.floor(this.f()*(b-a+1))} pick(a){return a[Math.floor(this.f()*a.length)]}
  chance(p){return this.f()<p} g(){return(this.f()+this.f()+this.f()+this.f()-2)}
  weighted(ws){let t=0;for(const w of ws)t+=w;let r=this.f()*t;for(let i=0;i<ws.length;i++){r-=ws[i];if(r<=0)return i}return ws.length-1}}
const hash1=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296};
const hash2=(x,y)=>hash1((Math.imul(x|0,374761393)+Math.imul(y|0,668265263))|0);
const NOISE_P=new Uint8Array(512);
function seedNoise(seed){const r=new RNG(seed),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r.f()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)NOISE_P[i]=p[i&255]}
seedNoise(CONFIG.seed);
function noise2(x,y){ // gradient noise, about -1..1
  const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,xi=X&255,yi=Y&255,P=NOISE_P;
  const u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
  const g=(h,a,b)=>{h&=7;const p=h<4?a:b,q=h<4?b:a;return((h&1)?-p:p)+((h&2)?-q:q)*0.5};
  const a=P[P[xi]+yi],b=P[P[xi+1]+yi],c=P[P[xi]+yi+1],d=P[P[xi+1]+yi+1];
  return lerp(lerp(g(a,fx,fy),g(b,fx-1,fy),u),lerp(g(c,fx,fy-1),g(d,fx-1,fy-1),u),v);
}
function fbm(x,y,o){let s=0,a=0.5,n=0;for(let i=0;i<o;i++){s+=a*noise2(x,y);n+=a;a*=0.5;x=x*2.03+17.1;y=y*2.03-9.7}return s/n}
function noise3(x,y,z){return(noise2(x+z*0.71,y-z*0.43)+noise2(y+31.7+x*0.37,z*0.93+x*0.21)+noise2(z-11.3,x*0.87-y*0.29))/2.2}
class Grid{ // spatial hash of integer ids or objects
  constructor(cell){this.c=cell;this.m=new Map()}
  key(i,j){return(i+4096)*8192+(j+4096)}
  add(o,x0,z0,x1,z1){const c=this.c;for(let i=Math.floor(x0/c);i<=Math.floor(x1/c);i++)for(let j=Math.floor(z0/c);j<=Math.floor(z1/c);j++){const k=this.key(i,j);let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(o)}}
  at(x,z){return this.m.get(this.key(Math.floor(x/this.c),Math.floor(z/this.c)))||EMPTY}
  query(x,z,r,out){out.length=0;const c=this.c,i0=Math.floor((x-r)/c),i1=Math.floor((x+r)/c),j0=Math.floor((z-r)/c),j1=Math.floor((z+r)/c);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=this.m.get(this.key(i,j));if(a)for(let n=0;n<a.length;n++)if(i1===i0&&j1===j0||!out.includes(a[n]))out.push(a[n])}return out}
  del(o){for(const a of this.m.values()){const i=a.indexOf(o);if(i>=0)a.splice(i,1)}}
}
const EMPTY=Object.freeze([]);
class Heap{constructor(){this.k=[];this.v=[]}get size(){return this.k.length}clear(){this.k.length=0;this.v.length=0}
  push(k,v){const K=this.k,V=this.v;let i=K.length;K.push(k);V.push(v);while(i>0){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v}
  pop(){const K=this.k,V=this.v,r=V[0],k=K.pop(),v=V.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=v}return r}}
function segDist(px,pz,ax,az,bx,bz,o){const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;const t=l?clamp01(((px-ax)*dx+(pz-az)*dz)/l):0;const x=ax+dx*t,z=az+dz*t;if(o){o.t=t;o.x=x;o.z=z}return hyp(px-x,pz-z)}
const BUS={h:{},on(e,f){(this.h[e]||=[]).push(f)},emit(e,a){const l=this.h[e];if(l)for(const f of l)f(a)}};
const fmtMoney=v=>(v<0?'-':'')+'$'+Math.abs(Math.round(v)).toLocaleString('en-US');
const fmtClock=m=>{m=((Math.floor(m)%DAY)+DAY)%DAY;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const nowMs=()=>performance.now();
