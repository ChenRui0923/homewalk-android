import * as T from 'three'
import {ctx,randomSeq} from './assets.js'
import {piece} from './alcove.js'

// A single panel of indigo linen. All the drawing dimensions are mm, so the
// flower scale and the repeating binding continue unchanged over the drops.
const {PI,sin,cos,abs,min,max}=Math
const ink='#293947',ivory='#e7ddc4',linen='#c8bc9f',ochre='#b7834b',dusk='#88958c'
function print(c){
  function place(x,y,a,k,f){
    c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);f();c.restore()
  }
  function paint(fill,stroke=ink,width=1.25){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function stem(color,w,x,y,...curves){
    c.beginPath();c.moveTo(x,y)
    for(let i=0;i<curves.length;i+=6)c.bezierCurveTo(...curves.slice(i,i+6))
    paint(null,color,w)
  }
  function dot(x,y,r,col){
    c.beginPath();c.arc(x,y,r,0,2*PI);paint(col,null)
  }
  function leaf(x,y,a,k,color){
    place(x,y,a,k,()=>{
      c.beginPath();c.moveTo(0,0)
      c.bezierCurveTo(21,-1,23,-24,58,-27)
      c.quadraticCurveTo(75,-29,97,-16)
      c.quadraticCurveTo(82,-17,61,-2)
      c.bezierCurveTo(43,10,21,5,0,0)
      paint(color)
      stem(ink,1.4,1,0,35,-1,46,-27,85,-18)
      for(let i=0;i<3;i++){
        const p=30+i*12,q=[-7,-12,-16][i]
        stem(ink,.9,p,q,p+5,q-4,p+5,q-9,p+11,q-12)
        stem(ink,.9,p,q,p+6,q,p+10,q+5,p+20,q+5)
      }
    })
  }
  function bloom(x,y,a,k){
    place(x,y,a,k,()=>{
      // Offset, overlapping rings of notched petals and a stitched centre.
      for(const [n,s,fill] of [[8,1,linen],[6,.72,ivory],[5,.41,'#f0e9d3']]){
        for(let i=0;i<n;i++)place(0,0,2*PI*i/n+s,s*(1+.088*sin(15*i+3)),()=>{
          c.beginPath();c.moveTo(0,4)
          c.bezierCurveTo(-7,-10,-33,-19,-28,-43)
          c.quadraticCurveTo(-27,-58,-15,-55)
          c.quadraticCurveTo(-8,-67,4,-57)
          c.quadraticCurveTo(23,-62,24,-46)
          c.bezierCurveTo(32,-28,9,-26,0,4)
          paint(fill,ink,1.5)
          stem('#8b8476',.94,0,-2,-8,-16,-21,-34,-15,-45)
          stem('#8b8476',.85,0,-6,3,-24,-6,-37,1,-51)
        })
      }
      dot(0,0,12,ink)
      for(let i=0;i<16;i++){
        const t=i*2.4,r=2.5*Math.sqrt(i)
        dot(cos(t)*r,sin(t)*r,1.6,i%3?ochre:ivory)
      }
    })
  }
  c.lineCap='round';c.lineJoin='round'
  c.fillStyle=ink;c.fillRect(0,0,1400,285)
  c.save()
  c.beginPath();c.rect(0,24,1400,237);c.clip()
  // The two sprays become sparser under the tea service.
  function spray(){
    stem(linen,3,727,180,551,89,510,258,350,179,206,109,213,77,50,144)
    stem(linen,2,388,199,319,176,302,48,180,56)
    stem(linen,2,234,114,185,79,151,220,26,206)
    stem(linen,2,338,174,274,137,193,244,134,223)
    stem(linen,2,569,168,507,188,484,71,381,83)
    stem(linen,2,493,145,546,166,552,104,573,88)
    stem(linen,2,411,91,391,72,355,89,315,120)
    stem(linen,2,70,206,94,192,129,152,163,135)
    leaf(521,161,.12,1.13,dusk)
    leaf(535,172,1.04,.89,linen)
    leaf(499,150,-.99,1.11,'#bac0af')
    leaf(436,200,2.48,.91,ivory)
    leaf(365,187,.72,.97,dusk)
    leaf(359,189,2.86,1.22,linen)
    leaf(336,150,-1.18,.94,ivory)
    leaf(316,124,2.43,.69,dusk)
    leaf(269,87,-2,.99,linen)
    leaf(255,190,2.82,1.26,ivory)
    leaf(213,216,1.81,.72,dusk)
    leaf(219,111,-.01,.92,dusk)
    leaf(161,141,2.47,.91,linen)
    leaf(140,115,-2.51,1.29,'#bac0af')
    leaf(85,133,-3.02,.76,ivory)
    leaf(71,202,2.8,.93,dusk)
    leaf(436,91,-.54,.89,dusk)
    leaf(420,85,-1.57,.89,linen)
    bloom(137,110,.24,1.04)
    bloom(279,191,-.48,.63)
    bloom(430,144,-.07,1.09)
    bloom(573,88,-.59,.49)
  }
  spray()
  place(1400,285,PI,1,spray)
  leaf(617,144,-.44,1.19,linen)
  leaf(783,141,PI-.44,1.19,dusk)
  bloom(698,147,-.74,.68)
  c.restore()
  for(const side of [-1,1]){
    c.save();c.translate(0,side===1?0:285);c.scale(1,side)
    for(const [y,h,tint] of [[0,3,'#1a2733'],[5,1.35,linen],[8,10,ochre],[20,1.2,ivory],[23,1.1,linen]]){
      c.fillStyle=tint;c.fillRect(0,y,1400,h)
    }
    for(let i=-10;i<=1400;i+=4.8){
      c.beginPath();c.moveTo(i,8);c.lineTo(i+5.2,13);c.lineTo(i,18)
      paint(null,'#67452e',1.6)
    }
    c.restore()
  }
  for(const x of [6,12,1386,1392]){
    c.fillStyle=linen;c.fillRect(x,0,1.3,285)
  }
}

let map
function woven(){
  const w=1680,h=342,c=ctx(w,h),rand=randomSeq(872)
  c.scale(w/1400,h/285)
  print(c)
  const pixels=c.getImageData(0,0,w,h).data
  const linear=Array.from({length:256},(_,i)=>255*((i/255+.055)/1.055)**2.4)
  const warp=Array.from({length:w},()=>rand()-.5)
  for(let j=0;j<h;j++){
    const weft=rand()-.5
    for(let i=0;i<w;i++){
      const thread=.92+.09*(warp[i]+weft)+.155*(rand()-.5)+((j+i)%2?.063:-.063)
      const k=(i+w*j)*4
      for(let channel=k;channel<k+3;channel++)pixels[channel]=linear[pixels[channel]]*thread
    }
  }
  const t=new T.DataTexture(new Uint8Array(pixels.buffer),w,h)
  t.name='indigoFlax';t.generateMipmaps=true;t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;t.needsUpdate=true
  return t
}

// Wrap a 2.4 mm cloth around the 14 mm bullnose of the table. The upper
// surface rests at y=.003 throughout the flat section, including under cups.
function cloth(){
  const rows=[],verts=[],uv=[],indices=[],half=.1425
  const bend=.017*PI/2
  function point(u,v,back){
    const a=abs(u),side=Math.sign(u),t=max(0,a-.586),angle=min(PI/2,t/.017)
    const z=half*v,r=.017-(back?.0024:0)
    const fall=max(0,t-bend)/(.114-bend)
    const wave=.006+.003*sin(z*54+side)+.003*cos(z*37)
    const x=side*(min(.586,a)+r*sin(angle)+fall*fall*wave)
    const y=-.014+r*cos(angle)-max(0,t-bend)+fall*(.002*sin(37*z)+.0014*v*v)
    return [x,y,z]
  }
  for(let i=0;i<=52;i++)rows.push(-.586+1.172*i/52)
  for(let i=1;i<=16;i++){
    const a=.586+(i<=9?bend*i/9:bend+(.114-bend)*(i-9)/7)
    rows.push(a);rows.unshift(-a)
  }
  const m=24,n=rows.length-1
  function sheet(nx,ny,at,reverse){
    const base=verts.length/3
    for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
      const [u,v,back]=at(i,j)
      verts.push(...point(u,v,back))
      uv.push(.5+u/1.4*(nx===1&&back?.997:1),.5+v*.5*(ny===1&&back?.983:1))
      if(i===nx||j===ny)continue
      const k=base+i*(ny+1)+j,b=k+ny+1
      if(reverse)indices.push(k,b,k+1,b,b+1,k+1)
      else indices.push(k,k+1,b,b,k+1,b+1)
    }
  }
  for(const back of [0,1])sheet(n,m,(i,j)=>[rows[i],2*j/m-1,back],back)
  for(const sign of [-1,1]){
    sheet(n,1,(i,j)=>[rows[i],sign,j],sign<0)
    sheet(1,m,(i,j)=>[sign*.70,2*j/m-1,i],sign<0)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}

export function createRunner(){
  map??=woven()
  const fabric=new T.MeshStandardMaterial({name:'靛青提花麻布',map,roughness:.93,bumpMap:map,bumpScale:.0004})
  const tassels=[],bands=[]
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const z=sz*.137
    const x=sx*(.602+.006+.003*sin(z*54+sx)+.003*cos(z*37))
    const y=-.101+.002*sin(z*37)+.0014
    function turn(profile){
      const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r/1000,h/1000)),14)
      const faces=[],n=profile.length
      for(let i=0;i<14;i++)for(let j=0;j<n-1;j++){
        const a=i*n+j,b=a+n
        if(profile[j][0])faces.push(a,b,a+1)
        if(profile[j+1][0])faces.push(b+1,a+1,b)
      }
      g.setIndex(faces)
      return g.translate(x,y,z)
    }
    tassels.push(turn([[0,-55],[8,-55],[7,-45],[4,-21],[3,-17],[5,-13],[5,-10],[2,-7],[1,3],[0,3]]))
    bands.push(turn([[3,-21],[4.6,-21],[4.6,-17],[3,-17]]))
  }
  return piece('花枝桌旗',[fabric,[cloth()]],
    [new T.MeshStandardMaterial({name:'青黛流苏',color:0x24333c,roughness:.98}),tassels],
    [new T.MeshStandardMaterial({name:'茶金系绳',color:0xb98247,roughness:.82}),bands])
}
