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
    const clouds=noise(u,v,5)*.69+noise(u,v,15)*.48+noise(u,v,32)*.42+noise(u,v,80)*.26
    const oxide=clouds>.214?49:0
    const slip=noise(u+.014*sin(turn*v),v,52,4)
    return 156+clouds*146+oxide+n*68+slip*46-(n<-.466?78:0)+5*sin(turn*v*51+sin(turn*u))
  })
  furrows??=pattern('oliveBark',128,(u,v,n)=>{
    const t=u+.075*noise(u,v,4,3)+.012*noise(u,v,13,5)
    const furrow=noise(t,v,18,3)
    return 176+furrow*135+noise(t,v,49,10)*88+n*86-(furrow<-.23?45:0)
  })
  veins??=pattern('oliveLeaf',128,(u,v,n)=>{
    const d=abs(v-.5)
    return 197-49*d+70*exp(-d*d*1800)+31*exp(-((.5-d)**2)*420)+23*u
      +11*sin(turn*9*(u-.23*d-.04*sin(5*u)))+20*n
  })

  // Thrown amphora with a recessed foot, rolled bead, and an inset uplight.
  const pot=new T.LatheGeometry([
    [0,.003],[.099,.003],[.101,0],[.116,0],[.122,.006],[.123,.017],
    [.132,.024],[.148,.05],[.163,.09],[.18,.15],[.193,.218],
    [.195,.261],[.193,.292],[.186,.329],[.174,.365],[.157,.393],
    [.132,.411],[.129,.417],[.132,.422],[.143,.426],[.145,.432],[.143,.438],
    [.137,.44],[.127,.44],[.122,.436],[.121,.415],[.126,.388],[0,.388]
  ].map(([r,y])=>new T.Vector2(r,y)),64)
  const {position:p,uv}=pot.attributes
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),a=uv.getX(i)*turn
    const d=1+.005*sin(3*a+7*y)+.002*cos(11*a+12*y)+.001*sin(166*y)
    p.setXYZ(i,p.getX(i)*d,y,p.getZ(i)*d)
    uv.setXY(i,uv.getX(i)*3,(y+Math.hypot(p.getX(i),p.getZ(i))*.1)*2.8)
  }
  pot.computeVertexNormals()
  const light=new T.MeshStandardMaterial({name:'盆内洗树灯',color:0x8c7552,emissive:0xffb269,emissiveIntensity:.38})
  const halo=new T.TorusGeometry(.113,.0027,7,56).rotateX(PI/2).translate(0,.414,0)
  const earth=[new T.CylinderGeometry(.121,.126,.022,48).translate(0,.401,0)]
  for(let i=0;i<66;i++){
    const q=polar(rand()*turn,.107*sqrt(rand()),.412)
    earth.push(new T.SphereGeometry(.004+.005*rand(),6,4).scale(1,.53,.84).translate(q.x,q.y,q.z))
  }
  const bark=[],foliage=[0x475723,0x62713c,0x96a058,0x949f73,0xb1b99b].map((c,i)=>
    [finish('橄榄叶 · '+i,c,i<3?.47:.73,veins,.00013),[]])
  function stem(points,r0,r1,steps=6,sides=6){
    const path=new T.CatmullRomCurve3(points)
    let axis=vec(1,0,0)
    const rings=Array.from({length:steps+1},(_,i)=>{
      const t=i/steps,c=path.getPoint(t),dir=path.getTangent(t)
      if(abs(axis.dot(dir))>.98)axis=vec(0,0,1)
      const b=vec().crossVectors(axis,dir).normalize()
      axis=vec().crossVectors(dir,b).normalize()
      // Woody stems swell at a graft and flare into the parent limb.
      const r=(r1+(r0-r1)*(1-t)**.86)*(1+.24*exp(-t*t*steps*13))
      return Array.from({length:sides},(_,j)=>{
        const a=turn*j/sides
        const radius=r*(1+.088*sin(3*a+8*t)+.056*cos(7*a-5*t)+.048*sin(18*t)+.036*cos(5*a+21*t))
        return c.clone().addScaledVector(axis,radius*cos(a)).addScaledVector(b,radius*sin(a)).toArray()
      })
    })
    bark.push(shell(rings,(x,y,z,u)=>[u,(y+.36*x-.24*z)*6]))
    return path
  }

  // Folded, lanceolate leaves with separate silver backs. The acute tip and
  // petiole share a vertex within each surface, leaving no zero-area triangles.
  function leaf(base,direction,l,roll,age){
    const dir=direction.normalize(),across=vec().crossVectors(up,dir).normalize().applyAxisAngle(dir,roll)
    const normal=vec().crossVectors(dir,across)
    // Older blades are darker, a little heavier, with a longer drooping tip.
    const width=l*(.080+.04*rand()),curve=.035+.195*rand()+.091*age
    const twist=(rand()-.5)*1.18,drift=(rand()-.5)*.17,arch=.026+.073*rand()
    const tone=Math.min(2,floor(rand()*1.75+(1-age)*1.12))
    for(const side of [1,-1]){
      const pos=[],coords=[],idx=[0,1,2,0,2,3]
      for(let i=0;i<=5;i++){
        const t=i/5,w=width*sin(PI*t)**.77*(.81+.43*t)
        const mid=base.clone().addScaledVector(dir,t*l)
          .addScaledVector(across,l*drift*sin(PI*t))
          .addScaledVector(normal,l*(arch*sin(PI*t)-curve*t*t)+side*.00015)
        for(const k of i===0||i===5?[0]:[-1,0,1]){
          pos.push(...mid.clone().addScaledVector(across,w*k*(1+k*drift))
            .addScaledVector(normal,w*(abs(k)*(.27+.07*age)+k*twist*t)).toArray())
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
    const v=polar(a,.067+.086*rand(),rise),end=root.clone().add(v)
    const bow=polar(a+PI/2,.044*(rand()-.5),.037*(rand()-.39))
    const twig=stem([root,root.clone().lerp(end,.52).add(bow),end],.00185,.00049,4,5)
    const phase=rand()*PI,count=4+floor(2.99*rand())
    for(let j=0;j<count;j++){
      const t=(j+.46+.28*rand())/count,s=twig.getPoint(t),d=twig.getTangent(t)
      const axis=vec().crossVectors(up,d).normalize().applyAxisAngle(d,phase+j*PI*.5+rand()*.41)
      for(const sign of [-1,1]){
        if(t<.5&&rand()<.087)continue
        const direction=d.clone().multiplyScalar(.18+t*.71+rand()*.45).addScaledVector(axis,sign)
        direction.y+=.11+.17*sin(a*11+sign*13+j*4)+.08*t
        leaf(s,direction,(.063+rand()*.044)*(1-.35*t*t),(rand()-.5)*1.8,1-t)
      }
    }
    leaf(end,twig.getTangent(1),.036+.026*rand(),rand()-.5,0)
  }
  function fan(path,t,a,r,h,n){
    const start=path.getPoint(t),finish=start.clone().add(polar(a,r,h))
    const tangent=path.getTangent(t)
    const drift=polar(a+PI/2,.035*(rand()-.5),.053*(rand()-.34))
    const branch=stem([start,start.clone().lerp(finish,.17).addScaledVector(tangent,.03),
      start.clone().lerp(finish,.63).add(drift),finish],.0048,.0012,10)
    for(let i=0;i<n;i++){
      const last=i===n-1
      const at=branch.getPoint(last?1:.22+.78*(i+.34*rand())/(n-1))
      spray(at,a+.27*sin(i*4+a*12)+(last?0:(i%2?1:-1)*(.55+rand())),.006+.145*rand())
    }
  }
  const trunk=stem([vec(.006,.397,0),vec(-.027,.491,.018),vec(-.056,.574,.028),
    vec(-.072,.637,.024),vec(-.053,.719,.009),vec(-.056,.793,.017),vec(-.084,.875,-.009),
    vec(-.038,.997,-.028),vec(-.005,1.107,-.036),vec(.048,1.224,.017),
    vec(.058,1.349,.025),vec(.114,1.501,.034),vec(.194,1.608,.008),
    vec(.218,1.699,-.012),vec(.27,1.782,-.04)],.022,.0043,62,16)
  for(let i=0;i<6;i++){
    const a=i*turn/6
    stem([polar(a,.07,.405),polar(a,.028,.425),trunk.getPoint(.031)],.009,.013,5,7)
  }
  const left=stem([trunk.getPoint(.278),vec(-.104,.826,.011),vec(-.191,.931,.039),
    vec(-.234,1.019,.009),vec(-.246,1.13,-.003),vec(-.308,1.235,-.031)],.011,.0032,23,10)
  const right=stem([trunk.getPoint(.16),vec(-.017,.683,-.012),vec(.041,.753,-.019),
    vec(.137,.807,-.003),vec(.197,.855,.034),vec(.247,.953,.058),
    vec(.324,1.02,.076),vec(.351,1.086,.106)],.0107,.003,25,10)
  // Keep windows of negative space between the low forks and the upper canopy.
  for(const [path,fans] of [
    [left,[[.29,3.74,.135,.067,3],[.46,3.31,.19,.062,5],[.62,2.55,.196,.075,5],
      [.75,5.31,.083,.098,3],[.89,4.82,.135,.056,3],[1,2.85,.057,.058,4]]],
    [right,[[.328,-.85,.139,.093,4],[.49,.085,.197,.044,4],[.68,-.87,.171,.07,5],
      [.80,2.29,.164,.057,4],[1,.095,.116,.055,4],[1,5.32,.092,.094,3]]],
    [trunk,[[.346,2.06,.106,.121,3],[.417,4.55,.201,.057,4],[.48,2.26,.143,.116,4],
      [.527,5.91,.154,.09,4],[.574,1.15,.189,.072,4],
      [.627,2.61,.187,.161,5],[.693,3.66,.252,.164,6],[.722,1.44,.185,.077,5],
      [.764,5.48,.18,.069,5],[.799,.165,.242,.082,5],[.838,2.79,.21,.073,6],
      [.872,4.13,.171,.107,5],[.909,.56,.168,.058,5],[.96,5.91,.123,.011,4],
      [1,2.16,.12,.109,6],[1,.66,.035,.068,4]]]
  ])for(const args of fans)fan(path,...args)
  const tree=piece('乌陶 · 油橄榄',
    [finish('窑变乌陶',0x79614b,.70,patina,.00175),[pot]],
    [finish('赤玉土',0x473423,.94,patina,.001),earth],
    [light,[halo]],[finish('橄榄木肌理',0x896e4e,.78,furrows,.001),bark],...foliage)
  // Keep the nursery height independent of the random new shoots. Scale the
  // tree alone around the soil line so the root collar stays buried.
  const scale=(2.01983-.412)/(new T.Box3().setFromObject(tree,true).max.y-.412)
  for(const mesh of tree.children.slice(3))
    mesh.geometry.translate(0,-.412,0).scale(1,scale,1).translate(0,.412,0)
  return tree
}
