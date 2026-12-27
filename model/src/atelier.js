// Small pieces for the sofa. The turned profiles and inlay sections are
// dimensioned in millimetres. The assembled furniture is in metres, +Y up.
import * as T from 'three'
import {piece, shell, timber, wood} from './alcove.js'
import {pattern} from './pattern.js'

const {PI, sin, cos, min, max, floor, exp, abs, hypot} = Math
const tau=2*PI
const finish=(name,color,roughness,metalness=0)=>new T.MeshStandardMaterial({name,color,roughness,metalness})
const brass=finish('旧黄铜',0xd3a368,.29,.68)
const ring=(n,point)=>Array.from({length:n},(_,i)=>point(tau*i/n))
function turn(profile,n=48){
  const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*.001,y*.001)),n)
  // A latitude that ends on the axis needs a fan, not two faces per quad.
  if(profile[0][0]===0||profile.at(-1)[0]===0){
    const indices=[],m=profile.length
    for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){
      const a=i*m+j,b=a+m
      if(profile[j][0])indices.push(a,b,a+1)
      if(profile[j+1][0])indices.push(b+1,a+1,b)
    }
    g.setIndex(indices)
  }
  g.normalizeNormals()
  return g
}

// Sweep a closed section around the rounded rectangle. The same centreline
// bend carries a 20 mm veneer carcass and the fine metal stringing. The UV
// distance follows the grain all the way around each waterfall corner.
function waterfall(section){
  const path=[],points=[],coords=[],indices=[]
  for(let c=0;c<4;c++){
    const x=c===0||c===3?108:-108,y=c<2?533:136
    for(let i=0;i<=9;i++)path.push([x,y,(c+i/9)*PI/2])
    const steps=c%2?8:5
    for(let i=1;i<steps;i++){
      const t=1-2*i/steps
      path.push([c%2?x:x*t,c%2?334.5+(y-334.5)*t:y,(c+1)*PI/2])
    }
  }
  const n=path.length,m=section.length
  let u=0
  for(let i=0;i<=n;i++){
    const [x,y,a]=path[i%n]
    if(i){
      const [px,py,b]=path[i-1]
      u+=hypot(x-px,y-py)+42*(i===n?tau-b:a-b)
    }
    for(let j=0;j<m;j++){
      const [inset,z]=section[j],r=42-inset
      points.push((x+r*cos(a))*.001,(y+r*sin(a))*.001,z*.001)
      coords.push(u*.001,(z+inset)/455)
      if(i<n){
        const p=i*m+j,q=i*m+(j+1)%m
        indices.push(p,p+m,q,q,p+m,q+m)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const normal=g.attributes.normal
  for(let j=0;j<m;j++){
    const v=new T.Vector3().fromBufferAttribute(normal,j)
    v.add(new T.Vector3().fromBufferAttribute(normal,n*m+j)).normalize()
    normal.setXYZ(j,v.x,v.y,v.z)
    normal.setXYZ(n*m+j,v.x,v.y,v.z)
  }
  return g
}

function folios(metal){
  const sheets=[],covers=[]
  let bottom=.39
  function book(label,color,w,h,d,x,z,a){
    const put=g=>g.rotateY(a).translate(x,bottom,z)
    covers.push([finish(label,color,.71),[
      put(timber(w,.002,d,0,.001,0,.0008)),
      put(timber(w,.002,d,0,h-.001,0,.0008)),
      put(timber(w,h-.0002,.006,0,h/2,d/2-.001,.0028))
    ]])
    sheets.push(put(timber(w-.005,h-.004,d-.007,0,h/2,0,.001)))
    for(const offset of [.016,.019,w-.018]){
      metal.push(put(new T.BoxGeometry(.001,h-.005,.00036).translate(offset-w/2,h/2,d/2+.002)))
    }
    metal.push(put(new T.RingGeometry(.003,.0047,20).translate(w/2-.035,h/2,d/2+.00225)))
    bottom+=h
  }
  book('孔雀蓝书衣',0x356263,.232,.031,.175,.002,.095,.026)
  book('赭石书衣',0xbf593c,.211,.024,.143,-.009,.115,-.059)
  book('米色书衣',0xe6cda5,.189,.028,.157,-.018,.099,.057)
  return [...covers,[finish('毛边书口',0xecdabc,.88),sheets]]
}

export function createCabinet(){
  const frame=[waterfall([
    [0,-196],[0,-145],[0,-90],[0,-30],[0,30],[0,90],[0,145],[0,194],
    [.5,196],[2,197.5],[4,198],[16,198],[18,197.5],[19.5,196],
    [20,194],[20,147],[20,90],[20,30],[20,-30],[20,-90],[20,-145],[20,-196],
    [19,-199],[16,-200],[4,-200],[1,-199]
  ]),timber(.264,.448,.014,0,.3345,-.19,.006),
    timber(.262,.018,.378,0,.381,.006,.0035)]
  const metal=[waterfall([[8.5,197],[8.5,198.7],[9,199.6],[10,200],[11,199.6],[11.5,198.7],[11.5,197]])]
  const reeds=[],legs=[],dark=[]
  for(const x of [-1,1])for(const z of [-1,1]){
    const leg=profile=>shell(profile.map(([y,r])=>ring(20,a=>[
      .001*(x*(119-.13*y)+r*cos(a)),.001*y,.001*(z*(162-.1*y)+r*sin(a))
    ])),(x,y,z)=>[y+.14,(x+z)/.37])
    legs.push(leg([[20,10.3],[38,11.6],[83,16],[89,17],[96,17]]))
    metal.push(leg([[0,8],[1,9.5],[3,9.8],[23,11.6],[25,11.3],[25.4,10]]),
      leg([[85,16.4],[86,17.2],[91,18],[94,19]]))
  }
  for(const y of [.179,.307]){
    dark.push(timber(.255,.124,.018,0,y,.159,.004))
    for(let i=0;i<16;i++){
      const x=(i-7.5)*.0158
      reeds.push(shell([[-.0618,.78],[-.061,.97],[-.059,1],[0,1],[.059,1],[.061,.97],[.0618,.78]]
        .map(([v,k])=>ring(12,a=>[x+.00751*k*cos(a),y+v,.17+.007*k*sin(a)])),
        (u,v,w)=>[v+i*.066,(u+w*.4)/.39]))
    }
    // The flared escutcheon, neck and dished pull are one brass casting.
    metal.push(turn([[0,171],[14,171],[15,177],[14,179],[10,180],[6,182],
      [5,184],[5,189],[7,191],[14,193],[15,194],[15,197],[14,199],[12,200],
      [10,200],[8,199],[5,198],[0,198]],32).rotateX(PI/2).translate(0,y,0))
  }
  const walnut=wood().clone(),tambour=wood().clone()
  walnut.name='烟熏胡桃弯板'
  walnut.color.setHex(0x926148)
  walnut.roughness=.26
  tambour.name='胡桃木圆条'
  tambour.color.setHex(0xaa7456)
  tambour.roughness=.29
  const books=folios(metal)
  return piece('烟熏胡桃木卷门柜',[walnut,frame],[tambour,reeds],
    [finish('黑檀木脚',0x39221d,.29),legs],[finish('深棕衬板',0x2a1813,.52),dark],
    [brass,metal],...books)
}

// A cased glass surface with a warm white inner layer and a thicker amber
// lip. The optical ribs follow the twist of the blown glass. Tangent normals
// are continuous across the UV seam.
let murano,breccia
const flute=(a,v)=>20*(a+.72*(v-.18))
function amberGlass(){
  if(murano)return murano
  const map=pattern('murano',256,()=>255)
  const {data,width:n}=map.image
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const a=tau*(i+.5)/n,v=(j+.5)/n
    const t=flute(a,v)
    const ripple=.09*cos(t)+.065*sin(t)+.022*sin(2*t)+.034*sin(4*a-3*v)
    const w=v+.004*sin(a+1.6)+.003*sin(3*a+v)
    const streak=.024*cos(308*w+sin(w*36))+.03*cos(97*w+sin(w*23))
    const light=.18+.77*exp(-((v-.55)**2)*8)+.38*exp(-((v-.123)**2)*1350)
    const intensity=min(1,light*(1+ripple+streak))
    const k=4*(j*n+i)
    data[k]=255*intensity
    data[k+1]=255*intensity*(.34+.66*intensity)
    data[k+2]=255*intensity**3
  }
  murano=new T.MeshStandardMaterial({name:'琥珀夹层玻璃',color:0xf36a16,roughness:.146,
    map,emissive:0xff962d,emissiveMap:map,emissiveIntensity:1.19})
  return murano
}

function blown(profile,n){
  const g=turn(profile,n),{position:p,normal,uv}=g.attributes
  const m=profile.length
  for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
    const k=i*m+j,[r,y,v]=profile[j],a=i*tau/n
    const radius=.001*r*(1+.0075*(cos(flute(a,v))-1))
    p.setXYZ(k,radius*sin(a),.001*y,radius*cos(a))
    uv.setXY(k,i/n,v)
  }
  g.computeVertexNormals()
  for(let j=0;j<m;j++){
    const v=new T.Vector3().fromBufferAttribute(normal,j)
    v.add(new T.Vector3().fromBufferAttribute(normal,n*m+j)).normalize()
    normal.setXYZ(j,v.x,v.y,v.z)
    normal.setXYZ(n*m+j,v.x,v.y,v.z)
  }
  return g
}

export function createMushroom(){
  const foot=turn([[0,0],[63,0],[70,1],[72,2],[73,4],[73,8],[72,10],[68,12],[0,12]],64)
  const neck=turn([[0,143],[31,143],[34,146],[34,151],[33,153],[31,154],[26,155],
    [25,157],[25,161],[28,162],[28,166],[24,167],[22,170],[22,188],
    [24,191],[29,193],[40,195],[44,198],[44,204],[0,204]])
  const stem=blown([[50,11,.03],[58,12,.05],[63,15,.07],[66,21,.1],[67,28,.14],
    [66,36,.2],[63,44,.26],[58,53,.32],[51,63,.38],[44,74,.45],[38,85,.52],
    [33,97,.59],[30,109,.66],[29,119,.73],[29,128,.8],[30,136,.86],[32,142,.91],
    [31,146,.97]],120)
  const profile=[[107,201,.021],[112,193,.04],[118,189,.06],[124,188,.08],
    [129,189,.1],[132,192,.12],[134,196,.15],[135,201,.18]]
  for(let i=1;i<=29;i++){
    const a=i*PI/60
    profile.push([135*cos(a),201+119*sin(a),.18+.8*i/30])
  }
  const cap=turn([[0,317],[13,317],[13,318],[12,319],[8,320],[0,320]],36)
  const opal=finish('奶油白内罩',0xffdba7,.38)
  opal.emissive.setHex(0xffba69)
  opal.emissiveIntensity=1.3
  const diffuser=turn([[0,201],[36,201],[68,202],[98,203],[104,202],
    [111,196],[116,192],[120,192],[122,195],[125,209],[0,209]],96)
  return piece('琥珀旋纹蘑菇灯',[brass,[foot,neck,cap]],
    [amberGlass(),[stem,blown(profile,160)]],[opal,[diffuser]])
}

// Deterministic value noise for the swirls of iron oxide and finer elongated
// cavities. The texture is one continuous cut of stone, not a repeating tile.
function field(x,y){
  const hash=(i,j)=>{
    let h=Math.imul(i,374761393)+Math.imul(j,668265263)
    h=Math.imul(h^(h>>>13),1274126177)
    return ((h^(h>>>16))>>>0)/4294967296
  }
  const i=floor(x),j=floor(y)
  let a=x-i,b=y-j
  a*=a*(3-2*a)
  b*=b*(3-2*b)
  return (1-b)*((1-a)*hash(i,j)+a*hash(i+1,j))+b*((1-a)*hash(i,j+1)+a*hash(i+1,j+1))
}

function limestone(){
  if(breccia)return breccia
  const map=pattern('breccia',512,(_u,_v,noise)=>128+noise*255)
  const {data,width:n}=map.image
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=4*(j*n+i),u=i/n,v=j/n
    const x=u+.24*v,y=v-.24*u
    const w=y+.153*field(x*3+5,y*3)+.058*field(x*7,y*10)+.022*field(x*20,y*30)+.008*field(x*70,y*90)
    const vein=abs(sin(14*w+1.5*field(x*4,w*6)))
    const pool=field(6*x,14*w)
    const shadow=.34*exp(-vein*vein*82)+.15*exp(-vein*vein*7)
    const calcite=.18*exp(-((vein-.158)**2)*560)
    const strata=.11*field(x*16,w*76)+.07*field(x*33,w*167)+.1*pool
    const pores=max(0,field(x*110,y*218)-.72)*1.9*(.46+pool)
    const pits=max(0,field(x*64,y*107)-.8)*max(0,pool-.27)*3
    const mineral=shadow*(.53+pool)+strata+pores+pits-calcite+(data[k]/255-.5)*.08
    data[k]=min(255,max(41,253-194*mineral))
    data[k+1]=min(255,max(30,249-229*mineral))
    data[k+2]=min(255,max(23,246-254*mineral))
  }
  return breccia=map
}

export function travertine(){
  return new T.MeshStandardMaterial({name:'奶油洞石',color:0xf4dfc4,map:limestone(),roughness:.29})
}

export function createSideTable(){
  const disk=turn([[0,0],[103,0],[113,1],[115,3],[115,12],[114,14],[111,15],[0,15]],80)
  const collar=turn([[0,242],[46,242],[47,243],[47,247],[46,249],[0,249]],64)
  const mount=turn([[0,456],[130,456],[132,458],[132,463],[131,464],[0,464]],80)
  // An elongated lower gourd and a shorter, reverse-curved shoulder.
  const lower=turn([[0,13],[108,13],[117,16],[123,21],[129,29],[134,40],
    [137,52],[138,65],[137,78],[134,92],[129,105],[122,119],[113,133],
    [101,147],[88,161],[77,174],[67,187],[59,200],[53,212],[49,224],
    [47,233],[46,241],[45,244],[0,244]],96)
  const upper=turn([[0,248],[45,248],[46,251],[48,258],[52,266],[59,275],
    [70,285],[85,296],[97,306],[105,315],[109,323],[110,330],
    [109,337],[106,344],[100,351],[91,358],[78,366],[68,373],[60,381],
    [55,388],[53,396],[54,403],[58,411],[66,419],[77,427],[94,436],
    [115,444],[134,450],[139,453],[140,455],[139,457],[136,458],[0,458]],96)
  // Project the upper surface radially over the eased rim to keep every
  // vein connected across the polished edge.
  const stone=shell([[464,160],[464,184],[465,190],[467,194],[470,197],
    [474,199],[478,200],[491,200],[495,199],[498,196],[499.5,193],
    [500,189],[500,156],[500,121],[500,80],[500,41]].map(([y,r])=>
      ring(96,a=>[.001*r*cos(a),.001*y,.001*r*sin(a)])),(x,y,z)=>{
        const scale=(1+(.5-y)/.2)/.5
        return [.5+x*scale,.5+z*scale]
      })
  return piece('酒红漆洞石边几',[finish('牛血红亮漆',0x86242a,.155,.055),[lower,upper]],
    [brass,[disk,collar,mount]],[travertine(),[stone]])
}
