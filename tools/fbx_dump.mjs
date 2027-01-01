// one avatar's fbx -> json summary + raw arrays. node fbx.mjs in.fbx outprefix
import fs from 'fs';// needs: npm i three
import * as T from '../node_modules/three/build/three.module.js';
globalThis.self=globalThis;globalThis.window=globalThis;globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){},style:{}})};
const {FBXLoader}=await import('../node_modules/three/examples/jsm/loaders/FBXLoader.js');
const b=fs.readFileSync(process.argv[2]);const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');g.updateMatrixWorld(true);
const bones={},M=[];g.traverse(o=>{if(o.isBone||/^Bip/.test(o.name)){const e=o.matrixWorld.elements;if(!bones[o.name])bones[o.name]={p:[e[12],e[13],e[14]],par:o.parent&&o.parent.name}}if(o.isMesh)M.push(o)});
const out={bones,meshes:[]};let off=0;const parts=[];const put=a=>{const u=Buffer.from(a.buffer,a.byteOffset,a.byteLength);parts.push(u);const r=[off,a.length];off+=u.length;return r};
for(const m of M){const G=m.geometry,n=G.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),v=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(m.matrixWorld);for(let i=0;i<n;i++){v.fromBufferAttribute(G.attributes.position,i).applyMatrix4(m.matrixWorld);P.set([v.x,v.y,v.z],i*3);v.fromBufferAttribute(G.attributes.normal,i).applyMatrix3(nm).normalize();N.set([v.x,v.y,v.z],i*3)}
 const mats=[].concat(m.material).map(x=>({name:x.name,map:x.map&&x.map.name}));const o={name:m.name,parent:m.parent&&m.parent.name,n,mats,groups:G.groups,P:put(P),N:put(N),U:put(new Float32Array(G.attributes.uv.array))};if(G.attributes.skinIndex){o.SI=put(new Float32Array(G.attributes.skinIndex.array));o.SW=put(new Float32Array(G.attributes.skinWeight.array));o.bones=m.skeleton.bones.map(x=>x.name)}out.meshes.push(o)}
fs.writeFileSync(process.argv[3]+'.json',JSON.stringify(out));fs.writeFileSync(process.argv[3]+'.bin',Buffer.concat(parts));
console.log(out.meshes.map(m=>m.name+' '+m.n/3+' tris '+JSON.stringify(m.mats)+' skin '+!!m.SI).join('\n'));if(process.argv[4])for(const k in bones)console.log(k,bones[k].p.map(x=>x.toFixed(1)).join(' '),'<',bones[k].par);
