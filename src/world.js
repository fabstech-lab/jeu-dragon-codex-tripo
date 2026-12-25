import * as T from 'three'
import { torch } from './models.js'
import { group, box, ball, lump, oval, cyl, rod, triangle, bake } from './shapes.js'

export function world(scene) {
  let seed = 762
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const stone = 0xc6bed0,
    pale = 0xf2e5d7,
    trim = 0x938ca8,
    tile = 0x38558e,
    scarlet = 0xe42537,
    gold = 0xffbb27
  const sky = new T.Mesh(
    new T.SphereGeometry(130, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
      void main(){ dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 dir;
      void main(){
        float h=smoothstep(-.088,.264,normalize(dir).y);
        gl_FragColor=vec4(mix(vec3(.69,.933,1.),vec3(.077,.498,.98),h),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  scene.add(sky)
  scene.fog = new T.FogExp2(0xade2ff, 0.013)
  const hemi = new T.HemisphereLight(0xfff6ff, 0xffdac9, 1.86)
  const sun = new T.DirectionalLight(0xffefd0, 2.24)
  sun.position.set(-11, 20, 9)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 21, bottom: -21, near: 1, far: 65 })
  sun.shadow.bias = -0.0003
  sun.shadow.normalBias = 0.023
  scene.add(hemi, sun)
  const far = group(scene),
    land = group(scene),
    castle = group(scene),
    plants = group(scene)
  for (let i = 0; i < 32; i++) {
    const x = i * 3.5 - 55,
      y = 6 + rand() * 11,
      z = -33 - rand() * 12,
      r = 4 + rand() * 9
    cyl(far, pick([0x7394bd, 0x668ac3, 0x70a7c7]), x, y / 2 - 3, z, 0, r, y + 6, 7)
    cyl(far, 0xf7fbff, x, y * 0.888, z, 0, r * 0.225, y * 0.224, 7)
    oval(far, 0x58999a, x, 0, z + 10, r, y * 0.488, r)
  }
  for (let i = 0; i < 16; i++) {
    const x = rand() * 90 - 45,
      y = 7 + rand() * 13,
      z = -23 - rand() * 16
    for (let j = 0; j < 5; j++)
      oval(far, 0xffffff, x + j * 1.68, y + rand() * 0.74, z, 2.34, 0.73 + rand() * 1.27, 1.73)
  }
  const background = bake(far)
  background.castShadow = background.receiveShadow = false

  // Grass, flagstone paths, and courtyard paving
  box(land, 0x85c744, 0, -0.55, 0, 45, 1.08, 32)
  const paving = [0xe9cd9f, 0xecd6ad, 0xe6c79c, 0xf1d6ac, 0xe6cea9]
  for (let j = -9; j <= 10; j++)
    for (let i = -11; i <= 11; i++) {
      const x = i * 1.157 + (j % 2) * 0.49,
        z = j * 1.056
      const radius = Math.hypot(x, z)
      if (radius < 3.36) continue
      const paved = Math.abs(x) < 1.86 || Math.abs(z) < 1.1 || (radius > 6.36 && radius < 7.72)
      if (paved || rand() < 0.05) {
        const size = paved ? 1 : 0.4 + rand() * 0.4
        box(land, pick(paving), x, 0, z, 1.122 * size, 0.084, 1.019 * size).rotation.y =
          (rand() - 0.5) * (paved ? 0.036 : 0.5)
      }
    }
  for (const [r, c, h] of [
    [3.71, 0xc0a482, 0.086],
    [3.57, 0xffe6b1, 0.096],
    [3.37, 0xcfaf88, 0.104],
    [3.22, 0xe9d0a6, 0.115],
    [2.67, 0xd4b68c, 0.119],
    [2.57, 0xf1dab1, 0.122],
  ])
    cyl(land, c, 0, 0, 0, r, r, h, 40)
  for (let i = 0; i < 8; i++) {
    const a = group(land)
    a.rotation.y = (i * Math.PI) / 4
    triangle(a, 0xd5ad7f, [-0.42, 0.063, 0.44], [0.42, 0.063, 0.44], [0, 0.063, i % 2 ? 1.52 : 2.34])
    box(a, 0xe5c597, 0, 0.063, 3, 0.04, 0.008, 0.42)
  }
  for (let i = 0; i < 470; i++) {
    const x = rand() * 28 - 14,
      z = rand() * 19 - 8
    if (Math.abs(x) < 2 || Math.abs(z) < 1.5 || Math.hypot(x, z) < 3.86) continue
    if (rand() < 0.74) {
      lump(
        land,
        pick([0xa3d955, 0x70b747, 0x78b645]),
        x,
        -0.011,
        z,
        0.1 + rand() * 0.42,
        0.038,
        rand() * 0.26 + 0.08,
      )
    } else {
      for (let j = -1; j <= 1; j++)
        cyl(
          land,
          pick([0x60ae38, 0xcadd3b, 0x72b33a]),
          x + j * 0.076,
          0.082,
          z,
          0,
          0.062,
          0.197 + rand() * 0.187,
          4,
        ).rotation.z = -j * 0.41
      if (rand() < 0.53)
        lump(land, pick([0xffdb29, 0xfffdf3, 0xff8261]), x, 0.228, z, 0.095, 0.104, 0.094)
    }
  }
  bake(land).castShadow = false

  function banner(p, x, y, z) {
    box(p, scarlet, x, y, z, 1.02, 1.88, 0.08)
    triangle(p, scarlet, [x - 0.51, y - 0.93, z], [x + 0.51, y - 0.93, z], [x, y - 1.42, z])
    for (const s of [-1, 1]) box(p, gold, x + 0.41 * s, y, z + 0.046, 0.035, 1.87, 0.02)
    box(p, gold, x, y - 0.02, z + 0.05, 0.447, 0.447, 0.041).rotation.z = 0.785
    box(p, scarlet, x, y - 0.02, z + 0.086, 0.22, 0.22, 0.041).rotation.z = 0.785
    rod(p, 0x6f4651, [x - 0.65, y + 0.95, z], [x + 0.65, y + 0.95, z], 0.05)
  }
  function wall(x, z, w, h, ang = 0) {
    const p = group(castle, x, 0, z)
    p.rotation.y = ang
    box(p, stone, 0, h / 2, 0, w, h, 1.14)
    box(p, trim, 0, 0.32, 0, w, 0.64, 1.42)
    box(p, trim, 0, h - 0.19, 0, w, 0.28, 1.34)
    box(p, pale, 0, h, 0, w, 0.18, 1.4)
    for (let i = 0.55; i < w; i += 1.36) {
      box(p, stone, i - w / 2, h + 0.43, 0, 0.76, 0.76, 1.13)
      box(p, pale, i - w / 2, h + 0.83, 0, 0.83, 0.14, 1.24)
    }
    for (let i = 0; i < w * 2.7; i++) {
      box(
        p,
        pick([0xb4abc0, 0xd8cddd, 0xa69fb6]),
        Math.round((rand() - 0.5) * (w - 1) * 2) * 0.5,
        0.87 + Math.floor(rand() * (h - 1.25) * 2) * 0.5,
        0.57,
        0.45 + rand() * 0.45,
        0.275,
        0.04,
      )
    }
  }
  function tower(x, z, r, h, roof = true) {
    const p = group(castle, x, 0, z)
    cyl(p, stone, 0, h * 0.5, 0, r, r, h, 12)
    cyl(p, trim, 0, 0.45, 0, r + 0.11, r + 0.24, 0.9)
    for (const y of [1, h * 0.58, h - 0.6, h - 0.38, h])
      cyl(p, y === h - 0.6 ? trim : pale, 0, y, 0, r + 0.156, r + 0.134, 0.18)
    for (let i = 0; i < 6; i++) {
      const a = group(p)
      a.rotation.y = (i * Math.PI) / 3
      box(a, 0x384364, 0, h - 1.53, r - 0.046, 0.296, 0.784, 0.1)
      box(a, pale, 0, h - 1.98, r, 0.44, 0.111, 0.16)
      if (!roof) box(a, pale, 0, h + 0.34, r - 0.13, 0.68, 0.77, 0.53)
      for (let j = 0; j < 6; j++) {
        const b = group(a)
        b.rotation.y = (j % 2) * 0.524
        box(b, pick([0xb1a6bd, 0xdacce0]), 0, rand() * (h - 1), r - 0.046, 0.43, 0.224, 0.1)
      }
    }
    if (!roof) return
    const high = r * 2
    for (let i = 0; i < 3; i++) {
      const base = r * (1.3 - i * 0.403)
      cyl(
        p,
        [tile, 0x4168ac, 0x5084bf][i],
        0,
        h + (high * (i + 0.5)) / 3,
        0,
        i === 2 ? 0 : base - r * 0.47,
        base,
        high / 3 + 0.046,
      )
      cyl(p, 0x294375, 0, h + (high * i) / 3, 0, base, base + 0.02, 0.11)
    }
    rod(p, 0x673c33, [0, h + high, 0], [0, h + high + 1.49, 0], 0.045)
    ball(p, gold, 0, h + high, 0, 0.148, 0.148, 0.148)
    ball(p, gold, 0, h + high + 1.48, 0, 0.09, 0.09, 0.09)
    const y = h + high + 1.37
    triangle(p, scarlet, [0, y, 0], [0, y - 0.8, 0], [1.68, y - 0.25, -0.28])
    banner(p, 0, h * 0.54 - 0.89, r + 0.044)
  }
  wall(-4.3, -10.65, 22.4, 3.8)
  wall(-14, -1, 19, 3.46, Math.PI / 2)
  tower(-12.72, -6.8, 1.64, 5.18)
  tower(-7.54, -10.1, 1.61, 5.93)
  tower(4.4, -10.5, 1.45, 4.62, false)
  tower(-6.07, -14.5, 1.26, 5.65, false)
  tower(-14, 3, 1.51, 4.96, false)
  tower(14, 3, 1.52, 4.51, false)
  for (const x of [-10.03, -4.78, 1.86]) banner(castle, x, 2.76, -9.96)
  const entry = group(castle, -1.6, 0, -9.94)
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.24
    const h = 1.81 + Math.sqrt(1.59 ** 2 - x * x)
    box(entry, i % 2 ? 0x945134 : 0x834632, x, h / 2, 0, 0.23, h, 0.195)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) box(entry, pale, s * 1.76, 0.24 + i * 0.48, 0, 0.41, 0.46, 0.54)
    for (let i = 0; i < 2; i++) box(entry, 0x453046, s * 0.81, 0.61 + i * 1.05, 0.145, 1.41, 0.148, 0.07)
  }
  for (let i = 0; i < 13; i++) {
    const a = ((i + 0.5) * Math.PI) / 13
    box(
      entry,
      i === 6 ? 0xffdea6 : pale,
      1.75 * Math.cos(a),
      1.85 + 1.75 * Math.sin(a),
      0,
      0.44,
      0.4,
      0.55,
    ).rotation.z = a
  }
  // Keep the braziers outside the playable courtyard and bake only their bases.
  const torches = []
  for (const s of [-1, 1]) {
    for (const [x, z] of [[-1.6 + s * 2.56, -7.84], [s * 10.96, 4.12]]) {
      cyl(castle, trim, x, 0.1, z, 0.4, 0.5, 0.2, 8)
      cyl(castle, stone, x, 0.4, z, 0.31, 0.36, 0.44, 8)
      cyl(castle, pale, x, 0.65, z, 0.4, 0.4, 0.14, 8)
      torches.push(torch(scene, x, 1.57, z, 1.78, torches.length * 1.7))
    }
  }
  bake(castle)
  function pine(x, y, z, h) {
    const p = group(plants, x, y, z)
    cyl(p, 0x65443f, 0, 0.21 * h, 0, 0.044 * h, 0.07 * h, 0.41 * h, 7)
    for (let i = 0; i < 3; i++) {
      cyl(
        p,
        [0x12675b, 0x209160, 0x59b949][i],
        0,
        h * (0.41 + 0.183 * i),
        0,
        0,
        h * (0.257 - 0.044 * i),
        0.47 * h,
        8,
      )
    }
  }
  for (let i = 0; i < 34; i++) {
    const x = 5.8 + rand() * 12,
      z = -14 + rand() * 5.4,
      h = 5.71 + rand() * 3
    const mid = x > 7 && x < 11
    cyl(plants, pick([0x707a95, 0x8489a3, 0x536782]), x, h / 2, z, 1.23, 1.86, h, 7)
    cyl(plants, 0x79ba48, x, h, z, 1.26, 1.27, 0.34, 7)
    if (!mid && rand() < 0.52) pine(x, h, z, 2 + rand() * 3)
  }
  for (const [x, z, h] of [
    [5.94, -7, 4.56],
    [6.62, -6.32, 2.84],
    [12.35, -6.64, 5.54],
    [13.46, -5.24, 4.36],
    [14.5, -8.8, 6.1],
    [-11.53, -3.93, 4.51],
    [-10.19, -4.9, 3.21],
    [-6.31, -7.76, 3.46],
    [-5.31, -8.21, 2.53],
    [-13.65, 0.43, 4.84],
    [13.4, 1.03, 4.64],
    [-10.53, 7.99, 4.5],
    [10.61, 8.19, 3.96],
  ])
    pine(x, 0, z, h)
  for (let i = 0; i < 100; i++) {
    const x = rand() * 30 - 15,
      z = rand() * 19 - 9
    if (Math.abs(x) < 11.57 && z > -7.68 && z < 8) continue
    if (Math.abs(x) < 2.78) continue
    const r = 0.45 + rand() * 0.71
    lump(plants, pick([0x439b44, 0x6ab933, 0x2d8448, 0x8fca39]), x, r * 0.24, z, r, r * 0.79, r)
  }
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2
    const x = 10.14 + Math.cos(a) * 4.41,
      z = -6.98 + Math.sin(a) * 3.11
    const r = 0.53 + rand() * 0.52
    lump(plants, pick([0x8493a0, 0x728199, 0xa5adbc]), x, 0.14, z, r, r * 0.68, r)
  }
  cyl(plants, 0x21c8e8, 10.14, 0.043, -6.98, 4.4, 4.43, 0.14, 48).scale.z = 3.12
  for (let i = 0; i < 12; i++) {
    const x = 7.65 + i * 0.31,
      y = 7.87 + 0.09 * Math.sin(i),
      z = -6.95 - rand() * 0.32
    const color = pick([0x36cdf9, 0x53e7ff, 0x299cf6, 0x96edff])
    box(plants, color, x, y / 2, z, 0.36, y, 0.66)
    box(plants, color, x, y - 0.32, z - 0.86, 0.354, 0.72, 1.68)
    oval(plants, 0xbaffff, x, y - 0.16, z, 0.233, 0.266, 0.348)
  }
  bake(plants)
  // The foam and falling streaks each need just one draw call.
  const material = new T.MeshLambertMaterial()
  const foam = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), material, 47)
  const water = new T.InstancedMesh(new T.BoxGeometry(), material, foam.count)
  for (const batch of [foam, water]) {
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batch.receiveShadow = true
    batch.frustumCulled = false
    scene.add(batch)
  }
  const matrix = new T.Matrix4()
  for (let i = 0; i < foam.count; i++) {
    foam.setColorAt(i, new T.Color(i % 2 ? 0xf9ffff : 0xc2f8ff))
    matrix.makeScale(0.48, 0.51, 0.51).setPosition(7.21 + rand() * 4.55, 0, -6.17 + rand() * 1.37)
    foam.setMatrixAt(i, matrix)
    const x = 7.58 + rand() * 3.56
    water.setColorAt(i, new T.Color(0xd0ffff))
    matrix.makeScale(0.024 + rand() * 0.095, 0.34 + rand() * 1.16, 0.038).setPosition(x, 0, -6.56)
    water.setMatrixAt(i, matrix)
  }
  return (time) => {
    for (const flicker of torches) flicker(time)
    for (let i = 0; i < foam.count; i++) {
      // Only the Y translation in each instance matrix changes.
      const y = i * 16 + 13
      foam.instanceMatrix.array[y] = 0.43 + Math.sin(time * 5 + i) * 0.224
      water.instanceMatrix.array[y] = 7.4 - ((time * 6.5 + i * 1.345) % 7.22)
    }
    foam.instanceMatrix.needsUpdate = water.instanceMatrix.needsUpdate = true
  }
}
