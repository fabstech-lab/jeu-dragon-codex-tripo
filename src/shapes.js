import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const materials = new Map()
const cube = new T.BoxGeometry()
const smooth = new T.SphereGeometry(1, 24, 16)
const rock = new T.DodecahedronGeometry(1)
const facet = new T.IcosahedronGeometry(1, 1)
const cylinders = new Map()
export function mat(color) {
  if (color.isMaterial) return color
  if (!materials.has(color)) materials.set(color, new T.MeshLambertMaterial({ color }))
  return materials.get(color)
}
export function place(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export function group(parent, ...p) {
  return place(parent, new T.Group(), ...p)
}
export function mesh(parent, geo, color, x, y, z, w = 1, h = 1, d = 1) {
  const obj = place(parent, new T.Mesh(geo, mat(color)), x, y, z)
  obj.scale.set(w, h, d)
  obj.receiveShadow = obj.castShadow = true
  return obj
}
export const box = (p, c, ...v) => mesh(p, cube, c, ...v)
export const ball = (p, c, ...v) => mesh(p, smooth, c, ...v)
export const lump = (p, c, ...v) => mesh(p, rock, c, ...v)
export const oval = (p, c, ...v) => mesh(p, facet, c, ...v)
export function cyl(p, c, x, y, z, top, bottom, h, n = 12) {
  const key = [top / bottom, n].join()
  if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(top / bottom, 1, 1, n))
  return mesh(p, cylinders.get(key), c, x, y, z, bottom, h, bottom)
}
export function rod(p, c, a, b, r, end = r, n = 10) {
  const from = new T.Vector3(...a),
    to = new T.Vector3(...b)
  const mid = from.clone().lerp(to, 0.5)
  const obj = cyl(p, c, ...mid.toArray(), end, r, from.distanceTo(to), n)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
  return obj
}
export function triangle(p, c, a, b, d) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...d, ...d, ...b, ...a], 3))
  geo.computeVertexNormals()
  return mesh(p, geo, c, 0, 0, 0)
}

// Batch opaque, rigid pieces while keeping the animated joints independent.
const palette = new T.MeshLambertMaterial({ vertexColors: true })
export function bake(root) {
  const parts = []
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  root.traverse((obj) => {
    if (!obj.isMesh) return
    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
    g.deleteAttribute('uv')
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, obj.matrixWorld))
    const color = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < color.length; i += 3) obj.material.color.toArray(color, i)
    g.setAttribute('color', new T.BufferAttribute(color, 3))
    parts.push(g)
  })
  root.clear()
  return mesh(root, mergeGeometries(parts), palette, 0, 0, 0)
}

function gradientTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [x, a] of [
    [0, 1],
    [0.35, 0.72],
    [0.72, 0.24],
    [1, 0],
  ])
    grad.addColorStop(x, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}
const soft = gradientTexture()
export function glow(p, c, x, y, z, size, opacity = 0.7) {
  const light = place(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color: c,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
    x,
    y,
    z,
  )
  light.scale.setScalar(size)
  return light
}
const shade = new T.MeshBasicMaterial({
  map: soft,
  color: 0x283046,
  transparent: true,
  depthWrite: false,
  opacity: 0.5,
})
const plane = new T.PlaneGeometry()
export function shadow(p, x, z, w, d) {
  const s = mesh(p, plane, shade, x, 0.075, z, w, 1, d)
  s.rotation.x = -Math.PI / 2
  s.scale.y = d
  s.receiveShadow = s.castShadow = false
  return s
}
