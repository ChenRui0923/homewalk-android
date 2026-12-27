// The short face with the finger pulls points along local +Z.
import * as T from 'three'
import {wood, piece, shell, timber, outline} from './alcove.js'
import {pattern} from './pattern.js'
const {PI,cos,sin,sqrt,abs}=Math

// Open octagonal cane. The two diagonal strands cross over pairs of reeds.
// Use a mipmapped height/colour tile so the weave stays quiet at a distance.
let cane
function webbing(){
  if(cane)return cane
  const tile=pattern('cane',256,(u,v,noise)=>{
    const x=u*4,y=v*4
    const strand=(t,r)=>{
      const d=(t-Math.round(t))/r
      return abs(d)<1?.68+.32*sqrt(1-d*d)+.05*cos(20*d):0
    }
    const straight=t=>strand(t-.102,.079)+strand(t+.102,.079)
    const warp=straight(x),weft=straight(y)
    const a=strand(x+y-.5,.112),b=strand(x-y-.5,.112)
    const base=(Math.round(x+y)%2 ? warp*.87+weft*.6 : weft*.82+warp*.72)
    const reed=(a||b) ? .95*(a||b):Math.min(1,base)
    return reed?198*reed+22*noise+9*cos(10*PI*u):9+4*noise
  })
  cane=new T.MeshStandardMaterial({name:'八角藤编',color:0xf2c382,map:tile,bumpMap:tile,bumpScale:.0012,roughness:.68})
  return cane
}

function caneInsert(width,height,pull){
  const s=new T.Shape(),x=width/2,y=height/2,r=.011
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r)
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y)
  if(pull){
    s.lineTo(.081,y)
    s.bezierCurveTo(.066,y,.07,y-.038,.054,y-.038)
    s.lineTo(-.054,y-.038)
    s.bezierCurveTo(-.07,y-.038,-.066,y,-.081,y)
  }
  s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r)
  s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y)
  const field=new T.ShapeGeometry(s,6),uv=field.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/.052,uv.getY(i)/.052)
  const points=s.getPoints(6).slice(0,-1).map(v=>new T.Vector3(v.x,v.y,0))
  const rim=new T.TubeGeometry(new T.CatmullRomCurve3(points,true),112,.00195,6,true)
  return [field,rim]
}

export function createCaneCart(tiers){
  const top=tiers===2 ? .563 : .860
  const frame=[],panels=[],edges=[],metal=[],rubber=[]
  const finish=wood().clone();finish.color.setHex(0xb99075)
  const brass=new T.MeshStandardMaterial({name:'古铜脚架',color:0x79604d,metalness:.63,roughness:.34})
  const charcoal=new T.MeshStandardMaterial({name:'脚轮和拉手内衬',color:0x251e1c,roughness:.52})
  const rim=new T.MeshStandardMaterial({name:'藤芯压条',color:0xc89154,roughness:.51})
  // Swivel forks, axle caps and four rubber casters. Floor to base 35 mm.
  for(const x of [-.122,.122])for(const z of [-.17,.17]){
    metal.push(new T.CylinderGeometry(.014,.012,.007,16).translate(x,.032,z))
    rubber.push(new T.CylinderGeometry(.014,.014,.012,24).rotateZ(PI/2).translate(x,.014,z+.004))
    metal.push(new T.CylinderGeometry(.004,.004,.021,12).rotateZ(PI/2).translate(x,.014,z+.004))
    for(const side of [-1,1])metal.push(timber(.0025,.019,.012,x+.008*side,.022,z+.003,.001))
  }
  const levels=tiers===2?[.035,.376,top-.016]:[.035,.376,.673,top-.016]
  for(let i=1;i<levels.length;i++){
    const lo=levels[i-1],hi=levels[i],h=hi-lo-.003,y=(hi+lo)/2
    frame.push(timber(.296,h,.378,0,y,0,.010))
    if(i>1)rubber.push(timber(.287,.005,.382,0,lo,0,.002))
    const narrow=caneInsert(.245,h-.046,true),wide=caneInsert(.338,h-.046,false)
    // Recess each handle through the fascia, in front of a dark liner.
    const plate=new T.Shape(outline(.286,h-.005,.009).map(v=>new T.Vector2(...v)))
    const hole=new T.Path(outline(.103,.023,.011).map(([x,v])=>new T.Vector2(x,v+h/2-.031)))
    plate.holes.push(hole)
    const fascia=new T.ExtrudeGeometry(plate,{depth:.009,bevelSegments:2,bevelSize:.0015,bevelThickness:.0015})
    for(const sign of [-1,1]){
      const end=sign===1?0:PI
      frame.push(fascia.clone().translate(0,y,.18725).rotateY(end))
      rubber.push(timber(.113,.031,.002,0,hi-.0325,sign*.189,.0009))
      for(const [pair,depth,ry] of [[narrow,.198,end],[wide,.148,sign*PI/2]]){
        panels.push(pair[0].clone().translate(0,y-.002,depth+.0005).rotateY(ry))
        edges.push(pair[1].clone().translate(0,y-.002,depth).rotateY(ry))
      }
    }
  }
  // Shallow lipped tray with a relieved edge over each handhold.
  frame.push(shell([[.016,.002],[.014,0],[.002,0],[0,.002],[0,.005],[.004,.007]].map(([down,inset])=>
    outline(.30-2*inset,.40-2*inset,.019,14).map(([x,z])=>
      [x,top-down+(down>.01&&abs(z)>.19&&abs(x)<.053 ? .005 : 0),z])
  ),(x,y,z)=>[z,x*2]))
  return piece(tiers===2?'两层藤编柜':'三层藤编柜',[finish,frame],[webbing(),panels],[rim,edges],[brass,metal],[charcoal,rubber])
}

// A circular pedestal with a single continuous scooped face. The shallow
// cut at the foot turns up almost vertically as it meets the tray.
function pedestal(){
  const radius=.096,n=80,points=[],tex=[],indices=[]
  const point=(x,y,z,u,v)=>{points.push(x,y,z);tex.push(u,v)}
  // Sweep the left and right edges of the scoop along chords of the cylinder.
  // Separate normals on the cut and the bark side retain the fine arris.
  for(let i=0;i<=n;i++){
    const q=cos(PI*Math.min(i,52)/104)
    const z=i<=52 ? .111*q**3-.015 : -.015-.081*sin((i-52)*PI/56)
    const t=Math.acos(Math.max(-1,Math.min(1,z/radius))),x=radius*sin(t)
    const y=.479-.318*q
    for(const sign of [-1,1]){
      const u=sign*t*radius
      point(sign*x,0,z,0,u)
      point(sign*x,y,z,y,u)
      point(sign*x,y,z,y-z*.65,x*sign*1.6)
      point(sign*x,0,z,z,x*sign)
    }
    if(i===0)continue
    const a=8*(i-1)
    const band=(l,r)=>indices.push(a+l,a+r,a+l+8,a+r,a+r+8,a+l+8)
    band(0,1);band(5,4)
    band(2,6)
    band(7,3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}
export function createTray(){
  const profile=[[.475,.175],[.475,.195],[.476,.198],[.478,.2],[.498,.2],
    [.5,.1985],[.5,.196],[.498,.195],[.490,.195],[.488,.193],[.488,.143],[.488,.071]]
  const tray=shell(profile.map(([y,r])=>Array.from({length:96},(_,i)=>{
    const a=2*PI*i/96;return [r*cos(a),y,r*sin(a)]
  })),(x,y,z)=>[x+.3,2*z+y])
  return piece('弧切圆边几',[wood(),[pedestal(),tray]])
}
