import * as T from 'three'
import {createAvatar} from '../src/avatar.js'
import assert from 'node:assert/strict'
const {group,pose}=createAvatar()
group.updateMatrixWorld(true)
let mesh,draws=0
group.traverse(o=>{if(o.isSkinnedMesh)mesh=o;if(o.isMesh)draws++})
const {skinWeight,position}=mesh.geometry.attributes
for(let i=0;i<skinWeight.count;i++){
  const w=new T.Vector4().fromBufferAttribute(skinWeight,i)
  assert(Math.abs(w.x+w.y+w.z+w.w-1)<1e-6)
}
let lo=1,hi=-1,n=0
const soles=[]
for(let i=0;i<position.count;i++)if(position.getY(i)<3)soles.push(i)
const height=new T.Box3().setFromObject(mesh,true).max.y
assert(Math.abs(height-1.71)<.005)
for(const [forward,right] of [[1,0],[0,-1],[.6,.8],[-1,0],[-1,-1]]){
 for(const speed of [0,.2,.45,.7,.8,.9,1]){
  for(let i=0;i<120;i++){
   pose(2*Math.PI*i/120,speed,{forward,right,dt:.04})
   group.updateMatrixWorld(true)
   let minY=20
   for(const id of soles){
     const point=mesh.getVertexPosition(id,new T.Vector3()).applyMatrix4(mesh.matrixWorld)
     minY=Math.min(minY,point.y)
   }
   assert(Math.abs(minY)<.0005)
   lo=Math.min(lo,minY)
   hi=Math.max(hi,minY)
   n++
  }
 }
}
console.log({n,lo,hi,height,draws,vertices:position.count,triangles:mesh.geometry.index.count/3})
