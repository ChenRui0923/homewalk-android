import {placement,withFloorPieces,decor,scheme} from '../src/decor.js'
import {upgradeLounge,swapCart} from '../src/lounge-layout.js'
import {seats,arrange,tuck} from '../src/dining-layout.js'
import {initial,collision,footprint} from '../src/placement.js'
import assert from 'node:assert/strict'
import {checkSurfaces} from './check-surfaces.js'
import {checkFit} from './check-fit.js'
import {checkKitchen} from './check-kitchen.js'
import {checkPanels} from "./check-panels.js"
import {checkView} from "./check-view.js"
import {room} from '../src/room.js'
import {views,rooms,walk,where} from '../src/travel.js'
import {stairHeight} from '../src/stairs.js'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
global.document={createElement:()=>createCanvas(1,1)}
const {flat,upper,staticRects,list}=room(new T.Scene())
const plan=Object.fromEntries(Object.entries(list).map(([id,item])=>[id,initial(item)]))
for(const item of Object.values(list)){
 const why=collision(item,plan[item.id],list,plan,staticRects,upper)
 assert(!why,item.id+' '+why)
 const shape=footprint(item,plan[item.id]);item.bounds=shape.bounds;item.bounds.shape=shape
}
assert.equal(collision(list['stool-a'],{...plan['stool-a'],x:.49},list,plan,staticRects,upper),'')
assert(collision(list.dining,{...plan.dining,x:1.8},list,plan,staticRects,upper))
assert(collision(list['bar-a'],plan['bar-b'],list,plan,staticRects,upper))
assert.equal(Object.keys(plan).length,48)
const check=(o,s,p)=>collision(o,s,list,p,staticRects,upper)
assert(plan.cart2.visible&&!plan.cart3.visible&&plan.tray.visible)
assert(check(list.cart3,{...plan.cart3,visible:true},plan))
const high={...plan,...swapCart(plan,'cart2','cart3')}
assert(!high.cart2.visible&&high.cart3.visible)
assert.equal(check(list.cart3,high.cart3,high),'')
assert.deepEqual({...high,...swapCart(high,'cart3','cart2')},plan)
const both={...high,cart2:{...plan.cart2,x:.68}}
assert.equal(check(list.cart2,both.cart2,both),'')
assert.equal(check(list.cart3,both.cart3,both),'')
const old={sofa:{...plan.sofa,x:1.498,z:-.405,color:3}}
const upgraded=structuredClone({...plan,...old})
upgradeLounge(upgraded,old,list,check)
assert.deepEqual(upgraded.sofa,{...plan.sofa,color:3})
assert(upgraded.cart2.visible&&upgraded.tray.visible&&!upgraded.cart3.visible)
const custom=structuredClone(plan)
custom.sofa.z+=.11
custom.sofa.x-=.22
withFloorPieces(custom,list,check,()=>upgradeLounge(custom,{sofa:custom.sofa},list,check))
assert(Math.abs(custom.cart2.z-plan.cart2.z-.11)<1e-6)
assert(Math.abs(custom.tray.x-plan.tray.x+.22)<1e-6)
assert.equal(decor.length,24)
assert(!custom.floorLamp.visible&&custom.sofa.visible&&custom.tray.visible)
assert(Math.abs(placement(list.fern,list,high).y-.856)<1e-6)
assert(!placement(list.fern,list,{...high,cart3:{...high.cart3,visible:false}}).visible)
assert(!placement(list.olive,list,{...plan,sofa:{...plan.sofa,visible:false}}).visible)
const spun=placement(list.branches,list,{...plan,dining:{...plan.dining,x:.18,angle:90}})
assert(Math.abs(spun.x-.24)<1e-6&&Math.abs(spun.z-3.034)<1e-6&&spun.angle===90)
assert(!check(list.rug,plan.rug,plan))
const pine=scheme(plan,list,'pine',check).next
const dusk=scheme(plan,list,'dusk',check).next
assert.deepEqual(dusk,Object.fromEntries(Object.entries(list).map(([id,item])=>[id,initial(item,'dusk')])))
assert.equal(dusk.tree.edition,1)
assert.equal(dusk.tray.edition,2)
assert.equal(dusk.tray.z,1.78)
const legacyDusk=structuredClone({...dusk,...old})
withFloorPieces(legacyDusk,list,check,()=>upgradeLounge(legacyDusk,old,list,check))
assert.deepEqual(legacyDusk.tray,dusk.tray)
assert.deepEqual(legacyDusk.floorLamp,dusk.floorLamp)
assert.equal(dusk.floorLamp.z,-1.89)
assert(!dusk.print.visible&&!dusk.coffee.visible)
assert.deepEqual(scheme(dusk,list,'tea',check).next,plan)
for(const o of Object.values(list))assert.equal(check(o,dusk[o.id],dusk),'',o.id)
for(const id of ['volumes','opal']){
 const p=placement(list[id],list,dusk)
 assert(p.visible&&p.y===.47)
 const hidden={...dusk,tray:{...dusk.tray,visible:false}}
 assert(!placement(list[id],list,hidden).visible)
 const moved=placement(list[id],list,{...dusk,tray:{...dusk.tray,x:0,z:0,angle:90}})
 assert(Math.abs(moved.x-(list[id].z-1.78))<1e-6&&Math.abs(moved.z+list[id].x-1.755)<1e-6)
 assert(!placement(list[id],list,{...dusk,tray:plan.tray}).visible)
}
assert.equal(placement(list.fern,list,dusk).y,.46)
const adjusted=scheme({...plan,tray:{...plan.tray,x:.05,z:1.58}},list,'dusk',check).next
assert.equal(adjusted.tray.x,.05)
const obstructed=scheme({...plan,tray:{...plan.tray,x:.05,z:1.15},trial:{...plan.trial,x:.05,z:.49,visible:true}},list,'dusk',check)
assert(obstructed.skipped.length>0&&obstructed.next.tray.edition===plan.tray.edition)
const tide=scheme(plan,list,'tide',check).next
for(const [state,count] of [[plan,13],[pine,12],[tide,16],[dusk,15]]){
 assert.equal(decor.filter(o=>state[o.id].visible).length,count)
}
for(const o of decor.filter(o=>o.tea)){
 assert.equal(placement(o,list,plan).y,o.id==='runner'?.745:.748)
 assert.equal(placement(o,list,{...plan,runner:{...plan.runner,visible:false}}).y,.745)
 assert(!placement(o,list,{...plan,table:{...plan.table,visible:false}}).visible)
 const rotated=placement(o,list,{...plan,table:{...plan.table,x:.18,z:-2.94,angle:90}})
 assert(Math.abs(rotated.x-(.18+o.z-list.table.z))<1e-6)
 assert(Math.abs(rotated.z-(-2.94-o.x+list.table.x))<1e-6)
 assert.equal(rotated.angle,90)
}
assert(check(list.trial,{...plan.trial,visible:true},tide))
assert(!check(list.trial,{...plan.trial,visible:true},plan))
assert(!check(list.trial,{...plan.trial,visible:true},pine))
assert.deepEqual(pine,Object.fromEntries(Object.entries(list).map(([id,item])=>[id,initial(item,'pine')])))
assert.deepEqual(scheme(pine,list,'tea',check).next,plan)
assert.deepEqual(scheme(pine,list,'tide',check).next,tide)
assert.equal(placement(list.fern,list,pine).y,.559)
assert.equal(placement(list.cup,list,pine).y,.488)
assert.equal(placement(list.fern,list,plan).y,.575)
assert.equal(placement(list.cup,list,plan).y,.488)
assert.equal(placement(list.cup,list,tide).y,.500)
const occupied=scheme({...pine,trial:{...plan.trial,visible:true}},list,'tide',check)
assert(occupied.next.trial.visible&&!occupied.next.coffee.visible&&occupied.skipped.length===1)
for(const id of ['citrus','folio']){
 assert(!placement(list[id],list,occupied.next).visible)
 const spin=placement(list[id],list,{...plan,coffee:{...plan.coffee,angle:90,x:.17,z:.26}})
 assert(Math.abs(spin.x-(.17+list[id].z-list.coffee.z))<1e-6&&spin.angle===90)
}
assert.deepEqual(seats.map(o=>o.cord),[true,false,true,false])
assert.equal(Object.values(list).filter(o=>o.seat).length,4)
assert.equal(Object.keys(plan).filter(id=>id.startsWith('bar-')).length,2)
const moved=arrange(plan,'dining',{...plan.dining,x:.15,angle:15},true)
assert.equal(Object.keys(moved).length,5)
assert.deepEqual(Object.keys(arrange(plan,'dining',moved.dining,false)),['dining'])
const separate={...plan,'seat-1':{...plan['seat-1'],x:1.35}}
assert(!arrange(separate,'dining',moved.dining,true)['seat-1'])
assert(collision(list.dining,moved.dining,list,plan,staticRects,upper))
for(const [id,state] of Object.entries(moved)){
 assert.equal(collision(list[id],state,list,{...plan,...moved},staticRects,upper),'')
}
for(const [i,seat] of seats.entries()){
 const {id}=seat,chair=list[id],at=plan[id],shape=footprint(chair,at)
 assert.equal(chair.cord,i%2===0)
 const adjacent=seats[(i+1)%seats.length]
 assert(Math.abs(at.x*adjacent.x+(at.z-plan.dining.z)*(adjacent.z-plan.dining.z))<1e-8)
 assert(Math.hypot(shape.x+.76*shape.s,shape.z+.76*shape.c-3.1)<1e-6)
 assert.deepEqual({...at,...tuck(seat,moved.dining)},moved[id])
 const pull=distance=>({...at,x:at.x-shape.s*distance,z:at.z-shape.c*distance})
 assert.equal(collision(chair,pull(.35),list,plan,staticRects,upper),'')
 assert(collision(chair,pull(-.18),list,plan,staticRects,upper))
 assert(collision(chair,{...at,angle:180},list,plan,staticRects,upper))
}
console.log('Placement verified for',Object.keys(plan).length,'pieces')
const rects=staticRects.concat(Object.values(list).filter(o=>dusk[o.id].visible&&!o.up&&!o.locked&&!o.rug).map(o=>{const shape=footprint(o,dusk[o.id]);return Object.assign(shape.bounds,{shape})}))
upper.push(...Object.values(list).filter(o=>o.up).map(o=>o.bounds))
const valid=(x,z,y)=>walk(x,z,y,.173,rects,upper),n=20
const id=(x,z,y)=>x*1e6+z*1e3+Math.round(y*20)
function search(xx,zz,yy){
 const todo=[[Math.round(xx*n),Math.round(zz*n),yy]],seen=new Set()
 for(const [i,j,y] of todo){
  for(const [dx,dz] of [[1,0],[-1,0],[0,-1],[0,1]]){
   const x=(i+dx)/n,z=(j+dz)/n,h=stairHeight(x,z,y),key=id(i+dx,j+dz,h)
   if(!seen.has(key)&&valid(x,z,y)){
    todo.push([i+dx,j+dz,h]);seen.add(key)
   }
  }
 }
 let failures=0
 console.log('visited',todo.length,'nodes')
 for(const [i,[x,z,ry,rx,y]] of views.entries()){
  const ok=valid(x,z,y),canReach=todo.some(([a,b,c])=>Math.abs(a/n-x)<.041&&Math.abs(b/n-z)<.041&&Math.abs(c-y)<.1)
  console.log(rooms[i],x,z, 'valid',ok,'connected',canReach, 'room',where(x,z,y,ry))
  if(!canReach||!ok||where(x,z,y,ry)!==i){
   failures++
   const nearest=todo.map(([a,b,c])=>[Math.hypot(a/n-x,b/n-z,c-y),a/n,b/n,c]).sort((a,b)=>a[0]-b[0])[0]
   console.log('nearest',nearest,'collision',(y>2.5?upper:rects).filter(([a,b,c,d])=>x>a-.173&&x<b+.173&&z>c-.173&&z<d+.173))
  }
 }
 if(failures)process.exitCode=1
}
search(views[0][0],views[0][1],0);search(-3.16,-.30,2.95)
checkKitchen(flat,valid)
checkView(flat)
checkPanels(flat)
checkFit(flat,list,valid)
checkSurfaces(flat,valid,list)
