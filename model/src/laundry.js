import * as THREE from 'three'


// One partition shared by both rooms. Both finish planes stop at the wall.
// The laundry face must stay flush for the full length of the machine aisle.
export const partition=Object.freeze({laundry:-2.36,room:-2.222,lo:-5.035,hi:-3.19,sill:.727,head:2.315,split:-4.344})

// 003456_021 末尾。沿 -X 进入，左边为内窗，右边为外窗。尺寸按画面估算。
export function buildLaundry({group, box, wall, frame, stone, sky, shadow}) {
  const start = group.children.length
  const back = -5.85, entry = -2.0375, left = partition.laundry, right = -3.90, height = 2.53
  const midZ = (left + right) / 2
  const mat = (color, roughness=.6, metalness=0) =>
    new THREE.MeshStandardMaterial({color, roughness, metalness})
  const tile = mat(0xcac9c4, .42), grout = mat(0xa8a9a6)
  const white = mat(0xf6f5f0, .41), reveal = mat(0x777975), inside = mat(0xd2d2ca)
  const dark = mat(0x292e32,.32,.24), enamel = mat(0x383e42,.27,.34)
  const glass = mat(0x0c1115,.145,.22), nickel = mat(0xb5b5b0,.24,.67)
  const led = new THREE.MeshBasicMaterial({color:0x9cbdca})
  const slab = (a,b,c,d,e,f,m,r=0) => box(b-a,d-c,f-e,(a+b)/2,(c+d)/2,(e+f)/2,m,r)
  function mesh(geom, material, x,y,z) {
    const part = new THREE.Mesh(geom, material)
    part.position.set(x,y,z)
    part.receiveShadow = material.isMeshStandardMaterial === true
    group.add(part)
    return part
  }
  const cyl = (r,h,x,y,z,m,n=24) => mesh(new THREE.CylinderGeometry(r,r,h,n),m,x,y,z)
  const disc = (r,d,x,y,z,m,n=48) => {
    const o = cyl(r,d,x,y,z,m,n)
    o.rotation.z = -Math.PI / 2
    return o
  }
  const rim = (r,t,x,y,z,m) => {
    const o = mesh(new THREE.TorusGeometry(r,t,8,60),m,x,y,z)
    o.rotation.y = Math.PI / 2
    return o
  }

  // 木地板在入口齐平过渡为浅色砖，无门槛。
  // Continue the bedding layer into the reveals beneath the perimeter joints.
  slab(back-.025,entry+.025,-.045,-.004,right-.026,left+.026,grout)
  const step = (entry - back) / 5
  for(let i=0; i<5; ++i) for(const dz of [-.385,.385])
    box(step-.0017,.008,.7683,back+(i+.5)*step,-.004,midZ+dz,tile)
  slab(back-.09,back,0,height,right,left,wall)
  slab(back,entry,height,height+.08,right,left,wall)
  slab(back,entry,2.325,height,-2.755,left,wall)
  for(const z of [-3.54,-3.225]){
    box(2.05,.014,.04,-3.57,2.523,z,white)
    box(2.02,.003,.008,-3.57,2.515,z,grout)
  }
  // 地漏与入口左侧的墙插。
  box(.111,.003,.111,-4.95,.001,-3.681,nickel)
  box(.095,.003,.095,-4.95,.002,-3.681,dark)
  for(let i=-3;i<=3;++i) box(.008,.003,.095,-4.95+.013*i,.003,-3.681,nickel)
  box(.086,.086,.012,-2.62,.385,left-.006,white,.003)
  for(const x of [-2.629,-2.611]) box(.003,.008,.002,x,.385,left-.013,reveal)

  function windowWall(interior, x0, x1, sill, head, split) {
    const z = interior ? left : right, sign = interior ? 1 : -1
    const z0 = Math.min(z, z+.11*sign), z1 = z0+.11
    if(!interior)slab(back,x0,0,height,z0,z1,wall)
    if(!interior)slab(x1,entry,0,height,z0,z1,wall)
    if(!interior)slab(x0,x1,0,sill,z0,z1,wall)
    if(!interior)slab(x0,x1,head,height,z0,z1,wall)
    const width=x1-x0, h=head-sill, x=(x0+x1)/2, y=(head+sill)/2
    if(!interior)box(width+.01,.022,.151,x,sill,z+.035*sign,stone,.002)
    for(const post of [x0+.023,split,x1-.023]) box(.046,h,.065,post,y,z+.054*sign,frame)
    for(const rail of [sill+.022,head-.022]) for(const [l,r] of [[x0+.046,split-.023],[split+.023,x1-.046]])
      box(r-l,.044,.065,(l+r)/2,rail,z+.054*sign,frame)
    box(.025,h-.07,.04,split-.035,y,z+.013*sign,frame)
    box(.023,.136,.038,split-.042,1.29,z-.018*sign,frame,.006)
    if(interior) {
      for(let i=0;i<8;i++)box(.61,.018,.022,-4.689,1.1+i*.146,z+.091,frame)
      box(.61,.044,.036,-4.689,1.011,z+.082,frame)
      box(width-.06,h-.06,.008,x,y,z+.068,new THREE.MeshStandardMaterial({color:0x94a6b6,transparent:true,opacity:.13,depthWrite:false,roughness:.08}))
    } else {
      // Shared deep exterior plane provides parallax.
    }
  }
  windowWall(true, partition.lo,partition.hi,partition.sill,partition.head,partition.split)
  windowWall(false,-5.123,-2.178,.172,2.445,-4.352)

  // 柜门接缝、侧封板与水槽上方的留空隔板。
  const front = -5.175
  slab(back,front-.02,1.945,height,right,left,reveal)
  for(let i=0; i<4; ++i)
    box(.019,.572,.381,front-.0095,2.236,left-(i+.5)*.385,white,.0018)
  slab(back,front,1.924,1.945,right,left,white)
  for(const z of [left-.018,midZ,right+.018]) box(.655,1.92,.022,-5.506, .962,z,white)
  slab(back,-5.809,0,1.924,right,midZ,inside)
  slab(-5.809,-5.295,1.613,1.634,right,midZ,white,.002)
  slab(-5.809,front-.021,.032,.680,right+.025,midZ-.012,reveal)
  slab(front-.066,front-.022,.680,.844,right+.025,midZ-.012,reveal)
  for(const z of [-3.329,-3.695]) box(.024,.632,.363,front-.009,.361,z,white,.0018)
  slab(front-.022,front+.004,.704,.844,right+.025,midZ-.012,white,.002)

  // 白色一体台盆。保留真实的内凹和排水口，可从第一人称俯看。
  const sinkX = -5.445, sinkZ = -3.514
  function rounded(path, w,h,r) {
    const l=-w/2, b=-h/2, a=w/2, t=h/2
    path.moveTo(l+r,b)
    path.lineTo(a-r,b); path.quadraticCurveTo(a,b,a,b+r)
    path.lineTo(a,t-r); path.quadraticCurveTo(a,t,a-r,t)
    path.lineTo(l+r,t); path.quadraticCurveTo(l,t,l,t-r)
    path.lineTo(l,b+r); path.quadraticCurveTo(l,b,l+r,b)
    return path
  }
  const top = new THREE.Shape()
  top.moveTo(-.364,-.366)
  top.lineTo(.295,-.366);top.lineTo(.295,.366);top.lineTo(-.364,.366);top.closePath()
  top.holes.push(rounded(new THREE.Path(),.399,.554,.047))
  const sink = new THREE.ExtrudeGeometry(top,{depth:.041,bevelThickness:.003,bevelSize:.003,bevelSegments:2,curveSegments:6})
  sink.rotateX(-Math.PI/2)
  mesh(sink,white,sinkX,.844,sinkZ)
  const ring = rounded(new THREE.Path(),.399,.554,.047).getPoints(8)
  const pts = [], idx = []
  const levels = [[0,1],[-.108,.91],[-.128,.872],[-.143,.77],[-.154,0]]
  levels.forEach(([dy,scale],i) => {
    ring.forEach((v,j) => {
      pts.push(v.x*scale,dy,-v.y*scale)
      if(i && j){
        const k = i*ring.length+j, q=k-ring.length
        idx.push(q-1,q,k,k,k-1,q-1)
      }
    })
  })
  const bowl = new THREE.BufferGeometry()
  bowl.setAttribute('position',new THREE.Float32BufferAttribute(pts,3))
  bowl.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pts.length/3*2),2))
  bowl.setIndex(idx);bowl.computeVertexNormals()
  mesh(bowl,white,sinkX,.844,sinkZ)
  cyl(.032,.005,sinkX,.692,sinkZ,nickel)
  cyl(.021,.005,sinkX,.694,sinkZ,dark)

  // 哑黑弯管龙头及侧向手柄。
  const tapX=-5.718, tapZ=-3.468
  cyl(.034,.013,tapX,.893,tapZ,frame)
  cyl(.023,.105,tapX,.945,tapZ,frame)
  const arc = [new THREE.Vector3(tapX,.975,tapZ)]
  for(let i=0; i<=12; ++i) {
    const t = Math.PI*i/12
    arc.push(new THREE.Vector3(tapX+.095*(1-Math.cos(t)),1.136+.095*Math.sin(t),tapZ))
  }
  arc.push(new THREE.Vector3(tapX+.19,1.101,tapZ))
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc),36,.012,10,false),frame,0,0,0)
  cyl(.017,.046,tapX+.19,1.109,tapZ,frame)
  cyl(.014,.026,tapX,.949,tapZ-.026,frame).rotation.x=Math.PI/2
  box(.015,.102,.012,tapX+.019,.987,tapZ-.028,frame,.004).rotation.z=-.49

  // 深灰上下叠放的滚筒，各有独立玻璃、压圈和面板。
  const center = -2.743
  slab(back,-5.804,0,1.925,midZ,left,dark)
  for(const bottom of [.014,.964]){
    const x=-5.225, y=bottom+.471
    box(.611,.941,.694,x-.3055,y,center,enamel,.014)
    box(.016,.165,.687,x+.003,bottom+.848,center,dark,.004)
    disc(.32,.024,x+.009,y,center,frame)
    rim(.299,.014,x+.026,y,center,nickel)
    disc(.292,.037,x+.024,y,center,glass)
    rim(.231,.012,x+.045,y,center,dark)
    const dome = mesh(new THREE.SphereGeometry(1,40,18),glass,x+.042,y,center)
    dome.scale.set(.029,.229,.229)
    disc(.044,.016,x+.018,bottom+.853,center,nickel,32)
    disc(.037,.012,x+.028,bottom+.853,center,enamel,32)
    box(.004,.014,.002,x+.035,bottom+.876,center,nickel)
    box(.006,.046,.148,x+.014,bottom+.829,center-.196,glass)
    box(.003,.012,.035,x+.018,bottom+.829,center-.167,led)
    for(let i=0;i<3;++i) disc(.004,.004,x+.018,bottom+.829,center-.209-.018*i,nickel,8)
    box(.006,.007,.108,x+.014,bottom+.855,center+.212,nickel)
  }
  shadow(-5.18,midZ, .66, 1.62, .35)
  shadow(-5.122,center, .40,.82,.31)

}
