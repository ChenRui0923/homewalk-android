import {daylight} from './window-light.js'
import * as T from 'three'
import {city,streetLights} from './city.js'

// A single live uniform for the whole room, including reflected views.
// Retain each original program key (floor gloss, waxed leather, haze).
const dusk={value:0}
const nightKey=new WeakSet()
export function dualLight(material){
 if(nightKey.has(material))return
 nightKey.add(material)
 const key=material.customProgramCacheKey(),build=material.onBeforeCompile
 material.customProgramCacheKey=()=>key+'-evening'
 material.onBeforeCompile=function(shader,renderer){
  build.call(this,shader,renderer)
  daylight(shader)
  shader.uniforms.atDusk=dusk
  shader.vertexShader='attribute vec3 warmColor; uniform float atDusk;\n'+shader.vertexShader.replace(
    '#include <color_vertex>','#include <color_vertex>\nvColor.rgb=mix(vColor.rgb,1.35*warmColor,atDusk);')
  // The broad window reflection on wood and leather fades after sunset.
  shader.fragmentShader='uniform float atDusk;\n'+shader.fragmentShader
    .replace('+=refl*strength','+=mix(1.,.04,atDusk)*refl*strength')
    .replace('*wax*lobe.x','*mix(1.,.18,atDusk)*wax*lobe.x')
 }
}
function skyline(flat){
 const streets={value:streetLights()},blocks={value:city()}
 flat.getObjectByName('室外 · 街道与楼群').traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,build=m.onBeforeCompile,id=m.map.name,key=m.customProgramCacheKey()
  const lights=id==='avenue'?streets:id==='facade'?blocks:null
  m.customProgramCacheKey=()=>key+'-sky-'+id
  m.onBeforeCompile=function(s,r){
   build.call(this,s,r)
   s.uniforms.atDusk=dusk
   if(lights)s.uniforms.litWindows=lights
   s.fragmentShader='uniform float atDusk;\n'+(lights?'uniform sampler2D litWindows;\n':'')+
   s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 evening=outgoingLight*vec3(.012,.027,.054);
      ${lights?'evening+=texture2D(litWindows,vMapUv).rgb;':''}
      outgoingLight=mix(outgoingLight,evening,atDusk);
      #include <opaque_fragment>`)
  }
 })
}
export function illumination(scene,flat,hemi,sky){
 skyline(flat)
 // A single wide lobe for the six bulbs, aimed just below the glass.
 // Keeping its cone below the ceiling also leaves upstairs unaffected.
 const pendant=new T.SpotLight(0xffc690,0,3.25,1.20,.80,2)
 pendant.position.set(0,2.24,-.54)
 pendant.target.position.set(.12,0,-.52)
 scene.add(pendant,pendant.target)
 const curtains=new Set(),glass=new Map(),strips=new Map(),amber=new Set()
 flat.traverse(o=>{
   if(!o.isMesh)return
   const m=o.material
   if(m.name==='客厅琥珀灯罩')amber.add(m)
   if(m.isMeshBasicMaterial&&o.renderOrder===3&&m.opacity===.74)curtains.add(m)
   if(m.isMeshBasicMaterial&&!m.transparent&&m.color.r>.9&&!m.map&&!strips.has(m))
    strips.set(m,m.color.clone())
   if(m.isMeshStandardMaterial&&m.emissive.getHex()&&!glass.has(m))glass.set(m,m.emissiveIntensity)
 })
 return night=>{
   dusk.value=night?1:0
   pendant.intensity=night?1.52:0
   hemi.intensity=night?2.26:2.34
   hemi.color.setHex(night?0xffe3c9:0xfffaff)
   sky.intensity=night?.037:.19
   scene.environmentIntensity=night?.11:.276
   scene.background.setHex(night?0x121f36:0xe9e7e1)
   for(const m of amber){
     m.opacity=night?.25:.425
     m.emissive.setHex(night?0xcd722a:0)
   }
   for(const m of curtains)m.color.setHex(night?0x82726c:0xfffef9)
   for(const [m,c] of strips)night?m.color.setHex(0xffc587):m.color.copy(c)
   for(const [m,k] of glass)m.emissiveIntensity=k*(m.name==='琥珀灯芯'?(night?3.8:.26):night?1.38:m.name==='盆内洗树灯'?.04:.62)
 }
}
