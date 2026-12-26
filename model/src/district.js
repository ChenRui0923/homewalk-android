// One world in metres. The road is below the apartment, not inside a window.
// -Z is the long balcony, +Z the kitchen. Heights are estimates from 全览.
// Only the south-facing road and distant roofline come from the video.
import * as T from 'three'
import {blocks,X,W,D} from './blocks.js'
import {map} from './maps.js'
const TAU=Math.PI*2
export function district(root){
 const outside=new T.Group()
 outside.name='室外 · 街道与楼群'
 root.add(outside)
 const mats=new Map()
 // Assemble adjoining strips in a single buffer per surface and exposure.
 function strip(id,gain,name,n,m,vertex,fade=false){
  const key=id+'_'+Math.round(gain*12)+'_'+name
  let b=mats.get(key)
  if(!b){b={id,gain,name,points:[],uv:[],faces:[],fade};mats.set(key,b)}
  const base=b.points.length/3
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   let [x,y,z,u,v]=vertex(i/n,j/m,i,j)
   b.points.push(x,y,z);b.uv.push(u,v)
   if(i&&j){let p=base+i*(m+1)+j;b.faces.push(p-m-2,p-m-1,p,p-m-2,p,p-1)}
  }
 }
 // Distant skyline. The same horizon is visible to both storeys.
 strip('hills',1.56,'天际线与远山',176,24,(u,v)=>{
  let angle=TAU*u
  return [540*Math.sin(angle),540*Math.tan((v-.225)*1.66),540*Math.cos(angle),u,v]
 })
 // Low angle coverage down to the pavement. Local axes follow the avenue.
 strip('district',1.12,'地面 · 林带及车道',28,28,(u,v)=>{
  const d=(v-.5)*D,q=(u-.5)*W
  return [X+.5*d+.866025*q,-43.39,-.866025*d+.50*q,u,v]
 })
 // Carry the green verge out to the skyline in ground coordinates. The old
 // flat skirt sampled the sky texture and left a solid band below the hills.
 // Share the exact map edges and keep the boulevard out of the side returns.
 const zones=[[-1.15,0],[0,1],[1,2.15]]
 function verge(t){
  if(t>=0&&t<=1)return t
  const distance=t<0?-t:t-1
  const border=.32*distance/(.32+distance)
  return t<0?border:1-border
 }
 for(const [a,b] of zones)for(const [c,e] of zones){
  if(a===0&&c===0)continue
  strip('district',1.12,'远郊林带',28,28,(u,v)=>{
   const s=a+(b-a)*u,t=c+(e-c)*v,d=(t-.5)*D,q=(s-.5)*W
   return [X+.5*d+.866025*q,-43.39,-.866025*d+.50*q,verge(s),verge(t)]
  })
 }
 // Inverse perspective of the video camera: for a camera ray through row r,
 // intersect with y=-43.0. Above the toe of the buildings switch to the skyline.
 // The two surfaces share vertices along the break. Small fluctuations in depth
 // give the neighbouring rooflines slightly different horizontal parallax.
 function video(u,v){
  const px=662*u, ax=px-332
  const h=277+ax*.021, row=720*(1-v)-h
  const dRoof=350+30*Math.cos(u*6.5)+16*Math.cos(u*17)
  const d=Math.min(dRoof,47.43*680/Math.max(1,row))
  return [-4+ax*d/680,4.43-row*d/680,-3.62-d,u,v]
 }
 strip('avenue',1.94,'全览 · 主干道及天际线',86,110,video,true)
 // Westward continuation: use the overlapping field of view of the other shot.
 // Fit the scale on the horizontal rooflines and the cranes.
 strip('skyline',1.93,'全览 · 西侧工地及树带',44,100,(u,v)=>{
  let uu=u*.42
  let px=(uu*746-109)/1.17
  const a=video(px/662,1-((1-v)*720-8)/1.145/720)
  return [-4+(a[0]+4)*1.0035,4.43+(a[1]-4.43)*1.0035,-3.62+(a[2]+3.62)*1.0035,uu,v]
 },true)
 // Floor plates stand proud of the curved glass, especially at the south tower.
 // Facing and return walls have different exposures to model diffuse skylight.
 function tower(cx,cz,w,d,stories,yaw=0,round=0,sun=1){
  const bottom=-43.23,H=3.04,C=Math.cos(yaw),S=Math.sin(yaw)
  const xyz=(x,z,y)=>[cx+x*C-z*S,y,cz+x*S+z*C]
  const gain=[1.37,.94,1.22,1.63]
  const outline=[]
  for(let side=0;side<4;side++){
   const theta=(side-1)*Math.PI/2
   const x=(side===0||side===1?1:-1)*(w/2-round),z=(side<2?(side===0?-1:1):(side===2?1:-1))*(d/2-round)
   for(let j=0;j<=(round?7:0);j++){
    const a=theta+j*Math.PI/14
    outline.push([x+round*Math.cos(a),z+round*Math.sin(a),Math.cos(a),Math.sin(a),side])
   }
  }
  let len=0
  const spans=outline.map(([x,z,nx,nz,s],k)=>{
   const [xx,zz,mx,mz]=outline[(k+1)%outline.length],L=Math.hypot(xx-x,zz-z),start=len
   len+=L
   return {at:(u,y,r=0)=>xyz(x+(xx-x)*u+(nx+(mx-nx)*u)*r,z+(zz-z)*u+(nz+(mz-nz)*u)*r,y),s,start,L}
  })
  const tiles=Math.max(1,Math.ceil(len/39))
  for(const {at,s,start,L} of spans){
   const g=gain[s]*sun
   for(let floor=0;floor<stories;floor+=18){
    const h=Math.min(18,stories-floor)
    // Cut the strip exactly at each UV seam instead of stretching a photograph.
    for(let tile=0;tile<tiles;tile++){
     const a=Math.max(0,(len*tile/tiles-start)/L),b=Math.min(1,(len*(tile+1)/tiles-start)/L)
     if(b-a<.00001)continue
     strip('facade',g,'住宅 · 立面',1,1,(u,v)=>{
      const t=a+(b-a)*u
      return [...at(t,bottom+H*(floor+h*v)),(start+t*L)*tiles/len-tile,v*h/18]
     })
    }
   }
   if(round)for(let f=1;f<=stories;f++){
    const base=bottom+H*f
    const profile=[[0,-.45],[.93,-.45],[.93,-.07],[0,-.07]]
    for(let i=0;i<3;i++)strip('hills',g*[.22,.71,.56][i],'弧形阳台 · 楼板',1,1,(u,v)=>{
     const [r,h]=profile[i+v]
     return [...at(u,base+h,r),.035,.33]
    })
   }
   strip('hills',.81,'屋面',1,1,(u,v)=>{
    const [x,y,z]=at(u,bottom+H*stories)
    return [x+(cx-x)*v,y,z+(cz-z)*v,.02,.32]
   })
  }
 }
 for(const a of blocks)tower(...a)
 // Plant the verge and nearby courtyards. Use the same plan coordinates as
 // the ground for the crowns, each with independent height and outline.
 let state=98675
 const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
 function canopy(q,d,r){
  const x=X+.5*d+.8660254*q,z=-.8660254*d+.5*q
  if(Math.hypot(x,z)>147 || blocks.some(([a,b,w,h])=>Math.abs(x-a)<w/2+2&&Math.abs(z-b)<h/2+2))return
  // Leave the portion covered by the survey image untouched: the video
  // already contains lamp posts and a row of trees along the distant road.
  if(z< -63 && x> -4+.64*(z+3.62) && x< -4-.46*(z+3.62))return
  const h=1.89+random()*1.19
  const seq=Array.from({length:9},()=>.80+random()*.36)
  const radius=r*(1.01+random()*.28),seed=random()*.83
  strip('foliage',.89+seed*.55,'行道树',9,5,(u,v,i)=>{
   const theta=u*TAU, a=(v-.5)*Math.PI,t=seq[i%9]*(.98+.16*Math.sin(13*v+theta*4+seed*140))
   const e=r*t*Math.cos(theta)*Math.cos(a),f=r*t*Math.sin(theta)*Math.cos(a)
   return [x+e, -43.3+h+Math.sin(a)*radius*t,z+f,seed*.35+u*.69, v]
  })
 }
 for(let d=-10;d<215;d+=6.4+random()*2.2){
  for(const s of [-1,1])canopy(s*(19.4+random()*1.6),d,1.93+random()*.91)
 }
 for(let i=0;i<33;i++){
   const q=27+random()*156,d=-42+random()*190
   for(let j=0;j<16;j++)canopy(q+20*random(),d+22*random(),1.75+random()*2.55)
 }
 for(const b of mats.values()){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(b.points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
  geo.setIndex(b.faces);geo.computeVertexNormals()
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,map:map(b.id),color:new T.Color().setScalar(b.gain)})
  // Fade only the nearby built fabric into aerial perspective. The distant
  // strip and the horizon already have atmospheric attenuation in the source.
  if(b.id==='facade'||b.id==='district'||b.id==='foliage'||b.name==='屋面'||b.name==='远郊林带'){
   const haze=[]
   for(let i=0;i<b.points.length;i+=3){
    const d=Math.hypot(b.points[i],b.points[i+2])
    const f=(b.id==='district'?.29:.56)*T.MathUtils.smoothstep(d,55,295)
      +(b.name==='远郊林带'?.34*T.MathUtils.smoothstep(d,375,560):0)
    haze.push(f)
   }
   geo.setAttribute('aerial',new T.Float32BufferAttribute(haze,1))
   mat.onBeforeCompile=s=>{
    s.vertexShader='attribute float aerial; varying float haze;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhaze=aerial;')
    s.fragmentShader='varying float haze;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight, vec3(.56,.72,.87),haze);\n#include <opaque_fragment>')
   }
   mat.customProgramCacheKey=()=>'outdoor-haze'
  }
  if(b.fade){
   mat.transparent=true;mat.forceSinglePass=true;mat.depthWrite=false
   mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 f = min(vMapUv,vec2(${b.id==='avenue'?'1.0':'0.42'},1.)-vMapUv);
    diffuseColor.a *= smoothstep(0.,${b.id==='avenue'?'.095':'.117'},f.x)*smoothstep(0.,.145,f.y);
    #include <opaque_fragment>`)}
   mat.customProgramCacheKey=()=>b.id
  }
  const o=new T.Mesh(geo,mat)
  o.name=b.name
  if(b.fade)o.renderOrder=b.id==='avenue'?-8:-9
  outside.add(o)
 }
}
