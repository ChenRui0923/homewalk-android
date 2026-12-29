// A multi-stem olive for the window seat, in metres. The broadside faces +Z.
// The subdivision of the canopy is deterministic so its baked light stays aligned.
import * as T from 'three'
import {piece,shell} from './alcove.js'
import {pattern} from './pattern.js'

const {sin,cos,abs,exp,sqrt,floor,PI}=Math,turn=PI*2
const vec=(...p)=>new T.Vector3(...p)
const up=vec(0,1,0)
const polar=(a,r,y)=>vec(r*cos(a),y,r*sin(a))
const finish=(name,color,roughness,map,bumpScale)=>new T.MeshStandardMaterial({
  name,color,roughness,map,bumpMap:map,bumpScale
})

// Tileable mineral deposits in the unglazed clay, and longer streaks on the bark.
function noise(u,v,n,m=n){
  const hash=(i,j)=>{
    const x=sin(((i+n)%n)*127.1+((j+m)%m)*311.7)*43758.5453
    return x-floor(x)-.5
  }
  const x=u*n,y=v*m,i=floor(x),j=floor(y)
  const smooth=t=>t*t*(3-2*t)
  const a=smooth(x-i),b=smooth(y-j)
  return (1-b)*((1-a)*hash(i,j)+a*hash(i+1,j))+b*((1-a)*hash(i,j+1)+a*hash(i+1,j+1))
}
let patina,furrows,veins
export function createOliveTree(){
  let seed=1681
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  patina??=pattern('oliveClay',256,(u,v,n)=>{
    const clouds=noise(u,v,5)*.77+noise(u,v,15)*.56+noise(u,v,32)*.39+noise(u,v,80)*.26
    const oxide=clouds>.265?68:0
    return 145+clouds*152+oxide+n*74-(n<-.46?80:0)+6*sin(turn*v*37+sin(turn*u))
  })
  furrows??=pattern('oliveBark',128,(u,v,n)=>{
    const t=u+.045*noise(u,v,4,3)
    return 169+noise(t,v,24,4)*157+noise(t,v,52,10)*86+n*105
  })
  veins??=pattern('oliveLeaf',128,(u,v,n)=>{
    const d=abs(v-.5)
    return 201-38*d+63*exp(-d*d*2200)+23*exp(-((.5-d)**2)*400)
      +10*sin(turn*9*(u-.25*d))+18*n
  })

  // Thrown amphora with a recessed foot, rolled bead, and an inset uplight.
  const pot=new T.LatheGeometry([
    [0,.003],[.099,.003],[.101,0],[.116,0],[.122,.006],[.123,.017],
    [.138,.028],[.151,.05],[.166,.09],[.18,.15],[.193,.218],
    [.195,.261],[.192,.306],[.184,.343],[.17,.375],[.15,.399],
    [.132,.411],[.129,.417],[.132,.422],[.143,.426],[.145,.432],[.143,.438],
    [.137,.44],[.127,.44],[.122,.436],[.121,.415],[.126,.388],[0,.388]
  ].map(([r,y])=>new T.Vector2(r,y)),64)
  const {position:p,uv}=pot.attributes
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),a=uv.getX(i)*turn
    const d=1+.004*sin(3*a+7*y)+.002*cos(11*a+12*y)+.001*sin(166*y)
    p.setXYZ(i,p.getX(i)*d,y,p.getZ(i)*d)
    uv.setXY(i,uv.getX(i)*5,(y+Math.hypot(p.getX(i),p.getZ(i))*.1)*5)
  }
  pot.computeVertexNormals()
  const light=new T.MeshStandardMaterial({name:'盆内洗树灯',color:0xf3d69c,emissive:0xffa539,emissiveIntensity:1.35})
  const halo=new T.TorusGeometry(.111,.004,7,56).rotateX(PI/2).translate(0,.418,0)
  const earth=[new T.CylinderGeometry(.121,.126,.022,48).translate(0,.401,0)]
  for(let i=0;i<66;i++){
    const q=polar(rand()*turn,.107*sqrt(rand()),.412)
    earth.push(new T.SphereGeometry(.004+.005*rand(),6,4).scale(1,.53,.84).translate(q.x,q.y,q.z))
  }
  const bark=[],foliage=[0x53612f,0x76834a,0x969c65,0xa9ae85,0xb4b998].map((c,i)=>
    [finish('橄榄叶 · '+i,c,.54,veins,.00013),[]])
  function stem(points,r0,r1,steps=6,sides=6){
    const path=new T.CatmullRomCurve3(points)
    let axis=vec(1,0,0)
    const rings=Array.from({length:steps+1},(_,i)=>{
      const t=i/steps,c=path.getPoint(t),dir=path.getTangent(t)
      if(abs(axis.dot(dir))>.98)axis=vec(0,0,1)
      const b=vec().crossVectors(axis,dir).normalize()
      axis=vec().crossVectors(dir,b).normalize()
      const r=r1+(r0-r1)*(1-t)**.9
      return Array.from({length:sides},(_,j)=>{
        const a=turn*j/sides
        const radius=r*(1+.084*sin(3*a+8*t)+.05*cos(7*a-5*t)+.05*sin(18*t))
        return c.clone().addScaledVector(axis,radius*cos(a)).addScaledVector(b,radius*sin(a)).toArray()
      })
    })
    bark.push(shell(rings,(x,y,z,u)=>[u,(y+.36*x-.24*z)*6]))
    return path
  }

  // Folded, lanceolate leaves with separate silver backs. The acute tip and
  // petiole share a vertex within each surface, leaving no zero-area triangles.
  function leaf(base,direction,l,roll){
    const dir=direction.normalize(),across=vec().crossVectors(up,dir).normalize().applyAxisAngle(dir,roll)
    const normal=vec().crossVectors(dir,across)
    const width=l*(.091+.041*rand()),curve=.09+.18*rand(),twist=(rand()-.5)*1.35
    const tone=floor(rand()*2.62)
    for(const side of [1,-1]){
      const pos=[],coords=[],idx=[0,1,2,0,2,3]
      for(let i=0;i<=5;i++){
        const t=i/5,w=width*sin(PI*t)**.7
        const mid=base.clone().addScaledVector(dir,t*l)
          .addScaledVector(normal,l*(.087*sin(PI*t)-curve*t*t)+side*.00018)
        for(const k of i===0||i===5?[0]:[-1,0,1]){
          pos.push(...mid.clone().addScaledVector(across,w*k)
            .addScaledVector(normal,w*(abs(k)*.34+k*twist*t)).toArray())
          coords.push(t,.5+.49*k)
        }
      }
      for(let a=1;a<=7;a+=3)for(const j of [a,a+1])idx.push(j,j+3,j+1,j+1,j+3,j+4)
      idx.push(10,13,11,11,13,12)
      const geom=new T.BufferGeometry()
      geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      geom.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
      geom.setIndex(side>0?idx:idx.reverse())
      geom.computeVertexNormals()
      foliage[side>0?tone:3+floor(rand()*2)][1].push(geom)
    }
  }

  // Opposite leaves turn a quarter turn between pairs. Woody tips carry
  // progressively smaller blades, and a few shoots reach beyond each spray.
  function spray(root,a,rise){
    const v=polar(a,.065+.073*rand(),rise),end=root.clone().add(v)
    const twig=stem([root,root.clone().lerp(end,.55).add(polar(a+PI/2,.012,.014)),end],.002,.00048,4,5)
    const phase=rand()*PI
    for(let j=0;j<5;j++){
      const t=.085+j*.212,s=twig.getPoint(t),d=twig.getTangent(t)
      const axis=vec().crossVectors(up,d).normalize().applyAxisAngle(d,phase+j*PI*.5+rand()*.23)
      for(const sign of [-1,1]){
        const direction=d.clone().multiplyScalar(.27+t*.58+rand()*.47).addScaledVector(axis,sign)
        direction.y+=.135+.12*sin(a*11+sign*13+j*4)
        leaf(s,direction,(.058+rand()*.043)*(1-.34*t*t),(rand()-.5)*1.56)
      }
    }
    leaf(end,twig.getTangent(1),.052,rand())
  }
  function fan(path,t,a,r,h,n){
    const start=path.getPoint(t),finish=start.clone().add(polar(a,r,h))
    const branch=stem([start,start.clone().lerp(finish,.31).add(polar(a,-.024,.012+sin(6*a)*.018)),
      start.clone().lerp(finish,.67).add(polar(a+PI/2,.019,.015*cos(a*13))),finish],.0056,.0013,9)
    for(let i=0;i<n;i++){
      const at=branch.getPoint(.31+.69*i/(n-1))
      spray(at,a+.22*sin(i*4+a*12)+(i===n-1?0:(i%2?1:-1)*(.62+rand())),.026+.143*rand())
    }
  }
  const trunk=stem([vec(.006,.397,0),vec(-.011,.53,.015),vec(-.063,.717,.01),vec(-.085,.863,-.021),
    vec(-.039,1.042,-.018),vec(.012,1.225,.039),vec(.016,1.345,.026),vec(.083,1.512,.007),
    vec(.196,1.655,-.036),vec(.24,1.801,-.026)],.019,.0048,42,16)
  for(let i=0;i<6;i++){
    const a=i*turn/6
    stem([polar(a,.07,.405),polar(a,.028,.425),trunk.getPoint(.074)],.009,.013,5,7)
  }
  const left=stem([trunk.getPoint(.18),vec(-.127,.791,.013),vec(-.166,.961,.02),
    vec(-.265,1.101,-.046),vec(-.291,1.232,-.05)],.011,.0036,21,10)
  const right=stem([trunk.getPoint(.107),vec(.084,.707,-.022),vec(.179,.793,-.016),
    vec(.217,.942,.061),vec(.31,1.027,.076),vec(.343,1.14,.112)],.011,.003,21,10)
  // Keep windows of negative space between the low forks and the upper canopy.
  for(const [path,fans] of [
    [left,[[.47,3.32,.152,.075,4],[.64,2.55,.208,.059,5],[.89,4.82,.13,.054,3],[1,2.75,.094,.061,4]]],
    [right,[[.46,.14,.154,.095,4],[.69,-.89,.191,.041,5],[.84,2.49,.165,.071,4],[1,.06,.09,.035,3]]],
    [trunk,[[.38,4.55,.221,.022,4],[.46,2.35,.137,.103,4],[.51,5.85,.16,.02,3],
      [.58,2.54,.17,.164,5],[.66,3.76,.206,.15,6],[.67,1.5,.185,.073,5],
      [.72,5.48,.18,.069,5],[.77,.11,.285,.075,6],[.83,2.79,.21,.073,6],
      [.86,4.13,.165,.107,5],[.9,.56,.153,.046,5],[.96,5.91,.117,.011,4],
      [1,2.16,.12,.109,6],[1,.66,.035,.068,4]]]
  ])for(const args of fans)fan(path,...args)
  return piece('乌陶 · 油橄榄',
    [finish('窑变乌陶',0x69503c,.81,patina,.002),[pot]],
    [finish('赤玉土',0x473423,.94,patina,.001),earth],
    [light,[halo]],[finish('橄榄木肌理',0x846047,.75,furrows,.001),bark],...foliage)
}
