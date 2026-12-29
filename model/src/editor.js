import {decor,anchor,supported,placement,withFloorPieces,scheme} from './decor.js'
import {restyle,home,edition,design as selectedDesign,looks} from './schemes.js'
import * as T from 'three'
import {seats,arrange,tuck} from './dining-layout.js'
import {upgradeLounge,swapCart} from './lounge-layout.js'
import {initial,footprint,collision,overlaps} from './placement.js'

const key='homewalk-layout-2'
const byId=id=>document.getElementById(id)
const topics=[
 ['软装',decor.map(o=>o.id)],
 ['客厅',['sofa','cart2','cart3','tray','console','trial']],['餐厨',['dining',...seats.map(o=>o.id),'bar-a','bar-b']],
 ['窗边茶区',['table','chair','stool-a','stool-b']],
 ['餐厅旁卧室',['office','bed-north','side-north']],
 ['阳台侧卧室',['swivel','bed-south']],['二楼主卧',['bed-up','side-up']]
]
const palettes={
 wood:[0xd8b78e,0x936048,0x4a382f,0x3d403b],
 fabric:[0xeee1cc,0xb28b68,0x859278,0x445361],
 leather:[0xc2a58d,0x8e5437,0x555f4c,0x423539]
}
const cssColor=n=>'#'+n.toString(16).padStart(6,'0')
function prepColor(item){
 // Clone only the requested finish, so e.g. tinting a seat leaves adjacent
 // seats, casters, fasteners and the timber frame untouched.
 const leather=item.id==='sofa'||item.id==='office'||item.id.startsWith('bed')
 const fabric=['chair','swivel'].includes(item.id)
 const mats=new Map()
 item.g.traverse(ch=>{
   const m=ch.material
   if(!ch.isMesh||!m?.isMeshStandardMaterial||m.transparent)return
   const target=leather?m.name==='油蜡牛皮'||m.name==='床头软皮'||m.name==='橄榄绿油蜡皮':
     fabric?['苔绿亚麻','燕麦色织物','书桌椅布面'].includes(m.name):m.map?.name==='veneer'
   if(!target)return
   if(!mats.has(m)){
     // Material.clone omits the sofa's view-dependent wax highlights.
     const copy=m.clone()
     copy.onBeforeCompile=m.onBeforeCompile
     copy.customProgramCacheKey=m.customProgramCacheKey
     mats.set(m,copy)
   }
   ch.material=mats.get(m)
 })
 const values=leather?palettes.leather:fabric?palettes.fabric:palettes.wood
 return {values,apply(i){
   for(const [base,copy] of mats)i?copy.color.setHex(values[i-1]):copy.color.copy(base.color)
 },name:leather?'皮面':fabric?'布面':'木色'}
}
function marker(scene){
 const shape=new T.Group()
 const paint=new T.MeshBasicMaterial({color:0xffd991,transparent:true,opacity:.94,depthWrite:false,toneMapped:false})
 const unit=new T.BoxGeometry(1,.002,1)
 for(let i=0;i<8;i++)shape.add(new T.Mesh(unit,paint))
 scene.add(shape)
 shape.visible=false
 return (item,state,active,error=false)=>{
  paint.color.setHex(error?0xff8266:0xffd991)
  shape.visible=!!(active&&!item.locked&&state.visible)
  if(!shape.visible)return
  shape.position.set(state.x,item.up?2.961:.011,state.z)
  const outline=footprint(item,state),w=outline.w*2,d=outline.d*2
  shape.rotation.y=outline.yaw
  const len=Math.min(.19,w*.28,d*.28)
  shape.children.forEach((ch,i)=>{
    const a=i%2?len:.013,b=i%2?.013:len
    ch.scale.set(a,1,b)
    ch.position.set((i&2?-1:1)*(w+.088-a)/2,0,(i&4?-1:1)*(d+.088-b)/2)
  })
 }
}
function read(name){try{return JSON.parse(localStorage.getItem(name))}catch{return null}}
export function editor({list,flat,scene,camera,staticRects,upper,sync,focus,heading,onOpen,nearPlayer}){
 const dialog=byId('layout'),select=byId('pieces'),status=byId('layoutStatus')
 const items=Object.values(list)
 const fresh=look=>Object.fromEntries(items.map(o=>[o.id,initial(o,look)]))
 const outlines=marker(scene),colors={},owners=new Map(),history=[]
 let saved=read(key),slot=saved?.slot===1?1:0,plans=[fresh('dusk'),fresh('pine')],item=list.sofa
 for(const [room,ids] of topics){
  const group=document.createElement('optgroup')
  group.label=room
  for(const id of ids){
   const o=list[id]
   colors[id]=prepColor(o)
   owners.set(o.g,o)
   group.append(new Option(room+' · '+o.name,id))
  }
  select.append(group)
 }
 const checklist=new Map()
 for(const {id,name} of decor){
  const b=document.createElement('button')
  b.textContent=name
  b.dataset.decor=id
  checklist.set(id,b)
  byId('styleItems').append(b)
 }
 const legacy=read('residence-f1-v1')
 for(const o of items){
  for(let i=0;i<2;i++){
   const s=saved?.plans?.[i]?.[o.id]
   if(s&&[s.x,s.z,s.angle,s.color].every(Number.isFinite)&&Number.isInteger(s.color)&&
     s.color>=0&&s.color<5&&typeof s.visible==='boolean'){
     const dst=plans[i][o.id]
     Object.assign(dst,{x:s.x,z:s.z,angle:s.angle,color:s.color,visible:s.visible})
     if(o.options){
       dst.edition=Number.isInteger(s.edition)&&s.edition>=0&&s.edition<=o.options.length?
         s.edition:Number(s.modern===true)
     }
   }
  }
  const old=legacy?.[o.view===1?'alcove':o.id]
  if(!saved&&typeof old==='boolean')plans[0][o.id].visible=old
 }
 const blocked=(o,s,plan=plans[slot])=>collision(o,s,list,plan,staticRects,upper)
 // Migrate old A/B layouts in place. New seats orbit the saved table.
 // Keep the user's existing furniture if a new seat cannot fit.
 for(let i=0;i<2;i++){
  const plan=plans[i]
  const oldPlan=saved?.plans?.[i]
  if(oldPlan?.rug&&!oldPlan.opal){
   // Preserve every non-stock plan, including earlier A/B layouts in
   // which the plant did not yet have an edition or an alternate lamp.
   const prior=oldPlan.runner?'tea':'tide'
   const untouched=i===0&&items.every(o=>{
    if(o.dusk||(!oldPlan.runner&&o.tea))return true
    const s=oldPlan[o.id],base=initial(o,prior)
    if(!s||s.x!==base.x||s.z!==base.z||s.angle||s.color||s.visible!==base.visible)return false
    return !o.options||(s.edition??Number(!!s.modern))===base.edition
   })
   if(untouched)Object.assign(plan,fresh('dusk'))
   else for(const o of decor)if(!oldPlan[o.id])plan[o.id].visible=false
  }
  for(const s of seats)if(!saved?.plans?.[i]?.[s.id]){
   plan[s.id]={...plan[s.id],...tuck(s,plan.dining),visible:plan.dining.visible}
  }
  withFloorPieces(plan,list,blocked,()=>{
   upgradeLounge(plan,saved?.plans?.[i],list,blocked)
   for(const o of [...seats.map(s=>list[s.id]),...items.filter(o=>!o.seat)])
    if(blocked(o,plan[o.id],plan))plan[o.id].visible=false
  })
 }
 const current=()=>plans[slot][item.id]
 const placed=o=>placement(o,list,plans[slot])
 const styling=()=>dialog.classList.contains('styling')
 const design=o=>selectedDesign(o,plans[slot][o.id])
 const hint=o=>o.host?'随'+design(list[anchor(o,plans[slot])]).name+'摆放':o.wall?'固定于沙发背景墙':'拖动家具，划空白处环视'
 const zone=()=>topics.find(([,ids])=>ids.includes(item.id))[1]
 const styleHint='可单独收起摆件，长按实物可换款'
 const change=byId('changeDesign')
 const swappable=items.filter(o=>o.options)
 const nextEdition=()=>((current().edition+1)%(item.options.length+1))
 const styleList=byId('styleItems')
 function orderChecklist(){
   for(const o of decor){
    const area=o.tea?'table':o.id==='tree'||o.host==='console'?'console':o.host==='dining'?'dining':'sofa'
    checklist.get(o.id).style.order=area===item.id?-1:0
   }
   styleList.scrollTop=0
 }
 const link=byId('linkSeats'),quick=byId('quick'),swap=byId('swapCart')
 let linked=true,grab=null
 function compact(value){
  dialog.classList.toggle('quick',value)
  quick.textContent=value?'精调':'收起'
  quick.setAttribute('aria-expanded',String(!value))
 }
 let persisted=true
 function replacesOther(){
  const s=current()
  if(!item.alternate||s.visible)return false
  const other=list[item.alternate],state=plans[slot][other.id]
  return state.visible&&overlaps(footprint(item,s),footprint(other,state))
 }
 function update(message=styling()?styleHint:hint(item),error=false){
  const s=current(),finish=colors[item.id]
  dialog.classList.toggle('accessory',!!item.locked)
  dialog.classList.toggle('decor',!!item.decor)
  outlines(item,s,dialog.open&&!styling(),error)
  const toggle=byId('quickToggle')
  toggle.hidden=!dialog.classList.contains('quick')||!(item.decor||item.options)
  toggle.textContent=s.visible?'隐藏':'显示'
  const plan=plans[slot]
  for(const [id,b] of checklist){
   b.textContent=design(list[id]).name
   b.setAttribute('aria-pressed',plan[id].visible)
   b.disabled=!supported(list[id],plan)
   b.title=b.disabled?(list[id].board?'请先换上胡桃双门矮柜':'请先显示对应的边几或承托家具'):hint(list[id])
  }
  for(const b of dialog.querySelectorAll('[data-look]'))b.setAttribute('aria-pressed',b.dataset.look===item.id)
  byId('bare').disabled=decor.every(o=>!plan[o.id].visible)
  byId('styleAll').disabled=decor.every(o=>plan[o.id].visible)
  swap.hidden=!item.alternate||!s.visible||plans[slot][item.alternate].visible
  if(!swap.hidden)swap.textContent=item.id==='cart2'?'换三层':plan.cart2.edition?'换矮柜':'换两层'
  link.hidden=item.id!=='dining'
  link.setAttribute('aria-pressed',String(linked))
  change.hidden=!item.options
  if(item.options)change.title='换为'+selectedDesign(item,{edition:nextEdition()}).name
  byId('quickName').textContent=design(item).name
  for(const b of dialog.querySelectorAll('[data-scheme]')){
   b.setAttribute('aria-pressed',swappable.every(o=>plan[o.id].edition===edition(o.id,b.dataset.scheme)))
  }
  dialog.classList.toggle('lacquer',item.id==='tray'&&s.edition===1)
  byId('resetPiece').textContent=item.seat?'靠桌归位':item.id==='dining'&&linked?'整组复位':'单件复位'
  select.value=item.id
  byId('measures').textContent=design(item).size||(item.round?'直径 '+Math.round(item.w*100):Math.round(item.w*100)+' × '+Math.round(item.d*100))+' cm'
  byId('orientation').textContent=s.angle+'°'
  byId('visibility').textContent=s.visible?'隐藏':replacesOther()?'替换':'显示'
  byId('visibility').setAttribute('aria-pressed',String(s.visible))
  byId('finishName').textContent=finish.name
  for(const b of dialog.querySelectorAll('[data-color]')){
   const id=+b.dataset.color
   if(id)b.style.background=cssColor(finish.values[id-1])
   b.setAttribute('aria-pressed',id===s.color)
  }
  for(const b of dialog.querySelectorAll('[data-slot]'))b.setAttribute('aria-pressed',+b.dataset.slot===slot)
  for(const b of dialog.querySelectorAll('[data-move],[data-turn],[data-color]'))b.disabled=!s.visible
  byId('empty').disabled=zone().every(id=>!plans[slot][id].visible)
  byId('quickUndo').disabled=byId('undo').disabled=!history.length
  byId('copyPlan').textContent=slot?'复制到 A':'复制到 B'
  status.textContent=persisted?message:'无法保存到本机，本次操作仍有效'
 }
 function pose(o,state){
  o.g.position.set(state.x,state.y??o.y??0,state.z)
  o.g.rotation.y=o.angle0+state.angle*Math.PI/180
 }
 function syncPlan(message){
  const down=staticRects.slice(),up=upper.slice()
  for(const o of items){
    const state=placed(o),g=o.g
    g.visible=state.visible
    if(o.id==='tray'||o.id==='cart2'){
     for(const child of g.children)if(child.userData.onlyFor)child.visible=child.userData.onlyFor.includes(state.edition)
    }
    if(o.options){
     for(let i=0;i<=o.options.length;i++)g.children[i].visible=i===state.edition
     const option=select.querySelector('option[value="'+o.id+'"]')
     option.text=option.parentElement.label+' · '+design(o).name
    }
    pose(o,state)
    colors[o.id].apply(state.color)
    if(!g.visible||o.locked||o.rug)continue
    const shape=footprint(o,state)
    const bounds=shape.bounds;bounds.shape=shape
    ;(o.up?up:down).push(bounds)
  }
  try{localStorage.setItem(key,JSON.stringify({slot,plans}));persisted=true}catch{persisted=false}
  update(message)
  sync(down,up)
 }
 function remember(reselect){
  history.push(JSON.stringify({slot,plans,reselect}))
  if(history.length>40)history.shift()
 }
 // Test the whole group in its proposed pose before committing any part.
 function propose(props,resetSet=false){
  const plan=plans[slot],next={...current(),...props}
  const changed=arrange(plan,item.id,next,linked&&('x' in props||'z' in props||'angle' in props))
  if(resetSet)for(const seat of seats)changed[seat.id]=initial(list[seat.id])
  const candidate={...plan,...changed}
  for(const [id,state] of Object.entries(changed)){
   const error=blocked(list[id],state,candidate)
   if(error)return {error}
   if(grab&&!item.rug&&state.visible&&nearPlayer(list[id],footprint(list[id],state)))
    return {error:'请给自己留出站立空间'}
  }
  return {changed}
 }
 function modify(props,resetSet=false){
  const {error,changed}=propose(props,resetSet)
  if(error){update(error,true);sync();return}
  remember()
  Object.assign(plans[slot],changed)
  syncPlan()
  return true
 }
 function choose(o,pan=true){
  item=o;update()
  if(styling())orderChecklist()
  if(pan)focus(o,placed(o))
  else sync()
 }
 function open(hit){
   if(dialog.open)return
   const [view,upperLevel]=onOpen(!!hit)
   styleMode(false)
   compact(!!hit)
   document.body.classList.add('arranging')
   dialog.show()
   const id=upperLevel?'bed-up':view===6?'bed-south':[7,11].includes(view)?'office':
     [3,13,17].includes(view)?'dining':[1,16,2].includes(view)?'chair':'sofa'
   choose(hit||list[id],!hit)
 }
 dialog.onclose=()=>{
   end(true)
   document.body.classList.remove('arranging')
   outlines(item,current(),false)
   sync()
 }
 quick.onclick=()=>{compact(!dialog.classList.contains('quick'));update();sync()}
 function styleMode(value){
   dialog.classList.toggle('styling',value)
   byId('styling').hidden=!value
   byId('editDecor').setAttribute('aria-pressed',value)
   byId('editFurniture').setAttribute('aria-pressed',!value)
 }
 byId('editDecor').onclick=()=>{
   styleMode(true)
   choose(item.view===1?list.table:list.sofa)
 }
 byId('editFurniture').onclick=()=>{styleMode(false);update();sync()}
 function toggleStyle(id,visible){
   const plan=plans[slot],candidate={...plan},skipped=[]
   for(const o of decor){
    if(id&&id!==o.id)continue
    const next={...plan[o.id],visible}
    if(blocked(list[o.id],next,candidate)){skipped.push(design(o).name);continue}
    candidate[o.id]=next
   }
   remember()
   plans[slot]=candidate
   syncPlan(skipped.length?'空间不足 · '+skipped.join('、')+'未摆放':id?
    (visible?'已摆上':'已收起')+design(list[id]).name:visible?'已摆上软装，摆件随家具显示':'已收起软装，家具位置保留')
 }
 change.onclick=()=>{
   if(!item.options)return
   const next=restyle(item,current(),nextEdition())
   const why=blocked(item,next,{...plans[slot],[item.id]:next})
   if(why){update('无法换款 · '+why,true);return}
   remember()
   Object.assign(current(),next)
   syncPlan('已换为'+design(item).name)
 }
 function applyScheme(look){
   const {next,skipped}=scheme(plans[slot],list,look,blocked)
   remember()
   plans[slot]=next
   syncPlan(skipped.length?'空间不足 · '+skipped.join('、')+'未摆放':
     '已换为'+looks[look].name+'，可撤销')
 }
 byId('styleAll').onclick=()=>toggleStyle(null,true)
 byId('bare').onclick=()=>toggleStyle(null,false)
 link.onclick=()=>{linked=!linked;update(linked?'移动或旋转圆桌时，近旁餐椅跟随':'只移动圆桌，椅子留在原位')}
 select.onchange=()=>choose(list[select.value])
 byId('aimPiece').onclick=()=>choose(item)
 function replaceCart(){
   const from=current().visible?item.id:item.alternate,to=list[from].alternate
   const plan=plans[slot],changed=swapCart(plan,from,to)
   const error=blocked(list[to],changed[to],{...plan,...changed})
   if(error){update(error,true);return}
   remember(from)
   Object.assign(plan,changed)
   item=list[to]
   syncPlan(design(item).name+' · '+design(item).size)
 }
 swap.onclick=replaceCart
 byId('quickToggle').onclick=()=>byId('visibility').click()
 byId('visibility').onclick=()=>replacesOther()?replaceCart():modify({visible:!current().visible})
 byId('resetPiece').onclick=()=>{
   const base=initial(item)
   base.visible=true
   if(item.options){
    base.edition=current().edition
    Object.assign(base,home(item,base))
   }
   if(item.seat)Object.assign(base,tuck(item,plans[slot].dining),{color:current().color})
   if(modify(base,item.id==='dining'&&linked))choose(item)
 }
 byId('empty').onclick=()=>{
   remember()
   for(const id of zone())plans[slot][id].visible=false
   syncPlan('已隐藏本区家具，可撤销')
 }
 byId('restore').onclick=()=>{remember();plans[slot]=fresh(slot?'pine':'dusk');syncPlan('已恢复本方案，可撤销');focus(item,placed(item))}
 byId('copyPlan').onclick=()=>{
  remember()
  plans[1-slot]=JSON.parse(JSON.stringify(plans[slot]))
  slot=1-slot;syncPlan('已复制并切换方案，可撤销')
 }
 byId('quickUndo').onclick=byId('undo').onclick=()=>{
   if(!history.length)return
   const state=JSON.parse(history.pop());slot=state.slot;plans=state.plans
   if(state.reselect)item=list[state.reselect]
   syncPlan('已撤销上一步')
 }
 dialog.addEventListener('click',e=>{
   const d=e.target.closest('button')?.dataset
   if(!d)return
   if('scheme' in d)applyScheme(d.scheme)
   if('look' in d)choose(list[d.look])
   if('decor' in d)toggleStyle(d.decor,!plans[slot][d.decor].visible)
   if('slot' in d){slot=+d.slot;syncPlan('已切换到方案 '+(slot?'B':'A'))}
   if('color' in d)modify({color:+d.color})
   if('turn' in d)modify({angle:(current().angle+360+Number(d.turn))%360})
   if('move' in d){
    const a=heading()+Number(d.move)*Math.PI/180,s=current(),step=+byId('distance').value/100
    modify({x:s.x-step*Math.sin(a),z:s.z-step*Math.cos(a)})
   }
 })
 const ray=new T.Raycaster()
 function cast(x,y){
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
  return ray.ray
 }
 function owner(object){
  for(let o=object;o;o=o.parent)if(owners.has(o))return owners.get(o)
 }
 function grabAt(x,y){
  cast(x,y)
  ray.far=12
  const surfaces=[]
  flat.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)surfaces.push(o)})
  let hit=ray.intersectObjects(surfaces,false)[0],target=owner(hit?.object)
  // A fingertip can fall just inside the scoop of the pedestal. For a
  // deliberate hold only, try nearby visible points on the small pieces.
  // Direct hits always win and dragging blank space still pans immediately.
  if(!target&&!dialog.open){
   const small=surfaces.filter(o=>{
     const item=owner(o)
     return item?.alternate||item?.id==='tray'
   })
   for(const [dx,dy] of [[0,-10],[-10,0],[10,0],[0,10]]){
    cast(x+dx,y+dy)
    if(!ray.intersectObjects(small,false).length)continue
    const nearby=ray.intersectObjects(surfaces,false)[0]
    if(!small.includes(nearby?.object))continue
    target=owner(nearby.object)
    hit=nearby
    break
   }
   cast(x,y)
  }
  if(!target||styling()&&dialog.open)return false
  // Drag the underlying furniture by its trim while editing. In walk mode a
  // deliberate hold selects the ornament itself. Keep bare rug swipes free.
  if(dialog.open){
    if(target.rug&&target!==item||target.wall)return false
    if(target.host)target=list[anchor(target,plans[slot])]
  }
  if(dialog.open)choose(target,false)
  else open(target)
  if(target.locked)return true
  // Anchor the original pointer ray at the selected height, including
  // offset hits. A near-horizontal ray instead uses screen displacement.
  const plane=new T.Plane(new T.Vector3(0,1,0),-hit.point.y)
  const point=ray.ray.intersectPlane(plane,new T.Vector3())
  grab={x,y,start:current(),point,plane,level:!point||ray.ray.direction.y>-.12,
    scale:2*hit.distance*Math.tan(camera.fov*Math.PI/360)/innerHeight}
  return true
 }
 function move(x,y){
  if(!grab)return
  const {start,point,plane,level,scale}=grab
  let dx,dz
  if(level){
   const u=(x-grab.x)*scale,v=(y-grab.y)*scale,a=heading()
   dx=u*Math.cos(a)+v*Math.sin(a);dz=v*Math.cos(a)-u*Math.sin(a)
  }else{
   const r=cast(x,y),p=new T.Vector3()
   if(r.direction.y>-.05||!r.intersectPlane(plane,p))return
   dx=p.x-point.x;dz=p.z-point.z
  }
  // Sweep along the path, including fast flicks across narrow obstacles.
  const from=grab.last||start,tx=start.x+dx-from.x,tz=start.z+dz-from.z
  const steps=Math.max(1,Math.ceil(Math.hypot(tx,tz)/.035))
  let error=''
  for(let i=1;i<=steps;i++){
   const result=propose({x:from.x+tx*i/steps,z:from.z+tz*i/steps})
   if(result.error){error=result.error;break}
   grab.changed=result.changed
   grab.last=result.changed[item.id]
  }
  if(grab.changed){
   const preview={...plans[slot],...grab.changed}
   for(const o of items)if(o.host||o.id in grab.changed)pose(o,placement(o,list,preview))
  }
  const now=grab.last||start
  outlines(item,now,true,!!error)
  status.textContent=error||'移动 '+Math.round(Math.hypot(now.x-start.x,now.z-start.z)*100)+' cm · 松开保存'
  dialog.classList.toggle('blocked',!!error)
  sync()
 }
 function end(cancel=false){
  if(!grab)return
  const {changed,start,last}=grab
  grab=null
  dialog.classList.remove('blocked')
  if(!cancel&&changed&&Math.hypot(last.x-start.x,last.z-start.z)>.001){
   remember()
   Object.assign(plans[slot],changed)
   syncPlan('已放置，可撤销或继续拖动')
  }else if(changed)syncPlan()
  else{if(cancel)update();sync()}
 }
 syncPlan()
 return {open:()=>open(),grabAt,move,end,dialog}
}
