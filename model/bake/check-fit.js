// Measure the assembled meshes in world metres. A design value in a factory
// can still be wrong after rotation, scaling or translation into the room.
import * as T from 'three'
import assert from 'node:assert/strict'

export function checkFit(root,list,valid) {
  root.updateMatrixWorld(true)
  const dims = o => new T.Box3().setFromObject(o,true).getSize(new T.Vector3())
  const near = (actual,expected) => assert(Math.abs(actual-expected)<.0001,
    'Expected '+expected+' m, got '+actual+' m')
  // Exclude the soft contact shadows from all physical measurements.
  const body=id=>new T.Box3().setFromObject(list[id].g.children[0],true)
  const sofa=body('sofa'),frame=new T.Box3()
  const sofaSize=sofa.getSize(new T.Vector3())
  near(sofaSize.z,3);near(sofaSize.x,1);near(sofaSize.y,.90)
  list.sofa.g.traverse(o=>{
    if(!o.isMesh)return
    const box=new T.Box3().setFromObject(o,true)
    if(o.name==='扶手外板')frame.union(box)
    if(o.name==='翻卷扶手')near(box.max.y,.67)
    if(o.name==='绗缝座垫')near(box.max.y,.45)
    if(o.name==='承托底框')near(box.min.y,.12)
  })
  near(frame.max.z-frame.min.z,2.70)
  for(const [id,h] of [['cart2',.563],['cart3',.86]]){
    const box=body(id),size=box.getSize(new T.Vector3())
    near(size.z,.3);near(size.x,.4);near(size.y,h)
    near(sofa.min.z-box.max.z,.060);near(box.min.z+2.10,.060)
    near(box.min.y,0)
  }
  const table=body('tray'),size=table.getSize(new T.Vector3())
  // The round tray has a discretised rim, compare its full local diameter.
  const tray=list.tray.g.children[0].clone()
  tray.rotation.set(0,0,0)
  near(dims(tray).x,.40);near(dims(tray).z,.40);near(size.y,.50)
  assert(table.min.z-sofa.max.z>.069)
  console.log('Sofa frame, leather, seat, arms, cane carts, tray and side gaps verified')
  const cabinet=new T.Box3().setFromObject(list.cart2.g.children[1],true)
  const newEnd=new T.Box3().setFromObject(list.tray.g.children[1],true)
  const lamp=new T.Box3().setFromObject(list.fern.g.children[1],true)
  near(cabinet.max.y,.575);near(lamp.min.y,cabinet.max.y)
  near(sofa.min.z-cabinet.max.z,.06)
  assert(newEnd.min.z-sofa.max.z>.069)
  near(newEnd.max.y,.50);near(body('cup').min.y,.488)
  near(body('runner').max.y,.748)
  for(const id of ['teaset','teaPlate','teaTools'])near(body(id).min.y,.748)
  const option=(id,n)=>new T.Box3().setFromObject(list[id].g.children[n],true)
  const board=option('tray',2),bs=board.getSize(new T.Vector3())
  near(bs.x,.375);near(bs.y,.47);near(bs.z,.78)
  near(option('cart2',2).max.y,.46)
  near(option('tree',1).max.y,2.01983)
  const carpet=option('rug',3).getSize(new T.Vector3())
  near(carpet.x,2);near(carpet.z,2.90)
  for(const id of ['opal','volumes'])near(body(id).min.y,.47)
  console.log('Olive tree, console, lamp, book stack, wine table and rug verified')
  const coffee=body('coffee')
  near(coffee.max.y,.35)
  for(const id of ['citrus','folio'])near(body(id).min.y,coffee.max.y)
  const gap=sofa.min.x-coffee.max.x
  assert(gap>.44&&gap<.46)
  console.log('Tide cabinet, table, supports and '+Math.round(gap*1000)+' mm sofa clearance verified')
  const desk=dims(list.table.g.children[0])
  near(desk.x,.80)
  near(desk.z,1.20)
  const dining=dims(list.dining.g.children[0])
  near(dining.x,1.2);near(dining.z,1.2);near(dining.y,.75)
  for(const id of ['bar-a','bar-b']){
    const size=dims(list[id].g.children[0])
    assert(Math.abs(size.y-.71)<.002 && Math.abs(size.x-.45)<.002 && Math.abs(size.z-.44)<.002)
  }
  for(const item of Object.values(list).filter(o=>o.seat)){
    const chair=dims(item.g.children[0].clone())
    near(chair.x,item.w);near(chair.z,item.d);near(chair.y,item.cord?.785:.790)
  }
  for(const [id,w,d,h] of [['chair',.65,.72,.85],['office',.63,.64,.966]]){
    const seat=list[id].g.children[0].clone()
    seat.rotation.set(0,0,0)
    const size=dims(seat)
    assert(Math.abs(size.x-w)<.002&&Math.abs(size.z-d)<.002&&Math.abs(size.y-h)<.002,id)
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
  console.log('Dining and balcony furniture, office chair, mattresses, window passages and split-level countertop verified')
}
