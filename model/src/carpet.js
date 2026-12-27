import * as T from 'three'
import {createRug} from './textiles.js'

// Whole carpet at one sample per 2 mm knot. Keep the decorated face and
// the woven selvages on the same map, so there are no tiling seams.
const w=1000,h=1390
const ink='#293941', sea='#355864',blue='#658589',sage='#939b79',
      wine='#874638',red='#b35f43',rose='#cc8361',gold='#c19459',
      sand='#d2ad7d',cream='#e6cfaa'
const {PI,sin,cos,min,max,round}=Math
function garden(c){
  c.lineCap='round'
  c.lineJoin='round'
  function at(x,y,r,s,f,sy=s){
    c.save()
    c.translate(x,y);c.rotate(r);c.scale(s,sy)
    f()
    c.restore()
  }
  function finish(color,edge=ink,width=2){
    if(color){c.fillStyle=color;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function oval(x,y,a,b,r,color,edge=ink,width=2){
    c.beginPath()
    c.ellipse(x,y,a,b,r,0,2*PI)
    finish(color,edge,width)
  }
  function stem(color,width,x,y,...p){
    c.beginPath()
    c.moveTo(x,y)
    c.bezierCurveTo(...p)
    finish(null,color,width)
  }
  function rosette(r,col,heart,n=8){
    for(let i=0;i<n;i++){
      const a=i*2*PI/n
      oval(r*.67*cos(a),r*.67*sin(a),r*.38,r*1.96/n,a,col,ink,1.6)
    }
    oval(0,0,r*.48,r*.48,0,heart)
    if(r>12)oval(0,0,r*.21,r*.21,0,ink)
  }
  // A recurved serrated leaf. Pairs of these shelter small flower buds.
  function feather(color,vein){
    c.beginPath()
    c.moveTo(0,0)
    c.bezierCurveTo(-7,-6,-12,-12,-12,-22)
    c.lineTo(-17,-20);c.quadraticCurveTo(-18,-30,-11,-38)
    c.lineTo(-17,-38);c.quadraticCurveTo(-13,-50,-2,-55)
    c.lineTo(-7,-59);c.quadraticCurveTo(3,-65,15,-65)
    c.lineTo(13,-70);c.quadraticCurveTo(29,-68,36,-78)
    c.quadraticCurveTo(33,-61,21,-57)
    c.lineTo(26,-55);c.quadraticCurveTo(22,-48,12,-45)
    c.lineTo(16,-42);c.quadraticCurveTo(13,-34,5,-32)
    c.lineTo(10,-29);c.quadraticCurveTo(1,-19,0,0)
    finish(color,ink,3)
    stem(vein,3,0,0,-14,-47,14,-53,30,-71)
  }
  function tulip(col,center){
    for(const side of [-1,1])at(0,0,0,side,()=>{
      c.beginPath();c.moveTo(0,0)
      c.quadraticCurveTo(-21,-5,-19,-33)
      c.quadraticCurveTo(-13,-24,-3,-25)
      c.lineTo(0,0);finish(col)
    },1)
    oval(0,-21,7,18,0,center)
    oval(0,-9,5,8,0,gold)
  }
  function lotus(outer,inner,petal){
    for(let i=-4;i<=4;i++)at(0,7,i*.41,1,()=>{
      oval(0,-44,11,18,0,outer,ink,3)
      oval(0,-49,4,8,0,petal,null)
    })
    oval(0,4,43,40,0,inner,ink,4)
    oval(0,4,37,33,0,inner,outer,2)
    at(0,8,0,1,()=>rosette(26,outer,petal,10))
    for(const sign of [-1,1])at(0,0,0,sign,()=>{
      stem(ink,7,0,38,30,39,47,8,24,-7)
      stem(outer,3,0,38,30,39,47,8,24,-7)
      oval(30,8,4,11,.3,outer)
      oval(45,28,8,18,.85,outer,ink,3)
      oval(22,40,8,18,1.19,petal)
    },1)
    at(0,8,0,1,()=>rosette(15,petal,inner,6))
    at(0,38,PI,.59,()=>tulip(outer,petal))
    at(0,-13,0,1.19,()=>tulip(inner,petal))
    oval(0,-51,4,9,0,outer)
  }

  c.fillStyle=sea;c.fillRect(0,0,w,h)
  // Interlocking floral sprays run across the field and disappear under
  // the inner guard. Reverse the direction of the palmettes at mid-length.
  const pitch=228,step=216
  for(let row=-2;row<=2;row++)for(let col=-1;col<=1;col++){
    const x=w/2+pitch*col,y=h/2+step*row,odd=(row+col)%2
    for(const sx of [-1,1])for(const sy of [-1,1]){
      at(x,y,0,sx,()=>{
        const path=[14,12,76,8,34,98,114,108]
        stem(ink,6,...path)
        stem(odd?sage:gold,3,...path)
        stem(sage,3,59,67,86,61,106,49,114,0)
        stem(gold,3,62,70,35,72,32,104,0,108)
        at(38,73,.21,-.33,()=>feather(rose,ink),.33)
        at(65,83,.43,.92,()=>feather(odd?blue:sage,odd?sand:sea))
        at(13,96,.39,.65,()=>tulip(odd?red:gold,cream))
        at(85,14,-.3,.54,()=>tulip(odd?rose:sage,red))
        stem(sage,3,51,42,60,31,65,7,85,14)
        at(59,28,0,1,()=>rosette(7,odd?blue:red,gold,5))
        at(62,67,0,1,()=>rosette(11,odd?cream:red,odd?red:sand,6))
        oval(85,96,9,4,.43,odd?rose:sage)
        stem(blue,2,98,96,84,93,82,66,93,60)
        at(92,60,0,1,()=>rosette(9,odd?sand:rose,red,5))
        oval(86,79,4,9,.23,odd?gold:sage)
        oval(73,56,4,9,.72,sand)
        oval(52,85,4,9,2.6,odd?red:blue)
      },sy)
    }
    at(x,y,row>0?PI:0,odd ? .84 : 1.05,()=>{
      if(odd)lotus(gold,wine,cream)
      else lotus(red,blue,sand)
    })
    at(x+pitch/2,y,0,1,()=>rosette(18,blue,gold))
    if(col===-1)at(x-pitch/2,y,0,1,()=>rosette(18,blue,gold))
    at(x,y+step/2,0,1,()=>rosette(13,red,cream,6))
    if(row===-2)at(x,y-step/2,0,1,()=>rosette(13,red,cream,6))
  }
  for(let i=-1.5;i<=1.5;i++)for(let j=-2.5;j<=2.5;j++){
    at(w/2+i*pitch,h/2+j*step,0,1,()=>{
      rosette(36,(i+j)%2?rose:sand,sea,10)
      rosette(24,(i+j)%2?wine:gold,sea,10)
      rosette(14,red,cream,6)
    })
  }
  function stripe(d,width,col){
    c.strokeStyle=col;c.lineWidth=width
    c.strokeRect(d,d,w-2*d,h-2*d)
  }
  stripe(75,150,ink)
  for(const [d,b,col] of [[6,7,wine],[12,3,sand],[29,21,sand],[45,4,gold],
    [79,61,wine],[113,4,gold],[129,20,sand],[145,3,rose]])stripe(d,b,col)
  // Make complete repeats fit between the corner rosettes on all sides.
  for(let side=0;side<4;side++){
    at([0,w,w,0][side],[0,0,h,h][side],side*PI/2,1,()=>{
      const length=side%2?h:w
      for(const d of [29,129]){
        const n=2*round((length-2*d)/54),p=(length-2*d)/n
        for(let i=0;i<n;i++){
          const x=d+i*p,s=i%2?1:-1
          stem(ink,2.8,x,d,x+p*.3,d+s*9,x+p*.7,d+s*9,x+p,d)
          oval(x+p*.44,d+s*3,8,3.5,-.31*s,s===1?red:sea)
          oval(x,d,3,4,0,cream)
        }
      }
      const n=side%2?14:10,p=(length-158)/n
      for(let i=0;i<n;i++){
        at(79+i*p,79,0,1,()=>{
          stem(ink,7,0,0,p*.4,-39,p*.6,39,p,0)
          stem(sand,3,0,0,p*.4,-39,p*.6,39,p,0)
          at(10,-10,1.53,.49,()=>feather(sage,sea))
          at(p-10,10,1.53+PI,.49,()=>feather(gold,wine))
          at(p/2,0,0,1,()=>rosette(9,rose,cream,6))
          if(i%2)at(0,0,PI,.47,()=>lotus(cream,sea,gold))
          else rosette(23,blue,cream)
        })
      }
    })
  }
  for(const x of [79,w-79])for(const y of [79,h-79]){
    at(x,y,0,1,()=>{
      rosette(28,sand,sea,10)
      rosette(14,red,cream,6)
    })
  }
}

let carpetMap
function pile(){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  garden(c)
  const raw=c.getImageData(0,0,w,h).data,pixels=new Uint8Array(raw.length)
  const linear=Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r*255)
  let seed=1859
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296-.5
  }
  const warp=Array.from({length:w},noise)
  const flax=[194,175,146]
  const drift=Array.from({length:w},(_,i)=>2.2*sin(.024*i)+.72*cos(.098*i))
  // Sample oblique bands with different periods, including broken rows
  // of lighter wool across the nap where the ground yarn peeks through.
  const wash=Array.from({length:h+w},(_,i)=>.08*sin(.021*i)+.034*sin(.15*i))
  const fleck=Array.from({length:h+w},(_,i)=>.058*cos(.037*i)+.045*sin(.29*i))
  const ripple=Array.from({length:h+w},(_,i)=>.87*cos(.064*i))
  // Abrash from changes of yarn and dye lot follows the short dimension.
  // The cloth drifts a few knots off-square. Worn areas show the pale warp.
  let lot=0
  for(let j=0;j<h;j++){
    if(noise()>.44)lot=noise()*.15
    const row=.99+lot+.164*noise()+.05*sin(j*.041)
    const abrasion=.115+.04*sin(.028*j)+(noise()>.45 ? .07 : 0)
    const skew=1.8*sin(.014*j)+.86*sin(.093*j)+.41*noise()
    for(let i=0;i<w;i++){
      const x=min(w-1,max(0,round(i+skew+ripple[i+j]+1.35*noise())))
      const y=min(h-1,max(0,round(j+drift[i]+.7*ripple[w-i+j]+1.32*noise())))
      const wear=abrasion+wash[x+y]+fleck[w-x+y]
      const grain=row+.21*warp[i]+.34*noise()+.115*((j+i)%2?1:-1)
      const fade=max(0,wear+.156*noise()+(noise()>.455 ? .28 : 0))
      for(let channel=0;channel<3;channel++){
        const dye=raw[(x+y*w)*4+channel]
        const value=round(dye+(flax[channel]-dye)*fade)
        pixels[(i+j*w)*4+channel]=min(255,round(linear[value]*grain))
      }
      pixels[(i+j*w)*4+3]=255
    }
  }
  const t=new T.DataTexture(pixels,w,h)
  t.name='madderWool'
  t.generateMipmaps=true
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.anisotropy=8
  t.needsUpdate=true
  return t
}

export function createCarpet(){
  const root=createRug()
  root.name='靛蓝花蔓手结羊毛毯'
  const body=root.children.find(m=>m.userData.floorCovering)
  body.material.name='靛蓝与茜草染手结羊毛'
  body.material.color.set(0xffffff)
  carpetMap??=pile()
  body.material.map=carpetMap
  body.material.roughness=.93
  return root
}
