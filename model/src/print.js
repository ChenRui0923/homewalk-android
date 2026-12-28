import * as T from 'three'
import {ctx,kit,randomSeq,std} from './assets.js'
import {map} from './maps.js'

// 松影 · two-colour woodcut silhouettes over washed mineral pigments.
// Use the same seeded print and pigment values for WebGL and the offline bake.
function panorama(){
 const w=1152,h=480,c=ctx(w,h),rand=randomSeq(322)
 c.fillStyle='#f0dfc2';c.fillRect(0,0,w,h)
 c.fillStyle='#be4e29';c.beginPath();c.arc(806,154,85,0,7);c.fill()
 function bank(color,points){
  c.beginPath();c.moveTo(0,h)
  for(let i=0;i<points.length-1;i++){
   const [x,y]=points[i],[x2,y2]=points[i+1]
   for(let t=0;t<1;t+=1/(x2-x)){
    const a=x+(x2-x)*t
    c.lineTo(a,y+(y2-y)*t*t*(3-2*t)+2*Math.sin(a*.063)+Math.sin(a*.33)+rand()*2)
   }
  }
  c.lineTo(w,h);c.fillStyle=color;c.fill()
 }
 bank('#c5b597',[[0,86],[165,128],[253,114],[443,196],[635,160],[825,217],[1055,101],[w,118]])
 bank('#84907c',[[0,150],[180,115],[365,210],[508,221],[578,209],[835,262],[960,211],[w,198]])
 bank('#525f50',[[0,234],[196,174],[391,248],[540,276],[723,297],[877,257],[w,165]])
 c.fillStyle='#e2d1ad';c.fillRect(0,287,w,h)
 // Broken, dry streaks of reflected light on the lake.
 for(let i=0;i<490;i++){
  c.fillStyle=['#f6eccf','#968c75','#c5975d','#fff1d2'][i%4]
  c.fillRect(rand()*w,287+rand()*138,rand()*96,.9+rand()*2)
 }
 bank('#af753d',[[0,305],[210,316],[538,347],[633,408],[801,371],[968,334],[w,324]])
 bank('#2c413b',[[0,249],[135,279],[276,356],[542,403],[732,457],[947,370],[w,347]])
 // Painted coastal pines with sparse, wind-swept horizontal boughs.
 function pine(x,y,height){
  const lean=(rand()-.48)*.3
  c.save();c.translate(x,y);c.scale(height,height);c.fillStyle=c.strokeStyle='#202e29'
  c.beginPath();c.moveTo(-.018,0);c.lineTo(lean,-1);c.lineTo(.016,0);c.fill()
  for(let i=0;i<23;i++){
   const t=.36+.61*rand(),u=t*lean,side=i%2?1:-1
   const a=side*(.11+.6*rand())*Math.sqrt(1.06-t)*.64
   c.lineWidth=.008;c.beginPath();c.moveTo(u,-t+.074);c.lineTo(u+a,-t);c.stroke()
   for(let j=0;j<17;j++){
    c.beginPath();c.ellipse(u+a*(.62+rand()*.55),-t+rand()*.047,.032+rand()*.07,.006+rand()*.024,-side*.08,0,7);c.fill()
   }
  }
  c.restore()
 }
 for(const p of [[281,360,121],[224,350,181],[87,306,128],[155,344,274],[43,329,167],[1024,390,80],[1106,390,136]])pine(...p)
 bank('#1f2f2a',[[0,274],[149,320],[204,324],[443,448],[660,495],[832,447],[1020,384],[w,359]])
 const raw=c.getImageData(0,0,w,h).data,pixels=new Uint8Array(raw.length)
 const linear=Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r*255)
 for(let j=0;j<h;j++){
  const scratch=rand()<.065?.87:1
  for(let i=0;i<w;i++){
   const a=4*(j*w+i),b=4*((h-1-j)*w+i)
   const noise=(.88+rand()*.24)*scratch,skip=rand()<.029?rand()*.34:0
   for(let k=0;k<3;k++)pixels[b+k]=Math.min(255,linear[raw[a+k]]*noise+skip*(201-k*34))
   pixels[b+3]=255
  }
 }
 const t=new T.DataTexture(pixels,w,h)
 t.name='pinePrint';t.generateMipmaps=true;t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true
 return t
}
export function createPrint(mist=false){
 const g=new T.Group(),{box,plane}=kit(g)
 const timber=std(0x77442c,.46,0,{map:map('veneer'),name:'窄边胡桃画框'})
 const paper=std(0xfff6e1,.93)
 box(1.604,.74,.023,0,0,-.005,paper)
 plane(1.464,.61,0,.008,.0075,std(0xffffff,.88,0,{map:mist?map('mist'):panorama(),name:mist?'松汀 · 绢本水墨':'松影 · 套色版画'}))
 for(const side of [-1,1]){
  box(1.64,.018,.045,0,side*.379,0,timber,.002)
  box(.018,.74,.045,side*.811,0,0,timber,.002)
 }
 return g
}
