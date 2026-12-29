import * as T from 'three'
import {add,kit,PI,half,std,path,basic,ctx,tex} from './assets.js'
export function lightFittings(group,{frame,wood}){
 const {cyl}=kit(group)
 const brass=std(0x765746,.28,.72),cream=std(0xf0e7ce,.27,.12),metal=std(0x473428,.34,.6)
 const smoke=std(0xc8ac8c,.085,.46,{transparent:true,opacity:.52,depthWrite:false,envMapIntensity:4.8})
 smoke.name='客厅琥珀灯罩'
 const z0=-.54
 cyl(.085,.065,.045,0,2.69,z0,metal)
 cyl(.009,.009,.29,0,2.54,z0,metal)
 cyl(.034,.017,.155,0,2.42,z0,brass)
 cyl(.085,.09,.052,0,2.31,z0,metal)
 cyl(.074,.032,.034,0,2.27,z0,brass)
 for(let i=0;i<6;i++){
   const a=i*PI/3+.15, x=Math.cos(a), z=Math.sin(a)
   const points=[[.042,2.30],[.105,2.25],[.167,2.25],[.26,2.295],[.34,2.30]]
   path(group,points.map(([r,y])=>[x*r,y,z0+z*r]),.009,brass)
   const u=x*.34,v=z0+z*.34
   cyl(.05,.024,.025,u,2.318,v,metal)
   cyl(.025,.025,.05,u,2.345,v,brass)
   // Blown amber cup, pinched neck, solid socket and exposed warm filament.
   const shell=[[.028,-.072],[.045,-.067],[.064,-.05],[.075,-.025],[.077,.004],
     [.073,.033],[.066,.053],[.054,.073],[.049,.079],[.046,.079],[.046,.075]]
   const lamp=add(group,new T.LatheGeometry(shell.map(p=>new T.Vector2(...p)),40),smoke,u,2.406,v)
   smoke.side=T.DoubleSide
   const b=add(group,new T.SphereGeometry(.028,12,10),std(0xfff1d8,.2,.05,{emissive:0xffedc0,emissiveIntensity:1.83}),u,2.39,v)
   b.scale.y=1.25
   cyl(.032,.033,.007,u,2.343,v,brass)
   cyl(.015,.015,.02,u,2.359,v,metal)
   const fire=basic(0xffd185)
   for(const side of [-1,1])path(group,[[u+.008*side,2.396,v],[u+.009*side,2.424,v],[u,2.438,v],[u-.006*side,2.426,v]],.0014,fire)
 }
 // Smoked glass shaded sockets sit above the decorative stem.
 const start=group.children.length
 const z=3.10
 cyl(.044,.044,.04,0,2.69,z,cream)
 cyl(.005,.005,.50,0,2.44,z,metal)
 cyl(.033,.033,.065,0,2.19,z,cream)
 const profile=[[0,2.16],[.07,2.155],[.105,2.14],[.127,2.126],[.128,2.118],[.095,2.103],[.064,2.089],[.062,2.05],[.14,2.04],[.193,2.023],[.216,2.004],[.214,1.997],[.158,2.006],[.105,1.998],[.088,1.98],[.071,1.972],[.07,1.948],[0,1.948]]
 cream.side=T.DoubleSide
 add(group,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),56),cream,0,0,z)
 cyl(.073,.074,.036,0,2.062,z,wood)
 cyl(.079,.079,.041,0,1.945,z,wood)
 cyl(.062,.062,.002,0,1.924,z,basic(0xffefc9))
 const pendant=new T.Group();pendant.name="餐厅吊灯";pendant.add(...group.children.slice(start));group.add(pendant)
}

function sheer(group,x0,x1,loops){
 const nx=loops*12,ny=22
 const geo=new T.PlaneGeometry(1,1,nx,ny),a=geo.attributes.position
 const color=[]
 for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
   const v=i/ny,u=j/nx,b=u*loops*PI*2+.24*v*Math.cos(3*j/nx*PI)
   const x=x0+u*(x1-x0)+.014*v*Math.sin(b*1.5+v),y=2.54-v*2.52+.009*Math.sin(b*1.5)*v**3,z=-3.69+.045*Math.cos(b)+.009*Math.sin(b*2.1)+.019*v*v
   a.setXYZ(i*(nx+1)+j,x,y,z)
   const k=(.728+.17*Math.cos(b-.5)+.075*Math.sin(2*b))*(.92+.1*Math.sin(v*PI))
   color.push(k,k,k)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.computeVertexNormals()
 const c=ctx(128,128)
 c.fillStyle='#fff9ed';c.fillRect(0,0,128,128);c.fillStyle='#e8ddc8'
 for(let x=1;x<128;x+=3){c.fillRect(x,0,1,128);c.fillRect(0,x,128,1)}
 const m=tex(c);m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(loops*.45,7)
 const curtain=add(group,geo,basic(0xfffef9,{map:m,transparent:true,opacity:.74,side:T.DoubleSide,depthWrite:false,vertexColors:true}))
 curtain.renderOrder=3
}
export function windowSide(group,materials){
 const {frame,wall,wood,stone,trim}=materials,{box,plane,cyl,shadow}=kit(group)
 // Window reveal, transom, narrow right sash and grille.
 box(4.075,.15,.14,0,.075,-3.89,wall)
 box(4.075,.23,.14,0,2.46,-3.89,wall)
 box(.59,2.195,.14,-1.743,1.2475,-3.89,wall)
 box(.67,2.195,.14,1.703,1.2475,-3.89,wall)
 for(const x of [-1.432,.705,1.354])box(.046,2.22,.059,x,1.25,-3.874,frame)
 for(const y of [.166,2.335])for(const [a,b] of [[-1.409,.682],[.728,1.331]])
  box(b-a,.04,.059,(a+b)/2,y,-3.874,frame)
 box(.62,.064,.063,1.035,.95,-3.873,frame)
 for(let i=0;i<9;i++)box(.61,.021,.026,1.035,1.037+i*.151,-3.81,frame)
 box(.019,.303,.026,.902,1.49,-3.81,frame)
 box(.018,.15,.026,1.18,1.56,-3.81,frame)
 box(.103,.02,.035,.798,1.48,-3.79,frame,.007)
 box(4.075,.20,1.53,0,2.64,-3.13,trim)
 box(3.33,.024,.027,-.1,2.516,-3.689,frame)
 for(const x of [-.72,.69])cyl(.058,.058,.009,x,2.536,-2.85,frame)
 sheer(group,-1.54,-.59,7);sheer(group,1.25,1.49,3)
 // The right-hand tea counter is separate from the kitchen sink.
 box(.2,2.53,1.54,2.11,1.265,-3.13,wall)
 box(.48,2.53,.394,1.792,1.265,-2.56,wood,.003)
 box(.48,2.53,.10,1.792,1.265,-3.808,wood)
 box(.41,.78,1.018,1.787,.447,-3.259,wood)
 box(.42,.08,1.012,1.81,.04,-3.259,frame)
 for(const z of [-3.516,-3.006]){
   box(.022,.763,.506,1.566,.454,z,wood,.002)
   box(.293,.737,.506,1.855,2.158,z,wood,.004)
 }
 box(.47,.032,1.015,1.78,.851,-3.26,stone,.005)
 box(.043,.91,1.017,1.977,1.32,-3.26,stone)
 box(.013,.28,1.018,1.935,1.653,-3.26,frame)
 for(const y of [1.514,1.784])box(.292,.02,1.018,1.828,y,-3.26,frame)
 cyl(.164,.162,.008,1.753,.868,-3.272,frame)
 cyl(.153,.153,.003,1.753,.873,-3.272,std(0x121212,.36,.15))
 path(group,[[1.906,.87,-3.27],[1.906,1.168,-3.27],[1.852,1.233,-3.27],[1.77,1.185,-3.27],[1.77,1.12,-3.27]],.012,frame)
 cyl(.022,.023,.097,1.906,.908,-3.27,frame)
 shadow(1.57,-3.11,.55,1.83,.42)
}

export function marker(g,x,y,z,angle,title,small,width){
 const c=ctx(512,256)
 c.textAlign='center';c.fillStyle='#495353';c.font='500 40px "Noto Sans CJK SC",sans-serif'
 c.fillText(title,256,125);c.font='26px "Noto Sans CJK SC",sans-serif';c.fillText(small,256,179)
 c.lineWidth=3;c.strokeStyle='#626f6c';c.beginPath();c.moveTo(219,65);c.lineTo(293,65);c.stroke()
 kit(g).plane(width,width/2,x,y,z,basic(0xffffff,{map:tex(c),transparent:true,depthWrite:false}),angle)
}
