// ===== WORLD GEN =====
// W holds the generated island. It is rebuilt from the seed on every load and never saved.
const W={ready:false};
const GN=CONFIG.island.size/CONFIG.island.grid+1, GC=CONFIG.island.grid, HALF=CONFIG.island.size/2;
// coast radius by compass angle (degrees, x east, z south)
const COAST=[[-180,3420],[-150,3400],[-123,3440],[-95,3150],[-70,3300],[-43,3560],[-20,3330],[0,2950],[20,3000],[31,3060],[37,3160],[43,3170],[47,2950],[52,2080],[58,1590],[64,1555],[72,1640],[80,1960],[92,2180],[106,2250],[120,2480],[135,2900],[147,3040],[160,3240],[180,3420]];
const RIVER=[[-1960,-1960,158],[-1840,-1620,78],[-1770,-1250,24],[-1725,-850,7],[-1690,-450,-1.6],[-1650,200,-2.6],[-1690,800,-2.8],[-1640,1300,-3],[-1530,1900,-3.2],[-1480,2850,-4]];
const RESERVOIR={x:-2090,z:-2130,r:185,y:171};
const RUNWAY={x:1960,z:-2660,len:1080,w:46,ang:0,rx:1918,rl:730}; // rx and rl: the paved part, between the two roads that pass its ends
function coastR(a){const d=a*180/Math.PI;let i=0;while(i<COAST.length-2&&COAST[i+1][0]<d)i++;const [a0,r0]=COAST[i],[a1,r1]=COAST[i+1];const t=clamp01((d-a0)/(a1-a0));return lerp(r0,r1,t*t*(3-2*t))}
function coastDist(x,z){const r=hyp(x,z)||1,a=Math.atan2(z,x);const s=CONFIG.island.scale;
  return coastR(a)*(0.42+0.58*s)+fbm(x/820,z/820,3)*150+noise2(x/170+9,z/170)*26-r}
function riverInfo(x,z,o){x-=Math.sin((z-175)*0.0069043)*70*smooth(-1250,-500,z);let best=1e9,by=0;const p={};for(let i=0;i<RIVER.length-1;i++){const a=RIVER[i],b=RIVER[i+1];if(best<1e8){const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(hyp(mx-x,mz-z)-520>best)continue}
    const d=segDist(x,z,a[0],a[1],b[0],b[1],p);if(d<best){best=d;by=lerp(a[2],b[2],p.t);o&&(o.x=p.x,o.z=p.z)}}o&&(o.y=by);return best+noise2(x/90,z/90)*7}
const DLEVEL=[9,3.4,10,58,22,16,7,3.4,5.5,4.2,14,3.6,9,208];
function naturalHeight(x,z){
  const d=coastDist(x,z);let h;
  if(d<0)h=Math.max(-42,d*0.085-0.4);
  else{
    h=1.6*smooth(0,34,d)+5.5*smooth(20,300,d)-0.4*(1-smooth(0,10,d));
    const inl=smooth(140,1000,d);
    h+=inl*Math.max(0,11+19*fbm(x/1150+3,z/1150,4)+2.5*noise2(x/260,z/260));
    const mx=(x+1750)/760,mz=(z+2380)/560,m=Math.exp(-(mx*mx+mz*mz));
    const m2=Math.exp(-(((x+650)/620)**2+((z+2250)/420)**2))*0.42, m3=Math.exp(-(((x+2550)/430)**2+((z+1500)/560)**2))*0.36;
    const mm=(m+m2+m3)*smooth(0,520,d);
    if(mm>0.02){let rg=0,amp=0.55,fx=x/620,fz=z/620;for(let i=0;i<5;i++){rg+=amp*(1-Math.abs(noise2(fx,fz))*1.7);amp*=0.48;fx=fx*2.05+5;fz=fz*2.05-3}
      h+=(mm-0.02)*(222+405*clamp(rg,0,1.15))}
    const fh=Math.exp(-(((x+900)/430)**2+((z+500)/400)**2));h+=fh*36;
  }
  return h}
function genTerrain(){
  const H=new Float32Array(GN*GN),CD=new Float32Array(GN*GN);
  const o={};
  for(let j=0;j<GN;j++){const z=j*GC-HALF;for(let i=0;i<GN;i++){const x=i*GC-HALF,k=j*GN+i;
    const r=hyp(x,z);let cd;
    if(r>4250){cd=-600;CD[k]=cd;H[k]=-42;continue}
    cd=coastDist(x,z);CD[k]=cd;let h=naturalHeight(x,z);
    // districts sit on gentle ground
    for(const D of CONFIG.districts){const q=hyp(x-D.x,z-D.z);if(q<D.r+260){
      const mtn=D.id===13,hard=D.id===7||D.id===1;const w=smooth(D.r+240,D.r*0.92,q)*smooth(hard?-4:0,hard?12:110,cd)*(mtn?0.86:1);
      const lv=DLEVEL[D.id]+noise2(x/260+D.id,z/260)*(mtn?14:D.id===3?7:hard?0.3:1.4);h=lerp(h,lv,w)}}
    { const q=segDist(x,z,RUNWAY.x-RUNWAY.len/2,RUNWAY.z,RUNWAY.x+RUNWAY.len/2,RUNWAY.z);if(q<300)h=lerp(h,9,smooth(280,110,q)*smooth(0,60,cd)) }
    // reservoir bowl
    { const q=hyp(x-RESERVOIR.x,z-RESERVOIR.z)+noise2(x/70,z/70)*16;if(q<420){h=lerp(h,RESERVOIR.y+4,smooth(420,RESERVOIR.r+20,q));if(q<RESERVOIR.r+20)h=lerp(h,RESERVOIR.y-14,smooth(RESERVOIR.r+20,RESERVOIR.r-50,q))} }
    // river valley
    if(x<-1200&&x>-2300&&z>-2100){const q=riverInfo(x,z,o);if(q<230){const bank=o.y+4.2;if(h>bank)h=lerp(h,bank,smooth(230,34,q)*0.93);h=lerp(h,Math.min(h,o.y),smooth(30,15,q))}}
    // marsh ponds
    { const q=hyp(x-1540,z+1560);if(q<760){const n=fbm(x/150,z/150,3)+0.10;if(n>0.12)h=lerp(h,-1.1,smooth(0.12,0.24,n)*smooth(760,560,q)*smooth(40,120,cd))} }
    H[k]=h}}
  W.H=H;W.CD=CD;
}
function terrainH(x,z){ // matches the 8 m mesh triangulation exactly
  let fx=(x+HALF)/GC,fz=(z+HALF)/GC;if(fx<0)fx=0;else if(fx>GN-1.001)fx=GN-1.001;if(fz<0)fz=0;else if(fz>GN-1.001)fz=GN-1.001;
  const i=fx|0,j=fz|0;fx-=i;fz-=j;const H=W.H,k=j*GN+i,a=H[k],b=H[k+1],c=H[k+GN],d=H[k+GN+1];
  return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz)}
function terrainN(x,z,o){const e=4,l=terrainH(x-e,z),r=terrainH(x+e,z),u=terrainH(x,z-e),d=terrainH(x,z+e);const nx=l-r,nz=u-d,ny=2*e,m=Math.hypot(nx,ny,nz);o.x=nx/m;o.y=ny/m;o.z=nz/m;return o}
const coastAt=(x,z)=>{const i=clamp(Math.round((x+HALF)/GC),0,GN-1),j=clamp(Math.round((z+HALF)/GC),0,GN-1);return W.CD[j*GN+i]};
const MARSH={x:1540,z:-1560,r:560},FARM={x:-2380,z:-210,r:600};
const inWild=(x,z)=>hyp(x-MARSH.x,z-MARSH.z)<MARSH.r||hyp(x-FARM.x,z-FARM.z)<FARM.r;
// land that belongs to the continuous city: not mountain, shore, farm core or wetland
const urbanLand=(x,z)=>{const h=terrainH(x,z);return h>1.6&&h<105&&coastAt(x,z)>25&&!inWild(x,z)};
const parkAt=(x,z)=>noise2(x/360+50,z/360-20)>0.30&&noise2(x/130,z/130)>-0.35;
function districtAt(x,z){let b=-1,bd=1e9;for(const D of CONFIG.districts){const q=hyp(x-D.x,z-D.z)-D.r;if(q<bd){bd=q;b=D.id}}return bd<140||urbanLand(x,z)?b:-1}
function nearestDistrict(x,z){let b=0,bd=1e9;for(const D of CONFIG.districts){const q=hyp(x-D.x,z-D.z)-D.r;if(q<bd){bd=q;b=D.id}}return b}

// ---- buildings ----
// wall: material layer key, roof: flat | gable | hip | saw, win: window style, st: storey height
const BT={
  glass:   {w:[24,34],d:[23,29],fl:[9,20],st:3.7,gf:4.6,wall:'curtain',roof:'flat',win:'curtain',use:'office',tint:['#9fb4bd','#8fa3a8','#b9c2c0','#7d929e']},
  stone:   {w:[17,27],d:[19,27],fl:[4,9],st:3.6,gf:4.6,wall:'stone',roof:'flat',win:'tall',use:'office',tint:['#e3dac8','#c9c4bc','#bfae95','#a9a49c','#d8c3a2','#b9bcbc']},
  mixed:   {w:[10,16],d:[14,20],fl:[3,6],st:3.1,gf:4.4,wall:'brick',roof:'flat',win:'sash',use:'shopflat',tint:['#b5705a','#a9674f','#c6a07c','#d8cdb9']},
  flats:   {w:[20,28],d:[13,16],fl:[4,6],st:3,gf:3.2,wall:'render',roof:'flat',win:'wide',use:'flats',balcony:1,tint:['#d9d3c6','#cbbfae','#c4c8c6','#d8c8b2']},
  slab:    {w:[36,46],d:[13,15],fl:[8,14],st:2.9,gf:3.4,wall:'concrete',roof:'flat',win:'wide',use:'flats',balcony:1,tint:['#c3bfb6','#b8b8b4','#cfc7b6','#b3aca0']},
  corner:  {w:[9,13],d:[10,13],fl:[2,3],st:3,gf:4.2,wall:'brick',roof:'flat',win:'sash',use:'shopflat',tint:['#a8654e','#b98566','#cfc3ae']},
  warehouse:{w:[18,28],d:[18,24],fl:[2,4],st:4,gf:4.6,wall:'brick',roof:'gable',win:'arch',use:'industry',tint:['#96523f','#a35d47','#8c5342']},
  terrace: {w:[7,10],d:[11,15],fl:[3,4],st:3,gf:4.2,wall:'brick',roof:'gable',win:'sash',use:'shopflat',tint:['#a35b45','#b87a5f','#c9b79c','#8f5140']},
  house:   {w:[8.5,11.5],d:[8.5,10.5],fl:[2,2],st:2.9,gf:3,wall:'brick',roof:'gable',win:'house',use:'home',set:6.2,garden:1,tint:['#b4735b','#c7a88a','#d6cdbd','#a8644e','#cbb79a']},
  row:     {w:[30,54],d:[9,10.5],fl:[2,3],st:2.8,gf:3,wall:'brick',roof:'gable',win:'house',use:'home',set:4.2,garden:1,tint:['#a8634d','#b87c62','#c9ab8b','#9a5643','#d3c8b4','#b98a6a']},
  court:   {w:[30,44],d:[12,14],fl:[3,5],st:2.9,gf:3.1,wall:'brick',roof:'flat',win:'wide',use:'flats',balcony:1,set:5,tint:['#b1745c','#c7b193','#a9907a','#cfcabd']},
  bungalow:{w:[11,14],d:[8,10],fl:[1,1],st:2.9,gf:3,wall:'render',roof:'hip',win:'house',use:'home',set:7,garden:1,tint:['#ddd5c4','#d3c8b4','#c9cfcb']},
  villa:   {w:[15,21],d:[12,15],fl:[2,3],st:3.3,gf:3.6,wall:'render',roof:'hip',win:'tall',use:'home',set:15,garden:1,gate:1,tint:['#e6dfd1','#d9cdb7','#cfc9bf','#e2d3bd']},
  hall:    {w:[28,38],d:[15,19],fl:[3,4],st:3.6,gf:4,wall:'brick',roof:'gable',win:'tall',use:'office',set:5,tint:['#a4614a','#b0705a','#c1ab8e']},
  shed:    {w:[32,46],d:[24,32],fl:[1,1],st:9,gf:9,wall:'metal',roof:'saw',win:'strip',use:'industry',set:8,yard:1,tint:['#8e9aa0','#a3a69f','#7f8f8a','#b0a896']},
  unit:    {w:[18,26],d:[14,20],fl:[1,2],st:4.2,gf:5,wall:'metal',roof:'gable',win:'strip',use:'industry',set:6,yard:1,tint:['#9aa3a5','#8b9791','#b8a98e']},
  hotel:   {w:[26,38],d:[15,18],fl:[6,11],st:3.1,gf:4.6,wall:'render',roof:'flat',win:'wide',use:'hotel',balcony:1,set:4,tint:['#efe8db','#e6ddcf','#dfe5e4','#ecdcc6']},
  guest:   {w:[9,13],d:[11,14],fl:[3,4],st:3,gf:3.6,wall:'render',roof:'gable',win:'sash',use:'shopflat',tint:['#e2d9c8','#cfdad9','#e5d2bb','#d8dfd2']},
  cottage: {w:[6.5,9],d:[7.5,9.5],fl:[2,2],st:2.6,gf:2.8,wall:'render',roof:'gable',win:'house',use:'home',set:1.5,tint:['#e4ddce','#c9d6d8','#e0cfae','#d9b7a0','#b9c9bc']},
  farmhouse:{w:[11,15],d:[8.5,10],fl:[2,2],st:2.9,gf:3,wall:'stone',roof:'gable',win:'house',use:'home',set:14,garden:1,tint:['#c7bba4','#bcb19b']},
  barn:    {w:[13,17],d:[22,30],fl:[1,1],st:6.5,gf:6.5,wall:'timber',roof:'gable',win:'none',use:'farm',set:18,yard:1,tint:['#7c4a38','#6d5a48','#8a7a66']},
  shack:   {w:[7,10],d:[6,9],fl:[1,1],st:2.8,gf:2.9,wall:'timber',roof:'gable',win:'house',use:'home',set:6,tint:['#8b7f6e','#77705f','#93816a']},
  motel:   {w:[30,40],d:[8.5,10],fl:[2,2],st:2.9,gf:3,wall:'render',roof:'flat',win:'wide',use:'hotel',set:14,yard:1,balcony:1,tint:['#e0d4bf','#cfd8d6']},
  chalet:  {w:[9,13],d:[9,12],fl:[2,2],st:2.8,gf:3,wall:'timber',roof:'gable',win:'house',use:'home',set:6,tint:['#7a5a40','#8d6d4e','#66503c']},
};
const STYLE={ // building mix by district style, weights
  office:{glass:4,stone:5,mixed:5}, brick:{warehouse:2,terrace:7,mixed:3}, towers:{slab:4,corner:4,flats:4},
  villas:{villa:1}, suburb:{house:7,bungalow:2,corner:0.7}, campus:{hall:2,mixed:4,flats:3,terrace:2},
  factory:{shed:4,unit:3,corner:1}, port:{unit:1}, resort:{hotel:3,guest:4,mixed:1}, fishing:{cottage:8,guest:1.4,unit:0.5},
  farm:{farmhouse:2,barn:2}, marsh:{shack:4,unit:2}, airport:{motel:3,unit:2,flats:1}, mountain:{chalet:5,guest:1} };
const OUTER={ // what fills the land between district centres
  office:{mixed:5,flats:4,stone:1.2,court:3,corner:1}, brick:{row:4,terrace:4,mixed:2,court:2,warehouse:0.6}, towers:{court:4,slab:2,row:4,corner:0.8,flats:2},
  villas:{villa:3,row:1.4,house:3}, suburb:{row:5,house:3,court:1.4,bungalow:1,corner:0.4}, campus:{row:4,court:3,mixed:1.4,flats:1.6},
  factory:{shed:3,unit:3,court:1.4,row:1.6}, port:{shed:3,unit:3,warehouse:1,row:1.6,court:0.8}, resort:{row:3,court:2.4,guest:1.6,house:2,hotel:0.3}, fishing:{row:3,cottage:4,house:2,unit:0.4},
  farm:{row:4,house:3,court:1.2,unit:0.5}, marsh:{unit:2,row:3,court:1.6,shed:0.7}, airport:{shed:1.4,unit:2,court:2.4,row:2.4,motel:0.6}, mountain:{chalet:4,house:2} };
const LANDMARKS=[ // key, name, district, near x z, template overrides
  {k:'hq',n:'Police Headquarters',d:0,x:40,z:380,w:42,dp:27,fl:6,st:3.7,gf:5,wall:'stone',win:'tall',roof:'flat',tint:'#cfcac0',use:'police'},
  {k:'meridian',n:'Meridian Tower',d:0,x:-40,z:210,w:34,dp:30,fl:33,st:3.8,gf:7,wall:'curtain',win:'curtain',roof:'flat',tint:'#8fa9b4',use:'office'},
  {k:'bank',n:'First Kestrel Bank',d:0,x:110,z:250,w:28,dp:24,fl:4,st:4,gf:6,wall:'stone',win:'tall',roof:'flat',tint:'#ddd3bf',use:'bank'},
  {k:'council',n:'Council House',d:0,x:-150,z:420,w:36,dp:26,fl:4,st:4,gf:5,wall:'stone',win:'tall',roof:'hip',tint:'#d6cbb3',use:'council'},
  {k:'courthouse',n:'Island Court',d:0,x:150,z:470,w:32,dp:25,fl:3,st:4.2,gf:5.5,wall:'stone',win:'tall',roof:'flat',tint:'#d9d2c4',use:'council'},
  {k:'st1',n:'Old Harbour Station',d:1,x:850,z:1060,w:24,dp:17,fl:3,st:3.4,gf:4.2,wall:'brick',win:'sash',roof:'flat',tint:'#a56350',use:'police'},
  {k:'st2',n:'Eastgate Station',d:2,x:1680,z:240,w:26,dp:17,fl:3,st:3.4,gf:4.2,wall:'concrete',win:'wide',roof:'flat',tint:'#c4c3bc',use:'police'},
  {k:'st3',n:'Saltwick Station',d:9,x:-2580,z:1680,w:18,dp:13,fl:2,st:3.1,gf:3.6,wall:'render',win:'sash',roof:'gable',tint:'#dfe3e2',use:'police'},
  {k:'hospital',n:'Kestrel General Hospital',d:5,x:-1080,z:760,w:58,dp:26,fl:6,st:3.6,gf:4.6,wall:'render',win:'wide',roof:'flat',tint:'#e9e8e2',use:'hospital'},
  {k:'clinic1',n:'Harbour Clinic',d:1,x:960,z:980,w:18,dp:15,fl:2,st:3.2,gf:4,wall:'render',win:'wide',roof:'flat',tint:'#e6e6e0',use:'hospital'},
  {k:'clinic2',n:'Eastgate Clinic',d:2,x:1780,z:110,w:20,dp:15,fl:2,st:3.2,gf:4,wall:'render',win:'wide',roof:'flat',tint:'#dfe3e0',use:'hospital'},
  {k:'clinic3',n:'Northbank Clinic',d:4,x:-140,z:-1360,w:20,dp:15,fl:2,st:3.2,gf:4,wall:'brick',win:'wide',roof:'flat',tint:'#b97d64',use:'hospital'},
  {k:'school1',n:'Northbank Primary',d:4,x:-330,z:-1480,w:42,dp:18,fl:2,st:3.4,gf:3.6,wall:'brick',win:'wide',roof:'flat',tint:'#b47a62',use:'school',set:12},
  {k:'school2',n:'Fernway School',d:4,x:20,z:-1300,w:40,dp:18,fl:2,st:3.4,gf:3.6,wall:'brick',win:'wide',roof:'flat',tint:'#c08a6e',use:'school',set:12},
  {k:'school3',n:'Eastgate Academy',d:2,x:1560,z:60,w:44,dp:20,fl:3,st:3.4,gf:3.8,wall:'concrete',win:'wide',roof:'flat',tint:'#c9c4b6',use:'school',set:8},
  {k:'school4',n:'Harbour School',d:1,x:760,z:1000,w:30,dp:16,fl:3,st:3.4,gf:3.8,wall:'brick',win:'tall',roof:'gable',tint:'#a7624c',use:'school'},
  {k:'school5',n:'Saltwick School',d:9,x:-2650,z:1620,w:26,dp:14,fl:1,st:3.6,gf:3.8,wall:'render',win:'tall',roof:'gable',tint:'#dcd6c6',use:'school'},
  {k:'school6',n:'Kestrel University',d:5,x:-1180,z:600,w:60,dp:20,fl:4,st:3.8,gf:4.6,wall:'brick',win:'tall',roof:'gable',tint:'#a8674f',use:'school',set:8},
  {k:'school7',n:'Greenmarch School',d:10,x:-2280,z:-160,w:28,dp:14,fl:1,st:3.4,gf:3.6,wall:'brick',win:'wide',roof:'gable',tint:'#b57c62',use:'school',set:12},
  {k:'power',n:'Copper Row Power Station',d:6,x:2330,z:1390,w:62,dp:34,fl:1,st:21,gf:21,wall:'brick',win:'arch',roof:'flat',tint:'#94604c',use:'power',set:10},
  {k:'water',n:'Water Works',d:6,x:2060,z:1200,w:30,dp:20,fl:1,st:7,gf:7,wall:'concrete',win:'strip',roof:'flat',tint:'#b9bab2',use:'power',set:8},
  {k:'ferry',n:'Ferry Terminal',d:1,x:950,z:1290,w:44,dp:20,fl:2,st:4,gf:5,wall:'curtain',win:'curtain',roof:'flat',tint:'#a9bcc1',use:'ferry'},
  {k:'terminal',n:'Larkspur Airport',d:12,x:2150,z:-2450,w:86,dp:26,fl:2,st:4.6,gf:5.4,wall:'curtain',win:'curtain',roof:'flat',tint:'#b7c4c7',use:'airport',set:16},
  {k:'hangar',n:'Air Support Hangar',d:12,x:2450,z:-2440,w:40,dp:28,fl:1,st:11,gf:11,wall:'metal',win:'strip',roof:'gable',tint:'#a9b1b2',use:'industry',set:12},
  {k:'customs',n:'Customs House',d:7,x:2440,z:2060,w:26,dp:16,fl:3,st:3.5,gf:4.2,wall:'brick',win:'sash',roof:'flat',tint:'#a96a54',use:'office'},
  {k:'fire1',n:'Midtown Fire Station',d:0,x:220,z:160,w:28,dp:20,fl:2,st:3.6,gf:5,wall:'brick',win:'wide',roof:'flat',tint:'#a2503f',use:'fire'},
  {k:'fire2',n:'Eastgate Fire Station',d:2,x:1840,z:330,w:26,dp:18,fl:2,st:3.6,gf:5,wall:'brick',win:'wide',roof:'flat',tint:'#a85a47',use:'fire'},
  {k:'fire3',n:'Sandpiper Rescue',d:8,x:-520,z:2060,w:22,dp:16,fl:2,st:3.4,gf:5,wall:'render',win:'wide',roof:'flat',tint:'#e2dccd',use:'fire'},
  {k:'ranger',n:'Ranger Station',d:13,x:-1480,z:-2330,w:16,dp:11,fl:2,st:3,gf:3.2,wall:'timber',win:'house',roof:'gable',tint:'#7b5c42',use:'council',set:7},
  {k:'gala',n:'Harbour Market Hall',d:1,x:900,z:1130,w:38,dp:22,fl:1,st:8,gf:8,wall:'brick',win:'arch',roof:'gable',tint:'#a7604a',use:'market'},
];
function obbCorners(b,m=0,o=[]){const c=Math.cos(b.rot),s=Math.sin(b.rot),hw=b.w/2+m,hd=b.d/2+m;o.length=0;
  for(const [u,v] of [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]])o.push(b.x+u*c+v*s,b.z-u*s+v*c);return o}
function obbOverlap(a,b,m){ // separating axis on two rotated rectangles
  const dx=b.x-a.x,dz=b.z-a.z,R=(hyp(a.w,a.d)+hyp(b.w,b.d))/2+m;if(dx*dx+dz*dz>R*R)return false;
  const t=(p,q)=>{const c=Math.cos(p.rot),s=Math.sin(p.rot);const e=p.rot-q.rot,ac=Math.abs(Math.cos(e)),as=Math.abs(Math.sin(e));
    const u=Math.abs(dx*c-dz*s),v=Math.abs(dx*s+dz*c);
    return u>p.w/2+q.w/2*ac+q.d/2*as+m||v>p.d/2+q.w/2*as+q.d/2*ac+m};
  return!(t(a,b)||t(b,a))}
function placeBuildings(rng){
  const B=W.buildings=[],G=W.bGrid=new Grid(64),tmp=[];
  const free=(b,pad)=>{ // room for the plot: away from roads, water, other plots
    const cs=obbCorners(b,0.4);
    for(let i=0;i<8;i+=2){if(terrainH(cs[i],cs[i+1])<0.9||coastAt(cs[i],cs[i+1])<(b.quay?4:16))return false}
    const R=hyp(b.w,b.d)/2;for(const e of W.eGrid.query(b.x,b.z,R+22,tmp)){const E=W.edges[e];const c=CONFIG.roads[E.cls];const need=c.hw+c.walk+0.15;
      if(segRectDist(W.nx[E.a],W.nz[E.a],W.nx[E.b],W.nz[E.b],b)<need)return false}
    for(const o of G.query(b.x,b.z,R+30,[]))if(obbOverlap(b,o,pad))return false;
    if(hyp(b.x-RUNWAY.x,b.z-RUNWAY.z)<RUNWAY.len*0.75&&Math.abs(b.z-RUNWAY.z)<b.d/2+75)return false;
    for(const s of W.sites)if(s.r&&hyp(b.x-s.x,b.z-s.z)<s.r+R*0.8)return false;
    return true};
  const add=b=>{b.id=B.length;B.push(b);const R=hyp(b.w,b.d)/2;G.add(b,b.x-R,b.z-R,b.x+R,b.z+R);
    b.y=0;const cs=obbCorners(b);let mx=-1e9,mn=1e9;for(let i=0;i<8;i+=2){const h=terrainH(cs[i],cs[i+1]);mx=Math.max(mx,h);mn=Math.min(mn,h)}
    const mean=lerp(mn,mx,0.5);b.y=b.garden||b.yard||b.set>4?clamp(mean,b.roadY-1.2,b.roadY+2.2)+0.15:Math.max(b.roadY+0.15,Math.min(mean,b.roadY+2.5));b.base=Math.min(mn,b.y)-2.5;b.h=b.gf+(b.fl-1)*b.st;
    const s=Math.sin(b.rot),c=Math.cos(b.rot);b.doorOff=b.doorOff??0;b.dx=b.x+b.doorOff*c+(b.d/2)*s;b.dz=b.z-b.doorOff*s+(b.d/2)*c; // door faces the street, +d side
    b.out={x:b.dx+s*1.4,z:b.dz+c*1.4};return b};
  const slot=(E,side,s,w,d,set)=>{ // building centred at distance s along the edge
    const ax=W.nx[E.a],az=W.nz[E.a],bx=W.nx[E.b],bz=W.nz[E.b],ux=(bx-ax)/E.len,uz=(bz-az)/E.len,px=-uz*side,pz=ux*side,c=CONFIG.roads[E.cls];
    const o=c.hw+c.walk+0.25+set+d/2;const x=ax+ux*s+px*o,z=az+uz*s+pz*o;
    return{x,z,w,d,rot:Math.atan2(-px,-pz),edge:E.id,es:s,side,roadY:lerp(W.ny[E.a],W.ny[E.b],s/E.len),set}};
  // landmarks first
  for(const L of LANDMARKS){let done=null;
    const es=W.edges.filter(E=>E.dist===L.d&&E.cls!=='motorway'&&!E.bridge).map(E=>[E,hyp((W.nx[E.a]+W.nx[E.b])/2-L.x,(W.nz[E.a]+W.nz[E.b])/2-L.z)]).sort((a,b)=>a[1]-b[1]);
    outer:for(const pass of [0,1,2])for(const [E] of es){const sc=pass===2?0.8:1;const w=L.w*sc,d=L.dp*sc;if(E.len<w*0.75)continue;
      for(const side of[1,-1])for(let f=0;f<7;f++){const s=E.len*(0.5+(f%2?-1:1)*Math.ceil(f/2)*0.1);const b=slot(E,side,s,w,d,(L.set||1.5)*(pass?0.4:1));if(free(b,1.2)){done=b;break outer}}}
    if(!done){W.genNotes.push('no room for '+L.k);continue}
    Object.assign(done,{t:'landmark',k:L.k,name:L.n,dist:L.d,fl:L.fl,st:L.st,gf:L.gf,wall:L.wall,win:L.win,roof:L.roof,tint:L.tint,use:L.use,seed:rng.i(1,1e6)});W.lm[L.k]=add(done)}
  // ordinary plots along every street
  const order=W.edges.filter(E=>E.dist>=0&&E.cls!=='motorway'&&!E.bridge).sort((a,b)=>(a.cls==='main'?0:1)-(b.cls==='main'?0:1)||a.id-b.id);
  for(const E of order){const D=CONFIG.districts[E.dist],mx=(W.nx[E.a]+W.nx[E.b])/2,mz=(W.nz[E.a]+W.nz[E.b])/2,out=hyp(mx-D.x,mz-D.z)>D.r*1.05;if(out&&(!urbanLand(mx,mz)||parkAt(mx,mz)&&rng.chance(0.9)))continue;const mix=(out?OUTER:STYLE)[D.style],keys=Object.keys(mix),ws=keys.map(k=>mix[k]);const c=CONFIG.roads[E.cls];
    const cDist=hyp((W.nx[E.a]+W.nx[E.b])/2-D.x,(W.nz[E.a]+W.nz[E.b])/2-D.z)/D.r;
    if(D.style==='port'&&!out&&!rng.chance(0.3))continue;
    for(const side of[1,-1]){let s=E.trimA+1+rng.r(0,3);const end=E.len-E.trimB-1;let guard=0;
      while(s<end-6&&guard++<60){
        if(rng.chance(out?0.05:D.style==='farm'?0.55:D.style==='marsh'?0.45:D.style==='villas'?0.12:0.05)){s+=rng.r(8,22);continue}
        let k=keys[rng.weighted(ws)],T=BT[k];
        if(!out&&D.style==='office'&&cDist>0.72&&k==='glass'){k='mixed';T=BT[k]}
        let w=rng.r(...T.w),d=rng.r(...T.d);if(s+w>end){w=end-s;if(w<T.w[0]*0.82){ // try the smallest type that fits
            const alt=keys.filter(q=>BT[q].w[0]<=end-s);if(!alt.length)break;k=rng.pick(alt);T=BT[k];w=Math.min(end-s,rng.r(...T.w));d=rng.r(...T.d)}}
        const set=T.set||0;let ok=null;
        for(const [q,m] of[[1,1],[0.86,0.6],[0.74,0.3]]){const b=slot(E,side,s+w/2,w,d*q,set*m);if(free(b,D.style==='suburb'||D.style==='villas'?1.6:0.12)){ok=b;break}}
        if(!ok){s+=5;continue}
        let fl=rng.i(...T.fl);if(k==='glass')fl=Math.round(lerp(fl+7,Math.max(7,fl-5),cDist));if(k==='stone'&&cDist<0.4)fl+=2;
        Object.assign(ok,{t:k,dist:E.dist,fl,st:T.st,gf:T.gf,wall:rng.chance(0.25)&&T.wall==='brick'?'render':T.wall,win:T.win,roof:T.roof,tint:rng.pick(T.tint),use:T.use,balcony:T.balcony&&rng.chance(0.8),garden:T.garden,gate:T.gate,yard:T.yard,seed:rng.i(1,1e6)});
        add(ok);s+=w+(out?(T.garden?rng.r(3,7):T.yard?rng.r(4,10):k==='court'||k==='flats'||k==='slab'?rng.r(4,11):rng.chance(0.2)?rng.r(3,6):0.12):D.style==='suburb'?rng.r(2.2,4.5):D.style==='villas'?rng.r(9,18):D.style==='farm'?rng.r(18,60):D.style==='marsh'?rng.r(10,30):D.style==='factory'?rng.r(5,12):D.style==='resort'?rng.r(1,5):D.style==='towers'?rng.r(3,12):D.style==='mountain'?rng.r(5,14):rng.chance(0.15)?rng.r(3,5):0.12)}}}
  for(const b of B)b.chunk=chunkKey(b.x,b.z);
  levelPlots();
}
function levelPlots(){ // press or fill the ground so houses, hedges and parked cars all stand on it
  const best=new Float32Array(GN*GN).fill(9),y=new Float32Array(GN*GN);
  for(const b of W.buildings){const front=(b.set||0)+1,R=hyp(b.w,b.d)/2+front+15,c=Math.cos(b.rot),s=Math.sin(b.rot);const i0=Math.floor((b.x-R+HALF)/GC),i1=Math.ceil((b.x+R+HALF)/GC),j0=Math.floor((b.z-R+HALF)/GC),j1=Math.ceil((b.z+R+HALF)/GC);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=i*GC-HALF-b.x,dz=j*GC-HALF-b.z,u=Math.abs(dx*c-dz*s)-b.w/2,vv=dx*s+dz*c,v=vv>0?vv-b.d/2-front:-vv-b.d/2;const d=hyp(Math.max(u,0),Math.max(v,0));const q=smooth(7,16,d);const k=j*GN+i;if(q<best[k]){best[k]=q;y[k]=b.y-0.13}}}
  for(let k=0;k<best.length;k++)if(best[k]<1&&W.CD[k]>6)W.H[k]=lerp(y[k],W.H[k],best[k]);
  pressRoads();for(const b of W.buildings){const cs=obbCorners(b);let mn=1e9;for(let i=0;i<8;i+=2)mn=Math.min(mn,terrainH(cs[i],cs[i+1]));b.base=Math.min(b.y,mn)-1}}
function segRectDist(ax,az,bx,bz,b){ // distance from a segment to a rotated rectangle
  const c=Math.cos(b.rot),s=Math.sin(b.rot),hw=b.w/2,hd=b.d/2;const L=(x,z)=>{x-=b.x;z-=b.z;return[x*c-z*s,x*s+z*c]};
  const [x0,y0]=L(ax,az),[x1,y1]=L(bx,bz);
  let t0=0,t1=1;const dx=x1-x0,dy=y1-y0;let hit=true;for(const [p,q] of [[-dx,x0+hw],[dx,hw-x0],[-dy,y0+hd],[dy,hd-y0]]){if(Math.abs(p)<1e-9){if(q<0){hit=false;break}}else{const r=q/p;if(p<0){if(r>t1){hit=false;break}t0=Math.max(t0,r)}else{if(r<t0){hit=false;break}t1=Math.min(t1,r)}}}
  if(hit)return 0;let m=1e9;const pr=(x,y)=>{const ex=Math.max(Math.abs(x)-hw,0),ey=Math.max(Math.abs(y)-hd,0);return hyp(ex,ey)};m=Math.min(pr(x0,y0),pr(x1,y1));
  for(const [u,v] of[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]])m=Math.min(m,segDist(u,v,x0,y0,x1,y1));return m}
const chunkKey=(x,z)=>Math.floor((x+HALF)/256)+Math.floor((z+HALF)/256)*32;

// ---- free-standing sites ----
function seaward(x,z,want){ // walk away from the centre until the coast distance matches
  const r=hyp(x,z),ux=x/r,uz=z/r;let q=r;for(let i=0;i<500&&coastAt(ux*q,uz*q)>want;i++)q+=4;for(let i=0;i<500&&coastAt(ux*q,uz*q)<want;i++)q-=4;return{x:ux*q,z:uz*q,ang:Math.atan2(ux,uz)}}
function placeSites(rng){
  const S=W.sites=[];
  const pier=seaward(-560,2300,14);S.push({k:'pier',n:'Sandpiper Pier',x:pier.x,z:pier.z,rot:pier.ang,len:230,w:14,r:26});
  const lh=seaward(-2900,1560,26);S.push({k:'lighthouse',n:'Saltwick Light',x:lh.x,z:lh.z,rot:lh.ang,r:16});
  S.push({k:'dam',n:'Highcairn Dam',x:RESERVOIR.x+128,z:RESERVOIR.z+138,rot:Math.PI*0.75,len:170,r:0});
  S.push({k:'stadium',n:'Kestrel Ground',x:1240,z:-560,rot:0.2,r:88,w:150,d:112});
  for(const [i,a] of[[0,36.5],[1,38.3],[2,40.1],[3,41.9]].entries()){const t=a[1]*Math.PI/180,p=seaward(Math.cos(t)*3000,Math.sin(t)*3000,22);S.push({k:'crane',n:'Quay crane '+(i+1),x:p.x,z:p.z,rot:p.ang,r:17})}
  for(const [k,x,z] of[['jetty',-2700,1850],['jetty',-2560,2010],['jetty',760,1420],['jetty',860,1440],['jetty',1040,1420]]){const p=seaward(x,z,10);S.push({k:'jetty',n:'Jetty',x:p.x,z:p.z,rot:p.ang,len:46,w:3.4,r:7})}
  const fp=seaward(940,1370,8);S.push({k:'ferryquay',n:'Ferry quay',x:fp.x,z:fp.z,rot:fp.ang,len:60,w:16,r:14});
  S.push({k:'runway',n:'Runway',x:RUNWAY.x,z:RUNWAY.z,rot:0,r:0});
}
// ---- scattered things: trees, street furniture, parked cars ----
const PROP={lamp:0,bench:1,bin:2,bollard:3,busstop:4,signal:5,sign:6,hydrant:7,cabinet:8,fence:9,hedge:10,bale:11,silo:12,container:13,pole:14,cone:15,barrel:16,pallet:17,planter:18,boat:19,umbrella:20,goal:21,skip:22,rock:23,reed:24};
const PROPN=Object.keys(PROP);
function scatter(rng){
  const T=[],P=[],PC=[];W.lampPts=[];
  const nearRoad=(x,z,m)=>{for(const e of W.eGrid.at(x,z)){const E=W.edges[e],c=CONFIG.roads[E.cls];if(segDist(x,z,W.nx[E.a],W.nz[E.a],W.nx[E.b],W.nz[E.b])<c.hw+c.walk+m)return true}return false};
  const inB=(x,z,m)=>{for(const b of W.bGrid.at(x,z)){const c=Math.cos(b.rot),s=Math.sin(b.rot),dx=x-b.x,dz=z-b.z;if(Math.abs(dx*c-dz*s)<b.w/2+m&&Math.abs(dx*s+dz*c)<b.d/2+m)return true}return false};
  const prop=(k,x,z,rot,y,s=1)=>P.push({k:PROP[k],x,z,rot,y:y??terrainH(x,z),s});
  const onCarriageway=(x,z,m)=>{for(const e of W.eGrid.at(x,z)){const E=W.edges[e];if(segDist(x,z,W.nx[E.a],W.nz[E.a],W.nx[E.b],W.nz[E.b])<CONFIG.roads[E.cls].hw+m)return true}return false};
  // street furniture follows the kerb
  for(const E of W.edges){const c=CONFIG.roads[E.cls],ax=W.nx[E.a],az=W.nz[E.a],ux=(W.nx[E.b]-ax)/E.len,uz=(W.nz[E.b]-az)/E.len;const ya=W.ny[E.a],yb=W.ny[E.b];
    const pt=(s,o)=>({x:ax+ux*s-uz*o,z:az+uz*s+ux*o,y:lerp(ya,yb,s/E.len)+(Math.abs(o)>c.hw?(c.walk?0.15:-0.12):0)});const face=Math.atan2(ux,uz);
    const urban=c.walk>0,D=E.dist>=0?CONFIG.districts[E.dist]:null;
    if(urban||E.cls==='motorway'){const gap=E.cls==='motorway'?44:27;let i=0;for(let s=E.trimA+5;s<E.len-E.trimB-3;s+=gap,i++){const side=E.cls==='main'||E.cls==='motorway'?(i%2?1:-1):1;const o=E.cls==='motorway'?(c.hw+1.1)*side:(c.hw+0.45)*side;const p=pt(s,o);prop('lamp',p.x,p.z,face+(side>0?Math.PI/2:-Math.PI/2)+Math.PI,p.y,E.cls==='street'?0.8:1);
        const h=E.cls==='street'?0.8:1;W.lampPts.push(p.x-(-uz)*side*2.2*h*1,p.y+7.6*h,p.z-ux*side*2.2*h,E.dist)}}
    if(urban&&!E.bridge){
      for(const side of[1,-1])for(let s=E.trimA+7;s<E.len-E.trimB-7;s+=rng.r(6,15)){const p=pt(s,(c.hw+0.55)*side),q=rng.f(),st=D?D.style:'';
        if(q<0.10)prop('bin',p.x,p.z,face,p.y);else if(q<0.17&&c.walk>3)prop('bench',p.x,p.z,face+(side>0?-Math.PI/2:Math.PI/2),p.y);else if(q<0.21)prop('cabinet',p.x,p.z,face+Math.PI/2,p.y);else if(q<0.25)prop('hydrant',p.x,p.z,face,p.y);
        else if(q<0.33&&(st==='office'||st==='brick'))for(let i=0;i<4;i++){const b=pt(s+i*1.5,(c.hw+0.35)*side);prop('bollard',b.x,b.z,0,b.y)}
        else if(q<0.56&&st!=='brick'&&st!=='factory'&&c.walk>2)T.push(p.x,p.y,p.z,rng.r(0.62,0.95),rng.f()<0.7?0:1)}
      if(E.cls==='main'&&E.len>60&&rng.chance(0.45)){const p=pt(E.len*0.5,(c.hw+1.5));prop('busstop',p.x,p.z,face-Math.PI/2,p.y);E.bus=1}
      // parked cars along ordinary streets
      if(E.cls==='street'&&D&&D.style!=='farm'){for(const side of[1,-1])for(let s=E.trimA+13;s<E.len-E.trimB-13;s+=rng.r(6.2,17)){if(rng.chance(0.42)){const p=pt(s,(c.hw-0.97)*side);PC.push({x:p.x,z:p.z,y:p.y,rot:side>0?face+Math.PI:face,m:rng.i(0,11),c:rng.f(),id:PC.length})}}}
    }
    if(!urban&&E.cls==='country'){for(let s=10;s<E.len;s+=42){if(rng.chance(0.75)){const p=pt(s,c.hw+3.2);if(!nearRoad(p.x,p.z,0.6))prop('pole',p.x,p.z,face,terrainH(p.x,p.z))}}}
  }
  // traffic signals at busy junctions
  for(let n=0;n<W.nx.length;n++){const N=W.adj[n];if(W.nsig[n]){for(const e of N){const E=W.edges[e],c=CONFIG.roads[E.cls],o=E.a===n?1:-1,far=E.a===n?E.b:E.a;const ux=(W.nx[far]-W.nx[n])/E.len,uz=(W.nz[far]-W.nz[n])/E.len,t=(E.a===n?E.trimA:E.trimB)+0.6;
      for(let k=0;k<7;k++){const q=t+k*1.6,sx=W.nx[n]+ux*q+uz*(c.hw+0.55),sz=W.nz[n]+uz*q-ux*(c.hw+0.55);if(q>E.len*0.5||onCarriageway(sx,sz,0.42))continue;P.push({k:PROP.signal,x:sx,z:sz,y:W.ny[n]+0.15,rot:Math.atan2(ux,uz),s:1,node:n,edge:e});break}}}}
  // nothing solid may stand on a road, whatever junction it ended up beside
  for(let i=P.length-1;i>=0;i--){const q=P[i];if(q.k!==PROP.signal&&!['reed','rock','umbrella','boat'].includes(PROPN[q.k])&&onCarriageway(q.x,q.z,PROPN[q.k]==='bench'||PROPN[q.k]==='busstop'?0.7:0.25))P.splice(i,1)}
  // a second pole on the other kerb of every crossing with lights, for the red and green man
  for(let n=0;n<W.nx.length;n++)if(W.nsig[n])for(const a of W.arms[n]){const E=a.e,c=CONFIG.roads[E.cls];if(!c.walk||E.len<=40)continue;const t=a.t+3.5,o=c.hw+.5,x=W.nx[n]+a.ux*t-a.uz*o,z=W.nz[n]+a.uz*t+a.ux*o;if(t>E.len*.5||onCarriageway(x,z,.3))continue;P.push({k:PROP.walkpole,x,z,y:W.ny[n]+.15,rot:Math.atan2(a.ux,a.uz),s:1,node:n,edge:E.id})}
  for(let i=T.length-5;i>=0;i-=5)if(onCarriageway(T[i],T[i+2],0.45))T.splice(i,5);
  { const keep=PC.filter(q=>{let n=0;for(const e of W.eGrid.at(q.x,q.z)){const E=W.edges[e],c=CONFIG.roads[E.cls];if(segDist(q.x,q.z,W.nx[E.a],W.nz[E.a],W.nx[E.b],W.nz[E.b])<c.hw+1)n++}return n<2});PC.length=0;keep.forEach((q,i)=>{q.id=i;PC.push(q)}) }
  // yards, gardens
  for(const b of W.buildings){const c=Math.cos(b.rot),s=Math.sin(b.rot),L=(u,v)=>[b.x+u*c+v*s,b.z-u*s+v*c];const r=new RNG(b.seed);
    if(b.garden){const f=b.d/2+b.set-0.7;for(let u=-b.w/2-1;u<b.w/2+1;u+=2){if(Math.abs(u-b.doorOff)<1.4)continue;const[x,z]=L(u+1,f);if(!nearRoad(x,z,0.1)&&!inB(x,z,0.3))prop(b.gate?'hedge':r.f()<0.5||b.seed%3?'hedge':'fence',x,z,b.rot,terrainH(x,z)-0.03,b.gate?1.5:0.8)}
      for(let i=0;i<(b.gate?6:2);i++){const[x,z]=L(r.r(-b.w/2-2,b.w/2+2),r.chance(0.4)?b.d/2+r.r(2,Math.max(2.1,b.set-2)):-b.d/2-r.r(3,9));if(!inB(x,z,1.6)&&!nearRoad(x,z,0.8))T.push(x,terrainH(x,z),z,r.r(0.45,0.85),r.i(0,1))}
      if(r.chance(0.55)&&b.set>5){const[x,z]=L(b.w/2-1.4,b.d/2+b.set-3.6);if(!inB(x,z,1))PC.push({x,z,y:terrainH(x,z)+0.02,rot:b.rot,m:r.i(0,11),c:r.f(),id:PC.length})}}
    if(b.yard){for(let i=0;i<7;i++){const[x,z]=L(r.r(-b.w/2,b.w/2),b.d/2+r.r(1.2,Math.max(1.4,b.set-1.2)));if(Math.abs(x-b.dx)+Math.abs(z-b.dz)<5||inB(x,z,0.5)||nearRoad(x,z,0.5))continue;prop(r.pick(b.use==='farm'?['bale','bale','barrel','pallet']:['pallet','barrel','skip','pallet','cone']),x,z,r.r(0,6),terrainH(x,z))}}
    if(b.t==='barn'&&r.chance(0.8)){for(let i=0;i<r.i(1,3);i++){const[x,z]=L(b.w/2+4+i*5.2,-b.d/4);if(!inB(x,z,2.4)&&!nearRoad(x,z,3))prop('silo',x,z,0)}}
    if(b.t==='shed'&&r.chance(0.5)){const[x,z]=L(-b.w/2-3,-b.d/4);if(!inB(x,z,1.6)&&!nearRoad(x,z,2))prop('silo',x,z,0,undefined,0.7)}
  }
  // container stacks in the port
  { const D=CONFIG.districts[7],c=Math.cos(D.ang),s=Math.sin(D.ang);for(let i=-9;i<=9;i++)for(let j=-20;j<=20;j++){const u=i*14.6,v=j*7.2;const x=D.x+u*c+v*s+60,z=D.z-u*s+v*c+60;if(hyp(x-D.x-70,z-D.z-70)>300||coastAt(x,z)<34||nearRoad(x,z,8)||inB(x,z,8)||W.sites.some(q=>q.r&&hyp(q.x-x,q.z-z)<q.r+9)||(j%5===0)||rng.chance(0.22))continue;const n=rng.i(1,4);for(let k=0;k<n;k++)P.push({k:PROP.container,x,z,y:terrainH(x,z)+k*2.6,rot:D.ang,s:1,c:rng.i(0,7)})}}
  // beach
  for(let i=0;i<900;i++){const a=rng.r(92,118)*Math.PI/180,p={x:Math.cos(a),z:Math.sin(a)},r=coastR(a)+rng.r(-140,60),x=p.x*r,z=p.z*r,cd=coastAt(x,z);if(cd>9&&cd<34&&!nearRoad(x,z,2)&&!inB(x,z,2)&&!W.sites.some(q=>q.r&&hyp(q.x-x,q.z-z)<24)&&P.length&&rng.chance(0.3))prop('umbrella',x,z,rng.r(0,6))}
  for(const q of W.sites)if(q.k==='jetty'){for(let i=0;i<5;i++){const v=8+i*8,sd=i%2?1:-1,s=Math.sin(q.rot),c=Math.cos(q.rot);prop('boat',q.x+s*v+c*sd*3.6,q.z+c*v-s*sd*3.6,q.rot,-0.05,rng.r(0.8,1.15))}}
  // woodland, orchards, reeds, rocks
  const nm={};
  for(let i=0;i<560000&&T.length/5<84000;i++){const x=rng.r(-3700,3700),z=rng.r(-3700,3700),cd=coastAt(x,z);if(cd<26)continue;const h=terrainH(x,z);if(h<1.4)continue;
    const d=districtAt(x,z);const f=fbm(x/420+7,z/420,3);let p=smooth(-0.05,0.24,f)*0.95+0.05;
    if(h>330)p*=smooth(470,330,h);else if(h>90)p=Math.max(p,0.5);
    terrainN(x,z,nm);if(nm.y<0.74)continue;
    if(d>=0){const st=CONFIG.districts[d].style;if(hyp(x-CONFIG.districts[d].x,z-CONFIG.districts[d].z)<CONFIG.districts[d].r)p*=st==='villas'||st==='mountain'?0.8:st==='suburb'||st==='campus'?0.2:st==='marsh'?0.22:st==='farm'?0.04:0.05;else p=parkAt(x,z)?0.75:st==='factory'||st==='port'?0.05:st==='office'||st==='brick'?0.10:0.2}
    if(hyp(x-FARM.x,z-FARM.z)<FARM.r)p*=0.12;
    if(!rng.chance(p))continue;if(nearRoad(x,z,2.6)||inB(x,z,3.2)||riverInfo(x,z)<22&&x<-1300)continue;
    if(Math.abs(z-RUNWAY.z)<130&&Math.abs(x-RUNWAY.x)<680)continue;if(W.sites.some(q=>q.r>20&&hyp(q.x-x,q.z-z)<q.r+6))continue;
    if(hyp(x-RESERVOIR.x,z-RESERVOIR.z)<RESERVOIR.r+20)continue;
    const con=h>85||fbm(x/300-9,z/300+4,2)>0.2;T.push(x,h,z,rng.r(0.85,1.5),con?2:(rng.f()<0.62?0:1))}
  for(let i=0;i<9000;i++){const x=rng.r(1000,2150),z=rng.r(-2150,-950),h=terrainH(x,z);if(h>-0.7&&h<0.75&&!nearRoad(x,z,1))prop('reed',x,z,rng.r(0,6),Math.max(h,-0.25),rng.r(0.7,1.3))}
  for(let i=0;i<5000;i++){const x=rng.r(-3700,3700),z=rng.r(-3700,3700),h=terrainH(x,z);if(h<-0.6||h>500)continue;terrainN(x,z,nm);const cd=coastAt(x,z);if((nm.y<0.87||(cd<14&&cd>-6&&Math.abs(Math.atan2(z,x)*57.3-105)>16))&&!nearRoad(x,z,2.5)&&!inB(x,z,2))prop('rock',x,z,rng.r(0,6),h-0.25,rng.r(0.5,2.6))}
  // field hedges in farmland
  W.fields=[];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const x=-2380+i*165+rng.r(-12,12),z=-200+j*150+rng.r(-12,12);if(coastAt(x,z)<150||x>-1830||terrainH(x,z)<2||hyp(x-FARM.x,z-FARM.z)>FARM.r+10)continue;W.fields.push({x,z,w:rng.r(118,146),d:rng.r(104,132),a:rng.r(-0.1,0.1),crop:rng.i(0,3)})}
  for(const f of W.fields){for(let u=-f.w/2;u<f.w/2;u+=2.05)for(const v of[-f.d/2,f.d/2]){if(rng.chance(0.12))continue;const c=Math.cos(f.a),s=Math.sin(f.a),x=f.x+u*c+v*s,z=f.z-u*s+v*c;if(!nearRoad(x,z,1.4)&&!inB(x,z,2.5)&&terrainH(x,z)>1.5)prop('hedge',x,z,f.a,terrainH(x,z)-0.15,1.15)}
    for(let i=0;i<(f.crop===2?9:0);i++){const x=f.x+rng.r(-f.w/2.4,f.w/2.4),z=f.z+rng.r(-f.d/2.4,f.d/2.4);if(!nearRoad(x,z,3)&&!inB(x,z,3))prop('bale',x,z,rng.r(0,6))}}
  W.trees=new Float32Array(T);W.nTrees=T.length/5;W.props=P;W.parked=PC;
  W.pGrid=new Grid(64);P.forEach((p,i)=>W.pGrid.add(i,p.x,p.z,p.x,p.z));
  W.cGrid=new Grid(64);PC.forEach((p,i)=>W.cGrid.add(i,p.x,p.z,p.x,p.z));
  W.tGrid=new Grid(64);for(let i=0;i<W.nTrees;i++)W.tGrid.add(i,T[i*5],T[i*5+2],T[i*5],T[i*5+2]);
}
// steps so the loading screen can breathe between them
const GEN_STEPS=[
  ['Raising the island',()=>{W.genNotes=[];W.lm={};seedNoise(CONFIG.seed);genTerrain()}],
  ['Laying roads',()=>{buildRoads(new RNG(CONFIG.seed+11))}],
  ['Placing landmarks',()=>{placeSites(new RNG(CONFIG.seed+12))}],
  ['Building fourteen districts',()=>{placeBuildings(new RNG(CONFIG.seed+13))}],
  ['Planting woods and streets',()=>{scatter(new RNG(CONFIG.seed+14));W.ready=true}],
];
