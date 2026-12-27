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
assert.equal(collision(list.dining,{...plan.dining,x:.15},list,plan,staticRects,upper),'')
console.log('Placement verified for',Object.keys(plan).length,'pieces')
const rects=staticRects.concat(Object.values(list).filter(o=>!o.hidden&&!o.up).map(o=>o.bounds))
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
