import * as T from 'three'
import {kit,std,ctx,randomSeq} from './assets.js'
import {map} from './maps.js'
import {timber,piece,shell,wood} from './alcove.js'
import {travertine} from './atelier.js'

const tau=2*Math.PI
const brass=std(0xcfac74,.31,.68,{name:'拉丝旧铜'})
const patina=std(0x322c23,.34,.54,{name:'乌铜'})
const ebon=std(0x4d3026,.43,0,{name:'乌木画框',map:map('veneer')})

// Two small prints on a single sheet. Leave a margin for the bevelled mount.
function studies(){
 const c=ctx(320,640),rng=randomSeq(46)
 c.fillStyle='#e6d5ac';c.fillRect(0,0,320,640)
 c.fillStyle='#993926';c.fillRect(0,0,320,320)
 // Block-printed ochre moon and the changing shadows of a staircase.
 c.fillStyle='#f1bd62';c.beginPath();c.arc(192,103,65,0,tau);c.fill()
 for(let i=0;i<6;i++){
  c.fillStyle='#282926';c.fillRect(i*52,132+i*27,52,205)
  c.fillStyle='#e8d09e';c.fillRect(i*52,132+i*27,52,6)
 }
 // A brush study of a branch in a narrow footed bowl.
 c.fillStyle='#111f1e';c.beginPath()
 c.ellipse(167,521,115,62,0,0,Math.PI);c.fill()
 c.fillRect(132,571,70,19)
 for(const [x,y,lean] of [[59,380,-1],[238,352,1],[300,413,1],[107,443,-1]]){
  c.beginPath();c.moveTo(155,528);c.quadraticCurveTo(x-lean*33,460,x,y)
  c.strokeStyle='#13241b';c.lineWidth=4;c.stroke()
  for(let j=0;j<4;j++){
   c.beginPath()
   c.ellipse(x-lean*(j*15+3),y+j*22,11,34,lean*(j%2?1.15:.22),0,tau)
   c.fill()
  }
 }
 const data=c.getImageData(0,0,320,640).data,bytes=new Uint8Array(data.length)
 for(let i=0;i<data.length;i+=4){
  const grain=.84+.27*rng()
  for(let j=0;j<3;j++)bytes[i+j]=Math.min(255,255*grain*(data[i+j]/255)**2.18)
  bytes[i+3]=255
 }
 const t=new T.DataTexture(bytes,320,640)
 t.name='studies';t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
export function gallery(){
 const root=new T.Group(),{box,plane,cyl}=kit(root)
 const mount=std(0xf5ead6,.94),ink=std(0xffffff,.87,0,{map:studies()})
 const oil=std(0xffffff,.77,0,{map:map('tide')})
 function frame(x,y,w,h,m,lip){
  for(const sign of [-1,1]){
   box(w,lip,.043,x,y+sign*(h-lip)/2,0,m,.002)
   box(lip,h-2*lip,.043,x+sign*(w-lip)/2,y,0,m,.002)
  }
  box(w-lip*2,h-lip*2,.02,x,y,-.006,mount)
 }
 frame(-.256,-.018,1.202,.788,ebon,.015)
 plane(1.163,.75,-.256,-.018,.011,oil)
 for(const sign of [-1,1]){
  const y=-.018+sign*.21
  frame(.645,y,.438,.368,sign===1?patina:brass,.012)
  const print=plane(.326,.269,.645,y+.008,.008,ink),uv=print.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,(sign>0?.495:.995)-.49*uv.getY(i))
 }
 // Short picture light set below the upper reveal. Brackets sit behind the hood.
 for(const x of [-.456,-.056]){
  box(.047,.041,.009,x,.431,-.017,brass,.003)
  box(.009,.008,.175,x,.43,.072,brass,.003)
 }
 cyl(.016,.016,.579,-.256,.43,.158,brass,32).rotation.z=Math.PI/2
 box(.533,.006,.014,-.256,.414,.157,std(0xffdfa7,.6,0,{emissive:0xffb460,emissiveIntensity:1.4}),.002)
 return root
}

function lathe(points,n=40){
 const g=new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r/1000,y/1000)),n)
 g.normalizeNormals()
 return g
}
export function coffee(){
 // Honed, asymmetric river stone with a deep rolled edge. Local long axis X.
 const ring=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*tau/n))
 const outline=ring(108,a=>{
  const r=1+.066*Math.cos(3*a+.54)+.024*Math.sin(2*a)
  return [.543*r*Math.cos(a)-.03,.297*r*Math.sin(a)]
 })
 const top=shell([[.302,.88],[.31,.975],[.317,.99],[.328,1],[.339,1],[.347,.994],[.35,.984],
  [.35,.88],[.35,.7],[.35,.55],[.35,.4],[.35,.25],[.35,.12]].map(([y,r])=>
  outline.map(([x,z])=>[x*r,y,z*r])),(x,y,z)=>[.5+x*.82,.5+(z+.35-y)*1.29])
 const feet=[],rings=[]
 // Twin fluted elliptical columns. Opposing axes keep the base visually light.
 for(const side of [-1,1]){
  const place=g=>g.scale(.76,1,1.19).rotateY(side*.54).translate(side*.295,0,-side*.034)
  const leg=lathe([[0,12],[110,12],[115,16],[116,25],[116,100],[116,182],[116,264],[115,298],[110,304],[0,304]],160)
  const {position:p,uv}=leg.attributes
  for(let i=0;i<p.count;i++){
   const a=tau*uv.getX(i),f=1+.03*Math.cos(40*a)
   p.setXYZ(i,p.getX(i)*f,p.getY(i),p.getZ(i)*f)
   uv.setXY(i,p.getY(i)+.25*side,a*.12)
  }
  leg.computeVertexNormals()
  feet.push(place(leg))
  rings.push(place(lathe([[0,0],[104,0],[106,2],[106,13],[102,15],[0,15]])))
 }
 const finish=wood().clone();finish.color.setHex(0x744735)
 return piece('溪石矮几',[travertine(),[top]],[finish,feet],[brass,rings])
}
export function citrus(){
 const oranges=[],stems=[],leaves=[]
 for(const [i,[x,y,z]] of [[-44,83,-34],[41,85,-32],[-3,87,44],[-3,142,-5]].entries()){
  const f=new T.SphereGeometry(.042,22,14).scale(1,.89,.98)
  const p=f.attributes.position
  for(let k=0;k<p.count;k++){
   const h=p.getY(k)
   p.setY(k,h-.006*Math.exp(-(((.037-h)*350)**2)))
  }
  f.computeVertexNormals()
  oranges.push(f.rotateZ(.21*i).translate(x/1000,y/1000,z/1000))
  stems.push(lathe([[0,0],[3,1],[2,11],[0,11]],8).translate(x/1000,y/1000+.031,z/1000))
  if(i%2)leaves.push(new T.SphereGeometry(.018,12,6).scale(2,.14,1).rotateZ(.37).rotateY(.6*i).translate((x+35*Math.cos(.6*i))/1000,y/1000+.055,(z-35*Math.sin(.6*i))/1000))
 }
 const bowl=lathe([[0,0],[49,0],[53,4],[52,12],[39,22],[41,32],[75,42],[109,56],[126,72],
  [129,80],[124,83],[113,73],[91,61],[66,52],[32,46],[0,46]],72)
 return piece('果实与高足盘',[std(0x254339,.24),[bowl]],[std(0xd36112,.63),oranges],
  [std(0x4b6225,.54),leaves],[patina,stems])
}
export function folio(){
 // Two offset clothbound volumes, with a brass knot as a paperweight.
 const covers=[],pages=[]
 for(const [w,d,y,h,angle,color] of [[.276,.202,0,.031,.05,0x582b21],[.234,.174,.031,.025,-.125,0xece2cd]]){
  const stack=(a,b,c,v)=>timber(a,b,c,0,v,0,.0013).rotateY(angle)
  pages.push(stack(w-.006,h-.004,d-.005,y+h/2))
  covers.push([std(color,.77),[stack(w,.002,d,y+.001),stack(w,.002,d,y+h-.001),timber(w,h,.004,0,y+h/2,d/2).rotateY(angle)]])
 }
 const knot=new T.TorusKnotGeometry(.042,.009,100,10,2,3).rotateX(.94)
 knot.computeBoundingBox();knot.translate(.015,.056-knot.boundingBox.min.y,0)
 return piece('书与铜结',...covers,[std(0xe4d8b9,.92),pages],[brass,[knot]])
}
