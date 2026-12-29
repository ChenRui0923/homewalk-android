import {dualLight} from './time-of-day.js'
import warmMap from './maps/evening.gz'
import * as T from 'three'
import {gunzipSync} from 'fflate'
import irradiance from './maps/room.gz'
import {prepare,batch} from './surfaces.js'
import {kitchenBay as bay} from './kitchen.js'

// The CPU pass integrates the actual window openings and indirect bounce.
// Keep the specular lobe view-dependent. A broad, rough window reflection on
// the floor is evaluated in world space, including per-plank normal variation.
function polished(mat){
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwp = (modelMatrix * vec4(transformed,1.)).xyz;')
  s.fragmentShader='varying vec3 wp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye = normalize(wp - cameraPosition);
   vec3 rw = reflect(eye,inverseTransformDirection(normal,viewMatrix));
   bool upper=wp.y>2.8;
   bool north=wp.z>3.6;
   bool bedroom=wp.x< -2.15;
   bool kitchen=north && !bedroom;
   float wZ=kitchen?8.056:(north?9.024:(upper?-4.734:(bedroom?-2.306:-3.82)));
   float reach=(wZ-wp.z)/(rw.z+0.0001);
   vec3 hit=wp+rw*max(0.,reach);
   float axis=bedroom?(north?-4.22:-4.1):0.;
   float centerY=upper?4.19:(north?1.48:1.25);
   float halfHeight=north?.86:1.08;
   float blur=.16+min(1.7,abs(reach)*.177);
   float horizontal=1.-smoothstep(1.19-blur,1.34+blur,abs(hit.x-axis));
   float refl=horizontal*(1.-smoothstep(halfHeight-blur,halfHeight+.06+blur,abs(hit.y-centerY)))*smoothstep(0.,.2,reach);
   if(kitchen){
      // The two openings are at different depths. Clip grazing rays to the
      // new white corner before evaluating the more distant window.
      float farT=(${bay.origin+bay.back+bay.frameCenter}-wp.z)/max(.0001,rw.z);
      vec3 farHit=wp+rw*farT;
      float atWall=wp.x+rw.x*(${bay.origin+bay.start}-wp.z)/max(.0001,rw.z);
      vec2 sink=1.-smoothstep(vec2(.49,.67)-blur,vec2(.52,.70)+blur,abs(hit.xy-vec2(1.635,1.63)));
      vec2 other=1.-smoothstep(vec2(.67,.76)-blur,vec2(.70,.79)+blur,abs(farHit.xy-vec2(-.4875,1.5415)));
      refl=max(sink.x*sink.y,other.x*other.y*smoothstep(-1.35,-1.03,atWall))*smoothstep(.0,.12,rw.z);
   }
   float strength=(.020+.14*pow(1.-abs(eye.y),3.0))*smoothstep(0.05,.75,vColor.g);
   outgoingLight+=refl*strength*vec3(.86,.95,1.09)*clamp(1.65-roughnessFactor*2.,.35,1.25);
   #include <opaque_fragment>`)
 }
}
export function shade(flat){
 const geos=prepare(flat),raw=gunzipSync(irradiance)
 const total=geos.reduce((n,o)=>n+o.geometry.attributes.position.count,0)
 const evening=gunzipSync(warmMap),match=raw.length===4*total&&evening.length===total
 if(!match)console.warn('Scene changed, rerun bake/compute.sh for updated light')
 let k=0
 for(const o of geos){
  const m=o.material,g=o.geometry,p=g.attributes.position,c=g.attributes.color,color=new Float32Array(p.count*3)
  const wood=m.map?.name==='oak',cabinet=m.map?.name==='veneer'
  const warm=new Uint8Array(p.count*3)
  if(wood&&!m.vertexColors)polished(m)
  dualLight(m)
  // MSAA can extrapolate the depth of an almost edge-on panel past an
  // opaque wall. Use slope bias for room and cabinet panels only. No
  // constant depth shift on head-on surfaces, flooring or glass.
  if(g.type==='BoxGeometry'&&!wood&&!o.userData.floorCovering){
   const {width,height,depth}=g.parameters
   if(Math.max(width,height,depth)>.45){
    m.polygonOffset=true
    m.polygonOffsetFactor=1
   }
  }
  for(let i=0;i<p.count;i++,k+=4){
   const ao=match?raw[k+3]/255:.88
   const indirect=.055+.25*ao**1.65
   const glow=match?5*(evening[k/4]/255)**2:.25
   const late=(.024+.104*ao**1.65+.94*glow/(1+.54*glow))*(.60+.47*ao)
   const tint=cabinet?[.95,.68,.48]:[1,.71,.50]
   for(let j=0;j<3;j++){
    warm[i*3+j]=Math.min(255,Math.round(255/1.35*late*tint[j]*(c?c.array[i*3+j]:1)))
    const a=match?raw[k+j]/255:.25,light=a*a*5
    const b=(indirect+light*1.25/(1+light*.36))*(.64+.44*ao)
    color[i*3+j]=b*(cabinet?(j===0?.83:j===1?.918:1.07):(j===0?.94:j===1?.986:1.03))*(c?c.array[i*3+j]:1)
   }
  }
  m.vertexColors=true
  g.setAttribute('warmColor',new T.BufferAttribute(warm,3,true))
  g.setAttribute('color',new T.BufferAttribute(color,3))
 }
 flat.traverse(o=>{
  if(!o.isMesh)return
  if(o.renderOrder===1&&o.material.transparent)o.material.opacity*=.62
 })
 batch(flat)
}
