import * as T from 'three'

// Project the balcony aperture and its real occluders in a fixed world
// frame. Only furnishings can change. Neither looking around nor the
// reflected camera in the TV should trigger another shadow render.
const sunlight={value:null},project={value:new T.Matrix4()},floorMap={value:null}
const sunLayer=4,floorLayer=5
const roomDepth=1280

export function daylight(shader){
 Object.assign(shader.uniforms,{sunlight,projectSun:project,footprints:floorMap})
 shader.vertexShader='varying vec3 roomP;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',`#include <project_vertex>
    roomP=(modelMatrix*vec4(transformed,1.)).xyz;`)
 shader.fragmentShader=`
   varying vec3 roomP;
   uniform highp sampler2DShadow sunlight;
   uniform mat4 projectSun;
   uniform sampler2D footprints;
   // Four bilinear comparisons at each of nine positions. Bias along the
   // receiving normal rather than moving the silhouette of a thin caster.
   float balconySun(vec3 p,vec3 n,float ndl){
     float bias=.004+.012*(1.-ndl);
     vec3 uvw=(projectSun*vec4(p+bias*n,1.)).xyz*.5+.5;
     uvw.z-=.00012;
     float sum=0.;
     float width=mix(.85,2.9,smoothstep(-3.84,.45,p.z));
     for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
       vec2 du=vec2(float(i),float(j))*width/${roomDepth}.;
       sum+=texture(sunlight,uvw+vec3(du,0.));
     }
     return sum/9.;
   }
   // Sample an underside-height image at several radii. Narrow furniture
   // feet stay distinct and raised shelves only give a broad faint shadow.
   float contactAt(vec2 p){
     vec2 uv=(p-vec2(0.,1.5))/vec2(5.5,12.)+.5;
     float foot=textureLod(footprints,uv,0.9).r;
     float edge=textureLod(footprints,uv,2.0).r;
     float body=textureLod(footprints,uv,3.35).g;
     float pool=textureLod(footprints,uv,4.65).b;
     return 1.-.37*foot-.205*edge-.315*body-.245*pool;
   }
 `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(roomP.y<2.67 && abs(roomP.x)<2.12 && roomP.z> -3.91){
     if(atDusk<.5 && roomP.z<1.12){
       vec2 atGlass=roomP.xy+(roomP.z+3.874)*vec2(.224,.486);
       vec2 toEdge=vec2(1.36,1.095)-abs(atGlass-vec2(-.04,1.247));
       vec3 geomNormal=normalize(cross(dFdx(roomP),dFdy(roomP)));
       float ndl=dot(geomNormal,normalize(vec3(.224,.486,-1.)));
       if(ndl>0. && min(toEdge.x,toEdge.y)>0.){
         float light=balconySun(roomP,geomNormal,ndl);
         float veil=.36+.64*smoothstep(-.64,-.55,atGlass.x);
         veil*=1.-.58*smoothstep(1.18,1.29,atGlass.x);
         vec3 pigment=diffuseColor.rgb/max(vColor.rgb,vec3(.38));
         outgoingLight+=vec3(1.,.763,.517)*pigment*(1.16*light*veil*ndl);
       }
     }
     if(roomP.y<.024 && roomP.y>-.005 && roomP.z<7.32)
       outgoingLight*=contactAt(roomP.xz);
   }
   #include <opaque_fragment>`)
}

export function windowLight(renderer,scene,flat,list){
 const sun=new T.OrthographicCamera(-2.8,2.8,1.8,-1.8,.1,13)
 sun.position.set(1.344,3.966,-8.22)
 sun.lookAt(0,1.05,-2.22)
 sun.layers.set(sunLayer);sun.updateMatrixWorld()
 project.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
 const depth=new T.DepthTexture(roomDepth,roomDepth,T.UnsignedIntType)
 depth.compareFunction=T.LessEqualCompare
 depth.magFilter=depth.minFilter=T.LinearFilter
 const shadows=new T.WebGLRenderTarget(roomDepth,roomDepth,{depthTexture:depth})
 sunlight.value=depth
 const depthMat=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 const underside=new T.OrthographicCamera(-2.75,2.75,6,-6,.02,1.43)
 underside.position.set(0,-.2,1.5);underside.up.set(0,0,1);underside.lookAt(0,0,1.5)
 underside.layers.set(floorLayer)
 const contact=new T.WebGLRenderTarget(512,1024,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 floorMap.value=contact.texture
 const heightMat=new T.ShaderMaterial({
   side:T.DoubleSide,
   vertexShader:`varying float h;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      h=max(0.,p.y);
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
   fragmentShader:`varying float h;
    void main(){gl_FragColor=vec4(exp(-h*vec3(27.,5.,1.85)),1.);}`
 })
 flat.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshStandardMaterial||o.material.transparent)return
   if(o.material.map?.name==='oak'||o.userData.floorCovering)return
   o.layers.enable(sunLayer)
 })
 for(const item of Object.values(list)){
   if(item.rug)item.g.traverse(o=>o.layers.disable(sunLayer))
   if(item.up||item.rug||item.locked||![0,1,3].includes(item.view))continue
   item.g.traverse(o=>{
     if(o.isMesh&&o.layers.isEnabled(sunLayer))o.layers.enable(floorLayer)
     // Variant selection may toggle these old shadow decals back to visible.
     if(o.renderOrder===1&&o.material?.transparent)o.layers.disable(0)
   })
 }
 let solarDirty=true,groundDirty=true,first=true
 return {
   changed(){solarDirty=groundDirty=true},
   draw(night){
     if(!groundDirty&&(night||!solarDirty))return
     const back=scene.background,old=scene.overrideMaterial,target=renderer.getRenderTarget()
     const clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
     try{
       scene.background=null;renderer.setClearColor(0,1)
       if(groundDirty){
         scene.overrideMaterial=heightMat
         renderer.setRenderTarget(contact);renderer.render(scene,underside)
         groundDirty=false
       }
       if(solarDirty&&(first||!night)){
         scene.overrideMaterial=depthMat
         renderer.setRenderTarget(shadows);renderer.render(scene,sun)
         solarDirty=first=false
       }
     }finally{
       renderer.setRenderTarget(target);renderer.setClearColor(clear,alpha)
       scene.background=back;scene.overrideMaterial=old
     }
   }
 }
}
