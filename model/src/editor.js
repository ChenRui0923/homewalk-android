import * as T from 'three'
import {initial,footprint,collision} from './placement.js'

const key='homewalk-layout-2'
const byId=id=>document.getElementById(id)
const topics=[
 ['客厅',['sofa','console','trial']],['餐厨',['dining','bar-a','bar-b']],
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
 const leather=item.id==='sofa'||item.id.startsWith('bed')
 const fabric=['chair','office','swivel'].includes(item.id)
 const mats=new Map()
 item.g.traverse(ch=>{
   const m=ch.material
   if(!ch.isMesh||!m?.isMeshStandardMaterial||m.transparent)return
   const target=leather?m.name==='油蜡牛皮'||m.name==='床头软皮':
     fabric?['苔绿亚麻','燕麦色织物','书桌椅布面'].includes(m.name):m.map?.name==='veneer'
   if(!target)return
   if(!mats.has(m))mats.set(m,m.clone())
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
 return (item,state,active)=>{
  shape.visible=!!(active&&state.visible)
  if(!shape.visible)return
  shape.position.set(state.x,item.up?2.961:.011,state.z)
  shape.rotation.y=state.angle*Math.PI/180
  const len=Math.min(.19,item.w*.28,item.d*.28)
  shape.children.forEach((ch,i)=>{
    const a=i%2?len:.013,b=i%2?.013:len
    ch.scale.set(a,1,b)
    ch.position.set((i&2?-1:1)*(item.w+.088-a)/2,0,(i&4?-1:1)*(item.d+.088-b)/2)
  })
 }
}
function read(name){try{return JSON.parse(localStorage.getItem(name))}catch{return null}}
export function editor({list,flat,scene,camera,staticRects,upper,sync,focus,heading,onOpen}){
 const dialog=byId('layout'),select=byId('pieces'),status=byId('layoutStatus')
 const items=Object.values(list)
 const fresh=()=>Object.fromEntries(items.map(o=>[o.id,initial(o)]))
 const outlines=marker(scene),colors={},owners=new Map(),history=[]
 let saved=read(key),slot=saved?.slot===1?1:0,plans=[fresh(),fresh()],item=list.sofa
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
 const legacy=read('residence-f1-v1')
 for(const o of items){
  for(let i=0;i<2;i++){
   const s=saved?.plans?.[i]?.[o.id]
   if(s&&[s.x,s.z,s.angle,s.color].every(Number.isFinite)&&Number.isInteger(s.color)&&
     s.color>=0&&s.color<5&&typeof s.visible==='boolean')plans[i][o.id]=s
  }
  const old=legacy?.[o.view===1?'alcove':o.id]
  if(!saved&&typeof old==='boolean')plans[0][o.id].visible=old
 }
 const blocked=(o,s,plan=plans[slot])=>collision(o,s,list,plan,staticRects,upper)
 for(let i=0;i<2;i++)if(items.some(o=>blocked(o,plans[i][o.id],plans[i])))plans[i]=fresh()
 const current=()=>plans[slot][item.id]
 const zone=()=>topics.find(([,ids])=>ids.includes(item.id))[1]
 const note='点画面选家具，或从清单切换'
 let persisted=true
 function update(message=note){
  const s=current(),finish=colors[item.id]
  outlines(item,s,dialog.open)
  select.value=item.id
  byId('measures').textContent=item.size||(item.round?'直径 '+Math.round(item.w*100):Math.round(item.w*100)+' × '+Math.round(item.d*100))+' cm'
  byId('orientation').textContent=s.angle+'°'
  byId('visibility').textContent=s.visible?'隐藏':'显示'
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
  byId('undo').disabled=!history.length
  byId('copyPlan').textContent=slot?'复制到 A':'复制到 B'
  status.textContent=persisted?message:'无法保存到本机，本次操作仍有效'
 }
 function syncPlan(message){
  const down=staticRects.slice(),up=upper.slice()
  for(const o of items){
    const state=plans[slot][o.id],g=o.g
    g.visible=state.visible
    g.position.x=state.x;g.position.z=state.z
    g.rotation.y=o.angle0+state.angle*Math.PI/180
    colors[o.id].apply(state.color)
    if(!g.visible)continue
    const shape=footprint(o,state)
    const bounds=shape.bounds;bounds.shape=shape
    ;(o.up?up:down).push(bounds)
  }
  try{localStorage.setItem(key,JSON.stringify({slot,plans}));persisted=true}catch{persisted=false}
  update(message)
  sync(down,up)
 }
 function remember(){
  history.push(JSON.stringify({slot,plans}))
  if(history.length>40)history.shift()
 }
 function modify(props){
  const next={...current(),...props}
  const error=blocked(item,next)
  if(error){update(error);return}
  remember()
  plans[slot][item.id]=next
  syncPlan()
  return true
 }
 function choose(o,pan=true){
  item=o;update()
  if(pan)focus(o,current())
  else sync()
 }
 function open(){
   if(dialog.open)return
   const [view,upperLevel]=onOpen()
   document.body.classList.add('arranging')
   dialog.show()
   const id=upperLevel?'bed-up':view===6?'bed-south':[7,11].includes(view)?'office':
     [3,13,17].includes(view)?'dining':[1,16,2].includes(view)?'chair':'sofa'
   choose(list[id])
 }
 dialog.onclose=()=>{
   document.body.classList.remove('arranging')
   outlines(item,current(),false)
   sync()
 }
 select.onchange=()=>choose(list[select.value])
 byId('aimPiece').onclick=()=>choose(item)
 byId('visibility').onclick=()=>modify({visible:!current().visible})
 byId('resetPiece').onclick=()=>{if(modify(initial(item)))choose(item)}
 byId('empty').onclick=()=>{
   remember()
   for(const id of zone())plans[slot][id].visible=false
   syncPlan('已隐藏本区家具，可撤销')
 }
 byId('restore').onclick=()=>{remember();plans[slot]=fresh();syncPlan('已恢复本方案，可撤销');focus(item,current())}
 byId('copyPlan').onclick=()=>{
  remember()
  plans[1-slot]=JSON.parse(JSON.stringify(plans[slot]))
  slot=1-slot;syncPlan('已复制并切换方案，可撤销')
 }
 byId('undo').onclick=()=>{
   if(!history.length)return
   const state=JSON.parse(history.pop());slot=state.slot;plans=state.plans
   syncPlan('已撤销上一步')
 }
 dialog.addEventListener('click',e=>{
   const d=e.target.closest('button')?.dataset
   if(!d)return
   if('slot' in d){slot=+d.slot;syncPlan('已切换到方案 '+(slot?'B':'A'))}
   if('color' in d)modify({color:+d.color})
   if('turn' in d)modify({angle:(current().angle+360+Number(d.turn))%360})
   if('move' in d){
    const a=heading()+Number(d.move)*Math.PI/180,s=current(),step=+byId('distance').value/100
    modify({x:s.x-step*Math.sin(a),z:s.z-step*Math.cos(a)})
   }
 })
 const ray=new T.Raycaster()
 function pick(x,y){
   if(!dialog.open)return
   ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
   ray.far=12
   const surfaces=[]
   flat.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)surfaces.push(o)})
   const hit=ray.intersectObjects(surfaces,false)[0]
   for(let o=hit?.object;o;o=o.parent)if(owners.has(o)){choose(owners.get(o),false);return}
   update('请选择可移动家具，固定柜体保留原位')
 }
 syncPlan()
 return {open,pick,dialog}
}
