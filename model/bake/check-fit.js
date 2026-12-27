// Measure the assembled meshes in world metres. A design value in a factory
// can still be wrong after rotation, scaling or translation into the room.
import * as T from 'three'
import assert from 'node:assert/strict'

export function checkFit(root,list,valid) {
  root.updateMatrixWorld(true)
  const dims = o => new T.Box3().setFromObject(o,true).getSize(new T.Vector3())
  const near = (actual,expected) => assert(Math.abs(actual-expected)<.0001,
    'Expected '+expected+' m, got '+actual+' m')
  const desk=dims(list.table.g.children[0])
  near(desk.x,.80)
  near(desk.z,1.20)
  const dining=dims(list.dining.g.children[0])
  near(dining.x,1.2);near(dining.z,1.2);near(dining.y,.75)
  for(const id of ['bar-a','bar-b']){
    const size=dims(list[id].g.children[0])
    assert(Math.abs(size.y-.90)<.002 && Math.abs(size.x-.45)<.002 && Math.abs(size.z-.44)<.002)
  }
  const beds=[]
  root.traverse(o=>{if(o.name==='床垫')beds.push(new T.Box3().setFromObject(o,true))})
  assert.equal(beds.length,3)
  for(const box of beds) {
    const center=box.getCenter(new T.Vector3())
    const size=box.getSize(new T.Vector3())
    near(size.x,2)
    near(size.z,center.y>2.95?2:1.80)
    if(center.y>2.95) {
      assert(box.min.z+4.470>1.80)
      assert(valid(-4,-4.1,2.95))
    } else if(center.z>4) {
      assert(8.815-box.max.z>1.20)
      assert(valid(-4,8.15,0))
    } else {
      assert(valid(-4,-1.95,0))
    }
  }
  const kitchen=root.getObjectByName('开放厨房')
  const counter=(x,z)=>{
    const ray=new T.Raycaster(new T.Vector3(x,1.30,z),new T.Vector3(0,-1,0))
    return ray.intersectObject(kitchen,true)[0].point.y
  }
  near(counter(1.3,7.41),.901)
  near(counter(2.30,5.50),.811)
  console.log('Balcony table, mattresses, window passages and split-level countertop verified')
}
