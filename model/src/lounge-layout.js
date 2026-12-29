// Layouts saved with the previous sofa used a smaller footprint and a
// different centre. Carry the user's finish, visibility and edits forward.
export function upgradeLounge(plan,previous,list,blocked){
  if(!previous?.sofa||previous.cart2)return
  const sofa=plan.sofa
  if(sofa.x===1.498&&sofa.z===-.405){
    sofa.x=list.sofa.x
    sofa.z=list.sofa.z
  }
  const additions=['cart2','cart3','tray']
  for(const id of additions)plan[id].visible=false
  const fits=state=>!blocked(list.sofa,state,plan)
  // A previously flush back or arm may now project through a wall. Try the
  // nearest clear position without displacing any previously placed item.
  if(!fits(sofa)){
    search:for(let cm=1;cm<=35;cm++){
      for(let dir=0;dir<16;dir++){
        const a=dir*Math.PI/8,x=sofa.x+cm*.01*Math.cos(a),z=sofa.z+cm*.01*Math.sin(a)
        if(fits({...sofa,x,z})){Object.assign(sofa,{x,z});break search}
      }
    }
  }
  if(!fits(sofa))return
  const angle=sofa.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  for(const id of additions){
    // Use the selected edition's initial position. A lowboard is deeper
    // into the corner than the original round end table.
    const side=list[id],state=plan[id],dx=state.x-list.sofa.x,dz=state.z-list.sofa.z
    Object.assign(state,{
      x:sofa.x+c*dx+s*dz,z:sofa.z-s*dx+c*dz,angle:sofa.angle,
      visible:sofa.visible&&!side.hidden
    })
    if(blocked(side,state,plan))state.visible=false
  }
}

// The carts have identical footprints. Swap them at the visible cart's
// centre, preserving the rotation and both finishes, all in one undo step.
export function swapCart(plan,from,to){
  const {x,z,angle}=plan[from]
  return {
    [from]:{...plan[from],visible:false},
    [to]:{...plan[to],x,z,angle,visible:true}
  }
}
