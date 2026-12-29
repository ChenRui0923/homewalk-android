import {createOliveTree} from './olive-tree.js'
import {createLowboard,createGlowLamp,createBookStack,createWineTable,createWater} from './dusk.js'
import {createSandRug,createCream,createVelvet,createFringedThrow} from './heirloom.js'
import {createRunner} from './runner.js'
import {createTeaSet,createTeaTools,createTeaPlate} from './teaware.js'
import {edition,visibleIn,restyle} from './schemes.js'
import {createPrint} from './print.js'
import {createTree,createFern,createBranches} from './botany.js'
import {createOlive,createStripe,createThrow,createRug} from './textiles.js'
import {createFloorLamp,createLantern,createBooks,createCup} from './objects.js'

import {createCabinet,createSideTable,createMushroom} from './atelier.js'
import {createArc} from './arc.js'
import {createCarpet} from './carpet.js'
import {gallery,coffee,citrus,folio} from './gallery.js'

// Interchangeable designs share a placement, including the user’s saved edits.
function slender(){
 const lamp=createFloorLamp()
 lamp.scale.set(.79,1.045,.79)
 return lamp
}
export const variants={
 tree:[{name:'粗陶橄榄树',make:createOliveTree,size:'盆径 39 · 高约 202 cm'}],
 cart2:[{name:'胡桃卷门柜',make:createCabinet,size:'30 × 40 × 57.5 cm'},
   {name:'酒红鼓形几',make:createWineTable,size:'直径 30 × 高 46 cm',w:.30,d:.30,round:true}],
 tray:[{name:'酒红石边几',make:createSideTable,size:'直径 40 × 高 50 cm'},
   {name:'胡桃双门矮柜',make:createLowboard,angle:-90,size:'78 × 37.5 × 47 cm',w:.375,d:.78,round:false,x:1.755,z:1.78}],
 rug:[{name:'靛蓝花毯',make:createCarpet,size:'200 × 290 cm'},
      {name:'原麻色素毯',make:()=>createRug(true),size:'200 × 290 cm'},
   {name:'砂岩旧纹毯',make:createSandRug,size:'200 × 290 cm'}],
 print:[{name:'潮汐画组',make:gallery,size:'约 172 × 86 cm'},
        {name:'松汀水墨',make:()=>createPrint(true),size:'164 × 77.6 cm'}],
 floorLamp:[{name:'弧臂落地灯',make:createArc,size:'罩径 44 · 高 179 cm',angle:-90},
   {name:'细杆褶罩灯',make:slender,size:'罩径 38 · 高 163 cm',w:.38,d:.38,x:1.718,z:-1.89}],
 fern:[{name:'琥珀蘑菇灯',make:createMushroom,size:'直径 27 × 高 32 cm'},
   {name:'玻璃杯与杯垫',make:createWater,size:'约 11 cm 高'}],
 throw:[{name:'本白搭毯',make:()=>createThrow(true),size:'约 58 × 86 cm'},
   {name:'粗织流苏搭毯',make:createFringedThrow,size:'约 63 × 86 cm'}]
}

// Local X follows the long edge from the window to the room. Coordinates
// below are from the centre of the walnut tabletop in metres.
const tea=(id,name,make,u,v,w,d,size,contact)=>({
 id,name,make,x:.217-v,z:-2.926+u,y:id==='runner'?.745:.748,angle:-90,
 w:d,d:w,size,contact,host:'table',view:1,tea:true
})
function indigo(){
 const g=createOlive()
 g.traverse(o=>{
  if(!o.isMesh)return
  o.material=o.material.clone()
  o.material.color.setHex(o.name==='滚边'?0xb17d4e:0x29595a)
 })
 return g
}

// Default world placements in metres. Objects supported by furniture use
// the same anchor in both A/B layouts, even during an uncommitted drag.
export const decor=[
 {id:'opal',name:'乳白蘑菇灯',make:createGlowLamp,x:1.763,z:1.567,y:.47,angle:-90,w:.26,d:.26,size:'直径 26 × 高 32 cm',host:'tray',board:true,dusk:true,contact:.18},
 {id:'volumes',name:'布面书与铜碟',make:createBookStack,x:1.748,z:1.909,y:.47,angle:-90,w:.18,d:.26,size:'26 × 18 cm',host:'tray',board:true,dusk:true,contact:.29},
 {id:'cream',name:'细条纹靠枕',make:createCream,x:1.40,y:.438,z:-.677,angle:-82,w:.25,d:.45,host:'sofa',size:'44 × 44 cm',dusk:true},
 {id:'wine',name:'酒红丝绒腰枕',make:createVelvet,x:1.22,y:.439,z:-.51,angle:-88,w:.17,d:.425,host:'sofa',size:'42 × 24 cm',dusk:true},
 tea('runner','青黛花草桌旗',createRunner,0,0,1.2,.285,'140 × 28.5 cm'),
 tea('teaset','白瓷壶与茶盘',createTeaSet,.206,.004,.365,.196,'茶盘约 36.5 × 19.6 cm',.218),
 tea('teaTools','青瓷茶道筒',createTeaTools,-.315,-.01,.09,.09,'直径约 7.6 cm',.108),
 tea('teaPlate','竹编茶承',createTeaPlate,-.105,.015,.16,.16,'直径约 16 cm',.17),
 {id:'coffee',name:'溪石矮几',make:coffee,x:.225,z:-.18,w:.63,d:1.11,angle:-90,size:'约 109 × 61 × 35 cm',tide:true},
 {id:'folio',name:'艺书与铜结',make:folio,x:.21,z:-.41,y:.35,w:.215,d:.29,angle:-89,host:'coffee',contact:.275,size:'约 28 × 21 × 16 cm',tide:true},
 {id:'citrus',name:'青釉柑橘碗',make:citrus,x:.246,z:.048,y:.35,w:.26,d:.26,angle:-90,host:'coffee',contact:.17,size:'约 26 × 26 × 20 cm',tide:true},
 {id:'indigo',name:'深青靠枕',make:indigo,x:1.46,y:.455,z:.749,angle:-103,w:.25,d:.46,host:'sofa',size:'46 × 46 cm',tide:true},
 {id:'rug',name:'燕麦羊毛毯',make:createRug,x:.155,z:-.18,w:2,d:2.9,rug:true},
 {id:'print',name:'松影版画',make:createPrint,x:2.013,y:1.464,z:-.18,angle:-90,w:.045,d:1.64,size:'164 × 77.6 cm',wall:true,aim:1.46},
 {id:'tree',name:'陶盆榕树',make:createTree,x:-1.268,z:-1.647,w:.46,d:.46,round:true,size:'盆径 32 · 高 173 cm',aim:.88},
 {id:'floorLamp',name:'褶罩落地灯',make:createFloorLamp,x:1.69,z:1.635,w:.48,d:.48,round:true,size:'罩径 48 · 高 156 cm',aim:.88},
 {id:'olive',name:'苔绿靠枕',make:createOlive,x:1.495,y:.434,z:-1.028,angle:-80,w:.25,d:.46,host:'sofa',size:'46 × 46 cm'},
 {id:'stripe',name:'条纹腰枕',make:createStripe,x:1.319,y:.437,z:-.722,angle:-85,w:.18,d:.48,host:'sofa',size:'48 × 30 cm'},
 {id:'throw',name:'流苏搭毯',make:createThrow,x:1.475,y:0,z:.58,angle:-90,w:.66,d:.585,size:'约 58 × 86 cm',host:'sofa'},
 {id:'fern',name:'边柜蕨植',make:createFern,x:1.268,y:.575,z:-1.89,angle:-90,w:.146,d:.146,host:'cart2',size:'盆径 15 · 高 35 cm',contact:.18},
 {id:'cup',name:'陶杯与托碟',make:createCup,x:1.19,y:.488,z:1.585,angle:-52,w:.138,d:.138,size:'直径 14 × 高 7 cm',host:'tray',contact:.21},
 {id:'lantern',name:'和纸台灯',make:createLantern,x:-1.761,y:.2445,z:.758,w:.26,d:.26,size:'直径 26 × 高 36 cm',host:'console',contact:.37},
 {id:'books',name:'画册与陶塑',make:createBooks,x:-1.769,y:.2445,z:-1.177,angle:84,w:.18,d:.31,size:'31 × 18 × 22 cm',host:'console',contact:.29},
 {id:'branches',name:'陶瓶疏枝',make:createBranches,x:.066,y:.75,z:3.16,angle:132,w:.14,d:.14,host:'dining',view:3,size:'瓶径 14 · 高 51 cm',contact:.19}
].map(o=>({angle:0,view:0,decor:true,locked:!!(o.host||o.wall),...o}))

export function anchor(item,plan){
 return item.host==='cart2'&&!plan.cart2.visible&&plan.cart3.visible?'cart3':item.host
}
export function supported(item,plan){
 if(!item.host)return true
 const host=plan[anchor(item,plan)]
 return host.visible&&(item.host!=='tray'||!!item.board===(host.edition===2))
}
export function placement(item,list,plan){
 const state=plan[item.id]
 if(!item.host)return state
 const id=anchor(item,plan),host=plan[id],base=item.board?variants.tray[1]:list[id]
 const a=host.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 const dx=item.x-base.x,dz=item.z-base.z
 return {
  ...state,visible:supported(item,plan)&&state.visible,angle:host.angle,
  x:host.x+c*dx+s*dz,z:host.z-s*dx+c*dz,
  y:id==='table'&&item.tea?.745+(item.id!=='runner'&&plan.runner.visible?.003:0):
    id==='cart3'?.856:id==='cart2'?[.559,.575,.46][host.edition]:id==='tray'?(item.board?.47:host.edition?.5:.488):item.y
 }
}

// Keep the saved poses and common ornaments. In particular, the new low
// table must not displace an existing piece in a customised room.
export function scheme(plan,list,look,blocked){
 const next={...plan},skipped=[]
 for(const o of Object.values(list)){
  if(!o.options&&!o.decor)continue
  const s=o.options?restyle(o,plan[o.id],edition(o.id,look)):{...plan[o.id]}
  if(o.decor)s.visible=visibleIn(o,look)
  next[o.id]=s
 }
 // Remove all outgoing pieces before checking the incoming ones.
 withFloorPieces(next,list,(o,s,p)=>{
   const error=blocked(o,s,p)
   if(error)skipped.push(o.name)
   return error
 },()=>{
   // Check the cabinet's wider body as well as the lamp on the other
   // side. A custom dining chair can prevent this particular upgrade.
   for(const id of ['tray','cart2']){
     if(blocked(list[id],next[id],next)){
       next[id]={...plan[id]}
       skipped.push(list[id].name)
     }
   }
 })
 return {next,skipped}
}

// Check furniture before adding decor. An upgrade may introduce a floor
// lamp where someone already keeps a chair in a customised layout.
export function withFloorPieces(plan,list,blocked,fitFurniture){
 const additions=decor.filter(o=>!o.locked&&!o.rug)
 const wanted=additions.filter(o=>plan[o.id].visible)
 for(const o of additions)plan[o.id].visible=false
 fitFurniture()
 for(const o of wanted){
  const state=plan[o.id]
  state.visible=!blocked(list[o.id],{...state,visible:true},plan)
 }
}
