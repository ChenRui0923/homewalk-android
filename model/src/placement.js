import {edition,visibleIn,design,home} from './schemes.js'

// Horizontal footprint in world metres. Positive yaw takes +Z towards +X.
export function footprint(item,state){
 const opt=design(item,state),w=opt.w??item.w,d=opt.d??item.d,round=opt.round??item.round,{x,z,angle}=state,a=angle*Math.PI/180+(item.seat?item.angle0:0),c=Math.cos(a),s=Math.sin(a)
 const dx=round?w/2:(Math.abs(c)*w+Math.abs(s)*d)/2
 const dz=round?d/2:(Math.abs(c)*d+Math.abs(s)*w)/2
 const shape={x,z,c,s,w:w/2,d:d/2,round,yaw:a}
 shape.bounds=[x-dx,x+dx,z-dz,z+dz]
 return shape
}

const local=(a,x,z)=>[(x-a.x)*a.c-(z-a.z)*a.s,(x-a.x)*a.s+(z-a.z)*a.c]
export function touches(a,x,z,r){
 if(a.round)return Math.hypot(x-a.x,z-a.z)<a.w+r
 const [u,v]=local(a,x,z)
 return Math.hypot(Math.max(0,Math.abs(u)-a.w),Math.max(0,Math.abs(v)-a.d))<r
}
function separates(a,b){
 const [u,v]=local(a,b.x,b.z)
 const cos=Math.abs(a.c*b.c+a.s*b.s),sin=Math.abs(a.c*b.s-a.s*b.c)
 return Math.abs(u)>=a.w+b.w*cos+b.d*sin-.0001||Math.abs(v)>=a.d+b.d*cos+b.w*sin-.0001
}
export function overlaps(a,b){
 if(a.round)return touches(b,a.x,a.z,a.w)
 if(b.round)return touches(a,b.x,b.z,b.w)
 return !separates(a,b)&&!separates(b,a)
}
function wall([l,r,f,b]){
 return {x:(l+r)/2,z:(f+b)/2,w:(r-l)/2,d:(b-f)/2,c:1,s:0}
}
function nested(table,seat){
 // Low stools can tuck under the top, but may not intersect its four legs.
 const [x,z]=local(table,seat.x,seat.z)
 const wide=Math.abs(table.c*seat.c+table.s*seat.s)
 const depth=Math.sqrt(Math.max(0,1-wide*wide))
 return Math.abs(x)+wide*seat.w+depth*seat.d<.327||Math.abs(z)+wide*seat.d+depth*seat.w<.523
}
// The seat and the front legs may tuck below the top. Keep the entire
// chair outside the splayed feet and the curved back clear of the rim.
function underRim(table,chair){
 const back={...chair,x:chair.x-chair.s*(chair.d-.055),z:chair.z-chair.c*(chair.d-.055),d:.055}
 return !touches(chair,table.x,table.z,.45)&&!touches(back,table.x,table.z,table.w+.01)
}
export function initial(o,look='tea'){
 const state={x:o.x,z:o.z,angle:0,visible:visibleIn(o,look),color:0}
 if(o.options)state.edition=edition(o.id,look)
 return Object.assign(state,home(o,state))
}
export function collision(item,next,list,plan,lower,upper){
 if(!next.visible||item.locked)return ''
 const a=footprint(item,next),[l,r,f,b]=a.bounds
 const area=item.up?[-5.798,-2.19,-4.4,-.14]:
   item.view===6?[-5.798,-2.19,-2.05,.96]:
   item.view===7||item.view===11?[-5.798,-2.19,4.166,8.76]:
   [-2.041,2.01,-3.713,7.702]
 if(l<area[0]||r>area[1]||f<area[2]||b>area[3])return '已到房间边界'
 // The low console fits under the wall-mounted screen. Its own back follows
 // the full depth of the structural wall, not the upper media panel.
 if((item.up?upper:lower).some(rect=>{
  if(item.id==='console'&&[-1.903,-1.965].includes(rect[1]))return false
  return overlaps(a,wall(rect))
 }))return '这里有墙或固定柜体'
 if(!item.up&&item.view!==6&&item.view!==7&&item.view!==11){
  for(const opening of [[-2.1,-1.335,1.08,1.99],[-2.1,-1.335,4.04,4.90],[1.34,2.06,3.82,4.9]])
   if(overlaps(a,wall(opening)))return '请留出门口通道'
 }
 if(item.rug)return ''
 for(const other of Object.values(list)){
  const state=plan[other.id]
  if(other.locked||other.rug||item===other||item.up!==other.up||!state.visible)continue
  const shape=footprint(other,state)
  if(!overlaps(a,shape))continue
  if(item.id==='table'&&other.id.startsWith('stool')&&nested(a,shape))continue
  if(other.id==='table'&&item.id.startsWith('stool')&&nested(shape,a))continue
  if(item.id==='dining'&&other.seat&&underRim(a,shape))continue
  if(other.id==='dining'&&item.seat&&underRim(shape,a))continue
  return '与'+design(other,state).name+'重叠'
 }
 return ''
}
