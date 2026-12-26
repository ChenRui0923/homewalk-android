// 从客厅看，直行是抬高的盥洗区，右转入卧室，左前方上楼。
// 参照《全览》21–27、60–79 秒和 003447 的转角。尺寸为近似值，单位米。
import * as T from 'three'
import {add,kit,std,basic,path,gradient,PI,half} from './assets.js'

const yTop=2.95, rise=yTop/17, left=-4.11, right=-2.25, axis=(left+right)/2
const start=1.94, turn=3.11, going=(turn-start)/6, endZ=4.04, stepUp=.12
const cut=.042
const rects=[
 [-4.21,-4.11,2.01,4.04],[-2.25,-2.19,1.995,4.04],
 [-5.86,-5.52,1.08,2.17],[-5.52,-4.21,1.08,1.531],
 [-5.86,-5.35,2.11,2.20],[-4.445,-4.20,2.11,2.20],
 [-5.86,-5.12,2.403,2.81],[-5.86,-4.21,3.137,4.04],
 [-5.86,-5.86,1.08,4.04],[-5.86,-3.35,1.08,1.08],[-2.46,-2.19,1.08,1.08],
 [-5.86,-2.19,4.04,4.04]
]
const inside=(x,z,r,list)=>list.some(([x0,x1,z0,z1])=>x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r)
const high=(x,z,prevY)=>x>axis && (z>=turn || prevY>1.15)
export function stairHeight(x,z,prevY=0) {
 if (z<1.08 || z>4.04 || x> -2.19 || x< -5.86 || (x< -4.21 && prevY>2.3)) return prevY>2.35?yTop:0
 if (x<left) return stepUp*T.MathUtils.smoothstep(-x,4.12,4.24)
 if (z>=turn) {
   const angle=Math.atan2(z-turn,axis-x)
   return rise*(6.5+4*angle/PI)
 }
 if(high(x,z,prevY)) return yTop-rise*T.MathUtils.clamp((z-start)/going+.5,0,6.5)
 if(x<axis) return rise*T.MathUtils.clamp((z-start)/going+.5,0,6.5)
 return 0
}
export function stairLegal(x,z,prevY=0,r=.19){
 if(x< -4.21 && prevY>2.3) return false // upper en suite has its own collision bounds
 if(high(x,z,prevY)) return x>=axis+r+cut && x<=right-r && z<=endZ-r ||
   z>=turn+r+cut && x<=right-r && z<=endZ-r
 if (prevY>1.85 && x<axis) return false
 if (inside(x,z,r,rects)) return false
 if(z>start-r && z<turn+r+cut && Math.abs(x-axis)<r+cut) return false
 if(x>axis && z>2.50 && z<turn) return false             // headroom under second flight
 if(x>axis && z>=turn && prevY<1) return false
 if(x<axis && z>start-r && x<left+r && x>left-.10) return false
 return true
}
function polygon(points){
 const shape=new T.Shape()
 points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y))
 shape.closePath()
 return shape
}
function solid(p,depth,edge=0){
 return new T.ExtrudeGeometry(p,{depth,bevelEnabled:edge>0,bevelSegments:2,bevelSize:edge,bevelThickness:edge,curveSegments:12})
}
function slab(group,shape,y,h,material,edge=.001){
 const geom=solid(shape,h-2*edge,edge).rotateX(half)
 return add(group,geom,material,0,y+h-edge,0)
}
// a board in the YZ plane, suitable for both side rails and the actual glass
function side(group,x,t,zy,material,edge=0){
 const sh=polygon(zy.map(([z,y])=>[-z,y]))
 const mesh=add(group,solid(sh,t,edge).rotateY(half),material,x-t/2,0,0)
 // The soffit and side sheets cannot interpolate baked light from just the
 // corner vertices. In particular the ends of a diagonal lie inside other solids.
 if(!material.transparent)mesh.userData.large=true
 return mesh
}
function stairs(group,m){
 const {box,plane,cyl}=kit(group), {wood,wall,trim,floor}=m
 const brass=std(0x826049,.32,.45),light=basic(0xfff7dd)
 const glass=std(0xb8d6d3,.075,.20,{transparent:true,opacity:.115,depthWrite:false,envMapIntensity:2.3})
 const edge=std(0x225c58,.13,.27,{transparent:true,opacity:.8,depthWrite:false})
 const beam=(x,z0,y0,z1,y1,w,h,m,r=0)=>{
   const b=box(w,h,Math.hypot(z1-z0,y1-y0),x,(y0+y1)/2,(z0+z1)/2,m,r)
   b.rotation.x=-Math.atan2(y1-y0,z1-z0)
   return b
 }
 const tread=wood.clone()
 tread.roughness=.36
 // Turn the grain across each tread, keep a different rip from the same board.
 function walnut(w,h,d,x,y,z,i){
   const part=box(w,h,d,x,y,z,tread,.003)
   const pos=part.geometry.attributes.position, uv=part.geometry.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setXY(k,(pos.getZ(k)+pos.getY(k))*.85+i*.187,pos.getX(k)*.74+i*.38)
   return part
 }
 const plaster=std(0xf5f1ea,.66)
 const lip=.032
 // Keep a continuous vertical sample row just above the diagonal skirting.
 // A regular world grid would alternately sample behind and above the strip.
 function stairWall(x,w,begin,base,slope){
   const h=5.60,z=(begin+endZ)/2
   const g=box(w,h,endZ-begin,x,h/2,z,wall).geometry
   const p=g.attributes.position,n=g.parameters.heightSegments
   const first=Math.round(n*.30)
   for(let i=0;i<p.count;i++){
     const j=Math.round((p.getY(i)/h+.5)*n)
     const sy=base+slope*(Math.min(turn,z+p.getZ(i))-start)
     const y=j<first?sy*j/first:j===first?sy:sy+.018+(h-sy-.018)*(j-first-1)/(n-first-1)
     p.setY(i,y-h/2)
   }
 }
 // Real risers, projecting bullnose, sawtooth stringer and smooth plastered underside.
 for(const upper of [false,true]){
   const a=upper?axis+cut:left,b=upper?right:axis-cut,c=(a+b)/2
   const run=upper?-1:1, h0=(upper?17:0)*rise
   const yAt=(z)=>h0+(upper?-1:1)*rise*((z-start)/going+(upper?-.02:1))
   const sideX=axis-run*cut/2
   const lowY=yAt(start), highY=yAt(turn)
   const corner=[]
   for(let j=0;j<6;j++){
     const z=start+j*going, y=(upper?16-j:j+1)*rise
     walnut(b-a,lip,going+.023,c,y-lip/2,z+going*.5-run*.0115,j)
     box(b-a-.004,rise-lip,.024,c,y-(rise+lip)/2,z+(upper?going-.005:.005),plaster)
     corner.push([z,y-lip+.001],[z+going,y-lip+.001])
   }
   corner.push([turn,highY-.38],[start,lowY-.38])
   if(!upper){
    // Cover the lower tip of the supporting slab without protruding below the floor.
    for(const v of corner)v[1]=Math.max(.003,v[1])
   }
   side(group,c,b-a,corner,plaster)
   // Continuous lining has a rectangular light grid right up to the timber edge.
   if(upper)beam(c,start,lowY-.38,turn,highY-.38,b-a,.020,plaster)
   const slope=run*rise/going
   const y0=lowY+(upper?-.054:.015),y1=highY+(upper?-.054:.015)
   let outline=[[start-.021,y0-.021*slope],[turn+.012,y1+.012*slope],[turn+.012,Math.max(.003,y1-.415)]]
   if(!upper)outline.push([start+.252,.002])
   outline.push([start-.021,Math.max(.002,y0-.415)])
   side(group,sideX,cut,outline,tread,.0025)
   // Outer wooden fascia, green-tinted polished edge on the frameless laminated glass.
   const z0=start-.001,z1=turn-.012,yt=y0+.862,yt1=yt+(z1-z0)*slope
   side(group,sideX,.012,[[z0,y0-.008],[z1,y1-.008],[z1,yt1],[z0,yt]],glass)
   beam(sideX,z0,yt,z1,yt1,.013,.005,edge)
   for(const [z,y] of [[z0,y0],[z1,y1]])box(.012,.862,.005,sideX,y+.431,z,edge)
   beam(sideX,z0,y0,z1,y1,.015,.009,brass)
   const wx=upper?right-.009:left+.009
   const zA=upper?start:2.0,zB=turn,base=y0+(upper?.100:.088)
   const L=base+slope*(zA-start),H=base+slope*(zB-start)
   stairWall(upper?right+.03:left-.05,upper?.06:.10,upper?1.988:zA,base,slope)
   // Fill the triangle right down to the treads. The old sloping batten
   // floated above every step and left a saw-tooth contact shadow behind it.
   side(group,wx,.018,[[zA,L],[zB,H],[zB,H-.302],[zA,Math.max(.002,L-.302)]],trim,.001)
   beam(wx,zA,L-.004,zB,H-.004,.021,.003,light)
   // Small square-in-square step light with downward facing lens.
   for(const q of [1.2,5.4]){
    const wz=start+going*q,wy=y0+q*rise*run+.223
    box(.012,.087,.087,wx,wy,wz,trim,.003)
    box(.008,.042,.041,wx+run*.005,wy,wz,m.frame,.002)
    box(.007,.017,.029,wx+run*.01,wy+.004,wz,light)
    const glow=basic(0xffdc9a,{map:gradient([[0,'#fff5dba8'],[.4,'#ffe7b837'],[1,'#ffedd700']]),transparent:true,opacity:.76,depthWrite:false})
    plane(.108,.15,wx+run*.01,wy-.099,wz,glow,run*half)
   }
 }
 // Four triangular treads, each with a plumb riser and an independent nosing.
 const C=[axis,turn], ring=[[left,turn],[left,endZ],[axis,endZ],[right,endZ],[right,turn]]
 for(let i=0;i<4;i++){
   const [x,z]=ring[i], y=(7+i)*rise
   const tri=polygon([C,ring[i],ring[i+1]])
   const cap=slab(group,tri,y-lip,lip,tread,.002)
   cap.userData.large=true
   cap.userData.memberUV=true
   const {position:p,uv}=cap.geometry.attributes
   for(let k=0;k<p.count;k++)uv.setXY(k,(p.getZ(k)+p.getY(k))*.85+i*.187,p.getX(k)*.74+i*.38)
   slab(group,tri,y-.369,.369-lip+.001,plaster,0).userData.large=true
   // Keep the narrow vertical return separate from the structural triangle.
   // Hidden vertices below the adjacent tread cannot then darken its lower edge.
   const angle=Math.atan2(z-turn,x-axis),len=Math.hypot(x-axis,z-turn)
   function across(d,h,offset,level,mat,bevel){
     const cx=(x+axis)/2-offset*Math.sin(angle),cz=(z+turn)/2+offset*Math.cos(angle)
     box(len-.002,h,d,cx,level,cz,mat,bevel).rotation.y=-angle
   }
   across(.026,.032,.012,y-.017,tread,.002)
   across(.014,rise-lip,.001,y-(rise+lip)/2,plaster,0)
   const ax=(i<2?left+.008:right-.008)
   if(i===0||i===3)box(.016,.069,.92,ax,y+.034,3.573,trim,.002)
   else box(.924,.069,.016,(ax+axis)/2,y+.034,endZ-.009,trim,.002)
 }
 // Landing and a short wall protecting the top stair opening.
 box(right-axis,.20,start-1.08,(axis+right)/2,yTop-.125,(1.08+start)/2,trim)
 box(right-axis,.025,start-1.08+.018,(axis+right)/2,yTop-.0125,(1.08+start+.018)/2,floor)
 box(.113,2.869,start-1.08,axis-.0565,4.168,(start+1.08)/2,trim)
 box(.014,.064,start-1.08,axis+.007,yTop+.032,(start+1.08)/2,wood)
 box(.014,.064,start-1.08,right-.007,yTop+.032,(start+1.08)/2,wood)
 // Side reveal to the stair well and upper enclosure
 box(.10,3.006,.92,left-.05,4.097,1.54,wall)
 box(.06,2.90,.908,right+.03,4.15,1.534,wall)
 box(right-left,.10,2.96,axis,5.65,2.56,trim)
 // One continuous plaster face across the floor line. Splitting this at
 // y=2.71 exposed the two end caps at grazing angles on the landing.
 box(2.02,5.60,.10,-3.20,2.80,4.09,wall).name='楼梯通高背墙'
 box(.116,.086,2.96,left+.058,5.557,2.56,trim)
 box(.116,.086,2.96,right-.058,5.557,2.56,trim)
 for(const x of [left+.118,right-.118])box(.005,.012,2.94,x,5.535,2.56,light)
 for(const z of [1.68,3.45]){
   cyl(.044,.044,.007,axis,5.595,z,m.frame)
   cyl(.035,.034,.011,axis,5.592,z,light)
 }
 // The void under the return flight is an open recess with a continuous
 // plaster soffit. A full-width end wall and solid infill close the winders.
 // The rear pier is on the left as seen from below. The opposite face
 // is walnut cladding beneath the lower flight, not part of the white soffit.
 const backZ=3.04,postZ=backZ-.115,post=.242
 const cheek=axis+.012,pier=right-post
 box(right-cheek,1.67,turn-backZ,(cheek+right)/2,.835,(backZ+turn)/2,plaster)
 box(post,1.749,backZ-postZ,right-post/2,.8745,(postZ+backZ)/2,plaster)
 box(pier-cheek,.057,.013,(cheek+pier)/2,.0285,backZ-.0065,wood)
 box(post,.057,.013,right-post/2,.0285,postZ-.0065,wood)
 box(.013,.057,postZ-1.99,right-.0065,.0285,(1.99+postZ)/2,wood)
 box(.013,.057,backZ-postZ,pier-.0065,.0285,(backZ+postZ)/2,wood)
 // Clipped return beam below the winders, visible from the open niche.
 const faceZ=2.884,grade=rise/going
 const contactY=yTop+.02*rise-.38-(faceZ-start)*grade-.010*Math.hypot(1,grade)
 const belly=polygon([[cheek,1.295],[axis+.433,1.514],[right,1.514],
    [right,contactY],[axis+cut,contactY],[cheek,1.665]])
 const downstand=add(group,solid(belly,.126),plaster,0,0,faceZ)
 downstand.userData.large=true
 // Close the stringer to the floor with a single uninterrupted timber face.
 const cladding=side(group,axis-.004,.032,[[start,-.004],[turn,-.004],
   [turn,1.31],[2.884,1.31],[2.884,.891],[start,.077]],tread)
 cladding.userData.memberUV=true
 const {position:cp,uv:cu}=cladding.geometry.attributes
 for(let k=0;k<cp.count;k++)cu.setXY(k,.61*cp.getY(k),.91*cp.getZ(k))
 side(group,(left+axis)/2,axis-left-.028,[[start,.001],[turn,.001],[turn,.85],
      [start+.23,.054],[start,.042]],plaster)
 box(right-left,.855,endZ-turn,axis,.4275,(turn+endZ)/2,wall)
 // Close the open ends of the two floor slabs at the arch and at the top
 // riser. The stair hall stays sealed even when other rooms are culled.
 // Leave the finish layer to the upstairs continuous oak floor. Bringing
 // this header to yTop produced a coincident strip across the full threshold.
 box(1.98,.227,.092,-3.20,2.8115,1.028,trim)
 box(.12,2.954,.12,-2.13,4.176,1.02,wall)
 box(.11,.23,.858,axis-.057,2.834,1.509,trim)
 box(.108,.211,.907,-2.244,2.6245,1.5335,trim)
 box(.074,.222,.104,-2.204,2.627,1.974,wall)
 box(.061,.244,.875,right+.0305,2.603,1.5175,wall)
 box(.981,.192,.052,-2.689,yTop-.121,start-.019,trim)
 box(.914,.181,.036,-2.708,yTop-rise-.092,start+.019,plaster)

 // The stairwell has its own slab and back lining, independent of bedroom visibility.
 box(1.934,.085,2.96,-3.149,-.046,2.56,trim)
 box(.012,2.71,2.96,-2.181,4.305,2.56,wall)
 box(.035,2.846,.058,-2.203,4.241,.99,wall)
 box(.128,.17,.116,-3.238,5.571,1.035,wall)
 plane(1.86,2.96,axis,0,2.56,floor,0,-half)

}

import {Reflector} from 'three/addons/objects/Reflector.js'
function wash(group,m){
 const {box,cyl,plane,shadow}=kit(group)
 const {frame,wood,trim}=m
 const outline=std(0x777568), porcelain=std(0xf7f7f2,.22,.03), mineral=std(0xf9f7f4,.31), satin=std(0xf6f4ed,.46)
 const tile=std(0xd7d3cd,.38),seam=std(0xa09c93,.52)
 const chrome=std(0xbec3c3,.17,.94,{envMapIntensity:1.65})
 const smoked=std(0x342e2b,.12,.2,{transparent:true,opacity:.54,depthWrite:false})
 const shower=std(0xabc3c8,.085,.25,{transparent:true,opacity:.20,depthWrite:false,envMapIntensity:2.3})
 const warm=basic(0xffedca), white=basic(0xfffcf6)
 const disc=(x,y,z,r,d,m=chrome,axis='z')=>{
  const o=cyl(r,r,d,x,y,z,m)
  if(axis==='x')o.rotation.z=half
  else if(axis==='z')o.rotation.x=half
  return o
 }
 // Raised light porcelain platform running continuously under the vanity and shower.
 box(1.762,.11,2.96,-5.004,.055,2.56,seam)
 box(.018,.129,1.085,-4.119,.0545,1.6225,mineral,.002)
 for(let i=0;i<2;i++)for(let j=0;j<4;j++)box(.868,.01,.7388,-5.425+i*.869,.115,1.45+j*.74,tile)
 box(.105,2.53,1.14,-5.9125,1.385,1.65,tile)
 // One opening in the dividing wall to the wet area
 for(const [x,w] of [[-5.605,.51],[-4.32,.23]]){
  box(w,2.48,.091,x,1.36,2.158,m.wall)
 }
 box(.92,.229,.09,-4.895,2.483,2.158,m.wall)
 for(const x of [-5.35,-4.44])box(.037,2.2365,.121,x,1.23325,2.158,trim,.002)
 box(.955,.037,.121,-4.895,2.37,2.158,trim,.002)
 box(.891,.009,.138,-4.895,.124,2.158,mineral)
 box(.112,.246,1.03,-4.152,2.475,1.595,m.wall)
 box(1.70,.15,2.96,-5.01,2.675,2.56,trim)
 disc(-4.9,2.59,1.775,.043,.015,frame,'y')
 disc(-4.9,2.581,1.775,.031,.006,white,'y')
 // Tall linen cupboard with a black glazed panel, light behind each individual shelf.
 box(.30,2.478,1.02,-5.71,1.36,1.591,outline)
 box(.038,2.468,.532,-5.544,1.361,1.349,satin,.002)
 box(.022,2.46,.479,-5.554,1.36,1.855,m.darkWood)
 // Recess the dark lining inside the case, leaving the viewing face in front.
 const caseBack=group.children[group.children.length-3];caseBack.scale.x=.09;caseBack.position.x=-5.837
 group.children[group.children.length-1].position.x=-5.807
 for(const z of [1.621,2.103])box(.317,2.473,.018,-5.687,1.36,z,frame)
 for(let j=0;j<=6;j++){
  const yy=.132+j*.407
  box(.2475,.018,.464,-5.67175,yy,1.8615,wood,.001)
  box(.022,.018,.478,-5.537,yy,1.863,frame)
  if(!j)continue
  box(.015,.007,.43,-5.703,yy-.014,1.863,warm)
  plane(.466,.383,-5.793,yy-.202,1.863,basic(0xffeec7,{transparent:true,depthWrite:false,map:gradient([[0,'#f7e4d09d'],[.38,'#f8dbab31'],[1,'#ffebd500']])}),half)
 }
 box(.009,2.455,.452,-5.511,1.356,1.863,smoked)
 // Soft round return of the floating lacquered drawers.
 const rounded=(x0,x1,z0,z1,r)=>{
   const sh=new T.Shape();sh.moveTo(x0,z0);sh.lineTo(x1,z0)
   sh.lineTo(x1,z1-r);sh.quadraticCurveTo(x1,z1,x1-r,z1)
   sh.lineTo(x0,z1);sh.closePath();return sh
 }
 slab(group,rounded(-5.50,-4.251,1.10,1.525,.106),.33,.56,satin,.003)
 box(.876,.54,.019,-4.784,.608,1.519,outline)
 for(const y of [.462,.73])box(.88,.25,.039,-4.784,y,1.548,satin,.002)
 box(.26,.535,.037,-5.358,.60,1.548,satin,.003)
 slab(group,rounded(-4.329,-4.218,1.1,1.568,.108),.331,.524,satin,.003)
 const basinTop=rounded(-5.515,-4.212,1.098,1.58,.11)
 const cx=-4.806,cz=1.352
 const ring=(w,d,r)=>{
  const sh=new T.Path(),x=w/2,z=d/2
  sh.moveTo(-x+r,-z);sh.lineTo(x-r,-z);sh.quadraticCurveTo(x,-z,x,-z+r)
  sh.lineTo(x,z-r);sh.quadraticCurveTo(x,z,x-r,z)
  sh.lineTo(-x+r,z);sh.quadraticCurveTo(-x,z,-x,z-r)
  sh.lineTo(-x,-z+r);sh.quadraticCurveTo(-x,-z,-x+r,-z);return sh
 }
 const contour=ring(.646,.302,.056).getPoints(12)
 const hole=new T.Path(contour.map(v=>new T.Vector2(cx+v.x,cz+v.y)))
 basinTop.holes.push(hole)
 // Keep the whole area below the drain open, including below counter level.
 for(const part of group.children.slice(-6)){
   if(part.geometry.type==='ExtrudeGeometry' && part.position.y>.88){
     part.scale.y=.806;part.position.y=.782
   }
 }
 slab(group,basinTop,.872,.049,mineral,.002)
 const verts=[],idx=[]
 const heights=[[.92,1],[.906,.964],[.841,.898],[.825,.84],[.817,.74],[.811,.46],[.808,0]]
 for(let l=0;l<heights.length;l++)for(let j=0;j<contour.length;j++){
  const p=contour[j],k=verts.length/3,prev=k-contour.length
  verts.push(cx+p.x*heights[l][1],heights[l][0],cz+p.y*heights[l][1])
  if(l&&j)idx.push(k-1,k,prev,prev,prev-1,k-1)
 }
 const bathGeo=new T.BufferGeometry()
 bathGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 bathGeo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(verts.length/3*2),2))
 bathGeo.setIndex(idx);bathGeo.computeVertexNormals()
 const interior=mineral.clone();interior.side=T.DoubleSide;add(group,bathGeo,interior)
 disc(cx,.811,cz,.028,.005,chrome,'y')
 box(1.33,2.44,.02,-4.857,1.37,1.095,tile)
 box(.307,1.242,.183,-5.364,1.96,1.19,satin,.003)
 // Mirror recessed into the medicine cabinet. Don't re-render for the TV, or when hidden.
 box(.984,1.24,.173,-4.72,1.96,1.183,outline)
 const mirror=new Reflector(new T.PlaneGeometry(.987,1.24),{textureWidth:480,textureHeight:448,clipBias:.002,multisample:0,color:0xb5b7b9})
 mirror.name='盥洗镜';mirror.position.set(-4.72,1.96,1.271)
 const reflect=mirror.onBeforeRender
 mirror.onBeforeRender=function(renderer,scene,camera){
   if(renderer.getRenderTarget()||camera.position.y>2.67||camera.position.z>2.38||camera.position.x> -3.66)return
   reflect.call(this,renderer,scene,camera)
 }
 group.add(mirror)
 // Chrome wall-mounted tap and lever, both with circular escutcheons.
 for(const x of [cx,cx+.14])disc(x,1.164,1.113,.036,.018)
 path(group,[[cx,1.164,1.11],[cx,1.164,1.258],[cx,1.164,1.285],[cx,1.155,1.313],[cx,1.113,1.33]],.012,chrome)
 disc(cx,1.111,1.33,.013,.006,frame,'y')
 disc(cx+.14,1.164,1.14,.022,.047)
 cyl(.005,.005,.068,cx+.14,1.125,1.155,chrome,12)
 shadow(-4.85,1.38,1.71,.86,.27,.123)
 // Wet area: sliding glass screens, rain shower, detachable hand shower and hose.
 box(.065,2.48,1.84,-4.248,1.36,3.12,tile)
 box(1.583,2.48,.021,-5.068,1.36,4.025,tile)
 for(const x of [-5.844,-5.052,-4.997,-4.305])box(.021,2.147,.037,x,1.195,3.137,satin,.002)
 for(const y of [.144,2.263])box(1.565,.031,.051,-5.065,y,3.137,satin,.001)
 for(const x of [-5.42,-4.67])box(.781,2.086,.009,x,1.197,x< -5?3.124:3.15,shower)
 cyl(.009,.009,.417,-5.075,1.119,3.08,satin)
 for(const y of [.925,1.305])disc(-5.075,y,3.104,.01,.048,satin)
 box(.119,.003,.064,-4.47,.122,3.92,chrome)
 box(.109,.004,.05,-4.47,.123,3.92,frame)
 for(const y of [1.23,1.897,2.262])disc(-5.34,y,3.995,.034,.037)
 path(group,[[-5.34,2.262,4.0],[-5.34,2.262,3.738],[-5.34,2.261,3.685],[-5.34,2.244,3.65],[-5.34,2.212,3.65]],.01,chrome)
 disc(-5.34,2.211,3.65,.119,.016,chrome,'y')
 disc(-5.34,2.20,3.65,.108,.007,outline,'y')
 disc(-5.34,1.217,3.952,.047,.081)
 box(.197,.076,.056,-5.34,1.218,3.909,chrome,.01)
 disc(-5.34,1.899,3.965,.025,.08)
 cyl(.013,.011,.19,-5.34,1.898,3.91,chrome).rotation.x=-.26
 disc(-5.34,2.012,3.878,.057,.026).rotation.x=1.27
 path(group,[[-5.34,1.81,3.93],[-5.34,1.52,3.865],[-5.23,.911,3.88],[-5.345,.616,3.827],[-5.455,.628,3.866],[-5.424,1.193,3.9]],.006,chrome)
 // 01:02–01:05. A single recessed casement above the WC on the right.
 // The left hand shower wall stays solid behind the clear sliding screen.
 const za=2.355,zb=2.931,sill=1.105,head=2.243,midZ=(za+zb)/2
 const midY=(sill+head)/2
 const infill=(a,b,c,d)=>box(.185,d-c,b-a,-5.9525,(c+d)/2,(a+b)/2,tile)
 // Keep the grid on both sides of the aperture aligned with the reveal.
 // T-junctions between unequal grid edges leave hairlines on a phone.
 for(const [y0,y1] of [[.12,sill],[sill,head],[head,2.60]]){
   infill(2.22,za,y0,y1)
   infill(zb,4.04,y0,y1)
   if(y0!==sill)infill(za,zb,y0,y1)
 }
 box(.207,.018,zb-za+.004,-5.942,sill,midZ,mineral,.002)
 for(const zz of [za+.022,zb-.022])box(.056,head-sill,.044,-6.009,midY,zz,frame)
 for(const yy of [sill+.028,head-.022])box(.056,.044,zb-za-.088,-6.009,yy,midZ,frame)
 const sash=std(0x282a2c,.37,.24)
 for(const zz of [za+.057,zb-.057])box(.043,head-sill-.094,.026,-5.996,midY+.003,zz,sash)
 for(const yy of [sill+.063,head-.057])box(.043,.026,zb-za-.14,-5.996,yy,midZ,sash)
 box(.036,.044,.021,-5.957,1.579,za+.05,frame,.004)
 box(.016,.122,.023,-5.937,1.54,za+.05,frame,.006)
 // One-piece toilet with a rounded front, separate charcoal hinge and glazed lid.
 const footprint=(x0,x1,z,r)=>{
   const sh=new T.Shape();sh.moveTo(x0,z-r);sh.lineTo(x1,z-r)
   sh.absarc(x1,z,r,-half,half,false);sh.lineTo(x0,z+r);sh.closePath();return sh
 }
 const b=-5.786,t=-5.334,z=2.605
 slab(group,footprint(b,t-.049,z,.149),.13,.329,porcelain,.017)
 slab(group,footprint(b,t,z,.178),.326,.16,porcelain,.017)
 slab(group,footprint(b,t,z,.176),.484,.029,frame,.005)
 slab(group,footprint(b+.152,t+.013,z,.179),.512,.032,porcelain,.007)
 box(.146,.069,.368,b+.069,.515,z,frame,.026)
 box(.069,.006,.11,b+.064,.551,z-.045,chrome,.002)
 shadow(-5.483,2.605,.996,.62,.47,.123)
 for(const zz of [2.43,2.50])disc(-5.815,.273,zz,.025,.084,chrome,'x')
 box(1.044,.026,.237,-5.05,2.577,3.115,trim,.004)
 box(.92,.016,.187,-5.058,2.562,3.115,white,.002)
 for(const zz of [3.008,3.22])box(.994,.005,.008,-5.05,2.561,zz,frame)
}
export function buildStairs(m){
 const core=new T.Group(), bath=new T.Group()
 core.name='折返木梯';bath.name='一层公卫'
 m.group.add(core,bath);stairs(core,m);wash(bath,m)
 return {rects}
}
