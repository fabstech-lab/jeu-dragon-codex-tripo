import * as T from 'three'
import { loader, flame } from './braise.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const canvas = document.querySelector('canvas')
const status = document.querySelector('#status')
const views = [...document.querySelectorAll('.view')]
const slider = document.querySelector('#zoom input')
const textureButton = document.querySelector('[data-mode="texture"]')

const versions = {
  'h3.1': 'H3.1',
  'h3.5': 'H3.5 original',
  p2: 'P2 · Smart UV',
  '2k': 'P2 · Texture 2K',
  rig: 'P2 · Squelette',
  tripo: 'Essais Tripo',
  game: 'Jeu · Code',
}
const panels = [...document.querySelectorAll('section')]
const cache = new Map()
// GLB triangulates quads. Use only perimeter edges from the original OBJ.
async function topology() {
  const response = await fetch('./models/braise-p2.obj')
  if (!response.ok) throw Error('OBJ indisponible')
  const positions = [],
    indices = []
  const seen = new Set()
  for (const line of (await response.text()).split('\n')) {
    if (line.startsWith('v ')) positions.push(...line.slice(2).trim().split(/\s+/).map(Number))
    if (!line.startsWith('f ')) continue
    const face = line
      .slice(2)
      .trim()
      .split(/\s+/)
      .map((x) => parseInt(x, 10) - 1)
    face.forEach((a, i) => {
      const b = face[(i + 1) % face.length]
      const key = Math.min(a, b) * 65536 + Math.max(a, b)
      if (!seen.has(key)) indices.push(a, b)
      seen.add(key)
    })
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  const lines = new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0x91deff }))
  lines.position.y = -0.49878
  return lines
}
let outlines
async function loadDragon(version) {
  if (!cache.has(version)) {
    cache.set(
      version,
      loader.loadAsync(`./models/braise-${version}.glb`).catch((error) => {
        cache.delete(version)
        throw error
      }),
    )
  }
  const { scene: original, animations } = await cache.get(version)
  const root = clone(original)
  if (version !== 'h3.1' && version !== 'h3.5') root.position.y = -0.49878
  let faces = 0
  let textured = false
  root.traverse((mesh) => {
    if (!mesh.isMesh) return
    const { index, attributes } = mesh.geometry
    faces += (index ?? attributes.position).count / 3
    if ([].concat(mesh.material).some((material) => material.map)) textured = true
  })
  const helper = version === 'rig' ? new T.SkeletonHelper(root) : null
  if (helper) {
    helper.material.depthTest = false
    helper.setColors(new T.Color(0xff9300), new T.Color(0x4af7ff))
  }
  const flash = version === 'game' ? flame(root) : null
  if (version === 'p2')
    outlines ??= topology().catch((error) => {
      console.warn('Arêtes OBJ indisponibles, affichage des triangles GLB', error)
      return null
    })
  root.visible = false
  return {
    root,
    faces,
    textured,
    version,
    animations,
    helper,
    flash,
    wire: version === 'p2' ? await outlines : null,
    mixer: new T.AnimationMixer(root),
  }
}

// All panes use +X forward, +Y up and the same one-unit framing.
const presets = {
  full: { target: [0, 0, 0], zoom: 1 },
  head: { target: [0.1, 0.24, 0], zoom: 2 },
  horns: { target: [0.04, 0.39, 0.16], zoom: 4 },
  claws: { target: [0.1, -0.106, 0.227], zoom: 4.8 },
}
const minZoom = 0.65
const maxZoom = 40
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10)
const target = new T.Vector3()
const scene = new T.Scene()
const key = new T.DirectionalLight(0xfff7ee, 2.25)
key.position.set(-4, 6, 2)
const rim = new T.DirectionalLight(0xd6e4ff, 2.3)
rim.position.set(4, 3, -7)
key.target.position.z = -3
rim.target = key.target
camera.add(key, rim, key.target)
scene.add(camera, new T.HemisphereLight(0xebeaff, 0xb9b6de, 1.15))

const white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 })
// A depth-writing first pass hides the edges on the far side of the dragon.
const surface = new T.MeshLambertMaterial({
  color: 0x18223d,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
})
const edges = new T.MeshLambertMaterial({
  color: 0x91deff,
  wireframe: true,
  transparent: true,
  opacity: 0.48,
  depthWrite: false,
})
let mode = 'white'

function inspect(dragons) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.autoClear = false
  const delta = document.querySelector('#delta')
  function updateLabels() {
    const [left, right] = dragons
    const change = 100 * (right.faces / left.faces - 1)
    delta.hidden = !change
    delta.textContent =
      change.toLocaleString('fr-FR', { maximumFractionDigits: 1, signDisplay: 'always' }) + ' %'
    delta.title = 'Triangles à droite par rapport à la gauche'
    textureButton.disabled = !dragons.some((d) => d.textured)
    textureButton.title = textureButton.disabled
      ? 'Aucune texture disponible'
      : 'Les modèles sans texture restent blancs'
    if (textureButton.disabled && mode === 'texture')
      document.querySelector('[data-mode="white"]').click()
  }

  function showModel(i, dragon) {
    const panel = panels[i]
    const picker = panel.querySelector('.version select')
    const bar = panel.querySelector('.playback')
    const select = bar.querySelector('select')
    const play = bar.querySelector('button')
    const { root, animations, mixer } = dragon
    const old = dragons[i]
    if (old !== dragon) {
      old.mixer.stopAllAction()
      old.helper?.dispose()
      old.flash?.dispose()
      old.root.traverse((n) => n.skeleton?.dispose())
    }
    scene.remove(dragons[i].root)
    dragons[i] = dragon
    scene.add(root)
    picker.value = dragon.version
    panel.querySelector('.faces').textContent = dragon.faces.toLocaleString('fr-FR')
    const note = panel.querySelector('.topology')
    note.hidden = !dragon.wire
    bar.hidden = !animations.length
    select.replaceChildren(
      ...animations.map(
        (clip, index) => new Option(['Attente', 'Vol', 'Feu'][index] ?? clip.name, index),
      ),
    )
    select.onchange = () => {
      mixer.stopAllAction()
      const clip = animations[select.selectedIndex]
      dragon.shot = clip.name === 'Feu'
      dragon.flash?.update(-1)
      if (dragon.shot) {
        mixer
          .clipAction(animations.find((a) => a.name === 'Vol'))
          .reset()
          .play()
        dragon.action = mixer.clipAction(clip).setLoop(T.LoopOnce, 1)
        dragon.age = 0
      } else dragon.action = mixer.clipAction(clip)
      dragon.action.reset().play()
      play.textContent = 'Pause'
      dragon.playing = true
      refresh()
    }
    play.onclick = () => {
      dragon.playing = !dragon.playing
      play.textContent = dragon.playing ? 'Pause' : 'Lire'
      refresh()
    }
    if (animations.length) select.onchange()
    updateLabels()
    refresh()
  }

  let previous = 0
  let rects
  let pending = false
  function render(now) {
    pending = false
    const dt = Math.min(0.08, (now - previous) / 1000)
    previous = now
    for (const dragon of dragons) {
      if (!dragon.playing) continue
      if (dragon.shot) {
        dragon.age += dt
        if (dragon.age >= 1.2) {
          dragon.age = 0
          dragon.action.reset().play()
        }
        dragon.flash.update(dragon.age)
      }
      dragon.mixer.update(dt)
    }
    renderer.setScissorTest(false)
    renderer.clear()
    renderer.setScissorTest(true)
    for (const [i, rect] of rects.entries()) {
      renderer.setScissor(...rect)
      renderer.setViewport(...rect)
      dragons[i].root.visible = true
      scene.overrideMaterial =
        mode === 'wire' ? surface : mode === 'texture' && dragons[i].textured ? null : white
      renderer.render(scene, camera)
      if (mode === 'wire') {
        if (dragons[i].wire) renderer.render(dragons[i].wire, camera)
        else {
          scene.overrideMaterial = edges
          renderer.render(scene, camera)
        }
      }
      if (dragons[i].helper) renderer.render(dragons[i].helper, camera)
      dragons[i].root.visible = false
    }
    if (dragons.some((d) => d.playing)) schedule()
  }

  function schedule() {
    if (!pending) requestAnimationFrame(render)
    pending = true
  }
  function refresh() {
    schedule()
    slider.value = (100 * Math.log(camera.zoom / minZoom)) / Math.log(maxZoom / minZoom)
    const value = camera.zoom.toFixed(1).replace('.', ',') + '×'
    slider.setAttribute('aria-valuetext', value)
    document.querySelector('output').value = value
    document.querySelector('#minus').disabled = camera.zoom <= minZoom
    document.querySelector('#plus').disabled = camera.zoom >= maxZoom
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect()
    const { clientWidth: width, clientHeight: height } = views[0]
    const scale = 0.55 / Math.min(width, height)
    camera.right = width * scale
    camera.left = -camera.right
    camera.top = height * scale
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(bounds.width, bounds.height, false)
    rects = views.map((view) => {
      const box = view.getBoundingClientRect()
      return [box.left - bounds.left, bounds.bottom - box.bottom, width, height]
    })
    refresh()
  }

  function zoom(value) {
    camera.zoom = T.MathUtils.clamp(value, minZoom, maxZoom)
    camera.updateProjectionMatrix()
    refresh()
  }

  function focus(name) {
    const preset = presets[name]
    target.fromArray(preset.target)
    camera.position.copy(target)
    camera.position.x += 3
    camera.lookAt(target)
    camera.updateMatrixWorld()
    zoom(preset.zoom)
    for (const button of document.querySelectorAll('[data-view]')) {
      button.setAttribute('aria-pressed', button.dataset.view === name)
    }
  }

  // Each pane supplies local pointer coordinates for zoom-to-cursor.
  // Both controls manipulate the very same camera and orbit pivot.
  camera.position.x = 3
  for (const view of views) {
    const controls = new OrbitControls(camera, view)
    controls.target = target
    controls.zoomToCursor = true
    controls.minZoom = minZoom
    controls.maxZoom = maxZoom
    controls.rotateSpeed = 0.55
    controls.addEventListener('change', refresh)
  }
  for (const button of document.querySelectorAll('[data-mode]')) {
    button.onclick = () => {
      mode = button.dataset.mode
      for (const option of document.querySelectorAll('[data-mode]')) {
        option.setAttribute('aria-pressed', option === button)
      }
      refresh()
    }
  }
  for (const button of document.querySelectorAll('[data-view]')) {
    button.onclick = () => focus(button.dataset.view)
  }
  slider.oninput = () => zoom(minZoom * (maxZoom / minZoom) ** (slider.valueAsNumber / 100))
  document.querySelector('#minus').onclick = () => zoom(camera.zoom / 1.25)
  document.querySelector('#plus').onclick = () => zoom(camera.zoom * 1.25)
  document.querySelector('#reset').onclick = () => focus('full')
  panels.forEach((panel, i) => {
    const picker = panel.querySelector('.version select')
    for (const [file, name] of Object.entries(versions)) picker.add(new Option(name, file))
    showModel(i, dragons[i])
    picker.disabled = false
    picker.onchange = async () => {
      picker.disabled = true
      status.hidden = true
      try {
        const next = await loadDragon(picker.value)
        showModel(i, next)
        if (next.textured && mode === 'white') textureButton.click()
      } catch (error) {
        console.error(error)
        status.textContent = 'Chargement impossible. Sélectionne une autre version.'
        status.hidden = false
        picker.value = dragons[i].version
      } finally {
        picker.disabled = false
      }
    }
  })
  status.hidden = true
  focus('full')
  if (preview) {
    textureButton.click()
    panels.forEach((panel, i) => {
      const select = panel.querySelector('.playback select')
      select.selectedIndex = preview === 'attente' ? 0 : preview === 'feu' && i === 1 ? 2 : 1
      select.onchange()
    })
    if (preview === 'feu') {
      camera.position.set(1.7, 0.32, 2.45)
      camera.lookAt(target)
      zoom(0.91)
    }
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  observer.observe(views[0])
  canvas.addEventListener('webglcontextrestored', refresh)
}

const requested = new URLSearchParams(window.location.search).get('animation')
const preview = ['attente', 'vol', 'feu'].includes(requested) ? requested : null
const initial = preview ? [preview === 'feu' ? 'game' : 'tripo', 'game'] : ['h3.5', 'p2']
Promise.all(initial.map(loadDragon))
  .then(inspect)
  .catch((error) => {
    console.error(error)
    status.textContent =
      'Affichage impossible. Vérifie les deux fichiers GLB et la prise en charge de WebGL.'
  })
