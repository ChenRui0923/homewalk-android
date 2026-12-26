import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Local metres. The middle of the front edge lies on +Z.
// Two bench cushions, three stitched panels per cushion (003310, 9.5–15 s).
const TAU = 2 * Math.PI
const gauss = x => Math.exp(-x * x)
const clamp = x => Math.min(1, Math.max(0, x))
const range = (n, f) => Array.from({length: n}, (_, i) => f(i))

function leatherGrain() {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  let seed = 413
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const value = 100 + (seed >>> 26)
    pixels.set([value, value, value, 255], i)
  }
  const map = new THREE.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipMapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

// Cut extra narrow rings into the mesh only at the seams and curved ends.
function cuts(lo, hi, count, detail) {
  return [...range(count + 1, i => lo + i * (hi - lo) / count)
    .filter(v => !detail.some(d => Math.abs(d - v) < 0.0015)), ...detail].sort((a, b) => a - b)
}

function skin(name, xs, angles, profile, material, welt) {
  const xyz = [], colors = [], uv = [], indices = []
  const rows = angles.length
  const endpoints = []
  for (let i = 0; i < xs.length; ++i) {
    const ring = []
    for (let j = 0; j < rows; ++j) {
      const [x, y, z, tone] = profile(xs[i], angles[j])
      xyz.push(x, y, z)
      colors.push(tone, tone, tone)
      uv.push(x * 6, angles[j] * 8 / TAU)
      if (i === 0 || i === xs.length - 1) ring.push(new THREE.Vector3(x, y, z))
      if (i && j) {
        const a = (i - 1) * rows + j - 1, b = a + rows
        indices.push(a, b, a+1, b, b+1, a+1)
      }
    }
    if (ring.length) endpoints.push(ring.slice(0, -1))
  }

  // The wrapped arms have a concave section. Triangulate the actual contour.
  endpoints.forEach((ring, end) => {
    const start = xyz.length / 3
    for (const v of ring) {
      xyz.push(v.x, v.y, v.z)
      colors.push(.76, .76, .76)
      uv.push(v.z * 6, v.y * 6)
    }
    const triangles = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p.z, p.y)), [])
    for (const [a,b,c] of triangles)
      indices.push(start + a, start + (end ? c : b), start + (end ? b : c))
  })
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  const normals = geom.attributes.normal
  for (let i = 0; i < xs.length; ++i) {
    const a = i * rows, b = a + rows - 1
    const n = new THREE.Vector3().fromBufferAttribute(normals, a)
    n.add(new THREE.Vector3().fromBufferAttribute(normals, b)).normalize()
    normals.setXYZ(a, n.x, n.y, n.z)
    normals.setXYZ(b, n.x, n.y, n.z)
  }
  const mesh = new THREE.Mesh(geom, material)
  mesh.name = name
  endpoints.forEach(ring => {
    const curve = new THREE.CatmullRomCurve3(ring, true)
    const trim = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, .0026, 5, true), welt)
    trim.name = '包边'
    mesh.add(trim)
  })
  return mesh
}

function easeEnd(distance, radius) {
  return 1 - Math.sqrt(1 - clamp(1 - distance / radius) ** 2)
}

function cushion(back, side, leather, welt) {
  const w = back ? .624 : .595
  const seam = w / 3
  const extra = [.002, .006, .013, .023, .037].map(d => w - d)
  extra.push(...[-.023, -.01, -.004, 0, .004, .01, .023].map(d => seam + d))
  const xs = cuts(-w, w, 132, [...extra, ...extra.map(x => -x)])
  const cross = .18
  const angles = cuts(0, TAU, 66, back ? [-.088,-.038,-.014,0,.014,.038,.088].map(a => cross + a) : [])
  const profile = (x, t) => {
    // Superellipse with plump facings and rounded corners.
    const p = back ? 4.1 : 3.5
    const k = Math.pow(Math.abs(Math.cos(t)) ** p + Math.abs(Math.sin(t)) ** p, -1 / p)
    const y = k * Math.sin(t), z = k * Math.cos(t)
    const edge = w - Math.abs(x), end = easeEnd(edge, .062)
    const dx = Math.abs(x) - seam, dy = .273 * (y - Math.sin(cross))
    const broad = gauss(dx / .079), seamX = gauss(dx / .006)
    const face = back ? clamp(1.5 * z) : clamp(y + z)
    const seamY = back ? gauss(dy / .006) * face : 0
    const tuck = back ? broad * gauss(dy / .072) * face : 0
    const phase = side * 1.23 + Math.cos(33 * x + side) + 2.1 * y
    // Folds radiate from the tucked intersections, fading across each panel.
    const u = back ? dx / (.68 + 2.7 * Math.abs(dy)) : x + .021 * y * Math.sin(11 * x + side)
    const ripples = .57 * Math.sin(126 * u + phase) + .43 * Math.cos(201 * u - 1.6 * phase)
    const pull = back ? gauss(dy / .18) * (.11 + .89 * gauss(dx / .109)) : gauss((y + .74) / .63) * clamp(z + .2)
    const folds = ripples * (.00045 + .009 * pull + .003 * gauss(edge / .067)) * (1 - end) * (.74 + .26 * Math.sin(55 * x + 4 * y + side))
    const groove = .009 * seamX + .011 * broad + .005 * Math.cos(3 * Math.PI * x / w + Math.PI)
    // Leather gathers at the top corners, seat fronts and the centre join.
    const gather=gauss((edge-.031)/.056)*gauss((y+.04)/.68)*
       Math.sin(y*39+edge*77+side*2+Math.sin(17*y))
    const fan=gauss((dx-.54*Math.abs(dy))/.064)*gauss(dy/.122)*
       Math.sin(186*dx-104*Math.abs(dy)+phase)
    const piping=back?0:gauss((z-.40)/.025)*clamp(2*y)
    const crease = back ? (.006*gather+.005*fan)*face : .004*gather+.0035*piping
    const indent = groove + .012*seamY + .029*tuck - folds + crease
    const tone = (1.02 - .68 * seamX) * (1 - .61 * seamY) * (1 - .52 * tuck) *
      (1 - .28 * gauss(edge / .045)) * (1 - .16 * broad)*(1-.34*piping)*(1+.034*Math.sin(14*x+3*y+side)+.027*Math.cos(33*x+9*y))
    if (back) {
      const yy = y * (.262 - .066 * end - .34 * indent)
      const zz = z * (.135 - .049 * end - indent - .016 * gauss(dy / .054) * face)
      return [x, yy, zz - yy * .303, tone * (.68 + .32 * clamp((y + 1) * 2.6))]
    }
    const sag = .013 * gauss(x / .41) * gauss((z + .1) / .57)
    const yy = y * (.131 - .044 * end - .69 * indent) + .012 * z - sag
    const zz = z * (.371 - .086 * end - indent)
    return [x, yy, zz, tone * (.57 + .43 * clamp(2 * (z + .74))) * (.8 + .2 * clamp(y + 1))]
  }
  const mesh = skin(back ? '绗缝靠背' : '绗缝座垫', xs, angles, profile, leather, welt)
  mesh.position.set(side * (w + .003), back ? .65 : .304, back ? -.273 : .097)
  return mesh
}

function rolledArm(side, leather, welt) {
  // The inside leather rises from the seat and folds over the outside frame.
  const curve = new THREE.CatmullRomCurve3([
    [.127,.413], [.123,.478], [.095,.558], [.028,.604], [-.044,.620],
    [-.108,.609], [-.148,.564], [-.139,.528], [-.064,.503], [-.013,.497],
    [.015,.453], [.025,.372], [.026,.23], [.055,.202], [.093,.222], [.112,.298]
  ].map(([z, y]) => new THREE.Vector3(0, y, z)), true)
  const xs = cuts(-.43, .43, 68, [-.428,-.424,-.417,-.407,.407,.417,.424,.428,-.006,0,.006])
  const angles = range(41, j => j / 40 * TAU)
  const profile = (x,t) => {
    const { y, z } = curve.getPoint(t / TAU)
    const distance = .43 - Math.abs(x)
    const end = easeEnd(distance, .05)
    const tuck = gauss(x / .006)
    const fold = Math.sin(9 * t + side + 20 * x) * gauss(distance / .043)
    const scale = 1 - .15 * end - .045 * tuck + .108 * fold
    const ripple = (.0005 + .004 * gauss(distance / .083)) * Math.cos(99 * x + 4 * t + side + 2 * Math.sin(33 * x + 3 * t))
    return [x, .48 + (y - .48) * scale + ripple + .029*gauss((x+.19)/.35), z * scale + ripple,
      (.95 - .58 * tuck + .07 * fold) * (.64 + .36 * clamp((y - .35) * 6))]
  }
  const mesh = skin('翻卷扶手', xs, angles, profile, leather, welt)
  mesh.rotation.y = -Math.PI/2
  mesh.scale.z = side
  mesh.position.set(side * 1.275, 0, .008)
  return mesh
}

export function createSofa() {
  const group = new THREE.Group()
  group.name = '深棕双联皮沙发'
  const leather = new THREE.MeshPhysicalMaterial({
    name:'油蜡牛皮',color:0x784934,roughness:.292,vertexColors:true,
    clearcoat:.35,clearcoatRoughness:.225,envMapIntensity:1.19
  })
  // A grazing highlight from the real balcony opening follows the leather
  // normals. The response depends on the viewer and the folds of each panel.
  leather.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 hideWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nhideWorld=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader='varying vec3 hideWorld;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 V=normalize(cameraPosition-hideWorld);
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 R=reflect(-V,N);
      vec2 hit=hideWorld.xy+R.xy*((hideWorld.z+3.874)/max(.05,-R.z));
      vec2 lobe=1.-smoothstep(vec2(.81,.46),vec2(2.05,1.87),abs(hit-vec2(-.04,1.32)));
      float wax=.044+.19*pow(1.-max(dot(V,N),.0),3.);
      outgoingLight+=vec3(.88,.94,1.)*wax*lobe.x*lobe.y*smoothstep(.0,.58,-R.z);
      #include <opaque_fragment>`)
  }
  const welt = new THREE.MeshStandardMaterial({color: 0x4e2b1b, roughness: .39})
  const apron = new THREE.MeshStandardMaterial({color: 0x744532, roughness: .38})
  const metal = new THREE.MeshStandardMaterial({color: 0x242320, metalness: .72, roughness: .29})
  function part(name, material, w, h, d, radius, x, y, z) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, radius), material)
    mesh.name = name
    mesh.position.set(x,y,z)
    group.add(mesh)
  }
  part('后框', welt, 2.44, .631, .096, .035, 0, .431, -.417)
  for (const s of [-1, 1]) {
    group.add(cushion(true, s, leather, welt), cushion(false, s, leather, welt), rolledArm(s, leather, welt))
    part('承托底框', apron, 1.303, .094, .886, .01, .656*s, .146, -.008)
    part('扶手外板', apron, .153, .398, .855, .022, 1.288*s, .301, -.012)
    part('扶手立柱', metal, .048, .491, .048, .023, 1.324*s, .2455, .438)
    part('外后脚', metal, .042, .156, .044, .008, 1.31*s, .078, -.394)
    for (const z of [-.376, .387]) part('中脚', metal, .03, .122, .036, .007, .089*s, .061, z)
  }
  group.traverse(o => {
    if (o.isMesh) {
      o.receiveShadow = true
      o.castShadow = o.geometry.type !== 'TubeGeometry'
    }
  })
  return group
}
