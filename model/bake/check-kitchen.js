// Geometry checks are made against the solids, without depending on the
// visibility of the corner in a particular screenshot.
import * as T from 'three'
import assert from 'node:assert/strict'

export function checkKitchen(root,valid){
  root.updateWorldMatrix(true,true)
  const kitchen=root.getObjectByName('开放厨房')
  assert(kitchen)
  function cast(origin,direction){
    const ray=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction))
    const [hit]=ray.intersectObject(kitchen,true).filter(h=>!h.object.renderOrder)
    assert(hit,'Unsealed plane from '+origin)
    return hit
  }
  // Locate the appliance, perpendicular front return, deep cheek and glazing.
  const left=[-1,0,0],north=[0,0,1]
  const fridge=cast([-.61,1.23,7.35],left)
  const corner=cast([-1.30,1.23,7.41],north)
  const cheek=cast([-.52,1.23,8.18],left)
  const glass=cast([-.24,1.40,7.72],north)
  const sill=cast([-.24,.45,7.72],north)
  const width=cheek.point.x-fridge.point.x
  const depth=glass.point.z-corner.point.z
  assert(width>.18&&width<.29)
  assert(depth>.65&&depth<.95)
  assert(glass.object.material.transparent&&glass.point.z>sill.point.z)
  for(const y of [.05,.57,1.38,2.22]){
    assert(Math.abs(cast([-1.3,y,7.45],north).point.z-corner.point.z)<.005)
    assert(Math.abs(cast([-.68,y,8.19],left).point.x-cheek.point.x)<.005)
  }
  for(const z of [7.84,8.07,8.20]){
    const ground=cast([-.47,.7,z],[0,-1,0]).point.y
    assert(Math.abs(ground)<.002&&valid(-.47,z,0))
    assert(!valid(-1.26,z,0))
  }
  assert(!valid(-.47,8.36,0))
  for(let i=0;i<=18;i++)assert(valid(-1.18-i*.10,4.681,0),'Bedroom path obstructed at '+i)
  console.log('Kitchen return and depth (mm)',Math.round(1000*width),Math.round(1000*depth),'floor, sill and bedroom path OK')
}
