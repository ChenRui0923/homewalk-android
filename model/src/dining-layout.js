// Dining arrangement in metres. +Z is the front of an unrotated chair.
// Keep each seat's own persistent ID and orientation even when the table moves.
const radians=Math.PI/180
export const seats=Array.from({length:4},(_,i)=>{
 const angle=45+i*90,cord=i%2===0
 return {id:'seat-'+(i+1),view:3,seat:true,cord,
   name:(cord?'绳编餐椅':'实木餐椅')+' · '+(1+(i>>1)),
   x:.76*Math.sin(angle*radians),z:3.10+.76*Math.cos(angle*radians),
   size:cord?'50 × 48 × 78.5 cm':'座宽 45 cm',
   angle:angle+180,w:cord?.50:.47,d:cord?.48:.50}
})
function around(state,from,to){
 const delta=to.angle-from.angle,c=Math.cos(delta*radians),s=Math.sin(delta*radians)
 const x=state.x-from.x,z=state.z-from.z
 return {...state,x:to.x+c*x+s*z,z:to.z-s*x+c*z,angle:(state.angle+delta+360)%360}
}
export function tuck(seat,table){
 return around({x:seat.x,z:seat.z,angle:0},{x:0,z:3.1,angle:0},table)
}
export function arrange(plan,id,next,linked){
 const changed={[id]:next}
 if(id==='dining'&&linked){
  const table=plan.dining
  for(const seat of seats){
   const state=plan[seat.id]
   // Leave any spare chairs moved out of the dining set where they are.
   if(Math.hypot(state.x-table.x,state.z-table.z)<=1.25)
    changed[seat.id]=around(state,table,next)
  }
 }
 return changed
}
