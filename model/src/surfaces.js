import * as T from 'three'
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import {mergeVertices,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {map} from './maps.js'
// Preserve a regular grid for irradiance, with extra bands at rounded edges.
export function cabinet(w,h,d,r=0){
 const sides=[w,h,d],R=Math.min(...sides)*.49
 const rad=Math.min(R,r),bevel=rad>.0006?2:0
 const steps=sides.map(l=>Math.max(1,Math.round(l/(l>1.08?.066:.061)))+bevel*2)
 const g=new T.BoxGeometry(w,h,d,...steps)
 if(!bevel)return g
 const {position:p,normal:n,uv}=g.attributes
 for(let i=0;i<p.count;i++){
  const f=[n.getX(i),n.getY(i),n.getZ(i)],q=[p.getX(i),p.getY(i),p.getZ(i)],ex=[0,0,0]
  for(let j=0;j<3;j++){
   const a=sides[j]*.5,k=steps[j],sg=Math.sign(q[j]),t=Math.round(k*.5*(1-Math.abs(q[j])/a))
   const u=t<bevel?rad*t/bevel : rad+(a-rad)*(t-bevel)/(k*.5-bevel)
   q[j]=sg*(a-u);ex[j]=sg*Math.max(0,rad-u)
  }
  const L=Math.hypot(...ex)||1
  for(let j=0;j<3;j++){q[j]+=ex[j]*(rad/L-1);ex[j]/=L}
  p.setXYZ(i,...q);n.setXYZ(i,...ex)
  const [x,y,z]=q
  uv.setXY(i,.5+(f[0]?-f[0]*z/d:(f[2]||1)*x/w),.5+(f[1]?-f[1]*z/d:y/h))
 }
 return g
}
// Use one projection per panel face. Smooth normals change direction within
// millimetres on a bevel and must not select a different UV axis mid-triangle.
// BoxGeometry creates independent vertex blocks in +X,-X,+Y,-Y,+Z,-Z order.
function veneerUV(g,world){
 const {position:p,normal:n,uv}=g.attributes
 const origin=new T.Vector3().setFromMatrixPosition(world),size=new T.Vector3()
 g.computeBoundingBox();g.boundingBox.getSize(size)
 const box=g.type==='BoxGeometry'&&g.groups.length===6
 const xEnd=box?g.index.getX(g.groups[2].start):0
 const yEnd=box?g.index.getX(g.groups[4].start):0
 const barrel=g.type==='CylinderGeometry'
 const circumference=Math.PI*Math.max(size.x,size.z)
 for(let i=0;i<p.count;i++){
  // Positions and face axes must share a coordinate system even on rotated
  // doors and the dining room insert. The offset varies the cut of the wood.
  const x=origin.x+p.getX(i),y=origin.y+p.getY(i),z=origin.z+p.getZ(i)
  const top=box?i>=xEnd&&i<yEnd:Math.abs(n.getY(i))>.52
  const end=box?i<xEnd:Math.abs(n.getX(i))>Math.abs(n.getZ(i))
  const along=barrel&&!top?origin.z+uv.getX(i)*circumference:end?z:x
  const u=top?(size.x>size.z?x:z):(size.y<.38?along:y)
  const v=top?(size.x>size.z?z:x):(size.y<.38?y:along)
  uv.setXY(i,u/1.36,v*.95)
 }
}
export function prepare(flat){
 flat.updateWorldMatrix(true,true)
 const seen=new Set(),texCoord=new T.Vector3(),geoList=[]
 flat.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshStandardMaterial||o.material.transparent)return
   if(seen.has(o.geometry))o.geometry=o.geometry.clone()
   seen.add(o.geometry)
   const m=o.material
   if(o.userData.large)o.geometry=mergeVertices(new TessellateModifier(.106,13).modify(o.geometry),.0001)
   const g=o.geometry
   if(!g.attributes.normal)g.computeVertexNormals()
   const {position:p,uv}=g.attributes
   if(m.name==="油蜡牛皮"){
    m.bumpMap=null;m.normalMap=map('hide');m.normalScale.set(.16,.16)
   }
   if(uv&&!o.userData.memberUV&&m.map?.name==='veneer')veneerUV(g,o.matrixWorld)
   if(uv&&m.map?.name==='oak'){
    for(let i=0;i<p.count;i++){
      const v=texCoord.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
      uv.setXY(i,v.x/2.15+.42,-v.z/2.28+.28)
    }
   }
   geoList.push(o)
 })
 return geoList
}
export function batch(root){
 const batches=new Map()
 for(const item of root.children.slice()){
  if(!item.isMesh||!item.material.isMeshStandardMaterial||item.material.transparent||!item.geometry.attributes.uv||item.userData.keep)continue
  let set=batches.get(item.material)
  if(!set){set=[];batches.set(item.material,set)}
  set.push(item)
 }
 for(const [mat,parts] of batches){
  if(parts.length<2)continue
  const g=mergeGeometries(parts.map(item=>{
    item.updateMatrix()
    const obj=item.geometry
    if(!obj.index)obj.setIndex(Array.from({length:obj.attributes.position.count},(_,i)=>i))
    return obj.applyMatrix4(item.matrix)
  }))
  if(!g)continue
  root.remove(...parts);root.add(new T.Mesh(g,mat))
 }
 for(const o of root.children)if(o.isGroup)batch(o)
}
