// Build the game clips from the original knight's bind pose (+X forward, +Y up).
// The Tripo export in knight-tripo.glb retains both unmodified presets.
import fs from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Box3, Quaternion, Euler, MathUtils } from 'three'

const input = fs.readFileSync('public/models/knight-tripo.glb')
const end = 20 + input.readUInt32LE(12)
const doc = JSON.parse(input.toString('utf8', 20, end))
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 })
const { scene } = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(input.buffer.slice(input.byteOffset, input.byteOffset + input.length), '')
scene.updateMatrixWorld(true)
const node = (name) => doc.nodes.findIndex((n) => n.name === name)
const world = new Map()
const bind = new Map()
scene.traverse((b) => {
  if (!b.isBone) return
  world.set(b.name, b.matrixWorld.clone())
  bind.set(b.name, b.quaternion.clone())
})

// This export puts all animation streams after the inverse bind matrices.
// Replace only those streams. Preserve the compressed mesh, skin and texture.
if (
  bind.size !== 78 ||
  doc.skins[0].inverseBindMatrices !== 6 ||
  doc.accessors[7].type !== 'SCALAR' ||
  doc.bufferViews.length !== 11
)
  throw Error('Expected the original knight P2 export')
const cut = doc.bufferViews[8]
doc.buffers[0].byteLength = cut.extensions.EXT_meshopt_compression.byteOffset
doc.buffers[1].byteLength = cut.byteOffset
doc.bufferViews.length = 8
doc.accessors.length = 7
const chunks = [input.subarray(end + 8, end + 8 + doc.buffers[0].byteLength)]
function accessor(data, type, extra = {}) {
  const buffer = doc.buffers[0]
  const bytes = Buffer.from(data.buffer)
  const bufferView =
    doc.bufferViews.push({
      buffer: 0,
      byteOffset: buffer.byteLength,
      byteLength: bytes.length,
    }) - 1
  chunks.push(bytes)
  buffer.byteLength += bytes.length
  const size = { VEC3: 3, VEC4: 4, SCALAR: 1 }[type]
  return (
    doc.accessors.push({
      bufferView,
      type,
      count: data.length / size,
      componentType: 5126,
      ...extra,
    }) - 1
  )
}
const armature = doc.nodes[doc.scenes[0].nodes[0]]
const meshIndex = armature.children.find((i) => doc.nodes[i].skin === 0)
armature.children = armature.children.filter((i) => i !== meshIndex)
doc.scenes[0].nodes.push(meshIndex)
doc.animations = []
function clip(name, duration, frameCount, pose) {
  const channels = [],
    samplers = []
  const frames = Array.from({ length: frameCount + 1 }, (_, i) => pose(i / frameCount))
  const rotations = new Map()
  for (const key of Object.keys(frames[0])) {
    const basis = new Quaternion().setFromRotationMatrix(world.get(key)).normalize()
    rotations.set(
      key,
      frames.map((frame) => {
        // Express offsets in bind-pose world axes, then inherit parent motion.
        const q = new Quaternion().setFromEuler(new Euler(...frame[key], 'YXZ'))
        return bind
          .get(key)
          .clone()
          .multiply(basis.clone().invert())
          .multiply(q)
          .multiply(basis)
          .normalize()
      }),
    )
  }
  // Sample the deformed soles to keep the lowest boot on the ground.
  const feet = frames.map((_, i) => {
    for (const [key, values] of rotations) scene.getObjectByName(key).quaternion.copy(values[i])
    scene.updateMatrixWorld(true)
    return -new Box3().setFromObject(scene, true).min.y
  })
  for (const key of rotations.keys()) scene.getObjectByName(key).quaternion.copy(bind.get(key))
  const input = accessor(
    Float32Array.from(frames, (_, i) => (i * duration) / frameCount),
    'SCALAR',
    { min: [0], max: [duration] },
  )
  for (const key of ['Lift', ...rotations.keys()]) {
    const translation = key === 'Lift'
    const bone = translation ? 'BoneRoot' : key
    const values = frames.flatMap((_, index) => {
      if (translation)
        return doc.nodes[node(bone)].translation.map((v, i) => (i === 1 ? v + feet[index] : v))
      return rotations.get(key)[index].toArray()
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
// Swing around the hips and keep the weapon and shield on opposite sides.
// The controller translates the knight, so the stride loops in place.
clip('walk', 0.88, 44, (t) => {
  const a = 2 * PI * t
  const sway = sin(a)
  const pose = {
    Hip: [0.063 * cos(a), -0.07 * sway, 0],
    Spine01: [-0.047 * cos(a), 0.155 * sway, -0.045],
    Head: [-0.024 * cos(a), -0.07 * sway, 0.039 + 0.022 * sin(2 * a)],
  }
  for (const [s, sign] of [
    ['L', 1],
    ['R', -1],
  ]) {
    const stride = sign * sway
    const lift = Math.max(0, sign * cos(a))
    const knee = 0.62 * lift + 0.08
    pose[s + '_Thigh'] = [0, 0, 0.51 * stride + 0.58 * knee]
    pose[s + '_Calf'] = [0, 0, -knee]
    pose[s + '_Foot'] = [0, 0, -0.4 * stride + 0.31 * knee]
    pose[s + '_Upperarm'] = [0, 0, -0.21 * stride]
    pose[s + '_Forearm'] = [0, 0, 0.045 * sin(2 * a)]
  }
  return pose
})

// A quick backward impact, delayed helmet movement and a small recovery.
clip('hurt', 0.5, 30, (t) => {
  const pulse = (a, b, c) => MathUtils.smoothstep(t, a, b) * (1 - MathUtils.smoothstep(t, b, c))
  const hit = pulse(0, 0.19, 0.72)
  const recoil = hit - 0.23 * pulse(0.54, 0.72, 1)
  const head = pulse(0.07, 0.28, 0.71) - 0.38 * pulse(0.58, 0.77, 1)
  return {
    Spine01: [0, -0.19 * recoil, 0.29 * recoil],
    Spine02: [0.07 * recoil, 0, 0.1 * recoil],
    Head: [-0.12 * head, 0.08 * head, 0.14 * head],
    R_Upperarm: [-0.22 * hit, 0, -0.41 * recoil],
    L_Upperarm: [0.12 * hit, 0, 0.27 * recoil],
    L_Forearm: [0, 0, 0.13 * recoil],
    L_Thigh: [0, 0, 0.29 * hit],
    R_Thigh: [0, 0, 0.23 * hit],
    L_Calf: [0, 0, -0.56 * hit],
    R_Calf: [0, 0, -0.47 * hit],
    L_Foot: [0, 0, 0.27 * hit],
    R_Foot: [0, 0, 0.24 * hit],
  }
})
const raw = Buffer.from(JSON.stringify(doc))
const json = Buffer.concat([raw, Buffer.alloc((4 - (raw.length % 4)) % 4, 32)])
const binary = Buffer.concat(chunks)
if (binary.length !== doc.buffers[0].byteLength) throw Error('Buffer alignment')
const u32 = (...nums) => Buffer.from(new Uint32Array(nums).buffer)
fs.writeFileSync(
  'public/models/knight-game.glb',
  Buffer.concat([
    u32(0x46546c67, 2, 28 + json.length + binary.length, json.length, 0x4e4f534a),
    json,
    u32(binary.length, 0x004e4942),
    binary,
  ]),
)
