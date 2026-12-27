// Small furnishings. Profiles are radius, height in millimetres, from the
// underside up the outside, over the lip and down the inside of the vessel.
import * as T from 'three'
import {piece,wood,timber} from './alcove.js'
import {pattern} from './pattern.js'

const {PI,cos,sin,abs}=Math, TAU=2*PI
const finish=(name,color,roughness,metalness=0)=>new T.MeshStandardMaterial({name,color,roughness,metalness})
const brass=finish('磨砂黄铜',0xc39a61,.32,.56)
const iron=finish('黑铁',0x312824,.46,.26)

function turn(profile,n=48,grain=false){
  const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*.001,y*.001)),n)
  // The last ring of LatheGeometry retains the length of the last edge.
  g.normalizeNormals()
  if(grain){
    const {position:p,uv}=g.attributes
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)+.3,(p.getZ(i)+p.getY(i))/.41)
  }
  return g
}
function wire(points,radius,segments=1){
  const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a).multiplyScalar(.001)))
  return new T.TubeGeometry(path,segments,radius*.001,8)
}
function shade(name,map,power){
  return new T.MeshStandardMaterial({name,map,roughness:.95,side:T.DoubleSide,
    color:0xffedd1,emissive:0xffcb88,emissiveMap:map,emissiveIntensity:power})
}

// A tensioned shade. The radial depth of each fold diminishes towards
// the top ring. A single repeat covers four folds and the full height.
function pleats(){
  const count=64,g=new T.PlaneGeometry(1,1,count*4,8)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i),a=u*TAU
    const r=.233-.124*v+.007*cos(a*count)*(1-.48*v)
    p.setXYZ(i,r*sin(a),1.235+.322*v,r*cos(a))
    uv.setX(i,u*count/4)
  }
  g.computeVertexNormals()
  return g
}
export function createFloorLamp(){
  const walnut=turn([[0,5],[115,5],[127,6],[133,8],[135,11],[134,14],
    [131,16],[112,19],[65,22],[31,25],[0,25]],64,true)
  const foot=turn([[0,0],[113,0],[117,1],[117,5],[0,5]])
  const socket=turn([[0,23],[32,23],[31,26],[28,27],[19,30],[14,35],[11,45],[10,58],
    [10,64],[6,64],...Array.from({length:16},(_,i)=>[6,325+i*49]),
    [6,1108],[10,1108],[10,1116],[0,1116]],32)
  const grip=turn([[0,64],[10,64],[12,65],[13,68],[14,86],[12,154],[10,299],
    [9,317],[8,320],[0,320]],32)
  const {position:p,uv}=grip.attributes
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getY(i),uv.getX(i)*.25)
  const collar=turn([[0,320],[8,320],[8,324],[7,325],[0,325]],28)
  const neck=turn([[0,1116],[10,1116],[11,1119],[12,1210],[16,1245],[16,1286],[0,1286]],32,true)
  const fittings=[socket,collar,turn([[0,1280],[18,1280],[18,1315],[0,1315]],24)]
  for(let i=0;i<3;i++)fittings.push(wire([[0,1288,0],[107,1556,0]],1.5,6).rotateY(TAU*i/3))
  const binding=finish('棉布包边',0xf5dcaf,.8)
  binding.emissive.setHex(0x94602e)
  const hems=[turn([[225,1238],[226,1232],[239,1232],[240,1233],[239,1238],[225,1238]],96),
    turn([[105,1560],[105,1554],[114,1554],[113,1559],[112,1560],[105,1560]],72)]
  const linen=pattern('linenFold',256,(u,v,noise)=>{
    const fold=cos(TAU*u*4)
    return (194+44*fold+12*noise+6*sin(TAU*u*32)*cos(TAU*v*100))*(.77+.23*sin(PI*v))
  })
  const bulb=finish('乳白灯泡',0xfff4dd,.62)
  bulb.emissive.setHex(0xffd798);bulb.emissiveIntensity=2.1
  return piece('褶裥落地灯',[wood(),[walnut,grip,neck]],[iron,[foot]],[brass,fittings],
    [binding,hems],[shade('Pleated linen',linen,.95),[pleats()]],
    [bulb,[turn([[0,1315],[15,1315],[18,1327],[33,1349],[39,1364],[40,1377],
      [37,1390],[28,1402],[16,1410],[0,1413]],32) ]])
}

export function createLantern(){
  // Unequal bamboo hoops support a slightly bottom-heavy paper envelope.
  const hoops=25,profile=[]
  for(let i=0;i<=hoops*3;i++){
    const t=i/(hoops*3),a=(t-.5)*2.74
    const r=128*cos(a)*(1-.11*sin(a))+(i%3===0?1.1:-.3)
    profile.push([r,209+143*sin(a)])
  }
  const paper=pattern('washi',512,(u,v,noise)=>{
    const winding=v*hoops+.035*sin(TAU*(2*u+v))+.024*sin(TAU*(u-4*v))
    const line=abs(winding-Math.round(winding))
    return (233-80*Math.exp(-line*line*230)+noise*17+3*cos(TAU*(u+6*v)))*(.65+.35*sin(PI*v))
  })
  const frame=[turn([[0,61],[27,61],[31,63],[31,71],[0,71]],36),
    turn([[0,348],[25,348],[25,351],[22,353],[0,353]],36),
    wire([[-13,352,0],[-9,358,0],[0,359,0],[9,358,0],[13,352,0]],1,12)]
  const feet=[]
  for(let i=0;i<3;i++){
    const a=i*TAU/3+.52
    frame.push(wire([[18,67,0],[39,55,0],[66,7,0]],1.7,9).rotateY(a))
    feet.push(turn([[0,0],[3.3,0],[3.3,7],[2.6,9],[0,9]],12).translate(.066,0,0).rotateY(a))
  }
  return piece('和纸桌灯',[shade('Washi paper',paper,1.16),[turn(profile,56)]],
    [iron,frame],[brass,feet])
}

// A hand-shaped ceramic loop. The clay is thickest low on the right
// and pinched at the crown, leaving an off-centre opening.
function sculpture(){
  const g=new T.TorusGeometry(1,1,24,72)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++){
    const a=uv.getX(i)*TAU,b=uv.getY(i)*TAU
    const r=.021-.008*sin(a)+.004*cos(a+.6)
    const x=(.051+r*cos(b))*cos(a)-.013*sin(a)+.005*cos(2*a)
    const y=Math.max(.056,.147+(.062+r*cos(b))*sin(a))
    const z=r*1.28*sin(b)+.01*cos(2*a)
    p.setXYZ(i,x,y,z)
  }
  g.computeVertexNormals()
  return g.rotateY(-.16).translate(.026,0,.002)
}
export function createBooks(){
  const sheets=[],stamps=[]
  function book(w,h,d,y,x,angle){
    const put=g=>g.rotateY(angle).translate(x,y,0)
    const covers=[put(timber(w,.0026,d,0,.0013,0,.001)),
      put(timber(w,.0026,d,0,h-.0013,0,.001)),
      put(timber(w,h-.001,.005,0,h/2,d/2-.001,.0024))]
    sheets.push(put(timber(w-.005,h-.0052,d-.008,0,h/2,0,.001)))
    // Foil rules and a circular publisher's device on the cloth spine.
    for(const dx of [.024,.027])stamps.push(put(new T.BoxGeometry(.0009,h-.007,.00045)
      .translate(-w/2+dx,h/2,d/2+.00155)))
    stamps.push(put(new T.RingGeometry(.003,.005,20).translate(w/2-.021,h/2,d/2+.00173)))
    return covers
  }
  const lower=book(.307,.031,.167,0,0,-.021)
  const upper=book(.262,.025,.151,.031,.008,.091)
  return piece('画册与陶塑',
    [finish('燕麦色书布',0xdac7a6,.82),lower],
    [finish('橄榄灰书布',0x94947b,.86),upper],
    [finish('米白书口',0xf3e7d1,.94),sheets],[brass,stamps],
    [finish('黑陶',0x443832,.47),[sculpture()]])
}

export function createCup(){
  const saucer=turn([[0,1],[43,1],[45,0],[48,0],[49,1],[50,3],[61,6],
    [68,10],[69,12],[68,13],[65,13],[56,10],[43,7],[31,6],[0,6]],56,true)
  const clay=turn([[0,8],[21,8],[21,6],[25,6],[26,7],[26,11],[29,13],[32,15],[0,15]])
  const bowl=turn([[0,14],[30,14],[33,15],[36,18],[39,24],[41,32],[42,46],
    [43,58],[44,65],[44,67],[43,68],[41,68],[40,67],[39,58],[38,43],
    [37,32],[35,27],[31,22],[24,19],[17,18],[0,18]],56)
  // A small variation to the lip and a shallow throwing line in the glaze.
  const {position:p,uv}=bowl.attributes
  for(let i=0;i<p.count;i++){
    const a=uv.getX(i)*TAU,y=p.getY(i)
    const s=1+.008*cos(3*a)+.004*sin(2*a)+.003*sin(850*y+a)
    p.setXYZ(i,p.getX(i)*s,y+.00068*sin(3*a+.4)*(y/.068)**3,p.getZ(i)*s)
  }
  bowl.computeVertexNormals()
  const tea=turn([[39,52],[38,51],[37,50.6],[0,50.6]])
  return piece('胡桃木茶托与茶盏',[wood(),[saucer]],
    [finish('粗陶底足',0xa37857,.86),[clay]],
    [finish('青灰釉',0xaab9a4,.25),[bowl]],
    [finish('茶汤',0x763c16,.14),[tea]])
}
