import * as T from 'three'

// Fabric maps store linear thread colours. Their UVs cover the whole panel,
// including the edges turned under the piping. The reverse uses the same cut.
const {sin, cos, abs, min, max, sqrt, exp, PI} = Math
const tau = 2*PI
const bell = x => exp(-x*x)
const V = (x,y,z) => new T.Vector3(x,y,z)
const maps = new Map()

function fabric(name,w,h,sample){
  if(maps.has(name))return maps.get(name)
  const pixels = new Uint8Array(w*h*4)
  let state=8831
  const noise=()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296-.5
  }
  // Each strand varies along its length. Crosswise changes in the dye lot
  // leave faint bands even when individual threads disappear at a distance.
  const warp=Array.from({length:w},noise)
  for(let j=0;j<h;j++){
    const v=(j+.5)/h
    const weft=noise()*.09+.023*sin(56*v+sin(9*v))+.018*cos(171*v)
    for(let i=0;i<w;i++){
      const u=(i+.5)/w,k=4*(i+j*w)
      const speck=noise()
      const dye=sample(u+.0013*sin(35*v)+.0011*speck,v+.0016*sin(23*u)+.0006*speck)
      const grain=1+weft+.12*warp[i]+speck*.24+.075*sin(2.13*i+.28*sin(j))*cos(2.31*j)
      for(let c=0;c<3;c++)pixels[k+c]=min(255,Math.round(dye[c]*grain))
      pixels[k+3]=255
    }
  }
  const map=new T.DataTexture(pixels,w,h)
  map.name=name
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=8
  map.needsUpdate=true
  maps.set(name,map)
  return map
}
const ivory=[224,214,194], oat=[185,163,136], camel=[129,84,49],
      rust=[100,31,16], charcoal=[22,21,19], sage=[61,64,36], flax=[201,181,151]
function wool(name,color,map=null,roughness=.88){
  return new T.MeshStandardMaterial({name,color,map,roughness})
}
function group(name){
  const g=new T.Group()
  g.name=name
  return g
}
function add(root,name,geometry,material){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  return mesh
}

// Combine disjoint fabric panels or tassels into a single draw per finish.
export function cloth(){
  const positions=[],uv=[],indices=[]
  return {
    panel(w,h,point,flip=false){
      for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
        const a=positions.length/3,b=a-w-1,u=i/w,v=j/h
        const p=point(u,v)
        positions.push(p.x,p.y,p.z)
        uv.push(u,v)
        if(i&&j){
          if(flip)indices.push(b-1,a-1,b,b,a-1,a)
          else indices.push(b-1,b,a-1,b,a,a-1)
        }
      }
    },
    geometry(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setIndex(indices)
      g.computeVertexNormals()
      return g
    }
  }
}

// Split borders, short bars and stepped diamonds are measured in metres
// from the selvedge. Leave the wide central field of wool undyed.
function kilim(u,v){
  const x=2*u-1,z=2.78*v-1.39
  const a=1-abs(x),b=1.39-abs(z),d=min(a,b)
  if(d<.012)return oat
  if(b<.046)return b<.031&&b>.024 ? camel : flax
  if(d<.08)return ivory
  if(d<.096)return (a<b ? abs(z-.44*Math.sign(x))<.13 : abs(x+.43*Math.sign(z))<.145) ? camel : charcoal
  if(d<.137)return ivory
  if(d<.147)return a<b&&x*z>0 ? sage : camel
  if(d>.37)return ivory
  if(b<.226&&b>.18&&abs(x)<.79){
    const t=(x*Math.sign(z)+.8)*20
    if(t%1<.44)return t<6 ? sage : t>26 ? camel : oat
  }
  if(a<.23&&a>.19){
    const t=z*Math.sign(x)
    if(abs(t-.51)<.19||abs(t+.89)<.114)return sage
    if(abs(t+.22)<.09)return camel
  }
  const mark=abs(x+.51*Math.sign(z))+abs(b-.294)
  if(mark<.061&&mark>.035)return charcoal
  if(abs(x-.46*Math.sign(z))<.196&&abs(b-.29)<.009)return camel
  return ivory
}
// Natural undyed field with a stepped, tone-on-tone cut-pile inset.
function flaxPile(u,v){
  const d=min(2*min(u,1-u),2.78*min(v,1-v))
  const nap=1+.037*cos(PI*420*u)*sin(PI*584*v)+.015*cos(PI*114*v)+.009*sin(210*u)
  const light=d<.009?.79:d<.085?.945:d<.099?.835:d<.121?.97:d<.13?.89:1
  return [195,176,149].map(n=>n*nap*light)
}
export function createRug(plain=false){
  const root=group('燕麦色手织羊毛毯')
  const mat=plain?wool('原麻圈绒',0xfff9ef,fabric('flaxPile',768,1088,flaxPile)):wool('羊毛平织',0xf5eddf,fabric('woolKilim',768,1088,kilim))
  const body=new T.BoxGeometry(2,.007,2.78,52,1,72)
  body.translate(0,.0055,0)
  const {position:p,uv}=body.attributes
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    uv.setXY(i,.5+x/2,.5-z/2.78)
    p.setX(i,x*(.9985+.0014*sin(13*z+2*x)))
    p.setZ(i,z*(.999+.0009*cos(21*x+3*z)))
  }
  // A slope-scaled depth offset can push the far edge of the thin rug
  // below the floor on small screens. Its top already has 9 mm clearance.
  add(root,'羊毛地毯',body,mat).userData.floorCovering=true
  const fringe=cloth()
  for(const sign of [-1,1])for(let i=0;i<190;i++){
    const x=(i-94.5)*.0104,phase=i*4.77+sign
    fringe.panel(4,3,(u,v)=>{
      const r=.0039*(1-.54*v+.22*sin(v*5))
      return V(x+r*cos(tau*u)+v*(.003*sin(phase)+.003*sin(19*x)),
        .0052+r*.54*sin(tau*u)+.0009*sin(7*v+phase),
        sign*(1.385+(.059+.004*cos(phase)+.002*sin(43*x))*v))
    },sign<0)
  }
  add(root,'羊毛结穗',fringe.geometry(),wool('原色经线',0xddd0b8))
  return root
}

function bands(x,layout){
  for(const [start,end,color] of layout)if(x>=start&&x<end)return color
  return ivory
}
const ticking=[
  [.046,.055,charcoal],[.061,.076,camel],[.114,.166,camel],
  [.168,.183,rust],[.207,.228,charcoal],[.244,.252,charcoal],
  [.33,.337,camel],[.35,.373,camel],[.411,.511,rust],
  [.523,.542,rust],[.57,.586,charcoal],[.599,.61,charcoal],
  [.68,.738,flax],[.746,.772,camel],[.789,.797,charcoal],
  [.856,.912,charcoal],[.92,.936,camel]
]

function cushion(square,variant=0){
  const root=group(square?'苔绿绒靠枕':'条纹亚麻腰枕')
  const W=square?.226:.24,H=square?(variant?.23:.22):.15,D=square?.092:.078
  const nx=68,ny=square?58:40
  const shell=cloth(),edge=[]
  // A crease starts under tension at a seam. Its centreline wanders and
  // the adjacent stuffed ridges soften away from the edge of the cover.
  const tuck=(u,d,start,slope,width,reach)=>{
    if(d>2*reach)return 0
    const t=(u-start-d*slope+.03*sin(8*d))/(width+.074*d)
    return bell(d/reach)*(.36*bell(t-1.75)-bell(t)+.27*bell(t+1.9))
  }
  const sign=variant?-1:1,seed=square?(variant?4:0):2
  const profile=(u,v,side)=>{
    const s=2*u-1,t=2*v-1
    const x=.48*s+.52*sin(PI*s/2),y=.48*t+.52*sin(PI*t/2)
    const corner=x**6*y**6,high=(y+1)*.5
    const dz=(1-abs(x)**2.38)*(1-abs(y)**2.48)
    const loft=max(0,dz)**.48
    const a=x*sign,b=1-y,f=1+y
    const tension=.015*tuck(a,b,-.69,.54,.042,.4)+.022*tuck(a,b,.27,-.19,.057,.36)
      +.009*tuck(a,b,.56,-.33,.04,.21)+.011*tuck(a,b,-.36,.047,.033,.23)
      +.021*tuck(a,f,-.52,.34,.055,.48)+.012*tuck(a,f,-.28,.16,.04,.24)
      +.018*tuck(a,f,.68,-.62,.047,.31)+.013*tuck(a,f,.04,.34,.061,.32)
      +.017*tuck(y,1-a,-.6,.44,.057,.41)+.012*tuck(y,1-a,.38,-.31,.05,.3)
      +.013*tuck(y,1+a,.6,-.58,.046,.36)+.011*tuck(y,1+a,-.19,.18,.051,.32)
    const tuckTop=.022*bell((a-.14)/.2)*bell((y-.85)/.37)
    const depth=loft*(D+tension-tuckTop+.006*cos(4*x+3*y+seed)-.006*y)
    const seam=.009*sin(3.7*x+seed)*y+.005*cos(8*y-3*x)+.003*sin(13*x+2*y)
    const X=W*x*(.939+.063*y**2-.044*corner)+.009*sin(2*y+seed)*high+.014*high*a*x
    const Y=H*(1+y*(.947+.059*x**2-.031*corner))-.013
      +(.011*sin(4*x+seed)-.011*a)*high-.019*bell((a-.14)/.22)*high**6
    const Z=side*depth+seam+.012*x*y
    const lean=square?.31:.37
    const height=Y+lean*Z
    // The lower seam beds into the leather a few millimetres under load.
    return V(X,.505*(height+sqrt(height*height+.00007))-.012+.013*high,Z-lean*(Y-H))
  }
  for(const side of [1,-1])shell.panel(nx,ny,(u,v)=>profile(u,v,side),side<0)
  for(let i=0;i<nx;i++)edge.push(profile(i/nx,0,1))
  for(let j=0;j<ny;j++)edge.push(profile(1,j/ny,1))
  for(let i=nx;i>0;i--)edge.push(profile(i/nx,1,1))
  for(let j=ny;j>0;j--)edge.push(profile(0,j/ny,1))
  const velvet=square&&fabric('mossVelvet',320,320,(u,v)=>{
    const f=186+12*cos(15*u+2*sin(12*v))+8*sin(31*v-7*u)+6*sin(33*u+14*v)
    return [f,f,f]
  })
  const cover=square ? wool('苔绿天鹅绒',0x828449,velvet,.71)
    : wool('条纹亚麻',0xfbf2e5,fabric('tickingStripe',448,288,u=>bands(u,ticking)))
  add(root,root.name,shell.geometry(),cover)
  const welt=new T.TubeGeometry(new T.CatmullRomCurve3(edge,true),edge.length,.00235,5,true)
  add(root,'滚边',welt,wool('棉麻包绳',square?0x555731:0xb69570))
  return root
}
export const createOlive=(variant=0)=>cushion(true,variant)
export const createStripe=()=>cushion(false)

const hem=[
  [.022,.042,camel],[.087,.096,oat],[.756,.774,flax],
  [.791,.812,camel],[.824,.832,camel],[.858,.943,oat],
  [.927,.936,camel],[.953,.963,camel],[.981,1,flax]
]
// Shares the sofa origin. Slide along X to choose the seat. Folds begin
// shallow across the leather, deepening as they clear the cushion lip.
export function createThrow(plain=false){
  const root=group('燕麦色流苏盖毯'),blanket=cloth(),fringe=cloth()
  const path=new T.CatmullRomCurve3([
    [-.056,.431],[.096,.435],[.293,.446],[.377,.444],[.433,.433],
    [.481,.399],[.502,.337],[.509,.224],[.524,.111]
  ].map(([z,y])=>V(0,y,z)))
  const point=(u,v,inside=0)=>{
    const p=path.getPointAt(v)
    const free=max(0,min(1,(v-.46)*3.9)),lift=free*free*(3-2*free)
    const phase=u*32+2*sin(6*u+v)+1.1*sin(6*v+2*u)
    const fold=.5+.28*sin(phase)+.13*sin(2*phase+.6)+.09*cos(13*u-5*v)
    const wave=fold*(.026+.031*lift)-.004*inside
    const variation=.024*sin(6*u-1)+.007*sin(19*u)+.006*sin(phase)
    return V(.514*(u-.5)*(1+.081*cos(6*v+2*u))+.028*sin(5*v)+.009*sin(10*v),
      p.y+(1-lift)*wave+variation*v**4,
      p.z+lift*wave+.024*sin(9*u+1)*(1-v)**6)
  }
  for(const side of [0,1])blanket.panel(68,54,(u,v)=>point(u,v,side),!side)
  // Sew the underside to the top around all four sides.
  for(const side of [0,1]){
    blanket.panel(68,1,(u,k)=>point(u,side,k),!!side)
    blanket.panel(1,54,(k,v)=>point(side,v,k),!!side)
  }
  const weave=fabric(plain?'flaxThrow':'oatThrow',384,640,(u,v)=>{
    const dye=plain?(v>.976?flax:ivory):bands(v,hem)
    const rib=1+.072*cos(tau*(64*u+2.2*abs(sin(tau*v*22))))
    return dye.map(c=>c*rib)
  })
  add(root,'羊毛斜纹',blanket.geometry(),wool('燕麦斜纹',plain?0xfff8ef:0xead6b9,weave))
  for(let j=0;j<56;j++){
    const start=point((j+.5)/56,1,.5),phase=j*2.73
    fringe.panel(5,4,(u,v)=>{
      const radius=.0037*(1-.36*v+.2*sin(8*v))
      return V(start.x+radius*cos(tau*u)+.005*sin(phase)*v,
        start.y+.002-(.057+.007*cos(phase))*v,
        start.z+radius*sin(tau*u)+.007*sin(2*phase)*v)
    })
  }
  add(root,'棉线流苏',fringe.geometry(),wool('棉线',0xd5bd9b))
  return root
}
