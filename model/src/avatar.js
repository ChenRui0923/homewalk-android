import * as THREE from 'three'

// 人物以米为世界单位，内部轮廓按厘米标注。站立时朝向 -Z，脚底为原点。
export function createAvatar() {
  const group=new THREE.Group()
  group.name='漫游人物 · 1.67 m'
  const bind=(parent,x=0,y=0,z=0)=>{
    const o=new THREE.Group()
    parent.add(o)
    o.position.set(x,y,z)
    return o
  }
  const rig=bind(group)
  rig.scale.set(.00887,.01,.01) // 静态含袖宽 42 cm
  const matte=(color,roughness=.88)=>new THREE.MeshStandardMaterial({color,roughness})
  const cotton=matte(0xebe7db), trim=matte(0xd8d1c1)
  const trousers=matte(0x526273), twill=matte(0x455362)
  const skin=matte(0xcf9b7a), hair=matte(0x31251f,.71)
  const rubber=matte(0xdfddd3), canvas=matte(0xf5f3ec), detail=matte(0xb3ac9c)

  // 每行描述一个横截面 [高度、横半径、前后半径、前后偏移、左右偏移]。
  // 共用环顶点保持平滑曲面，可用局部函数给发际线和衣褶塑形。
  function loft(parent,mat,rows,n=16,warp) {
    const v=[],indices=[]
    for(let i=0;i<rows.length;i++){
      const [h,rx,rz,dz=0,dx=0]=rows[i]
      for(let k=0;k<n;k++){
        const a=2*Math.PI*k/n
        const p=[dx+rx*Math.cos(a),h,dz+rz*Math.sin(a)]
        if(warp) warp(p,a,i)
        v.push(...p)
        if(i===0) continue
        const a0=(i-1)*n+k,b0=(i-1)*n+(k+1)%n
        indices.push(a0,a0+n,b0+n,a0,b0+n,b0)
      }
    }
    const top=(rows.length-1)*n
    for(let k=1;k<n-1;k++) indices.push(0,k,k+1,top,top+k+1,top+k)
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh=new THREE.Mesh(geo,mat)
    parent.add(mesh)
    return mesh
  }
  const oval=(parent,mat,x,y,z,rx,ry,rz)=>{
    const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mat)
    m.scale.set(rx,ry,rz)
    m.position.set(x,y,z)
    parent.add(m)
    return m
  }

  const hips=bind(rig,0,86.2)
  const body=bind(hips)
  loft(hips,trousers,[[-4,11,6,1],[-2,14,9.4,1],[3,15.7,10.4,1],[9,14,9.2],[13,12,8.5]])
  loft(body,cotton,[
    [1.5,15.6,11,1],[2.2,16.1,11.3,1],[5,16.1,11.4,1],[9,15.3,11.2,1],
    [14,15.1,10.6,.6],[19,14.4,10.5,.5],[27,15,10.9,.15],[36,16.5,11.6],
    [42,17,11.4,-.3],[46,17.6,10.2,-.45],[49,18.1,8.2,-.25],[51,15.3,7.2],
    [53.3,9,6.5,-.7],[54,6,5.9,-1]
  ],24,(p,a,i)=>{
    const fold=(Math.sin(a*11+.2*i)+Math.sin(a*6-.32*i))*.18
    p[2]+=Math.sin(a)*fold*Math.max(0,1-i/9)
    if(i<3) p[1]-=.8*Math.sin(a)
  })
  // 圆领滚边、后颈与下颌
  loft(body,trim,[[52.7,7.8,6.6,-.9],[53.5,7.35,6.55,-1],[54.4,6.7,6.13,-1],[54.55,6,5.75,-1]])
  loft(body,skin,[[51,5.7,5.5,-.9],[55,5.25,5.1,-1.1],[61,4.87,5,-1.5],[65,5.2,5,-1.5]])
  const head=bind(body,0,59,-1.9)
  loft(head,skin,[
    [-.8,2.4,3.1,-5.1],[.1,4.4,5,-4],[2.6,6.2,7.6,-1.55],
    [5.6,7,8.8,-.5],[9,7.35,9.15],[13,7.3,9.4,.35],[16,6.7,8.4,.5],
    [19,4.8,6,.5],[20,2.1,3,.5]
  ],22)
  for(const side of [-1,1]) oval(head,skin,side*7.25,7.2,.08,1.04,2.32,1.56)
  loft(head,hair,[
    [4.6,6.58,8.4,.5],[5.5,7.26,9.2,.65],[9.3,7.97,9.94,.57],[14,8.2,10.2,.18],
    [16.9,7.63,9.37,-.39,-.3],[19.25,6.2,7.72,-.59,-.6],[20.6,4.8,5.71,-.91,-.88],
    [21.46,2.84,3.3,-1.45,-1.1],[21.8,.73,1,-1.5,-1.3]
  ],26,(p,a,i)=>{
    const angle=Math.sin(a)
    const rise=Math.max(0,-angle)**1.4*8.45 + 1.44*(1-angle) + .67*Math.cos(a*3+.2)
    p[1]+=rise*([1,.96,.63,.26,.116,.04][i]||0)
    p[2]+=Math.max(0,angle)*(.92-.45*Math.sin(a*4))*Math.max(0,1-i/5)
  })

  const arms=[],legs=[]
  for(const side of [-1,1]){
    const arm=bind(body,side*15.6,46.25,-.05)
    const elbow=bind(arm,side*2.5,-25.15,.45)
    arms.push({arm,elbow,side})
    // 短袖包过肩部，内层手臂略收向身体
    loft(arm,cotton,[
      [-18.65,5,5.66,.3,side*2.4],[-17.9,5.31,5.9,.35,side*2.33],
      [-9.1,5.48,6.55,0,side*1.42],[-3,5.7,6.85,0,side*.5],[.92,5.46,6.53,0,-side*.14],
      [3.22,4.22,5.17,0,-side*1],[4.65,2.77,3.8,0,-side*1.85],[5.15,1.1,2.3,0,-side*2.5]
    ])
    loft(arm,trim,[[-18.85,5.09,5.8,.3,side*2.4],[-18.15,5.35,5.96,.3,side*2.35]])
    loft(arm,skin,[[-27.5,2.13,2.3,.45,side*2.5],[-25.7,3.3,3.79,.6,side*2.5],[-18,3.84,4.4,0,side*2],[-14,4,4.5,.1,side*2]])
    loft(elbow,skin,[
      [-24.1,1.92,2.47,0,-side*.56],[-20.2,2.25,2.83,0,-side*.31],
      [-12.1,2.93,3.45],[-7.1,3.56,3.86],[-3.4,3.65,4.08],[-.15,3.45,3.85],[1.55,2.71,2.7]
    ])
    loft(elbow,skin,[[-35,1,1.49,1,-side*1.5],[-34,1.53,2.72,.7,-side*1.3],
      [-30,1.98,3.5,.18,-side],[ -26.5,2.04,3.74,0,-side*.85],[-22,2.02,2.58,0,-side*.53]])
    oval(elbow,skin,-side*1.97,-27.61,-2.87,1.09,2.9,1.18).rotation.x=.34
    if(side===-1){
      loft(elbow,hair,[[-22.4,2.38,2.96,0,.45],[-20.55,2.51,3.1,0,.38]],12)
      oval(elbow,detail,-2.1,-21.5,.1,.5,1.58,1.58)
    }
    const thigh=bind(hips,side*8.02)
    const shin=bind(thigh,0,-39.1)
    const shoe=bind(shin,0,-39.1)
    legs.push({thigh,shin,shoe,side})
    loft(thigh,trousers,[
      [-42,4.21,5.49],[-39,5.24,6.07],[-35,5.54,6.63],[-24,6.33,7.56],
      [-12,7.4,8.8,.5],[-4,7.98,9.76,.8],[1,7.77,9.76,1],[5,6.63,8.14,.64]
    ])
    loft(shin,trousers,[
      [-36,4.57,5.7],[-34,4.89,5.91,-.4],[-32.6,4.56,5.57,-.3],[-30,4.75,5.8],
      [-20,5.13,6.12,.62],[-11,5.67,6.72,.73],[-4,5.4,6.22,.3],[.45,5.19,6.17],[3,4.58,5.55]
    ])
    loft(shin,twill,[[-36.02,4.59,5.71],[-35.34,4.73,5.88,-.15]])
    loft(shoe,canvas,[[-3.26,3.7,4.15],[4.5,3.31,4.22]])
    loft(shoe,rubber,[[-8,4.4,11.8,-5.3],[-7.6,4.87,12.7,-5.4],[-6.05,5.01,12.61,-5.42],[-5.71,4.84,12.55,-5.36]])
    loft(shoe,canvas,[[-5.81,4.82,12.46,-5.31],[-4.2,4.81,12.15,-5.12],[-2.89,4.73,11.6,-4.8],
      [-1.95,4.69,9.52,-3.1],[.72,4.53,6.72,-.75],[1.75,4.37,5.72,.1],[2.3,3.98,5.19,.25]])
    oval(shoe,detail,0,-2.1,6.57,1.43,.87,.35)
  }

  // 支撑腿接地，摆动腿抬脚。用两段等长骨骼求膝角，避免直腿穿地。
  function pose(phase=0,walking=0) {
    const w=THREE.MathUtils.clamp(walking,0,1)
    const c=Math.cos(phase),s=Math.sin(phase)
    hips.position.set(.92*w*s,86.2-w*(.68+3.55*c*c),0)
    body.rotation.set(-.045*w,-.098*c*w,.023*s*w)
    head.rotation.set(.022*w,.067*c*w,-.019*s*w)
    for(const {arm,elbow,side} of arms){
      arm.rotation.set(-.095-side*c*.36*w,0,side*(.021+.017*w))
      elbow.rotation.x=.16+.15*w-.072*c*side*w
    }
    for(const {thigh,shin,shoe,side} of legs){
      const lift=w*Math.max(0,-side*s)
      const footAngle=.085*side*c*w-.25*lift
      const goalY=8+Math.max(7*footAngle,-18*footAngle)+9*lift*lift
      const dz=side*c*22.6*w,dy=hips.position.y-goalY
      const flex=Math.acos(Math.min(1,Math.hypot(dz,dy)/78.2))
      const angle=Math.atan2(dz,dy)
      thigh.rotation.x=angle+flex
      shin.rotation.x=-2*flex
      shoe.rotation.x=footAngle-angle+flex
      shoe.rotation.y=-.067*side
    }
  }
  pose()
  return {group,pose}
}
