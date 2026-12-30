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
  // Tileable low-contrast mottling, from broad dyed patches down to pores.
  // Store linear reflectance, so mip levels keep the colour stable at distance.
  const field = new Float32Array(size*size)
  for (let n = 8, strength = .115; n <= size; n *= 2, strength *= .71) {
    const values = range(n*n, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return strength * (seed / 2147483648 - 1)
    })
    const at = (x,y) => values[(y % n)*n + (x % n)]
    const ease = t => t*t*(3-2*t)
    const mix = (a,b,t) => a + t*(b-a)
    for (let j = 0; j < size; ++j) for (let i = 0; i < size; ++i) {
      const x = i*n/size, y = j*n/size, u = Math.floor(x), v = Math.floor(y)
      const f = ease(x-u)
      field[j*size+i] += mix(mix(at(u,v),at(u+1,v),f),mix(at(u,v+1),at(u+1,v+1),f),ease(y-v))
    }
  }
  field.forEach((f,i) => {
    const value = Math.round(255*clamp(.72 + f))
    pixels.set([value,value,value,255],i*4)
  })
  const map = new THREE.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(.27, .27)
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

// Upholstery wraps into a thin bead around a padded end. Subdivide only
// long internal diagonals to keep the original contour exactly watertight.
function paddedEnd(rim, triangles, side) {
  const n = rim.length, points = rim.slice(), mids = new Map(), faces = []
  // The last triangle along an unsplit rim edge needs room for both
  // half-diagonals. Allow a margin above half the longest boundary edge.
  const limit = Math.max(.017, ...rim.map((p, j) => .78*p.distanceTo(rim[(j+1)%n])))
  function lengthSq(i, j) {
    const d = Math.abs(i-j)
    if (i<n && j<n && (d===1 || d===n-1)) return 0
    return points[i].distanceToSquared(points[j])
  }
  function split(a, b, c) {
    const ab = lengthSq(a,b), bc = lengthSq(b,c), ca = lengthSq(c,a)
    const longest = Math.max(ab, bc, ca)
    if (longest < limit**2) {
      faces.push([a,b,c])
      return
    }
    if (longest===bc) [a,b,c] = [b,c,a]
    else if (longest===ca) [a,b,c] = [c,a,b]
    const key = Math.min(a,b) + ',' + Math.max(a,b)
    if (!mids.has(key)) {
      mids.set(key, points.length)
      points.push(points[a].clone().lerp(points[b], .5))
    }
    const m = mids.get(key)
    split(a,m,c)
    split(m,b,c)
  }
  for (const face of triangles) split(...face)
  for (let i = n; i < points.length; ++i) {
    const p = points[i]
    let distSq = Infinity
    for (let j = 0; j < n; ++j) {
      const a = rim[j], b = rim[(j+1)%n], u = b.y-a.y, v = b.z-a.z
      const y = p.y-a.y, z = p.z-a.z, t = clamp((u*y+v*z)/(u*u+v*v))
      distSq = Math.min(distSq, (y-u*t)**2 + (z-v*t)**2)
    }
    // Two short, oblique gathers start at the inside of the bend.
    const y = p.y-.495, z = p.z*side+.013
    const pinch = gauss((y-.51*z)/.011)*gauss((z-.055)/.062)
      + .6*gauss((y+.75*z)/.009)*gauss((z-.04)/.044)
    const fullness = 1 - Math.exp(-distSq/.023**2)
    p.x += fullness*(.009 - .005*pinch)
  }
  return {points, faces}
}

function skin(name, xs, angles, profile, material, welt, side = 1, padded = false) {
  const xyz = [], colors = [], uv = [], indices = []
  const rows = angles.length
  const endpoints = []
  for (let i = 0; i < xs.length; ++i) {
    const ring = []
    for (let j = 0; j < rows; ++j) {
      const [x, y, z, tone] = profile(xs[i], angles[j])
      xyz.push(x, y, side*z)
      colors.push(tone, tone, tone)
      uv.push(x * 6, angles[j] * 8 / TAU)
      if (i === 0 || i === xs.length - 1) ring.push(new THREE.Vector3(x, y, side*z))
      if (i && j) {
        const a = (i - 1) * rows + j - 1, b = a + rows
        // Bake reflections into the vertices. Batching removes object transforms
        // and cannot correct winding for a single mirrored part afterwards.
        if (side < 0) indices.push(a, a+1, b, b, a+1, b+1)
        else indices.push(a, b, a+1, b, b+1, a+1)
      }
    }
    if (ring.length) endpoints.push(ring.slice(0, -1))
  }

  // The wrapped arms have a concave section. Triangulate the actual contour.
  endpoints.forEach((ring, end) => {
    const start = xyz.length / 3
    const triangles = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p.z, p.y)), [])
    const {points, faces} = end && padded ? paddedEnd(ring, triangles, side) : {points:ring, faces:triangles}
    for (const v of points) {
      xyz.push(v.x, v.y, v.z)
      const tint = padded ? .82 + .095*clamp((v.y-.36)*7) : .76
      colors.push(tint, tint, tint)
      uv.push(v.z * 6, v.y * 6)
    }
    for (const [a,b,c] of faces)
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
  const pieces = new THREE.Group()
  pieces.add(mesh)
  endpoints.forEach(ring => {
    const curve = new THREE.CatmullRomCurve3(ring, true)
    const trim = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, .0026, 5, true), welt)
    trim.name = '包边'
    pieces.add(trim)
  })
  return pieces
}

function easeEnd(distance, radius) {
  return 1 - Math.sqrt(1 - clamp(1 - distance / radius) ** 2)
}

function cushion(back, side, leather, welt) {
  const w = back ? .624 : .595
  const seam = w / 3
  const extra = [.002, .006, .013, .023, .037].map(d => w - d)
  extra.push(...[-.023, -.01, -.004, 0, .004, .01, .023].map(d => seam + d))
  const xs = cuts(-w, w, 194, [...extra, ...extra.map(x => -x)])
  const cross = .18
  const angles = cuts(0, TAU, 86, back ? [-.088,-.038,-.014,0,.014,.038,.088].map(a => cross + a) : [])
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
    // Each stitched corner tensions a different patch of hide. The creases
    // spread out and die away before the centre of the adjacent panel.
    const hand = side * .87 + Math.sign(x) * 1.63
    const phase = side * 1.23 + Math.cos(21*x+side) + 2.1*y
    const pull = dx + (.10 * Math.sin(hand) + .22 * Math.sin(16*dx+hand)) * dy
    const u = pull / (.64 + 3.9 * Math.abs(dy))
    const fan = .0033 * Math.sin(133*u+phase) + .0017 * Math.cos(188*u-1.5*phase)
    const radiate = gauss(pull / (.058 + .52*Math.abs(dy))) * gauss(dy / .131)
    const fade = .58 + .42 * Math.sin(29*x + 3*y + side)
    const wrinkle = back ? face * (fan*radiate + .00081 * Math.sin(92*x + phase)*gauss(dy/.21)) :
      // Gather the lower lip in short groups instead of pleating the full seat.
      clamp(z) * gauss((y+.64)/.46) * (.24+.76*fade) *
        (.0036*Math.sin(143*x+phase+.63*Math.sin(42*x-3*y)) +
         .0019*Math.cos(207*x+side+.41*Math.sin(67*x+6*y)))
    const gather = gauss((edge-.031)/.056)*gauss((y+.04)/.68)*
      Math.sin(y*32+edge*77+side*2+Math.sin(17*y))
    const piping = back?0:gauss((z-.40)/.025)*clamp(2*y)
    const crease = back ? .003*gather*face : .0024*gather+.002*piping
    const groove = .008*seamX + .008*broad + .004*Math.cos(3*Math.PI*x/w+Math.PI)
    const ease = face * (1-end) * (.0024*Math.cos(17*x+2.6*y+side) +
      .0016*Math.sin(33*x+side+y+z))
    const indent = groove + .010*seamY + (.023+.003*Math.cos(hand))*tuck
      + crease + ease - wrinkle*(1-end)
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
  // Protect measured clearances as the two cushions settle differently.
  // Fit each elastic surface to the top of the seat/back and the forward
  // envelope, leaving its origin and edge stitching in the same frame.
  const mesh = skin(back ? '绗缝靠背' : '绗缝座垫', xs, angles, profile, leather, welt)
  mesh.position.set(side * (w + .003), back ? .6362 : .31456, back ? -.308 : .12025)
  const geom = mesh.children[0].geometry
  geom.computeBoundingBox()
  const {max} = geom.boundingBox
  mesh.scale.y = ((back ? .9 : .45) - mesh.position.y) / max.y
  if (!back) mesh.scale.z = (.50 - mesh.position.z) / max.z
  return mesh
}

function rolledArm(side, leather, welt) {
  // The inside leather rises from the seat and folds over the outside frame.
  const curve = new THREE.CatmullRomCurve3([
    [.127,.413], [.123,.478], [.095,.558], [.028,.604], [-.044,.620],
    [-.156,.609], [-.217,.564], [-.201,.528], [-.085,.503], [-.013,.497],
    [.015,.453], [.025,.372], [.026,.23], [.055,.202], [.093,.222], [.112,.298]
  ].map(([z, y]) => new THREE.Vector3(0, y, z)), true)
  const xs = cuts(-.43, .43, 106, [-.428,-.424,-.417,-.407,.407,.417,.424,.428,-.006,0,.006])
  const angles = range(69, j => j / 68 * TAU)
  const profile = (x,t) => {
    const { y, z } = curve.getPoint(t / TAU)
    const distance = .43 - Math.abs(x)
    const end = easeEnd(distance, .05)
    const tuck = gauss(x / .006)
    const fold = Math.sin(9 * t + side + 20 * x) * gauss(distance / .043)
    const scale = 1 - .15 * end - .045 * tuck + .054 * fold
    const ripple = (.0005 + .0029 * gauss(distance / .083)) * Math.cos(99 * x + 4 * t + side + 2 * Math.sin(33 * x + 3 * t))
    // Pleats around the outer roll turn onto the front panel.
    const turn = .006 * gauss((x-.43)/.053) * Math.sin(4*t+side) * gauss((y-.52)/.09)
    return [x+turn, .48 + (y - .48) * scale + ripple + .029*gauss((x+.19)/.35), z * scale + ripple,
      (.95 - .58 * tuck + .07 * fold) * (.64 + .36 * clamp((y - .35) * 6))]
  }
  const mesh = skin('翻卷扶手', xs, angles, profile, leather, welt, side, true)
  mesh.rotation.y = -Math.PI/2
  // Fit the outer roll to 1.50 m from centre without moving the inner
  // seam away from the seat. The leather overhangs the frame by 150 mm.
  const section = new THREE.Box3().setFromObject(mesh.children[0], true)
  const reach = side > 0 ? -section.min.z : section.max.z
  mesh.scale.set(1.046, (.670 - .20) / (section.max.y - .20), (.150 + .075) / reach)
  mesh.position.set(side * 1.275, .20 * (1 - mesh.scale.y), .024)
  return mesh
}

export function createSofa() {
  const group = new THREE.Group()
  group.name = '四人位油蜡皮沙发'
  const grain = leatherGrain()
  const leather = new THREE.MeshPhysicalMaterial({
    name:'油蜡牛皮',color:0x865942,map:grain,roughness:.336,vertexColors:true,
    clearcoat:.18,clearcoatRoughness:.245,envMapIntensity:.89
  })
  // A grazing highlight from the real balcony opening follows the leather
  // normals. The response depends on the viewer and the folds of each panel.
  leather.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 hideWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nhideWorld=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader='varying vec3 hideWorld;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
       #include <roughnessmap_fragment>
       roughnessFactor += (.72 - sampledDiffuseColor.r)*.22;
      `)
      .replace('#include <opaque_fragment>', `
      vec3 V=normalize(cameraPosition-hideWorld);
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 R=reflect(-V,N);
      vec2 hit=hideWorld.xy+R.xy*((hideWorld.z+3.874)/max(.05,-R.z));
      float spread = 1.45*roughnessFactor * max(1., (hideWorld.z+3.874));
      vec2 d = abs(hit-vec2(-.04,1.39))-vec2(1.38,1.06);
      vec2 lobe=1.-smoothstep(vec2(-spread),vec2(spread),d);
      float wax=.139+.305*pow(1.-saturate(dot(V,N)),3.);
      float visible=smoothstep(.07,.6,vColor.g);
      outgoingLight+=vec3(.88,.94,1.)*wax*lobe.x*lobe.y*smoothstep(.0,.58,-R.z)*visible;
      #include <opaque_fragment>`)
  }
  const welt = new THREE.MeshStandardMaterial({color: 0x4e2b1b, roughness: .39})
  const apron = new THREE.MeshStandardMaterial({color:0x805339, map:grain, roughness:.33})
  // The camera sees the top of the rails through narrow folds. Suppress
  // room-environment reflections where the seat physically covers the rail.
  apron.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
     #ifdef USE_COLOR
       outgoingLight *= .19+.81*smoothstep(.06,.39,vColor.g);
     #endif
     #include <opaque_fragment>`)
  }
  const metal = new THREE.MeshStandardMaterial({color: 0x303031, metalness: .41, roughness: .34})
  function part(name, material, w, h, d, radius, x, y, z) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, radius), material)
    if (material === apron) {
      const uv = mesh.geometry.attributes.uv
      for (let i=0; i<uv.count; ++i) uv.setXY(i, uv.getX(i)*6*Math.max(w,d), uv.getY(i)*6*h)
    }
    mesh.name = name
    mesh.position.set(x,y,z)
    group.add(mesh)
  }
  part('后框', welt, 2.44, .631, .096, .035, 0, .435, -.452)
  for (const s of [-1, 1]) {
    // Keep the piping as a sibling of the hide when material batches are built.
    for (const pieces of [cushion(true, s, leather, welt), cushion(false, s, leather, welt), rolledArm(s, leather, welt)])
      for (const piece of pieces.children.slice()) group.attach(piece)
    part('承托底框', apron, 1.303, .078, .931, .01, .656*s, .159, -.016)
    part('扶手外板', apron, .153, .390, .908, .022, 1.2735*s, .315, -.018)
    part('扶手立柱', metal, .048, .510, .048, .023, 1.326*s, .255, .45)
    part('外后脚', metal, .042, .156, .044, .008, 1.31*s, .078, -.423)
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
