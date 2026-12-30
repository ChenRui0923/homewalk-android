import * as T from 'three'
import assert from 'node:assert/strict'
import {partition} from '../src/laundry.js'
import {batch} from '../src/surfaces.js'

// Test the first surface a person can see, including coincident faces from
// independent room groups. Do not count the contact-shadow decals as flooring.
export function checkSurfaces(flat,valid,list) {
  const all=[]
  flat.traverse(o=>{
    if(o.isMesh && !o.material.transparent && o.material.isMeshStandardMaterial)
      all.push(o)
  })
  const ray=new T.Raycaster()
  function surface(origin,dir,max=4) {
    ray.set(new T.Vector3(...origin),new T.Vector3(...dir))
    ray.far=max
    const hits=ray.intersectObjects(all,false)
    if(!hits.length)return null
    const hit=hits[0]
    for(const other of hits) {
      if(other.distance-hit.distance>.00008)break
      assert.equal(other.object.id,hit.object.id,'Overlapping surfaces at '+hit.point.toArray())
    }
    return hit
  }
  // The tea counter must have a real opening, including after batching.
  for(const [x,y] of [[1.57,.867],[1.59,.870],[1.735,.7135],[1.816,.7175]]){
    const hit=surface([x,1.02,-3.272],[0,-1,0],.4)
    assert(hit&&Math.abs(hit.point.y-y)<.002,'Tea basin profile at '+x)
  }
  // Leave the full 1.54 m between the wall finishes, also beside the washer.
  for(const x of [-2.928,-3.32,-4.135,-4.714,-4.973]) {
    assert(valid(x,-2.57,0))
    const hit=surface([x,.384,-3.016],[0,0,1])
    assert(Math.abs(hit.point.z-partition.laundry)<.001)
    assert(Math.abs(hit.point.z+3.90-1.54)<.001)
  }
  for(const [y,xs,zs] of [
   [0,[-4.68,-4.21,-3.61,-3.26],[-2.18,-2.01,-1.89]],
   [2.95,[-3.071,-2.82,-2.51], [.975,1.018,1.073,1.12]],
   [0,[-5.11,-4.63,-4.04,-3.31],[8.207,8.267,8.499,8.669]]
  ])for(const x of xs)for(const z of zs) {
    const floor=surface([x,y+.018,z],[0,-1,0],.08)
    assert(floor&&Math.abs(floor.point.y-y)<.0001 && floor.object.material.map?.name==='oak',
      'Oak floor interrupted at '+[x,y,z])
  }
  // The wall behind the winders has one finish face across the floor line.
  const rear=flat.getObjectByName('楼梯通高背墙')
  assert(rear)
  for(const y of [2.565,2.709,2.71,2.711,3.026]){
    const hit=surface([-3.524,y,3.813],[0,0,1],.35)
    assert(hit && hit.object===rear && Math.abs(hit.point.z-4.04)<.0001)
  }
  // The shower wall to the left is solid. Only the smaller right casement
  // admits a horizontal ray, between the elevated sill and the head.
  for(const z of [2.3,2.62,3.02,3.55,3.88])for(const y of [.911,1.463,2.351]){
    const wall=surface([-5.686,y,z],[-1,0,0],.65)
    if(z===2.62 && y===1.463)assert.equal(wall,null)
    else assert(wall && Math.abs(wall.point.x+5.86)<.001)
  }
  // Both floors have the same facade coordinates. Compare the clear
  // aperture and all four frame edges relative to each finished floor.
  for(const level of [.12,2.95]) {
    function checkCasement(y,z,x){
      const hit=surface([-5.69,level+y,z],[-1,0,0],.45)
      if(x===null)assert.equal(hit,null)
      else assert(hit && Math.abs(hit.point.x-x)<.0002,'WC casement '+[level,y,z,x])
    }
    for(const z of [2.34,2.946,3.31])checkCasement(1.33,z,-5.86)
    for(const z of [2.375,2.91])checkCasement(1.33,z,-5.981)
    for(const z of [2.45,2.64,2.834]) {
      for(const y of [.956,2.148])checkCasement(y,z,-5.86)
      for(const y of [1.018,2.096])checkCasement(y,z,-5.981)
      for(const y of [1.085,1.33,2.02])checkCasement(y,z,null)
    }
  }
  assert(valid(-4.09,8.50,0)&&!valid(-2.77,8.50,0)&&!valid(-4.09,8.91,0))
  const right=flat.getObjectByName('洞洞板右侧白柜')
  const end=new T.Box3().setFromObject(right,true)
  assert(Math.abs(end.max.x+2.19)<.005 && end.max.x-end.min.x>.31)
  const arms=[]
  list.sofa.g.traverse(o=>{if(o.name==='翻卷扶手')arms.push(o)})
  assert.equal(arms.length,2)
  for(const arm of arms){
    assert(arm.matrixWorld.determinant()>0,'Reflected arm would lose its visible face during batching')
    // A closed oriented surface pairs every directed edge with its reverse,
    // including the duplicate vertices used for cap normals and the UV seam.
    const geom=arm.geometry,pos=geom.getAttribute('position'),v=new T.Vector3()
    const coords=Array.from({length:pos.count},(_,i)=>v.fromBufferAttribute(pos,i).toArray()
      .map(a=>Math.round(a*1e5)).join(','))
    const pending=new Map()
    for(let i=0;i<geom.index.count;i+=3)for(let k=0;k<3;++k){
      const a=coords[geom.index.getX(i+k)],b=coords[geom.index.getX(i+(k+1)%3)]
      const key=a<b?a+';'+b:b+';'+a
      pending.set(key,(pending.get(key)||0)+(a<b?1:-1))
    }
    assert([...pending.values()].every(n=>!n),'Unpaired edges on leather arm')
    // An inside-out mesh can still have every edge paired.
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
    let volume=0
    for(let i=0;i<geom.index.count;i+=3) {
      a.fromBufferAttribute(pos,geom.index.getX(i))
      b.fromBufferAttribute(pos,geom.index.getX(i+1))
      c.fromBufferAttribute(pos,geom.index.getX(i+2))
      volume+=a.dot(b.cross(c))/6
    }
    assert(volume>0,'Inward-facing leather arm')
  }
  // A nested trim mesh used to disappear when its parent was batched.
  const sofa=list.sofa.g.children[0]
  const count=()=>{
    let triangles=0
    sofa.traverse(o=>{
      if(o.isMesh)triangles+=(o.geometry.index||o.geometry.attributes.position).count/3
    })
    return triangles
  }
  const before=count()
  batch(sofa)
  assert.equal(count(),before,'Sofa faces lost during batching')
  console.log('Laundry wall, floor seams, WC aperture, external alcove, cabinet end and sofa arms verified')
}
