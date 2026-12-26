// 开放式厨房。局部原点在木地板与地砖交界处，面向窗户时左手为 +X。
// 仅借用旧图外轮廓，窗间墙、半岛和柜体按实装照片估计。所有长度单位为米。
import * as THREE from 'three'

// 窗间墙由半岛定位，冰箱端墙保留白色转角，玻璃所在平面退到窗台后。
export const kitchenBay = {
  origin:4.90, widthOffset:.56, start:2.822, right:-1.18, left:.205,
  back:3.50, sill:.758, head:2.325, frameCenter:.106, fridgeEnd:2.768
}
export function buildKitchen({group,box,wood,wall,frame,stone,shadow}) {
  const W = 2.0375, D = 3.05, H = 2.52
  const {widthOffset:dx, start, right, left, back, sill, head, frameCenter, fridgeEnd:jamb}=kitchenBay
  const edge=W+dx, fascia=-1.407, cap=H-.055, trayEdge=fascia+.027
  const trayEnd=dx+.04, trayW=trayEnd-trayEdge, trayMid=(trayEnd+trayEdge)/2
  const surface = (color, roughness=.65, metalness=0) =>
    new THREE.MeshStandardMaterial({color,roughness,metalness})
  const white=surface(0xfffdf7)
  const seam=surface(0x302424), steel=surface(0xa7a7a3,.26,.72)
  const black=surface(0x121416,.22,.35), enamel=surface(0x202328,.33,.22)
  const splash=surface(0xbeb9b0), aluminum=surface(0xe1dfd7,.36,.45)
  const floor=surface(0xccc9c1,.46), grout=surface(0xaca89f)
  const glazing=new THREE.MeshStandardMaterial({color:0xc4dfec,roughness:.085,metalness:.3,transparent:true,opacity:.058,depthWrite:false})
  const pane = new THREE.MeshBasicMaterial({color:0xe7f7f6})
  const task = new THREE.MeshBasicMaterial({color:0xfff5df})
  const geom=(geometry,material,x,y,z)=>{
    const part=new THREE.Mesh(geometry,material)
    part.position.set(x,y,z)
    group.add(part)
    return part
  }
  const cyl=(x,y,z,r,h,m=steel,n=24)=>geom(new THREE.CylinderGeometry(r,r,h,n),m,x,y,z)
  const tube=(points,r,mat)=>{
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)))
    geom(new THREE.TubeGeometry(path,32,r,10,false),mat,0,0,0)
  }
  const band=(x,y,z,w,d,m) => box(w,.002,d,x,y,z,m)
  // 以六个边界表示箱体，避免在窄缝和窗框处取整。
  const slab=(x0,x1,y0,y1,z0,z1,m,r=0)=>
    box(x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,m,r)
  const doors=(x0,x1,y0,y1,z0,z1,n,mat=wood) => {
    const gap=.002,step=(z1-z0)/n
    for(let i=0;i<n;i++) slab(x0,x1,y0,y1,z0+i*step+gap,z0+(i+1)*step-gap,mat,.0015)
  }

  // 台面以外墙作基准。灶台一边的外墙在入户短墙背后多出一段。
  const tiles=(a,b,z0,z1,cols,rows)=>{
    slab(a,b,-.045,-.0035,z0,z1,grout)
    const w=(b-a)/cols,d=(z1-z0)/rows
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++)
      box(w-.0018,.008,d-.0018,a+(i+.5)*w,-.004,z0+(j+.5)*d,floor)
  }
  tiles(-W,W,0,D,4,3)
  tiles(W,edge,.34,D,1,3)
  tiles(right,left,D,back,1,1)
  slab(-W-.12,-W,0,H,0,D,wall)
  slab(edge,edge+.12,0,H,.34,D+.17,wall)
  slab(W,W+.12,cap,H,0,.34,wall)
  slab(W+.12,edge+.12,2.37,H,.19,.34,wall)
  // 冰箱与窗框之间是实墙，先顺柜面留白，再向过道折回 227 mm。
  // 右侧窗台比水槽窗更深，两窗不共用同一玻璃平面。
  slab(-W,fascia,0,cap,jamb,start,wall)
  slab(-W,right,0,cap,start,back+.17,wall)
  slab(left,.56+dx,0,H,D,D+.17,wall)
  slab(left,left+.16,0,H,D+.17,back+.17,wall)
  slab(right,left,head,cap,D,back+.17,wall)
  slab(right,trayEnd,2.402,cap,start,D,wall)
  slab(.56+dx,1.59+dx,head,H,D,D+.17,wall)
  slab(1.59+dx,edge,0,H,D,D+.17,wall)
  // 窗间墙在水槽一侧包柱，外露的一面与半岛台面相接。
  slab(.169+dx,.56+dx,.901,cap,D-.206,D,wall)
  // 高柜端白墙上的低位五孔插座
  box(.011,.088,.089,right+.0055,.304,3.206,grout,.002)
  box(.004,.083,.084,right+.013,.304,3.206,white,.002)
  for(const f of [-1,1]){
    box(.002,.011,.003,right+.016,.289,3.206+f*.012,grout).rotation.x=-f*.48
    box(.002,.01,.003,right+.016,.323,3.206+f*.007,grout)
  }
  box(.002,.01,.003,right+.016,.304,3.206,grout)
  function windowUnit(a,b,sill,split,transom,z) {
    const mid=(a+b)/2,h=head-sill,w=b-a,y=sill+h/2,c=z+frameCenter
    slab(a,b,0,sill-.012,z,z+.17,wall)
    box(w,.024,.196,mid,sill,z+.068,stone,.002)
    for(const x of [a+.024,split,b-.024]) box(.048,h-.012,.066,x,y+.006,c,frame)
    for(const [l,r] of [[a+.048,split-.024],[split+.024,b-.048]]){
      const pane=geom(new THREE.PlaneGeometry(r-l,h-.104),glazing,(l+r)/2,y+.006,c+.015)
      pane.rotation.y=Math.PI
      for(const yy of [head-.023,sill+.035]) box(r-l,.046,.066,(l+r)/2,yy,c,frame)
      for (const xx of [l+.006,r-.006]) box(.012,h-.104,.032,xx,y+.006,c-.006,black)
    }
    if(transom){
      const x0=a+.048,x1=split-.024,z1=c-.041,t=transom+.027,bh=head-.046
      slab(x0,x1,transom-.027,t,c-.034,c+.032,frame)
      // 右侧内开扇、压条和执手，下方为独立固定玻璃。
      for(const x of [x0+.016,x1-.016])box(.032,bh-t,.032,x,(t+bh)/2,z1,frame,.001)
      for(const yy of [t+.016,bh-.016])box(x1-x0-.064,.032,.032,(x0+x1)/2,yy,z1,frame,.001)
      box(.028,.115,.026,x1-.016,1.603,z1-.029,frame,.003)
      box(.112,.018,.022,x1-.059,1.603,z1-.051,frame,.006)
    } else {
      box(.022,h-.086,.03,split+.04,y+.006,c-.048,frame)
      box(.022,.125,.022,split+.05,1.43,c-.078,frame,.003)
    }
  }
  windowUnit(.56+dx,1.59+dx,.935,1.06+dx,0,D)
  windowUnit(right,left,sill,-.574,1.154,back)
  // 吊顶、反光面板、风口与筒灯
  slab(-W,W,H+.175,H+.185,0,D,wall)
  slab(trayEnd,W,cap,H+.175,0,D,wall)
  slab(W,edge,cap,H+.175,.34,D,wall)
  slab(-W,trayEdge,cap,H+.175,0,D,wall)
  slab(trayEdge,trayEnd,cap,H+.175,0,.50,wall)
  slab(trayEdge,trayEnd,cap,H+.175,start,D,wall)
  // 右窗上方四面斜收的发光顶，日光面板内退。
  const tray = new THREE.CylinderGeometry(Math.SQRT1_2*.714,Math.SQRT1_2,.215,4,1,true,Math.PI/4)
  const trayD=start-.50,trayZ=(start+.50)/2
  tray.scale(trayW,1,trayD)
  // 反转面朝向，保证室内采样与显示法线一致。
  const index=tray.index.array
  for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]]
  tray.computeVertexNormals()
  geom(tray,wall,trayMid,H+.055,trayZ).userData.large=true
  band(trayMid,H+.161,trayZ,trayW*.72,trayD*.72,pane)
  for(const x of [trayEdge,trayEnd]) box(.027,.032,trayD,x,H-.048,trayZ,wall)
  for(const z of [.50,start]) box(trayW-.027,.032,.024,trayMid,H-.048,z,wall)
  // 灶台、半岛、水槽与风口沿 X 轴联动，保留台面间的净宽。
  const prepStart=group.children.length
  band(1.035,H-.0565,1.49,.18,2.19,grout)
  for(let i=0;i<12;i++) band(.956+.0144*i,H-.0585,1.49,.006,2.17,frame)
  for(const x of [.59,1.405]) for(const z of [.41,1.44,2.54]){
    cyl(x,H-.056,z,.04,.006,black)
    cyl(x,H-.06,z,.022,.004,steel)
  }

  // 半岛与石材瀑布边。窗间墙、台面和柜身分别建模。
  slab(-.305,.38,.006,.105,.146,D,seam)
  slab(-.326,.405,.088,.866,.113,D,wood,.003)
  slab(-.345,-.326,.081,.857,.113,D,wood,.002)
  slab(.405,.41,.084,.863,.113,D,seam)
  doors(.41,.43,.085,.853,.113,D,5)
  slab(-.362,.445,0,.866,.08,.113,stone,.003)
  slab(-.362,.445,.866,.901,.079,D,stone,.004)
  shadow(.04,1.50,1.24,4.23,.23)
  // 左边的灶具、柜板和挡水板
  slab(1.405,W-dx+.12,0,cap,0,.34,wall)
  slab(1.405,W,0,cap,.34,.353,wall)
  slab(1.59,W,.811,cap,2.743,D,wall)
  slab(1.505,W,0,.105,.353,D,seam)
  slab(1.459,W,.081,.777,.353,D,seam)
  slab(1.454,W,.08,.779,.353,.37,wood)
  for(const [a,b] of [[.37,.657],[1.969,2.48]])doors(1.437,1.46,.083,.760,a,b,1)
  for(const [yb,yt] of [[.083,.399],[.417,.760]])doors(1.437,1.46,yb,yt,.657,1.969,1)
  for(const [a,b] of [[.37,.918],[1.826,2.726]])slab(1.751,1.763,1.571,1.574,a,b,task)
  slab(1.417,W,.776,.811,.353,D,stone,.004)
  slab(W-.017,W,.811,1.60,.353,D,splash)
  slab(1.718,W,1.574,cap,.37,2.735,seam)
  doors(1.695,1.72,1.58,cap,.37,2.74,6)
  slab(1.697,W,1.577,cap-.001,.353,.37,wood)
  slab(1.65,W,1.504,1.58,.92,1.822,black,.006)
  slab(1.619,1.657,1.486,1.591,.924,1.818,enamel,.004)
  slab(1.614,1.619,1.501,1.566,1.28,1.462,black,.002)
  for(let j=0;j<6;j++)box(.002,.004,.006,1.613,1.515,1.31+j*.024,steel)
  box(.002,.005,.037,1.617,1.529,.992,steel)
  // Lower cooking surface at 811 mm. Move burners and controls as a unit.
  const hobStart=group.children.length
  slab(1.498,1.941,.89,.906,.955,1.80,black,.006)
  for(const z of [1.156,1.59]){
    cyl(1.739,.919,z,.111,.027,enamel)
    cyl(1.739,.933,z,.074,.013,steel)
    cyl(1.739,.942,z,.062,.013,black)
    cyl(1.739,.951,z,.025,.008,enamel)
    const grate = geom(new THREE.TorusGeometry(.122,.006,6,36),frame,1.739,.928,z)
    grate.rotation.x=Math.PI/2
    for(let i=0;i<4;i++){
      const theta=i*Math.PI*.5
      const prong=box(.084,.033,.015,1.739+.107*Math.cos(theta),.944,z+.107*Math.sin(theta),frame)
      prong.rotation.y=-theta
    }
    cyl(1.548,.927,z>1.4?1.45:1.31,.021,.034,steel)
    box(.012,.003,.002,1.539,.945,z>1.4?1.45:1.31,black)
  }
  for(const part of group.children.slice(hobStart))part.position.y-=.079
  // 左侧窗下的大单槽
  slab(.435,1.446,0,.081,2.544,D,seam)
  slab(.432,1.435,.081,.70,2.486,D,seam)
  slab(.432,1.435,.70,.866,2.486,2.513,seam)
  slab(1.395,1.417,.81,.866,2.45,D,stone)
  const sinkStart=group.children.length
  for(const x of [.626,1.216])box(.014,.003,.356,x,.89,2.735,steel,.001)
  for(const z of [2.564,2.906])box(.596,.003,.014,.921,.89,z,steel,.001)
  for(let i=0;i<2;i++) box(.498,.751,.022,.681+i*.502,.4625,2.479,wood,.001)
  slab(.445,1.417,.854,.89,2.45,2.563,stone)
  slab(.445,1.417,.854,.89,2.907,D,stone)
  slab(.445,.617,.854,.89,2.563,2.907,stone)
  slab(1.225,1.417,.854,.89,2.563,2.907,stone)
  slab(.607,1.235,.701,.723,2.553,2.917,steel,.004)
  for(const x of [.618,1.224]) box(.022,.174,.364,x,.806,2.735,steel,.003)
  for(const z of [2.563,2.907]) box(.587,.174,.02,.921,.806,z,steel,.003)
  cyl(.924,.724,2.803,.04,.003,enamel)
  cyl(.924,.726,2.803,.035,.004,steel)
  cyl(.94,.914,2.961,.025,.047,steel)
  tube([[.94,.914,2.961],[.94,1.16,2.961],[.94,1.224,2.921],[.94,1.224,2.833],[.94,1.165,2.797],[.94,1.112,2.797]],.012,steel)
  cyl(.94,1.115,2.797,.016,.044,enamel)
  box(.068,.014,.016,.9,.954,2.961,steel)
  cyl(.699,.91,2.96,.021,.039,black)
  cyl(.699,1.036,2.96,.012,.233,frame)
  box(.027,.024,.151,.699,1.157,2.899,frame,.004)
  cyl(.699,1.141,2.831,.012,.019,black)
  for(const part of group.children.slice(sinkStart))part.position.y+=.011
  // Inset draining board and a separate filtered-water tap beside the mixer.
  slab(.959,1.211,.896,.904,2.579,2.89,steel,.003)
  for(let i=0;i<7;i++)box(.195,.0018,.003,1.079,.9045,2.616+.038*i,seam,.001)
  shadow(1.72,1.524,1.04,4.18,.21)
  shadow(1.055,2.82,1.75,1.15,.21)

  // 开关插座
  for(const [x,z,n] of [[2.011,.555,3],[2.011,2.221,2]]){
    for(let i=0;i<n;i++){
      const p=z+i*.086
      box(.014,.082,.084,x,1.119,p,wall,.002)
      for(const dz of [-.01,.01]) box(.003,.009,.003,x-Math.sign(x)*.007,1.115,p+dz,grout)
    }
  }
  for(let j=0;j<3;j++){
    const x=-.12+j*.087
    box(.084,.082,.015,x,1.132,D-.007,white,.002)
    for(const dx of [-.01,.01])box(.003,.01,.002,x+dx,1.132,D-.016,grout)
  }
  for(const part of group.children.slice(prepStart))part.position.x+=dx

  // 003820 的 9–14 秒能连续看到窗垛、嵌入冰箱、蒸烤箱和茶水柜。
  // 正对高柜时左边是窗，右边是通向卧室的门。三段柜门共用同一前沿。
  const end=.150, tower=1.230, cold=1.842
  const teaEnd=tower-.018, towerMid=(tower+cold)/2
  const stainless=surface(0x928e88,.27,.78), smoke=surface(0x1b2126,.105,.45)
  const silver=surface(0xdcd8cb,.283,.34), groove=surface(0x84796b,.34,.48)
  const bronze=surface(0x857d72,.38,.36), dial=surface(0xb8afa1,.36,.28)
  const nozzle=surface(0x353638,.22,.56)
  const disc=(x,y,z,r,h,m)=>{const part=cyl(x,y,z,r,h,m,32);part.rotation.z=Math.PI/2;return part}
  slab(-W,fascia,0,cap,0,end,wall,.002)
  slab(-W,fascia-.068,.002,.075,end,jamb-.019,seam)
  slab(-W,fascia-.023,.084,cap,teaEnd,tower,wood,.001)
  slab(fascia-.023,fascia,.084,cap,teaEnd,tower,wood,.001)
  slab(-W,fascia,.084,cap,jamb-.019,jamb,wood,.001)
  // 水槽开孔与盆体净空。下柜有内退的踢脚和指槽。
  slab(-W,fascia-.031,.086,.695,end,teaEnd,seam)
  slab(fascia-.049,fascia-.031,.695,.856,end,teaEnd,seam)
  slab(fascia-.031,fascia-.015,.836,.855,end,teaEnd,groove)
  doors(fascia-.031,fascia-.009,.09,.833,end,teaEnd,3)
  const cx=-1.694,cz=.478,R=.152,lip=fascia+.001
  const top=new THREE.Shape()
  top.moveTo(-W,end);top.lineTo(lip,end);top.lineTo(lip,teaEnd)
  top.lineTo(-W,teaEnd);top.closePath()
  const hole=new THREE.Path()
  hole.absarc(cx,cz,R,0,Math.PI*2,true)
  top.holes.push(hole)
  const teaTop=geom(new THREE.ExtrudeGeometry(top,{depth:.032,bevelEnabled:true,bevelThickness:.001,bevelSize:.001,bevelSegments:1,curveSegments:32}),
    stone,0,.889,0)
  teaTop.rotation.x=Math.PI/2;teaTop.userData.large=true
  const basin=new THREE.LatheGeometry([[0,.71],[.028,.71],[.098,.718],[.135,.727],[.147,.748],[R+.001,.856],[R+.005,.856]].map(v=>new THREE.Vector2(...v)),48)
  stainless.side=THREE.DoubleSide
  geom(basin,stainless,cx,0,cz)
  cyl(cx,.712,cz,.026,.003,enamel)
  cyl(cx,.715,cz,.02,.003,steel)
  // 短嘴水龙头、斜拨杆、金属出水口。
  cyl(-1.924,.894,cz,.027,.009,nozzle)
  cyl(-1.924,.981,cz,.017,.171,nozzle)
  cyl(-1.924,.954,cz,.024,.055,nozzle)
  disc(-1.899,.954,cz,.018,.035,nozzle)
  const lever=cyl(-1.899,.982,cz,.007,.079,steel)
  lever.rotation.z=.57
  box(.138,.026,.033,-1.868,1.063,cz,nozzle,.004)
  cyl(-1.815,1.044,cz,.013,.018,steel)
  cyl(-1.815,1.033,cz,.011,.006,black)
  // 灰色岩板、窄层架和三只可移动的圆形插座。
  slab(-W,-2.017,.89,1.705,end,teaEnd,splash)
  slab(-2.017,-1.781,1.447,1.476,end,teaEnd,wood,.002)
  slab(-W,-1.71,1.704,cap,end,teaEnd,seam)
  doors(-1.71,-1.687,1.707,cap-.002,end,teaEnd,3)
  for (const [x,y] of [[-1.737,1.702],[-1.805,1.445]]) box(.012,.003,teaEnd-end-.024,x,y,(end+teaEnd)/2,task)
  slab(-2.017,-1.994,1.178,1.261,.424,.998,bronze,.005)
  for(const z of [.424,.998]) disc(-2.005,1.2195,z,.0415,.020,bronze)
  box(.002,.009,.543,-1.993,1.219,.715,black)
  for(const z of [.602,.768,.934]){
    disc(-1.978,1.219,z,.041,.029,groove)
    disc(-1.962,1.219,z,.036,.004,dial)
    for(const dz of [-.01,.01]){
      box(.002,.011,.003,-1.959,1.21,z+dz,frame).rotation.x=-dz*38
      box(.002,.008,.003,-1.959,1.234,z+dz*.7,frame)
    }
    box(.002,.01,.003,-1.959,1.221,z,frame)
  }

  // 水吧左侧是 60 cm 电器高柜。中间饮水机面框开洞，接水区退进柜身。
  const near=towerMid-.169, far=towerMid+.169
  slab(-W,fascia-.162,.083,cap,tower,cold,seam)
  slab(fascia-.162,fascia-.022,.083,.947,tower,cold,seam)
  slab(fascia-.162,fascia-.022,1.452,cap,tower,cold,seam)
  doors(fascia-.023,fascia,.09,.439,tower,cold,1)
  doors(fascia-.023,fascia,1.468,cap-.002,tower,cold,1)
  slab(fascia-.16,fascia,.925,1.451,tower+.002,near,wood,.001)
  slab(fascia-.16,fascia,.925,1.451,far,cold-.002,wood,.001)
  slab(fascia-.16,fascia,.925,.962,near,far,wood)
  slab(fascia-.16,fascia,1.406,1.451,near,far,wood)
  slab(fascia-.162,fascia-.151,.962,1.406,near,far,black)
  slab(fascia-.151,fascia+.003,1.255,1.406,near,far,smoke,.003)
  slab(fascia+.003,fascia+.004,1.263,1.398,near+.009,far-.009,surface(0x37414a,.13,.52))
  slab(fascia-.151,fascia,.962,.99,near,far,black,.003)
  slab(fascia-.136,fascia-.008,.99,.995,near+.013,far-.013,steel,.001)
  box(.002,.02,.309,fascia+.001,.977,towerMid,stainless)
  cyl(fascia-.057,1.239,towerMid,.025,.035,black)
  cyl(fascia-.057,1.217,towerMid,.012,.013,steel)
  // 玻璃蒸烤箱面板、横把和门内烤架。
  slab(fascia-.023,fascia+.003,.445,.921,tower+.005,cold-.005,black,.003)
  slab(fascia+.003,fascia+.005,.45,.812,tower+.01,cold-.01,smoke,.001)
  slab(fascia+.005,fascia+.006,.508,.726,tower+.067,cold-.067,surface(0x2b3033,.17,.68))
  for (const y of [.523,.562]) box(.001,.003,.448,fascia+.007,y,towerMid,enamel)
  slab(fascia+.003,fascia+.005,.823,.915,tower+.01,cold-.01,smoke,.001)
  slab(fascia+.005,fascia+.006,.836,.908,cold-.111,cold-.022,enamel)
  for(const z of [tower+.038,cold-.038])box(.051,.019,.016,fascia+.029,.775,z,steel,.003)
  box(.026,.023,.554,fascia+.055,.775,towerMid,steel,.007)
  for(let i=0;i<4;i++) box(.001,.005,.005,fascia+.006,.873,tower+.066+i*.026,groove)

  // 整嵌冰箱顶柜与上门中缝对齐，下方两抽使用内凹拉槽。
  const f0=cold+.006,f1=jamb-.025,fmid=(f0+f1)/2
  slab(-W,fascia-.026,.075,cap,cold,jamb-.019,enamel)
  doors(fascia-.026,fascia,1.94,cap-.002,f0,f1,2)
  for(const [bottom,top] of [[.071,.357],[.398,.695],[.736,1.925]]){
    const panels=top>1?[[f0,fmid-.003],[fmid+.003,f1]]:[[f0,f1]]
    for(const [a,b] of panels)
      slab(fascia-.026,fascia+.004,bottom,top,a,b,silver,.005)
  }
  for(const y of [.3775,.7155]) {
    box(.01,.042,f1-f0-.014,fascia-.018,y,fmid,groove,.002)
    box(.012,.004,f1-f0-.019,fascia-.007,y-.018,fmid,aluminum)
  }
  // 门上的窄蓝色能效签。
  const label=f0+.1, paper=surface(0xe2e5e1,.56), ink=surface(0x4f9bbf)
  box(.001,.158,.069,fascia+.0045,1.746,label,paper)
  for (const y of [1.681,1.814])box(.001,.022,.069,fascia+.0055,y,label,ink)
  for (let i=0;i<4;i++)box(.001,.007,.023+.005*i,fascia+.0055,1.793-.01*i,label+.013-i*.0025,ink)
  shadow(-1.71,1.50,1.044,4.12,.24)
  return [
    [-W-.12,-W,0,D+.17],[W,W+.12,0,.34],[edge,edge+.12,.34,D+.17],
    [-W,right,start,back+.17],[left,edge,D,back+.17],[right,left,back,back+.17],
    [dx-.362,dx+.445,.079,D],[dx+1.405,edge,0,D],[dx+.432,dx+1.417,2.45,D],
    [-W,lip,0,tower],[-W,fascia+.068,tower,cold],[-W,fascia+.004,cold,jamb],[-W,fascia,jamb,start]
  ]
}
