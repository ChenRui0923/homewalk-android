// Windowside tea setting. Profiles use millimetres from the support surface.
// The three groups have separate origins so the runner can be lifted away.
import * as T from 'three'
import {piece,shell,wood} from './alcove.js'

const {PI,cos,sin,sqrt,abs}=Math
const glaze=(name,color,roughness=.23,metalness=0)=>
  new T.MeshStandardMaterial({name,color,roughness,metalness})
const ivory=glaze('象牙白瓷',0xfbf0d8)
const celadon=glaze('青瓷釉',0xa8bba7,.206)
const bronze=glaze('仿古铜',0xb48a55,.31,.54)
const bamboo=wood().clone()
bamboo.name='炭化竹';bamboo.color.setHex(0x70412a)
const grain=(x,y,z)=>[x+.23,.62+(z+y)*2.71]
const fibre=(x,y,z)=>[y+.19,(x+z)*3.94]
const circle=(n,f)=>Array.from({length:n},(_,i)=>f(i*2*PI/n))
function lathe(profile,n=40){
  // Stop just short of the axis. shell adds one triangle fan at each end.
  return shell(profile.map(([r,y])=>circle(n,a=>[r*cos(a),y,r*sin(a)])),grain)
}
function joint(path,radius){
  const curve=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)))
  return new T.TubeGeometry(curve,path.length*3,radius,8)
}
function assemble(name,...parts){
  for(const [,group] of parts)for(const g of group){
    g.scale(.001,.001,.001)
    const {position:p,uv}=g.attributes
    for(let i=0;i<uv.count;i++)uv.setXY(i,.42+uv.getX(i)*.001,.32+uv.getY(i)*.001)
  }
  return piece(name,...parts)
}

function leafTray(){
  // Carved rim with rolled edge and a shallow foot under the base.
  const profile=[[109,50,0],[139,71,0],[142,73,1],[142,74,2],
    [167,89,3],[176,94,5],[180,96,8],[182.5,98,13],[182,97.5,16.5],
    [181,97,17.6],[178,94.5,18],[176,93,17],[174,91,13],[171,88,10.7],
    [168,85,10],[142,69,10],[99,50,10],[45,24,10]]
  const arc=t=>Math.sign(t)*abs(t)**.72
  return shell(profile.map(([w,d,y])=>circle(64,a=>[w*arc(cos(a)),y,d*arc(sin(a))])),grain)
}

function kettleSpout(){
  // Cross-sections follow the upward bend, return over the lip, then into
  // the open throat. A small variation in the rim forms the pouring point.
  return shell([[39,31,15,.28],[49,34,13,.37],[59,40,10.7,.78],
    [65,48,8.4,1.02],[70,60,7.3,1.15],[73,67,7.3,.94],[77,71,7.8,.65],
    [80,73,8.6,.45],[80.6,73.4,8.4,.41],[80.8,73.7,7.2,.41],
    [80,73.3,6.7,.41],[76,71,6.3,.65],[72,67,5.7,.94],[68.8,60,5.6,1.15],
    [64,49,6.4,1.02],[57,41,8,.78]].map(([x,y,r,a])=>
    circle(20,t=>[x+r*cos(t)*sin(a),y-r*cos(t)*cos(a),r*sin(t)])),grain)
    .rotateY(-.27)
}

export function createTeaSet(){
  const pot=[],brass=[],handle=[],wrap=[]
  pot.push(lathe([[16,1.4],[25,1.4],[27,0],[32,0],[33,2],[33,4],[39,6],[47,11],
    [51,17],[53,24],[53.5,30],[52,38],[49,45],[44,52],[36,59],[32,63],[31,67],
    [31,70],[30,71],[28,71],[27,69],[26,66],[20,65]],56),kettleSpout())
  pot.push(lathe([[14,69],[25.8,69],[27,71],[30,71.7],[30.6,73],[29,74.5],
    [25,76],[20,77],[11,78],[6,79],[4,81],[4.4,83],[7,85.5],[7,87],[5,89],[2,89.5]]))
  const atAngle=g=>g.rotateY(.66)
  for(const s of [-1,1]){
    pot.push(atAngle(joint([[40*s,49,0],[47*s,52,0],[49*s,57,0],[47*s,61,0],[42*s,62,0],[36*s,54,0]],3)))
    brass.push(atAngle(new T.TorusGeometry(6,1.45,8,22).rotateY(PI/2).translate(47*s,63,0)))
  }
  // Cane-bound carrying handle swings from the two porcelain lugs.
  const bow=t=>[53*sin(t),76+65*cos(t),0]
  handle.push(atAngle(joint([[-47,68,0],...Array.from({length:13},(_,i)=>bow((i-6)*PI/12)),[47,68,0]],2.75)))
  wrap.push(atAngle(joint(Array.from({length:9},(_,i)=>bow((i-4)*.131)),3.68)))
  for(const t of [-.52,-.47,.47,.52]){
    const [x,y,z]=bow(t)
    brass.push(atAngle(new T.TorusGeometry(3.76,.6,6,16).rotateY(PI/2).rotateZ(-1.18*t).translate(x,y,z)))
  }
  for(const g of [...pot,...brass,...handle,...wrap])g.translate(-87,10,0)
  const small=lathe([[9,1],[13,1],[14,0],[17,0],[17.5,3],[20,4],[26,8],
    [31,14],[34,22],[35.5,30],[36,35],[35.5,36],[34.5,36],[34,35],
    [32,25],[28,17],[23,11],[15,7],[8,6]]).translate(24,10,34)
  const tea=lathe([[32.9,25],[32.6,26.3],[31,25.8],[19,25.7],[6,25.7]]).translate(24,10,34)
  const wide=lathe([[10,1],[16,1],[17,0],[20,0],[21,3],[21,6],[26,8],[33,13],
    [39,20],[42,27],[44,36],[46,40],[46,41],[45.5,41.6],[44,41.6],[41,36],
    [39,29],[35,22],[30,16],[23,12],[14,10],[6,9]]).translate(108,10,-15)
  return assemble('白瓷提梁壶',[wood(),[leafTray()]],[ivory,[...pot,wide]],[celadon,[small]],
    [bronze,brass],[glaze('乌木提梁',0x2d241e,.34),handle],[bamboo,wrap],
    [glaze('琥珀茶汤',0xad581e,.105),[tea]])
}

export function createTeaTools(){
  const jar=lathe([[14,2],[22,2],[23,0],[29,0],[30,3],[33,5],[36,10],[38,18],[38,39],
    [37,49],[35,57],[30,64],[25,68],[22,74],[22,82],[23,86],[24,88],[23.5,89],[21,89],
    [20,87],[19,80],[19,73],[23,65],[31,57],[34,48],[34,19],[31,12],[24,8],[11,7]])
  const sticks=[]
  const shaft=(profile,tilt,x,z)=>shell(profile.map(([y,w,d,b=0])=>circle(12,a=>
    [w*cos(a)+x+tilt*(y-84),y,z+d*sin(a)-b*cos(a)**2])),fibre)
  // The scoop curls up at its sides and narrows into a slim stem.
  sticks.push(shaft([[10,2,2],[105,3,2.6],[120,5,2.5,1],[132,10,2,3],
    [147,13,1.8,4],[156,12,1.5,3],[163,7,1.3,1],[165,3,1.2]],-.35,-11,-6))
  for(const sign of [-1,1]){
    sticks.push(shaft([[11,2,2],[84,2.4,2.7],[100,2.6,3],[126,2.1,3],
      [148,1.8,2.6],[153,1.3,1.8]],.236+sign*.036,8+sign*4,-3))
  }
  sticks.push(shaft([[9,2,2],[135,2,2],[152,3,3],[165,2,2],[170,1,1]],-.079,0,9))
  return assemble('青瓷茶道筒',[celadon,[jar]],[bamboo,sticks])
}

export function createTeaPlate(){
  const dish=lathe([[22,1.4],[42,1.4],[44,0],[50,0],[50,2.5],[60,4.2],[71,8],
    [78,13],[80,16],[80,17],[79,18],[77,18],[72,15],[62,10],[55,8],[47,7],[20,7]],56)
  // Interlaced bamboo slats rise and fall in alternating phase, clipped
  // to a circular binding. Keep the relief visible at the edge of the mat.
  const strands=[[],[]],pitch=5.1
  for(let j=0;j<2;j++)for(let i=-9;i<=9;i++){
    const offset=i*pitch,limit=sqrt(50*50-offset*offset)
    const n=Math.ceil(4*limit/pitch)
    const strip=shell(Array.from({length:n+1},(_,k)=>{
      const z=limit*(2*k/n-1)
      const h=8.5+.72*cos(PI*(i+j+z/pitch))
      return circle(6,a=>[offset+2.35*cos(a),h-.47*sin(a),z])
    }),grain).rotateY(PI*j/2+.28)
    strands[j].push(strip)
  }
  strands[0].push(new T.TorusGeometry(50.5,1.65,8,64).rotateX(PI/2).translate(0,8.8,0))
  return assemble('竹编茶承',[glaze('铁灰窑变釉',0x403831,.295),[dish]],
    [glaze('竹篾经条',0xd9ae69,.65),strands[0]],[glaze('竹篾纬条',0xb17c43,.67),strands[1]])
}
