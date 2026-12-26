// Woven charcoal ticking for the upstairs mattress. Coordinates match quilt() in bedrooms.js.
import {createCanvas} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
let seed=428
const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const mat=createCanvas(1650,1350),c=mat.getContext('2d')
c.fillStyle='#2c2b2f';c.fillRect(0,0,1650,1350)
for(let i=0;i<550000;i++){
 const v=rng()<.5,q=rng()>.65
 c.fillStyle=q?'#ede8df':'#100f14';c.globalAlpha=(.08+.46*rng())*(q?.81:1)
 const w=2+19*rng(),x=rng()*1650,y=rng()*1350
 c.fillRect(x,y,v?w:1.2,v?1.2:w)
}
c.globalAlpha=1
for(let i=75;i<1650;i+=150)for(let j=75;j<1350;j+=150){
 const a=c.createRadialGradient(i,j,1,i,j,32)
 for(const [k,col] of [[0,'#121115'],[.37,'#15141bd9'],[.46,'#111019d9'],[.55,'#111013a0'],[.62,'#887e8033'],[1,'#44444600']])a.addColorStop(k,col)
 c.fillStyle=a;c.fillRect(i-33,j-33,66,66)
}
writeFileSync('src/maps/ticking.jpg',mat.toBuffer('image/jpeg',93))
