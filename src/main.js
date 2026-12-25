import * as T from 'three'
import { unlock, sound, toggle } from './audio.js'
import { gameDragon } from './braise.js'
import { world } from './world.js'
import { dragon, knight, crystal } from './models.js'
import { shadow, glow, lump, group } from './shapes.js'

const el = (id) => document.getElementById(id)
const renderer = new T.WebGLRenderer({ canvas: el('game'), antialias: true, alpha: false })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(42, 1, 0.1, 180)
const waterfall = world(scene)
const hero = gameDragon(scene, dragon(scene))
const player = hero.root
const shade = shadow(scene, 0, 0, 3.8, 2.4)
const knights = Array.from({ length: 6 }, (_, i) => ({
  ...knight(scene, i),
  shade: shadow(scene, 0, 0, 1.9, 1.34),
}))
const gems = Array.from({ length: 9 }, () => ({
  ...crystal(scene),
  shade: shadow(scene, 0, 0, 1.07, 0.62),
}))
const actors = [...gems, ...knights]
let time = 0,
  mode = 'menu',
  last = performance.now(),
  best = 0
try {
  best = Number(localStorage.getItem('braise-best')) || 0
} catch {}
el('best').textContent = best
const clamp = T.MathUtils.clamp
let limitX, limitZ
function resize() {
  const ratio = innerWidth / innerHeight
  // Limit fill cost on high-density screens, especially during continuous fire.
  const pixelBudget = Math.sqrt(2560000 / (innerWidth * innerHeight))
  renderer.setPixelRatio(Math.min(2, devicePixelRatio, pixelBudget))
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = ratio
  const zoomOut = clamp(1.38 - ratio * 0.48, 1, 1.22)
  limitX = Math.min(10, ratio * (10.15 * zoomOut - 2.3) - 0.84)
  limitZ = 6.32
  if (mode === 'menu') {
    camera.position.set(0, 5.1, 16)
    camera.lookAt(0, 2.92, 0)
    camera.fov = 42
    const scale = Math.min(1.08, ratio * 1.41)
    player.scale.setScalar(scale)
    player.position.set(0, 3, 4.7)
    player.rotation.y = -0.32
    knights.forEach(({ root, shade }, i) => {
      const s = i === 0 ? -1 : 1
      root.visible = shade.visible = i < 2
      root.position.set(
        s * Math.min(5.58, ratio * (ratio < 1 ? 3.96 : 3.26)),
        0.04,
        ratio < 1 ? 1.86 : 5.74,
      )
      root.scale.setScalar(Math.min(1, ratio * 1.18))
      root.rotation.y = -s * 0.69
    })
    gems.forEach(({ root, shade }, i) => {
      const s = i % 2 ? 1 : -1
      const [x, y, z] = [
        [3.71, 3.57, 3.2],
        [6.76, 2.11, 1.43],
        [3.16, 1.37, 5.92],
      ][i >> 1] || [0, 0, 0]
      root.visible = shade.visible = i < 6 && (i < 2 || ratio > 1.05)
      root.position.set(s * x * Math.min(1, ratio / (ratio < 1 ? 1.11 : 1.55)), y, z)
      root.scale.setScalar(Math.min(1, scale) * (i < 2 ? 1.11 : 0.89))
      root.userData.base = ratio < 1 ? 4.44 : y
    })
  } else {
    camera.position.set(0, 21 * zoomOut, 15.2 * zoomOut)
    keepInside(player.position)
    for (const obj of actors) keepInside(obj.root.position)
    camera.lookAt(0, 0, 0.8)
    camera.fov = 42
  }
  camera.updateProjectionMatrix()
  if (mode === 'pause' || mode === 'end') renderer.render(scene, camera)
}
window.addEventListener('resize', resize)
resize()
function frame(now) {
  const dt = Math.max(0, (now - last) / 1000)
  last = now
  if (mode === 'pause' || mode === 'end') return
  time += dt
  if (mode === 'menu') player.position.y = 3 + 0.113 * Math.sin(time * 2.35)
  else update(dt)
  waterfall(time)
  hero.animate(time, mode === 'play', dt)
  shade.position.set(player.position.x, 0.08, player.position.z)
  for (const [i, obj] of actors.entries()) {
    if (!obj.root.visible) continue
    const p = obj.root.position
    if (i < gems.length) p.y = obj.root.userData.base + Math.sin(time * 2.7 + i * 2.18) * 0.126
    obj.animate(time + i * 2.18, mode === 'play', dt)
    obj.shade.position.set(p.x, 0.079, p.z)
  }
  drawSparks()
  renderer.render(scene, camera)
}
renderer.setAnimationLoop(frame)

const keys = new Set()
const stick = new T.Vector2()
const velocity = new T.Vector2()
const pos = player.position
let remaining,
  score,
  collected,
  defeated,
  immune,
  fireDelay,
  pressed = false,
  touchFire = false
let facing = 0
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const chance = (min, max) => min + Math.random() * (max - min)
const bullets = Array.from({ length: 6 }, () => {
  const root = group(scene)
  root.visible = false
  for (let i = 0; i < 5; i++) {
    const color = new T.MeshBasicMaterial({
      color: [0xfff795, 0xffd321, 0xff9721, 0xff5512, 0xe93110][i],
    })
    const r = 0.29 - i * 0.041
    lump(root, color, 0, 0, -i * 0.219, r, r, r * 1.28).castShadow = false
  }
  glow(root, 0xff6714, 0, 0, -0.22, 2.1, 1)
  return { root, dx: 0, dz: 0, life: 0 }
})

let cursor = 0
const sparks = Array.from({ length: 110 }, () => ({
  position: new T.Vector3(),
  color: new T.Color(),
  v: new T.Vector3(),
  life: 0,
}))
const particles = new T.InstancedMesh(
  new T.DodecahedronGeometry(),
  new T.MeshBasicMaterial(),
  sparks.length,
)
const sparkMatrix = new T.Matrix4()
particles.instanceMatrix.setUsage(T.DynamicDrawUsage)
particles.frustumCulled = false
scene.add(particles)
function drawSparks() {
  particles.count = 0
  for (const spark of sparks) {
    if (spark.life <= 0) continue
    const r = 0.24 * spark.life
    sparkMatrix.makeScale(r, r, r).setPosition(spark.position)
    particles.setMatrixAt(particles.count, sparkMatrix)
    particles.setColorAt(particles.count++, spark.color)
  }
  particles.visible = particles.count > 0
  if (particles.visible) {
    particles.instanceMatrix.needsUpdate = particles.instanceColor.needsUpdate = true
  }
}
function burst(p, colors, n = 20) {
  for (let i = 0; i < n; i++) {
    const obj = sparks[cursor++ % sparks.length]
    obj.color.setHex(colors[i % colors.length])
    obj.position.set(p.x, Math.max(1, p.y), p.z)
    obj.v.set(chance(-3, 3), chance(1, 5), chance(-3, 3))
    obj.life = chance(0.22, 0.57)
  }
}
function award(value, p) {
  const change = Math.max(-score, value)
  score += change
  el('points').textContent = score
  const screen = new T.Vector3(p.x, Math.max(2, p.y) + 0.4, p.z).project(camera)
  const tag = document.createElement('span')
  tag.className = 'pop'
  tag.style.left = clamp(50 * (screen.x + 1), 8, 92) + '%'
  tag.style.top = clamp(50 * (1 - screen.y), 18, 92) + '%'
  tag.style.color = value < 0 ? '#ff8b79' : value === 10 ? '#90faff' : '#ffdf42'
  tag.textContent = value > 0 ? '+' + change : change ? 'Capturé ! ' + change : 'Capturé !'
  tag.onanimationend = () => tag.remove()
  el('effects').append(tag)
}
function show(obj, visible) {
  obj.root.visible = obj.shade.visible = visible
}
// The pond cuts off the upper right corner of the courtyard.
function northEdge(x) {
  return Math.max(-limitZ, Math.min(-2.51, 0.86 * x - 10.07), -1.6 * x - 21.87)
}
function keepInside(p) {
  p.x = clamp(p.x, -limitX, limitX)
  p.z = clamp(p.z, northEdge(p.x), limitZ)
}
function spawnGem(g) {
  const p = g.root.position
  for (let i = 0; i < 60; i++) {
    p.set(chance(-limitX + 0.35, limitX - 0.35), 1.37, chance(-limitZ + 0.42, limitZ - 0.42))
    if (p.z < northEdge(p.x) + 0.31) continue
    if (
      distance(pos, p) > 2.45 &&
      gems.every((o) => o === g || !o.root.visible || distance(o.root.position, p) > 2.66)
    )
      break
  }
  keepInside(p)
  g.root.userData.base = 1.37
  g.root.scale.setScalar(0.96)
  show(g, true)
}
function spawnKnight(k, i) {
  const p = k.root.position
  for (let n = 0; n < 40; n++) {
    const side = n === 0 && remaining === 60 ? i % 4 : Math.floor(Math.random() * 4)
    if (side < 2) p.set((side ? 1 : -1) * limitX, 0.04, chance(-limitZ, limitZ))
    else p.set(chance(-limitX, limitX), 0.04, (side === 2 ? 1 : -1) * limitZ)
    if (p.z < northEdge(p.x)) continue
    if (
      distance(p, pos) > Math.min(limitX, 5) &&
      knights.every((o) => o === k || !o.root.visible || distance(o.root.position, p) > 2.62)
    )
      break
  }
  keepInside(p)
  k.root.scale.setScalar(0.82)
  k.baseSpeed = chance(1.47, 1.98)
  k.speed = k.baseSpeed
  show(k, true)
}
function resetInput() {
  pressed = touchFire = false
  keys.clear()
  stick.set(0, 0)
  el('pad').firstElementChild.style.transform = ''
}
function state(next) {
  mode = document.body.dataset.state = next
  player.visible = true
  last = performance.now()
  resetInput()
  if (mode === 'play') return
  const paused = mode === 'pause'
  document.querySelector('h2').textContent = paused
    ? 'Pause'
    : score > best
      ? 'Nouveau record !'
      : 'Temps écoulé !'
  el('start').querySelector('span').textContent = paused ? 'Reprendre' : 'Rejouer'
  if (paused) return
  document.querySelector('#result strong').textContent = score + ' pts'
  el('stats').textContent =
    collected +
    (collected === 1 ? ' cristal' : ' cristaux') +
    '  ·  ' +
    defeated +
    (defeated === 1 ? ' chevalier' : ' chevaliers')
  best = Math.max(score, best)
  el('best').textContent = best
  try {
    localStorage.setItem('braise-best', best)
  } catch {}
  sound('end')
}
function start() {
  unlock()
  if (mode === 'pause') return state('play')
  state('play')
  resize()
  hero.resetFire()
  remaining = 60
  score = defeated = collected = fireDelay = immune = facing = 0
  el('points').textContent = '0'
  el('effects').replaceChildren()
  pos.set(0, 1.65, 0)
  player.rotation.set(0, 0, 0)
  player.scale.setScalar(0.66)
  velocity.set(0, 0)
  for (const b of bullets) b.root.visible = false
  for (const s of sparks) s.life = 0
  for (const o of actors) show(o, false)
  gems.forEach(spawnGem)
  knights.forEach((k, i) => {
    k.hurtLeft = 0
    if (i < 3) spawnKnight(k, i)
    else k.wait = (i - 2) * 14
  })
  sound('start')
}

function isThreat(k) {
  return k.root.visible && k.hurtLeft === 0
}
function fire(moving) {
  const b = bullets.find((o) => !o.root.visible)
  if (!b) return
  let nearest = 8.5,
    aim = facing
  for (const k of knights) {
    if (!isThreat(k)) continue
    const p = k.root.position,
      d = distance(p, pos)
    const a = Math.atan2(p.x - pos.x, p.z - pos.z)
    if (d < nearest && Math.cos(a - facing) > (moving ? 0.77 : 0.52)) {
      nearest = d
      aim = a
    }
  }
  facing = aim
  b.dx = Math.sin(aim)
  b.dz = Math.cos(aim)
  b.root.rotation.y = aim
  b.root.position.set(pos.x + b.dx * 0.88, pos.y + 0.21, pos.z + b.dz * 0.88)
  player.rotation.y = aim
  hero.fire(b.root.position)
  b.root.visible = true
  b.life = 0.47
  fireDelay = 0.37
  sound('fire')
}
const held = (...codes) => Number(codes.some((c) => keys.has(c)))
function step(dt) {
  const dir = new T.Vector2(
    held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA'),
    held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW'),
  )
  if (stick.length() > 0.12) dir.copy(stick)
  const moving = dir.lengthSq() > 0
  if (moving) facing = Math.atan2(dir.x, dir.y)
  velocity.lerp(dir.clampLength(0, 1).multiplyScalar(8.35), 1 - Math.exp(-14 * dt))
  pos.x += velocity.x * dt
  pos.z += velocity.y * dt
  keepInside(pos)
  pos.y = 1.57 + 0.1 * Math.sin(time * 5)
  immune -= dt
  fireDelay -= dt
  if ((pressed || touchFire || keys.has('Space')) && fireDelay <= 0) {
    fire(moving)
    pressed = false
  }
  const angle = facing - player.rotation.y
  player.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-24 * dt))
  player.rotation.z = immune > 0 ? 0.19 * Math.sin(immune * 24) : -0.017 * velocity.x
  player.rotation.x = velocity.length() * 0.023
  player.visible = immune <= 0 || Math.floor(immune * 10) % 3 !== 1
  for (const g of gems) {
    if (!g.root.visible) {
      if ((g.wait -= dt) <= 0) spawnGem(g)
    } else if (distance(pos, g.root.position) < 1.07) {
      burst(g.root.position, [0x09d6ff, 0x2466ff, 0xffffff])
      sound('gem')
      award(10, g.root.position)
      collected++
      show(g, false)
      g.wait = 0.87
    }
  }
  for (const b of bullets) {
    if (!b.root.visible) continue
    const p = b.root.position
    p.x += dt * b.dx * 17
    p.z += dt * b.dz * 17
    p.y = Math.max(1, p.y - dt * 3)
    b.life -= dt
    if (b.life <= 0) {
      b.root.visible = false
      continue
    }
    for (const k of knights) {
      if (!isThreat(k) || distance(k.root.position, p) > 0.87) continue
      burst(k.root.position, [0xff531e, 0xffbe24, 0xfff688], 28)
      sound('hit')
      award(25, k.root.position)
      defeated++
      b.root.visible = false
      k.hit()
      k.wait = chance(1.68, 2.7)
      break
    }
  }
  for (const [i, k] of knights.entries()) {
    // The respawn timer starts at impact, including the visible recoil.
    if (!isThreat(k)) {
      if (k.hurtLeft > 0) {
        k.hurtLeft = Math.max(0, k.hurtLeft - dt)
        if (!k.hurtLeft) show(k, false)
      }
      if ((k.wait -= dt) <= 0) spawnKnight(k, i)
      continue
    }
    const p = k.root.position,
      d = distance(p, pos)
    const a = Math.atan2(pos.x - p.x, pos.z - p.z)
    k.root.rotation.y = a
    k.speed = k.baseSpeed + (60 - remaining) * 0.023
    p.x += Math.sin(a) * dt * k.speed
    p.z += Math.cos(a) * dt * k.speed
    for (const other of knights) {
      if (k === other || !isThreat(other)) continue
      const q = other.root.position,
        sep = distance(p, q)
      if (sep > 0 && sep < 1.17) {
        const repel = ((1.17 - sep) * dt * 6) / sep
        p.x += (p.x - q.x) * repel
        p.z += (p.z - q.z) * repel
      }
    }
    keepInside(p)
    if (d < 0.98 && immune <= 0) {
      immune = 1.52
      burst(pos, [0xff3939, 0xffd333])
      sound('caught')
      award(-20, pos)
      show(k, false)
      k.wait = 1.64
    }
  }
  for (const s of sparks) {
    if (s.life <= 0) continue
    s.life -= dt
    s.v.y -= 12 * dt
    s.position.addScaledVector(s.v, dt)
  }
}
function update(dt) {
  remaining = Math.max(0, remaining - dt)
  const t = Math.ceil(remaining)
  el('clock').textContent = t === 60 ? '1:00' : '0:' + String(t).padStart(2, '0')
  el('clock').classList.toggle('urgent', t <= 10)
  let delta = Math.min(dt, 0.25)
  while (delta > 0) {
    const slice = Math.min(delta, 1 / 90)
    step(slice)
    delta -= slice
  }
  if (remaining === 0) state('end')
}

el('start').onclick = start
el('hold').onclick = () => state('pause')
el('audio').onclick = () => {
  const on = toggle()
  el('audio')
    .querySelector('use')
    .setAttribute('href', on ? '#vol' : '#mute')
  el('audio').ariaLabel = el('audio').title = on ? 'Couper le son' : 'Activer le son'
}
if (!document.fullscreenEnabled) el('fullscreen').hidden = true
el('fullscreen').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.addEventListener('fullscreenchange', () => {
  el('fullscreen').ariaLabel = el('fullscreen').title = document.fullscreenElement
    ? 'Quitter le plein écran'
    : 'Plein écran'
})
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (e.repeat) return
    if (mode === 'play') state('pause')
    else if (mode === 'pause') start()
    return
  }
  if (mode !== 'play') {
    if (e.repeat && e.code === 'Space') e.preventDefault()
    if (!e.repeat && ['Enter', 'Space'].includes(e.code) && document.activeElement === document.body) {
      e.preventDefault()
      start()
    }
    return
  }
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  keys.add(e.code)
  if (e.code === 'Space' && !e.repeat) pressed = true
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  if (mode === 'play') state('pause')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') state('pause')
})
const pad = el('pad')
function movePad(e) {
  const r = pad.getBoundingClientRect()
  stick
    .set(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
    .divideScalar(0.39 * r.width)
    .clampLength(0, 1)
  pad.firstElementChild.style.transform = 'translate(' + stick.x * 80 + '%,' + stick.y * 80 + '%)'
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId)
  movePad(e)
}
pad.onpointermove = (e) => {
  if (pad.hasPointerCapture(e.pointerId)) movePad(e)
}
pad.onlostpointercapture = () => {
  stick.set(0, 0)
  pad.firstElementChild.style.transform = ''
}
el('flame').onpointerdown = (e) => {
  el('flame').setPointerCapture(e.pointerId)
  pressed = touchFire = true
}
el('flame').onlostpointercapture = () => {
  touchFire = false
}
