import * as T from 'three'
import {piece} from './alcove.js'

// Turned sections run from the underside over the outer edge. Dimensions
// are in millimetres, with the floor or the base of the glass as datum.
function turn(profile,n=48){
  const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(.001*r,.001*y)),n)
  g.normalizeNormals()
  return g
}

// A thin spun shell with a rolled edge. Each reflector returns all the
// way to its own neck, so the undersides read correctly from the sofa.
function reflector(neck,radius,lip,rise){
  const section=[]
  for(let i=0;i<=10;i++){
    const t=i/10
    section.push([neck+(radius-2-neck)*t,lip+rise*(1-t**1.57)])
  }
  return turn([...section,[radius-.7,lip+.1],[radius,lip+1.2],
    [radius-.15,lip+2.6],[radius-1,lip+3.6],
    ...section.map(([r,y])=>[r,y+4]).reverse(),section[0]],88)
}

export function createArc(){
  const brass=new T.MeshStandardMaterial({name:'仿古黄铜弯管',color:0xc7995f,metalness:.64,roughness:.27})
  const bronze=new T.MeshStandardMaterial({name:'抛光深古铜',color:0x46362e,metalness:.53,roughness:.24})
  const ivory=new T.MeshStandardMaterial({name:'象牙白烤漆',color:0xfff3dc,roughness:.36,
    emissive:0xffcf8b,emissiveIntensity:.21})
  const opal=new T.MeshStandardMaterial({name:'磨砂乳白玻璃',color:0xfff7eb,roughness:.55,
    emissive:0xffd69d,emissiveIntensity:1.34})

  const foot=turn([[0,0],[114,0],[118,1],[118,5],[130,5],[133,6],[134.5,8],
    [135,11],[135,15],[134.4,17],[133,18.5],[131,19.2],[110,22],[76,25],
    [40,27],[22,27],[0,27]],72)
  const mount=turn([[0,26],[31,26],[31,28],[30,29],[22,31],[17,34],
    [14,39],[12,48],[11,63],[11,67],[10,68],[0,68]])
  const sleeve=turn([[0,66],[10,66],[10.5,68],[10.5,72],[9.5,73],
    [9.5,76],[10,77],[10,79],[9,80],[0,80]],32)

  // A half circle in a vertical plane. Its two tangent ends sit inside
  // the ferrule on the upright and the socket above the reflectors.
  const x=-.43,z=.20,r=Math.hypot(x,z)/2,tube=.0075
  const bendY=1.79-r-tube
  const bow=new T.TorusGeometry(r,tube,18,72,Math.PI)
    .rotateY(Math.atan2(z,-x)).translate(x/2,bendY,z/2)
  const pole=turn([[0,78],[8.5,78],...Array.from({length:30},(_,i)=>[8.5,80+29*i]),
    [8.5,946],[10,947],[10,950],[0,950]],24)
  const joint=turn([[0,949],[10.4,949],[11,950],[11,976],
    [10.5,977],[9,977],[9,982],[0,982]],32)
  const extension=turn([[0,980],[10,980],[10,984],[7.5,985],
    ...Array.from({length:18},(_,i)=>[7.5,1000+i*31]),
    [7.5,1535],[9,1536],[9,1548],[8.4,1549],[0,1549]],24)

  const head=g=>g.translate(x,1.31,z)
  const crown=head(turn([[0,186],[48,186],[49,188],[49,190],[48,191],
    [39,193],[32,196],[27,200],[24,205],[22,212],[22,217],[21,218],
    [12,218],[11,219],[11,222],[10,223],[10,238],[9,239],[0,239]],56))
  const diffuser=head(turn([[0,0],[18,1],[34,4],[46,9],[56,16],[63,25],
    [67,36],[68,49],[66,62],[61,78],[56,99],[54,127],[51,148],
    [45,163],[35,173],[31,180],[31,186],[0,186]],72))
  const skirts=[head(reflector(28,220,124,59)),head(reflector(50,146,72,57)),
    head(reflector(55,104,27,51))]
  return piece('弧形黄铜阅读灯',[bronze,[foot,sleeve,joint]],
    [brass,[mount,pole,extension,bow,crown]],[ivory,skirts],[opal,[diffuser]])
}
