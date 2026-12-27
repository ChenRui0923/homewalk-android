// All movable furniture is authored at floor height, viewed from +Z.
// Each material has its own indexed mesh so we can change finishes per piece.
import * as T from 'three'
import { wood, linen, timber, piece, shell, outline, cushion } from './alcove.js'

const {sin,cos,PI,abs} = Math
const TAU=2*PI
const finish=(name,color,roughness,metalness=0)=>new T.MeshStandardMaterial({name,color,roughness,metalness})

function ring(radius,y,n){
  return Array.from({length:n},(_,i)=>[radius*cos(TAU*i/n),y,radius*sin(TAU*i/n)])
}
function spindle(rows,n=16){
  return shell(rows.map(([y,r])=>ring(r,y,n)),(x,y,z,t)=>[y,t*.33])
}
function shaft(from,to,r,R=r,n=12){
  const a=new T.Vector3(...from), b=new T.Vector3(...to)
  const dir=b.sub(a), length=dir.length()
  const g=spindle([[0,r*.91],[.001,r],[length-.001,R],[length,.93*R]],n)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
  return g.translate(...from)
}
function bend(r,points,n=24) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,8,false)
}

// The rails follow the rear edge of the saddle, then rise into a curved
// steam-bent back. Both rails and seat are cut with the grain along X.
export function createBarChair(){
  const frame=[],rails=[]
  const brass=finish('仿古铜脚踏',0x957758,.32,.64)
  const seat=shell([
    [.568,.394,.368],[.571,.416,.39],[.582,.43,.40],
    [.596,.434,.404],[.602,.423,.398],[.604,.40,.38],
    [.604,.32,.31],[.604,.22,.189],[.604,.11,.08]
  ].map(([y,w,d])=>outline(w,d,d*.33,8).map(([x,z])=>{
    const contour=.009*(x/.21)**2+.006*(z/.20)**2
    return [x,y+contour,z+.023]
  })),(x,y,z)=>[x+.72,(z+y*.64)/.61])
  frame.push(seat)
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      frame.push(shaft([s*.186,.00143,.017+f*.192],[s*.149,.581,.012+f*.136],.013,.023))
    }
    frame.push(
      shaft([s*.171,.22,-.159],[s*.171,.22,.183],.011),
      timber(.029,.063,.28,s*.147,.549,.012,.006),
      shaft([s*.147,.53,-.125],[s*.166,.831,-.192],.02,.015)
    )
    if(s===1) rails.push(shaft([-.17,.202,.187],[.17,.202,.187],.012))
    else frame.push(shaft([-.17,.248,-.156],[.17,.248,-.156],.011))
    frame.push(timber(.301,.059,.028,0,.549,.012+s*.133,.005))
  }
  const back=shell([[-.061,.417,.020],[-.056,.433,.027],[0,.440,.029],[.057,.433,.027],[.061,.417,.019]].map(
    ([y,w,d])=>outline(w,d,.009,16).map(([x,z])=>[x,.839+y-.017*(x/.22)**2,z-.2058+.041*(x/.22)**2-y*.10])
  ),(x,y,z)=>[x+.20,(y+z*.25)/.37])
  frame.push(back)
  return piece('胡桃木靠背吧椅',[wood(),frame],[brass,rails])
}

// Cream woven upholstery wraps around the side of the chair. The outer
// back is clipped to a black tubular yoke, with two exposed height slides.
export function createOfficeChair(){
  const frame=[],steel=[],pads=[]
  const graphite=finish('石墨烤漆',0x272726,.42,.35)
  const metal=finish('拉丝钢',0xaca8a2,.26,.81)
  const fabric=linen('燕麦色织物',0xe0d6c5)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    const spoke=shell([[.063,.028],[.067,.034],[.08,.034],[.086,.024]].map(([y,w])=>
      outline(w,.291,.011).map(([x,z])=>[x,y+.046*(.5-z/.291)**2,.148+z])
    ),(x,y,z)=>[z,x])
    frame.push(spoke.rotateY(a))
    for(const s of [-1,1]){
      frame.push(spindle([[-.008,.022],[-.006,.025],[.006,.025],[.008,.022]],16)
        .rotateZ(PI/2).translate(s*.012,.025,.295).rotateY(a))
      steel.push(shaft([s*.018,.025,.295],[s*.021,.025,.295],.010,.009).rotateY(a))
    }
    frame.push(shaft([0,.023,.295],[0,.069,.28],.012,.009).rotateY(a))
  }
  frame.push(
    spindle([[.072,.04],[.123,.04],[.129,.034],[.238,.032],[.242,.03]],24),
    spindle([[.304,.026],[.363,.049],[.394,.046]],24),
    timber(.235,.04,.24,0,.375,-.013,.016),
    timber(.46,.049,.428,0,.394,.011,.021),
    shaft([.081,.364,.04],[.212,.335,.134],.006),
    timber(.045,.017,.082,.215,.333,.146,.008)
  )
  steel.push(spindle([[.229,.017],[.32,.017]]))
  pads.push(...cushion(.51,.493,.084,.083,(u,v)=>.023*u*u-.009*v).map(g=>g.translate(0,.425,.031)))
  const back=(w,h,d,y,z,tilt,wrap)=>{
    const layers=cushion(w,h,d,.071,(u,v)=>wrap*u*u+.01*v*v+(h>.3?.018*Math.exp(-12*(v-.43)**2):0))
    pads.push(...layers.map(g=>g.rotateX(PI/2-tilt).translate(0,y,z)))
  }
  back(.482,.443,.083,.752,-.215,.13,.058)
  back(.354,.154,.079,1.093,-.233,-.14,.029)
  for(const s of [-1,1]){
    frame.push(
      bend(.011,[[s*.182,.388,.137],[s*.259,.399,.142],[s*.281,.427,.142],[s*.281,.601,.142],[s*.28,.631,.125],[s*.279,.629,-.118],[s*.238,.632,-.177]],32),
      bend(.013,[[s*.083,.39,-.065],[s*.083,.35,-.207],[s*.082,.388,-.257],[s*.073,.662,-.27],[s*.07,.874,-.305],[s*.07,.91,-.26]]),
      timber(.026,.066,.025,s*.073,.938,-.261,.009,-.13)
    )
    frame.push(shaft([s*.073,.658,-.269],[s*.073,.658,-.212],.012))
    steel.push(shaft([s*.073,.945,-.255],[s*.073,1.06,-.244],.007))
    pads.push(timber(.068,.044,.287,s*.286,.652,.012,.021))
  }
  frame.push(
    bend(.009,[[-.28,.645,-.091],[-.259,.647,-.176],[-.182,.641,-.231],[0,.636,-.253],[.182,.641,-.231],[.259,.647,-.176],[.28,.645,-.091]]),
    timber(.235,.028,.03,0,.87,-.304,.01)
  )
  return piece('人体工学转椅',[graphite,frame],[metal,steel],[fabric,pads])
}

// Veining is evaluated once over the full slab. No visible tile repeats.
// The warm flecks are deliberately faint to retain the satin white finish.
function porcelain(){
  const n=384, data=new Uint8Array(n*n*4)
  let seed=5376
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n, z=j/n, u=x+.64*z, v=z-.64*x
    const wave=.064*sin(8*v+2*u)+.033*cos(24*v+5*u)+.009*sin(57*v+20*u)+.003*cos(200*z)
    const vein=abs(sin(7*(u+wave)+.36))
    const wash=cos(u*17+v*4)+.6*sin(68*wave+v*10)
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const dark=(10+5*sin(19*v))/(1+vein*vein*24)+24/(1+vein*vein*3000)
    const k=4*(i+j*n), l=244+wash*3+(seed>>>29)-dark
    data[k]=l
    data[k+1]=l-1
    data[k+2]=l-1-dark*.06
    data[k+3]=255
  }
  const t=new T.DataTexture(data,n,n)
  t.generateMipmaps=true
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.anisotropy=4
  t.needsUpdate=true
  return t
}

// A rounded walnut lip surrounds a 12 mm sintered stone inset.
export function createDiningTable(){
  const frame=[spindle([[.680,.518],[.695,.55],[.716,.591],[.726,.599],[.733,.6],[.738,.597],[.741,.590]],96)]
  const cap=shell([[.738,.577],[.748,.577],[.750,.574],[.750,.493],[.750,.392],[.750,.285],[.750,.174],[.750,.083]]
    .map(([y,r])=>ring(r,y,96)),(x,y,z)=>[x/1.2+.5,z/1.2+.5])
  const surface=finish('暖白岩板',0xe3ded3,.35)
  surface.map=porcelain()
  const base=spindle([[.018,.295],[.03,.298],[.05,.279],[.099,.234],[.575,.17],[.633,.19],[.684,.326]],72)
  frame.push(base,spindle([[0,.29],[.015,.29],[.02,.287]],72))
  for(let i=0;i<40;i++){
    const flute=shaft([0,.075,.249],[0,.633,.167],.018,.012)
    frame.push(flute.rotateY(i/40*TAU))
  }
  return piece('胡桃木岩板圆桌',[wood(),frame],[surface,[cap]])
}
