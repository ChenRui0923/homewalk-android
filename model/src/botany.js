// All dimensions in metres. A plant is a single movable group, batched by finish.
import * as T from 'three'
import {piece,shell} from './alcove.js'
import {pattern} from './pattern.js'

const {sin,cos,PI,pow,abs,exp}=Math, tau=2*PI
const V=(...a)=>new T.Vector3(...a)
const radial=(a,r,h)=>V(cos(a)*r,h,sin(a)*r)
const finish=(name,color,map,roughness=.79)=>new T.MeshStandardMaterial({
  name,color,roughness,...(map?{map,bumpMap:map,bumpScale:.00055}:{})
})

let clay,veins
function nursery(seed,bark,colors) {
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  clay ??= pattern('stoneware',128,(u,v,n)=>
    220+sin(v*tau*15+sin(u*tau)*.45)*6+n*47-(n<-.48?85:0))
  veins ??= pattern('leafVeins',128,(u,v,n)=>{
    const d=abs(v-.5), rib=sin(PI*8*(u-.22*d-.35*d*d))
    return 183+13*sin(u*tau)*cos(v*tau)+n*18+26*exp(-rib*rib*63)+68*exp(-d*d*3800)-25*d
  })
  const wood=[], tones=colors.map((color,i)=>[finish('叶片 · '+seed+'-'+i,color,veins,.54),[]])

  // Carry the cross-section down the stem so bends don't flip thin twigs.
  function stem(points,r0,r1,segments=6,sides=6) {
    const curve=new T.CatmullRomCurve3(points)
    let axis=V(1,0,0)
    const rings=Array.from({length:segments+1},(_,i)=>{
      const t=i/segments, p=curve.getPoint(t), tangent=curve.getTangent(t)
      if(abs(axis.dot(tangent))>.99) axis=V(0,0,1)
      const b=V().crossVectors(axis,tangent).normalize()
      axis=V().crossVectors(tangent,b).normalize()
      const r=r1+(r0-r1)*pow(1-t,.86)
      return Array.from({length:sides},(_,j)=>{
        const a=j*tau/sides
        return p.clone().addScaledVector(axis,r*cos(a)).addScaledVector(b,r*sin(a)).toArray()
      })
    })
    wood.push(shell(rings,(x,y,z)=>[(x+z)*22,y*7]))
    return curve
  }

  // Paired surfaces with a folded midrib, rolled edges, and a drooping tip.
  function leaf(base,direction,length,width,bend,roll,tone) {
    const d=direction.clone().normalize()
    const cross=V().crossVectors(V(0,1,0),d).normalize().applyAxisAngle(d,roll)
    const normal=V().crossVectors(d,cross)
    const g=new T.BufferGeometry(), vertices=[], coords=[], faces=[]
    const twist=rand()-.5
    for(const side of [1,-1])for(let j=0;j<=7;j++) {
      const t=j/7, w=width*(.008+.492*pow(sin(PI*t),.72))
      const center=base.clone().addScaledVector(d,length*t)
        .addScaledVector(normal,length*(.043*sin(PI*t)-bend*t*t)+side*length*.002)
      for(const k of [-1,0,1]) {
        const v=center.clone().addScaledVector(cross,w*k)
          .addScaledVector(normal,w*(.28*abs(k)+twist*t*k))
        vertices.push(...v.toArray())
        coords.push(t,.5+.49*k)
      }
    }
    for(let j=0;j<21;j+=3)for(const i of [j,j+1]) {
      const b=i+24
      faces.push(i,i+3,i+1,i+1,i+3,i+4,b,b+1,b+3,b+1,b+4,b+3)
    }
    const rim=[0,3,6,9,12,15,18,21,22,23,20,17,14,11,8,5,2,1]
    rim.forEach((a,i)=>{
      const b=rim[(i+1)%rim.length]
      faces.push(a,b+24,b,a,a+24,b+24)
    })
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
    g.setIndex(faces)
    g.computeVertexNormals()
    tones[tone][1].push(g)
  }

  function vessel(name,color,rings,soilR,soilY) {
    const pot=shell(rings.map(([r,y])=>Array.from({length:52},(_,i)=>
      radial(i*tau/52,r,y).toArray())),(x,y,z)=>[(x-z)*13,y*13])
    const earth=new T.CylinderGeometry(soilR,soilR*.99,.009,48).translate(0,soilY-.0045,0)
    return piece(name,[finish('窑烧陶 · '+name,color,clay),[pot]],
      [finish('植土',0x36281e,clay),[earth]],[finish('枝干 · '+name,bark,clay),wood],...tones)
  }
  return {rand,stem,leaf,vessel}
}

export function createTree() {
  const {rand,stem,leaf,vessel}=nursery(835,0x705444,[0x3c5834,0x547342,0x728947,0x8b9d55])
  const trunk=stem([V(.012,.249,0),V(-.038,.445,-.012),V(-.023,.634,.01),V(.053,.94,-.025),
    V(.063,1.14,-.042),V(.008,1.35,.01),V(.06,1.53,.025)],.021,.004,26,10)
  // Staggered fans of branches leave sky between the clusters.
  const fans=[
    [.27,-.31,.91,.07,4],[.37,.28,1.07,.19,4],[.48,-.11,1.16,-.28,3],
    [.56,.302,1.34,-.06,4],[.66,-.265,1.38,.046,5],[.74,-.05,1.42,.255,3],
    [.84,.103,1.52,-.223,3],[.91,.158,1.584,.06,3],[1,-.1,1.59,.03,3]
  ]
  for(const [start,x,y,z,n] of fans) {
    const p=trunk.getPoint(start), q=V(x,y,z), angle=Math.atan2(z-p.z,x-p.x)
    const branch=stem([p,p.clone().lerp(q,.43).add(radial(angle,-.055,.035)),
      p.clone().lerp(q,.73).add(radial(angle+PI/2,.027,0)),q],.008-.004*start,.0018,9)
    for(let k=0;k<n;k++) {
      const a=angle+(k%2?1:-1)*(.78+rand()*.79), root=branch.getPoint(.38+.62*k/(n-1))
      const end=root.clone().add(radial(a,.057+rand()*.065,.035+.048*rand()))
      const twig=stem([root,root.clone().lerp(end,.45).add(V(0,.016,0)),end],.0027,.0007,4)
      for(let i=0;i<8;i++) {
        const t=.08+.13*i, az=a+i*2.4+rand()*.45
        const len=(.093+rand()*.057)*(1-.33*t*t)
        const origin=twig.getPoint(t), tip=origin.clone().add(radial(az,.014,.007))
        stem([origin,tip],.0009,.0006,1,4)
        leaf(tip,radial(az,1,t*.74+rand()*.75-.45),len,len*(.42+rand()*.18),
          .15+rand()*.37,(rand()-.5)*1.36,Math.min(3,Math.floor(rand()*2.7+t)))
      }
    }
  }
  return vessel('砂陶 · 细叶榕',0xdbc6aa,[
    [.097,0],[.101,.003],[.101,.017],[.127,.02],[.136,.025],[.14,.037],
    [.149,.094],[.158,.21],[.16,.287],[.159,.296],[.156,.3],[.148,.3],[.144,.297],[.142,.251]
  ],.143,.267)
}

export function createBranches() {
  const {rand,stem,leaf,vessel}=nursery(381,0x635038,[0x526038,0x778045,0xa29d57])
  for(const [a,r,h,n] of [[3.31,.144,.473,9],[.41,.175,.335,7],[1.86,.093,.377,6],[5.34,.08,.43,6]]) {
    const sprig=stem([V(0,.148,0),radial(a,.009,.211),radial(a-.27,r*.39,.2+(h-.2)*.68),
      radial(a,r,h)],.0022,.00055,11)
    for(let j=0;j<n;j++) {
      const t=.46+j*.54/(n-1), b=a+(j%2?-1:1)*(.78+rand())
      const base=sprig.getPoint(t), tip=base.clone().add(radial(b,.018,.013))
      stem([base,tip],.00079,.0005,1,4)
      leaf(tip,radial(b,.95,.21+rand()),.038+rand()*.026,.019,.22,rand()-.5,Math.floor(rand()*3))
    }
  }
  return vessel('铁釉 · 折枝瓶',0x95513a,[
    [.038,0],[.041,.003],[.041,.01],[.052,.017],[.064,.034],[.069,.055],
    [.069,.072],[.065,.087],[.055,.102],[.037,.116],[.027,.128],[.024,.14],
    [.024,.18],[.028,.185],[.028,.19],[.021,.19],[.019,.185],[.019,.145]
  ],.019,.152)
}

export function createFern() {
  const {rand,stem,leaf,vessel}=nursery(738,0x607335,[0x38542d,0x598238,0x839843,0x9fa951])
  for(let j=0;j<13;j++) {
    const angle=2.4*j, inner=j/13, radius=.172-.131*inner+.027*rand()
    const height=.148+inner*.168+.04*rand()
    const frond=stem([radial(angle,.016,.089),radial(angle-.14,radius*.31,.17+.09*inner),
      radial(angle+.1,radius*.69,height+.043*(1-inner)),radial(angle,radius,height)],.00165,.0004,11)
    for(let i=0;i<12;i++)for(const s of [-1,1]) {
      const t=.206+.066*i+s*.011
      const v=frond.getTangent(t).multiplyScalar(.54+t*t).add(radial(angle+s*PI/2,1,rand()*.32))
      const length=(.047+.012*rand())*(1-.74*t*t)
      leaf(frond.getPoint(t),v,length,length*.31,.23,s*(.26+rand()*.45),
        Math.floor(2.34*rand()+inner+t*.58))
    }
    leaf(frond.getPoint(1),frond.getTangent(1),.024,.009,.12,.1,2)
  }
  return vessel('茶褐高足盆 · 蕨',0x744431,[
    [.04,0],[.043,.003],[.043,.008],[.033,.012],[.028,.023],[.03,.027],
    [.052,.036],[.064,.05],[.071,.071],[.073,.099],[.073,.107],[.071,.11],
    [.066,.11],[.064,.107],[.064,.084]
  ],.0645,.097)
}
