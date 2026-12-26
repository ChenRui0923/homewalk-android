// 从餐厅望向 +X。全览 15–16 秒和 003822 16–19 秒先后拍到鞋柜与门套。
// 鞋柜按关门状态表现。没有正面拍到的门扇、锁具仅示意，尺寸单位为米。
import {std,basic,ctx,tex,randomSeq,half} from './assets.js'

function threshold(){
  const rng=randomSeq(905), c=ctx(768,160)
  c.fillStyle='#432c2d'; c.fillRect(0,0,768,160)
  for(let j=0;j<3400;j++){
    const x=rng()*768,y=rng()*160
    c.fillStyle=rng()>.42?'#361a1c40':'#dabfb716'
    c.beginPath(); c.ellipse(x,y,.5+rng()*8,.8+rng()*3,rng()*3,0,6.29); c.fill()
  }
  for(let j=0;j<22;j++){
    let x=rng()*768, y=rng()*160, dx=rng()-.35
    c.beginPath(); c.moveTo(x,y)
    for(let i=0;i<45;i++){x+=(dx+rng()-.5)*6; y+=(rng()-.27)*7; c.lineTo(x,y)}
    c.lineWidth=.55+rng(); c.strokeStyle=rng()>.6?'#f4e6d657':'#c9ab9836';c.stroke()
  }
  return std(0xffffff,.21,.08,{map:tex(c)})
}

export function buildEntry({box,plane,cyl,shadow,wood,floor,wall,stone,frame,trim}){
  const W=2.0375, H=2.37
  const slab=(x0,x1,y0,y1,z0,z1,m,r=0)=>
    box(x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,m,r)
  const steel=std(0x756858,.29,.68), brass=std(0xb6a180,.25,.72)
  const bronze=std(0x362c28,.40,.46), seal=std(0x141211,.76)
  const lamp=basic(0xfff9e9), reveal=std(0xfff5dc,.46,0,{emissive:0xfff3ce,emissiveIntensity:.38})
  const paint=std(0xeee9de,.43), casing=std(0x837969,.55)

  // 从客厅连续铺到门槛的直铺木地板、转角饰面及同色踢脚线。
  plane(4.42-W,1.08,(W+4.42)/2,0,4.36,floor,0,-half)
  plane(4.42-2.1575,.19,(2.1575+4.42)/2,0,4.995,floor,0,-half)
  slab(W,4.46,H,H+.15,3.82,5.09,trim)
  slab(W+.15,4.46,0,H,3.67,3.82,wall)
  slab(W,2.52,.641,1.935,3.82,3.839,wood)
  slab(W,4.05,0,.052,3.82,3.834,wood)
  slab(2.1575,2.91,0,H,5.09,5.24,wall)
  slab(2.1575,2.91,0,.052,5.075,5.09,wood)
  slab(4.012,4.46,0,H,5.09,5.24,wall)
  slab(2.91,4.012,2.263,H,5.09,5.24,wall)
  slab(4.42,4.54,0,H,3.82,5.09,wall)
  for (const x of [2.52,3.59]){
    cyl(.043,.043,.007,x,H-.003,4.353,seal)
    cyl(.036,.031,.002,x,H-.007,4.353,steel)
    cyl(.028,.023,.0015,x,H-.008,4.353,lamp)
  }
  // 灶台旁的墙角，与厨房外墙平接。
  slab(2.1575,2.17,0,H,4.90,5.09,wall)
  slab(2.17,2.183,0,.052,4.90,5.077,wood)
  // 开关和墙面控制器。
  slab(2.245,2.33,1.167,1.254,5.079,5.091,trim,.003)
  slab(2.249,2.326,1.172,1.249,5.074,5.079,paint,.002)
  slab(2.507,2.599,1.164,1.257,5.077,5.091,trim,.003)
  slab(2.518,2.588,1.194,1.249,5.074,5.078,frame,.002)
  for(let i=0;i<4;i++)box(.014,.012,.005,2.524+i*.019,1.181,5.075,paint)

  // 深色石材过门石与层叠门套。入户门靠玄关右侧。
  slab(2.905,4.017,-.008,.018,4.978,5.218,threshold(),.003)
  for(const x of [2.938,3.984]){
    slab(x-.046,x+.046,.014,2.198,5.068,5.242,bronze,.003)
    slab(x-.042,x+.042,.018,2.198,5.061,5.068,frame,.002)
    box(.005,2.25,.004,x+Math.sign(x-3.46)*.034,1.144,5.061,steel)
  }
  slab(2.892,4.03,2.198,2.285,5.061,5.238,bronze,.002)
  slab(2.971,3.95,.02,2.206,5.191,5.246,seal)
  slab(2.98,3.94,.018,.036,5.16,5.237,steel)
  const leaf=std(0x463c36,.44,.36)
  slab(2.991,3.93,.037,2.191,5.159,5.194,leaf,.004)
  for (const x of [3.009,3.91]){
    box(.004,2.122,.002,x,1.11,5.158,bronze)
  }
  for (const y of [.24,1.10,1.99])cyl(.009,.009,.094,3.935,y,5.154,bronze,18)
  const disc=(x,y,z,r,d,m)=>{cyl(r,r,d,x,y,z,m).rotation.x=half}
  disc(3.46,1.537,5.156,.016,.008,brass)
  disc(3.46,1.537,5.151,.010,.006,seal)
  slab(3.039,3.11,.842,1.177,5.132,5.161,frame,.012)
  slab(3.045,3.104,.851,1.17,5.13,5.136,bronze,.005)
  disc(3.075,1.012,5.11,.022,.05,steel)
  slab(3.063,3.208,1.001,1.026,5.064,5.091,frame,.006)
  disc(3.075,.915,5.125,.017,.014,steel)
  slab(3.055,3.095,.909,.921,5.103,5.122,bronze,.004)

  // 通顶鞋柜由门板、十字腰线、内退发光槽、悬空底座分开构成。
  slab(4.012,4.42,.002,.079,3.82,5.09,stone,.003)
  slab(4.386,4.42,.08,.236,3.82,5.09,paint)
  slab(4.067,4.42,.231,2.361,3.835,4.18,casing)
  slab(4.067,4.42,.231,2.361,4.33,5.086,casing)
  slab(4.238,4.42,.08,2.369,4.18,4.33,reveal)
  for (const z of [4.178,4.331]){
    box(.181,2.134,.009,4.15,1.295,z,paint)
    box(.009,2.092,.008,4.22,1.298,z+(z>4.18?-.009:.009),lamp)
  }
  for (const [a,b] of [[3.834,4.18],[4.33,4.65],[4.65,5.081]]){
    const cuts = a===4.65?[[.231,2.359]]:[[.231,.837],[.980,2.359]]
    for(const [yb,yt] of cuts)slab(4.044,4.068,yb,yt,a+.0015,b-.0015,paint,.0018)
    box(.009,.007,b-a,4.189,.228,(a+b)*.5,lamp)
  }
  slab(4.043,4.242,.84,.977,3.836,4.648,paint,.002)
  slab(4.047,4.24,.226,.235,3.836,4.18,paint)
  slab(4.047,4.24,.226,.235,4.33,5.08,paint)
  shadow(3.996,4.452,.43,1.87,.18)
  shadow(3.451,5.092,1.49,.44,.19)
  return [
    [W,4.54,3.67,3.838],[W,2.172,4.9,5.25],[2.17,4.54,5.07,5.25],
    [4.008,4.54,3.82,5.094]
  ]
}
