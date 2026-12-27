import {bathroomWall} from './bathroom-window.js'
import {createOfficeChair} from './office.js'
import {partition} from './laundry.js'
// The two downstairs bedrooms are separate. The landing, patterned partition and
// cabinet at the top of the stairs follow 全览 78–84s and 003443_628 8–17s.
import * as T from 'three'
import {kit, add, ctx, tex, basic, std, path, half, PI, randomSeq} from './assets.js'
const TAU=2*PI
function weave(seed, speckle=false){
 const r=randomSeq(seed), c=ctx(256,256)
 c.fillStyle=speckle?'#645f5a':'#ebe8e3';c.fillRect(0,0,256,256)
 for(let k=0;k<9800;k++){
  const a=r()>.5
  c.fillStyle=r()>.5?'#ffffffe0':'#21181699'
  c.globalAlpha=(speckle?.43:.15)*(.23+r()*.76)
  c.fillRect(r()*256,r()*256,a?1:2+14*r(),a?2+13*r():1)
 }
 const m=tex(c);m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(7,6)
 return m
}
function wrap(g,x,z,angle=0,y=0,name=''){
 const a=new T.Group();a.name=name;a.position.set(x,y,z);a.rotation.y=angle;g.add(a);return a
}
function palette(m){
 const fleck=weave(317,true),cotton=weave(25),boucle=weave(817)
 const fabric=(color,map=cotton,rough=.91)=>std(color,rough,0,{map,bumpMap:map,bumpScale:.003})
 const gold=std(0xc6975c,.29,.69),alloy=std(0xd8d6cf,.21,.81)
 const milk=fabric(0xfffbf3),coal=fabric(0x939398,fleck)
 const caramel=std(0x80503e,.425,.01,{bumpMap:boucle,bumpScale:.002})
 const leather=std(0x79665a,.44,0,{bumpMap:cotton,bumpScale:.0025})
 const pale=std(0xfbf9f3,.35),shell=fabric(0xc8b498,boucle),anth=fabric(0x5a5c52,boucle)
 const oiled=m.wood.clone();oiled.color.multiplyScalar(1.35)
 const led=basic(0xfff3d8), cream=std(0xf5efe5,.41,0,{emissive:0xffe7c6,emissiveIntensity:.32})
 const flute=std(0x94877c,.49,.25),seam=std(0x6a574c,.65)
 caramel.name=leather.name='床头软皮'
 anth.name='书桌椅布面'
 return {...m,alloy,flute,seam,milk,coal,caramel,leather,gold,pale,shell,anth,oiled,led,cream}
}
// Soft mattress top with a continuous piped edge. The light mattresses have
// four-petal stitched depressions and the upstairs mattress has dark buttons.
function quilt(g,w,d,m,master){
 const nx=98,nz=86,a=new T.PlaneGeometry(w,d,nx,nz),p=a.attributes.position,colors=[]
 const quiltMat=(master?m.coal:m.milk).clone();quiltMat.vertexColors=true
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const n=j*(nx+1)+i,xx=p.getX(n),zz=p.getY(n),x=xx/w,z=zz/d
  const u=((x+.5)*11)%1-.5,v=((z+.5)*9)%1-.5
  const k=Math.hypot(u,v),theta=Math.atan2(v,u)
  const f=master?Math.exp(-k*k*32):Math.exp(-k*k*13)*(.65+.35*Math.cos(theta*4))
  const r=.045,rx=Math.max(0,Math.abs(xx)-w/2+r),rz=Math.max(0,Math.abs(zz)-d/2+r)
  const t=Math.max(0,1-r/Math.max(.00001,Math.hypot(rx,rz)))
  p.setXYZ(n,xx-Math.sign(xx)*rx*t,zz-Math.sign(zz)*rz*t,.005-f*.011+.0005*Math.sin(n*7))
  const s=1-f*(master?.72:.24)
  colors.push(s,s,s)
 }
 a.setAttribute('color',new T.Float32BufferAttribute(colors,3));a.computeVertexNormals()
 add(g,a,quiltMat,0,.553,0).rotation.x=-half
 const line=[],r=.048
 for(let i=0;i<4;i++)for(let j=0;j<=7;j++){
  const q=(i+j/7)*half
  line.push(new T.Vector3((i===1||i===2?-1:1)*(w/2-r)+r*Math.cos(q),0,(i>=2?-1:1)*(d/2-r)+r*Math.sin(q)))
 }
 const curve=new T.CatmullRomCurve3(line,true,'centripetal')
 for(const h of [.314,.536]){
  add(g,new T.TubeGeometry(curve,108,.0056,5,true),master?m.frame:m.trim,0,h,0)
 }
}
function bed(g,m,z,d,master=false,head0=-5.86){
 const scale=2.0, center=head0+1.16
 const b=wrap(g,center,z,0,0,'床架和软包'),{box,cyl,shadow}=kit(b)
 shadow(0,0,3.34,d*1.56,.48)
 shadow(-.05,0,2.69,d*1.27,.44)
 for(const i of [-1,1])for(const s of [-1,1]){
  const x=i*.898,v=s*(d/2-.09)
  cyl(.033,.019,.19,x,.095,v,m.darkWood,12)
  cyl(.024,.023,.023,x,.018,v,m.gold,12)
 }
 box(2.096,.109,d+.083,-.009,.218,0,m.wood,.018)
 box(2.039,.051,d+.018,0,.28,0,m.frame,.008)
 box(scale,.245,d,0,.4225,0,master?m.coal:m.milk,.044).name="床垫"
 quilt(b,1.98,d-.02,m,master)
 // Bed-head rail, padding and brass upholstery fasteners
 const x=-1.035
 box(.063,.883,d+.049,x-.029,.69,0,m.oiled,.022)
 if(master){
  const geo=new T.PlaneGeometry(d+.046,.842,100,36),p=geo.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
   const a=p.getX(i),v=p.getY(i),u=a/(d+.046)+.5,y=v/.842+.5
   const j=Math.abs(u*9-Math.round(u*9)),k=Math.abs(y*3-Math.round(y*3))
   const crease=Math.exp(-430*j*j)+Math.exp(-750*k*k)
   const button=Math.exp(-34*(j*j+k*k))
   const t=.98-crease*.18-button*.38
   p.setZ(i,.033+.026*Math.pow(Math.abs(Math.sin(PI*9*u)*Math.sin(PI*3*y)),.43)-.004*crease-.03*button)
   colors.push(t,t,t)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  const pad=m.leather.clone();pad.vertexColors=true
  box(.086,.877,d+.075,x-.020,.706,0,m.leather,.035)
  add(b,geo,pad,x+.008,.706,0).rotation.y=half
 }else{
  for(const s of [-1,1]){
   const off=s*(d/2+.013)
   cyl(.027,.026,.93,x,.685,off,m.oiled,16)
   cyl(.028,.028,.015,x,1.142,off,m.gold,16)
   box(.138,.616,d*.499,x+.032,.843,s*d*.25,m.caramel,.046).rotation.z=.045
   box(.127,.247,d*.499,x+.025,.423,s*d*.25,m.caramel,.024)
   for(let i=0;i<3;i++)cyl(.008,.008,.009,x+.097,1.098,off-s*(.061+.033*i),m.gold,12).rotation.z=half
  }
  box(.01,.058,.021,1.013,.408,-.071,m.frame,.005)
  box(.01,.058,.021,1.013,.408,.071,m.frame,.005)
  box(.01,.018,.159,1.017,.428,0,m.frame,.005)
 }
 b.userData.piece={id:master?'bed-up':z>4?'bed-north':'bed-south',w:2.19,d:d+.09,
   name:master?'主卧床':'双人床',size:master?'床垫 200 × 200 cm':'床垫 180 × 200 cm',view:master?8:z>4?7:6}
}
function headwall(g,m,z0,z1,z,w){
 const {box}=kit(g)
 const h=1.207
 box(.052,h,z1-z0,-5.829,h/2,(z0+z1)/2,m.oiled)
 box(.061,.017,z1-z0,-5.826,h,(z0+z1)/2,m.wood)
 for(const s of [-1,1]){
  const a=z+s*(w/2+.205)
  if(a<z0+.11||a>z1-.11)continue
  box(.012,.084,.201,-5.799,.845,a,m.flute,.004)
  for(let i=-1;i<=1;i++)box(.005,.071,.058,-5.791,.845,a+.063*i,m.flute)
  for(const i of [-1,1])box(.002,.009,.003,-5.787,.851,a+.062+i*.009,m.frame)
 }
}
// All desks use +X as the facing direction. Wardrobes are split into actual leaves.
function desk(parent,m,x,z,w,sign,style){
 const g=wrap(parent,x,z,sign===1?0:PI,0,'悬空书桌'),{box}=kit(g)
 box(.523,.134,w,.265,.665,0,m.oiled,.005)
 box(.546,.024,w,.274,.743,0,m.oiled,.006)
 box(.025,.134,.003,.517,.665,0,m.darkWood)
 if(style==='side')return
 box(.314,.588,w,.158,2.088,0,m.seam)
 for(let j=0;j<3;j++)box(.022,.584,w/3-.003,.326,2.088,(j-1)*w/3,m.wall,.002)
 box(.021,.282,w-.034,.019,1.647,0,m.oiled)
 for(const s of [-1,0,1])box(.308,.285,.017,.155,1.648,s*(w/2-.0085),m.wood)
 box(.315,.019,w,.158,1.496,0,m.oiled)
 for(const y of [1.483,1.789])box(.009,.005,w-.03,.296,y,0,m.led)
 box(.01,.092,.17,.006,.991,0,m.trim,.003)
 for(let j=0;j<2;j++)for(const i of [-1,1])box(.006,.011,.003,.014,.999,i*.009+(j-.5)*.081,m.seam)
}
function chair(parent,m,x,z,sign){
 const g=wrap(parent,x,z,sign===1?0:PI,0,'转椅'),{box,cyl,shadow}=kit(g)
 if(sign===1){
   const seat=createOfficeChair()
   seat.rotation.y=-half
   g.add(seat)
   g.userData.piece={id:'office',name:'橄榄绿皮面办公椅',size:'约 63 × 64 × 97 cm',w:.641,d:.64,view:11}
   shadow(0,0,.92,.92,.52)
   return
 }
 g.userData.piece={id:'swivel',name:'书桌转椅',w:.54,d:.54,view:6}
 const cover=m.anth
 const rod=m.frame
 for(let i=0;i<5;i++){
  const a=i*TAU/5,r=.256,u=Math.cos(a),v=Math.sin(a)
  path(g,[[0,.122,0],[u*.20,.083,v*.20],[u*r,.063,v*r]],.013,rod)
  cyl(.032,.032,.035,u*r,.035,v*r,rod,14).rotation.z=half
 }
 cyl(.022,.032,.337,0,.226,0,rod)
 box(.42,.087,.485,0,.446,0,cover,.042)
 box(.084,.303,.474,.199,.618,0,cover,.04).rotation.z=-.18
 path(g,[[.012,.391,-.197],[.218,.417,-.18],[.249,.556,-.17],[.249,.556,.17],[.218,.417,.18],[.012,.391,.197]],.011,rod)
 for(const s of [-1,1]){
  const t=s*.242
  path(g,[[-.145,.438,t],[-.145,.609,t],[-.085,.627,t],[.164,.629,t],[.195,.568,t]],.009,rod)
  if(sign===1)box(.243,.04,.046,-.027,.634,t,cover,.018)
 }
 shadow(.018,0,.962,.86,.37)
}
function wardrobe(parent,m,x,z,width,n,angle,waist=false){
 const g=wrap(parent,x,z,angle,0,'衣柜'),{box,shadow}=kit(g)
 // The exposed ends belong only to the 18 mm gables. The inset dark
 // carcass stops at their inside faces, behind the full-overlay doors.
 const end=.018,depth=.488,top=2.443
 box(depth,top-.012,width-2*end,depth/2,(top+.012)/2,0,m.seam)
 const w=width/n
 for(let i=0;i<n;i++){
  const v=(i+.5)*w-width/2
  if(waist){
   box(.022,1.691,w-.003,.499,1.5945,v,m.wall)
   box(.022,.581,w-.003,.499,.306,v,m.wall)
   box(.022,.149,w-.003,.499,.673,v,m.oiled)
  }else box(.022,2.425,w-.003,.499,1.2275,v,m.wall)
 }
 // Leave a 3 mm reveal over the leaves. Stop at the ceiling soffit.
 box(.51,2.454-top,width,.255,(top+2.454)/2,0,m.wall)
 for(const s of [-1,1])box(depth,top,end,depth/2,top/2,s*(width-end)/2,m.wall)
 shadow(.498,0,.53,width*1.34,.25)
}
function drape(parent,m,x,z,width,h,loops,sheer=false){
 const geo=new T.PlaneGeometry(1,1,loops*9,18),p=geo.attributes.position,colors=[]
 for(let k=0;k<p.count;k++){
  const u=p.getX(k)+.5,v=.5-p.getY(k)
  const b=TAU*u*loops+.21*Math.sin(u*4+v*3)
  const gather=sheer?0:.27*Math.exp(-49*(v-.595)**2)
  p.setXYZ(k,(u-.5)*width*(1-gather+.023*v*Math.cos(2.3*b)),h*(1-v)+.027+.006*Math.sin(b*.6)*v*v,.044*Math.cos(b)+.01*Math.sin(b*2)+.009*v*Math.sin(b*.5))
  const t=.83+.158*Math.cos(b-.5)
  colors.push(t,t,t)
 }
 geo.computeVertexNormals();geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const curtain=(sheer?m.milk:m.anth).clone()
 Object.assign(curtain,{side:T.DoubleSide,vertexColors:true,transparent:sheer,opacity:sheer?.66:1,depthWrite:!sheer})
 if(sheer){curtain.emissive.setHex(0xc2b7ab);curtain.emissiveIntensity=.26}
 add(parent,geo,curtain,x,0,z)
 if(!sheer)kit(parent).box(width*.78,.084,.115,x,h*.406,z,m.anth,.022)
}
function floor(g,m,z0,z1){
 const {plane}=kit(g)
 const mat=m.floor.clone()
 const mesh=plane(3.67,z1-z0,-4.025,0,(z0+z1)/2,mat,0,-half)
 // Match the UV density of the living room without creating a stretch across short rooms.
 const uv=mesh.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3.67/4.075,uv.getY(i)*(z1-z0)/8.8)
}
function ceiling(g,m,z0,z1,w0,w1,style){
 const {box,cyl}=kit(g),d=z1-z0,zc=(z1+z0)/2,x=(w0+w1)/2
 box(3.67,.11,d,-4.025,2.765,zc,m.trim)
 for(const [a,b] of [[-5.86,w0],[w1,-2.19]]){
  const s=a===w1?-1:1
  box(b-a,.256,d,(a+b)/2,2.582,zc,m.trim)
  box(.026,.036,d,(s===1?b:a)+s*.012,2.47,zc,m.trim)
  box(.009,.012,d,(s===1?b:a)+s*.029,2.492,zc,m.led)
 }
 for(const s of [-1,1]){
  const deep=style===-1&&s===1?.742:.289
  const z=zc+s*(d-deep)/2
  box(w1-w0,.255,deep,x,2.582,z,m.trim)
  const q=z-s*deep/2
  box(w1-w0-.050,.036,.026,x,2.47,q-s*.012,m.trim)
  box(w1-w0,.012,.01,x,2.492,q-s*.03,m.led)
 }
 const at=style===1?z0+.21:z1-.21
 box(2.267,.019,.151,-4.058,2.448,at,m.trim)
 for(let i=0;i<9;i++)box(2.214,.003,.008,-4.058,2.437,at+.014*(i-4),m.frame)
 const pos=style===-1?-.86:zc
 // Flush fittings. The pleated scallop lamp is visible in 003814.
 if(style===0){
  cyl(.083,.067,.108,x,2.658,pos,m.flute)
  for(let i=0;i<12;i++){
   const petal=add(g,new T.SphereGeometry(1,12,8),m.cream,x+.12*Math.cos(i*PI/6),2.566,pos+.12*Math.sin(i*PI/6))
   petal.scale.set(.114,.063,.048);petal.rotation.y=-i*PI/6
  }
  cyl(.10,.031,.044,x,2.518,pos,m.cream)
 }else{
  cyl(.06,.058,.102,x,2.656,pos,m.trim)
  const profile=[[.001,2.617],[.167,2.606],[.207,2.582],[.209,2.552],[.198,2.52],[.131,2.473],[.049,2.45],[.001,2.444]]
  add(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),40),m.cream,x,0,pos)
  cyl(.212,.212,.015,x,2.561,pos,style===-1?m.flute:m.oiled,40)
  cyl(.024,.016,.045,x,2.435,pos,m.oiled,22)
 }
}
function glazing(g,m,z,sign,a,b,sill,split,interior=false){
 const {box,plane}=kit(g),w=b-a,x=(a+b)/2,h=2.315-sill,y=(sill+2.315)/2
 const mid=z-sign*.054
 for(const [l,r] of [[-5.86,a],[b,-2.19]])box(r-l,2.71,.108,(l+r)/2,1.355,mid,m.wall)
 box(w,sill,.1079,x,sill/2,mid,m.wall)
 box(w,.395,.1079,x,2.5125,mid,m.wall)
 box(w+.02,.022,.159,x,sill,mid+sign*.024,m.stone,.002)
 for(const p of [a+.026,split,b-.026])box(.052,h,.061,p,y,mid,m.frame)
 for(const p of [sill+.027,2.292])for(const [l,r] of [[a+.052,split-.026],[split+.026,b-.052]])
  box(r-l,.047,.061,(l+r)/2,p,mid,m.frame)
 const c=(a+split)/2
 box(split-a-.078,.051,.056,c,1.01,mid,m.frame)
 for(let j=0;j<8;j++)box(split-a-.074,.02,.022,c,1.105+j*.144,mid+sign*.05,m.frame)
 for(const [p,k] of [[a+.181,1.463],[split-.114,1.614]])box(.017,.161,.022,p,k,mid+sign*.05,m.frame)
 box(.027,.158,.046,split-.062,1.438,mid+sign*.048,m.frame,.006)
 box(.113,.019,.036,split-.103,1.444,mid+sign*.068,m.frame,.006)
}
function doorway(g,m,a,b,z,x0=-5.86){
 const {box,cyl}=kit(g)
 for(const [l,r] of [[x0,a],[b,-2.19]])if(r-l>.001)box(r-l,2.71,.12,(l+r)/2,1.355,z-.06,m.wall)
 box(b-a,.46,.12,(a+b)/2,2.48,z-.06,m.wall)
 for(const x of [a,b])box(.032,2.235,.139,x,1.1175,z-.06,m.trim,.0025)
 box(b-a+.031,.032,.139,(a+b)/2,2.251,z-.06,m.trim,.0025)
 // Door against the right cheek, including the recessed linear grip detail.
 const center=z-.128-(b-a-.042)*.5
 box(.045,2.218,b-a-.042,b-.051,1.12,center,m.trim,.003)
 const latch=center-(b-a-.042)/2+.088
 for(let i=-3;i<=3;i++)box(.003,2.213,.003,b-.073,1.121,latch+i*.012,m.stone)
 for(const y of [.915,1.016])cyl(.029,.029,.011,b-.081,y,latch,m.frame,18).rotation.z=half
 cyl(.009,.009,.049,b-.111,1.016,latch,m.frame,14).rotation.z=half
 cyl(.013,.012,.129,b-.129,1.016,latch+.056,m.darkWood,18).rotation.x=half
 for(const y of [.172,1.818,2.058])box(.021,.104,.023,b-.029,y,z-.138,m.frame)
}
function secondary(g,m,rects){
 const {box}=kit(g)
 const {room:z,laundry:back,lo:a,hi:b,sill,head}=partition
 const mid=(a+b)/2, depth=z-back,center=(z+back)/2
 floor(g,m,z,1.08)
 ceiling(g,m,-2.25,.96,-5.65,-2.69,0)
 box(.13,2.71,3.21,-5.925,1.355,-.645,m.wall)
 box(.055,2.71,3.21,-2.1675,1.355,-.645,m.wall)
 box(.021,.054,3.21,-2.205,.027,-.645,m.wood)
 box(.1525,2.71,.26,-2.11375,1.355,-2.23,m.wall)
 // This window looks into the laundry. Only the exterior bedroom has a deep bay.
 for(const [l,r] of [[-5.86,a],[b,-2.19]])
  box(r-l,2.71,depth,(l+r)/2,1.355,center,m.wall)
 box(b-a,sill,depth,mid,sill/2,center,m.wall)
 box(b-a,2.71-head,depth,mid,(2.71+head)/2,center,m.wall)
 box(b-a+.006,.022,depth+.037,mid,sill,center,m.stone,.002)
 box(3.64,.052,.018,-4.022,.026,z+.009,m.wood)
 doorway(g,m,-3.35,-2.46,1.08)
 box(2.50,.054,.019,-4.605,.027,.949,m.wood)
 headwall(g,m,z,.957,-.59,1.8)
 bed(g,m,-.59,1.8)
 for(const sign of [-1,1]){
  drape(g,m,mid+1.056*sign,z+.165,.251,2.41,5)
  drape(g,m,mid+.498*sign,z+.086,1.002,2.42,8,true)
 }
 wardrobe(g,m,-2.19,-.16,1.142,3,PI,true)
 desk(g,m,-2.19,-1.375,1.289,-1)
 chair(g,m,-3.046,-1.319,-1)
 rects.push([-5.92,-2.19,back,z+.088],
  [-5.94,-5.798,-2.11,.961],[-5.86,-3.35,.96,1.08],[-2.46,-2.19,.96,1.08],
  [-2.54,-2.18,.11,1.059],[-2.74,-2.19,-2.14,.41],[-2.192,-2.15,-2.1,.96])
}
// The dressing table meets the FRONT plane of the wardrobe, rather than
// continuing behind it. Both the narrow window and the bed face +X.
// The deep return on the right is open towards the bed (+Z), with two niches.
function writingCorner(g,m){
 const {box,cyl,plane,shadow}=kit(g)
 const lo=4.67, hi=5.744, a=4.956, b=5.487, mid=(a+b)/2
 const plank=(x1,x2,y1,y2,z1,z2,mat=m.oiled,r=0)=>box(x2-x1,y2-y1,z2-z1,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,mat,r)
 // Full-height walnut lining and a real, recessed opening.
 plank(-6,-5.86,0,2.71,4.16,a,m.wall)
 plank(-6,-5.86,0,2.71,b,bedsideBay.rear,m.wall)
 plank(-6,-5.86,0,.893,a,b)
 plank(-6,-5.86,2.235,2.71,a,b)
 plank(-5.86,-5.802,0,.893,lo,hi)
 plank(-5.86,-5.802,.893,2.454,lo,a)
 plank(-5.86,-5.802,.893,2.454,b,5.598)
 plank(-5.86,-5.802,2.235,2.454,a,b)
 plank(-5.86,-5.802,.893,1.215,5.598,hi)
 plank(-5.937,-5.802,.893,.908,a,b)
 plank(-5.937,-5.802,2.218,2.235,a,b)
 for(const z of [a+.008,b-.008])box(.133,1.31,.016,-5.869,1.563,z,m.oiled)
 for(const z of [a+.037,b-.037])box(.054,1.31,.042,-5.944,1.563,z,m.frame)
 for(const y of [.928,2.198])box(.054,.04,b-a-.116,-5.944,y,mid,m.frame)
 for(let i=0;i<8;i++)box(.021,.016,b-a-.038,-5.888,1.036+.148*i,mid,m.frame,.001)
 for(const [z,y] of [[a+.159,1.258],[b-.105,1.11]])box(.022,.148,.016,-5.888,y,z,m.frame)
 box(.014,.129,.026,-5.912,1.502,a+.085,m.frame,.002)
 box(.038,.019,.021,-5.889,1.467,a+.085,m.frame,.003)
 box(.022,.018,.111,-5.862,1.467,a+.135,m.frame,.004)
 // The two drawer fronts are separated by a thin reveal under one top.
 plank(-5.801,-5.306,.729,.753,lo,hi,m.oiled,.004)
 plank(-5.798,-5.359,.596,.728,lo+.005,hi-.005,m.darkWood,.002)
 const w=(hi-lo)*.5
 for(let i=0;i<2;i++)plank(-5.359,-5.335,.597,.725,lo+i*w+.002,lo+(i+1)*w-.002,m.oiled,.002)
 // Perpendicular end cabinet, with an open cubby above the desktop.
 plank(-5.858,-5.31,.005,.729,4.161,lo,m.wall)
 plank(-5.858,-5.31,.729,1.721,4.161,4.337,m.wood)
 for(const x of [-5.813,-5.322])box(.019,.968,.329,x,1.237,4.5015,m.oiled)
 plank(-5.803,-5.332,1.222,1.24,4.337,4.664,m.oiled,.0015)
 plank(-5.858,-5.31,1.721,2.44,4.161,4.645,m.seam)
 plank(-5.858,-5.312,1.723,2.439,4.645,4.67,m.wall,.0015)
 shadow(-5.61,5.21,.852,1.49,.25)
 // Keep cabinet top below the lowered ceiling and make every door flush.
 plank(-5.31,-3.53,.012,2.435,4.161,4.646,m.seam)
 for(let j=0;j<4;j++){
  const x=-5.31+j*.445
  plank(x+.0015,x+.4435,.018,2.439,4.646,4.67,m.wall,.0015)
 }
 plank(-5.31,-3.53,0,.012,4.16,4.628,m.darkWood)
 plank(-3.53,-3.511,.012,2.44,4.16,4.669,m.wall)
 shadow(-4.43,4.642,2.25,.54,.23)
}
// The joinery ends with a narrow white panel at the concealed door. The
// opening is a clear passage, with no door leaf folded across the pegboard.
const pegLeft=-3.511, pegWidth=.99, pegRight=pegLeft+pegWidth, pegFront=4.405
function pegboard(g,m){
 const rack=wrap(g,(pegLeft+pegRight)/2,0,0,0,'房门旁洞洞板')
 const {box,cyl}=kit(rack)
 const width=pegWidth, rows=15, cols=10, pitch=width/cols
 const base=.751, top=base+rows*pitch, face=4.204, back=face-.019
 // Cut genuine through-holes. The inside edge and the shadow behind the
 // veneer remain separate even in a grazing view on a phone depth buffer.
 const points=[],uv=[],idx=[],n=12,r=.0065
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=-width/2+(i+.5)*pitch,y=base+(j+.5)*pitch,start=points.length/3
  for(let k=0;k<n;k++){
   const a=TAU*(k+.5)/n,dx=Math.cos(a),dy=Math.sin(a)
   const edge=pitch*.5/Math.max(Math.abs(dx),Math.abs(dy))
   for(const [s,z] of [[edge,face],[r,face],[r,face],[r,back]]){
    points.push(x+dx*s,y+dy*s,z)
    uv.push((x+dx*s)/width+.5,(y+dy*s-base)/(top-base))
   }
   const p=start+k*4,q=start+(k+1)%n*4
   idx.push(p,q,p+1,q,q+1,p+1,p+2,q+2,p+3,q+2,q+3,p+3)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 add(rack,geo,m.oiled,0,0,0).userData.memberUV=true
 box(width,top-base,.018,0,(base+top)/2,back-.009,std(0x251813))
 for(const j of [9,11])for(let i=0;i<cols;i++){
  cyl(.0062,.0062,.056,(i+.5-cols/2)*pitch,base+(j+.5)*pitch,face+.02,m.wood,12).rotation.x=half
 }
 box(width,2.443-top,.239,0,(2.443+top)/2,4.2815,m.wall)
 box(width,.023,.243,0,base-.0115,4.2835,m.oiled,.002)
 box(width,.713,.217,0,.3715,4.2705,m.seam)
 for(let i=-1;i<=1;i++)box(width/3-.003,.707,.023,i*width/3,.3715,4.3905,m.wall,.0015)
 const end=-2.19-pegRight, cx=(width+end)/2
 box(end,2.443,.216,cx,1.2215,4.27,m.wall)
 box(end-.003,2.422,.024,cx,1.227,4.39,m.wall,.0015).name='洞洞板右侧白柜'
}
// A floor-level recess, not a projecting window board. The opening starts at
// the headboard return. Its rear frame and the curtains sit beyond that line.
const bedsideBay={left:-5.49,right:-2.95,front:8.25,rear:8.97,curtain:8.815}
function bedsideRecess(g,m,rects){
 const {left:a,right:b,front:f,rear:z,curtain}=bedsideBay
 const w=b-a,mid=(a+b)/2,d=z-f,center=(z+f)/2
 const {box,plane,cyl}=kit(g)
 // No overlapping floor quads. Oak UVs are generated in world coordinates.
 plane(w,d,mid,0,center,m.floor.clone(),0,-half).name='餐厅旁卧室 · 窗洞地板'
 box(-2.19-b,2.71,d,(b-2.19)/2,1.355,center,m.wall)
 box(-2.19-b,.052,.018,(b-2.19)/2,.026,f-.009,m.wood)
 box(.018,.052,d,b-.009,.026,center,m.wood)
 // The open walnut column faces the foot of the bed. Only the short rear
 // return is plaster. The entrance and all shelf openings stay clear.
 const sw=a+5.86,sx=(a-5.86)/2,depth=.33,soffit=2.32
 box(sw,soffit,d-depth,sx,soffit/2,f+(d+depth)/2,m.wall)
 box(.018,soffit,depth,-5.851,soffit/2,f+depth/2,m.wood)
 for(const side of [-1,1])box(sw-.018,soffit,.017,sx+.009,soffit/2,f+depth/2+side*(depth-.017)/2,m.wood)
 box(sw-.018,.032,depth-.034,sx+.009,.016,f+depth/2,m.oiled)
 for(let j=1;j<=6;j++)box(sw-.018,.016,depth-.034,sx+.009,.024+j*.38,f+depth/2,m.oiled)
 box(b+5.86,2.71-soffit,d,(b-5.86)/2,(soffit+2.71)/2,center,m.trim)
 for(const side of [-1,1]){
  cyl(.041,.041,.004,mid+side*.581,soffit-.002,f+.207,m.frame,24)
  cyl(.026,.026,.002,mid+side*.581,soffit-.005,f+.207,m.flute,24)
 }
 glazing(g,m,z,-1,a+.115,b-.115,.584,-4.82)
 box(w,.052,.018,mid,.026,z-.009,m.wood)
 box(w,.027,.092,mid,soffit-.0135,curtain,m.trim)
 for(const s of [-1,1])drape(g,m,mid+s*w/4,curtain,w/2,2.276,9,true)
 rects.push([-5.86,a,f,z+.108],[b,-2.19,f,z+.108],[a,b,curtain-.055,z+.108])
}
function nightstand(g,start,x,z,up){
 const parts=g.children.slice(start),unit=wrap(g,x,z,0,0,'床头柜')
 for(const mesh of parts){mesh.position.x-=x;mesh.position.z-=z;unit.add(mesh)}
 unit.userData.piece={id:up?'side-up':'side-north',name:'床头柜',view:up?8:7,w:.45,d:up?.352:.414}
 kit(unit).shadow(0,0,.78,.67,.58)
}
function kitchenBedroom(g,m,rects){
 const {box}=kit(g)
 const f=bedsideBay.front
 floor(g,m,4.04,f)
 ceiling(g,m,4.16,f,-5.59,-2.465,1)
 // The stair wall owns the first 100 mm. Continue above the shower
 // with its own return and keep the bedroom lining flat at z=4.16.
 box(1.65,2.71,.10,-5.035,1.355,4.09,m.wall)
 box(3.67,2.71,.02,-4.025,1.355,4.15,m.wall)
 box(.05,2.71,f-4.9,-2.165,1.355,(4.9+f)/2,m.wall)
 box(.023,.052,f-4.9,-2.201,.026,(4.9+f)/2,m.wood)
 writingCorner(g,m)
 bedsideRecess(g,m,rects)
 headwall(g,m,5.744,f,6.705,1.8)
 box(.012,.084,.167,-5.794,1.034,5.68,m.flute,.004)
 for(const i of [-1,0,1])box(.005,.074,.05,-5.786,1.034,5.68+i*.054,m.seam)
 bed(g,m,6.705,1.8)
 chair(g,m,-4.951,5.19,1)
 // Low nightstand between the left edge of the mattress and the display column.
 const start=g.children.length
 box(.426,.414,.401,-5.572,.215,7.945,m.darkWood,.012)
 box(.441,.024,.412,-5.569,.431,7.945,m.oiled,.006)
 for(const y of [.126,.320])box(.018,.19,.389,-5.353,y,7.945,m.wood,.003)
 nightstand(g,start,-5.569,7.945,false)
 pegboard(g,m)
 rects.push([-5.86,-2.19,4.04,4.166],[-5.86,-5.80,4.16,f],[-2.19,-2.10,4.9,f],
  [-5.86,-5.306,4.16,5.744],[-5.31,pegLeft,4.16,4.67],[pegLeft,-2.19,4.16,pegFront])
}
export function buildBedrooms(m){
 const p=palette(m), rects=[], upper=[]
 secondary(wrap(m.group,0,0,0,0,'一层 · 阳台侧次卧'),p,rects)
 kitchenBedroom(wrap(m.group,0,0,0,0,'一层 · 厨房侧卧室'),p,rects)
 const master=wrap(m.group,0,0,0,2.95,'二层 · 主卧')
 if(typeof suite==='function')suite(master,p,upper)
 if(typeof enSuite==='function')enSuite(wrap(m.group,0,0,0,2.95,'二层 · 主卫'),p,upper)
 return {rects,upper}
}

// The arched borrowed light opens into the stair void. Across the passage a
// second, inverted pane screens the nightstand. Each is cut through its own wall.
function landingPane(g,m,x,z,w,inverted){
 const a=wrap(g,x,z,0,0,inverted?'床侧下圆压花屏':'楼梯间拱形借光窗')
 const {box}=kit(a),r=inverted?.395:.391,b=inverted?.535:.757,t=inverted?2.429:2.217
 const offset=inverted?.202:0
 function contour(k,Shape){
  const q=new Shape(),rr=r-k
  if(inverted){
   q.moveTo(offset-rr,t-k);q.lineTo(offset-rr,b+r);q.absarc(offset,b+r,rr,PI,TAU,false)
   q.lineTo(offset+rr,t-k);q.closePath()
  }else{
   q.moveTo(rr,b+k);q.lineTo(rr,t-r);q.absarc(0,t-r,rr,0,PI,false)
   q.lineTo(-rr,b+k);q.closePath()
  }
  return q
 }
 function slab(shape,depth,mat){
  const geo=new T.ExtrudeGeometry(shape,{depth,curveSegments:25,bevelEnabled:true,bevelThickness:.0018,bevelSize:.0018,bevelSegments:2})
  const p=add(a,geo,mat,0,0,-depth/2)
  p.userData.large=true
 }
 const sh=new T.Shape(),h=2.452
 sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h);sh.lineTo(-w/2,h);sh.closePath()
 sh.holes.push(contour(0,T.Path));slab(sh,inverted?.123:.112,m.wall)
 const border=inverted?.016:.029
 const rim=contour(0,T.Shape);rim.holes.push(contour(border,T.Path))
 slab(rim,inverted?.125:.126,inverted?m.trim:m.darkWood)
 const bead=contour(border,T.Shape);bead.holes.push(contour(border+.006,T.Path))
 slab(bead,.041,inverted?m.pale:m.wood)
 // Irregular pebbled mouldings. Use the same tint as the milky white and
 // walnut frames respectively, with short-range changes in gloss and relief.
 const rgen=randomSeq(1381),c=ctx(256,256)
 const pic=c.createImageData(256,256),grid=32,points=[]
 for(let j=0;j<grid*grid;j++)points.push([rgen()*.8+.1,rgen()*.8+.1])
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const u=x/8,v=y/8
  let d1=9,d2=9
  for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++)for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++){
   const p=points[((j+grid)%grid)*grid+(i+grid)%grid]
   const dist=(u-i-p[0])**2+(v-j-p[1])**2
   if(dist<d1){d2=d1;d1=dist}else if(dist<d2)d2=dist
  }
  const h=.34+.48*(1-Math.exp(-6*(d2-d1)))+.18*rgen()
  const off=4*(x+256*y)
  pic.data[off]=pic.data[off+1]=pic.data[off+2]=Math.floor(h*255);pic.data[off+3]=255
 }
 c.putImageData(pic,0,0)
 const frost=tex(c);frost.wrapS=frost.wrapT=T.RepeatWrapping;frost.repeat.set(3.8,3.8)
 const mat=std(inverted?0xd2cac1:0xa99f95,.185,.25,{map:frost,bumpMap:frost,bumpScale:.004,transparent:true,opacity:.813,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.92})
 const pane=add(a,new T.ShapeGeometry(contour(border+.004,T.Shape),36),mat)
 pane.name=inverted?'床边压花玻璃':'梯间压花玻璃'
 box(w,.054,inverted?.136:.13,0,.027,0,m.wood)
}
// Hinged separately from the baked walls. A visible, closed panel is at angle
// zero. It swings into the bedroom, stopping before the handle hits the glass.
export function addLandingDoor(root,m){
 const leaf=wrap(root,-3.31,.943,0,2.95,'主卧房门')
 const {box,cyl}=kit(leaf)
 const paint=std(0xf9f6ec,.49),edge=std(0xd5cfc0,.53)
 const black=std(0x222123,.37,.56),oak=m.darkWood.clone()
 oak.color.setHex(0x774131)
 box(.044,2.222,.825,.027,1.122,-.4125,paint,.003)
 box(.017,.146,.003,.027,1.011,-.825,black,.001)
 box(.015,.023,.006,.027,1.035,-.828,edge,.002)
 for(const s of [-1,1]){
  const face=.027+s*.022
  for(let j=0;j<10;j++){
   const z=-.789+.0116*j
   for(const [y,h] of [[.392,.76],[1.764,.936]])box(.0017,h,.0023,face+s*.00045,y,z,edge)
  }
  cyl(.018,.018,.026,face+s*.013,.126,-.646,black,20).rotation.z=half
  box(.0015,2.216,.0035,face,1.122,-.795,edge,.0004)
  for(const [y,r] of [[1.041,.027],[.947,.023]]){
   cyl(r,r,.008,face+s*.004,y,-.753,black,36).rotation.z=half
  }
  cyl(.011,.012,.049,face+s*.03,1.041,-.753,black,28).rotation.z=half
  cyl(.011,.011,.016,face+s*.053,1.041,-.748,black,28).rotation.x=half
  cyl(.012,.016,.113,face+s*.053,1.041,-.687,oak,32).rotation.x=half
  cyl(.015,.016,.004,face+s*.053,1.041,-.631,black,32).rotation.x=half
  box(.008,.006,.022,face+s*.011,.947,-.753,s<0?black:edge,.002)
 }
 for(const y of [.19,1.813,2.046])box(.004,.099,.053,.004,y,-.024,black,.001)
 leaf.visible=false
 return leaf
}
function landing(g,m,rects){
 const {box,cyl,shadow}=kit(g)
 // 全览 77–83 秒。顶步先到平台，向左穿过卧室门，正对抽屉柜。
 // The new master jamb continues the inner string wall; the far side is a
 // closed wall backed by a wardrobe rather than the old straight-ahead door.
 box(1.104,2.71,.094,-2.742,1.355,-.025,m.wall)
 box(.969,.053,.014,-2.6955,.0265,.03,m.wood)
 box(.014,.053,1.049,-2.204,.0265,.554,m.wood)
 const jamb=-3.2365,lo=.095,hi=.971,mid=(lo+hi)/2
 box(.113,2.71,.074,jamb,1.355,.059,m.wall)
 box(.113,2.71,.109,jamb,1.355,1.0255,m.wall)
 box(.113,.453,.876,jamb,2.4835,mid,m.wall)
 for(const z of [lo,hi])box(.146,2.241,.038,jamb,1.1205,z,m.trim,.003)
 box(.146,.038,.912,jamb,2.26,mid,m.trim,.003)
 for(const y of [.19,1.813,2.046]){
  box(.062,.103,.004,-3.278,y,hi-.021,m.frame,.002)
  cyl(.007,.007,.105,-3.31,y,hi-.028,m.frame,16)
 }
 box(.056,.106,.005,jamb,1.031,lo+.021,m.frame,.002)
 box(.022,.042,.004,jamb,1.031,lo+.024,m.flute,.001)
 for(const y of [.992,1.07])cyl(.003,.003,.003,jamb,y,lo+.024,m.flute,12).rotation.x=half
 // Short white cheek, switch and thermostat immediately to the right on entry.
 box(.026,2.456,.155,-3.305,1.228,.006,m.trim,.002)
 box(.022,.109,.101,-3.328,1.306,.001,m.trim,.004)
 box(.025,.119,.103,-3.328,1.439,.001,m.pale,.004)
 box(.008,.061,.078,-3.341,1.454,.001,m.frame)
 for(let i=-1;i<=1;i++)box(.007,.012,.017,-3.342,1.401,.001+.025*i,m.flute)
 // Window between bedroom and stairwell, its own walnut frame and low outlet.
 landingPane(g,m,-3.748,1.020,.909,false)
 box(.908,.258,.117,-3.748,2.581,1.02,m.wall)
 box(.088,.087,.009,-4.018,.292,.957,m.trim,.003)
 cyl(.014,.014,.019,-4.017,.292,.946,m.frame).rotation.x=half
 // Bathroom opening is right of the arch as seen from inside the bedroom.
 for(const [a,b] of [[-5.86,-5.298],[-4.457,-4.203]])box(b-a,2.71,.12,(a+b)/2,1.355,1.02,m.wall)
 box(.841,.452,.12,-4.8775,2.484,1.02,m.wall)
 for(const x of [-5.298,-4.457])box(.037,2.2415,.143,x,1.12075,1.02,m.trim,.003)
 box(.876,.039,.143,-4.8775,2.261,1.02,m.trim,.002)
 for(const [a,b] of [[-5.86,-5.319],[-4.436,-4.203]])box(b-a,.054,.014,(a+b)/2,.027,.953,m.wood)
 // Separate panel on the near side of the passage. It ends before the open
 // route from the bedroom door. The rounded slot is next to the free edge.
 landingPane(g,m,-5.118,-.076,1.48,true)
 box(.065,2.43,.032,-5.746,1.215,-.15,m.trim,.003)
 box(1.48,.256,.124,-5.118,2.58,-.076,m.trim)
 box(2.548,.189,1.16,-4.585,2.5435,.383,m.trim)
 box(2.552,.258,.094,-4.584,2.58,-.236,m.trim)
 box(2.265,.12,.012,-4.578,2.539,-.288,m.frame)
 for(let i=0;i<7;i++)box(2.27,.008,.014,-4.578,2.483+.018*i,-.301,m.trim)
 box(1.105,.133,1.059,-2.742,2.634,.551,m.trim)
 for(const x of [-4.118,-5.396]) {
  cyl(.043,.043,.012,x,2.444,.363,m.frame,28)
  cyl(.029,.029,.009,x,2.439,.363,m.flute,28)
 }
 // Fitted dresser. The narrow face frame touches both returns of the niche.
 const cz=.472
 box(.38,.849,.963,-5.665,.439,cz,m.darkWood,.002)
 for(const y of [.021,.877])box(.427,.016,.969,-5.646,y,cz,m.oiled,.002)
 for(const s of [-1,1])box(.417,.84,.015,-5.651,.449,cz+s*.477,m.oiled,.0015)
 box(.411,.013,.95,-5.651,.0065,cz,m.darkWood)
 for(let j=0;j<3;j++){
  const y=.169+.280*j
  box(.028,.015,.953,-5.44,y-.139,cz,m.wood,.0015)
  for(const s of [-1,1]){
   box(.02,.275,.464,-5.452,y,cz+.234*s,m.oiled,.0015)
   box(.018,.265,.014,-5.436,y,cz+.1*s,m.wood,.002)
   box(.013,.263,.018,-5.425,y,cz+.1*s,m.wood,.003)
  }
 }
 shadow(-5.626,.476,.937,1.27,.31)
 rects.push([-5.86,-4.372,-.144,-.009],[-5.86,-5.423,-.009,.962],
  [-5.86,-5.298,.95,1.09],[-4.457,-3.18,.95,1.08],[-3.31,-3.18,-.071,.115],
  [-3.19,-2.19,-.072,.031],[-3.321,-3.18,.95,1.08])
}
function suite(g,m,rects){
 const {box}=kit(g)
 floor(g,m,-4.68,1.08);ceiling(g,m,-4.68,.96,-5.617,-2.661,-1)
 for(const x of [-5.92,-2.13])box(.12,2.712,5.64,x,1.356,-1.86,m.wall)
 for(const x of [-5.85,-2.20]) box(.019,.052,5.64,x,.026,-1.86,m.wood)
 landing(g,m,rects)
 // Walnut desk cut into the headboard run, warm pin-tucked bed and split wardrobe.
 const z=-1.575,d=2.0
 headwall(g,m,-2.669,-.113,z,d)
 bed(g,m,z,d,true)
 const start=g.children.length
 box(.419,.445,.345,-5.534,.235,-.323,m.darkWood,.016)
 box(.427,.026,.352,-5.534,.456,-.323,m.oiled,.007)
 box(.012,.137,.33,-5.323,.368,-.323,m.wood,.003)
 nightstand(g,start,-5.534,-.323,true)
 desk(g,m,-5.86,-3.474,1.61,1,'window')
 box(.249,2.417,.143,-5.731,1.2085,-4.350,m.trim)
 wardrobe(g,m,-2.19,-1.046,1.91,4,PI)
 wardrobe(g,m,-2.19,-3.404,1.892,4,PI)
 // Fit the open shelving between the two wardrobe ends.
 const nicheZ=(-2.001-2.458)/2, span=.457, clear=span-2*.017
 box(.192,2.427,clear,-2.294,1.218,nicheZ,m.wood)
 for(const s of [-1,1])box(.512,2.433,.017,-2.446,1.217,nicheZ+s*(span-.017)/2,m.wood)
 for(let i=0;i<5;i++)box(.306,.016,clear,-2.543,.79+.388*i,nicheZ,m.wood)
 box(.024,.767,clear-.003,-2.686,.396,nicheZ,m.wall)
 box(.024,.487,clear-.003,-2.686,2.153,nicheZ,m.wall)
 box(.494,.013,span,-2.437,2.4475,nicheZ,m.wall)
 glazing(g,m,-4.68,1,-5.274,-2.705,.132,-4.683)
 box(3.666,.052,.027,-4.024,.026,-4.666,m.wood)
 box(3.134,.143,.295,-4.046,2.365,-4.423,m.trim)
 box(2.913,.014,.017,-4.057,2.298,-4.458,m.alloy)
 for(const s of [-1,1]){
  drape(g,m,-4.025+1.316*s,-4.470,.252,2.277,5)
  drape(g,m,-4.025+1.146*s,-4.528,.16,2.277,4,true)
 }
 rects.push([-6,-5.856,-4.69,1.08],[-2.19,-2.09,-4.69,1.08],[-5.86,-2.19,-4.79,-4.399],
 [-5.86,-5.305,-4.463,-2.666],[-2.7,-2.19,-4.36,-.09])
}

import {Reflector} from 'three/addons/objects/Reflector.js'
function enSuite(g,m,rects){
 const {box,cyl,shadow}=kit(g)
 const tile=std(0xd3cec7,.45),grout=std(0xaba8a4,.55)
 const glass=std(0xaac2c8,.094,.16,{opacity:.18,transparent:true,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.66})
 const chrome=std(0xc9c9c7,.17,.9,{envMapIntensity:1.45})
 const porcelain=std(0xfffdfa,.23,.02),silver=std(0xeeeae3,.28,.21)
 const disc=(x,y,z,r,d,mat=chrome)=>{
  const a=cyl(r,r,d,x,y,z,mat,24)
  a.rotation.x=half;return a
 }
 // 03:00–03:08. The return next to the staircase and the tiled back wall
 // consume part of the shell. Keep this opening aligned with the public WC.
 const left=-4.35,right=-5.86,front=1.08,rear=4.0
 const width=left-right,depth=rear-front,middle=(right+left)/2
 box(width+.06,.055,depth+.04,middle,-.031,front+depth/2,grout)
 for(let i=0;i<2;i++)for(let j=0;j<4;j++)
  box(width/2-.0013,.012,depth/4-.0013,right+(i+.5)*width/2,-.006,front+(j+.5)*depth/4,tile)
 box(.796,.015,.134,-4.8775,.008,1.058,m.stone,.002)
 box(width,.15,depth,middle,2.477,front+depth/2,m.trim)
 box(.144,2.406,depth,left+.072,1.203,front+depth/2,tile)
 box(1.701,2.406,.14,-5.0605,1.203,rear+.07,tile)
 bathroomWall(g,{tile,frame:m.frame,stone:porcelain},0,2.406,front,rear)
 // Narrow pipe chase, on the window side of the shower mixer.
 box(.216,2.4,.132,right+.108,1.2,rear-.066,tile)
 box(.265,.019,.923,middle,2.392,2.51,m.trim,.002)
 box(.207,.007,.882,middle,2.379,2.51,basic(0xfffdf8))
 for(const s of [-1,1])box(.005,.006,.886,middle+.114*s,2.381,2.51,grout)
 for(const x of [-4.795,-5.415])box(.0014,.003,depth,x,2.401,front+depth/2,grout)
 // Straight fixed glass wings and two sliding panels on a radiused track.
 // Arc parameter goes from the vanity side towards the window.
 const edge=-4.924,lip=2.985,r=.487,cx=edge-r,cz=lip+r
 const point=(a,h=r)=>[cx+Math.cos(a)*h,cz-Math.sin(a)*h]
 const rail=silver.clone();rail.side=T.DoubleSide
 const corner=(radius,height,y,a,b,mat)=>{
   const geom=new T.CylinderGeometry(radius,radius,height,32,1,true,half+a,b-a)
   return add(g,geom,mat,cx,y,cz)
 }
 const post=(x,z,a=0)=>box(.017,2.045,.021,x,1.055,z,silver,.003).rotation.y=a
 for(const y of [.027,2.091]){
  box(.027,.04,rear-cz,edge,y,(rear+cz)/2,silver)
  box(cx-right,.04,.027,(cx+right)/2,y,lip,silver)
  for(const sign of [-1,1]){
   corner(r+.0135*sign,.04,y,0,half,rail)
   const cap=new T.RingGeometry(r-.0135,r+.0135,32,1,0,half)
   add(g,cap,rail,cx,y+.02*sign,cz).rotation.x=-half
  }
 }
 box(.008,2.024,rear-cz,edge,1.059,(cz+rear)/2,glass)
 box(cx-right,2.024,.008,(cx+right)/2,1.059,lip,glass)
 post(edge,rear-.011);post(edge,cz);post(right+.011,lip,half);post(cx,lip,half)
 for(const direction of [1,-1]){
  const a=direction>0?0:half,b=a+direction*.286
  corner(r,2.024,1.059,Math.min(a,b),Math.max(a,b),glass)
  post(...point(b),b)
  const p=b-direction*.091
  const [x,z]=point(p,r+.059),[xx,zz]=point(p,r+.03)
  box(.017,.454,.022,x,1.115,z,silver,.004).rotation.y=p
  for(const y of [.899,1.331])box(.061,.021,.022,xx,y,zz,silver,.003).rotation.y=p
 }
 const x=-5.274
 box(.116,.005,.099,x,.003,3.929,m.frame,.002)
 for(let k=0;k<8;k++)box(.007,.002,.087,x-.048+k*.0137,.006,3.929,chrome)
 disc(x,1.09,3.989,.079,.024)
 disc(x,1.09,3.956,.024,.047)
 cyl(.008,.008,.099,x,1.046,3.939,chrome,14)
 disc(x,2.013,3.986,.039,.028)
 path(g,[[x,2.013,3.995],[x,2.013,3.729],[x,2.009,3.69],[x,1.978,3.684]],.011,chrome)
 cyl(.105,.109,.017,x,1.965,3.684,chrome,36)
 cyl(.096,.096,.003,x,1.956,3.684,grout,36)
 disc(x-.12,1.566,3.960,.021,.08)
 cyl(.013,.012,.171,x-.12,1.564,3.914,chrome,16).rotation.x=-.21
 disc(x-.12,1.687,3.891,.055,.024).rotation.x=1.32
 disc(x-.12,1.684,3.877,.049,.005,grout).rotation.x=1.32
 path(g,[[x-.12,1.489,3.934],[x-.12,.966,3.906],[x-.08,.72,3.89],[x+.086,.734,3.93],[x+.06,1.036,3.975]],.006,chrome)
 // One-piece toilet facing into the room, with an oval front.
 const wc=2.479
 const capsule=(x0,x1,w,y,d,mat)=>{
  const s=new T.Shape()
  s.moveTo(x0,wc-w);s.lineTo(x1,wc-w);s.absarc(x1,wc,w,-half,half,false)
  s.lineTo(x0,wc+w);s.closePath()
  const shape=new T.ExtrudeGeometry(s,{depth:d,bevelSize:.01,bevelThickness:.006,bevelSegments:3,curveSegments:22})
  add(g,shape,mat,0,y+d,0).rotation.x=half
 }
 capsule(-5.804,-5.405,.146,.005,.261,porcelain)
 capsule(-5.807,-5.362,.17,.266,.119,porcelain)
 capsule(-5.801,-5.363,.166,.391,.02,m.frame)
 capsule(-5.653,-5.362,.169,.418,.02,porcelain)
 box(.14,.054,.358,-5.734,.413,wc,m.frame,.017)
 box(.06,.004,.095,-5.723,.442,wc+.045,silver,.002)
 shadow(-5.51,wc,.996,.628,.36,.004)
 // The wall outlets sit in a narrow slot left of the fixed shower return.
 const vx=-4.636,bz=3.762
 box(.53,.485,.435,vx,.548,3.774,m.darkWood,.005)
 for(const y of [.425,.67])box(.528,.237,.024,vx,y,3.541,m.wood,.002)
 shadow(vx,3.711,1.012,.888,.46,.005)
 const sh=new T.Shape()
 sh.moveTo(-.268,-.23);sh.lineTo(.268,-.23);sh.lineTo(.268,.23);sh.lineTo(-.268,.23);sh.closePath()
 const contour=new T.Path()
 contour.moveTo(-.153,-.153);contour.lineTo(.153,-.153)
 contour.quadraticCurveTo(.214,-.153,.214,-.092);contour.lineTo(.214,.092)
 contour.quadraticCurveTo(.214,.153,.153,.153);contour.lineTo(-.153,.153)
 contour.quadraticCurveTo(-.214,.153,-.214,.092);contour.lineTo(-.214,-.092)
 contour.quadraticCurveTo(-.214,-.153,-.153,-.153);contour.closePath()
 sh.holes.push(contour)
 const top=new T.ExtrudeGeometry(sh,{depth:.056,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:7})
 add(g,top,porcelain,vx,.846,bz).rotation.x=half
 const loop=contour.getPoints(9),pos=[],idx=[]
 for(const [j,[h,k]]of [[.846,1],[.809,.985],[.751,.92],[.734,.835],[.725,0]].entries()){
  for(let i=0;i<loop.length;i++){
   pos.push(loop[i].x*k,h,loop[i].y*k)
   if(i&&j){
    const v=j*loop.length+i,b=v-loop.length
    idx.push(b-1,b,v,v,v-1,b-1)
   }
  }
 }
 const bowl=new T.BufferGeometry(); bowl.setAttribute('position',new T.Float32BufferAttribute(pos,3));bowl.setIndex(idx);bowl.computeVertexNormals()
 const glaze=porcelain.clone();glaze.side=T.DoubleSide
 add(g,bowl,glaze,vx,0,bz)
 cyl(.026,.026,.006,vx,.732,bz,chrome,18)
 for(const xx of [vx,vx+.107])disc(xx,1.088,3.988,.031,.024)
 path(g,[[vx,1.088,3.995],[vx,1.088,3.825],[vx,1.084,3.779],[vx,1.05,3.765]],.012,chrome)
 disc(vx+.107,1.088,3.952,.02,.048)
 cyl(.007,.007,.078,vx+.107,1.052,3.936,chrome,12)
 box(.532,.955,.079,vx,1.765,3.955,grout,.002)
 const mirror=new Reflector(new T.PlaneGeometry(.526,.949),{color:0xb4b6b9,textureWidth:288,textureHeight:504,clipBias:.003,multisample:0})
 mirror.name='二楼盥洗镜';mirror.rotation.y=PI;mirror.position.set(vx,1.765,3.913)
 const reflect=mirror.onBeforeRender
 mirror.onBeforeRender=function(renderer,scene,camera){
  if(renderer.getRenderTarget()||camera.position.y<2.95||camera.position.z<.1||camera.position.x> -3.54)return
  reflect.call(this,renderer,scene,camera)
 }
 g.add(mirror)
 rects.push([right-.14,right,front,rear],[left,left+.15,front,rear],[right,left,rear,rear+.14],
  [right,-5.176,wc-.18,wc+.18],[right,cx,lip-.014,rear],[cx,edge+.014,cz,rear],
  [edge,left,3.524,rear])
 // Follow the curved edge in plan rather than blocking the whole corner.
 for(let i=0;i<8;i++){
  const [x]=point(i*half/8,r+.014),[,z]=point((i+1)*half/8,r+.014)
  rects.push([cx,x,z,cz])
 }
}
