import {edition,visibleIn} from './schemes.js'
import {initial} from './placement.js'
import {decor,variants,placement} from './decor.js'
import {district} from './district.js'
import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {kit,materials,PI,half,add,basic,std,gradient,ctx,tex} from './assets.js'
import {lightFittings,windowSide} from './fixtures.js'
import {buildEntry} from './entry.js'
import {buildStairs} from './stairs.js'
import {buildBedrooms} from './bedrooms.js'
import {buildKitchen,kitchenBay} from './kitchen.js'
import {buildLaundry} from './laundry.js'
import {createDiningTable,createCordChair,createWoodChair} from './dining.js'
import {seats} from './dining-layout.js'
import {createBarChair} from './bar.js'
import {createCaneCart,createTray} from './lounge.js'
import {createSofa} from './sofa.js'
import {createChair,createTable,createStool} from './alcove.js'

const W=4.075/2, H=2.71
// Bounds in metres. Z increases towards the kitchen.
export const walls=[
 [-2.25,-1.965,-2.10,1.08],[-2.26,-1.82,1.99,4.04],[1.99,2.3,-2.1,3.82],
 [-2.05,-1.48,-2.36,-2.10],[1.42,2.05,-2.36,-2.10],
 [-5.86,2.04,-4.05,-3.80],[-5.86,-2.0,-2.36,-2.30],[-5.86,-5.17,-3.9,-2.36],
 [1.55,2.04,-3.90,-2.36]
]
// The concealed suite entry is represented open, with a flush lining only.
function kitchenDoor(g,m){
 const door=new T.Group()
 door.name='餐厅旁卧室 · 隐形门洞'
 g.add(door)
 const {box}=kit(door)
 const height=2.33
 box(.1525,2.347,.12,-2.11375,1.1735,4.10,m.wall)
 for(const [side,jamb] of [[1,4.16],[-1,4.9]]){
   box(.172,height,.024,-2.114,height/2,jamb+side*.012,m.trim,.002)
 }
 box(.172,.017,.74,-2.114,height+.0085,4.53,m.trim,.001)
}
function passages(g,m){
 const {box,plane}=kit(g)
 // The entry ceiling already covers this corner up to 2.52 m.
 box(.19,.19,1.08,2.1325,2.615,4.36,m.trim)
 for(const [z,d] of [[1.535,.91],[4.47,.86]]){
   const end=z<2?2.25:2.19
   plane(end-W,z<2?.944:d,-(end+W)/2,0,z<2?1.552:z,m.floor,0,-half)
   box(.175,.366,d,-2.116,2.53,z,m.wall)
 }
 kitchenDoor(g,m)
 box(.192,.234,2.06,-2.098,2.605,3.016,m.wall)
}
function structure(g,m){
 const {wall,wood,darkWood,trim,frame,floor}=m
 const {plane,box,shadow}=kit(g)
 plane(W*2,8.80,0,0,.50,floor,0,-half)
 box(.15,2.71,5.92,W+.075,H/2,.86,wall)
 box(.15,2.71,3.18,-W-.075,H/2,-.51,wall)
 box(.03,.052,5.92,W-.015,.026,.86,wood)
 box(.03,.052,3.18,-W+.015,.026,-.51,wood)
 box(4.075,.12,7,0,H+.06,1.40,trim)
 const seam=std(0xc1b7ae)
 for(const y of [.635,1.94])box(.009,.008,5.92,W-.005,y,.86,seam)
 for(const [pos,d] of [[-1.68,.84],[3.235,1.17]]){
  box(.028,1.294,d,W-.014,1.288,pos,wood)
 }
 for(const z of [.78,2.71]) {
  box(.012,.086,.134,W-.006,.265,z,trim,.004)
  for(let i=-1;i<=1;i++)box(.005,.017,.004,W-.013,.266,z+i*.028,frame)
 }
 // Rounded corners to the full-depth balcony opening, taken from the as-built photos.
 const arch=new T.Shape()
 arch.moveTo(-W,0);arch.lineTo(-1.48,0);arch.lineTo(-1.48,2.00)
 arch.bezierCurveTo(-1.48,2.245,-1.36,2.35,-1.13,2.35)
 arch.lineTo(1.07,2.35);arch.bezierCurveTo(1.30,2.35,1.42,2.245,1.42,2)
 arch.lineTo(1.42,0);arch.lineTo(W,0);arch.lineTo(W,H);arch.lineTo(-W,H);arch.closePath()
 const arc=add(g,new T.ExtrudeGeometry(arch,{depth:.26,steps:1,bevelEnabled:false,curveSegments:28}),std(0xeae7e3),0,0,-2.36)
 arc.userData.large=arc.castShadow=true
 // Recessed perimeter lighting
 const light=basic(0xfff4dd)
 const glow=basic(0xffffff,{map:gradient([[0,'#fff2d800'],[.35,'#fff0ce12'],[.78,'#ffefcb88'],[1,'#fff2d8da']]),transparent:true,depthWrite:false})
 for(const s of [-1,1]){
  box(.225,.195,6.45,s*1.925,2.615,1.125,trim)
  box(.04,.022,6.45,s*1.798,2.54,1.125,wall)
  box(.016,.014,6.45,s*1.79,2.56,1.125,light)
  plane(6.44,.152,s*1.807,2.635,1.125,glow,-s*half)
  shadow(s*1.98,.8,.41,9,.18)
 }
 box(3.625,.195,.22,0,2.615,-1.99,trim)
 box(3.64,.028,.05,0,2.54,-1.863,wall)
 plane(3.64,.152,0,2.635,-1.874,glow)
 box(3.614,.016,.016,0,2.561,-1.854,light)
 box(4.075,.352,.71,0,2.545,4.545,trim)
 box(3.76,.139,.01,0,2.544,4.186,frame)
 for(let i=0;i<6;i++)box(3.762,.007,.015,0,2.477+i*.024,4.18,trim)
 for(const s of [-1,1])box(.006,.13,.008,1.13*s,2.544,4.175,trim)
 // Soften the wall, floor and soffit junctions.
 const shade=basic(0xffffff,{map:gradient([[0,'#341b0c44'],[.18,'#33180a22'],[.55,'#341b0c0a'],[1,'#341b0c00']]),transparent:true,depthWrite:false})
 for(const s of [-1,1]){
   const l=s===1?5.92:3.18,z=s===1?.86:-.51
   plane(l,.41,s*2.035,2.316,z,shade,-s*half)
   plane(l,.21,s*1.931,.002,z,shade,-s*half,-half)
 }
 passages(g,m)
}
function media(g,m){
 const {box,shadow}=kit(g)
 const {trim,frame,darkWood}=m
 const p=new T.Shape()
 p.moveTo(-2.04,-2.10);p.lineTo(-1.48,-2.10)
 p.bezierCurveTo(-1.82,-2.09,-1.903,-1.91,-1.903,-1.61)
 p.lineTo(-1.903,.969);p.quadraticCurveTo(-1.903,1.078,-2.04,1.078);p.closePath()
 const panel=add(g,new T.ExtrudeGeometry(p,{depth:1.48,bevelEnabled:false,curveSegments:22}),trim.clone(),0,2.045,0)
 panel.userData.large=true;panel.rotation.x=half
 const start=g.children.length
 box(.435,.225,3.018,-1.808,.132,-.468,darkWood,.025)
 box(.365,.04,2.94,-1.837,.02,-.468,frame)
 for(let i=0;i<5;i++)box(.023,.202,.592,-1.588,.136,-1.662+i*.596,darkWood,.004)
 box(.069,.004,.18,-1.85,.246,-.425,frame,.002)
 shadow(-1.775,-.4,1.05,4.29,.49)
 const parts=g.children.slice(start),consoleUnit=new T.Group()
 consoleUnit.position.set(-1.808,0,-.468)
 consoleUnit.name='电视柜'
 for(const mesh of parts){mesh.position.x+=1.808;mesh.position.z+=.468;consoleUnit.add(mesh)}
 consoleUnit.userData.piece={id:'console',name:'电视柜',view:0,w:.465,d:3.018}
 g.add(consoleUnit)
 const x=-1.855,y=1.29,z=-.438
 const h=1.058,w=1.884
 box(.053,h,w,x,y,z,frame,.009).userData.contactOnly=true
 // The TV is only 21.5 mm from the plaster. Use its actual silhouette for a
 // per-pixel penumbra, independent of diagonal splits in the plaster mesh.
 panel.material.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 tvOffset;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    tvOffset = (modelMatrix*vec4(position,1.)).zy - vec2(${z},${y});`)
  s.fragmentShader='varying vec2 tvOffset;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 outsideTV = max(abs(tvOffset)-vec2(${w/2},${h/2}),0.);
    outgoingLight *= 1.-.31*exp(-dot(outsideTV,outsideTV)/.0046);
    #include <opaque_fragment>`)
 }
 const shader={...Reflector.ReflectorShader,fragmentShader:Reflector.ReflectorShader.fragmentShader.replace('blendOverlay( base.rgb, color )','vec3(0.003,0.004,0.006) + min(base.rgb, vec3(1.4))*vec3(.055,.058,.066)')}
 const screen=new Reflector(new T.PlaneGeometry(1.863,1.04),{textureWidth:720,textureHeight:422,clipBias:.003,multisample:0,shader})
 const draw=screen.onBeforeRender
 screen.onBeforeRender=function(renderer,scene,camera){
   if(renderer.getRenderTarget()||camera.position.y>2.74||camera.position.x< -1.89||camera.position.z>4.05)return
   draw.call(this,renderer,scene,camera)
 }
 screen.rotation.y=half;screen.position.set(x+.028,y,z);g.add(screen)
 box(.002,.003,.011,x+.03,.769,z-.826,basic(0xe4c6ad))
}
function storage(g,m){
 const {box,shadow,plane}=kit(g),{wood,wall,darkWood,trim}=m
 // Cabinet and rounded-bottom inset on the dining side.
 // The stair side already has its own 60 mm wall up to X = -2.19.
 box(.08,2.56,2.05,-2.15,1.28,3.015,wall)
 for(const [z,w] of [[2.127,.266],[2.89,.40],[3.564,.942]]){
  box(.248,2.5,w-.004,-1.987,1.27,z,wall,.003)
 }
 box(.045,2.49,.43,-2.094,1.264,2.475,darkWood)
 for(let i=0;i<=6;i++){
  const y=.025+.412*i
  box(.2105,.019,.393,-1.96625,y,2.475,wood)
  if(i!==0)box(.007,.007,.407,-1.894,y-.012,2.475,basic(0xffefcf))
 }
 for(const z of [2.27,2.68])box(.2105,2.49,.017,-1.96625,1.264,z,wood)
 const s=new T.Shape()
 s.moveTo(-.348,2.05);s.lineTo(-.348,.852)
 s.bezierCurveTo(-.348,.405,.348,.405,.348,.852);s.lineTo(.348,2.05);s.closePath()
 const insert=add(g,new T.ExtrudeGeometry(s,{depth:.015,bevelEnabled:false,curveSegments:20}),darkWood,-1.864,0,3.56)
 insert.userData.large=true;insert.rotation.y=half
 box(.052,.015,.695,-1.836,1.245,3.56,wood,.004)
 for(const z of [3.211,3.909])box(.044,.808,.014,-1.839,1.65,z,wood,.003)
 box(.045,.016,.71,-1.838,2.047,3.56,wood,.003)
 box(.006,.003,.693,-1.846,.992,3.56,m.frame)
 plane(.66,.01,-1.829,2.029,3.56,basic(0xfff3da),half)
 shadow(-1.865,3.025,.42,3.21,.37)
}

export const furniture=[
 {id:'sofa',view:0,name:'油蜡皮沙发',size:'框架 270 · 含扶手 300 cm',make:createSofa,x:1.475,z:-.18,angle:-90,w:1,d:3},
 // Front view from the TV wall. Left is the balcony (-Z), right is dining.
 {id:'cart2',view:0,name:'两层藤编柜',size:'30 × 40 × 56.3 cm',make:()=>createCaneCart(2),x:1.268,z:-1.89,angle:-90,w:.4,d:.3,alternate:'cart3'},
 {id:'cart3',view:0,name:'三层藤编柜',size:'30 × 40 × 86 cm',make:()=>createCaneCart(3),x:1.268,z:-1.89,angle:-90,w:.4,d:.3,alternate:'cart2',hidden:true},
 {id:'tray',view:0,name:'弧切圆边几',size:'直径 40 × 高 50 cm',make:createTray,x:1.21,z:1.59,angle:-56,w:.4,d:.4,round:true},
 {id:'table',view:1,name:'胡桃木茶桌',make:createTable,x:.217,z:-2.926,angle:90,w:.80,d:1.20},
 {id:'chair',view:1,name:'苔绿扶手茶椅',size:'约 65 × 72 × 85 cm',make:createChair,x:1.079,z:-3.074,angle:-86,w:.72,d:.65},
 {id:'stool-a',view:1,name:'窗旁方凳',make:createStool,x:.201,z:-3.197,angle:0,w:.32,d:.32},
 {id:'stool-b',view:1,name:'桌侧方凳',make:createStool,x:-.427,z:-3.163,angle:0,w:.32,d:.32},
 {id:'dining',view:3,name:'岩板圆餐桌',make:createDiningTable,x:0,z:3.10,angle:0,w:1.20,d:1.20,round:true,size:'直径 120 × 高 75 cm'},
 ...seats.map(seat=>({...seat,make:seat.cord?createCordChair:createWoodChair})),
 {id:'bar-a',view:3,name:'岛台吧椅 · 外侧',size:'约 44 × 45 × 71 cm',make:createBarChair,x:-.108,z:5.399,angle:90,w:.45,d:.44},
 {id:'bar-b',view:3,name:'岛台吧椅 · 里侧',size:'约 44 × 45 × 71 cm',make:createBarChair,x:-.108,z:6.202,angle:90,w:.45,d:.44}
]
function tryTable(g,m){
 const {cyl,shadow}=kit(g)
 cyl(.345,.345,.032,0,.37,0,m.wood,72)
 cyl(.195,.22,.31,0,.192,0,m.darkWood,64)
 cyl(.168,.168,.038,0,.024,0,m.frame,48)
 shadow(0,0,.84,.91,.35)
}
export function room(scene,look='tea'){
 const m=materials(),flat=new T.Group();flat.name='居所 · 全屋';scene.add(flat)
 structure(flat,m);media(flat,m);storage(flat,m)
 lightFittings(flat,m);windowSide(flat,m)
 const corners=[]
 for(const [name,z,build] of [['开放厨房',kitchenBay.origin,buildKitchen],['洗衣阳台',0,buildLaundry]]){
  const g=new T.Group();g.name=name;g.position.z=z;flat.add(g)
  const rects=build({...kit(g),...m})
  if(z>0)for(const [a,b,c,d] of rects)corners.push([a,b,c+z,d+z])
 }
 const extra=(name,make)=>{
   const group=new T.Group();group.name=name;flat.add(group)
   return make({...kit(group),...m})
 }
 const entrance=extra('入户玄关',buildEntry)
 const {rects:stairs}=extra('过厅',buildStairs)
 const {rects:bedrooms,upper}=extra('卧室',buildBedrooms)
 corners.push(...entrance,...bedrooms,[-2.20,-2.01,4.04,4.193],[-2.20,-2.01,4.867,4.9])
 const list={}
 for(const item of [...furniture,...decor]){
  const g=new T.Group(),o=item.make()
  g.visible=visibleIn(item,look)
  g.name=item.name;g.add(o);g.position.set(item.x,item.y||0,item.z)
  // The four chairs store dimensions in seat coordinates. Existing pieces
  // use their axis-aligned dimensions at the original placement.
  const pivot=item.seat?g:o
  pivot.rotation.y=item.angle*PI/180
  const active=edition(item.id,look)
  for(const option of variants[item.id]||[]){
   const replacement=option.make()
   replacement.rotation.y=(option.angle??item.angle)*PI/180
   g.add(replacement)
  }
  g.children.forEach((child,index)=>{
   child.visible=index===active
   if(!child.visible)child.userData.spare=index+1
  })
  g.traverse(ch=>{if(ch.isMesh)ch.castShadow=ch.receiveShadow=true})
  const {shadow}=kit(g)
  if(item.contact)shadow(0,0,item.contact,item.id==='books'?.46:item.id==='teaset'?.397:item.contact,.63,.0015)
  if(!item.locked&&!item.rug){
   shadow(0,0,item.w*1.59,item.d*1.37,item.seat?.25:.43)
   shadow(0,0,item.w*1.23,item.d*1.18,item.seat?.24:.39)
  }
  if(item.alternate)for(const xx of [-.17,.17])for(const zz of [-.122,.122]){
    shadow(xx,zz,.075,.072,.55)
    if(item.id==='cart2')g.children.at(-1).userData.onlyFor=[0,1]
  }
  if(item.id==='tray'){
    for(const xx of [-.142,.142])for(const zz of [-.342,.342]){
      shadow(xx,zz,.093,.093,.60)
      g.children.at(-1).userData.onlyFor=[2]
    }
    shadow(0,0,.52,1.06,.48)
    g.children.at(-1).userData.onlyFor=[2]
  }
  if(item.id==="coffee")for(const sign of [-1,1])shadow(sign*.034,sign*.295,.37,.385,.75,.012)
  if(item.id==="tray")shadow(0,0,.255,.255,.83)
  if(item.id==="sofa"){for(const xx of [-.365,.36]) for(const zz of [-1.29,0,1.29]){shadow(xx,zz,.38,.46,.49,.012)}}
  flat.add(g)
  const {make,...spec}=item
  g.userData.piece=spec
 }
 const test=new T.Group()
 tryTable(test,m);test.name='圆茶几 · 试摆';test.position.set(.12,0,-.39);flat.add(test)
 test.userData.piece={id:'trial',name:'圆茶几',view:0,w:.69,d:.69,round:true,hidden:true}
 flat.traverse(g=>{
   const piece=g.userData.piece
   if(!piece)return
   const {id,w,d,view}=piece,{x,z}=g.position
   list[id]={...piece,options:variants[id],g,x,z,angle0:g.rotation.y,up:view===8,bounds:[x-w/2,x+w/2,z-d/2,z+d/2]}
 })
 // Place the initial arrangement before exporting or computing light.
 const plan=Object.fromEntries(Object.values(list).map(o=>[o.id,initial(o,look)]))
 for(const o of Object.values(list)){
   const s=placement(o,list,plan)
   o.g.position.set(s.x,s.y??o.y??0,s.z)
   o.g.visible=s.visible
 }
 district(flat)
 return {flat,upper,stairs,staticRects:[...walls,...corners,[-2.04,-1.903,-2,1.08]],list}
}
