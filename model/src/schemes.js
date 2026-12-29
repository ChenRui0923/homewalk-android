// Editions are child indices. An edition may have a different footprint
// and a suggested home position, both in the same world axes as its base.
export const looks={
 dusk:{name:'暮林',editions:{cart2:2,tray:2,fern:2,print:2,rug:3,floorLamp:2,throw:2,tree:1}},
 tea:{name:'茗木',editions:{cart2:1,print:2,rug:2,floorLamp:1,throw:1}},
 pine:{name:'松影',editions:{}},
 tide:{name:'潮汐',editions:{cart2:1,tray:1,rug:1,print:1,floorLamp:1,fern:1}}
}
const quiet=new Set(['stripe','cup','books'])
const bareWall=new Set(['print','lantern'])
export function visibleIn(o,look){
 if(o.tide)return look==='tide'
 if(o.dusk)return look==='dusk'
 if(o.tea)return look==='tea'||look==='dusk'
 if(look==='dusk'&&bareWall.has(o.id))return false
 return !o.hidden&&!((look==='tea'||look==='dusk')&&quiet.has(o.id))
}
export function edition(id,look){
 return looks[look].editions[id]||0
}
export function design(o,state){
 return state.edition?o.options[state.edition-1]:o
}
export function home(o,state){
 const opt=design(o,state)
 return {x:opt.x??o.x,z:opt.z??o.z}
}
// Only move between stock anchors while the piece is still at its original
// anchor. A rotation in place or a custom finish stays with the piece.
export function restyle(o,state,index){
 const last=home(o,state),next={...state,edition:index}
 if(state.x===last.x&&state.z===last.z)Object.assign(next,home(o,next))
 return next
}
