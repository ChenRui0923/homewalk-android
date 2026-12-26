import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {addLandingDoor} from './bedrooms.js'
import {room} from './room.js'
import {shade} from './light.js'
import {stairHeight} from './stairs.js'
import {views,rooms,where,walk} from './travel.js'
import {createAvatar} from './avatar.js'
import {kit,half,PI,materials} from './assets.js'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const clamp=T.MathUtils.clamp
const gallery=$('#gallery'),still=$('#still'),frames=$$('[data-scene]')
function selectFrame(b){
 still.src=b.dataset.file
 still.alt=b.textContent+' · 三维模型静态精渲'
 for(const item of frames)item.setAttribute('aria-pressed',item===b)
}
function openGallery(spot){
 if(!frames.length)return
 const linked={2:16,5:12,10:12}
 const match=linked[spot]??spot
 selectFrame(frames.find(b=>+b.dataset.scene===match)||frames[0])
 gallery.showModal()
 gallery.querySelector('[aria-pressed="true"]').scrollIntoView({block:"nearest",inline:"center"})
}
for(const b of frames)b.onclick=()=>selectFrame(b)
gallery.querySelector('[data-close]').onclick=()=>gallery.close()
gallery.onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 const n=frames.findIndex(b=>b.getAttribute('aria-pressed')==='true')
 const next=frames[(n+(e.key==='ArrowRight'?1:-1)+frames.length)%frames.length]
 selectFrame(next);next.focus()
}
function boot(){
 const canvas=$('#view')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.max(.84,Math.sqrt(2250000/(innerWidth*innerHeight)))))
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.042
 renderer.shadowMap.enabled=false
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene()
 scene.background=new T.Color(0xe9e7e1)
 const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.276;pm.dispose();env.dispose()
 const camera=new T.PerspectiveCamera(62,1,.052,1800)
 camera.rotation.order='YXZ'
 const hemi=new T.HemisphereLight(0xfffaff,0xfbeee2,2.54)
 const sky=new T.DirectionalLight(0xf5f9ff,.28)
 sky.position.set(-1,3,-6)
 scene.add(hemi,sky)
 const {flat,staticRects,upper,list}=room(scene)
 shade(flat)
 const door=addLandingDoor(flat,materials()),action=$('#doorAction')
 const reverse=15
 let gate=0
 function openDoor(){
   if(!door.visible||gate)return
   action.hidden=true
   gate=performance.now();dirty=true
 }
 action.onclick=openDoor
 const rooms3d={};for(const name of ['二层 · 主卧','二层 · 主卫','一层 · 阳台侧次卧','一层 · 厨房侧卧室','开放厨房','入户玄关','过厅','洗衣阳台'])rooms3d[name]=flat.getObjectByName(name)
 const {group:avatar,pose}=createAvatar()
 const player=new T.Group();player.add(avatar);scene.add(player)
 kit(player).shadow(0,0,.65,.51,.42,.006)
 const keys=new Set(),joystick={x:0,y:0},knob=$('.stick span'),pad=$('.stick')
 let y=0
 let x=0,z=0,yaw=0,pitch=0,third=false,rects=[],dirty=true,phase=0,pace=0,last=0
 function legal(a,b,r=.173,all=rects){
  return walk(a,b,y,r,all,upper)
 }
 let spot=-1
 function activeSpot(i=where(x,z,y,yaw)){
  if(i===spot)return
  spot=i
  $('#roomName').textContent=(views[i][4]>2.5?'二层':'一层')+'　·　'+rooms[i].replace('二楼','')
  $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.view===i)))
  $$('[data-direct]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.direct===i)))
 }
 function go(i){
  door.visible=i===reverse
  gate=0;door.rotation.y=0;action.hidden=!door.visible
  ;[x,z,yaw,pitch,y]=views[i];pace=0;phase=0;dirty=true;activeSpot(i)
 }
 function setMode(t){
  third=t;$('#first').setAttribute('aria-pressed',!t);$('#third').setAttribute('aria-pressed',t)
  dirty=true
 }
 function layout(update=true){
  const flags={sofa:$('#sofa').checked,alcove:$('#alcove').checked,trial:$('#trial').checked}
  rects=staticRects.slice()
  for(const [id,o] of Object.entries(list)){
   o.g.visible=flags[id]??flags.alcove
   if(o.g.visible)rects.push(o.bounds)
  }
  if(!legal(x,z))go(0)
  if(update)try{localStorage.setItem('residence-f1-v1',JSON.stringify(flags))}catch{}
  renderer.shadowMap.needsUpdate=dirty=true
 }
 try{const state=JSON.parse(localStorage.getItem('residence-f1-v1'))
 if(state)for(const id of ['trial','sofa','alcove'])if(typeof state[id]==='boolean')$('#'+id).checked=state[id]}catch{}
 const viewsById={landing:12,door:14,reverse:15,kitchen:3,fridge:13,corner:17,desk:11,bedroom:7,window:16,master:8,living:0}
 function restoreView(){
  const id=location.hash.slice(1)
  if(id==='wardrobe'){
   go(6)
   x=-2.88;z=.823;yaw=-.76;pitch=-.08
   return
  }
  go(Object.hasOwn(viewsById,id)?viewsById[id]:0)
 }
 addEventListener('hashchange',restoreView)
 restoreView();layout(false)
 function resetToggle(all){
  $('#sofa').checked=$('#alcove').checked=all;$('#trial').checked=false;layout()
 }
 for(const input of $$('input'))input.onchange=()=>layout()
 $('#restore').onclick=()=>resetToggle(true);$('#empty').onclick=()=>resetToggle(false)
 $('#first').onclick=()=>setMode(false);$('#third').onclick=()=>setMode(true)
 $('#reset').onclick=()=>go(0)
 $$('[data-view]').forEach(b=>b.onclick=()=>{$('#places').close();go(+b.dataset.view)})
 $$('[data-direct]').forEach(b=>b.onclick=()=>go(+b.dataset.direct))
 $('#showPlaces').onclick=()=>modal('#places')
 function modal(id){
   stop();$(id).showModal()
 }
 $('#showLayout').onclick=()=>modal('#layout')
 $('#showGallery').onclick=()=>{stop();openGallery(spot)}
 $('#showHelp').onclick=()=>modal('#help')
 for(const d of $$('dialog')){
  d.querySelector('[data-close]').onclick=()=>d.close()
  d.onclick=e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}
 }
 if(!document.fullscreenEnabled)$('#fullscreen').style.display='none'
 $('#fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
 }
 function resize(){
  camera.aspect=innerWidth/innerHeight
  renderer.setSize(innerWidth,innerHeight,false);dirty=true
 }
 resize();addEventListener('resize',resize)
 let drag=null,joyID=null
 canvas.onpointerdown=e=>{
  if(drag||e.button!==0)return
  canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const k=2.3/Math.max(385,Math.min(innerWidth,innerHeight))
  yaw+=(e.clientX-drag.x)*k;pitch=clamp(pitch+(e.clientY-drag.y)*k,-1.16,.94)
  drag.x=e.clientX;drag.y=e.clientY;dirty=true
 }
 canvas.onlostpointercapture=()=>drag=null
 function joyMove(e){
   if(e.pointerId!==joyID)return
   const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.5
   const length=Math.max(Math.hypot(dx,dy),r.width*.32)
   joystick.x=dx/length;joystick.y=dy/length
   knob.style.transform='translate('+joystick.x*29+'px,'+joystick.y*29+'px)'
 }
 pad.onpointerdown=e=>{if(joyID!==null)return;joyID=e.pointerId;pad.setPointerCapture(joyID);joyMove(e)}
 pad.onpointermove=joyMove
 function joyEnd(){joystick.x=joystick.y=0;joyID=null;knob.style.transform=''}
 pad.onlostpointercapture=joyEnd
 function stop(){drag=null;keys.clear();joyEnd()}
 addEventListener('blur',stop)
 document.addEventListener('visibilitychange',stop)
 addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||$('dialog[open]'))return
  const k=e.code
  if(k==='KeyV'&&!e.repeat)setMode(!third)
  if(k==='KeyR')go(0)
  if(k.startsWith('Arrow'))e.preventDefault()
  keys.add(k)
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 const has=(a,b)=>+(keys.has(a)||keys.has(b))
 function step(dt){
   const turn=has('KeyQ')-has('KeyE')
   if(turn){yaw+=turn*1.75*dt;dirty=true}
   const forward=has('ArrowUp','KeyW')-has('ArrowDown','KeyS')-joystick.y
   const right=has('ArrowRight','KeyD')-has('ArrowLeft','KeyA')+joystick.x
   const dv=1.45*dt/Math.max(1,Math.hypot(forward,right))
   const ox=x,oz=z,c=Math.cos(yaw),s=Math.sin(yaw)
   if(forward||right){
     const nx=x+dv*(right*c-forward*s),nz=z+dv*(-right*s-forward*c)
     if(legal(nx,z)){x=nx;y=stairHeight(x,z,y)}
     if(legal(x,nz)){z=nz;y=stairHeight(x,z,y)}
   }
   const dx=Math.hypot(x-ox,z-oz)
   if(dx>.00001){phase+=6.55*dx;dirty=true}
   const next=dx>.00001?clamp(dx/dt/1.45,0,1):0
   if(Math.abs(pace-next)>.002){pace=T.MathUtils.damp(pace,next,17,dt);dirty=true}else pace=next
   // Show the actual leaf in the reverse view. Open it as one approaches.
   // Hide the fully opened leaf so that it never masks the patterned arch.
   if(door.visible && (x> -4.61 || z<.13 || z>1.02 || Math.sin(yaw)>-.48))openDoor()
   if(gate>0){
    const progress=clamp((performance.now()-gate)/535,0,1)
    door.rotation.y=progress*progress*(3-2*progress)*1.47
    if(progress>=1){door.visible=false;gate=0}
    dirty=true
   }
   if(!dirty)return
   activeSpot()
   player.visible=third
   player.position.set(x,y,z);player.rotation.y=yaw
   const portrait=camera.aspect<.86
   if(third){
    pose(phase,pace)
    // Shorten the boom at walls and cabinetry. A near-wall fallback keeps the view clear.
    let dist=.025
    const clip=staticRects
    for(;dist<1.94;dist+=.03)if(!legal(x+s*dist,z+c*dist,.11,clip))break
    dist=Math.max(.04,dist-.04)
    const off=clamp((dist-.45)*.145,0,.21)
    let cx=x+s*dist+c*off,cz=z+c*dist-s*off
    if(!legal(cx,cz,.083,clip)){cx=x+s*dist;cz=z+c*dist}
    const t=clamp((dist-.16)/.79,0,1)
    camera.position.set(cx,y+1.60+.32*t,cz)
    avatar.visible=dist>.55
    camera.rotation.set(clamp(pitch-.218*t,-.87,.25),yaw,0)
    camera.fov=portrait?85:69
   }else{
    camera.position.set(x,y+1.48,z);camera.rotation.set(pitch,yaw,0)
    camera.fov=portrait?85:clamp(67-(camera.aspect-1.38)*14,52,76)
   }
   camera.updateProjectionMatrix()
   const light=scene.getObjectByName("餐厅吊灯")
   if(light)light.visible=Math.hypot(camera.position.x,camera.position.z-3.10)>.54||!third
   const above=y>2.08,nearStair=x< -1.62&&z>.79&&z<4.36
   rooms3d['二层 · 主卧'].visible=above||nearStair
   rooms3d['二层 · 主卫'].visible=above||nearStair
   rooms3d['一层 · 阳台侧次卧'].visible=!above||nearStair
   rooms3d['一层 · 厨房侧卧室'].visible=!above||nearStair
   rooms3d['开放厨房'].visible=!above
   rooms3d['入户玄关'].visible=!above
   rooms3d['洗衣阳台'].visible=!above
   renderer.render(scene,camera);dirty=false
 }
 T.DefaultLoadingManager.onLoad=()=>{
   dirty=true;step(.016)
   document.body.classList.add('ready')
   setTimeout(()=>{$('#loading').style.display='none'},440)
 }
 dirty=false
 function tick(now){const dt=clamp((now-last)*.001,.001,.08);last=now;step(dt);requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
}
if(frames.length){
 $('#cover').src=frames[0].dataset.file
 $('#cover').alt=frames[0].textContent+'静态精渲'
}else{
 for(const id of ['#showGallery','#cover','#peek'])$(id).style.display='none'
}
$('#peek').onclick=()=>openGallery(0)
requestAnimationFrame(()=>requestAnimationFrame(()=>{
try{boot()}catch(err){
 console.error(err)
 $('#loading').innerHTML='<div>此浏览器无法启动三维漫游，请开启 WebGL 2 和硬件加速。<br><button class="glass" id="fallback">查看静态精渲图</button></div>'
 if(frames.length)$('#fallback').onclick=()=>openGallery(0)
 else $('#fallback').remove()
}

}))
