// Deterministic exterior materials. No input photograph is edited here.
// Distinct balcony bays, weathering, window reflections, and variations per floor.
import {createCanvas} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
let n=20487
const rand=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296)
const pick=a=>a[Math.floor(rand()*a.length)]
let c,g
function setup(w,h){c=createCanvas(w,h);g=c.getContext('2d')}
function write(t,q=88){writeFileSync('src/maps/'+t+'.jpg',c.toBuffer('image/jpeg',q))}
function fill(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
function grad(x,y,w,h,a,b,side=false){const l=g.createLinearGradient(x,y,x+(side?w:0),y+(side?0:h));l.addColorStop(0,a);l.addColorStop(1,b);fill(x,y,w,h,l)}
function grain(total,range=1.8){for(let i=0;i<total;i++)fill(rand()*c.width,rand()*c.height,rand()*range+1,2,rand()<.5?'#232b4112':'#ffffff13')}
function facade(){
 setup(1536,2304)
 fill(0,0,1536,2304,'#dadcd8')
 for(let floor=0;floor<18;floor++)for(let bay=0;bay<12;bay++){
  g.save();g.translate(bay*128,floor*128)
  const wide=bay%4===1||bay%4===2, balc=bay%6===2||bay%6===3
  const x=balc?1:wide?7:15,y=balc?1:13,w=128-x*2,h=balc?108:wide?88:78
  const tone=bay%6===0?'#9dabb4':balc?'#758595':(floor%4===0?'#cdd3d4':'#d2d6d6')
  fill(0,0,128,128,tone)
  if(!balc)for(let j=0;j<128;j+=8)fill(0,j,128,.55,'#64687239')
  if(!balc)for(let j=0;j<128;j+=19)fill(j,0,.54,128,'#64687216')
  grad(0,0,128,10,'#27364b88','#4f546500')
  fill(x-2,y-2,w+5,h+5,'#89989e')
  fill(x,y,w,h,'#243747')
  const panes=wide?4:3
  for(let j=0;j<panes;j++){
   let a=x+j*w/panes+2,d=w/panes-3
   const lit=rand(), curtain=pick(['#b4b5ae','#868482','#8e8781','#676466','#cfcbc1'])
   grad(a,y+3,d,h-5,lit<.17?'#303c4d':lit>.76?'#94b4c8':'#70889a',lit<.17?'#1e2630':lit>.76?'#bfd6db':'#455670')
   if(rand()<.43){
    let cw=(.35+rand()*.65)*d
    for(let k=0;k<cw;k+=4)grad(a+k,y+5,4,h-7,curtain,'#606872',true)
    fill(a,y+3,d,h-6,'#789ab236')
   }
   if(lit>.86&&j===0){fill(a,y+3,d,h-6,'#f3f0de44');fill(a,y+3,1.2,h-7,'#fffefa')}
   if(!balc&&rand()<.5)fill(a,y+h-17,d,3,'#3c505f')
   fill(a-1,y+3,1.3,h-5,'#e6faff77')
  }
  grad(x,y,w,22,'#1722329a','#152a3b00')
  fill(x-2,y+h,w+5,2,'#e6e6df')
  if(balc){
   if(rand()>.38){
    const bx=rand()*65
    for(let j=0;j<4;j++){
     const hue=pick(['#6e8159','#36504b','#606752','#3d5a60'])
     for(let k=0;k<12;k++)fill(bx+j*12+rand()*11,82-rand()*14,rand()*6,14,hue)
     fill(bx+4+j*12,86,10,13,'#896855')
    }
   }
   fill(0,72,128,40,'#30465668')
   for(let j=0;j<=128;j+=5)fill(j,72,1,39,'#364553e6')
   fill(0,70,128,2.8,'#1f2d3d');fill(0,70,128,.85,'#cccfd5')
  }
  if(!wide&&!balc){
   for(let j=0;j<13;j++)fill(j*3+5,98,2,23,'#515c69')
   if(rand()<.81){
    fill(53,99,38,23,'#556375')
    fill(56,98,36,21,'#d1d5d0')
    g.fillStyle='#677081';g.beginPath();g.arc(69,108,9,0,Math.PI*2);g.fill()
    for(let j=0;j<10;j++)fill(59,99+j*2,20,.65,'#afb9b9')
   }
  }
  fill(0,122,128,3,'#73818b');fill(0,125,128,3,'#eff0e8')
  fill(0,0,1.5,128,'#8690986b')
  g.restore()
 }
 grain(146000);write('facade',89)
}
function hinterland(){
 setup(4096,1240)
 const sky=g.createLinearGradient(0,0,0,1040)
 for(const [s,col] of [[0,'#6ab3e5'],[.50,'#c3e0f4'],[.76,'#e8f3fa'],[.95,'#f8f8f7'],[1,'#c3d3e2']])sky.addColorStop(s,col)
 fill(0,0,c.width,c.height,sky)
 for(let k=0;k<270;k++){
  const x=rand()*4096,y=420+rand()*480
  for(let j=0;j<12;j++){
   const xx=x+rand()*216,yy=y+rand()*31
   g.save();g.translate(xx,yy);g.scale(2.7,1)
   const r=10+rand()*46,L=g.createRadialGradient(0,0,0,0,0,r)
   L.addColorStop(0,'#fffffe16');L.addColorStop(1,'#fffffe00');fill(-r,-r,2*r,2*r,L);g.restore()
  }
 }
 for(let l=0;l<4;l++){
   let r=0
   for(let x=0;x<4096;x++){
    const a=x*Math.PI/2048
    r=r*.939+(rand()-.5)*4
    const elev=34*Math.sin(a*4+2*l)+16*Math.sin(a*12+.8*l)+9*Math.sin(a*28)+4*Math.sin(a*62+l)+r
    const h=894+32*l+elev
    grad(x,h,1,220,['#b2c0cd','#98adbc','#7f9ead','#76939b'][l],'#c6d3d0')
   }
 }
 for(let i=0;i<222;i++){
  const x=rand()*4096,w=10+rand()*27,y=916+rand()*84,h=16+rand()*85
  fill(x,y,w,h,pick(['#abbac5','#a0b1bd','#9eb1bf','#c3cbd1']))
  fill(x,y,w*.19,h,'#657b9299');fill(x+4,y-4,w*.58,4,'#b1bfc9')
  for(let j=4;j<h;j+=5)for(let b=4;b<w-3;b+=4)fill(x+b,y+j,2,2,rand()<.5?'#687f9188':'#ffffff55')
 }
 grad(0,1035,c.width,205,'#8b9f91','#566e50')
 grain(60000);write('hills',86)
}
import {blocks,X,W as span,D} from '../src/blocks.js'
function landscape(){
 const W=2048,B=W/2,k=W/span
 setup(W,W)
 const grass=['#788467','#7b8c62','#788263','#928963','#6d804e','#647848','#8a975b']
 const leaves=['#254226','#446133','#8ca345','#667e32','#244a24','#758545','#32472d','#a9ae52','#616f2b']
 function draw(x,y,r,col){
  g.fillStyle=col
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
 }
 fill(0,0,W,W,'#788956')
 for(let i=0;i<34000;i++){
  let x=rand()*W,y=rand()*W,r=rand()**2*65+1
  g.globalAlpha=rand()*.32
  draw(x,y,r,pick(grass))
 }
 g.globalAlpha=1
 // Cut through the terrain along the road and local streets.
 for(let j=0;j<12;j++){
   const d=130+rand()*820
   g.save();g.translate(B+(j%2?-d:d),rand()*W);g.rotate(rand()-.5)
   for(let l=0;l<6;l++)fill(-230,-220+rand()*540,280+rand()*250,4+rand()*8,'#cab998')
   g.restore()
 }
 function crown(x,y,r){
  const colors=pick([['#243829','#3f663e','#67935a','#a9b769'],['#2d3922','#5f7038','#7d9537','#bfbe72'],['#122e24','#244e3f','#557c4c','#78954a'],['#3e4929','#555b28','#9d9638','#c1c667']])
  draw(x+6,y-6,r*1.1,'#132c2680')
  draw(x,y,r*.85,colors[0])
  for(let j=0;j<27;j++){
    const a=rand()*Math.PI*2,rr=rand()**.54*r,l=1.25+Math.sin(a)*rr/r+rand()*.94
    draw(x+Math.cos(a)*rr,y+Math.sin(a)*rr,r*(.12+rand()*.242),colors[Math.round(l)])
  }
  for(let j=0;j<12;j++)draw(x+(rand()-.52)*r*1.35,y+(rand()-.22)*r*1.12,.55+rand()*1.5,colors[2+Math.floor(rand()*2)])
 }
 for(let m=0;m<1020;m++){
  const x=rand()*W,y=rand()*W
  for(let j=0;j<8+rand()*8;j++)crown(x+(rand()-.5)*104,y+(rand()-.5)*96,4+rand()*15)
 }
 const b=B
 fill(b-96,0,192,W,'#b7b7a8');fill(b-79,0,158,W,'#82888a');fill(b-9,0,18,W,'#8a9451')
 for(let s of [-1,1]){
  for(let k=0;k<5;k++)for(let j=0;j<W;j+=26)fill(b+s*(11+k*16),j,1.2,k===4||k===0?27:12,'#cfd1c5')
  for(let q=0;q<51;q++){
   let x=b+s*(19+16*Math.floor(rand()*4)),y=rand()*W
   fill(x-4,y-7,11,19,'#596064');fill(x-4,y-8,8,16,pick(['#d8e4ec','#eeedeb','#374450','#42404c','#ab5b50']))
   fill(x-3,y-5,6,4,'#435870');fill(x-3,y+4,6,2,'#53606b')
  }
  for(let j=0;j<W;j+=12+rand()*11)crown(b+s*(82+rand()*13),j,6+rand()*6)
 }
 for(let j=0;j<W;j+=12+rand()*12)crown(b+(rand()-.5)*5,j,3+rand()*4)
 // Align courtyards, roof shadows and paths with actual building outlines.
 const site=(a,fn)=>{
  const [x,z,w,d,f,r]=a
  g.save()
  g.translate(B+k*(.8660254*(x-X)+.50*z),B-W/D*(.5*(x-X)-.8660254*z))
  g.scale(k,W/D);g.rotate(r-Math.PI/6)
  fn(w,d,f);g.restore()
 }
 for(const a of blocks)site(a,(w,d,f)=>{
  fill(-w/2-6,-d/2-6,w+12,d+12,'#89955d')
  fill(-w/2-4,-d/2-4,w+8,d+8,'#888785')
  fill(-w/2-1.8,-d/2-1.8,w+3.6,d+3.6,'#bcb9aa')
  for(let j=-w/2-5;j<w/2+6;j+=3.85)for(const s of [-1,1])crown(j,s*(d/2+5),1.18+rand()*.9)
  for(let j=-d/2-5;j<d/2+4;j+=4.62)for(const s of [-1,1])crown(s*(w/2+5.5),j,1+rand()*1.1)
 })
 for(const a of blocks)site(a,(w,d,f)=>{
  const l=f*1.31
  g.beginPath()
  for(const [x,z] of [[-w/2,d/2],[-w/2,-d/2],[-w/2+l,-d/2-l],[w/2+l,-d/2-l],[w/2+l,d/2-l],[w/2,d/2]])g.lineTo(x,z)
  g.fillStyle='#12264362';g.fill()
  fill(-w/2-.57,-d/2-.57,w+1.14,d+1.14,'#1c262a64')
 })
 const raster=g.getImageData(0,0,W,W),data=raster.data
 for(let i=0;i<data.length;i+=4){
  const avg=(data[i]+data[i+1]+data[i+2])/3
  const noise=(rand()+rand()-1)*30
  for(let k=0;k<3;k++)data[i+k]=data[i+k]*.78+avg*.22+noise
 }
 g.putImageData(raster,0,0)
 grain(180000,1.4);write('district',87)
}
facade();hinterland();landscape()
// Latitudinal bands of foliage, shaded on the underside. UVs below are
// spherical, so surfaces facing the camera don't stretch a plan texture.
function foliage(){
 setup(768,384)
 grad(0,0,768,384,'#87995b','#253b28')
 for(let n=0;n<9200;n++){
  const x=rand()*768,y=rand()*398,r=1+rand()**2*19
  const L=g.createRadialGradient(x-r*.21,y-r*.3,.05*r,x,y,r)
  const a=rand()+.63-y/230
  L.addColorStop(0,a>1?'#c1c77c':a>.4?'#7a9854':a>0?'#54713c':'#345238')
  L.addColorStop(.78,a>.6?'#445b28':'#233b29')
  L.addColorStop(1,'#1d3c2508')
  fill(x-r,y-r,2*r,2*r,L)
 }
 grain(102000,1.05);write('foliage',87)
}
foliage()
