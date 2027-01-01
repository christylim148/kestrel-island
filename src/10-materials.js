// ===== MATERIALS =====
// All surfaces are generated at load into two texture arrays:
//   albedo + roughness, and normal + occlusion + height. One shader draws every static thing on the island.
const LAYERS=['asphalt','paving','concrete','brick','render','stone','metal','rooftile','roofflat','timber','grass','dirt','sand','rock','bark','paint','fabric','planks','tile','field','leaves','plain','wood'];
const LY={};LAYERS.forEach((k,i)=>LY[k]=i);
const LSIZE={asphalt:3.2,paving:2.4,concrete:4.2,brick:1.8,render:3.6,stone:2.6,metal:2.4,rooftile:2.4,roofflat:4,timber:2.2,grass:3.4,dirt:4,sand:4.4,rock:6,bark:1.2,paint:2,fabric:0.5,planks:2.2,tile:1.6,field:4.8,leaves:2.4,plain:2,wood:1.1};
const WST={none:0,sash:1,wide:2,tall:3,house:4,arch:5,strip:6,curtain:7}; // window styles
const WRECT=[[0,0,0],[.44,.28,.82],[.64,.30,.84],[.48,.18,.86],[.42,.31,.80],[.5,.22,.82],[.88,.62,.84],[1,0,1]]; // width share, sill, head
const WBAY={none:4,sash:2.3,wide:3.1,tall:2.7,house:2.8,arch:3.3,strip:4.4,curtain:1.55};
let TEX=null;
function tileNoise(n,cells,oct,seed){ // tileable fbm field, 0..1
  const o=new Float32Array(n*n);let amp=0.5,tot=0;for(let k=0;k<oct;k++){const c=cells<<k;if(c>n/2)break;const g=new Float32Array(c*c);for(let i=0;i<c*c;i++)g[i]=hash1(i*7+seed*131+k*977);
    const s=c/n;for(let y=0;y<n;y++){const fy=y*s,y0=Math.floor(fy)%c,y1=(y0+1)%c;let v=fy-Math.floor(fy);v=v*v*(3-2*v);for(let x=0;x<n;x++){const fx=x*s,x0=Math.floor(fx)%c,x1=(x0+1)%c;let u=fx-Math.floor(fx);u=u*u*(3-2*u);const a=g[y0*c+x0],b=g[y0*c+x1],d=g[y1*c+x0],e=g[y1*c+x1];o[y*n+x]+=amp*(a+(b-a)*u+(d-a)*v+(a-b-d+e)*u*v)}}tot+=amp;amp*=0.55}
  for(let i=0;i<o.length;i++)o[i]/=tot;return o}
function tileWorley(n,cells,seed){ // tileable cell field: distance to edge
  const o=new Float32Array(n*n),id=new Float32Array(n*n);const px=[],pz=[];for(let i=0;i<cells*cells;i++){px.push(hash1(i*3+seed));pz.push(hash1(i*5+seed+77))}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const fx=x/n*cells,fy=y/n*cells,cx=Math.floor(fx),cy=Math.floor(fy);let a=9,b=9,w=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const k=((cy+j+cells)%cells)*cells+(cx+i+cells)%cells;const dx=cx+i+px[k]-fx,dy=cy+j+pz[k]-fy,d=Math.sqrt(dx*dx+dy*dy);if(d<a){b=a;a=d;w=k}else if(d<b)b=d}o[y*n+x]=b-a;id[y*n+x]=hash1(w*9+seed)}return{e:o,id}}
function* genTextures(n){
  const N=LAYERS.length,A=new Uint8Array(n*n*4*N),M=new Uint8Array(n*n*4*N);
  const f4=tileNoise(n,4,6,1),f8=tileNoise(n,8,5,2),f16=tileNoise(n,16,4,3),f64=tileNoise(n,64,2,4),f128=tileNoise(n,128,1,5),f2=tileNoise(n,2,6,6),str=new Float32Array(n*n);
  const w12=tileWorley(n,12,3),w5=tileWorley(n,5,8),w40=tileWorley(n,40,12);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)str[y*n+x]=f64[((y>>4)%n)*n+x];
  yield;
  const S=(f,x,y)=>f[((y%n+n)%n)*n+((x%n+n)%n)];
  // a lawn is thousands of separate blades lying over each other
  const gv=new Float32Array(n*n).fill(.34),gh=new Float32Array(n*n),gt=new Float32Array(n*n);{const q=new RNG(4401),L=n/24,N2=Math.round(n*n/(n>=512?13:4));for(let b=0;b<N2;b++){const a=q.f()*TAU,l=L*q.r(.55,1.25),z=b/N2,v=q.r(.66,1.0)*(.58+.42*z),t=q.f(),bend=q.r(-.5,.5);let x=q.f()*n,y=q.f()*n,d=a;const w=n>=512?1:0;for(let k=0;k<l;k++){const u=k/l;d=a+bend*u;x+=Math.cos(d);y+=Math.sin(d);const e=v*(.62+.5*u);for(let j=0;j<=(u<.7?w:0);j++){const i=(((y+j*Math.cos(d))|0)%n+n)%n*n+(((x-j*Math.sin(d))|0)%n+n)%n;gv[i]=e*(j?.86:1);gh[i]=z*.6+u*.4;gt[i]=t}}}}
  const defs={ // returns [r,g,b (0..1 linear-ish sRGB), rough, height]
    asphalt:(x,y,i)=>{const s=f128[i],a=f4[i],crack=smooth(0.028,0.0,w5.e[i]+(f16[i]-0.5)*0.05)*smooth(0.45,0.62,f2[i]);const patch=smooth(0.60,0.615,f2[(i+n*37)%(n*n)]);let v=0.315+(a-0.5)*0.12+(s-0.5)*0.085+(f64[i]-0.5)*0.04-patch*0.045;v-=crack*0.11;const st=s>0.9?0.035:0;return[v+st,v+st,v*1.015+st,0.92-patch*0.06-(1-s)*0.05,0.5+(s-0.5)*0.5-crack*0.9]},
    paving:(x,y,i)=>{const cs=n/4,row=Math.floor(y/cs),ox=(x+(row%2)*cs/2),c=Math.floor(ox/cs)%4,u=(ox%cs)/cs,v=(y%cs)/cs,e=Math.min(u,1-u,v,1-v);const j=smooth(0.0,0.022,e),t=hash1(row*31+c*7+5);let g=0.56+(t-0.5)*0.09+(f8[i]-0.5)*0.12+(f128[i]-0.5)*0.05;g*=0.62+0.38*j;const gum=smooth(0.72,0.78,f16[(i*3)%(n*n)])*0.05;return[g-gum,g*0.985-gum,g*0.95-gum,0.86,j*0.8+(f64[i]-0.5)*0.12+t*0.06]},
    concrete:(x,y,i)=>{let g=0.76+(f4[i]-0.5)*0.2+(f16[i]-0.5)*0.08;const pit=f128[i]>0.9?0.10:0;const seam=Math.min(1,Math.abs((y/n*2%1)-0.5)*90);g-=pit+(1-Math.min(1,seam))*0.10;const st=smooth(0.55,0.8,str[i])*0.05;return[g-st,g*0.99-st,g*0.96-st,0.87,0.6-pit*2-(1-Math.min(1,seam))*0.4+(f16[i]-0.5)*0.1]},
    brick:(x,y,i)=>{const rows=24,cols=8,rh=n/rows,cw=n/cols,r=Math.floor(y/rh),ox=x+(r%2)*cw/2,c=Math.floor(ox/cw)%cols,u=(ox%cw),v=(y%rh);const m=Math.min(u,cw-u,v,rh-v)/(n/512);const j=smooth(0.9,2.4,m+(f64[i]-0.5)*1.1),t=hash1(r*53+c*17),t2=hash1(r*19+c*71+3);const b=0.80+(t-0.5)*0.30+(f16[i]-0.5)*0.20-(t2>0.93?0.22:0);const q=0.74+(f8[i]-0.5)*0.12;return[lerp(q,b,j),lerp(q*0.97,b*(0.98+t2*0.04),j),lerp(q*0.9,b*(0.97+t2*0.05),j),lerp(0.95,0.84,j),j*0.75+t*0.12+(f128[i]-0.5)*0.12]},
    render:(x,y,i)=>{let g=0.88+(f4[i]-0.5)*0.10+(f128[i]-0.5)*0.05;const cr=smooth(0.02,0,w5.e[i]+(f16[i]-0.5)*0.06)*smooth(0.66,0.74,f2[i])*0.2;return[g-cr,g-cr,g*0.985-cr,0.9,0.5+(f128[i]-0.5)*0.35+(f64[i]-0.5)*0.2-cr]},
    stone:(x,y,i)=>{const rows=5,rh=n/rows,r=Math.floor(y/rh),cols=3,cw=n/cols,ox=x+(r%2)*cw/2,c=Math.floor(ox/cw)%cols,u=ox%cw,v=y%rh,m=Math.min(u,cw-u,v,rh-v)/(n/512),j=smooth(1,4,m),t=hash1(r*13+c*29);const g=(0.84+(t-0.5)*0.12+(f8[i]-0.5)*0.16+(f64[i]-0.5)*0.05)*(0.66+0.34*j);return[g,g*0.985,g*0.955,0.8,j*0.8+(f16[i]-0.5)*0.12]},
    metal:(x,y,i)=>{const p=Math.sin(x/n*TAU*16);const h=0.5+0.5*clamp(p*1.6,-1,1);const rust=smooth(0.62,0.80,f4[i])*smooth(0.35,0.7,f16[i]);const g=0.80+(f8[i]-0.5)*0.08+(h-0.5)*0.05;return[lerp(g,0.46,rust*0.6),lerp(g,0.30,rust*0.6),lerp(g,0.2,rust*0.6),lerp(0.48,0.9,rust),h]},
    rooftile:(x,y,i)=>{const rows=10,cols=8,rh=n/rows,r=Math.floor(y/rh),v=(y%rh)/rh,cw=n/cols,ox=x+(r%2)*cw/2,c=Math.floor(ox/cw)%cols,u=(ox%cw)/cw,t=hash1(r*37+c*11);const e=Math.min(u,1-u);const h=(1-v)*0.75*smooth(0,0.05,e);let g=0.70+(t-0.5)*0.24+(f16[i]-0.5)*0.16;g*=0.6+0.4*smooth(0,0.12,1-v)*smooth(0,0.04,e);const mo=smooth(0.62,0.75,f8[i])*0.25;return[lerp(g,0.36,mo),lerp(g,0.40,mo),lerp(g,0.27,mo),0.88,h]},
    roofflat:(x,y,i)=>{const g=0.45+(f4[i]-0.5)*0.18+(f128[i]-0.5)*0.12;const s=Math.min(1,Math.abs((x/n*3%1)-0.5)*70);return[g*(0.8+0.2*s),g*(0.8+0.2*s),g*0.98*(0.8+0.2*s),0.94,0.5+(f128[i]-0.5)*0.4+(1-s)*0.3]},
    timber:(x,y,i)=>{const b=12,bh=n/b,r=Math.floor(y/bh),v=(y%bh)/bh,t=hash1(r*7+2);const gr=S(f64,(x>>4)+r*31,y*2);const g=(0.74+(t-0.5)*0.2+(gr-0.5)*0.30+(f8[i]-0.5)*0.1)*(0.55+0.45*smooth(0,0.09,v));return[g,g*0.96,g*0.9,0.86,smooth(0,0.09,v)*0.5+v*0.3+(gr-0.5)*0.2]},
    grass:(x,y,i)=>{const g=.58*gv[i]*(.86+.28*f4[i]),dry=gt[i]>.88?.8:smooth(.56,.80,f8[i])*.55,y2=gt[i]*.16;return[lerp(g*(.74+y2),g*1.18,dry),lerp(g*(1.04+y2*.3),g*1.02,dry),lerp(g*.36,g*.58,dry),.95,gh[i]]},
    dirt:(x,y,i)=>{const g=0.42+(f4[i]-0.5)*0.22+(f64[i]-0.5)*0.12;const p=w40.e[i]>0.5&&w40.id[i]>0.7?0.10:0;return[g*1.05+p,g*0.90+p,g*0.70+p,0.96,0.45+(f16[i]-0.5)*0.6+p*3]},
    sand:(x,y,i)=>{const rp=Math.sin((y/n*TAU*10)+(f4[i]-0.5)*9)*0.5+0.5;const g=0.76+(f8[i]-0.5)*0.08+(f128[i]-0.5)*0.07+rp*0.02;return[g,g*0.895,g*0.72,0.95,0.4+rp*0.25+(f128[i]-0.5)*0.1]},
    rock:(x,y,i)=>{const r=1-Math.abs(f4[i]-0.5)*2,c=smooth(0,0.09,w5.e[i]+(f16[i]-0.5)*0.12);const g=(0.36+r*0.16+(f16[i]-0.5)*0.22+(f64[i]-0.5)*0.08)*(0.7+0.3*c);const l=smooth(0.62,0.72,f8[i])*0.05;return[g*1.02+l,g*0.99+l,g*0.93,0.92,(f4[i]*0.7+f16[i]*0.5)*(0.6+0.4*c)]},
    bark:(x,y,i)=>{const w=S(f16,x*2,(y>>2));const v=smooth(0.3,0.7,w);const g=0.24+v*0.22+(f64[i]-0.5)*0.12;return[g*1.05,g*0.94,g*0.80,0.96,v]},
    paint:(x,y,i)=>{const sc=smooth(0.80,0.86,S(f128,(x>>3),y))*0.05;const ch=smooth(0.80,0.84,f16[i])*0.18;const g=0.93+(f4[i]-0.5)*0.06-sc;return[g-ch,g-ch,g-ch,0.44+(f8[i]-0.5)*0.16+ch,0.5-ch+(f64[i]-0.5)*0.03]},
    fabric:(x,y,i)=>{const p=n/64,a=Math.sin(x/p*TAU)*0.5+0.5,b=Math.sin(y/p*TAU)*0.5+0.5,k=((x/p|0)+(y/p|0))%2?a:b;const g=0.86+(k-0.5)*0.12+(f16[i]-0.5)*0.08;return[g,g,g,0.95,k]},
    planks:(x,y,i)=>{const b=9,bw=n/b,r=Math.floor(y/bw),v=(y%bw)/bw,off=hash1(r*5)*n,u=((x+off)%(n*0.75))/(n*0.75),t=hash1(r*11+Math.floor((x+off)/(n*0.75))*3);const gr=S(f128,(x>>4)+r*17,y);const e=Math.min(v*bw,(1-v)*bw,u*n*0.75)/(n/512);const j=smooth(0.3,1.8,e);const g=(0.62+(t-0.5)*0.2+(gr-0.5)*0.2)*(0.5+0.5*j);return[g*1.08,g*0.84,g*0.58,0.55+gr*0.12,j*0.6]},
    tile:(x,y,i)=>{const c=n/4,u=x%c,v=y%c,e=Math.min(u,c-u,v,c-v)/(n/512),j=smooth(1,2.6,e),t=hash1((x/c|0)*7+(y/c|0)*13);const g=lerp(0.6,0.88+(t-0.5)*0.05+(f4[i]-0.5)*0.05,j);return[g,g,g*0.98,lerp(0.9,0.28,j),j]},
    field:(x,y,i)=>{const p=Math.sin(x/n*TAU*7+(f16[i]-0.5)*1.2)*0.5+0.5;const g=0.5+(f64[i]-0.5)*0.25+(p-0.5)*0.22;return[g,g,g,0.97,p*0.8+f64[i]*0.2]},
    leaves:(x,y,i)=>{const c=w40.id[i],e=smooth(0.02,0.3,w40.e[i]);const g=0.34+c*0.2+(f16[i]-0.5)*0.14;return[g*(0.72+e*0.3),g*(0.92+e*0.2),g*0.44,0.85,e*0.7+c*0.3]},
    wood:(x,y,i)=>{const w=S(f4,x>>2,y),gr=S(f128,x>>5,y),g2=S(f64,(x>>3)+91,y),ring=Math.sin((w*9+f8[i]*.9)*TAU)*.5+.5;const g=.80+(ring-.5)*.15+(gr-.5)*.16+(g2-.5)*.10+(f4[i]-.5)*.10,po=gr>.80?.10:0;return[g-po,(g-po)*.965,(g-po)*.90,.46+gr*.16,.5+(gr-.5)*.25-po]},
    plain:(x,y,i)=>{const g=0.95+(f4[i]-0.5)*0.04;return[g,g,g,0.6,0.5+(f64[i]-0.5)*0.04]},
  };
  const NS={asphalt:1.3,paving:2.2,concrete:1.2,brick:2.6,render:1.0,stone:2.2,metal:5,rooftile:4,roofflat:1.2,timber:2.4,grass:1.5,dirt:2.4,sand:1.5,rock:5,bark:3.5,paint:0.5,fabric:0.9,planks:1.0,tile:1.3,field:4.5,leaves:3.6,plain:0.2,wood:0.45};
  const H=new Float32Array(n*n);
  for(let l=0;l<N;l++){const k=LAYERS[l],f=defs[k],o=l*n*n*4;for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const c=f(x,y,i),p=o+i*4;A[p]=clamp01(c[0])*255;A[p+1]=clamp01(c[1])*255;A[p+2]=clamp01(c[2])*255;A[p+3]=clamp01(c[3])*255;H[i]=c[4]}
    const q=NS[k]*n/512;for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const p=o+i*4;const dx=(H[y*n+(x+1)%n]-H[y*n+(x+n-1)%n])*q,dy=(H[((y+1)%n)*n+x]-H[((y+n-1)%n)*n+x])*q,m=1/Math.sqrt(dx*dx+dy*dy+1);M[p]=(-dx*m*0.5+0.5)*255;M[p+1]=(-dy*m*0.5+0.5)*255;M[p+2]=clamp01(0.62+H[i]*0.5)*255;M[p+3]=clamp01(H[i])*255}
    yield}
  const mk=(d,srgb)=>{const t=new THREE.DataArrayTexture(d,n,n,N);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t};
  TEX={alb:mk(A,true),nrm:mk(M,false)};
}
// ---- shared uniforms ----
const U={
  uAlb:{value:null},uNrm:{value:null},uTime:{value:0},uNight:{value:0},uLit:{value:0},uWet:{value:0},uWind:{value:new THREE.Vector2(1,0.3)},
  uSun:{value:new THREE.Vector3(0.4,0.7,0.3)},uSunCol:{value:new THREE.Color(1,0.95,0.85)},uZen:{value:new THREE.Color(0.2,0.4,0.8)},uHor:{value:new THREE.Color(0.7,0.8,0.9)},uGlow:{value:new THREE.Color(1,0.6,0.3)},uGround:{value:new THREE.Color(0.2,0.2,0.18)},
  uFog:{value:0.0001},uCloud:{value:0.3},uStars:{value:0},uLampMap:{value:null},uPower:{value:new Float32Array(16).fill(1)},uSplat:{value:null},uIsland:{value:null},uHeight:{value:null},uFlash:{value:0},uSnowT:{value:0},uInside:{value:0},uHour:{value:12},uCrop:{value:0},
};
const GL_COMMON=/*glsl*/`
precision highp sampler2DArray;
uniform sampler2DArray uAlb,uNrm;uniform float uTime,uNight,uLit,uWet,uFog,uCloud,uStars,uFlash,uInside,uHour;uniform vec3 uSun,uSunCol,uZen,uHor,uGlow,uGround;uniform sampler2D uLampMap;uniform float uPower[16];uniform vec2 uWind;
float h11(float n){return fract(sin(n*12.9898)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1-3.3)*.15+vn(p*8.3+1.7)*.08;}
vec3 toLin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
vec3 skyBase(vec3 d){float y=clamp(d.y,0.,1.);float s=clamp(dot(d,uSun),0.,1.);
  float t=pow(1.-y,4.2);vec3 c=mix(uZen,uHor,t*.92+.03);
  float low=pow(1.-y,9.);c+=uGlow*(pow(s,5.)*.42*low+pow(s,28.)*.30+pow(s,240.)*.8*(1.-uCloud*.85));
  return c;}
vec3 skyHaze(vec3 d){d.y=max(d.y,0.02);return skyBase(normalize(d));}
vec3 aerial(vec3 col,vec3 wp){vec3 v=wp-cameraPosition;float l=length(v);float hf=exp(-max(0.,min(wp.y,cameraPosition.y))*.0035);float f=1.-exp(-pow(l*uFog*(.35+.65*hf)*1.25,1.15));return mix(col,skyHaze(v/max(l,.001)),clamp(f,0.,1.));}
vec4 lampAt(vec3 wp){return texture2D(uLampMap,(wp.xz+4096.)/8192.);}
`;
const GL_WORLD=/*glsl*/`
varying vec2 vUvM;varying vec3 vWP,vWN;flat varying vec4 vM,vW;
uniform float uLS[23];uniform sampler2D uMur;
vec3 gAlb;float gRough,gMetal,gAO,gSunK=1.;vec3 gEm;vec3 gNt;
void layerAt(float l,vec2 uv,out vec4 a,out vec4 n){a=texture(uAlb,vec3(uv,l));n=texture(uNrm,vec3(uv,l));a.rgb=toLin(a.rgb);}
// breaks up repetition with a second, larger, rotated copy
void layerMix(float l,vec2 m,out vec4 a,out vec4 n){vec2 uv=m/uLS[int(l)];layerAt(l,uv,a,n);}
struct Win{vec3 col;vec3 em;float rough,metal;};
vec3 roomRay(vec2 q,vec2 dim,float depth,vec3 d,float seed,float shop,float lit,out vec3 em){
  vec3 p=vec3(q*dim,0.);vec3 id=1./(abs(d)+1e-4);
  float tx=(d.x>0.?dim.x-p.x:p.x)*id.x,ty=(d.y>0.?dim.y-p.y:p.y)*id.y,tz=depth*id.z;float t=min(tz,min(tx,ty));vec3 h=p+d*t;h.z=abs(h.z);
  float a=h11(seed*3.1),b=h11(seed*7.7);vec3 wall=mix(vec3(.62,.56,.48),vec3(.50,.56,.58),a);wall=mix(wall,vec3(.66,.60,.42),step(.8,b));vec3 c;float fall=1.;
  if(t==tz){c=wall;vec2 r=h.xy/dim;
    if(shop>.5){float sh=step(.12,r.y)*step(r.y,.78);vec2 g=vec2(r.x*dim.x*3.2,r.y*dim.y*2.4);vec2 gi=floor(g),gf=fract(g);float it=h21(gi+seed);vec3 item=.5+.5*cos(6.28*(it*.7+h11(seed)*.5+vec3(0.,.12,.3)));item=mix(item,vec3(.72,.66,.56),.62)*(.55+.6*h21(gi+9.));float on=step(.08,gf.x)*step(gf.x,.9)*step(.12,gf.y)*step(gf.y,.35+.5*h21(gi+3.));c=mix(c,mix(vec3(.18,.13,.09),item,on),sh);}
    else{vec2 pc=vec2(.3+.4*a,.6);vec2 pd=abs(r-pc)/vec2(.16,.13);if(max(pd.x,pd.y)<1.)c=mix(vec3(.25,.2,.16),.45+.4*cos(6.28*(b+vec3(0.,.2,.4)+r.y)),step(max(pd.x,pd.y),.86));float so=step(r.y,.30)*step(abs(r.x-.5-.2*(b-.5)),.34);c=mix(c,mix(vec3(.30,.22,.18),vec3(.22,.28,.32),a),so);float dr=step(abs(r.x-.88),.09)*step(r.y,.74);c=mix(c,vec3(.36,.27,.2),dr*step(.5,b));}
  }else if(t==ty){c=d.y>0.?vec3(.78,.76,.72):mix(vec3(.32,.22,.14),vec3(.38,.36,.34),step(.5,a));if(d.y<0.&&shop<.5){vec2 rr=(h.xz-vec2(dim.x*.5,depth*.55))/vec2(dim.x*.3,depth*.26);if(max(abs(rr.x),abs(rr.y))<1.)c=mix(vec3(.4,.2,.17),vec3(.2,.27,.33),b);}
    if(d.y>0.&&shop>.5){float lp=step(abs(fract(h.x*.55)-.5),.12);c+=lp*3.*max(lit,.35);}}
  else c=wall*.86;
  fall=mix(1.,.30,clamp(h.z/depth,0.,1.));
  float lampd=length(h-vec3(dim.x*.5,dim.y*.86,depth*.5));float gl=1.15/(1.+lampd*lampd*.34);
  vec3 warm=mix(vec3(1.,.70,.40),vec3(.92,.95,1.),step(shop>.5?.25:.82,h11(seed*5.3)));
  em=c*warm*gl*lit*1.35;
  return c*fall*.11;}
Win windowAt(vec2 q,vec2 dim,float seed,vec3 V,float style,float shop,float dist){ // V: view direction in wall space, pointing into the building
  Win w;float power=uPower[int(clamp(dist,0.,15.))];
  float mullX=style==1.?.5:style==2.?.5:style==3.?.5:style==6.?.25:style==7.?1.:.5;
  vec2 e=min(q,1.-q)*dim;float fr=step(min(e.x,e.y),shop>.5?.05:.055);
  float mx=abs(fract(q.x/mullX+.5)-.5)*mullX*dim.x;if(style!=7.&&q.x>.06&&q.x<.94)fr=max(fr,step(mx,.022));
  if(style==1.||style==4.||style==5.)fr=max(fr,step(abs(q.y-.52)*dim.y,.028));
  if(shop>.5)fr=max(fr,step(abs(q.y-.80)*dim.y,.03));
  float r1=h11(seed*1.7+.3),r2=h11(seed*2.9+.7);
  float evening=uLit*(shop>.5?1.25:1.);float lit=step(r1,evening)*power*uNight+ (shop>.5?.62*power*(1.-uNight):0.);
  vec3 em;vec3 room=roomRay(q,dim+vec2(shop>.5?0.:.9,.7),shop>.5?6.5:4.2,V,seed,shop,lit,em);
  if(shop>.5){ // a display just behind the glass: shelves of goods, clothes, plants or boxes, different in every shop
    vec3 dv=V/max(V.z,.12);vec2 dq=q*dim+dv.xy*.55;float th=floor(h11(seed*8.3)*5.);float base=dim.y*.10;vec3 dc=vec3(0.);float on=0.;
    if(dq.y<base&&dq.x>0.&&dq.x<dim.x){dc=mix(vec3(.42,.28,.16),vec3(.75,.72,.66),h11(seed*2.2));on=1.;}
    else if(dq.x>.05&&dq.x<dim.x-.05){float cw=th==1.?.62:th==3.?.5:.34;float ci=floor(dq.x/cw),cx=fract(dq.x/cw)-.5;float h1=h11(ci*7.1+seed),h2=h11(ci*3.7+seed*2.);vec3 ic=.58+.27*cos(6.28*(h1*.8+h11(seed*4.)+vec3(0.,.33,.67)));float yy=dq.y-base;
      if(th==1.){float ax=abs(cx)*cw;vec3 i2=.5+.42*cos(6.28*(h2+vec3(0.,.33,.67)));bool in1=false;if(yy<.05)in1=ax<.13;else if(yy<.62){in1=h1>.45?(yy>.22?ax<mix(.25,.11,smoothstep(.22,.64,yy)):ax<.014):(yy>.40?ax<mix(.165,.12,smoothstep(.40,.64,yy)):ax<.014);}else if(yy<1.18){float sx=mix(.105,.165,smoothstep(.72,1.12,yy));in1=ax<sx;}else if(yy<1.27)in1=ax<.045+.10*smoothstep(1.22,1.18,yy);else in1=yy<1.31&&ax<.035;if(in1){dc=yy>1.2?vec3(.80,.74,.68):yy<.22?vec3(.30,.20,.12):yy<.62?(h1>.45?i2*.75:ic*.8):ic*.85;dc*=.72+.28*smoothstep(.24,.0,ax)+.12*sin(dq.x*60.);on=1.;}}
      else if(th==2.){float r0=length(vec2(cx*cw,yy-.34-h2*.3))-(.13+.06*sin(atan(yy-.34-h2*.3,cx)*7.+h1*9.));if(r0<0.){dc=mix(vec3(.14,.34,.10),ic,step(.55,h21(floor(dq*19.))));on=1.;}if(yy<.24&&abs(cx)*cw<.09+yy*.12){dc=vec3(.72,.34,.18);on=1.;}}
      else if(th==3.){float hh=.25+.55*h2;if(yy<hh&&abs(cx)*cw<.21){dc=ic;if(abs(cx)*cw<.02||abs(yy-hh*.5)<.02)dc=vec3(.95,.9,.75);on=1.;}}
      else{float sy=fract(yy/.42),si=floor(yy/.42);float h3=h11(ci*5.3+si*11.+seed);vec3 jc=.56+.28*cos(6.28*(h3+h11(seed*6.)+vec3(0.,.3,.6)));if(yy<1.5){if(sy<.05){dc=vec3(.62,.50,.36);on=1.;}else if(sy<.25+.55*h3&&abs(cx)*cw<.13){dc=jc*(.8+.3*step(.5,fract(sy*6.)));on=1.;}}}
      dc*=.75+.35*smoothstep(.5,-.1,abs(cx));}
    if(on>.5){float dl=.16*(1.-uNight);dc*=dc;room=dc*dl;em=dc*vec3(1.,.86,.68)*lit*.36;}}
  // curtains and blinds
  if(shop<.5){float cw=r2<.55?.10+.32*h11(seed*9.1):0.;float cu=step(q.x,cw)+step(1.-cw,q.x);if(r2>.80&&r2<.93)cu=step(1.-.25-.65*h11(seed*4.4),q.y);if(cu>.5){float fold=.78+.22*sin(q.x*dim.x*46.);vec3 cc=mix(vec3(.75,.71,.64),.45+.3*cos(6.28*(h11(seed*6.6)+vec3(0.,.25,.5))),.35)*fold;room=cc*.20*(1.-uNight*.9);em=cc*vec3(1.,.72,.44)*lit*.34;}}
  float fz=pow(1.-clamp(V.z,0.,1.),3.);w.col=mix(vec3(.045,.055,.06),vec3(.34,.38,.40),fz)*(shop>.5?.75:1.);w.rough=.05;w.metal=.92;w.em=em+room*(1.-uNight*.94)*(uSunCol*1.5+.5)*(shop>.5?1.75:1.9)*(1.-fz*.8);
  vec3 frc=h11(floor(seed/7.)*3.3)>.45?vec3(.80,.79,.76):vec3(.10,.11,.12);
  if(style==7.)frc=vec3(.16,.17,.18);
  w.col=mix(w.col,frc,fr);w.metal*=1.-fr;w.rough=mix(w.rough,.5,fr);w.em*=1.-fr;
  return w;}
vec3 wallSpaceV(){vec3 N=normalize(vWN);vec3 T=normalize(cross(vec3(0,1,0),N));vec3 d=normalize(vWP-cameraPosition);return vec3(dot(d,T),d.y,abs(dot(d,N)));}
void surface(inout vec4 diffuse){
  float layer=floor(vM.x+.5),kind=floor(vM.y+.5),seed=vM.z,dist=vM.w;vec4 a,n;vec3 tint=diffuse.rgb;gEm=vec3(0.);gMetal=0.;gAO=1.;gNt=vec3(0,0,1);
  float up=vWN.y;vec4 lm=lampAt(vWP);float hg=vWP.y-lm.g;float fw=length(fwidth(vUvM));
  if(kind<.5||kind==8.||kind==10.||kind==9.){
    layerMix(layer,vUvM,a,n);gAlb=a.rgb*tint;gRough=a.a;gNt=n.xyz*2.-1.;gNt.z=sqrt(max(.05,1.-dot(gNt.xy,gNt.xy)));gAO=n.z;
    float big=fb(vWP.xz*.045+vWP.y*.06)*.55+fb(vWP.zx*.31)*.45;if(kind!=10.)gAlb*=.80+.40*big;
    if(layer==15.||layer==6.)gMetal=layer==6.?.35:.12;
    if(kind==8.){ // road markings, uv = metres across from the centre, metres along
      float x=vUvM.x,y=vUvM.y,hw=vW.x*.1,t=vW.y,ax=abs(x);float aa=max(fwidth(x),.004);float wear=smoothstep(.22,.55,fb(vUvM*2.6))*.75+.25;float ln=0.;
      #define LN(c,w) (1.-smoothstep((w)*.5-aa*.5,(w)*.5+aa*.5,abs(ax-(c))))
      float dash=step(fract(y/6.),.5),dash2=step(fract(y/9.),.33);
      if(t==0.){ln=max(LN(hw-.35,.16),max(LN(hw-4.05,.12)*dash2,0.));ln=max(ln,LN(.75,.14));}
      else if(t==1.){ln=max(LN(.12,.10),LN(3.25,.10)*dash);ln=max(ln,LN(hw-.28,.10)*.8);}
      else if(t==2.){ln=LN(0.,.12)*dash;ln=max(ln,LN(hw-2.05,.08)*step(fract(y/3.),.5)*.0);}
      else if(t==3.){ln=max(LN(0.,.10)*dash2,LN(hw-.22,.09));}
      float seg=vW.z*4.;float en=vUvM.y; // stop bars are separate geometry
      gAlb=mix(gAlb,vec3(.62,.61,.56),ln*wear*.9);gRough=mix(gRough,.6,ln*.6);
      float tr=exp(-pow((ax-(t==0.?5.:t==1.?3.4:1.9)-.75)*2.6,2.))+exp(-pow((ax-(t==0.?5.:t==1.?3.4:1.9)+.75)*2.6,2.));gAlb*=1.-.13*min(tr,1.);
      float oil=smoothstep(.62,.8,fb(vUvM*vec2(.9,.22)+3.))*exp(-pow(ax-(t==2.?1.9:3.4),2.)*1.4);gAlb*=1.-.35*oil;
      if(t==4.){float gr=exp(-pow((ax-.95)*2.2,2.));gAlb=mix(gAlb,gAlb*vec3(.7,.95,.55),(1.-gr)*.35);}
    }else if(up<.5&&kind<.5){float dirt=smoothstep(1.4,0.,hg+(fb(vUvM*1.3)-.5)*1.4);gAlb*=mix(vec3(1.),vec3(.58,.54,.48),dirt*.65);float st=smoothstep(.52,.85,vn(vec2(vUvM.x*3.1,vUvM.y*.16)));gAlb*=1.-.16*st;gAO*=mix(.62,1.,smoothstep(0.,1.7,hg));}
    if(kind==10.){gAO*=.10;if(abs(vWN.y)<.6)gSunK=smoothstep(.16,.42,dot(normalize(vWN),uSun));}
  }else if(kind==4.||kind==5.){ // whole wall with a window grid. uv counts bays and storeys
    vec2 dim=vec2(vW.x,vW.y)*.05;float st=vW.z;vec2 cell=floor(vUvM),f=fract(vUvM);vec3 V=wallSpaceV();
    vec2 m=vUvM*dim;layerMix(layer,m,a,n);vec3 wall=a.rgb*tint;float wr=a.a;vec3 nt=n.xyz*2.-1.;nt.z=sqrt(max(.05,1.-dot(nt.xy,nt.xy)));
    float big=fb(vWP.xz*.045+vWP.y*.06);wall*=.84+.32*big;float str=smoothstep(.5,.85,vn(vec2(m.x*2.6,m.y*.12)));wall*=1.-.17*str;
    vec4 rc=st==1.?vec4(.28,.28,.72,.82):st==2.?vec4(.18,.30,.82,.84):st==3.?vec4(.26,.18,.74,.86):st==4.?vec4(.29,.31,.71,.80):st==5.?vec4(.25,.22,.75,.82):st==6.?vec4(.06,.62,.94,.84):st==7.?vec4(0.,.0,1.,.80):vec4(2.);
    float s2=h21(cell+seed*.37)*251.;vec2 q=(f-rc.xy)/(rc.zw-rc.xy);bool in_=q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.;
    float lodk=smoothstep(.35,1.1,max(fwidth(vUvM.x),fwidth(vUvM.y)));
    vec3 col=wall;float rg=wr;vec3 em=vec3(0.);
    if(st==7.){vec3 sp=tint*.34;col=sp;rg=.25;nt=vec3(0,0,1);}
    if(in_){Win w=windowAt(q,(rc.zw-rc.xy)*dim,s2,V,st,0.,dist);col=w.col;rg=w.rough;em=w.em;nt=vec3((h11(s2)-.5)*.03,(h11(s2+4.)-.5)*.03,1.);gMetal=w.metal;
      vec2 e=q*(rc.zw-rc.xy)*dim;if(st!=7.){float sh=smoothstep(.0,.16,(1.-q.y)*(rc.w-rc.y)*dim.y);em*=.4+.6*sh;}}
    else if(st!=7.&&st>0.){vec2 dd=(vec2(f.x,f.y)-vec2(clamp(f.x,rc.x,rc.z),rc.y))*dim;if(dd.y<0.&&dd.y>-.10&&f.x>rc.x-.03&&f.x<rc.z+.03)col=mix(col,vec3(.55,.53,.5),.7);else if(dd.y<-.1&&dd.y>-.55&&f.x>rc.x-.02&&f.x<rc.z+.02)col*=.86;
      float lt=(f.y-rc.w)*dim.y;if(lt>0.&&lt<.16&&f.x>rc.x-.02&&f.x<rc.z+.02&&layer!=4.)col=mix(col,vec3(.5,.47,.42),.45);}
    if(st>0.){float cov=(rc.z-rc.x)*(rc.w-rc.y);vec3 avg=mix(wall,vec3(.10,.11,.12),cov);if(st==7.)avg=mix(tint*.45,vec3(.22,.25,.27),.5);gMetal=mix(gMetal,st==7.?.8:cov*.4,lodk);vec3 aem=vec3(1.,.74,.45)*.20*cov*uNight*clamp(uLit,0.,1.)*uPower[int(clamp(dist,0.,15.))];col=mix(col,avg,lodk);em=mix(em,aem*step(.35,h21(floor(cell*.5)+seed)),lodk);rg=mix(rg,mix(wr,.12,cov*1.2),lodk);nt=mix(nt,vec3(0,0,1),lodk);}
    gAlb=col;gRough=rg;gEm=em;gNt=nt;gAO=mix(.66,1.,smoothstep(0.,2.4,hg));
  }else if(kind==1.||kind==2.){
    vec2 dim=vec2(vW.x,vW.y)*.05;Win w=windowAt(vUvM,dim,seed+floor(vWP.y)*1.7,wallSpaceV(),vW.z,kind==2.?1.:0.,dist);gAlb=w.col;gRough=w.rough;gEm=w.em;gMetal=w.metal;gNt=vec3((h11(seed)-.5)*.02,0.,1.);
    float sh=smoothstep(0.,.22,(1.-vUvM.y)*dim.y);gEm*=.45+.55*sh;
  }else if(kind==3.){ // lamps and lit things. vW.x: 0 night only, 1 always
    float pw=uPower[int(clamp(dist,0.,15.))];gAlb=tint*.6;gRough=.4;gEm=tint*(vW.x>.5?1.:uNight)*pw*(vW.y*.1);
  }else if(kind==6.){vec4 s=texture2D(uSigns,vUvM);if(s.a<.4)discard;gAlb=toLin(s.rgb);gRough=.45;gEm=gAlb*vW.x*.1*uNight*uPower[int(clamp(dist,0.,15.))];gAlb*=tint;}
  else if(kind==7.){vec4 s=texture2D(uMur,vUvM);if(s.a<.35)discard;vec3 pc=toLin(s.rgb);if(vW.z>.5){gAlb=pc;gRough=.72;}else{ // paint on a real wall: the bricks show through and it flakes at the edges
      vec3 N=normalize(vWN);vec2 mm=vec2(dot(vWP,normalize(cross(vec3(0,1,0),N))),vWP.y);layerMix(layer,mm,a,n);float lum=dot(a.rgb,vec3(.3,.55,.15));float wear=fb(mm*1.7)+.35*fb(mm*7.);gAlb=pc*mix(.72,1.25,clamp(lum*1.35,0.,1.))*(.92+.16*fb(mm*.6));gAlb=mix(gAlb,a.rgb*vec3(.62,.58,.54),smoothstep(.93,1.02,wear)*.8);gRough=.82;gNt=n.xyz*2.-1.;gNt.z=sqrt(max(.05,1.-dot(gNt.xy,gNt.xy)));gNt.xy*=.8;gAO=n.z;}gAlb*=tint;}
  else{gAlb=tint;gRough=.6;}
  if(kind!=10.){
    vec3 lampc=vec3(1.,.73,.46);float hf=smoothstep(9.,0.,hg)*(up<.4?.75:1.);gEm+=gAlb*lampc*lm.r*uNight*hf*3.1;
    if(uWet>.01){float puddle=up>.8&&(layer<3.)?smoothstep(.50,.66,fb(vWP.xz*.42)+.10*uWet):0.;float k=uWet*(up>.3?1.:.45);gAlb*=mix(1.,.62,k*step(2.,20.-layer));gRough=mix(gRough,gRough*.46,k);gRough=mix(gRough,.05,puddle*uWet);gNt=normalize(mix(gNt,vec3(0,0,1),puddle*uWet*.92));}
  }
  diffuse.rgb=gAlb;}
vec3 worldNormal(vec3 geo){vec3 N=normalize(vWN)*(gl_FrontFacing?1.:-1.);vec3 T,B;if(abs(N.y)>.7){T=vec3(1,0,0);B=vec3(0,0,1);}else{T=normalize(cross(vec3(0,1,0),N));B=cross(N,T);}
  float fade=1.;return normalize((viewMatrix*vec4(normalize(T*gNt.x*fade+B*gNt.y*fade+N*gNt.z),0.)).xyz);}
`;
let csm=null;const LITMATS=[];
// adds the sun cascades, shared uniforms and aerial haze to a standard material
function lit(mat,o={}){
  if(csm)csm.setupMaterial(mat);const base=mat.onBeforeCompile;
  mat.onBeforeCompile=(s,r)=>{base&&base.call(mat,s,r);Object.assign(s.uniforms,U,o.uniforms||{});
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GL_COMMON+(o.fragHead||'')).replace('#include <fog_fragment>',(o.preFog||'')+'gl_FragColor.rgb=aerial(gl_FragColor.rgb,vWP);').replace('#include <tonemapping_fragment>',(o.end||''));
    if(!/varying vec3 vWP/.test(o.fragHead||''))s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;');
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(o.vertHead||'')+(/varying vec3 vWP/.test(o.vertHead||'')?'':'\nvarying vec3 vWP;'));
    if(o.vert)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+o.vert);
    if(o.vertNormal)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+o.vertNormal);
    if(!o.ownWP)s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wpq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpq=instanceMatrix*wpq;\n#endif\nvWP=(modelMatrix*wpq).xyz;');
    if(o.sunK)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',sunLights);for(const [k,v] of Object.entries(o.replace||{}))s.fragmentShader=s.fragmentShader.replace(k,v);
    for(const [k,v] of Object.entries(o.replaceV||{}))s.vertexShader=s.vertexShader.replace(k,v);
    if(o.tone===undefined&&R.directTone)s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor.rgb=toneAll(gl_FragColor.rgb);\n').replace('#include <common>','#include <common>\n'+GL_TONE);
  };
  mat.customProgramCacheKey=()=>(o.key||'lit')+(R.directTone?'T':'');mat.fog=true;LITMATS.push(mat);return mat}
const GL_TONE=/*glsl*/`
uniform float uExpo;
vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
vec3 toneAll(vec3 c){c*=uExpo/.6;c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=rrt(c);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;c=clamp(c,0.,1.);
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.09);c=mix(c,c*vec3(1.02,1.0,.97),smoothstep(.4,1.,l));c+=vec3(-.002,.0,.004)*(1.-l);
 return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
`;
U.uExpo={value:1};U.uSigns={value:null};U.uMur={value:null};U.uLS={value:LAYERS.map(k=>LSIZE[k])};
let MAT={};
const sunLights=()=>THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\( directionalShadowMap\[ i \]/g,'gSunK*getShadow( directionalShadowMap[ i ]');
const WORLD_OPTS={key:'world',sunK:1,
  vertHead:'attribute vec4 aM,aW;varying vec2 vUvM;varying vec3 vWP,vWN;flat varying vec4 vM,vW;',
  vert:'vUvM=uv;vM=aM;vW=aW;vec3 wnq=normal;\n#ifdef USE_INSTANCING\nwnq=mat3(instanceMatrix)*wnq;\n#endif\nvWN=normalize(mat3(modelMatrix)*wnq);',
  fragHead:'uniform sampler2D uSigns;\n'+GL_WORLD,
  replace:{
    '#include <map_fragment>':'','#include <color_fragment>':'#include <color_fragment>\nsurface(diffuseColor);',
    '#include <roughnessmap_fragment>':'float roughnessFactor=clamp(gRough,.04,1.);','#include <metalnessmap_fragment>':'float metalnessFactor=gMetal;',
    '#include <normal_fragment_maps>':'normal=worldNormal(normal);','#include <emissivemap_fragment>':'totalEmissiveRadiance+=gEm;',
    '#include <aomap_fragment>':'reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=mix(1.,gAO,.6);if(vM.y==10.){reflectedLight.indirectSpecular*=.3;reflectedLight.indirectDiffuse+=gAlb*mix(vec3(.30,.27,.23),vec3(.34,.30,.24),uNight)*uPower[int(clamp(vM.w,0.,15.))];}',
  }};
function makeWorldMaterial(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,...o});return lit(m,WORLD_OPTS)}

// ---- geometry builder shared by everything static ----
class GB{
  constructor(n=4096){this.cap=n;this.n=0;this.ni=0;this.p=new Float32Array(n*3);this.nr=new Int8Array(n*4);this.uv=new Float32Array(n*2);this.c=new Uint8Array(n*4);this.m=new Uint8Array(n*4);this.w=new Uint8Array(n*4);this.i=new Uint32Array(n*2);
    this.col=[255,255,255];this.lay=0;this.kind=0;this.seed=0;this.dist=15;this.wx=0;this.wy=0;this.wz=0;this.ox=0;this.oy=0;this.oz=0;this.cs=1;this.sn=0;this.stack=[]}
  grow(v,i){if(this.n+v>this.cap){this.cap=Math.max(this.cap*2,this.n+v);for(const k of['p','nr','uv','c','m','w']){const a=this[k],s=a.length/ (this._oc||a.length)|0;const per=k==='p'?3:k==='uv'?2:4;const b=new a.constructor(this.cap*per);b.set(a);this[k]=b}}if(this.ni+i>this.i.length){const b=new Uint32Array(Math.max(this.i.length*2,this.ni+i));b.set(this.i);this.i=b}}
  at(x,y,z,rot=0){this.ox=x;this.oy=y;this.oz=z;this.cs=Math.cos(rot);this.sn=Math.sin(rot);return this}
  mat(layer,col='#ffffff',kind=0,seed=0,wx=0,wy=0,wz=0){this.lay=typeof layer==='string'?LY[layer]:layer;this.kind=kind;this.seed=seed&255;this.wx=clamp(wx,0,255);this.wy=clamp(wy,0,255);this.wz=wz;const c=typeof col==='string'?hexRgb(col):col;this.col=c;return this}
  v(x,y,z,nx,ny,nz,u,v){const k=this.n++;const X=x*this.cs+z*this.sn,Z=-x*this.sn+z*this.cs;this.p[k*3]=X+this.ox;this.p[k*3+1]=y+this.oy;this.p[k*3+2]=Z+this.oz;const NX=nx*this.cs+nz*this.sn,NZ=-nx*this.sn+nz*this.cs;this.nr[k*4]=NX*127;this.nr[k*4+1]=ny*127;this.nr[k*4+2]=NZ*127;this.uv[k*2]=u;this.uv[k*2+1]=v;const c=this.col;this.c[k*4]=c[0];this.c[k*4+1]=c[1];this.c[k*4+2]=c[2];this.c[k*4+3]=255;this.m[k*4]=this.lay;this.m[k*4+1]=this.kind;this.m[k*4+2]=this.seed;this.m[k*4+3]=this.dist;this.w[k*4]=this.wx;this.w[k*4+1]=this.wy;this.w[k*4+2]=this.wz;return k}
  tri(a,b,c){this.i[this.ni++]=a;this.i[this.ni++]=b;this.i[this.ni++]=c}
  // four corners anticlockwise seen from the front
  quad(a,b,c,d,uv,n){this.grow(4,6);if(!n){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const l=Math.hypot(...n)||1;n=[n[0]/l,n[1]/l,n[2]/l]}
    const q=uv||autoUV(a,b,c,d,n);const i=this.v(a[0],a[1],a[2],n[0],n[1],n[2],q[0],q[1]);this.v(b[0],b[1],b[2],n[0],n[1],n[2],q[2],q[3]);this.v(c[0],c[1],c[2],n[0],n[1],n[2],q[4],q[5]);this.v(d[0],d[1],d[2],n[0],n[1],n[2],q[6],q[7]);this.tri(i,i+1,i+2);this.tri(i,i+2,i+3)}
  tri3(a,b,c,n){this.grow(3,3);if(!n){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const l=Math.hypot(...n)||1;n=[n[0]/l,n[1]/l,n[2]/l]}const q=autoUV(a,b,c,c,n);const i=this.v(...a,...n,q[0],q[1]);this.v(...b,...n,q[2],q[3]);this.v(...c,...n,q[4],q[5]);this.tri(i,i+1,i+2)}
  box(x0,y0,z0,x1,y1,z1,skip=''){const A=[x0,y0,z1],B=[x1,y0,z1],C=[x1,y1,z1],D=[x0,y1,z1],E=[x0,y0,z0],F=[x1,y0,z0],G=[x1,y1,z0],H=[x0,y1,z0];
    if(!skip.includes('f'))this.quad(A,B,C,D);if(!skip.includes('b'))this.quad(F,E,H,G);if(!skip.includes('r'))this.quad(B,F,G,C);if(!skip.includes('l'))this.quad(E,A,D,H);if(!skip.includes('t'))this.quad(D,C,G,H);if(!skip.includes('d'))this.quad(E,F,B,A);return this}
  // box between two points, for rails, struts and cables
  beam(a,b,w,h=w){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1,f=[dx/l,dy/l,dz/l];let r=Math.abs(f[1])>0.95?[1,0,0]:[f[2],0,-f[0]];const rl=Math.hypot(...r);r=r.map(v=>v/rl*w/2);const u=[f[1]*r[2]-f[2]*r[1],f[2]*r[0]-f[0]*r[2],f[0]*r[1]-f[1]*r[0]].map(v=>v/(w/2)*h/2);
    const P=(p,i,j)=>[p[0]+r[0]*i+u[0]*j,p[1]+r[1]*i+u[1]*j,p[2]+r[2]*i+u[2]*j];const s=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let k=0;k<4;k++){const p=s[k],q=s[(k+1)%4];this.quad(P(b,...p),P(b,...q),P(a,...q),P(a,...p))}this.quad(P(a,1,-1),P(a,-1,-1),P(a,-1,1),P(a,1,1));this.quad(P(b,-1,-1),P(b,1,-1),P(b,1,1),P(b,-1,1));return this}
  // lathe: profile is [radius,y] from bottom to top
  lathe(x,z,prof,seg=12,capTop=true){const m=prof.length;this.grow((seg+1)*m+seg+2,seg*m*6);const i0=this.n;for(let j=0;j<m;j++){const p=prof[j],a=prof[Math.max(0,j-1)],b=prof[Math.min(m-1,j+1)];let nr=b[1]-a[1],ny=a[0]-b[0];const l=Math.hypot(nr,ny)||1;nr/=l;ny/=l;for(let s=0;s<=seg;s++){const t=s/seg*TAU,c=Math.cos(t),q=Math.sin(t);this.v(x+c*p[0],p[1],z+q*p[0],c*nr,ny,q*nr,s/seg*TAU*Math.max(p[0],0.15),p[1])}}
    for(let j=0;j<m-1;j++)for(let s=0;s<seg;s++){const a=i0+j*(seg+1)+s,b=a+1,c=a+seg+1,d=c+1;this.tri(a,c,b);this.tri(b,c,d)}
    if(capTop&&prof[m-1][0]>0.001){const p=prof[m-1],k=this.v(x,p[1],z,0,1,0,x,z);const e=this.n;for(let s=0;s<=seg;s++){const t=s/seg*TAU;this.grow(1,3);this.v(x+Math.cos(t)*p[0],p[1],z+Math.sin(t)*p[0],0,1,0,x+Math.cos(t)*p[0],z+Math.sin(t)*p[0])}for(let s=0;s<seg;s++){this.grow(0,3);this.tri(k,e+s+1,e+s)}}return this}
  tube(a,b,r,seg=8,r2=r){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1,f=[dx/l,dy/l,dz/l];const t=Math.abs(f[1])>0.9?[1,0,0]:[0,1,0];let u=[f[1]*t[2]-f[2]*t[1],f[2]*t[0]-f[0]*t[2],f[0]*t[1]-f[1]*t[0]];const ul=Math.hypot(...u);u=u.map(v=>v/ul);const w=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];this.grow((seg+1)*2,seg*6);const i0=this.n;for(const [p,q,v] of[[a,r,0],[b,r2,l]])for(let s=0;s<=seg;s++){const h=s/seg*TAU,c=Math.cos(h),d=Math.sin(h),n=[u[0]*c+w[0]*d,u[1]*c+w[1]*d,u[2]*c+w[2]*d];this.v(p[0]+n[0]*q,p[1]+n[1]*q,p[2]+n[2]*q,...n,h*r,v)}for(let s=0;s<seg;s++){const p=i0+s,q=p+seg+1;this.tri(p,p+1,q);this.tri(p+1,q+1,q)}return this}
  geo(){const g=new THREE.BufferGeometry(),n=this.n;g.setAttribute('position',new THREE.BufferAttribute(this.p.slice(0,n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(this.nr.slice(0,n*4),4,true));g.setAttribute('uv',new THREE.BufferAttribute(this.uv.slice(0,n*2),2));g.setAttribute('color',new THREE.BufferAttribute(this.c.slice(0,n*4),4,true));g.setAttribute('aM',new THREE.BufferAttribute(this.m.slice(0,n*4),4));g.setAttribute('aW',new THREE.BufferAttribute(this.w.slice(0,n*4),4));g.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(this.i.subarray(0,this.ni)):this.i.slice(0,this.ni),1));return g}
  reset(){this.n=this.ni=0;this.at(0,0,0,0);return this}
}
function autoUV(a,b,c,d,n){if(Math.abs(n[1])>0.7)return[a[0],a[2],b[0],b[2],c[0],c[2],d[0],d[2]];const l=Math.hypot(n[0],n[2])||1,tx=n[2]/l,tz=-n[0]/l;const f=p=>p[0]*tx+p[2]*tz;const s=1/Math.max(0.35,Math.sqrt(1-n[1]*n[1]));return[f(a),a[1]*s,f(b),b[1]*s,f(c),c[1]*s,f(d),d[1]*s]}
const _hex=new Map();function hexRgb(h){let c=_hex.get(h);if(!c){const v=parseInt(h.slice(1),16);const L=x=>{x/=255;return Math.round(255*Math.pow(x,2.2)**(1/1))};c=[v>>16&255,v>>8&255,v&255];const gy=c[0]*0.3+c[1]*0.55+c[2]*0.15,sat=Math.max(...c)-Math.min(...c),ds=sat>45?0.07:0.0;c=c.map(q=>L(clamp(lerp(q,gy,ds),0,255)));_hex.set(h,c)}return c}

// ---- sign and decal atlas, drawn on a canvas ----
const SIGNS={};let signPlates=[];
const SHOPN=['Maple & Rye','Tolland Books','Harbour Bakes','Finch Hardware','The Copper Kettle','Brightwater','Osprey Outdoors','Larch & Co','Penny Row Grocer','Saltbox','Ferrow Dental','Moss Lane Florist','Quill Stationers','Gannet Fish Bar','Tideline Cafe','Eastgate Minimart','Northbank Pharmacy','Lantern Noodles','Bramble Deli','Kiln Pottery','Second Page','Redwing Bikes','The Anchor Rest','Pebble Shoes','Orchard Foods','Wick Laundry','Corner Larder','Juniper Hair','Beacon Phones','Slate Records','Marlow Tailors','Puffin Toys','Cedar Optics','Old Mill Bread','Fernway Vets','Compass Travel','Harrow Kebab','Blue Door Bar','Tern Antiques','Kestrel Mutual'];
function buildSigns(){const C=document.createElement('canvas');C.width=C.height=2048;const g=C.getContext('2d');g.clearRect(0,0,2048,2048);
  const put=(k,x,y,w,h)=>{SIGNS[k]=[x/2048,1-(y+h)/2048,(x+w)/2048,1-y/2048]};const F='"Segoe UI","Helvetica Neue",Arial,sans-serif';
  const pal=[['#1d3b33','#efe6d0'],['#7a2b25','#f3e6d2'],['#20324a','#f0ead9'],['#e9e2d0','#2b2b2b'],['#3a3a38','#e8c98a'],['#5a3b52','#f2e6ee'],['#2f5a63','#f4efe2'],['#c79a4a','#2a2018'],['#f2f0ea','#8a2f2a'],['#4a5a2f','#f1ecd8']];
  SHOPN.forEach((n,i)=>{const x=(i%4)*512,y=Math.floor(i/4)*76;const p=pal[i%pal.length];g.fillStyle=p[0];g.fillRect(x,y,512,76);g.strokeStyle=p[1];g.globalAlpha=0.35;g.strokeRect(x+6,y+6,500,64);g.globalAlpha=1;g.fillStyle=p[1];g.textAlign='center';g.textBaseline='middle';g.font=(i%3===0?'italic 600 ':'700 ')+'40px '+(i%2?'Georgia,serif':F);g.fillText(n,x+256,y+40,470);for(let k=0;k<50;k++){g.fillStyle='rgba(0,0,0,'+Math.random()*0.10+')';g.fillRect(x+Math.random()*512,y+Math.random()*76,Math.random()*30,2)}put('shop'+i,x,y,512,76)});
  let y=780;const big=(k,t,bg,fg,w=512,h=80,font='700 44px '+F)=>{if(big.x+w>2048){big.x=0;y+=big.h+2}g.fillStyle=bg;g.fillRect(big.x,y,w,h);g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(t,big.x+w/2,y+h/2+2,w-24);put(k,big.x,y,w,h);big.x+=w;big.h=h};big.x=0;big.h=80;
  big('hq','KESTREL ISLAND POLICE','#17325c','#ffffff',1024,96,'700 62px '+F);big('st1','POLICE','#17325c','#ffffff');big('hospital','KESTREL GENERAL HOSPITAL','#1c6a73','#ffffff',1024,96,'700 56px '+F);big('clinic','CLINIC','#1c6a73','#ffffff');big('fire','FIRE AND RESCUE','#8c2620','#ffffff');big('bank','FIRST KESTREL BANK','#24312c','#dcc890');big('school','SCHOOL','#35506b','#ffffff');big('hotel1','PROMENADE HOTEL','#f3efe6','#30414f');big('hotel2','THE SANDPIPER','#24414d','#efe6cf');big('hotel3','HARBOUR LIGHTS HOTEL','#40332b','#eecf96');big('market','MARKET HALL','#5a2a22','#f1e4c9');big('meridian','MERIDIAN','#10161a','#dfe8ea');big('council','COUNCIL HOUSE','#4a463c','#efe9d9');big('courthouse','ISLAND COURT','#4a463c','#efe9d9');big('terminal','LARKSPUR AIRPORT','#1c3644','#ffffff',1024,96,'700 60px '+F);big('ferry','FERRY TERMINAL','#1c3644','#ffffff');big('power','COPPER ROW POWER','#3b2a22','#e8c89a');big('plant','TERN FOODS','#e8e4da','#2d5a46');big('factory','HALYARD WORKS','#d9d5ca','#7a3327');big('port','KESTREL CONTAINER PORT','#1d3a52','#f0f0ea');big('motel','SKYLARK MOTEL','#7a2f2a','#f7ead0');
  y+=100;big.x=0;
  // livery and small marks
  g.fillStyle='#f3f5f6';g.fillRect(0,y,512,128);g.fillStyle='#12305e';g.font='800 74px '+F;g.textAlign='center';g.fillText('POLICE',256,y+68);put('polside',0,y,512,128);
  g.clearRect(512,y,256,256);crest(g,640,y+128,110);put('crest',512,y,256,256);
  g.fillStyle='#12305e';g.fillRect(768,y,512,96);g.fillStyle='#fff';g.font='800 72px '+F;g.fillText('POLICE',1024,y+52);put('polroof',768,y,512,96);
  const road=(k,x,draw)=>{g.save();g.translate(x+64,y+64);draw();g.restore();put(k,x,y,128,128)};
  road('speed30',1280,()=>disc(g,'30'));road('speed50',1408,()=>disc(g,'50'));road('speed110',1536,()=>disc(g,'110'));
  road('giveway',1664,()=>{g.beginPath();g.moveTo(-56,-46);g.lineTo(56,-46);g.lineTo(0,54);g.closePath();g.fillStyle='#fff';g.fill();g.lineWidth=13;g.strokeStyle='#b5251e';g.stroke()});
  road('bus',1792,()=>{g.fillStyle='#1c4f7c';g.fillRect(-54,-54,108,108);g.fillStyle='#fff';g.font='800 46px '+F;g.fillText('BUS',0,4)});
  road('parking',1920,()=>{g.fillStyle='#1c4f7c';g.fillRect(-54,-54,108,108);g.fillStyle='#fff';g.font='800 80px '+F;g.fillText('P',0,6)});
  y+=262;
  signPlates=[];for(let i=0;i<48;i++){const x=(i%12)*168,yy=y+Math.floor(i/12)*44;g.fillStyle='#f2f1ea';g.fillRect(x+2,yy+2,162,38);g.fillStyle='#1c2b45';g.fillRect(x+2,yy+2,16,38);g.fillStyle='#14161a';g.font='700 30px "Consolas","Courier New",monospace';const t=plateFor(i);g.fillText(t,x+92,yy+23,138);put('plate'+i,x+2,yy+2,162,38);signPlates.push(t)}
  y+=180;big.x=0;big('taxi','TAXI','#e9b93a','#1c1c1c',256,64,'800 44px '+F);big('ambulance','AMBULANCE','#e6d23c','#1f5a3c',512,80,'800 54px '+F);big('firetruck','FIRE','#f0e9dc','#8c1f1a',512,80,'800 60px '+F);big('busnum','4  HARBOUR','#14181a','#f0b64a',512,80,'700 50px '+F);
  y+=84;big.x=0;for(let i=0;i<4;i++)big('poster'+i,['HARVEST FAIR','RIDE THE COAST','MISSING: TABBY CAT','KESTREL FC SATURDAY'][i],['#a9772c','#2b6470','#e7e2d4','#23402f'][i],['#fff4d8','#eef6f4','#2a2a2a','#f3ecd4'][i],384,120,'700 34px Georgia,serif');
  const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;U.uSigns.value=t}
function plateFor(i){const r=new RNG(9000+i*17),L='ABCDEFGHJKLMNPRSTUVWXY';return'K'+L[r.i(0,L.length-1)]+r.i(10,99)+' '+L[r.i(0,L.length-1)]+L[r.i(0,L.length-1)]+L[r.i(0,L.length-1)]}
function disc(g,t){g.beginPath();g.arc(0,0,56,0,TAU);g.fillStyle='#fff';g.fill();g.lineWidth=13;g.strokeStyle='#b5251e';g.stroke();g.fillStyle='#17181a';g.font='800 '+(t.length>2?40:54)+'px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,3)}
function crest(g,x,y,r){g.save();g.translate(x,y);g.beginPath();g.moveTo(-r*0.8,-r*0.75);g.quadraticCurveTo(0,-r*1.05,r*0.8,-r*0.75);g.lineTo(r*0.8,r*0.1);g.quadraticCurveTo(r*0.65,r*0.8,0,r);g.quadraticCurveTo(-r*0.65,r*0.8,-r*0.8,r*0.1);g.closePath();g.fillStyle='#17325c';g.fill();g.lineWidth=r*0.07;g.strokeStyle='#d8c27a';g.stroke();
  g.fillStyle='#e9e4d2';g.beginPath();g.moveTo(0,r*0.35);g.quadraticCurveTo(-r*0.12,0,-r*0.68,-r*0.32);g.quadraticCurveTo(-r*0.2,-r*0.3,-r*0.06,-r*0.18);g.lineTo(0,-r*0.42);g.lineTo(r*0.06,-r*0.18);g.quadraticCurveTo(r*0.2,-r*0.3,r*0.68,-r*0.32);g.quadraticCurveTo(r*0.12,0,0,r*0.35);g.fill();g.strokeStyle='#d8c27a';g.lineWidth=r*0.05;for(const k of[0.52,0.66]){g.beginPath();g.moveTo(-r*0.4,r*k);g.quadraticCurveTo(-r*0.2,r*(k-0.09),0,r*k);g.quadraticCurveTo(r*0.2,r*(k+0.09),r*0.4,r*k);g.stroke()}g.restore()}
