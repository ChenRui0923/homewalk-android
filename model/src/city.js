// A 12-bay, 18-storey atlas aligned to the apartment facade, in sRGB.
// Windows share a household colour but curtains, jambs and sills vary.
import * as T from 'three'
export function city(){
 const c=document.createElement('canvas')
 c.width=768;c.height=1152
 const g=c.getContext('2d')
 let s=1187
 const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
 g.fillStyle='#000';g.fillRect(0,0,c.width,c.height)
 for(let j=0;j<18;j++)for(let i=0;i<12;i++){
   if(rand()<.70)continue
   const x=i*64+7,y=j*64+10
   g.globalAlpha=.26+.73*rand()
   const palette=['#ffdfb9','#fabc78','#ffda99','#c9e5ff','#ffeed5']
   const glow=g.createLinearGradient(x,y,x+5,y+41)
   glow.addColorStop(0,palette[Math.floor(rand()*palette.length)])
   glow.addColorStop(1,'#925e3e')
   g.fillStyle=glow;g.fillRect(x,y,50,39)
   g.fillStyle='#000';g.globalAlpha=.84
   g.fillRect(x+15,y,2.3,39);g.fillRect(x+33,y,2.3,39)
   if(rand()<.66)g.fillRect(x,y,rand()*33,39)
   g.fillRect(x,y+28,50,1.8)
 }
 const tex=new T.CanvasTexture(c)
 tex.name='city';tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}

// The perspective image uses different UVs from the nearby apartment
// facades. Place small warm windows along the surveyed distant rooflines.
export function streetLights(){
 const c=document.createElement('canvas')
 c.width=1324;c.height=1440
 const g=c.getContext('2d')
 g.fillStyle='#000';g.fillRect(0,0,c.width,c.height)
 let seed=3151
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 g.scale(4,4)
 for(const [x,y,w,h] of [[2,116,37,34],[41,122,17,34],[83,127,19,32],[113,128,44,36],[170,130,51,41],[251,126,41,25],[295,131,27,22]]){
  for(let i=1;i<w-2;i+=2.8)for(let j=1;j<h-1;j+=2.25){
   if(rnd()<.77)continue
   g.fillStyle=rnd()<.32?'#b6cbef':rnd()<.5?'#efcbaa':'#ffd280'
   g.globalAlpha=.31+.69*rnd()
   g.fillRect(x+i,y+j+i*.047,1.52,.94)
  }
 }
 for(let i=0;i<100;i++){
   const t=rnd(),x=268+29*Math.sin(6*t)-205*t,gap=1.2+t*23
   g.fillStyle=i%2?'#ff9d69':'#fff4de'
   g.fillRect(x+gap*(i%2?1:-1)*rnd(),162+170*t,1+t*1.25,.9+t)
 }
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.name='roadGlow'
 return t
}
