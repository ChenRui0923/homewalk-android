// Window alcove furniture. Measurements are in metres, with the floor at Y = 0.
// The chair faces +Z. Each factory returns an independent, movable group.
import {map} from './maps.js'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = 2 * Math.PI
const { sin, cos, min, max, sqrt } = Math

// Small, tileable linear albedo variations. No image requests or DOM dependency.
function surfaceMap(weave) {
  const n = 256
  const pixels = new Uint8Array(n * n * 4)
  let state = 941
  const noise = () => ((state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296) - 0.5
  const lines = Array.from({ length: n }, () => noise())
  for (let row = 0; row < n; row++) {
    const y = row * TAU / n
    for (let col = 0; col < n; col++) {
      const x = col * TAU / n
      const grain = y + 0.038 * sin(x + 2 * sin(y)) + 0.012 * sin(3 * x - y * 5)
      const band = lines[Math.floor((grain + TAU) * n / TAU) % n]
      const value = weave
        ? 221 + 9 * cos(x * 64) * cos(y * 64) + 12 * (lines[row] + lines[col]) + 38 * noise()
        : 220 + 10 * sin(grain * 9) + 6 * sin(grain * 32) + 4 * sin(grain * 57 + x)
          + 11 * band + 9 * noise()
      const i = (row * n + col) * 4
      pixels[i] = pixels[i+1] = pixels[i+2] = value
      pixels[i+3] = 255
    }
  }
  const map = new THREE.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.generateMipmaps = true
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

let walnut, fabric
function wood() {
  return walnut ??= new THREE.MeshStandardMaterial({
    name: '深胡桃木', color: 0x674634, roughness: 0.47, map: surfaceMap(false)
  })
}
function linen() {
  return fabric ??= new THREE.MeshStandardMaterial({
    name: '松绿织物', color: 0x879273, roughness: 0.97, map: surfaceMap(true)
  })
}

// Use one draw per finish, even for the repeated joints and seams.
function assemble(name, frame, pads) {
  const group = new THREE.Group()
  group.name = name
  function add(parts, material) {
    const geometry = mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g))
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = name + ' · ' + material.name
    group.add(mesh)
  }
  add(frame, wood())
  if (pads) add(pads, linen())
  return group
}

// Local wood grain runs along each member's long axis.
function timber(w, h, d, x, y, z, r = 0.004, angle = 0) {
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
  const frame = [timber(w, thickness, d, 0, h-thickness/2, 0, w>1?.014:0.006)]
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    const angle = Math.atan2(-sz, -sx) - Math.PI/4
    const g = leg(h-thickness+0.003, foot, neck, radius, sx, sz)
    g.rotateY(-angle).translate(sx*(w/2-0.003), 0, sz*(d/2-0.003))
    frame.push(g)
  }
  return assemble(name, frame)
}

export function createTable() {
  // Bullnose edge and a deep, swept shoulder tapering to a slim rounded foot.
  const table = fourLegs('阳台胡桃木桌', 1.20, .80, .745, .033, .033, .054, .102)
  const material = table.children[0].material = wood().clone()
  material.map=map('veneer')
  material.normalMap=map('veneerN')
  material.normalScale.set(.16,.16)
  material.color.setHex(0xa76e50)
  material.roughness=.27
  table.children[0].userData.memberUV=true
  return table
}

export function createStool() {
  return fourLegs('阳台木凳', 0.32, 0.32, 0.42, 0.021, 0.022, 0.032, 0.026)
}

// One continuous bent profile per side, with a splayed rear leg, front
// upright, and fillets where both uprights enter the seat rail.
function chairSide(x) {
  const shape = new THREE.Shape()
  shape.moveTo(-0.355, 0.003)
  shape.lineTo(-0.226, 0.587)
  shape.lineTo(-0.184, 0.587)
  shape.lineTo(-0.230, 0.388)
  shape.quadraticCurveTo(-0.240, 0.347, -0.200, 0.347)
  shape.lineTo(0.180, 0.347)
  shape.quadraticCurveTo(0.211, 0.347, 0.208, 0.383)
  shape.lineTo(0.184, 0.587)
  shape.lineTo(0.230, 0.587)
  shape.lineTo(0.298, 0.003)
  shape.lineTo(0.268, 0.003)
  shape.lineTo(0.231, 0.260)
  shape.quadraticCurveTo(0.226, 0.303, 0.184, 0.303)
  shape.lineTo(-0.192, 0.303)
  shape.quadraticCurveTo(-0.255, 0.303, -0.268, 0.248)
  shape.lineTo(-0.325, 0.003)
  shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.030, bevelSize: 0.003, bevelThickness: 0.003,
    bevelSegments: 2, curveSegments: 5
  })
  const {position: p, uv} = g.attributes
  for (let i=0; i<p.count; i++) {
    const z = p.getX(i), y = p.getY(i)
    uv.setXY(i, y+x, (z + 0.19*y + p.getZ(i)) / 0.39)
  }
  return g.rotateY(-Math.PI/2).translate(x+0.015, 0, 0)
}

// A softly crowned pad with a shallow central pull and matching welt.
// The back and seat share a local Y-up pattern, rotated into place last.
function cushion(w, d, h, y, z, angle, isBack) {
  const r = 0.039
  const g = new THREE.BoxGeometry(w, h, d, 32, 8, 28)
  const { position: p, uv } = g.attributes
  const clamp = (v, limit) => min(limit, max(-limit,v))
  for (let i=0; i<p.count; i++) {
    let a = p.getX(i), b = p.getY(i), c = p.getZ(i)
    const cx = clamp(a, w/2-r), cy = clamp(b, h/2-r), cz = clamp(c, d/2-r)
    const dx = a-cx, dy = b-cy, dz = c-cz
    const k = r / sqrt(dx*dx + dy*dy + dz*dz)
    a = cx + dx*k
    b = cy + dy*k
    c = cz + dz*k
    const u = a*2/w, v = c*2/d
    const crown = max(0, (1-u*u)*(1-v*v))
    const tuft = isBack ? 0.013 * Math.exp(-32*(u*u+v*v))
      + 0.004 * Math.exp(-120*u*u) + 0.003 * Math.exp(-90*v*v) : 0
    if (b > 0) b += crown * (0.017 - tuft + 0.0008 * sin(14*u+9*v)) * dy*k/r
    p.setXYZ(i,a,b,c)
    uv.setXY(i, (a + b*0.68) / 0.21, (c + b*0.77) / 0.21)
  }
  g.computeVertexNormals()
  const points = []
  for (let i=0; i<32; i++) {
    const corner = Math.floor(i/8)
    const t = (corner + (i%8)/7) * Math.PI/2
    const x = (corner===0 || corner===3 ? 1 : -1) * (w/2-r)
    const z = (corner<2 ? 1 : -1) * (d/2-r)
    points.push(new THREE.Vector3(x + r*cos(t), h/2-r, z + r*sin(t)))
  }
  // A straight run between corners keeps the seam on the cushion surface.
  const seam = new THREE.CurvePath()
  points.forEach((p,i) => seam.add(new THREE.LineCurve3(p, points[(i+1) % points.length])))
  const welt = new THREE.TubeGeometry(seam, 144, 0.0018, 5, true)
  return [g, welt].map(part => part.rotateX(angle).translate(0,y,z))
}

export function createChair() {
  const frame = [
    timber(0.555, 0.036, 0.043, 0, 0.329, 0.247),
    timber(0.555, 0.036, 0.043, 0, 0.329, -0.205),
    timber(0.54, 0.018, 0.43, 0, 0.339, 0.022),
    timber(0.53, 0.042, 0.022, 0, 0.771, -0.329, 0.005, -0.33)
  ]
  for (const side of [-1,1]) {
    frame.push(
      chairSide(side*0.290),
      timber(0.070, 0.021, 0.57, side*0.290, 0.599, 0.012, 0.009),
      timber(0.037, 0.472, 0.028, side*0.253, 0.553, -0.255, 0.005, -0.33)
    )
  }
  for (let i = -2; i <= 2; i++) {
    frame.push(timber(0.059, 0.45, 0.015, i*0.088, 0.55, -0.255, 0.004, -0.33))
  }
  const pads = [
    ...cushion(0.543, 0.556, 0.103, 0.400, 0.079, 0, false),
    ...cushion(0.536, 0.454, 0.114, 0.634, -0.211, Math.PI/2-0.33, true)
  ]
  return assemble('阳台扶手椅', frame, pads)
}
