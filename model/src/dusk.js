// Furniture origins are centred on their support. Profiles below are
// radius and height in millimetres, from the foot to the inside of the lip.
import * as T from 'three'
import {piece,wood,timber,linen,shell} from './alcove.js'
import {pattern} from './pattern.js'

const {PI,cos,sin}=Math
const finish=(name,color,roughness,metalness=0)=>new T.MeshStandardMaterial({name,color,roughness,metalness})
const bronze=finish('黑铜',0x4d3727,.34,.68)
const gold=finish('拉丝铜',0xbb8b59,.33,.64)
function turn(profile,n=48){
  const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r/1000,y/1000)),n)
  const m=profile.length,tri=[]
  // Only one triangle per sector at the axis.
  for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){
    const a=i*m+j,b=a+m
    if(profile[j][0])tri.push(a,b,a+1)
    if(profile[j+1][0])tri.push(b+1,a+1,b)
  }
  g.setIndex(tri)
  g.normalizeNormals()
  return g
}

// Two overlapping leaves with blind, finger-sized sockets. Maintain
// continuous horizontal grain around the bores and over the eased edges.
function slide(sign,z){
  const w=.183,h=.1565,r=.0025
  const outline=new T.Shape()
  outline.moveTo(-w+r,-h)
  outline.lineTo(w-r,-h).quadraticCurveTo(w,-h,w,-h+r)
  outline.lineTo(w,h-r).quadraticCurveTo(w,h,w-r,h)
  outline.lineTo(-w+r,h).quadraticCurveTo(-w,h,-w,h-r)
  outline.lineTo(-w,-h+r).quadraticCurveTo(-w,-h,-w+r,-h)
  const bore=new T.Path()
  bore.absarc(sign*.139,0,.0182,0,2*PI,true)
  outline.holes.push(bore)
  const face=new T.ExtrudeGeometry(outline,{depth:.015,curveSegments:18,
    bevelSegments:2,bevelSize:.0015,bevelThickness:.0015})
  face.translate(sign*.179,.293,z-.0165)
  const {position:p,uv}=face.attributes
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)+.29,(p.getY(i)+p.getZ(i))/.52)
  return face
}

export function createLowboard(){
  const boards=[
    timber(.780,.019,.375,0,.4605,0,.0025),
    timber(.780,.019,.375,0,.1255,0,.0025),
    timber(.742,.316,.012,0,.293,-.18,.0015)
  ]
  const legs=[],hardware=[],backs=[]
  for(const sign of [-1,1]){
    boards.push(timber(.019,.316,.375,sign*.3805,.293,0,.002))
    const z=sign<0?.182:.161
    const bore=g=>g.rotateX(PI/2).translate(sign*.318,.293,z)
    boards.push(slide(sign,z))
    // The rounded edge of the pull wraps into the opening.
    hardware.push(bore(turn([[16.9,-15.5],[16.9,-1],[17.5,-.6],[17.6,-.3],[17.35,0],
      [16.6,.25],[16,.09],[15.6,-.5],[15.5,-1.5],[15.5,-13],[15.1,-14],[14,-14.5],[0,-14.5]])))
    backs.push(bore(turn([[0,-17.7],[17.2,-17.7],[17.2,-15],[0,-15]])))
    for(const side of [-1,1]){
      const profile=levels=>shell(levels.map(([y,r])=>Array.from({length:24},(_,i)=>{
        const a=2*PI*i/24
        return [(sign*(342-.19*y)+r*cos(a))/1000,y/1000,(side*(142-.125*y)+r*sin(a))/1000]
      })),(x,y,z)=>[y+x,(x+z)*2.5])
      legs.push(profile([[3,12],[4,13],[14,13.6],[91,19],[99,19.8],[102,21],[105,23],[108,24]]))
      hardware.push(profile([[0,11],[1,11.8],[3.3,11.8],[107,11.8],[108,24],[110,25],[117,25]]))
    }
  }
  backs.push(timber(.741,.312,.01,0,.293,.13,.002))
  for(const y of [.136,.45])hardware.push(timber(.735,.002,.042,0,y,.161,.0006))
  const walnut=wood().clone()
  walnut.name='暖棕胡桃木'
  walnut.color.setHex(0xa97756)
  walnut.roughness=.31
  return piece('胡桃木移门矮柜',[walnut,boards.concat(legs)],[bronze,hardware],
    [finish('柜内深色衬板',0x271910,.65),backs])
}

// Satin opal glass. The cap goes from rolled lip to a shallow dome.
// The subtle brightness falloff follows the diffuser height, not camera angle.
let opal
export function createGlowLamp(){
  opal??=pattern('milkOpal',128,(u,v,noise)=>166+86*sin(PI*v)+2*sin(6*PI*u)+4*noise)
  function light(name,power){
    return new T.MeshStandardMaterial({name,map:opal,color:0xffeed7,roughness:.31,
      emissive:0xffc282,emissiveMap:opal,emissiveIntensity:power})
  }
  const cap=[[0,185],[30,185],[68,186],[98,187],[111,188],[120,190],
    [125,193],[128,197],[129.5,202],[130,208]]
  for(let i=1;i<=32;i++){
    const a=PI*i/64
    cap.push([i===32?0:130*cos(a),208+112*sin(a)])
  }
  const stem=turn([[0,3],[44,3],[49,3.5],[52,5],[55,7.5],[57,12],[58,19],
    [58,42],[58,74],[58,117],[57.7,133],[56,142],[53,149],[48,155],[41,159],
    [33,161],[29,163],[27,166],[26,169],[26,175],[27,177],[0,177]],72)
  return piece('暖白玻璃蘑菇灯',[light('乳白灯身',.88),[stem]],[light('乳白灯罩',1.32),[turn(cap,88)]],
    [gold,[turn([[0,176],[27,176],[28,177],[28,179],[27,180],[25,181],[25,185],[29,186],[0,186]])]],
    [bronze,[turn([[0,0],[43,0],[47,1],[47,3.5],[0,3.5]])]])
}

export function createWineTable(){
  const profile=[[0,4],[112,4],[122,5],[129,7],[134,10],[137,14],[139,19],[139.5,25],
    [139,32],[137,41],[132,55],[122,79],[112,104],[103,131],[96,159],[91,187],
    [88,214],[87,241],[87.5,261],[89,281],[92,302],[97,323],[104,344],[113,365],
    [125,386],[137,404],[143,415],[147,424],[149,432],[150,439],[149.7,448],
    [149.2,454],[148,457],[146,459],[143,460],[138,460],[130,460],[93,460],[46,460],[0,460]]
  const glaze=finish('绛红漆',0x801e21,.17,.085)
  return piece('绛红鼓形边几',[glaze,[turn(profile,96)]],
    [bronze,[turn([[0,0],[113,0],[116,1],[117,5],[115,6],[0,6]],64)]])
}

export function createBookStack(){
  const binding=[],paper=[],gilt=[]
  function volume(name,color,w,d,h,x,z,y,a){
    const place=g=>g.rotateY(a).translate(x,y,z)
    const covers=[0,h-.0026].map(bottom=>place(timber(w,.0026,d,0,bottom+.0013,0,.0009)))
    covers.push(place(timber(w,h,.007,0,h/2,d/2-.003,.0034)))
    binding.push([linen(name,color),covers])
    // The signatures are very slightly uneven along the fore-edge.
    for(let i=0;i<5;i++){
      const rise=(h-.0052)/5
      paper.push(place(timber(w-.005+sin(4*i)*.00055,rise,d-.008,0,.0026+(i+.5)*rise,-.001,.00028)))
    }
    for(const pos of [-w*.416,-w*.397,w*.42]){
      gilt.push(place(timber(.00115,h-.006,.0006,pos,h/2,d/2+.0005,.00018)))
    }
    gilt.push(place(new T.RingGeometry(.003,.004,24).translate(w*.327,h/2,d/2+.00068)))
  }
  volume('米麻书衣',0xe2cfaa,.26,.179,.033,0,-.0005,0,0)
  volume('灰褐书衣',0x9c8b71,.226,.155,.029,-.009,.001,.033,-.095)
  const bowl=turn([[0,0],[27,0],[28,1],[28,2],[27,3],[31,4],[39,6],[47,9],
    [55,13],[61,17],[66,21],[69,25],[71,29],[71.5,31],[71.3,31.8],[70,32],
    [69.4,31.8],[68.8,30],[67,26],[64,22],[59,18],[52,14],[45,11],[36,8.5],
    [28,7],[14,6],[0,6]],72).translate(-.015,.062,.012)
  return piece('麻布书与黄铜小碟',...binding,[finish('象牙色书口',0xf1e1c4,.83),paper],
    [gold,gilt],[finish('古黄铜小碟',0xa77944,.32,.73),[bowl]])
}

export function createWater(){
  // A heavy base, double wall, rolled lip and slightly raised meniscus.
  const glass=finish('透明杯壁',0xe2ebef,.08,.13)
  const water=finish('清水',0xcde1df,.065,.19)
  for(const m of [glass,water]){
    m.transparent=true
    m.opacity=m===glass?.28:.21
    m.depthWrite=false
    m.side=T.DoubleSide
  }
  const body=turn([[0,6.8],[26,6.8],[29,6.5],[30,6.1],[31.7,6.1],[32.6,6.5],[33,8],
    [33.3,13],[33.8,28],[36.6,108],[36.6,109.5],[36.1,110],[35.5,110],[35.1,109.6],
    [35,108],[31.7,27],[31,21],[29.6,19],[27,18],[0,18]],64)
  const contents=turn([[0,18.2],[26,18.2],[29,19],[30.7,21],[31.5,27],[33.15,70],
    [33.15,71.5],[32.6,71.2],[31,70.5],[28,70.3],[0,70.3]],64)
  const pad=turn([[0,0],[45,0],[47,1],[47.5,2],[47.5,5.7],[47,6.6],[45,7.3],
    [43.5,7.3],[42,6],[0,6]],56)
  const trim=turn([[46.8,2],[47.7,2],[47.7,2.75],[46.8,2.75]],56)
  const g=piece('皮垫与清水杯',[finish('鞍革杯垫',0x713720,.49),[pad]],[gold,[trim]],
    [water,[contents]],[glass,[body]])
  // Draw the water under the clear rim even for a low viewing angle.
  g.children.at(-2).renderOrder=2
  g.children.at(-1).renderOrder=3
  return g
}
