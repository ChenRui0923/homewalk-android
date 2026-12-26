import {Box3,Vector3} from 'three'
import assert from 'node:assert/strict'
import {prepare} from '../src/surfaces.js'

// Inspect the actual solids in the model, before batching can hide part boundaries.
// Opposing faces may touch. Two plates occupying the same volume are a defect.
export function checkPanels(root){
 const meshes=prepare(root),epsilon=0.00001
 let wardrobes=0,panels=0
 root.traverse(group=>{
  if(group.name!=='衣柜')return
  wardrobes++
  const boxes=group.children.filter(o=>o.isMesh&&!o.material.transparent)
     .map(o=>new Box3().setFromObject(o))
  const overlap=new Vector3()
  boxes.forEach((a,i)=>{
   for(const b of boxes.slice(i+1)){
    a.clone().intersect(b).getSize(overlap)
    assert.ok(Math.min(...overlap.toArray())<epsilon,
      'Overlap inside wardrobe at '+group.position.toArray().join(', '))
   }
  })
 })
 assert.equal(wardrobes,3)
 for(const o of meshes){
  if(o.material.map?.name!=='veneer')continue
  const g=o.geometry
  // The rotated dining insert has a tessellated face rather than six box sides.
  const insert=o.userData.large&&o.parent===root
  if(g.type!=='BoxGeometry'&&!insert)continue
  panels++
  const {position:p,uv}=g.attributes,idx=g.index
  for(let k=0;k<idx.count;k+=3){
   const a=idx.getX(k),b=idx.getX(k+1),c=idx.getX(k+2)
   const du=uv.getX(b)-uv.getX(a),dv=uv.getY(b)-uv.getY(a)
   const su=uv.getX(c)-uv.getX(a),sv=uv.getY(c)-uv.getY(a)
   const uLen=Math.hypot(du,dv),pLen=Math.hypot(p.getX(b)-p.getX(a),p.getY(b)-p.getY(a),p.getZ(b)-p.getZ(a))
   assert.ok(uLen<=pLen*1.01+epsilon,'UV jump on '+o.parent.name)
   if(insert)assert.ok(Math.abs(du*sv-dv*su)>1e-12,'Degenerate UV on dining cabinet')
  }
 }
 assert.ok(panels>80)
 console.log(wardrobes,'wardrobes,',panels,'veneer panels verified')
}
