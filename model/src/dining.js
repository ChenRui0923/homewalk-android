// Dining set. Local +Z faces the table, measurements in metres.
import * as T from 'three'
import {wood, piece, shell, outline, timber} from './alcove.js'

const {sin,cos,PI,abs,pow,sign,min,max} = Math
const tau=2*PI
const circle=(n,fn)=>Array.from({length:n},(_,i)=>fn(tau*i/n))
const oval=(s,e)=>sign(s)*pow(abs(s),e)

// Linear luminance. The small repeats are mipmapped so the strands resolve
// into a single warm colour in the wider views of the apartment.
function pattern(name,n,sample){
  const pixels=new Uint8Array(n*n*4)
  let state=8426
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    state=(Math.imul(1664525,state)+1013904223)>>>0
    const v=sample((i+.5)/n,(j+.5)/n,state/4294967296-.5)
    const k=(i+j*n)*4
    pixels[k]=pixels[k+1]=pixels[k+2]=min(255,max(0,v))
    pixels[k+3]=255
  }
  const t=new T.DataTexture(pixels,n,n)
  t.name=name
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.anisotropy=8
  t.needsUpdate=true
  return t
}

// One radial arm of the cross. Between the foot and the table cleat the
// two tapered limbs turn into a short horizontal tenon at the central joint.
function branch(){
  const s=new T.Shape()
  s.moveTo(.004,.447)
  s.lineTo(.102,.447)
  s.quadraticCurveTo(.13,.447,.149,.414)
  s.lineTo(.391,.003)
  s.lineTo(.428,.003)
  s.lineTo(.234,.428)
  s.bezierCurveTo(.196,.51,.207,.533,.229,.586)
  s.lineTo(.285,.714)
  s.lineTo(.200,.714)
  s.lineTo(.152,.598)
  s.quadraticCurveTo(.139,.56,.102,.56)
  s.lineTo(.004,.56)
  s.closePath()
  const g=new T.ExtrudeGeometry(s,{depth:.029,bevelSize:.003,bevelThickness:.003,curveSegments:8,bevelSegments:3})
  g.translate(0,0,-.0145)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    uv.setXY(i,y-.24*x,(x+.53*min(.49,y)+z)/.42)
  }
  return g
}
export function createDiningTable(){
  const profile=(rows,uv)=>shell(rows.map(([y,r])=>circle(112,a=>[r*cos(a),y,r*sin(a)])),uv)
  // A half-round 60 mm walnut border and a shadow joint around the insert.
  const frame=[profile([
    [.713,.55],[.716,.58],[.719,.591],[.723,.597],[.730,.600],
    [.737,.600],[.744,.597],[.748,.592],[.750,.585],[.750,.545],
    [.749,.542],[.748,.54],[.738,.54]
  ],(x,y,z)=>[x+.3,(z+y)/.81])]
  const slab=profile([
    [.735,.5385],[.748,.5385],[.75,.5365],[.75,.46],[.75,.36],[.75,.24],[.75,.12]
  ],(x,y,z)=>[.5+x/1.1,.5+z/1.1])
  const surface=new T.MeshStandardMaterial({
    name:'暖白岩板',color:0xede1cd,roughness:.34,
    map:pattern('travertine',512,(u,v,noise)=>{
      const a=tau*(v+.005*sin(tau*u)+.001*cos(3*tau*u+v*19))
      return 229+10*sin(28*a)+7*cos(84*a+sin(2*a))+7*sin(12*a)+4*cos(4*a)+15*noise
    })
  })
  const arm=branch()
  for(let i=0;i<4;i++)frame.push(arm.clone().rotateY(i*PI/2))
  return piece('追光岩板圆桌',[wood(),frame],[surface,[slab]])
}

// Turned legs with a rounded toe, and stretchers cut into the posts.
function post(rows){
  return shell(rows.map(([x,y,z,r])=>circle(16,a=>[x+r*cos(a),y,z+r*sin(a)])),
    (x,y,z)=>[y+x*.3,(z+x)/.35])
}
function rail(a,b,r){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a))
  return post([[0,0,0,r],[0,v.length(),0,r]])
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
    .translate(...a)
}

// Sweep an oval section up the left post, across the broad steam-bent
// backrest and down the right post. The inner and outer radii differ.
function hoop(){
  const path=[
    [.210,0,.233,0,.011,.198],[.208,.002,.235,.002,.0135,.198],
    [.208,.22,.241,.22,.0165,.179],[.209,.429,.250,.429,.020,.163],
    [.207,.535,.247,.535,.020,.157],[.205,.608,.242,.608,.018,.161],
    [.202,.635,.241,.660,.017,.165],[.195,.650,.240,.705,.016,.170],
    [.178,.660,.238,.741,.015,.176],[.153,.665,.232,.765,.014,.181],
    [.125,.668,.216,.776,.013,.185]
  ]
  const rings=path.map(([x1,y1,x2,y2,r,z],k)=>circle(16,a=>{
    const u=.5+.5*oval(cos(a),k<6?1:.63)
    return [-x2+(x2-x1)*u,y2+(y1-y2)*u,-z+r*oval(sin(a),k<6?1:.64)]
  }))
  const other=rings.slice().reverse().map(r=>r.map(([x,y,z])=>[-x,y,z]))
  for(let i=-9;i<=9;i++){
    const f=i/10
    rings.push(circle(16,a=>{
      const u=.5+.5*oval(cos(a),.6)
      return [f*(.216-.091*u),.785-.009*f*f-u*(.111-.003*f*f),-.227+.042*f*f+.013*oval(sin(a),.64)]
    }))
  }
  const g=shell([...rings,...other],(x,y,z)=>[x+.27,(y+z)/.41])
  // Uprights are cut along the grain, the rail across the chair.
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(y<.635)uv.setXY(i,y-.375,(abs(x)+z+.35)/.41)
  }
  return g
}

let rush,wrap
function cord(name,map){
  return new T.MeshStandardMaterial({name,color:0xefd4a9,map,bumpMap:map,bumpScale:.0011,roughness:.85})
}
// Each 40 x 40 mm tile has four crossing bundles. The upper run alternates
// with the lower one. Narrow diagonal ridges give each cord its own twist.
function weave(u,v,noise){
  const [x,y]=(u<.5)===(v<.5)?[u,v]:[v,u]
  const t=x*10
  const strand=abs(sin(PI*t)),arch=abs(sin(tau*y))
  const twist=sin(tau*(3*t+12*y))
  // Deep troughs between bundles stay visible when mip levels average
  // the fine fibres. Leave darker recesses at the four crossing corners.
  return 19+101*pow(strand,.47)+139*pow(arch,.64)+25*twist+18*noise
    -133*pow(1-arch,3)*pow(1-abs(sin(tau*x)),2)
}
function wrapped(length,x,z,angle){
  const g=new T.CylinderGeometry(.022,.022,length,16,1,false)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*length/.04,uv.getX(i)*3)
  return g.rotateZ(PI/2).rotateY(angle).translate(x,.428,z)
}
export function createCordChair(){
  rush??=cord('本色纸绳',pattern('cordWeave',256,weave))
  wrap??=cord('纸绳绕边',pattern('cordWrap',256,(u,v,n)=>
    70+151*pow(abs(sin(10*PI*u)),.5)+22*sin(tau*(30*u+14*v))+22*n))
  const frame=[hoop()],sides=[]
  for(const s of [-1,1]){
    const x=s*.226
    frame.push(
      post([[x,0,.222,.011],[x,.002,.222,.013],[x,.272,.218,.016],[x,.449,.216,.021],
        [x,.452,.216,.02],[x,.454,.216,.017]]),
      rail([x,.29,-.177],[x,.29,.219],.009)
    )
    sides.push(wrapped(.422,0,.026+s*.192,0),wrapped(.356,x,.026,PI/2))
  }
  const seat=shell([
    [.41,.433,.373],[.423,.449,.385],[.444,.444,.385],[.449,.435,.378],
    [.449,.35,.308],[.449,.259,.228],[.449,.176,.142],[.449,.084,.074]
  ].map(([y,w,d])=>outline(w,d,.019,6).map(([x,z])=>[
    x,y-.009*(1-(x/.225)**2)*(1-(z/.193)**2),z+.026
  ])),(x,y,z)=>[x/.04,z/.04])
  return piece('绳编餐椅',[wood(),frame],[rush,[seat]],[wrap,sides])
}

// The all-timber chair has a separate curved wing attached to the inside
// of two raked uprights. The seat is shallowly dished on both sides.
export function createWoodChair(){
  const seat=shell([
    [.419,.13],[.419,.29],[.419,.42],[.421,.442],[.427,.45],
    [.433,.45],[.438,.445],[.44,.435],[.44,.36],[.44,.26],[.44,.17],[.44,.076]
  ].map(([y,w])=>outline(w,w*.92,w*.15,8).map(([x,z])=>[
    x*(1+.18*min(z-.135,0)),y+.014*(x/.225)**2+.005*(z/.207)**2,z+.033
  ])),(x,y,z)=>[x+.48,(z+.23)/.47])
  const back=shell([
    [.661,.337,.013],[.663,.381,.018],[.671,.424,.021],[.69,.455,.022],
    [.72,.47,.024],[.76,.47,.023],[.779,.461,.020],[.788,.437,.016],[.79,.417,.009]
  ].map(([y,w,d])=>outline(w,d,d*.41,14).map(([x,z])=>[
    x,y-.015*(x/.235)**2,z-.221+.056*(x/.235)**2-.19*(y-.72)
  ])),(x,y,z)=>[x+.5,(y+z*.5)/.4])
  const frame=[seat,back,
    timber(.371,.039,.029,0,.405,.19,.006),
    timber(.343,.039,.029,0,.405,-.136,.006)]
  for(const s of [-1,1]){
    frame.push(
      post([[s*.203,0,.236,.012],[s*.203,.002,.236,.014],[s*.183,.423,.19,.021],[s*.183,.43,.19,.019]]),
      post([[s*.207,0,-.236,.012],[s*.207,.002,-.236,.014],[s*.163,.427,-.167,.022],
        [s*.161,.525,-.178,.021],[s*.164,.723,-.21,.016],[s*.164,.747,-.215,.014],
        [s*.164,.756,-.215,.011],[s*.164,.76,-.215,.007]]),
      rail([s*.164,.728,-.22],[s*.164,.728,-.194],.011),
      timber(.026,.036,.398,0,.407,.011,.006).rotateY(s*.055).translate(s*.171,0,0)
    )
  }
  return piece('弧背实木餐椅',[wood(),frame])
}
