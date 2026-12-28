// Editions are child indices within a single piece. All three looks keep
// the same floor plan, furniture ids, anchors and user-edited poses.
export const looks={
 tea:{name:'茗木',editions:{cart2:1,print:2,rug:2,floorLamp:1,throw:1}},
 pine:{name:'松影',editions:{}},
 tide:{name:'潮汐',editions:{cart2:1,tray:1,rug:1,print:1,floorLamp:1,fern:1}}
}
const teaHidden=new Set(['stripe','cup','books'])
export function visibleIn(o,look){
 if(o.tide)return look==='tide'
 if(o.tea)return look==='tea'
 return !o.hidden&&!(look==='tea'&&teaHidden.has(o.id))
}
export function edition(id,look){
 return looks[look].editions[id]||0
}
export function design(o,state){
 return state.edition?o.options[state.edition-1]:o
}
