// ===== SKY + WEATHER =====
const SKY={env:null,pm:null,lastEnv:-1e9,flash:0};
// colours by sun height: [sin elevation, zenith, horizon, glow, sun colour, sun power, ground]
const SKYK=[
  [-0.30,[.0055,.0088,.020],[.018,.022,.036],[0,0,0],[.55,.68,1],.20,[.010,.011,.014]],
  [-0.12,[.012,.022,.062],[.060,.062,.095],[.10,.05,.03],[.55,.68,1],.10,[.012,.013,.018]],
  [-0.02,[.045,.082,.205],[.36,.26,.24],[1.0,.40,.13],[1,.45,.20],.02,[.05,.045,.045]],
  [0.07,[.095,.175,.40],[.62,.47,.36],[1.25,.62,.26],[1,.56,.28],1.7,[.11,.095,.08]],
  [0.25,[.105,.235,.56],[.56,.64,.70],[.80,.58,.36],[1,.80,.58],3.0,[.17,.155,.13]],
  [0.60,[.085,.225,.60],[.47,.64,.82],[.40,.37,.30],[1,.93,.83],3.7,[.20,.19,.16]],
  [1.00,[.070,.200,.58],[.44,.63,.84],[.32,.31,.27],[1,.95,.88],3.9,[.21,.20,.17]]];
const SKYFRAG=/*glsl*/`
${GL_COMMON}
varying vec3 vD;uniform float uEnv;
void main(){vec3 d=normalize(vD);
  if(d.y<0.&&uEnv>.5){gl_FragColor=vec4(mix(uGround*1.5,uHor*.6,exp(d.y*7.)),1.);return;}
  vec3 c=skyBase(d);float y=clamp(d.y,0.,1.);float s=clamp(dot(d,uSun),0.,1.);
  if(uEnv>.5){float g=dot(c,vec3(.33));c=mix(c,vec3(g)*vec3(1.05,1.,.93),.42);}
  // stars and moon
  if(uStars>.01){vec3 q=d*170.;vec3 i=floor(q);float h=fract(sin(dot(i,vec3(12.98,78.23,37.7)))*43758.5);float st=step(.9965,h)*smoothstep(.55,.0,length(fract(q)-.5));c+=st*uStars*vec3(.75,.82,1.)*(.35+.65*fract(h*91.))*smoothstep(.02,.25,y)*.9;}
  // clouds on a high plane
  float cov=uCloud;if(y>.012){vec2 p=d.xz/(y+.085)*1.15+uWind*uTime*.0016;vec2 pw=p+.35*vec2(fb(p*1.7+2.),fb(p*1.7+9.));float n=fb(pw*.9)*.60+fb(pw*2.7+5.)*.25+fb(pw*7.9)*.10+fb(pw*19.)*.05;float th=mix(.60,.27,cov);float den=smoothstep(th,th+.13,n);
    vec2 sd=normalize(uSun.xz+1e-4)*.16;float n2=fb((pw+sd)*.9)*.60+fb((pw+sd)*2.7+5.)*.25+.075;float shade=clamp(.55+(n-n2)*4.2,0.,1.);float thick=smoothstep(th,th+.42,n);
    vec3 sunl=uSunCol*(.36+.30*shade)*(1.-cov*.55);vec3 amb=mix(uHor,uZen,.35)*(.95-.45*cov);vec3 cc=amb+sunl*(1.-.55*thick)+uGlow*pow(s,6.)*.5*(1.-thick*.6);cc*=mix(1.,.55,smoothstep(.75,1.,cov)*thick);cc=mix(cc,cc*.12+vec3(.014,.013,.014),uStars*.9);cc+=uFlash*vec3(.8,.85,1.)*thick;
    float fadeh=smoothstep(.012,.15,y);c=mix(c,cc,den*fadeh*.96);}
  // sun disc
  float disc=smoothstep(.99990,.99996,dot(d,uSun))*(1.-uStars);c+=uSunCol*disc*26.*(1.-smoothstep(.4,.9,cov));
  float md=smoothstep(.99985,.99990,dot(d,uSun))*uStars;c+=vec3(.75,.80,.88)*md*1.3;
  float hz=1.-exp(-uFog*6500./(y*9.+.35));c=mix(c,skyHaze(d),clamp(hz,0.,1.)*.9);
  gl_FragColor=vec4(c+uFlash*vec3(.16,.18,.24),1.);}`;
function initSky(){R.hemi=new THREE.HemisphereLight(0xffffff,0x888888,1);R.scene.add(R.hemi);
  const mk=e=>new THREE.ShaderMaterial({uniforms:{...U,uEnv:{value:e}},side:THREE.BackSide,depthWrite:false,depthTest:e<0.5,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*1000.,1.);gl_Position=p.xyww;}',fragmentShader:SKYFRAG});
  const g=new THREE.IcosahedronGeometry(1,3);SKY.mesh=new THREE.Mesh(g,mk(0));SKY.mesh.frustumCulled=false;SKY.mesh.renderOrder=5;R.scene.add(SKY.mesh);
  SKY.esc=new THREE.Scene();const em=new THREE.Mesh(g,mk(1));em.frustumCulled=false;SKY.esc.add(em);SKY.pm=new THREE.PMREMGenerator(R.renderer);
  // water
  const P=[],I=[];const rings=[0,2,4.5,8,13,20,30,44,64,92,130,185,260,370,520,740,1050,1500,2200,3300,5000,8600],seg=72;for(const r of rings)for(let s=0;s<seg;s++){const a=s/seg*TAU;P.push(Math.cos(a)*r,0,Math.sin(a)*r)}for(let j=0;j<rings.length-1;j++)for(let s=0;s<seg;s++){const a=j*seg+s,b=j*seg+(s+1)%seg,c=a+seg,d=b+seg;I.push(a,b,c,b,d,c)}
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));wg.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));wg.setIndex(I);
  const wm=MAT.water=lit(new THREE.MeshStandardMaterial({roughness:0.06,metalness:0,color:'#ffffff'}),{key:'water',vertHead:'uniform float uTime;uniform vec2 uWind;varying vec3 vWP;',vert:'{vec3 w0=(modelMatrix*vec4(position,1.)).xyz;float am=(.05+.012*length(uWind))*exp(-distance(w0,cameraPosition)*.004);transformed.y+=am*(sin(w0.x*.31+uTime*1.1)+sin(w0.z*.27-uTime*.9+w0.x*.12)*.8+sin((w0.x+w0.z)*.7+uTime*1.9)*.3);}',
    fragHead:/*glsl*/`varying vec3 vWP;uniform highp sampler2D uHeight;vec3 gWN;float gFoam;
      float hAt(vec2 p){vec2 g=clamp((p+4096.)/8.,vec2(0.),vec2(1023.));ivec2 i=ivec2(floor(g));vec2 f=fract(g);float a=texelFetch(uHeight,i,0).r,b=texelFetch(uHeight,i+ivec2(1,0),0).r,c=texelFetch(uHeight,i+ivec2(0,1),0).r,d=texelFetch(uHeight,i+ivec2(1,1),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
      vec2 wn(vec2 p,float t){float e=.08;float a=fb(p+vec2(t,t*.6)),b=fb(p+vec2(e,0.)+vec2(t,t*.6)),c=fb(p+vec2(0.,e)+vec2(t,t*.6));return vec2(a-b,a-c)/e;}
      vec3 water(){vec2 p=vWP.xz;float dist=distance(vWP,cameraPosition);float fr=max(abs(p.x),abs(p.y));float h=fr<4080.?hAt(p):-42.;float dep=max(vWP.y-h,0.);float ws=length(uWind);
        vec2 n=wn(p*.55,uTime*.16)*.10*exp(-dist*.012)+wn(p.yx*.11+3.,-uTime*.06)*.22*exp(-dist*.0022)+wn(p*.021,uTime*.012)*.16;n*=.55+ws*.085;gWN=normalize(vec3(n.x,1.,n.y));
        vec3 deep=vec3(.006,.030,.044),mid=vec3(.012,.085,.095),sand=vec3(.30,.26,.17);vec3 c=mix(mid,deep,1.-exp(-dep*.20));c=mix(sand*mix(vec3(1.),vec3(.35,.75,.72),1.-exp(-dep*1.1)),c,1.-exp(-dep*.62));
        float wv=sin(dep*5.2-uTime*1.15+fb(p*.06)*7.)*.5+.5;float edge=smoothstep(1.15,.0,dep);gFoam=edge*smoothstep(.52,.86,wv*.62+fb(p*1.9+uTime*.05)*.62)*.85+smoothstep(.16,.02,dep)*.5;gFoam+=smoothstep(.70,.80,fb(p*.10+uTime*.03)*.6+fb(p*.9)*.35+ws*.008-.03)*step(9.,ws)*.5*exp(-dist*.002);gFoam=clamp(gFoam,0.,1.);
        return mix(c,vec3(.74,.78,.78),gFoam);}`,
    replace:{'#include <map_fragment>':'diffuseColor.rgb=water();','#include <roughnessmap_fragment>':'float roughnessFactor=mix(.07+.05*smoothstep(50.,900.,distance(vWP,cameraPosition)),.8,gFoam);','#include <normal_fragment_maps>':'normal=normalize((viewMatrix*vec4(gWN,0.)).xyz);','#include <emissivemap_fragment>':'{vec4 lm=lampAt(vWP);totalEmissiveRadiance+=vec3(1.,.66,.34)*lm.r*uNight*.04;}'}});
  SKY.sea=new THREE.Mesh(wg,wm);SKY.sea.frustumCulled=false;SKY.sea.receiveShadow=true;R.scene.add(SKY.sea);
  const lake=new THREE.Mesh(new THREE.CircleGeometry(RESERVOIR.r+40,48).rotateX(-Math.PI/2),wm);lake.position.set(RESERVOIR.x,RESERVOIR.y,RESERVOIR.z);R.scene.add(lake);
  // upper river ribbon
  { const p=[],n=[],ix=[];const pts=[];for(let i=0;i<5;i++){const a=RIVER[i],b=RIVER[i+1];for(let t=0;t<1;t+=0.1){let z=lerp(a[1],b[1],t),x=lerp(a[0],b[0],t);x+=Math.sin((z-175)*0.0069043)*70*smooth(-1250,-500,z);pts.push([x,Math.max(lerp(a[2],b[2],t)+1.0,0.02),z])}}pts.forEach((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=hyp(dx,dz)||1;for(const s of[-19,19]){p.push(q[0]-dz/l*s,q[1],q[2]+dx/l*s);n.push(0,1,0)}if(i)ix.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)});const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g2.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g2.setIndex(ix);const m=new THREE.Mesh(g2,wm);m.material.side=THREE.DoubleSide;R.scene.add(m) }
  // rain
  { const n=R.q.stars,g3=new THREE.BufferGeometry(),a=new Float32Array(n*2*4);const r=new RNG(8);for(let i=0;i<n;i++){const x=r.f(),y=r.f(),z=r.f();for(let k=0;k<2;k++)a.set([x,y,z,k],(i*2+k)*4)}g3.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));g3.setAttribute('aR',new THREE.BufferAttribute(a,4));SKY.rain=new THREE.LineSegments(g3,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,uK:{value:0},uWind:U.uWind,uHor:U.uHor,uNight:U.uNight},vertexShader:'attribute vec4 aR;uniform float uTime;uniform vec2 uWind;varying float vA;void main(){vec3 b=vec3(34.,18.,34.);vec3 v=vec3(uWind.x*.45,-15.,uWind.y*.45);vec3 p=aR.xyz*b+v*uTime;p=cameraPosition+mod(p-cameraPosition,b)-b*.5;p-=normalize(v)*aR.w*.55;vA=(1.-aR.w)*smoothstep(17.,5.,length(p-cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float uK,uNight;uniform vec3 uHor;varying float vA;void main(){gl_FragColor=vec4(uHor*.8+vec3(.10,.10,.11)*(1.-uNight*.6),vA*uK*.42);}'}));SKY.rain.frustumCulled=false;SKY.rain.visible=false;R.scene.add(SKY.rain) }
}
const _sa=[new THREE.Color(),new THREE.Color(),new THREE.Color(),new THREE.Color(),new THREE.Color()];
function sunDir(h,o){const t=(h-6.1)/13.2*Math.PI;return o.set(Math.cos(t)*0.88,Math.sin(t)*0.86,0.42*Math.max(0.25,Math.sin(t))+0.12).normalize()}
function updateSky(dt){ // hour of day and weather to light
  const h=(S.time%DAY)/60;const s=U.uSun.value;sunDir(h,s);const el=s.y;let i=0;while(i<SKYK.length-2&&SKYK[i+1][0]<el)i++;const a=SKYK[i],b=SKYK[i+1],t=clamp01((el-a[0])/(b[0]-a[0]));const C=(k,o)=>o.setRGB(lerp(a[k][0],b[k][0],t),lerp(a[k][1],b[k][1],t),lerp(a[k][2],b[k][2],t));
  const wx=S.wx;const cl=wx.cloud,ov=smooth(0.45,1,cl);C(1,U.uZen.value);C(2,U.uHor.value);C(3,U.uGlow.value);C(6,U.uGround.value);C(4,U.uSunCol.value);let pw=lerp(a[5],b[5],t);
  const lum=(U.uHor.value.r+U.uHor.value.g+U.uHor.value.b)/3;_col.setRGB(lum*0.92,lum*0.98,lum*1.06);U.uHor.value.lerp(_col,ov*0.8).multiplyScalar(1-ov*0.38);_col.setRGB(lum*0.62,lum*0.70,lum*0.82);U.uZen.value.lerp(_col,ov*0.75).multiplyScalar(1-ov*0.30);U.uGlow.value.multiplyScalar(1-ov*0.8);U.uGround.value.multiplyScalar(1-ov*0.3);
  const night=smooth(0.07,-0.10,el);U.uNight.value=Math.max(night,ov*0.0);U.uStars.value=smooth(-0.04,-0.16,el)*(1-ov);
  const hr=h;U.uLit.value=hr>17?lerp(0.55,0.72,smooth(17,20,hr))*lerp(1,0.32,smooth(21.8,24,hr)):hr<5?lerp(0.23,0.10,smooth(0,3,hr)):lerp(0.12,0.45,smooth(5,7,hr))*smooth(9,7.5,hr);
  U.uCloud.value=cl;U.uFog.value=wx.fog*(1+0.6*smooth(0.3,0.0,el));U.uHour.value=h;
  const pwl=pw*(1-ov*0.86);if(csm){if(el>-0.05)csm.lightDirection.copy(s).negate();else{s.set(-0.35,0.75,0.45).normalize();csm.lightDirection.copy(s).negate()}for(const l of csm.lights){l.color.copy(U.uSunCol.value);l.intensity=pwl}}
  {const n=U.uNight.value,z=U.uZen.value,o=U.uHor.value,g=(o.r+o.g+o.b)/3;R.hemi.color.setRGB(lerp(o.r,g,.5),lerp(o.g,g,.5)*0.99,lerp(o.b,g,.5));R.hemi.groundColor.copy(U.uGround.value).multiplyScalar(1.5);R.hemi.groundColor.r*=1.12;R.hemi.intensity=lerp(1.75,1.9,n)*(1+ov*0.25)}
  U.uExpo.value=(R.expo||1)*lerp(1.08,1.75,smooth(0.12,-0.12,el))*(1+ov*0.22*(1-night));
  U.uSunCol.value.multiplyScalar(Math.min(1.1,0.25+pwl*0.26));
  SKY.flash=Math.max(0,SKY.flash-dt*3.2);U.uFlash.value=SKY.flash*(0.6+0.4*Math.sin(R.t*70));U.uWind.value.set(wx.wind*0.8,wx.wind*0.5);SKY.rain.visible=wx.rain>0.03&&!R.indoors;SKY.rain.material.uniforms.uK.value=wx.rain;
  if(Math.abs(S.time-SKY.lastEnv)>12||R.t-(SKY.envT||0)>40||SKY.dirty){SKY.lastEnv=S.time;SKY.envT=R.t;SKY.dirty=false;const old=SKY.env;SKY.env=SKY.pm.fromScene(SKY.esc,0,0.1,2000);R.scene.environment=SKY.env.texture;if(old)old.dispose()}
}
// ---- weather ----
function weatherTick(dtMin){const w=S.wx,T=CONFIG.weather[w.kind];const k=1-Math.exp(-dtMin/22);w.cloud+=(T.cloud-w.cloud)*k;w.rain+=(T.rain-w.rain)*k;w.fog+=(T.fog-w.fog)*k;w.wind+=(T.wind-w.wind)*k;w.wet=clamp01(w.wet+dtMin*(w.rain>0.15?w.rain*0.035:-0.006*(1+(w.kind==='heatwave'?2:0))));U.uWet.value=w.wet;
  w.left-=dtMin;if(w.left<=0){const r=simRng,ks=Object.keys(CONFIG.weather);const ws=ks.map(q=>q===w.kind?0:q==='storm'||q==='heatwave'?CONFIG.weather[q].w*(S.event?0:0.5):CONFIG.weather[q].w);setWeather(ks[r.weighted(ws)],r.r(180,620))}
  if(w.kind==='storm'&&w.rain>0.5&&Math.random()<dtMin*0.10&&S.settings&&!S.settings.lessFlash){SKY.flash=1;R.thunderAt=R.t+0.6+Math.random()*4}}
function setWeather(k,mins){const w=S.wx;if(w.kind!==k){w.kind=k;BUS.emit('weather',k)}w.left=mins}
const grip=()=>lerp(1,CONFIG.weather.rain.grip,S.wx.wet), sightK=()=>Math.min(CONFIG.weather[S.wx.kind].see,1)*(U.uNight.value>0.5?0.6:1);
