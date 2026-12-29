import fs from 'node:fs'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {streetLights,city} from '../src/city.js'
import {prepare} from '../src/surfaces.js'
import {addLandingDoor} from '../src/bedrooms.js'
import {materials} from '../src/assets.js'
import {edition,design} from '../src/schemes.js'
import {room} from '../src/room.js'
global.document={createElement:tag=>createCanvas(1,1)}
fs.mkdirSync('study',{recursive:true})
const scene=new T.Scene(),house=room(scene,'dusk')
const all=prepare(house.flat)
let nodes=0,indices=0,meshes=[],chunks=[],lights=[]
const generated=new Set()
function writePattern(map){
 const {width,height,data}=map.image
 // The seating uses linear DataTextures, with row zero at the bottom.
 const canvas=createCanvas(width,height),ctx=canvas.getContext('2d')
 const pixels=ctx.createImageData(width,height)
 for(let y=0;y<height;y++)
  pixels.data.set(data.subarray(4*y*width,4*(y+1)*width),4*(height-1-y)*width)
 ctx.putImageData(pixels,0,0)
 fs.writeFileSync('study/'+map.name+'.png',canvas.toBuffer('image/png'))
 generated.add(map.name)
}
function save(o,trace){
 const m=o.material,g=o.geometry,{position:p,normal:n,uv}=g.attributes,count=p.count
 const v=new T.Vector3(),mat=new T.Matrix3().getNormalMatrix(o.matrixWorld)
 let spare=0,kind=o.userData.contactOnly?2:0
 for(let c=o;c;c=c.parent){
  if(c.userData.spare)spare=c.userData.spare
  if(c===house.list.trial.g)kind=3
  else if(c===house.list.sofa.g)kind=1
  else if(c===house.list.cart3.g)kind=4
  else if(c===house.list.cart2.g)kind=5
  else if(c.userData.piece?.decor)kind=c.visible?6:10
  else if(Object.values(house.list).some(k=>k.g===c))kind=2
 }
 if(spare)kind=6+Math.min(spare,3)
 const vertices=new Float32Array(count*8)
 for(let i=0;i<count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(vertices,i*8)
  if(n)v.fromBufferAttribute(n,i).applyMatrix3(mat).normalize().toArray(vertices,i*8+3)
  if(uv){vertices[i*8+6]=uv.getX(i);vertices[i*8+7]=uv.getY(i)}
 }
 let idx=Uint32Array.from(g.index?.array||Array.from({length:count},(_,i)=>i))
 if(o.matrixWorld.determinant()<0)for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]]
 const c=m.color?.toArray()||[.02,.02,.02]
 const data={name:o.name||o.parent.name,color:c,tex:m.map?.name||'',rough:m.roughness??.1,metal:m.metalness??0,type:m.type,opacity:m.opacity,kind,count,tris:idx.length/3,start:nodes,idx:indices,screen:!!o.isReflector,light:m.isMeshBasicMaterial}
 if(process.env.RENDER){
  if(m.map?.isDataTexture&&data.tex&&!generated.has(data.tex))writePattern(m.map)
  data.finish=m.name
  if(m.emissive?.getHex())data.emission=m.emissive.toArray().map(v=>v*m.emissiveIntensity)
  for(let c=o;c;c=c.parent)if(c.userData.piece){
   const id=c.userData.piece.id
   data.piece=design(house.list[id],{edition:spare?spare-1:edition(id,'dusk')}).name
  }
 }
 if(trace){
  const average=data.tex==='oak'?[.24,.137,.097]:data.tex==='veneer'?[.45,.39,.3]:[1,1,1]
  chunks.push(new Uint32Array([count,idx.length/3,kind]),new Float32Array(c.map((v,j)=>v*average[j])),vertices,idx)
  nodes+=count;indices+=idx.length
 }
 meshes.push(data)
 if(process.env.RENDER){
  fs.writeSync(out,vertices);fs.writeSync(out,idx)
 }
}
const out=process.env.RENDER&&fs.openSync('study/blender.bin','w')
for(const o of all)save(o,true)
if(out){
 fs.writeFileSync('study/city.png',city().image.toBuffer('image/png'))
 fs.writeFileSync('study/roadGlow.png',streetLights().image.toBuffer('image/png'))
 house.flat.traverse(o=>{if(o.isMesh&&(!o.material.isMeshStandardMaterial||o.material.transparent))save(o,false)})
 const gate=new T.Group()
 addLandingDoor(gate,materials())
 for(const obj of prepare(gate))save(obj,false)
 fs.closeSync(out);fs.writeFileSync('study/model.json',JSON.stringify(meshes))
}
const buf=Buffer.concat([new Uint32Array([all.length,nodes,indices/3]),...chunks].map(v=>Buffer.from(v.buffer)))
fs.writeFileSync('study/scene.bin',buf)
console.log(all.length,'meshes',nodes,'vertices',indices/3,'faces')

// Same four visibility modes as step() in main.js. Bit positions represent
// downstairs, downstairs near stairs, upstairs, upstairs near stairs.
const visibility=all.map(o=>{
 let root=o
 while(root.parent!==house.flat)root=root.parent
 if(root.name.startsWith('二层'))return 14
 if(root.name.startsWith('一层'))return 11
 return ['开放厨房','入户玄关','洗衣阳台'].includes(root.name)?3:15
})
fs.writeFileSync('study/visibility.bin',Buffer.from(visibility))
