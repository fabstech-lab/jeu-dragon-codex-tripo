import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { loader } from './braise.js'
import { group, box, ball, oval, lump, cyl, rod, triangle, bake, glow } from './shapes.js'

const sides = [-1, 1]
const orange = 0xff6224,
  peach = 0xff902b,
  dark = 0x2d1729,
  red = 0xc33421,
  gold = 0xffba24,
  cream = 0xffe399
function wing(p, s) {
  const joint = group(p, s * 0.43, 0.24, -0.26)
  const tip = [1.29, 1.08, -0.24],
    base = [0, 0, 0]
  const points = [
    base,
    [0.34, 0.74, -0.08],
    tip,
    [1.72, 0.18, -0.21],
    [1.27, 0.26, -0.2],
    [1.05, -0.2, -0.25],
    [0.65, 0.01, -0.15],
    [0.48, -0.41, -0.14],
    [0, -0.32, 0],
  ]
  for (let i = 4; i < points.length; i++)
    triangle(joint, i % 2 ? 0xef4022 : 0xff6227, tip, points[i], points[i - 1])
  triangle(joint, 0xf0461d, base, points[1], tip)
  triangle(joint, 0xf0461d, base, tip, points.at(-1))
  for (let i = 0; i < 2; i++)
    rod(joint, orange, points[i], points[i + 1], 0.11 - i * 0.02, 0.09 - i * 0.025)
  for (let i = 3; i < points.length; i += 2) rod(joint, red, tip, points[i], 0.065, 0.024)
  rod(joint, cream, tip, [1.44, 1.28, -0.24], 0.095, 0)
  bake(joint)
  joint.scale.x = s
  return joint
}

export function dragon(parent) {
  const root = group(parent),
    body = group(root)
  ball(body, orange, 0, -0.11, 0, 0.65, 0.76, 0.72)
  ball(body, cream, 0, -0.16, 0.33, 0.51, 0.63, 0.48)
  for (const s of sides) {
    ball(body, orange, s * 0.49, -0.57, 0.14, 0.27, 0.34, 0.36)
    ball(body, peach, s * 0.5, -0.78, 0.31, 0.26, 0.18, 0.33)
    for (let i = -1; i <= 1; i++)
      rod(
        body,
        cream,
        [s * 0.5 + i * 0.12, -0.79, 0.49],
        [s * 0.5 + i * 0.14, -0.84, 0.7 - Math.abs(i) * 0.055],
        0.07,
        0,
      )
    const arm = group(body, s * 0.48, 0.01, 0.46)
    arm.rotation.z = s * 0.48
    ball(arm, orange, 0, -0.13, 0, 0.175, 0.34, 0.18)
    ball(arm, peach, 0, -0.36, 0.06, 0.19, 0.175, 0.19)
    for (let i = -1; i <= 1; i++)
      rod(arm, cream, [i * 0.1, -0.41, 0.15], [i * 0.12, -0.53, 0.22], 0.05, 0)
  }
  bake(body)
  const head = group(root, 0, 0.64, 0.42),
    face = group(head)
  ball(face, orange, 0, 0.06, 0, 0.9, 0.82, 0.8)
  for (const s of sides) {
    // Swept horns, ears and cheek fins
    rod(face, gold, [s * 0.5, 0.57, -0.19], [s * 0.68, 0.95, -0.31], 0.21, 0.135)
    rod(face, cream, [s * 0.68, 0.95, -0.31], [s * 0.72, 1.25, -0.61], 0.139, 0)
    rod(face, red, [s * 0.72, 0.24, -0.22], [s * 1.16, 0.53, -0.42], 0.24, 0.014)
    rod(face, orange, [s * 0.69, -0.04, -0.22], [s * 1.07, -0.09, -0.46], 0.2, 0)
    const eye = group(face, s * 0.431, 0.102, 0.61)
    eye.rotation.y = s * 0.44
    ball(eye, 0xfff5d9, 0, 0, 0, 0.259, 0.329, 0.135)
    ball(eye, 0x522036, -s * 0.008, 0.005, 0.052, 0.23, 0.309, 0.137)
    ball(eye, 0xff9919, -s * 0.01, -0.035, 0.069, 0.209, 0.266, 0.137)
    ball(eye, 0x211727, -s * 0.018, 0.028, 0.09, 0.19, 0.256, 0.142)
    ball(eye, 0xffffff, -0.072, 0.141, 0.217, 0.071, 0.075, 0.025)
    ball(eye, 0xffffff, 0.07, -0.052, 0.224, 0.029, 0.03, 0.014)
    ball(face, 0xff4728, s * 0.654, -0.19, 0.51, 0.147, 0.079, 0.084)
    for (let k = 0; k < 3; k++)
      ball(face, gold, s * (0.743 + 0.058 * k), 0.28 - 0.12 * k, 0.375 - 0.05 * k, 0.053, 0.055, 0.051)
  }
  for (let i = 0; i < 4; i++) {
    rod(
      face,
      red,
      [0, 0.77 - i * i * 0.063, 0.16 - i * 0.284],
      [0, 1.083 - i * i * 0.067, -0.12 - i * 0.309],
      0.16,
      0.015,
    )
  }
  ball(face, dark, 0, -0.251, 0.777, 0.474, 0.161, 0.385)
  ball(face, 0xff5353, 0, -0.32, 0.876, 0.31, 0.092, 0.259)
  ball(face, cream, 0, -0.35, 0.756, 0.466, 0.158, 0.385)
  ball(face, peach, 0, -0.151, 0.868, 0.526, 0.25, 0.396)
  for (const s of sides) {
    ball(face, 0x812d22, s * 0.196, -0.04, 1.182, 0.058, 0.048, 0.045)
    rod(face, 0xfffbea, [s * 0.33, -0.28, 1.055], [s * 0.318, -0.427, 1.08], 0.057, 0)
  }
  bake(face)
  const wings = sides.map((s) => wing(root, s))
  const tail = group(root, 0, -0.36, -0.35)
  const curve = [
    [0, 0, 0],
    [0.26, -0.24, -0.54],
    [0.74, -0.33, -0.97],
    [1.17, -0.16, -1.23],
    [1.41, 0.16, -1.26],
  ]
  curve.forEach((v, i) => {
    const r = 0.31 - 0.054 * i
    ball(tail, orange, ...v, r, r, r)
    if (i) {
      rod(tail, orange, curve[i - 1], v, r + 0.054, r)
      rod(tail, red, v, [v[0] + 0.064, v[1] + r + 0.16, v[2] - 0.14], 0.13, 0)
    }
  })
  oval(tail, 0xff4213, 1.48, 0.29, -1.27, 0.212, 0.31, 0.207)
  rod(tail, 0xff5d0e, [1.48, 0.38, -1.27], [1.66, 0.82, -1.29], 0.2, 0)
  oval(tail, gold, 1.51, 0.35, -1.1, 0.139, 0.24, 0.079)
  bake(tail)
  return {
    root,
    animate(t, flying) {
      wings.forEach(
        (w, i) => (w.rotation.z = sides[i] * (0.14 + Math.sin(t * (flying ? 9 : 4.7)) * 0.39)),
      )
      head.rotation.z = 0.049 * Math.sin(t * 2)
      head.rotation.y = flying ? 0 : -0.052 + 0.075 * Math.sin(t * 1.5)
      tail.rotation.y = Math.sin(t * 3) * 0.25
      tail.rotation.x = Math.cos(t * 3) * 0.16
    },
  }
}

function simpleKnight(parent) {
  const root = group(parent),
    armor = group(root)
  const blue = 0x3c517c,
    steel = 0x94acca,
    silver = 0xd6e5f6,
    crimson = 0xdd2334
  cyl(armor, blue, 0, 0.68, 0, 0.37, 0.45, 0.65)
  cyl(armor, steel, 0, 0.86, 0, 0.41, 0.33, 0.39)
  cyl(armor, 0x603837, 0, 0.58, 0, 0.391, 0.408, 0.13)
  box(armor, gold, 0, 0.58, 0.406, 0.19, 0.14, 0.06)
  for (const s of sides) {
    oval(armor, silver, s * 0.425, 0.93, 0, 0.23, 0.22, 0.26)
    ball(armor, blue, s * 0.53, 0.72, 0.16, 0.148, 0.257, 0.16)
    ball(armor, 0x432948, s * 0.56, 0.65, 0.3, 0.144, 0.146, 0.15)
  }
  cyl(armor, crimson, 0, 1.09, 0, 0.42, 0.421, 0.16)
  cyl(armor, steel, 0, 1.39, 0, 0.468, 0.48, 0.54)
  ball(armor, silver, 0, 1.62, 0, 0.472, 0.365, 0.472)
  cyl(armor, blue, 0, 1.64, 0, 0.514, 0.518, 0.1)
  cyl(armor, silver, 0, 1.675, 0, 0.534, 0.534, 0.065)
  box(armor, 0x18213b, 0, 1.49, 0.422, 0.683, 0.174, 0.133)
  box(armor, silver, 0, 1.46, 0.501, 0.09, 0.355, 0.069)
  for (const s of sides) {
    box(armor, 0xffd05e, s * 0.145, 1.493, 0.49, 0.063, 0.078, 0.016)
    for (let i = 1; i <= 3; i++)
      box(armor, blue, s * 0.085 * i, 1.283, 0.487 - i * i * 0.007, 0.04, 0.144, 0.047)
    ball(armor, gold, s * 0.464, 1.52, 0, 0.05, 0.074, 0.074)
  }
  cyl(armor, gold, 0, 1.984, 0, 0.094, 0.116, 0.16)
  oval(armor, crimson, 0, 2.117, -0.131, 0.135, 0.185, 0.273)
  oval(armor, 0xb61436, 0, 2.015, -0.36, 0.112, 0.228, 0.147)
  // Sword and shield
  const sword = group(armor, -0.566, 0.7, 0.343)
  sword.rotation.z = 0.28
  box(sword, 0x743c2e, 0, 0.038, 0, 0.085, 0.527, 0.085)
  box(sword, gold, 0, 0.27, 0, 0.435, 0.094, 0.137)
  box(sword, silver, 0, 0.796, 0, 0.161, 1.012, 0.067)
  box(sword, steel, 0.052, 0.796, 0.036, 0.067, 1.012, 0.01)
  rod(sword, silver, [0, 1.293, 0], [0, 1.54, 0], 0.111, 0, 4)
  const shield = group(armor, 0.474, 0.736, 0.469)
  shield.rotation.y = 0.33
  for (const [r, c, z] of [
    [0.45, gold, 0],
    [0.385, crimson, 0.049],
  ]) {
    cyl(shield, c, 0, 0, z, r, r, 0.105, 8).rotation.x = Math.PI / 2
  }
  box(shield, gold, 0, 0, 0.117, 0.242, 0.242, 0.04).rotation.z = Math.PI / 4
  bake(armor)
  const legs = sides.map((s) => {
    const foot = group(root, s * 0.2, 0.45, 0)
    box(foot, blue, 0, -0.155, 0, 0.235, 0.367, 0.247)
    box(foot, 0x392c42, 0, -0.315, 0.026, 0.267, 0.211, 0.366)
    bake(foot)
    return foot
  })
  return {
    root,
    animate(t, run) {
      const stride = Math.sin(t * 12) * (run ? 0.62 : 0)
      legs[0].rotation.x = stride
      legs[1].rotation.x = -stride
      armor.position.y = run ? 0.085 * Math.abs(stride) : 0.024 * Math.sin(t * 3)
      armor.rotation.z = 0.07 * stride
    },
  }
}

// Decode each asset once. Keep the procedural stand-ins if a file is unavailable.
function loadModel(name) {
  return loader.loadAsync('./models/' + name + '.glb').catch((error) => {
    console.error('Chargement impossible', name, error)
    return null
  })
}
const knightModel = loadModel('knight-game')
const crystalModel = loadModel('crystal-blue')
const torchModel = loadModel('torch')

export function knight(parent, index) {
  const root = group(parent)
  let fallback = simpleKnight(root)
  let mixer, walk, hurt, active
  knightModel.then((asset) => {
    if (!asset) return
    // Share geometry and textures, but never bones or playback state.
    const model = clone(asset.scene)
    model.rotation.y = -Math.PI / 2
    model.scale.setScalar(2.3)
    model.traverse((obj) => {
      if (!obj.isSkinnedMesh) return
      obj.castShadow = true
      obj.frustumCulled = false
    })
    mixer = new T.AnimationMixer(model)
    walk = mixer.clipAction(T.AnimationClip.findByName(asset.animations, 'walk'))
    hurt = mixer.clipAction(T.AnimationClip.findByName(asset.animations, 'hurt'))
    hurt.setLoop(T.LoopOnce, 1)
    hurt.clampWhenFinished = true
    root.remove(fallback.root)
    fallback.root.traverse((obj) => {
      if (obj.isMesh) obj.geometry.dispose()
    })
    fallback = null
    root.add(model)
  })
  return {
    root,
    hurtLeft: 0,
    hit() {
      this.hurtLeft = hurt?.getClip().duration ?? 0.5
    },
    animate(t, playing, dt) {
      if (!mixer) {
        fallback.root.rotation.x = -0.32 * Math.sin(this.hurtLeft * Math.PI * 2)
        return fallback.animate(t, playing && !this.hurtLeft)
      }
      if (!playing) return
      const next = this.hurtLeft > 0 ? hurt : walk
      if (active !== next) {
        active?.stop()
        active = next.reset().play()
        if (active === walk) walk.time = (index * 0.27) % walk.getClip().duration
      }
      if (active === hurt) {
        // Physics can take several steps per frame. Sample the exact impact age.
        hurt.time = hurt.getClip().duration - this.hurtLeft
        mixer.update(0)
      } else {
        walk.timeScale = this.speed / 1.8
        mixer.update(dt)
      }
    },
  }
}

export function crystal(parent) {
  const root = group(parent),
    gem = group(root)
  const ring = (i, y, r) => [r * Math.cos((i * Math.PI) / 3), y, r * Math.sin((i * Math.PI) / 3)]
  for (let i = 0; i < 6; i++) {
    const a = ring(i, 0.24, 0.32),
      b = ring(i + 1, 0.24, 0.32),
      c = ring(i, -0.18, 0.27),
      d = ring(i + 1, -0.18, 0.27)
    triangle(gem, i % 2 ? 0x87ffff : 0xbfffff, a, b, [0, 0.62, 0])
    triangle(gem, i % 2 ? 0x15cfff : 0x008cff, a, b, c)
    triangle(gem, i % 2 ? 0x048bff : 0x095bff, c, d, b)
    triangle(gem, i % 2 ? 0x1253fe : 0x103ae2, c, d, [0, -0.62, 0])
  }
  const geo = bake(gem)
  geo.material = new T.MeshBasicMaterial({ vertexColors: true })
  geo.castShadow = false
  crystalModel.then((asset) => {
    if (!asset) return
    const model = asset.scene.clone()
    model.scale.setScalar(1.24)
    gem.remove(geo)
    geo.geometry.dispose()
    geo.material.dispose()
    gem.add(model)
  })
  glow(root, 0x12caff, 0, 0, 0, 1.79, 0.56)
  const star = group(root, 0.31, 0.36, 0.15)
  const white = new T.MeshBasicMaterial({ color: 0xffffff })
  for (const r of [0, Math.PI / 2]) lump(star, white, 0, 0, 0, 0.034, 0.19, 0.034).rotation.z = r
  return {
    root,
    animate(t) {
      gem.rotation.y = t * 1.66
      star.scale.setScalar(0.68 + 0.43 * Math.sin(t * 4.5))
      root.rotation.z = 0.116 * Math.sin(t * 1.91)
    },
  }
}

export function torch(parent, x, y, z, height, phase) {
  const root = group(parent, x, y, z)
  root.scale.setScalar(height)
  const light = glow(root, 0xff8a21, 0, 0.24, 0, 1.15)
  root.visible = false
  torchModel.then((asset) => {
    if (!asset) return
    const model = asset.scene.clone()
    model.rotation.y = -Math.PI / 2
    root.add(model)
    root.visible = true
  })
  return (time) => {
    light.material.opacity = 0.62 + 0.09 * Math.sin(time * 9 + phase) + 0.05 * Math.sin(time * 17 + phase)
  }
}
