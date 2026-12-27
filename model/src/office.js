// Low-back swivel chair. The fabric under the seat follows the same bent
// plywood shell up the back. All dimensions are metres relative to the lift.
import * as T from 'three'
import { linen, wood, piece, timber, outline, shell } from './alcove.js'
import { map } from './maps.js'

const { sin, cos, max, min, PI, exp } = Math
function tube(points, radius, steps=32, loop=false) {
  const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),loop)
  return new T.TubeGeometry(path,steps,radius,loop?5:9,loop)
}

function turned(rows, n=16) {
  return shell(rows.map(([y,r])=>Array.from({length:n},(_,i)=>
    [r*cos(2*PI*i/n),y,r*sin(2*PI*i/n)]
  )),(x,y,z,f)=>[y,f])
}

const tilt=.21, radius=.076, depth=.401, bend=PI/2-tilt
const up=depth+bend*radius, length=up+.519

// Arc length runs from the leading edge to the crown. Rotating the normal
// with the tangent keeps a constant shell thickness around the seat bend.
function wrap(x,s,t) {
  const a=max(0,min(bend,(s-depth)/radius)), h=max(0,s-up)
  const bow=(x/.267)**2
  const w=t+(.016+.022*sin(a))*bow
  return [x, .39+radius*(1-cos(a))+h*sin(a)+w*cos(a),
    .28-min(s,depth)-radius*sin(a)-h*cos(a)+w*sin(a)]
}
function upholstery() {
  const stations=[]
  for (let i=0;i<=12;i++) stations.push(depth*i/12)
  for (let i=1;i<=9;i++) stations.push(depth+(up-depth)*i/9)
  for (let i=1;i<=16;i++) stations.push(up+(length-up)*i/16)
  for (const t of [.0025,.007,.013,.021]) stations.push(t,length-t)
  stations.sort((a,b)=>a-b)
  const skin=shell(stations.map(s=>{
    const t=min(s,length-s), r=.038
    const round=(a)=>a-Math.sqrt(a*a-max(0,a-t)**2)
    const half=.015-round(.012)
    const width=.535-.016*s/length-2*round(r)
    return outline(width,2*half,half*.92,10).map(([x,y])=>wrap(x,s,y))
  }), (x,y,z)=>[x/.13,(y-z)/.13])
  // Matching welt runs down the outside centre seam.
  const welt=tube(stations.map(s=>wrap(0,s,-.015)),.0015,56)
  return [skin,welt]
}

// A rolled outer seam and a low crown. The cover gathers into short folds
// perpendicular to each edge, with the strongest puckering on the top pad.
function pad(w,d,half,back,y,z) {
  const rings=[]
  function layer(scale,h,lift=0) {
    const edge=outline(w*scale,d*scale,.045*scale,16).map(([x,f])=>{
      const u=2*x/w,v=2*f/d
      const fold=sin(35*u+1.6*v+22*y)+.42*cos(59*u-3*v)+.47*sin(27*u+4*v-9*y)
      const draw=exp(-17*(1-v*v))*sin(49*u+v)+.52*exp(-14*(1-u*u))*cos(35*v)
      const gather=back ? .0032*fold*v**4:.0017*sin(32*u+3*v)*v*v
      const curve=back ? .036*u*u:.016*u*u-.007*exp(-25*(v-.31)**2)+.004*v
      const crown=.014*(1-u*u)*(1-v*v)
      // Keep the back corners of the pad inside the rising shell.
      const tuck=back?0:max(0,-v)**3
      return [x,h+curve+lift*(crown+gather+.002*draw)+.01*tuck,f+(.019+.042*u*u)*tuck]
    })
    rings.push(edge)
    return edge
  }
  layer(.88,-half)
  layer(.96,-half+.004)
  layer(.992,-half*.55)
  const seam=layer(1,-half*.09,.35)
  layer(.995,half*.52,.6)
  layer(.969,half*.88,.88)
  for (const scale of [.933,.895,.84,.77,.69,.6,.5,.4,.3,.2,.1]) layer(scale,half,1)
  const cover=shell(rings,(x,y,z)=>[(x+.5*y)/.43,(z+.52*y)/.43])
  return [cover,tube(seam,.0018,96,true)].map(g=>g.rotateX(back?bend:0).translate(0,y,z))
}

function swivel(frame,steel) {
  const lift=turned([[.066,.026],[.068,.028],[.182,.028],[.202,.037],[.217,.036],[.226,.027],[.275,.026],[.279,.022]])
  frame.push(lift,turned([[.315,.025],[.327,.038],[.357,.05]]),
    timber(.20,.033,.193,0,.355,-.013,.011),
    tube([[.056,.354,.051],[.135,.338,.075],[.176,.312,.072]],.006,8),
    timber(.04,.014,.066,.183,.306,.075,.006,-.32))
  steel.push(turned([[.266,.016],[.326,.016]]))
  for(let i=0;i<5;i++) {
    const angle=2*PI*i/5
    // Thin cast legs taper to a vertical socket over twin 54 mm wheels.
    const leg=shell([[.275,.052,.026],[.275,.078,.029],[.267,.094,.03],[.253,.102,.031],
      [.056,.193,.039],[.024,.213,.042],[.015,.218,.041]].map(([z,y,w],i)=>
        outline(w,i<2 ? .027:.043,.01,2).map(([a,b])=>[a,y+b*(i>=2 ? .81:0),z+b*(i<2?1:.39)])
      ),(x,y,z)=>[x,y+z])
    frame.push(leg.rotateY(angle))
    for (const side of [-1,1]) {
      frame.push(turned([[-.009,.023],[-.007,.027],[.007,.027],[.009,.023]])
        .rotateZ(PI/2).translate(.011*side,.027,.292).rotateY(angle))
    }
    frame.push(turned([[.018,.015],[.038,.016],[.059,.012]],10).translate(0,0,.277).rotateY(angle))
  }
}

export function createOfficeChair(){
  const frame=[], steel=[], caps=[]
  swivel(frame,steel)
  // One continuous bent tube braces both arms and encircles the back.
  function arm(s){
    return [[.14,.369,-.03],[.26,.374,-.03],[.281,.384,-.027],[.284,.409,-.01],
      [.284,.583,.156],[.284,.619,.172],[.284,.65,.159],[.284,.664,.129],
      [.284,.664,-.158],[.275,.664,-.197],[.24,.664,-.223],[.15,.664,-.253]]
      .map(([x,y,z])=>[x*s,y,z])
  }
  frame.push(tube([...arm(-1),[0,.664,-.266],...arm(1).reverse()],.009,110))
  for(const s of [-1,1]){
    caps.push(timber(.061,.028,.232,s*.284,.683,.067,.013))
    frame.push(turned([[-.007,.008],[.003,.008],[.005,.006]],10)
      .rotateX(-PI/2).translate(s*.15,.664,-.26))
  }
  const leather=new T.MeshPhysicalMaterial({
    name:'橄榄绿油蜡皮',color:0x42482e,roughness:.30,clearcoat:.29,clearcoatRoughness:.16,
    normalMap:map('hide'),normalScale:new T.Vector2(.18,.18)
  })
  const pads=pad(.515,.462,.031,false,.432,.039)
  for(const s of [.131,.382]) {
    const [,y,z]=wrap(0,up+s,.045)
    pads.push(...pad(.511,.255,.032,true,y,z))
  }
  return piece('橄榄绿办公转椅',
    [new T.MeshStandardMaterial({name:'石墨烤漆',color:0x232324,roughness:.32,metalness:.39}),frame],
    [new T.MeshStandardMaterial({name:'拉丝钢',color:0xbfc1bf,roughness:.23,metalness:.82}),steel],
    [wood(),caps],[linen('燕麦色织物',0xe4d9c7),upholstery()],[leather,pads])
}
