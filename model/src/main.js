import {windowLight} from './window-light.js'
import {illumination} from './time-of-day.js'
import {editor} from './editor.js'
import {touches} from './placement.js'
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
let night=location.hash==='#dusk'
if(!night&&location.hash!=='#day'){
 try{night=localStorage.getItem('homewalk-evening')==='1'}catch{}
}
function openGallery(spot,sofaView){
 if(!frames.length)return
 const linked={2:16,5:12,10:12}
 const match=linked[spot]??spot
 const front=sofaView&&frames.find(b=>b.dataset.frame==='sofa')
 selectFrame(front||(night&&spot===0&&frames.find(b=>b.dataset.frame==='night'))||frames.find(b=>+b.dataset.scene===match)||frames[0])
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
 const {flat,staticRects,upper,list}=room(scene,'dusk')
 shade(flat)
 const shadows=windowLight(renderer,scene,flat,list)
 const setLight=illumination(scene,flat,hemi,sky)
 const lightSwitch=$('#twilight')
 function switchTime(next){
   night=next;setLight(night)
   lightSwitch.setAttribute('aria-pressed',night)
   lightSwitch.title=night?'切换白天':'切换夜景'
   try{localStorage.setItem('homewalk-evening',night?'1':'0')}catch{}
   dirty=true
 }
 lightSwitch.onclick=()=>switchTime(!night)
 // Keep the lights registered: switching a piece off only zeros its power,
 // so trying different combinations doesn't compile new shader variants.
 const lamps=[['floorLamp',1.317,.39,1.46],['lantern',.195,.068,.79],['fern',.20,.066,.72],['opal',.219,.186,1.41],['tree',.478,.225,2.04]].map(([id,h,power,range])=>{
   const light=new T.PointLight(0xffbe78,0,range,id==='floorLamp'?1.56:2)
   scene.add(light)
   return {id,piece:list[id].g,light,h,power}
 })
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
 kit(player).shadow(0,0,.65,.51,.21,.006)
 const keys=new Set(),joystick={x:0,y:0},knob=$('.stick span'),pad=$('.stick')
 let y=0
 let x=0,z=0,yaw=0,pitch=0,third=false,rects=staticRects,upperRects=upper,dirty=true,phase=0,pace=0,last=0
 function legal(a,b,r=.173,all=rects){
  return walk(a,b,y,r,all,all===staticRects?upper:upperRects)
 }
 let spot=-1,sofaView=false,wideView=false,overview=0
 function activeSpot(i=where(x,z,y,yaw)){
  if(i===spot)return
  spot=i
  $('#roomName').textContent=(views[i][4]>2.5?'二层':'一层')+'　·　'+rooms[i].replace('二楼','')
  $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.view===i)))
  $$('[data-direct]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.direct===i)))
 }
 function clearPosition(){
   if(legal(x,z))return
   // Recover the nearest free standing point after a plan change or teleport.
   for(let radius=.05;radius<=3;radius+=.05)for(let i=0;i<32;i++){
     const angle=i*PI/16,tx=x+radius*Math.cos(angle),tz=z+radius*Math.sin(angle)
     if(legal(tx,tz)&&Math.abs(stairHeight(tx,tz,y)-y)<.01){x=tx;z=tz;return}
   }
 }
 function go(i){
  overview=0
  wideView=sofaView=false
  door.visible=i===reverse
  gate=0;door.rotation.y=0;action.hidden=!door.visible
  ;[x,z,yaw,pitch,y]=views[i];pace=0;phase=0;clearPosition();dirty=true;activeSpot(i)
 }
 function setMode(t){
  if(t){wideView=false;overview=0}
  third=t;$('#first').setAttribute('aria-pressed',!t);$('#third').setAttribute('aria-pressed',t)
  dirty=true
 }
 const viewsById={landing:12,door:14,reverse:15,kitchen:3,fridge:13,corner:17,desk:11,bedroom:7,window:16,master:8,living:0}
 function sofaFront(){
  setMode(false)
  go(0)
  x=-1.32;z=-.18;yaw=-half;pitch=-.313;sofaView=true
  clearPosition()
 }
 // Face the table from its long side, staying in the window aisle.
 function teaFront(state){
  setMode(false)
  go(1)
  const a=state.angle*PI/180
  x=state.x-1.46*Math.cos(a);z=state.z+1.46*Math.sin(a)
  if(!legal(x,z)){x=views[1][0];z=views[1][1];clearPosition()}
  const dx=x-state.x,dz=z-state.z
  yaw=Math.atan2(dx,dz);pitch=-Math.atan2(.66,Math.max(.24,Math.hypot(dx,dz)))
 }
 function restoreView(){
  const id=location.hash.slice(1)
  if(!id||id==='dusk'||id==='day'){
    if(id)switchTime(id==='dusk')
    setMode(false);go(0);x=-1.60;z=2.35;clearPosition();yaw=-.736;pitch=-.103;wideView=true;overview=1
    return
  }
  if(id==='sofa')return sofaFront()
  if(id==='tea'){
   const table=list.table.g
   return teaFront({...table.position,angle:table.rotation.y*180/PI})
  }
  if(id==='wardrobe'){
   go(6)
   x=-2.88;z=.823;yaw=-.76;pitch=-.08
   return
  }
  go(Object.hasOwn(viewsById,id)?viewsById[id]:0)
 }
 addEventListener('hashchange',restoreView)
 const layout=editor({list,flat,scene,camera,staticRects,upper,heading:()=>yaw,
  nearPlayer(item,shape){
   return item.up===(y>2.35)&&touches(shape,x,z,.173)
  },
  onOpen(direct){
   $('#tip').hidden=true
   if(direct){keys.clear();joyEnd()}else{stop();setMode(false)}
   return [spot,y>2.35]
  },
  sync(down,up){
   shadows.changed()
   if(down){rects=down;upperRects=up;clearPosition()}
   dirty=true
  },
  focus(item,state){
    setMode(false)
    go(item.view)
    if(item.id==='table'||item.tea)return teaFront(state)
    if(item.seat){
      // Look in from the aisle behind this backrest. Looking across the
      // table would hide the selected chair behind the top and other seats.
      const angle=item.angle0+state.angle*PI/180
      aisle:for(const distance of [1.25,1.02,.82,.64]){
        for(const offset of [0,.42,-.42,.78,-.78]){
         const a=angle+offset,tx=state.x-distance*Math.sin(a),tz=state.z-distance*Math.cos(a)
         if(Math.abs(tx)<1.81&&legal(tx,tz)){x=tx;z=tz;break aisle}
        }
      }
    }
    if(item.id==='sofa'){
      x=-1.32;z=state.z;clearPosition();sofaView=true
    }
    if(item.id==='console'||item.host==='console'||item.id==='tree'){
      x=.71;z=state.z;clearPosition();sofaView=item.id==='console'
    }
    if(item.id==='coffee'||item.host==='coffee'){x=state.x-1.29;z=state.z;clearPosition()}
    if(item.id==='print'||item.host==='sofa'||item.id==='floorLamp'||item.id==='rug'){
      x=-1.32;z=Math.min(1.19,state.z);clearPosition()
    }
    if(item.alternate||item.id==='tray'||item.host==='tray'||item.host==='cart2'){
      // Look from the aisle rather than through the armrest.
      const a=state.angle*PI/180
      x=state.x-1.35*Math.cos(a);z=state.z+1.35*Math.sin(a)
      if(!legal(x,z)){x=-.56;z=state.z;clearPosition()}
    }
    if(item.id.startsWith('bar-')){x=-1.001;z=4.288;clearPosition()}
    if(item.id==='side-up'){x=-3.181;z=-.876;clearPosition()}
    if(item.id==='side-north'){x=-3.15;z=7.481;clearPosition()}
    const dx=x-state.x,dz=z-state.z
    yaw=Math.atan2(dx,dz)
    const height=item.aim??(item.host?(state.y||0)+.13:item.id==='console'||item.id==='sofa'?.72:item.rug?.01:.53)
    pitch=-Math.atan2(1.48-height,Math.max(.24,Math.hypot(dx,dz)))
    dirty=true
  }
 })
 if(!['#day','#dusk'].includes(location.hash))switchTime(night)
 restoreView()
 $('#first').onclick=()=>setMode(false);$('#third').onclick=()=>setMode(true)
 $('#reset').onclick=()=>go(0)
 $$('[data-view]').forEach(b=>b.onclick=()=>{$('#places').close();go(+b.dataset.view)})
 $$('[data-direct]').forEach(b=>b.onclick=()=>go(+b.dataset.direct))
 $('#sofaFront').onclick=()=>{$('#places').close();sofaFront()}
 $('#showPlaces').onclick=()=>modal('#places')
 function modal(id){
   stop();$(id).showModal()
 }
 $('#showLayout').onclick=layout.open
 $('#showGallery').onclick=()=>{stop();openGallery(spot,sofaView&&spot===0)}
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
 const hold=$('#hold')
 function disarm(){
  clearTimeout(drag?.timer)
  hold.hidden=true
 }
 function release(cancel){
  disarm()
  if(drag?.piece)layout.end(cancel)
  drag=null
 }
 function acquire(){
  if(!drag)return
  disarm()
  drag.piece=layout.grabAt(drag.x,drag.y)
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 // Cancel a pending hold on any second contact, including the joystick.
 document.addEventListener('pointerdown',e=>{
  if(drag&&e.pointerId!==drag.id)release(true)
 },true)
 canvas.onpointerdown=e=>{
  if(drag||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  if(layout.dialog.open){acquire();return}
  if(joyID!==null||keys.size||!e.isPrimary)return
  hold.style.left=drag.x+'px';hold.style.top=drag.y+'px';hold.hidden=false
  drag.timer=setTimeout(acquire,420)
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moving&&Math.hypot(dx,dy)<7)return
  disarm();drag.moving=true
  if(drag.piece){if(layout.dialog.open)layout.move(e.clientX,e.clientY);return}
  const k=2.3/Math.max(385,Math.min(innerWidth,innerHeight))
  yaw+=dx*k;pitch=clamp(pitch+dy*k,-1.16,.94)
  drag.x=e.clientX;drag.y=e.clientY;dirty=true
 }
 canvas.onpointerup=e=>{if(drag?.id===e.pointerId)release(!layout.dialog.open)}
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)release(true)}
 addEventListener('resize',()=>release(true))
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
 function stop(){release(true);keys.clear();joyEnd()}
 addEventListener('blur',stop)
 document.addEventListener('visibilitychange',stop)
 addEventListener('keydown',e=>{
  if(drag)release(true)
  if(e.code==='Escape'&&layout.dialog.open)layout.dialog.close()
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
     wideView=sofaView=false
     const nx=x+dv*(right*c-forward*s),nz=z+dv*(-right*s-forward*c)
     if(legal(nx,z)){x=nx;y=stairHeight(x,z,y)}
     if(legal(x,nz)){z=nz;y=stairHeight(x,z,y)}
   }
   const dx=Math.hypot(x-ox,z-oz)
   if(dx>.00001){phase+=5.05*dx;dirty=true}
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
   if(!wideView&&overview>0){
     overview=T.MathUtils.damp(overview,0,10,dt)
     if(overview<.005)overview=0
     dirty=true
   }
   if(!dirty)return
   activeSpot()
   player.visible=third
   player.position.set(x,y,z);player.rotation.y=yaw
   const portrait=camera.aspect<.86
   if(third){
    pose(phase,pace,{forward,right,dt})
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
    // Match the 17.7 mm study on landscape screens. Cap the vertical
    // angle on phones to avoid stretching the walls above the viewer.
    if(overview){
      const fov=clamp(360/PI*Math.atan((portrait?.845:18/17.7)/camera.aspect),54,119)
      camera.fov=T.MathUtils.lerp(camera.fov,fov,overview)
      camera.position.y-=.25*overview
      camera.rotation.x+=.06*overview
      if(portrait)camera.rotation.y+=.035*overview
    }
    // Keep both side pieces in the sofa overview, even on tall phones.
    if(sofaView)camera.fov=Math.max(camera.fov,Math.min(122,360/PI*Math.atan(.805/camera.aspect)))
   }
   if(layout.dialog.open&&!layout.dialog.classList.contains("quick")){
    const box=layout.dialog.getBoundingClientRect()
    // Shift the projection so aiming a piece centres it in the unobscured area.
    const low=box.top>innerHeight*.38&&innerWidth<=760&&innerHeight>530
    camera.setViewOffset(innerWidth,innerHeight,low?0:(innerWidth-box.left)/2,low?(innerHeight-box.top)/2:0,innerWidth,innerHeight)
   }else if(camera.view?.enabled)camera.clearViewOffset()
   camera.updateProjectionMatrix()
   const light=scene.getObjectByName("餐厅吊灯")
   if(light)light.visible=Math.hypot(camera.position.x,camera.position.z-3.10)>1.11||!third
   const above=y>2.08,nearStair=x< -1.62&&z>.79&&z<4.36
   rooms3d['二层 · 主卧'].visible=above||nearStair
   rooms3d['二层 · 主卫'].visible=above||nearStair
   rooms3d['一层 · 阳台侧次卧'].visible=!above||nearStair
   rooms3d['一层 · 厨房侧卧室'].visible=!above||nearStair
   rooms3d['开放厨房'].visible=!above
   rooms3d['入户玄关'].visible=!above
   rooms3d['洗衣阳台'].visible=!above
   for(const {id,piece,light,h,power} of lamps){
     const modern=piece.children[1]?.visible
     const enabled=piece.visible&&!above&&(id!=='fern'||modern)&&(id!=='tree'||(modern&&night))
     light.intensity=enabled?power*(night?2.25:.7):0
     if(id==='floorLamp'&&modern)light.position.set(-.2,1.435,-.43).applyQuaternion(piece.quaternion).add(piece.position)
     else if(id==='floorLamp'&&piece.children[2]?.visible)light.position.set(0,1.44,0).add(piece.position)
     else if(id==='tree')light.position.set(.085,.685,.081).applyQuaternion(piece.quaternion).add(piece.position)
     else light.position.set(0,h,0).add(piece.position)
   }
   shadows.draw(night)
   renderer.render(scene,camera);dirty=false
 }
 T.DefaultLoadingManager.onLoad=()=>{
   dirty=true;step(.016)
   if(!document.body.classList.contains('ready')){
    try{
     if(!localStorage.getItem('homewalk-hold-tip')&&innerWidth<=760){
      $('#tip').hidden=false
      $('#tip').onanimationend=()=>$('#tip').hidden=true
      localStorage.setItem('homewalk-hold-tip','1')
     }
    }catch{}
   }
   document.body.classList.add('ready')
   setTimeout(()=>{$('#loading').style.display='none'},440)
 }
 dirty=false
 function tick(now){const dt=clamp((now-last)*.001,.001,.08);last=now;step(dt);requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
}
if(frames.length){
 const cover=(night&&frames.find(b=>b.dataset.frame==='night'))||frames[0]
 $('#cover').src=cover.dataset.file
 $('#cover').alt=cover.textContent+'静态精渲'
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
