import * as T from 'three'
import {cabinet} from './surfaces.js'
import {map} from './maps.js'

export const PI=Math.PI, half=PI/2
export const std=(color,roughness=.72,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra})
export const basic=(color,extra={})=>new T.MeshBasicMaterial({color,...extra})
export function add(parent,geo,m,x=0,y=0,z=0){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o)
 o.receiveShadow=!!m.isMeshStandardMaterial
 return o
}
export function ctx(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
export function tex(c){
 const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function gradient(stops,horizontal=false){
 const c=ctx(horizontal?256:8,horizontal?8:256),g=c.createLinearGradient(0,0,horizontal?256:0,horizontal?0:256)
 stops.forEach(([s,v])=>g.addColorStop(s,v)); c.fillStyle=g;c.fillRect(0,0,256,256);return tex(c)
}
export function randomSeq(seed=283){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
function contact(){
 let c=ctx(128,128),g=c.createRadialGradient(64,64,2,64,64,64)
 ;[[0,1],[.45,.83],[.75,.38],[.92,.08],[1,0]].forEach(([x,o])=>g.addColorStop(x,'rgba(27,14,7,'+o+')'))
 c.fillStyle=g;c.fillRect(0,0,128,128)
 return tex(c)
}
let ao
export function kit(group){
 function box(w,h,d,x,y,z,m,r=0){
   return add(group,cabinet(w,h,d,r),m,x,y,z)
 }
 function plane(w,h,x,y,z,m,ry=0,rx=0){
   const p=add(group,new T.PlaneGeometry(w,h,...(m.isMeshStandardMaterial && !m.transparent?[Math.ceil(w/.049),Math.ceil(h/.049)]:[])),m,x,y,z)
   p.rotation.set(rx,ry,0,'YXZ');return p
 }
 function shadow(x,z,w,d,opacity=.3,y=.003){
   ao=ao||contact()
   const p=plane(w,d,x,y,z,basic(0xffffff,{map:ao,transparent:true,opacity,depthWrite:false}),0,-half)
   p.renderOrder=1;return p
 }
 function cyl(rt,rb,h,x,y,z,m,sides=32){
   return add(group,new T.CylinderGeometry(rt,rb,h,sides),m,x,y,z)
 }
 return {box,plane,shadow,group,cyl}
}
export function path(g,xyz,r,m){
 const curve=new T.CatmullRomCurve3(xyz.map(p=>new T.Vector3(...p)))
 return add(g,new T.TubeGeometry(curve,xyz.length*5,r,8,false),m)
}
export function materials(){
 const wood=std(0xb99887,.44,0,{map:map('veneer'),normalMap:map('veneerN'),normalScale:new T.Vector2(.24,.24)})
 const darkWood=wood.clone();darkWood.color.setHex(0x946e5f)
 const floor=std(0xf2dfd6,.69,.012,{map:map('oak'),normalMap:map('oakN'),normalScale:new T.Vector2(.26,.26),roughnessMap:map('oakR')})
 return {wood,floor,wall:std(0xeeeae3),frame:std(0x272728,.4,.32),stone:std(0xe0dbd3,.39),darkWood,trim:std(0xfffcf6)}
}
