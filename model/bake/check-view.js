// Regression checks for independent near, middle and far depth layers.
// Compare lateral displacement in a fixed, level camera. Values describe
// only the geometry of the reconstruction, not distances measured on site.
import * as T from 'three'
import assert from 'node:assert/strict'
export function checkView(flat){
 const world=flat.getObjectByName('室外 · 街道与楼群')
 assert(world)
 flat.traverse(o=>{if(o.isMesh)assert.notEqual(o.material.name,'view','Window print was reintroduced')})
 const surfaces=world.children
 for(const o of surfaces){
  const a=o.geometry.attributes
  assert(a.uv&&a.uv.count===a.position.count)
  for(const b of [a.position,a.uv])assert(b.array.every(Number.isFinite),o.name)
 }
 const street=surfaces.find(o=>o.material.map.name==='avenue')
 const balcony=surfaces.filter(o=>o.name.includes('弧形阳台'))
 assert(street&&balcony.length)
 const aim=(mesh,desired)=> {
  let match,best=Infinity
  const {position:p}=mesh.geometry.attributes
  for(let k=0;k<p.count;k++){
   const a=new T.Vector3().fromBufferAttribute(p,k)
   const d=a.distanceToSquared(desired)
   if(d<best){match=a;best=d}
  }
  return match
 }
 const lens=new T.PerspectiveCamera(66,1.5,.027,1800)
 function pixelShift(a){
  const project=x=>{
   lens.position.set(x,1.48,-2.34)
   lens.updateMatrixWorld()
   return 600*a.clone().project(lens).x
  }
  return Math.abs(project(.6)-project(-.6))
 }
 const target=new T.Vector3(18,1,-53)
 const box=balcony.map(o=>aim(o,target)).sort((a,b)=>a.distanceToSquared(target)-b.distanceToSquared(target))[0]
 const road=aim(street,new T.Vector3(-20,-43,-97))
 const far=aim(street,new T.Vector3(8,5,-350))
 const shifts=[new T.Vector3(.705,.95,-3.874),box,road,far].map(pixelShift)
 assert(shifts.every((px,i)=>i===0||px<shifts[i-1]))
 assert(Math.abs(road.y+43)<.01&&far.z< -290&&box.z> -70)
 console.log('1200px width / 1.2m lateral movement: glass, balcony, street, distant roofline (px)', shifts.map(x=>x.toFixed(2)))
}
