// Window alcove furniture. Measurements are in metres, with the floor at Y = 0.
// The chair faces +Z. Each factory returns an independent, movable group.
import {map} from './maps.js'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = 2 * Math.PI
const { sin, cos, min, max, sqrt } = Math

// Grain direction is set by each cut of timber, including the turned legs.
let walnut, cloth
export function wood() {
  return walnut ??= new THREE.MeshStandardMaterial({
    name: '油饰黑胡桃', color: 0x996e5b, roughness: .34,
    map: map('veneer'), normalMap: map('veneerN'), normalScale: new THREE.Vector2(.15,.15)
  })
}

function threadMap() {
  const n = 256, pixels = new Uint8Array(n*n*4)
  let state = 941
  const rand = () => ((state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296) - .5
  const lines = Array.from({length:n}, rand)
  for (let x=0; x<n; x++) for(let y=0; y<n; y++) {
    const weave = sin(TAU*x/4)*cos(TAU*y/4)
    const v = 213 + 27*weave + 19*(lines[x]+lines[y]) + 19*rand()
    const i = 4*(x+n*y)
    pixels[i] = pixels[i+1] = pixels[i+2] = v
    pixels[i+3] = 255
  }
  const t = new THREE.DataTexture(pixels,n,n)
  t.name = "thread"
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.generateMipmaps = true
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
export function linen(name,color) {
  cloth ??= threadMap()
  return new THREE.MeshStandardMaterial({ name, color, roughness:.91, map:cloth, bumpMap:cloth, bumpScale:.002 })
}

// Preserve shared vertices for the light bake. One mesh per finish.
export function piece(name, ...finishes) {
  const group = new THREE.Group()
  group.name = name
  for (const [material,parts] of finishes) {
    const geometry = mergeGeometries(parts.map(g => g.index ? g : mergeVertices(g,1e-6)))
    const mesh = new THREE.Mesh(geometry,material)
    mesh.name = name + ' · ' + material.name
    mesh.userData.memberUV = true
    group.add(mesh)
  }
  return group
}

// Local wood grain runs along each member's long axis.
export function timber(w, h, d, x, y, z, r = 0.004, angle = 0) {
  const geo = new RoundedBoxGeometry(w, h, d, 2, r)
  const {position: p, uv} = geo.attributes
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i)
    const [along, across] = w >= max(h,d) ? [a, c+b] : h >= d ? [b, a+c] : [c, a+b]
    uv.setXY(i, along + x + z, (across + x + y) / (w>1 ? .84 : .39))
  }
  return geo.rotateX(angle).translate(x,y,z)
}

// Rounded square leg. Its outer corner stays flush with the top while the
// inner faces sweep out in a quarter circle to support the underside.
function leg(top, foot, neck, radius, sx, sz) {
  const levels = [[0, foot - 0.003], [0.002, foot], [top-radius, neck]]
  for (let i = 1; i <= 8; i++) {
    const t = i * TAU/32
    levels.push([top-radius + radius*sin(t), neck + radius*(1-cos(t))])
  }
  const vertices = [], uv = [], indices = []
  const count = 16
  for (const [y, size] of levels) {
    const r = min(0.024, size*.435)
    for (let i = 0; i < count; i++) {
      const corner = Math.floor(i/4)
      const angle = (corner + (i%4)/3) * Math.PI/2
      const x = (corner === 0 || corner === 3 ? size-r : r) + r*cos(angle)
      const z = (corner < 2 ? size-r : r) + r*sin(angle)
      vertices.push(x, y, z)
      uv.push(y + (sx+sz)*0.13, i/count * 0.6)
    }
  }
  for (let j = 0; j < levels.length - 1; j++) {
    for (let i = 0; i < count; i++) {
      const a = j*count + i, b = j*count + (i+1)%count
      indices.push(a, a+count, b, b, a+count, b+count)
    }
  }
  // The upper ring is inside the tabletop. Close the foot at floor level.
  for (let i = 1; i < count - 1; i++) indices.push(0, i, i+1)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function fourLegs(name, w, d, h, thickness, foot, neck, radius) {
  const frame = [timber(w, thickness, d, 0, h-thickness/2, 0, w>1?.014:.011)]
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    const angle = Math.atan2(-sz, -sx) - Math.PI/4
    const g = leg(h-thickness+0.003, foot, neck, radius, sx, sz)
    g.rotateY(-angle).translate(sx*(w/2-0.003), 0, sz*(d/2-0.003))
    frame.push(g)
  }
  return piece(name, [wood(),frame])
}

export function createTable() {
  // Bullnose edge and a deep, swept shoulder tapering to a slim rounded foot.
  const table = fourLegs('阳台胡桃木桌', 1.20, .80, .745, .033, .033, .054, .102)
  const material = table.children[0].material = wood().clone()
  material.color.setHex(0xa76e50)
  material.roughness=.27
  return table
}

export function createStool() {
  return fourLegs('阳台木凳', 0.32, 0.32, 0.42, 0.026, 0.024, 0.037, 0.049)
}

// One continuous bent profile per side, with a splayed rear leg, front
// upright, and fillets where both uprights enter the seat rail.
function chairSide(x) {
  const shape = new THREE.Shape()
  shape.moveTo(-0.351, 0.008)
  shape.lineTo(-0.258, 0.594)
  shape.lineTo(-0.227, 0.594)
  shape.lineTo(-0.262, 0.388)
  shape.quadraticCurveTo(-0.266, 0.347, -0.227, 0.347)
  shape.lineTo(0.235, 0.347)
  shape.quadraticCurveTo(0.266, 0.347, 0.263, 0.383)
  shape.lineTo(0.262, 0.594)
  shape.lineTo(0.291, 0.594)
  shape.lineTo(0.349, 0.008)
  shape.lineTo(0.331, 0.008)
  shape.lineTo(0.308, 0.260)
  shape.quadraticCurveTo(0.299, 0.303, 0.239, 0.303)
  shape.lineTo(-0.192, 0.303)
  shape.quadraticCurveTo(-0.273, 0.303, -0.286, 0.248)
  shape.lineTo(-0.333, 0.008)
  shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016, bevelSize: 0.008, bevelThickness: 0.010,
    bevelSegments: 2, curveSegments: 5
  })
  const {position: p, uv} = g.attributes
  for (let i=0; i<p.count; i++) {
    const z = p.getX(i), y = p.getY(i)
    uv.setXY(i, y+x, (z + 0.19*y + p.getZ(i)) / 0.39)
  }
  return g.rotateY(-Math.PI/2).translate(x+0.008, 0, 0)
}

// A rounded rectangular outline with straight sections sampled as well as
// corners. The same perimeter is used by the filling, the seam and the piping.
export function outline(w,d,r,steps=6) {
  const path=[]
  for(let k=0;k<4;k++) {
    const cx=(k===0||k===3 ? 1:-1)*(w/2-r), cz=(k<2?1:-1)*(d/2-r)
    for(let i=0;i<=4;i++) {
      const t=(k+i/4)*TAU/4
      path.push([cx+r*cos(t),cz+r*sin(t)])
    }
    for(let i=1;i<steps;i++) {
      const u=1-2*i/steps
      path.push(k%2?[Math.sign(cx)*w/2,cz*u]:[cx*u,Math.sign(cz)*d/2])
    }
  }
  return path
}

// Closed rounded sections in the XZ plane. Duplicate the edge of each lid
// so the top face gets its own normals without a hard crease down the side.
export function shell(rings, uv) {
  const points=[], coords=[], faces=[], n=rings[0].length
  function ring(arr) {
    arr.forEach((v,i)=>{points.push(...v);coords.push(...uv(...v,i/n))})
  }
  rings.forEach((arr,j)=>{
    ring(arr)
    if(j)for(let i=0;i<n;i++){
      const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
      faces.push(a,a+n,b,b,a+n,b+n)
    }
  })
  for(const j of [0,rings.length-1]) {
    const c=points.length/3, r=rings[j]
    const center=r.reduce((s,v)=>s.map((a,i)=>a+v[i]/n),[0,0,0])
    ring([center,...r])
    for(let i=0;i<n;i++){
      const a=c+1+i,b=c+1+(i+1)%n
      if(j)faces.push(c,b,a)
      else faces.push(c,a,b)
    }
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// Cushions are cut from a single cover. The side seam sits just below
// the rolled shoulder. The optional bend is applied to both sides and welt.
export function cushion(w,d,h,r,bend=()=>0) {
  const rings=[],half=h/2
  function layer(inset,y,crown=0) {
    const s=1-inset
    const points=outline(w*s,d*s,r*s,10).map(([x,z])=>[x,y+bend(x*2/w,z*2/d)+crown,z])
    rings.push(points)
    return points
  }
  layer(.18,-half)
  layer(.07,-half+.007)
  layer(.015,-half*.60)
  layer(0,0)
  const edge=layer(.008,half*.43)
  layer(.035,half*.79)
  layer(.09,half*.97)
  for(const s of [.84,.73,.59,.43,.27,.12])layer(1-s,half,.012*(1-s*s))
  const body=shell(rings,(x,y,z)=>[(x+y*.7)/.135,(z+y*.8)/.135])
  const path=new THREE.CatmullRomCurve3(edge.map(p=>new THREE.Vector3(...p)),true)
  const welt=new THREE.TubeGeometry(path,88,.0022,5,true)
  return [body,welt]
}

// The quadrants share a cloth cover. Sample more densely at the two
// draw seams, keeping the lip and piping continuous around their ends.
function loungePad(w,d,h,back){
  const rings=[], r=.055
  const path=outline(w,d,r,14)
  const {abs,exp,sign}=Math
  const gather=(v,span)=>abs(v)>=span?v:sign(v)*span*(v/span)**2
  const dip=v=>.006*exp(-900*v*v)+.005*exp(-24000*v*v)
  const layers=[
    [.82,-.5],[.94,-.47],[.99,-.32],[1,-.06],[.995,.17],
    [.976,.32],[.93,.43],[.83,.49],[.69,.53],[.54,.54],[.38,.53],
    [.25,.53],[.14,.515],[.065,.5],[.019,.49]
  ]
  for(const [scale,level] of layers) {
    rings.push(path.map(([a,b])=>{
      const x=gather(a,w/2-r)*scale, z=gather(b,d/2-r)*scale
      const u=x*2/w, v=z*2/d
      const pinch=min(1,max(0,2*level+.25))
      const form=back ? .016*u*u+.005*v*v : .006*v+.003*u*u
      const draw=pinch*(dip(x)+dip(z)+.0015*sin(15*u-4*v)*cos(9*v+2*u))
      return [x,level*h+form-draw,z]
    }))
  }
  const fabric=shell(rings,(x,y,z)=>[(x+y*.7)/.14,(z+y*.8)/.14])
  const pipe=new THREE.CatmullRomCurve3(rings[4].map(p=>new THREE.Vector3(...p)),true)
  const parts=[fabric,new THREE.TubeGeometry(pipe,100,.0017,5,true)]
  for(const axis of [0,1]){
    // Twin raised lines of thread sit inside each recessed seam.
    const i=11+axis*18
    const points=[...rings.slice(4).map(r=>r[i]), ...rings.slice(4).reverse().map(r=>r[i+36])]
    for(const offset of [-.002,.002]){
      const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>
        new THREE.Vector3(x+(axis?0:offset),y+.0014,z+(axis?offset:0))))
      parts.push(new THREE.TubeGeometry(curve,42,.00085,4,false))
    }
  }
  return parts
}

export function createChair() {
  const apron=timber(.558,.035,.039,0,.328,.308,.008)
  const p=apron.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-.012*(1-(p.getX(i)/.279)**2))
  apron.computeVertexNormals()
  const frame=[
    apron,timber(.565,.036,.043,0,.329,-.205),
    timber(.54,.018,.49,0,.339,.052),
    timber(.54,.048,.026,0,.771,-.329,.006,-.33)
  ]
  for(const side of [-1,1]) {
    // Flattened arms flare at the palms and sweep up slightly at the back.
    const arm=shell([[-.013,.054,.565],[-.010,.068,.581],[0,.076,.59],[.009,.07,.584],[.013,.055,.574]].map(
      ([y,w,d])=>outline(w,d,.025).map(([x,z])=>[x*(1+.27*z),y-.024*z+.047*z*z,z*1.065])
    ),(x,y,z)=>[z+side*.33,(x+y+.07)/.38])
    frame.push(
      chairSide(side*.284),
      arm.translate(side*.284,.599,.03),
      timber(.037,.472,.028,side*.253,.553,-.255,.009,-.33)
    )
  }
  for(let i=-2;i<=2;i++) frame.push(timber(.059,.45,.015,i*.088,.55,-.255,.005,-.33))
  const pads=[
    ...loungePad(.542,.55,.108,false).map(g=>g.translate(0,.398,.085)),
    ...loungePad(.536,.434,.117,true).map(g=>g.rotateX(Math.PI/2-.33).translate(0,.6315,-.21))
  ]
  const oak=wood().clone()
  oak.color.setHex(0x916952)
  return piece('阳台扶手椅',[oak,frame],[linen('苔绿亚麻',0x5e6245),pads])
}
