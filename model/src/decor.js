import {createPrint} from './print.js'
import {createTree,createFern,createBranches} from './botany.js'
import {createOlive,createStripe,createThrow,createRug} from './textiles.js'
import {createFloorLamp,createLantern,createBooks,createCup} from './objects.js'

// Default world placements in metres. Only the two upright floor pieces
// occupy walking space. Soft goods and objects supported by furniture use
// the same anchor in both A/B layouts, even during an uncommitted drag.
export const decor=[
 {id:'rug',name:'燕麦羊毛毯',make:createRug,x:.155,z:-.18,w:2,d:2.9,rug:true},
 {id:'print',name:'松影版画',make:createPrint,x:2.013,y:1.464,z:-.18,angle:-90,w:.045,d:1.64,size:'164 × 77.6 cm',wall:true,aim:1.46},
 {id:'tree',name:'陶盆榕树',make:createTree,x:-1.268,z:-1.647,w:.46,d:.46,round:true,size:'盆径 32 · 高 173 cm',aim:.88},
 {id:'floorLamp',name:'褶罩落地灯',make:createFloorLamp,x:1.69,z:1.635,w:.48,d:.48,round:true,size:'罩径 48 · 高 156 cm',aim:.88},
 {id:'olive',name:'苔绿靠枕',make:createOlive,x:1.495,y:.434,z:-1.028,angle:-80,w:.25,d:.46,host:'sofa',size:'46 × 46 cm'},
 {id:'stripe',name:'条纹腰枕',make:createStripe,x:1.319,y:.437,z:-.722,angle:-85,w:.18,d:.48,host:'sofa',size:'48 × 30 cm'},
 {id:'throw',name:'流苏搭毯',make:createThrow,x:1.475,y:0,z:.58,angle:-90,w:.66,d:.585,size:'约 58 × 86 cm',host:'sofa'},
 {id:'fern',name:'边柜蕨植',make:createFern,x:1.268,y:.559,z:-1.89,angle:-90,w:.146,d:.146,host:'cart2',size:'盆径 15 · 高 35 cm',contact:.18},
 {id:'cup',name:'陶杯与托碟',make:createCup,x:1.19,y:.488,z:1.585,angle:-52,w:.138,d:.138,size:'直径 14 × 高 7 cm',host:'tray',contact:.21},
 {id:'lantern',name:'和纸台灯',make:createLantern,x:-1.761,y:.2445,z:.758,w:.26,d:.26,size:'直径 26 × 高 36 cm',host:'console',contact:.37},
 {id:'books',name:'画册与陶塑',make:createBooks,x:-1.769,y:.2445,z:-1.177,angle:84,w:.18,d:.31,size:'31 × 18 × 22 cm',host:'console',contact:.29},
 {id:'branches',name:'陶瓶疏枝',make:createBranches,x:.066,y:.75,z:3.16,angle:132,w:.14,d:.14,host:'dining',view:3,size:'瓶径 14 · 高 51 cm',contact:.19}
].map(o=>({angle:0,view:0,decor:true,locked:!!(o.host||o.wall),...o}))

export function anchor(item,plan){
 return item.host==='cart2'&&!plan.cart2.visible&&plan.cart3.visible?'cart3':item.host
}
export function placement(item,list,plan){
 const state=plan[item.id]
 if(!item.host)return state
 const id=anchor(item,plan),host=plan[id],base=list[id]
 const a=host.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 const dx=item.x-base.x,dz=item.z-base.z
 return {
  ...state,visible:host.visible&&state.visible,angle:host.angle,
  x:host.x+c*dx+s*dz,z:host.z-s*dx+c*dz,
  y:item.y+(id==='cart3'?.297:0)
 }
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
