// Rebuild the game GLB from the unmodified Tripo biped. Coordinates and
// segmentation thresholds are specific to Braise P2, with Y up and +X forward.
import fs from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Vector3, Quaternion, Matrix4, Euler, MathUtils } from 'three'

const input = fs.readFileSync('public/models/braise-rig.glb')
const end = 20 + input.readUInt32LE(12)
const doc = JSON.parse(input.toString('utf8', 20, end))
// The texture bytes are preserved verbatim. Only geometry and bones need decoding.
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 })
const { scene } = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(input.buffer.slice(input.byteOffset, input.byteOffset + input.length), '')
scene.updateMatrixWorld(true)
let mesh
scene.traverse((node) => {
  if (node.isSkinnedMesh) mesh = node
})
const { bones, boneInverses } = mesh.skeleton
const skin = doc.skins[0]
const geom = mesh.geometry
const count = geom.attributes.position.count
if (count !== 14473 || bones.length !== 78) throw Error('Expected the original Braise P2 rig')
const ids = new Map(bones.map((b, i) => [b.name, i]))
const world = new Map(bones.map((b) => [b.name, b.matrixWorld.clone()]))
const bind = new Map(bones.map((b) => [b.name, b.quaternion.clone()]))
const node = (name) => skin.joints[ids.get(name)]
function joint(name, parent, x, y, z) {
  const base = new Matrix4().makeTranslation(x, y, z)
  const local = world.get(parent).clone().invert().multiply(base)
  const pos = new Vector3(),
    q = new Quaternion()
  local.decompose(pos, q, new Vector3())
  const n = doc.nodes.push({ name, translation: pos.toArray(), rotation: q.toArray() }) - 1
  ;(doc.nodes[node(parent)].children ??= []).push(n)
  ids.set(name, skin.joints.length)
  skin.joints.push(n)
  boneInverses.push(base.clone().invert())
  world.set(name, base)
  bind.set(name, q)
}
const sides = [
  ['L', -1],
  ['R', 1],
]
for (const [s, sign] of sides) {
  joint(s + 'Wing', 'Spine02', -0.045 + sign * 0.033, 0.498, sign * 0.105)
  joint(s + 'Fan', s + 'Wing', -0.025 + sign * 0.055, 0.604, sign * 0.277)
}
joint('Tail', 'Pelvis', -0.15, 0.235, -0.1)
joint('TailTip', 'Tail', -0.137, 0.146, -0.283)
joint('Jaw', 'Head', 0.112, 0.607, -0.041)
joint('Muzzle', 'Head', 0.223, 0.617, -0.085)

// Weld coincident UV seams only for flood filling. Hands and wing membranes
// overlap in projection but are separate beyond the shoulders.
const vertices = new Map()
const points = Array.from({ length: count }, (_, i) => {
  const p = new Vector3().fromBufferAttribute(geom.attributes.position, i)
  const key = p
    .toArray()
    .map((x) => Math.round(x * 1e4))
    .join(',')
  if (!vertices.has(key)) vertices.set(key, { p, adjacent: new Set() })
  return vertices.get(key)
})
for (let i = 0; i < geom.index.count; i += 3) {
  const tri = Array.from(geom.index.array.slice(i, i + 3), (id) => points[id])
  for (const a of tri) for (const b of tri) if (a !== b) a.adjacent.add(b)
}
function region(seed, test) {
  const visited = new Set()
  const stack = [points.reduce((best, v) => (v.p.distanceTo(seed) < best.p.distanceTo(seed) ? v : best))]
  while (stack.length) {
    const v = stack.pop()
    if (visited.has(v) || !test(v.p)) continue
    visited.add(v)
    stack.push(...v.adjacent)
  }
  return visited
}
for (const [s, sign] of sides) {
  const wing = region(new Vector3(0, 0.55, 0.49 * sign), (p) => p.z * sign > 0.115 && p.y > 0.362)
  if (wing.size < 390 || wing.size > 500) throw Error('Wing segmentation failed')
  for (const v of wing) v.wing = s
}
const tail = region(
  new Vector3(-0.14, 0.12, -0.29),
  (p) => p.y < 0.376 && (p.x < -0.055 || p.z < -0.218),
)
const smooth = MathUtils.smoothstep
const indices = new Uint8Array(count * 4),
  weights = new Uint8Array(count * 4)
for (const [i, v] of points.entries()) {
  const { x, y, z } = v.p
  const d = Math.abs(z)
  let pairs = []
  function blend(name, t) {
    if (t <= 0) return
    pairs = pairs.map(([id, w]) => [id, w * (1 - t)])
    pairs.push([ids.get(name), t])
  }
  for (let k = 0; k < 4; k++)
    pairs.push([
      geom.attributes.skinIndex.getComponent(i, k),
      geom.attributes.skinWeight.getComponent(i, k),
    ])
  if (v.wing) {
    blend('Spine02', smooth(d, 0.115, 0.16))
    blend(v.wing + 'Wing', smooth(d, 0.115, 0.19))
    blend(v.wing + 'Fan', smooth(d, 0.21, 0.35))
  } else if (tail.has(v)) {
    blend('Pelvis', smooth(-x, 0.055, 0.135))
    blend('Tail', smooth(-z, 0.128, 0.26))
    blend('TailTip', smooth(-z, 0.238, 0.38))
  } else if (y > 0.525) {
    blend('Head', smooth(y, 0.525, 0.605))
    const lower = 1 - smooth(y, 0.59, 0.63)
    blend(
      'Jaw',
      lower * smooth(x, 0.118, 0.176) * smooth(y, 0.529, 0.556) * (1 - smooth(d, 0.115, 0.15)),
    )
  }
  if (y > 0.305 && y < 0.53 && !v.wing && d > 0.14 && x > -0.043) {
    // Keep claws attached to their forearm when the biped closes its hand.
    blend((z < 0 ? 'L' : 'R') + '_Forearm', smooth(d, 0.14, 0.208) * smooth(y, 0.305, 0.34))
  }
  v.weights = new Map()
  for (const [id, w] of pairs) if (w > 0) v.weights.set(id, (v.weights.get(id) ?? 0) + w)
}
// Feather seams along surface edges without bleeding across separate limbs.
for (let pass = 0; pass < 4; pass++) {
  for (const v of vertices.values()) {
    const next = new Map()
    const mix = (neighbor, amount) => {
      for (const [id, w] of neighbor.weights) next.set(id, (next.get(id) ?? 0) + w * amount)
    }
    const factor = v.p.y > 0.54 ? 0.12 : 0.46
    mix(v, 1 - factor)
    for (const n of v.adjacent) mix(n, factor / v.adjacent.size)
    v.next = next
  }
  for (const v of vertices.values()) v.weights = v.next
}
for (const [i, v] of points.entries()) {
  const pairs = [...v.weights].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const total = pairs.reduce((s, p) => s + p[1], 0)
  let rest = 255
  for (let k = pairs.length - 1; k >= 0; k--) {
    indices[i * 4 + k] = pairs[k][0]
    weights[i * 4 + k] = k ? Math.round((pairs[k][1] * 255) / total) : rest
    if (!weights[i * 4 + k]) indices[i * 4 + k] = 0
    rest -= weights[i * 4 + k]
  }
}

// Keep the original meshopt geometry, normals, UVs and JPEG. Append only
// new skin attributes, inverse bind matrices and animation curves.
const chunks = [input.subarray(end + 8)]
function accessor(data, type, extra = {}, target) {
  const buffer = doc.buffers[0]
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
  const bufferView =
    doc.bufferViews.push({
      buffer: 0,
      byteOffset: buffer.byteLength,
      byteLength: bytes.length,
      target,
    }) - 1
  chunks.push(bytes)
  buffer.byteLength += bytes.length
  const size = { VEC3: 3, VEC4: 4, SCALAR: 1, MAT4: 16 }[type]
  return (
    doc.accessors.push({
      bufferView,
      type,
      count: data.length / size,
      componentType: data instanceof Uint8Array ? 5121 : 5126,
      ...extra,
    }) - 1
  )
}
const attr = doc.meshes[0].primitives[0].attributes
attr.JOINTS_0 = accessor(indices, 'VEC4', {}, 34962)
attr.WEIGHTS_0 = accessor(weights, 'VEC4', { normalized: true }, 34962)
skin.inverseBindMatrices = accessor(new Float32Array(boneInverses.flatMap((m) => m.toArray())), 'MAT4')
// The exported Armature is an identity group. Give the skinned mesh and
// skeleton separate scene roots so engine transforms are unambiguous.
const armature = doc.nodes[doc.scenes[0].nodes[0]]
const meshIndex = armature.children.find((i) => doc.nodes[i].skin === 0)
armature.children = armature.children.filter((i) => i !== meshIndex)
doc.scenes[0].nodes.push(meshIndex)
doc.animations = []
function clip(name, duration, frameCount, pose) {
  const channels = [],
    samplers = []
  const frames = Array.from({ length: frameCount + 1 }, (_, i) => pose(i / frameCount))
  const input = accessor(
    Float32Array.from(frames, (_, i) => (i * duration) / frameCount),
    'SCALAR',
    { min: [0], max: [duration] },
  )
  for (const key of Object.keys(frames[0])) {
    const translation = key === 'Lift'
    const bone = translation ? 'BoneRoot' : key
    const basis = new Quaternion().setFromRotationMatrix(world.get(bone)).normalize()
    const values = frames.flatMap((frame) => {
      if (translation)
        return doc.nodes[node(bone)].translation.map((v, i) => (i === 1 ? v + frame[key] : v))
      // Express offsets in bind-pose world axes, then inherit parent motion.
      const q = new Quaternion().setFromEuler(new Euler(...frame[key], 'YXZ'))
      return bind
        .get(bone)
        .clone()
        .multiply(basis.clone().invert())
        .multiply(q)
        .multiply(basis)
        .normalize()
        .toArray()
    })
    const output = accessor(new Float32Array(values), translation ? 'VEC3' : 'VEC4')
    const sampler = samplers.push({ input, output, interpolation: 'LINEAR' }) - 1
    channels.push({
      sampler,
      target: { node: node(bone), path: translation ? 'translation' : 'rotation' },
    })
  }
  doc.animations.push({ name, channels, samplers })
}
const { sin, cos, PI } = Math
clip('Attente', 4, 120, (t) => {
  const a = 2 * PI * t,
    breath = sin(2 * a)
  const pose = {
    Spine01: [-0.018 * sin(a), 0.035 * sin(a), 0.034 * breath],
    NeckTwist01: [0, 0.055 * sin(a - 0.55), 0.024 * sin(2 * a - 0.4)],
    Head: [0.07 * sin(a + 0.45), 0.16 * sin(a - 0.92) - 0.1, 0.035 * sin(2 * a - 1)],
    Tail: [0.095 * sin(a), 0.1 * cos(a), 0],
    TailTip: [0.15 * sin(a - 0.8), 0.13 * cos(a - 0.8), 0],
    Jaw: [0, 0, -0.045 * (1 + sin(2 * a - 0.6))],
  }
  for (const [s, k] of sides) {
    pose[s + 'Wing'] = [k * (0.09 + 0.055 * sin(2 * a - 0.3)), -k * (0.24 + 0.06 * sin(a)), 0]
    pose[s + 'Fan'] = [k * 0.067 * sin(2 * a - 1), -k * 0.12, 0]
    pose[s + '_Upperarm'] = [k * (0.09 + 0.05 * breath), k * 0.08, 0]
  }
  return pose
})
clip('Vol', 1, 60, (t) => {
  const a = 4 * PI * t,
    beat = sin(a)
  const pose = {
    Lift: -0.029 * sin(a - 0.85),
    Spine01: [0, 0, -0.21 + 0.047 * cos(a)],
    NeckTwist01: [0, -0.1, 0.14 - 0.032 * cos(a - 0.32)],
    Head: [0.025 * sin(a / 2), -0.23, -0.025 * cos(a - 0.45)],
    Tail: [0.16 * sin(a - 0.95), 0.11 * sin(a / 2), 0],
    TailTip: [0.19 * sin(a - 1.6), 0.14 * sin(a / 2 - 0.65), 0],
  }
  for (const [s, k] of sides) {
    pose[s + 'Wing'] = [-k * (0.46 * beat - 0.13), -k * (0.42 + 0.18 * beat), 0]
    pose[s + 'Fan'] = [-k * 0.38 * sin(a - 0.85), -k * (0.13 + 0.14 * cos(a)), 0]
    pose[s + '_Upperarm'] = [k * 0.24, -k * 0.22, -0.13]
    pose[s + '_Forearm'] = [k * 0.06, k * 0.16, 0.18]
    pose[s + '_Thigh'] = [0, 0, -0.37 + 0.055 * sin(a - 0.7)]
    pose[s + '_Calf'] = [0, 0, -0.33]
  }
  return pose
})
clip('Feu', 0.37, 22, (t) => {
  const recoil = smooth(t, 0, 0.2) * (1 - smooth(t, 0.23, 1))
  const open = smooth(t, 0, 0.15) * (1 - smooth(t, 0.38, 0.96))
  return {
    Head: [0, -0.23 - 0.12 * open, -0.16 * open + 0.1 * recoil],
    NeckTwist01: [0, -0.1, 0.14 + 0.14 * recoil],
    Jaw: [0, 0, -0.32 * open],
  }
})
const raw = Buffer.from(JSON.stringify(doc))
const json = Buffer.concat([raw, Buffer.alloc((4 - (raw.length % 4)) % 4, 32)])
const binary = Buffer.concat(chunks)
if (binary.length !== doc.buffers[0].byteLength) throw Error('Buffer alignment')
const u32 = (...nums) => Buffer.from(new Uint32Array(nums).buffer)
fs.writeFileSync(
  'public/models/braise-game.glb',
  Buffer.concat([
    u32(0x46546c67, 2, 28 + json.length + binary.length, json.length, 0x4e4f534a),
    json,
    u32(binary.length, 0x004e4942),
    binary,
  ]),
)
