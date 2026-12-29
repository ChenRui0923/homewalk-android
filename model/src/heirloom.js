import * as T from 'three'
import {createOlive,createStripe,createThrow} from './textiles.js'

const {sin,cos,abs,round,PI,min,max}=Math
const tau=2*PI,cache=new Map()
function random(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296-.5)
}
// Linear reflectance maps, including the broken fibres at the warp/weft crossing.
function textile(name,w,h,draw){
  if(cache.has(name))return cache.get(name)
  const data=new Uint8ClampedArray(w*h*4)
  draw(data,random(141))
  const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
  map.name=name
  map.anisotropy=8
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  cache.set(name,map)
  return map
}

// A double guard band enclosing undulating vines and paired buds, with a field
// of eight-petalled medallions. The canvas records dye density, not colour.
function print(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  c.lineJoin=c.lineCap='round'
  const dye=t=>'rgb('+t+','+t+','+t+')'
  function at(x,y,a,draw){
    c.save();c.translate(x,y);c.rotate(a);draw();c.restore()
  }
  function bud(x,y,r,s,a,t){
    c.beginPath();c.ellipse(x,y,r,s,a,0,tau)
    c.fillStyle=dye(t);c.fill()
  }
  function flower(x,y,r,t){
    for(let k=0;k<8;k++){
      const a=k*PI/4
      bud(x+.68*r*cos(a),y+.68*r*sin(a),.38*r,.225*r,a,t)
    }
    bud(x,y,.38*r,.38*r,0,21)
    bud(x,y,.21*r,.21*r,0,t)
  }
  function vine(t,r,x,y,...args){
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(...args)
    c.strokeStyle=dye(t);c.lineWidth=r;c.stroke()
  }
  c.fillStyle=dye(44);c.fillRect(0,0,w,h)
  for(let row=-5;row<=5;row++)for(let col=-3;col<=3;col++){
    const x=w/2+col*145,y=h/2+row*148,alt=(row+col)%2
    if(!alt){
      for(let i=0;i<4;i++)at(x,y,i*PI/2,()=>{
        vine(93,4,6,-24,27,-66,64,-42,65,-108)
        vine(82,3,18,-39,32,-52,30,-85,4,-101)
        bud(32,-42,12,4,-.19,106)
        bud(60,-80,13,5,-.85,106)
        bud(29,-62,5,14,.13,6)
        bud(14,-90,5,13,-.62,97)
        flower(66,-100,9,103)
        flower(0,-101,8,8)
        for(const d of [-1,1]){
          bud(19*d,-25,7,18,.66*d,102)
          bud(13*d,-23,5,11,.83*d,20)
        }
        bud(0,-36,8,16,0,86);bud(0,-37,4,10,0,18)
      })
      flower(x,y,26,112)
      flower(x,y,15,23)
    }else{
      for(let k=0;k<4;k++)at(x,y,k*PI/2,()=>{
        bud(0,-29,15,17,0,9)
        bud(0,-27,6,10,0,112)
        bud(18,-18,10,5,-.81,90)
      })
      flower(x,y,19,127)
    }
    flower(x+72.5,y+74,18,109)
    flower(x+72.5,y+74,9,19)
  }
  const band=(d,width,t)=>{
    c.strokeStyle=dye(t);c.lineWidth=width;c.strokeRect(d,d,w-2*d,h-2*d)
  }
  // Three selvage lines, a broad ground and a slim running stitch.
  for(const [d,b,t] of [[42,84,140],[4,5,43],[11,3,202],[17,7,62],[45,41,111],
      [68,2,57],[73,3,193],[80,5,37],[88,2,126]])band(d,b,t)
  for(let k=0;k<4;k++)at([0,w,w,0][k],[0,0,h,h][k],k*PI/2,()=>{
    const length=k%2?h:w,n=k%2?20:14,p=(length-90)/n
    for(let i=0;i<n;i++)at(45+i*p,45,0,()=>{
      vine(230,4,0,0,.42*p,-38,.56*p,38,p,0)
      vine(20,2.3,0,0,.42*p,34,.56*p,-34,p,0)
      bud(.3*p,-9,11,4,.22,10)
      bud(.72*p,10,10,4,.2,39)
      flower(p*.5,0,8,225)
      flower(0,0,16,11)
      flower(0,0,9,234)
    })
    for(let j=18;j<length-14;j+=11)bud(j,17,2,4,-.6,214)
  })
  return c.getImageData(0,0,w,h).data
}

function wool(){
  const w=1000,h=1450
  return textile('ushak',w,h,(out,rng)=>{
    const raw=print(w,h)
    const warp=Array.from({length:w},rng)
    const bend=warp.map((v,i)=>1.27*sin(.029*i)+.55*sin(.091*i)+v)
    const weave=Array.from({length:w+h},(_,i)=>sin(i*.029)+.4*cos(.124*i)+.19*sin(.57*i))
    const dye=[198,171,137],umber=[96,99,94]
    let lot=0
    for(let j=0;j<h;j++){
      if(rng()>.45)lot=.091*rng()
      const shift=1.2*sin(j*.021)+.56*sin(j*.106)
      const row=lot+.125*rng()+.022*sin(j*.072)
      for(let i=0;i<w;i++){
        const d=weave[i+j],e=weave[w-i+j],k=4*(i+j*w)
        const x=min(w-1,max(0,round(i+shift+.55*e+1.47*rng())))
        const y=min(h-1,max(0,round(j+bend[i]+.46*d+1.83*rng())))
        const wear=max(0,.87+.18*d+.12*e+.36*rng()-(rng()>.415?.44:0))
        const stain=wear*raw[(x+w*y)*4]/255
        const value=1+row+.14*warp[i]+.42*rng()+.071*((i+j)%2?1:-1)+.026*d+.023*e
        for(let n=0;n<3;n++)out[k+n]=(dye[n]-stain*umber[n])*value
        out[k+3]=255
      }
    }
  })
}
export function createSandRug(){
  const root=new T.Group()
  root.name='浅沙色旧纹羊毛毯'
  const g=new T.BoxGeometry(2,.01,2.90,58,1,80)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
    const edge=min(1-abs(x),1.45-abs(z))
    uv.setXY(i,.5+x/2,.5-z/2.9)
    p.setXYZ(i,x*(.9993+.0007*sin(15*z+3*x)),.007+y+(y>0?
      (edge<.005?-.0025:.0007*sin(28*x+cos(31*z))+.00052*cos(65*z-8*x)):0),
      z*(.9995+.0005*sin(15*x+3*z)))
  }
  g.computeVertexNormals()
  const body=new T.Mesh(g,new T.MeshStandardMaterial({name:'洗褪花蔓短绒',map:wool(),roughness:.94}))
  body.name='手结羊毛毯'
  body.userData.floorCovering=true
  body.castShadow=body.receiveShadow=true
  root.add(body)
  return root
}

function weave(name,w,h){
  return textile(name,w,h,(data,rng)=>{
    const warp=Array.from({length:w},rng)
    for(let j=0;j<h;j++){
      const v=j/h,weft=.106*rng()+.019*cos(168*v)
      for(let i=0;i<w;i++){
        const u=i/w,k=(j*w+i)*4
        let value=.811+weft+.134*warp[i]+.268*rng()+.07*((j+i)%2?1:-1)
        if(name==='ecruPin'){
          const t=abs(((u+.0015*sin(v*15)+.001*rng())*12+.5)%1-.5)
          value*=t<.018?.38:t>.054&&t<.078?.68:1
        }else if(name==='wineNap'){
          value+=.055*cos(u*8+v*5)+.067*sin(u*26+sin(v*10))+.03*sin(63*v+22*u)
        }else{
          const rib=u*39+.77*abs(sin(tau*v*18))+.07*sin(12*v)
          value*=1+.146*cos(tau*rib)+.086*sin(tau*(rib*3+.03*rng()))
          if(v>.968)value*=.9
        }
        data[k]=data[k+1]=data[k+2]=value*255
        data[k+3]=255
      }
    }
  })
}

function dress(g,name,map,shade,trim,roughness){
  g.name=name
  const [face,seam]=g.children
  face.name=face.material.name=name
  face.material.map=map
  face.material.color.setHex(shade)
  face.material.roughness=roughness
  seam.material.color.setHex(trim)
  return g
}
export function createCream(){
  const g=dress(createOlive(),'本白细条亚麻靠枕',weave('ecruPin',448,448),0xffecce,0xd1b794,.86)
  g.scale.set(.956,.985,.87)
  return g
}
export function createVelvet(){
  const g=dress(createStripe(),'石榴红丝绒腰枕',weave('wineNap',384,224),0x831e19,0x5e1919,.72)
  g.scale.set(.889,.824,.86)
  return g
}
export function createFringedThrow(){
  const g=dress(createThrow(true),'燕麦绞花披毯',weave('marl',384,640),0xeedbbe,0xdbc7a8,.91)
  // Gathered selvedges, slightly askew. The same warp reaches the fringe
  // so its attachment stays closed as folds curl around the cushion edge.
  for(const o of g.children){
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const drop=min(1,max(0,(.438-y)/.12))
      const s=64*x+3.2*z+1.3*sin(9*x+3*y)
      const ridge=.009+.008*sin(s)+.003*cos(2*s)
      p.setXYZ(i,x*1.072+.037*(z-.21)+.012*cos(9*y+2*z),
        y+ridge*(1-drop)+drop*(.029+.018*sin(11*x)+.039*x),
        z+ridge*drop+.024*x)
    }
    o.geometry.computeVertexNormals()
  }
  return g
}
