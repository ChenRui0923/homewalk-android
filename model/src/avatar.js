import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI,abs,max,min,hypot,atan2}=Math
const tau=PI*2
const v=(...args)=>new T.Vector3(...args)
const bell=t=>Math.exp(-t*t)
const rounded=(t,p)=>Math.sign(t)*abs(t)**p

// Keep the articulated visitor independent of the static light bake. All small
// clothing details share one cloth swatch and are batched with the nearest bone.
function cloth(){
  const n=128, pixels=new Uint8Array(n*n*4)
  let seed=3719
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    seed=seed*16807%2147483647
    const yarn=sin(tau*(x+y)/4)*9+cos(tau*y/4)*4+seed/2147483647*33
    const gray=Math.min(255,222+yarn)
    pixels.set([gray,gray,gray,255],(x+y*n)*4)
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  return new T.MeshStandardMaterial({vertexColors:true,map:tex,roughness:.8})
}

function tailor(material){
  const parts=new Map(), base=new T.Color()
  function bone(parent,x=0,y=0,z=0){
    const joint=new T.Bone()
    joint.position.set(x,y,z)
    parent.add(joint)
    parts.set(joint,{positions:[],colors:[],uv:[],indices:[],seams:[]})
    return joint
  }

  // Cross-sections in cm, bottom to top [y, width/2, depth/2, z, x].
  // warp shapes the silhouette and returns optional local ambient occlusion.
  function loft(joint,color,rows,n=20,warp,power=1,tilt=0){
    const {positions,colors,uv,indices,seams}=parts.get(joint)
    const start=positions.length/3, stride=n+1
    const [cy,,,cz=0]=rows[rows.length>>1]
    const circumference=max(...rows.map(r=>r[1]+r[2]))*PI
    const repeats=Math.max(1,Math.round(circumference/13))
    base.set(color)
    rows.forEach(([y,rx,rz,z=0,x=0],i)=>{
      const ring=start+i*stride
      seams.push([ring,ring+n])
      for(let k=0;k<=n;k++){
        const a=(k%n)*tau/n
        const pt=[x+rx*rounded(cos(a),power),y,z+rz*rounded(sin(a),power)]
        const tint=warp?.(pt,a,i)??1
        const h=pt[1]-cy, d=pt[2]-cz
        positions.push(pt[0],cy+h*cos(tilt)-d*sin(tilt),cz+d*cos(tilt)+h*sin(tilt))
        colors.push(base.r*tint,base.g*tint,base.b*tint)
        uv.push(k/n*repeats,(y-rows[0][0])/13)
        if(i>0&&k<n){
          const u=ring+k
          indices.push(u-stride,u,u+1,u-stride,u+1,u-stride+1)
        }
      }
    })
    const end=start+(rows.length-1)*stride
    for(let k=1;k<n-1;k++) indices.push(start,start+k,start+k+1,end,end+k+1,end+k)
  }
  function oval(joint,color,x,y,z,rx,ry,rz,tilt=0,n=12){
    const rows=[]
    for(let i=0;i<=8;i++){
      const a=.5*PI*(i/4-1)*.99
      rows.push([y+ry*sin(a),rx*cos(a),rz*cos(a),z,x])
    }
    loft(joint,color,rows,n,null,1,tilt)
  }
  function cord(joint,color,r,points,n=6){
    const {positions,colors,uv,indices}=parts.get(joint)
    base.set(color)
    const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)))
    const steps=points.length*3
    const {normals,binormals}=curve.computeFrenetFrames(steps,false)
    for(let i=0;i<=steps;i++){
      const center=curve.getPointAt(i/steps), ring=positions.length/3
      for(let k=0;k<n;k++){
        const a=tau*k/n, rad=typeof r==='function'?r(i/steps):r
        const p=center.clone().addScaledVector(normals[i],rad*cos(a)).addScaledVector(binormals[i],rad*sin(a))
        positions.push(...p.toArray())
        colors.push(base.r,base.g,base.b)
        uv.push(k/n,i/steps)
        if(!i)continue
        const a0=ring+k,a1=ring+(k+1)%n
        indices.push(a0-n,a1-n,a1,a0-n,a1,a0)
      }
    }
  }
  // One skinned draw call. Blend the continuous trouser and sleeve rings
  // through the knees and elbows instead of interpenetrating rigid cuffs.
  function finish(root,limbs){
    const bones=[...parts.keys()], meshes=[]
    const bends=new Map()
    for(const {arm,elbow,thigh,shin} of limbs){
      bends.set(arm,elbow)
      bends.set(thigh,shin)
    }
    root.updateMatrixWorld(true)
    for(const [joint,{positions,colors,uv,indices,seams}] of parts){
      if(!positions.length)continue
      const g=new T.BufferGeometry()
      g.setIndex(indices)
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.computeVertexNormals()
      const normal=g.attributes.normal
      for(const [i,j] of seams){
        const a=v().fromBufferAttribute(normal,i).add(v().fromBufferAttribute(normal,j)).normalize()
        normal.setXYZ(i,a.x,a.y,a.z)
        normal.setXYZ(j,a.x,a.y,a.z)
      }
      // Soft skylight and a broad side key, even in the low-cost display mode.
      for(let i=0;i<normal.count;i++){
        const x=normal.getX(i), y=normal.getY(i), z=normal.getZ(i)
        const key=max(0,-.54*x+.71*y+.43*abs(z))
        const shade=.5+.17*y+.62*key+.2*abs(z)
        for(let k=0;k<3;k++) colors[3*i+k]*=shade
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      const ids=[],weights=[],child=bends.get(joint)
      for(let i=0;i<normal.count;i++){
        const y=positions[i*3+1]
        let other=joint,mix=0
        if(child){
          const d=child.position.y-y
          if(d>-7){
            other=child
            mix=T.MathUtils.smoothstep(d,-7,7)
          }else if(y>-14){
            other=joint.parent
            mix=T.MathUtils.smoothstep(y,-14,3)
          }
        }
        ids.push(bones.indexOf(joint),bones.indexOf(other),0,0)
        weights.push(1-mix,mix,0,0)
      }
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
      meshes.push(g.applyMatrix4(joint.matrixWorld))
    }
    const mesh=new T.SkinnedMesh(mergeGeometries(meshes),material)
    root.add(mesh)
    mesh.bind(new T.Skeleton(bones))
    mesh.boundingSphere=new T.Sphere(v(0,85,0),108)
    parts.clear()
  }
  return {bone,loft,oval,cord,finish}
}

const cotton=0x969f92, binding=0x7f8e81, knit=0x64756c
const skin=0xd7a382, lip=0xb57461, ear=0xbd8063, hair=0x342b28
const pants=0x53565b, seam=0x41434c, denim=0x595d66
const white=0xf6f3e8, canvas=0xe5e0d5, sole=0xb5aa98, charcoal=0x222629

function jacket(body,{loft,cord,oval}){
  // Rib knit worked over the waistband.
  loft(body,binding,[[-.5,18.41,13.5,.85],[0,18.67,13.82,.8],[3.3,18.44,13.67,.8],[4.9,18.21,13.12,.8]],48,(p,a,i)=>{
    p[1]-=.71*sin(a)+.29*sin(4*a+.5)
    return [.55,1,.86,.48][i]+.07*cos(22*a)
  },.78)
  loft(body,cotton,[
    [3.3,17.56,12.64,.7],[3.9,18.77,13.88,.7],[4.6,19.6,14.01,.7],[6.3,19.73,13.71,.7],
    [9.8,18.73,13.36,.7],[12,18.6,13.18,.75],[14,18.4,12.65,.5],[17,17.55,12.42,.5],
    [21,17.44,12.53,.5],[26,17.82,12.71,.35],[31,18.9,13,.1],[35,19.8,13,.1],
    [39,20.3,12.8,.2],[43,20.7,11.97,.4],[46,21.1,10.75,.4],[48,21.55,9.2,.3],
    [49.8,19.5,8.21,.15],[51.6,15.3,7.35],[53.4,10.7,6.45,-.6],[54,6.4,5.9,-1.4]
  ],52,(p,a,i)=>{
    const h=p[1], back=max(0,sin(a)), side=abs(cos(a))
    const folds=.34*sin(8*a+.064*h)+.28*sin(13*a-.11*h)+.24*sin(4*a+.51*h)
    const f=folds*(.45+.66*side)+.42*cos(1.27*h+2*sin(a*3))*bell((h-11)/7)
    p[0]+=f*cos(a)
    p[2]+=f*sin(a)
    p[1]+=(-sin(a)+.31*sin(a*4+.4))*max(0,1-i/11)
    return (.98+.11*f)*(i===0?.48:1)*(1-.45*back*bell((h-42)/10))*(1-.34*side**8*bell((h-35)/10))
  },.89)
  loft(body,white,[[51.8,8,7.3,-1.3],[53.2,8,7,-1.3],[54.1,7.7,6.8,-1.3],[54,6,6,-1.3]])
  loft(body,skin,[[50,6.7,6,-1],[55,5.5,5.53,-1.35],[59,5.2,5.43,-1.95],[64,5.2,5.55,-2.45]],24,
    (p,a,i)=>[.64,.88,.85,.58][i])
  // The dropped hood folds into the back, not a second collar around the face.
  loft(body,binding,[
    [32.7,2.2,1.33,12.2,-.5],[33.8,6,2.1,13.4,-.58],[36,9.5,3.03,13.9,-.57],
    [39,12,3.34,13.95,-.44],[42,13.9,3.55,13.25,-.32],[45,14,3.9,12.35],
    [48,13,4.25,10.9],[51,12.5,4.6,8.7],[54,11.5,5.1,6.27],[55.8,9.21,4.7,4.15],
    [56.4,7.8,3.3,3.72],[55.5,7.6,2.6,3.9]
  ],40,(p,a,i)=>{
    const t=cos(a),f=.43*sin(6*a+.45*i)+.51*cos(10*a-.14*i)
    p[1]+=t*t*2.4+f*.55
    p[2]+=f-.012*p[0]**2
    return .96+f*.184-.15*bell(t*20)
  })
  cord(body,knit,.14,[[-.5,33.8,15.5],[-.46,36.2,16.8],[-.5,40,17.45],[-.3,45,16.45],[0,48,15.1],[0,52,12.55],[0,55.4,9.41]])
  for(const side of [-1,1]){
    const path=[[10.9,45.6,12.7],[13.2,49.9,8.25],[11,54,3.3],[8.5,55.3,-2.5],[6.7,53.5,-6.4],[3.3,50.35,-9.21]]
    cord(body,cotton,t=>.75+sin(PI*t)*2.65,path.map(([x,y,z])=>[x*side,y,z]),12)
    cord(body,knit,.2,[[3.8*side,51,-9],[4.3*side,47,-11.4],[5.1*side,40.2,-13],[4.9*side,35,-13.4]])
    oval(body,charcoal,4.9*side,35,-13.4,.25,.89,.26)
    cord(body,binding,.32,[[7.6*side,9,-11.8],[10.4*side,15,-10.38],[12.2*side,20,-9.4]])
  }
  cord(body,knit,.31,[[0,4,-11.67],[0,9,-12.6],[0,18,-12.27],[0,28,-12.61],[0,37,-13.1],[0,44,-11.63],[0,50,-8.92]])
  oval(body,charcoal,0,48,-10.04,.51,1.26,.24)
}

function portrait(head,{loft,oval,cord}){
  loft(head,skin,[
    [-.35,1.7,2.2,-6.2],[.2,3.5,3.92,-4.93],[1.8,5.26,5.56,-3.34],[3.8,6.33,7.28,-1.46],
    [5.8,6.9,8.59,-.29],[7,7.07,9.1,.14],[8.6,7.15,9.18,.24],[9.35,7.23,9.1,.23],
    [10.8,7.24,9.53,.3],[13.2,7.06,9.49,.44],[15.05,6.74,9.21,.54],
    [17.56,5.64,7.6,.55],[19.48,4,5.68,.54],[20.7,1.6,2.87,.33]
  ],40,(p,a,i)=>{
    const cheek=bell((abs(p[0])-3.8)/2.35)*max(0,-sin(a))
    p[2]+=cheek*([0,0,0,-.11,-.46,-.29,.22,.24,-.21][i]||0)
    return (.72+.28*max(0,-sin(a)))*(1-.23*cheek*bell((i-6.5)/.88))
  },.88)
  loft(head,skin,[[5.94,.51,.35,-8.88],[6.31,1.18,.77,-9.06],[6.76,1.24,1.45,-9.12],[7.16,.84,1.27,-9.24],[8.71,.72,.88,-8.87],[9.9,.85,.69,-8.58],[11,1.25,.65,-8.03]],12)
  cord(head,lip,.16,[[-1.94,3.84,-8.56],[-1.1,3.63,-8.72],[0,3.49,-8.82],[1.1,3.63,-8.72],[1.94,3.84,-8.56]])
  for(const s of [-1,1]){
    oval(head,skin,s*7.29,7.35,.08,1,2.68,1.67,.16)
    oval(head,ear,s*7.97,7.46,-.18,.43,1.73,1.21,.16)
    oval(head,skin,s*8.12,7.06,-.62,.41,.78,.53,.16)
    const line=(c,r,pts)=>cord(head,c,r,pts.map(([x,y,z])=>[x*s,y,z]))
    line(hair,t=>.1+.21*sin(t*PI),[[1.33,10.71,-9.17],[2.95,10.67,-8.95],[4.43,10.83,-8.16],[5.41,10.14,-7.05]])
    line(hair,.145,[[1.77,8.78,-8.76],[2.99,9.13,-8.39],[4,9.18,-7.89],[4.8,8.98,-7.25]])
    oval(head,canvas,s*3.1,8.78,-8.03,1.15,.45,.39,.1)
    oval(head,hair,s*3.24,8.78,-8.27,.45,.47,.26)
  }
  // Shape the cut from the nape and temples up to the swept crown.
  loft(head,hair,[
    [3.9,6.24,8.41,.55],[4.72,7.12,9.27,.73],[7.23,7.92,10.04,.74],
    [10.31,8.28,10.34,.53],[12.68,8.41,10.68,.32],[14.83,8.53,10.75,.04],
    [16.42,8.4,10.52,-.33],[18.17,7.93,9.87,-.62,-.22],[19.97,6.86,8.31,-.94,-.65],
    [21.48,5.4,6.51,-1.43,-.93],[22.39,3.56,4.33,-1.72,-1.15],[22.98,1.65,2,-1.71,-1.34],[23.13,.35,.49,-1.69,-1.41]
  ],80,(p,a,i)=>{
    const front=max(0,-sin(a)),side=abs(cos(a))
    const rise=front**1.28*9.9+side**3*4.63+front*.66+.36*cos(a*7+.22)+.11*sin(35*a)
    p[1]+=rise*([1,.96,.78,.55,.41,.28,.17,.085,.04][i]||0)
    const u=a+.021*i+.066*sin(i*.74)+.12*sin(a)*i*.1
    const f=.15*sin(16*u)+.125*sin(27*u+1)+.095*sin(11*u+.5)
    const amp=.45+.72*bell((i-7)/3)
    p[0]+=f*amp*cos(a)
    p[2]+=f*amp*sin(a)
    p[1]+=max(0,i-5)*.09*f+.56*cos(a-.76)*bell((i-8)/2)
    return (.78+amp*f+.18*sin(37*u))*(.79+.048*i)
  })
  for(let i=0;i<5;i++){
    const h=i*.42
    cord(head,i%2?hair:0x392f2a,t=>.07+.57*sin(PI*t),[
      [4.81-h,16.67+h,-6.8],[2.61-h,16.71+h,-9.82],[-1.61-h,15.98+h,-10.66+.12*h],
      [-5.71-h*.52,14.47+h,-7.78+h],[-7.14,12.55+h,-4.45+h]
    ],9)
  }
}

function sleeve(arm,elbow,s,{loft,oval,cord}){
  function pleats(p,a,i){
    const f=.22*cos(6*a+.14*i)+.17*sin(3*a-1.46*i)+.16*sin(4*a+1.05*i)
    p[0]+=f*cos(a)
    p[2]+=f*sin(a)
    p[1]+=.59*sin(2*a+.67*i)
    return (.92+.17*f)*(.97-.29*max(-s*cos(a),0))
  }
  const lower=[
    [-22.7,3.19,3.61],[-22.05,4.24,4.63],[-20.6,4.92,5.1],[-18.7,4.65,5.21],
    [-17.5,4.3,4.75],[-16,4.96,5.54],[-12,5.03,5.76],[-8,5.5,6.03],
    [-6,5.38,5.9],[-4.33,5.63,6.4],[-3.1,5.42,5.87],[-.33,6.03,6.51]
  ]
  loft(arm,cotton,[
    ...lower.map(([y,...r])=>[y+elbow.position.y,...r]),
    [-24.4,5.59,6.06],[-22,5.88,6.21],[-17,5.72,6.7],[-13,5.96,6.89],[-7,6.45,7.2],
    [-3.5,6.77,7.42],[.42,6.26,6.77,0,-s*.5],[3,4.94,5.1,0,-s*1.65],
    [4.42,3.16,3.55,0,-s*3],[5.1,1.59,2,0,-s*4.26]
  ],24,pleats)
  loft(elbow,binding,[[-25.6,3.11,3.46],[-25.32,3.36,3.82],[-22,3.53,3.89],[-21.4,3.69,4.13]],24,
    (p,a,i)=>[.68,.93,.82,.52][i]+.058*cos(11*a))
  cord(arm,binding,.12,[[s*5.48,-26,2.89],[s*5.26,-17,2.84],[s*5.88,-8,2.93],[s*5.53,-2,3.35],[s*2.87,2.6,3.64]])
  // Relaxed palm, thumb, and four fingers curling toward the inner thigh.
  loft(elbow,skin,[
    [-35.6,1.63,3.61,.34,-s*.63],[-34.1,1.96,4.23,.2,-s*.54],[-30.9,2.11,4.1,.02,-s*.36],
    [-28,2.22,3.35,0,-s*.18],[-26.3,2.21,2.93],[-23.9,2.59,3.28]
  ],16,(p,a,i)=>[.81,.93,1,.94,.72,.42][i])
  for(let i=0;i<4;i++){
    const z=(i-1.5)*1.81+.26, l=[5.6,6.67,6.04,4.46][i]
    cord(elbow,skin,t=>.88+.14*cos(t*2.58),[
      [0,-33.58,z],[-s*.46,-35,z],[-s*1.12,-35-.57*l,z+.14],[-s*2,-35-.88*l,z+.13],[-s*2.57,-35-l,z]
    ],8)
    oval(elbow,skin,-s*2.57,-35-l,z,.69,.69,.69,0,8)
  }
  oval(elbow,skin,-s*1.66,-31.98,-3.83,1.22,3.89,1.33,.13)
  if(s===-1){
    loft(elbow,charcoal,[[-27.53,2.51,3.13],[-25.71,2.65,3.46]],16)
    oval(elbow,sole,-2.25,-26.73,.27,.7,1.93,1.81)
    oval(elbow,charcoal,-2.53,-26.73,.27,.57,1.71,1.62)
  }
}

function leg(thigh,shin,s,{loft,cord}){
  function wrinkle(p,a,i){
    const f=.211*cos(6*a+.15*i)+.14*sin(3*a-1.57*i)+.13*cos(5*a+1.47*i)
    p[0]+=f*cos(a)
    p[2]+=f*sin(a)
    p[1]+=.45*sin(2*a+.6*i)
    // At the rise, merge each leg into half of one waistband. Keeping the
    // centre seam inside the adjacent leg avoids a separate pelvis cap.
    const t=T.MathUtils.smoothstep(p[1],-15,-5)
    if(t){
      const x=8.31+8.93*s*cos(a)
      const z=abs(sin(a))<1e-5?0:12.03*Math.sign(sin(a))*max(0,1-(abs(x)/17.24)**2.44)**.41
      p[0]+=t*(s*(x-8.31)-p[0])
      p[2]+=t*(.64+z-p[2]-.065*s)
    }
    return (.94+.23*f)*(1-.22*max(-s*cos(a),0)**2*(1-t))
  }
  const lower=[
    [-35.96,5.21,6.35],[-35.17,5.69,6.68,-.24],[-33.24,5.17,6.12,-.25],
    [-31.39,5.76,6.8,-.32],[-28.8,5.39,6.24,-.25],[-23.3,5.53,6.26,.12],[-17,5.75,6.6,.52],
    [-11,6.16,7.03,.76],[-7.3,6.06,6.89,.63],[-5.13,6.27,6.74,.47],[-3,6,6.66,.13],[-1.31,6.24,6.61,.16]
  ]
  loft(thigh,pants,[
    ...lower.map(([y,...r])=>[y+shin.position.y,...r]),
    [-40.11,6.41,6.66],[-37.76,6.14,6.55],[-35.92,6.51,6.93],
    [-32.65,6.39,7.17],[-24,6.99,8.02],[-16,7.92,9.21,.29],[-11,8.54,9.74,.42],
    [-8.5,8.87,10.5,.78],[-6.2,8.99,10.77,.87],[-1.59,8.77,10.58,.85],[1.68,8.21,9.44,.73]
  ],26,wrinkle)
  loft(shin,seam,[[-37.4,5.03,6.04],[-37,5.41,6.39],[-34.9,5.46,6.47]],24)
  cord(thigh,denim,.112,[[-s*4.11,-2.81,12.42],[0,-2.86,11.93],[s*4.09,-2.7,9.68]])
  cord(thigh,seam,.128,[[s*6.04,-39,1.9],[s*6.19,-35,1.83],[s*6.83,-24,2],[s*8.24,-12,2.12],[s*8.81,-6,2.21]])
  cord(shin,seam,.128,[[s*5.2,-35,1.48],[s*5.14,-28,1.46],[s*5.46,-17,2.12],[s*5.99,-10,2],[s*5.93,-3,1.97]])
}

function sneaker(shoe,{loft,cord}){
  loft(shoe,white,[[-4,3.91,4.77],[6.19,3.75,4.69]],16)
  loft(shoe,sole,[[-8,4.99,12.66,-5.69],[-7.72,5.32,13.13,-5.78],[-7.38,5.42,13.28,-5.79]],24,null,.72)
  loft(shoe,canvas,[[-7.58,5.41,13.25,-5.78],[-7.21,5.54,13.35,-5.78],[-5.24,5.5,13.29,-5.77],[-4.98,5.36,13.26,-5.73]],24,null,.72)
  loft(shoe,white,[
    [-5.1,5.31,13.1,-5.72],[-3.27,5.15,12.86,-5.7],[-1.94,5.04,11.89,-4.87],
    [-.82,4.89,9.12,-2.36],[.91,4.74,7.07,-.72],[2.79,4.57,6.12,.24],[3.05,4.16,5.8,.5]
  ],24,(p,a,i)=>[.69,.88,.99,1,.96,.78,.55][i],.79)
  loft(shoe,binding,[[1.31,4.79,6.97,-.61],[2.65,4.62,6.29,.1],[2.96,4.42,6.11,.19]],24,null,.8)
  for(let i=0;i<4;i++){
    const y=-1.12+.76*i,z=-12.13+1.58*i
    cord(shoe,canvas,.23,[[-2.93,y-.48,z+.66],[0,y+.19,z],[2.93,y-.48,z+.66]])
  }
}

// Ankle contact fades as the shoe rolls off the floor. Vertex alpha keeps
// the foot shadows soft with no texture fetch and no depth writes.
function footShadow(root){
  const g=new T.PlaneGeometry(27,49,12,16).rotateX(-PI/2)
  const pos=g.attributes.position,rgba=[]
  for(let i=0;i<pos.count;i++){
    const r=hypot(pos.getX(i)/13.5,pos.getZ(i)/24.5)
    rgba.push(.009,.005,.003,1-T.MathUtils.smoothstep(r,.23,1))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
  const shadow=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  shadow.renderOrder=1
  root.add(shadow)
  return shadow
}

// World metres, local centimetres. Face -Z. A whole walk cycle covers 1.244 m.
export function createAvatar(){
  const group=new T.Group(),model=tailor(cloth())
  const {bone,finish}=model
  const root=bone(group),hips=bone(root,0,88.72),body=bone(hips),head=bone(body,0,59,-2.23)
  group.name='漫游人物 · 1.71 m'
  jacket(body,model)
  portrait(head,model)
  const limbs=[]
  for(const side of [-1,1]){
    const arm=bone(body,19.17*side,46.52,.5)
    const elbow=bone(arm,0,-26.46)
    const thigh=bone(hips,8.31*side)
    const shin=bone(thigh,0,-40.58)
    const shoe=bone(shin,0,-40.58)
    sleeve(arm,elbow,side,model)
    leg(thigh,shin,side,model)
    sneaker(shoe,model)
    limbs.push({side,arm,elbow,thigh,shin,shoe,contact:footShadow(root)})
  }
  finish(root,limbs)
  root.scale.setScalar(.01)
  let heading=0,dir=1,sense=1
  function pose(phase=0,walking=0,{forward=1,right=0,dt=1}={}){
    const w=T.MathUtils.clamp(walking,0,1),rest=1-w
    if(hypot(forward,right)>.01){
      if(abs(forward)>.16||abs(right)<.12)sense=forward<0?-1:1
      dir=T.MathUtils.damp(dir,sense,17,dt)
      heading=T.MathUtils.damp(heading,-atan2(right*sense,abs(forward)),14,dt)
    }
    root.rotation.y=heading*w
    const c=cos(phase)*dir*w,s=sin(phase)*w
    hips.position.set(.93*rest+s*1.75,88.72-w*(1.12+3.35*c*c),0)
    body.rotation.set(-.017-.04*w,.112*c-.045*rest,.028*s+.031*rest)
    head.rotation.set(.048+.012*w,-.094*c+.11*rest-.34*heading*w,-.021*s-.061*rest)
    for(const {side,arm,elbow,thigh,shin,shoe,contact} of limbs){
      arm.rotation.set(-.119-side*c*.31+.067*side*rest,0,side*(.135-.027*w))
      elbow.rotation.set(.246+.143*w+.036*side*rest-.05*c*side,.15*side,-.199*side)
      // Linear travel during the planted half. The heel and toe roll on contact.
      const f=phase+(side<0?PI:0),swing=max(0,-sin(f)),a=cos(f)
      const planted=sin(f)>=0
      const stride=planted?1-2*Math.acos(a)/PI:a
      const dz=(31.1*stride-1.4*stride**5)*dir*w+(side*3.1-1)*rest
      const roll=(.155*max(0,a*dir)**5-.216*max(0,-a*dir)**4-.232*swing)*w
      const ankle=8*cos(roll)+max(7*sin(roll),-18.4*sin(roll))+9.12*w*swing*swing
      const dy=hips.position.y-ankle
      const dx=side*(1.96*rest+.35*w)-hips.position.x
      const length=hypot(dy,dx)
      const flex=Math.acos(min(1,hypot(length,dz)/81.16))
      const bend=atan2(dz,length)+flex,lean=atan2(dx,dy)
      thigh.rotation.set(bend,0,lean,'ZXY')
      shin.rotation.x=-2*flex
      shoe.rotation.set(roll-bend+2*flex,-.078*side,-lean,'XZY')
      contact.position.set(8.31*side+hips.position.x+dx,.52,-dz-5.64+roll*34)
      contact.rotation.y=-.078*side
      contact.scale.z=1-1.66*abs(roll)
      contact.material.opacity=.52*(1-.96*w*swing)
    }
  }
  pose()
  return {group,pose}
}
