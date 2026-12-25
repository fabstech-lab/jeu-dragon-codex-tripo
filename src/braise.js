import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)

// The GLB carries the jaw and neck action. Keep the flash local to the muzzle
// so it can also be previewed without game physics or projectile collisions.
export function flame(root) {
  const mouth = root.getObjectByName('Muzzle')
  const jet = new T.Group()
  mouth.add(jet)
  jet.rotation.y = 0.39
  const shape = new T.IcosahedronGeometry(1, 1)
  const colors = [0xfffcd3, 0xffe252, 0xffa51b, 0xff5d10, 0xeb3114]
  colors.forEach((color, i) => {
    const material = new T.MeshBasicMaterial({ color })
    material.allowOverride = false
    const ember = new T.Mesh(shape, material)
    const r = 0.029 + 0.008 * i
    ember.scale.set(0.06 + 0.009 * i, r, r)
    ember.position.x = 0.024 + 0.053 * i
    jet.add(ember)
  })
  jet.visible = false
  return {
    mouth,
    update(age) {
      jet.visible = age >= 0 && age < 0.24
      if (!jet.visible) return
      const pulse = Math.sin((Math.PI * age) / 0.24)
      jet.scale.set(0.2 + pulse, 0.25 + 0.78 * pulse, 0.25 + 0.78 * pulse)
      jet.rotation.x = age * 13
      jet.children.forEach((ember, i) => {
        ember.position.y = i * 0.004 * Math.sin(40 * age - i)
        ember.position.z = i * 0.003 * Math.cos(34 * age - i)
      })
    },
    dispose() {
      shape.dispose()
      jet.children.forEach((ember) => ember.material.dispose())
    },
  }
}

export function gameDragon(parent, fallback) {
  const root = new T.Group()
  parent.add(root)
  root.add(fallback.root)
  let model
  loader.load(
    './models/braise-game.glb',
    ({ scene, animations }) => {
      scene.rotation.y = -Math.PI / 2
      scene.scale.setScalar(3.55)
      scene.position.y = -1.54
      scene.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true
          obj.frustumCulled = false
        }
      })
      const mixer = new T.AnimationMixer(scene)
      const action = (name) => mixer.clipAction(T.AnimationClip.findByName(animations, name))
      const idle = action('Attente')
      const flight = action('Vol')
      const shot = action('Feu').setLoop(T.LoopOnce, 1)
      const flash = flame(scene)
      model = { mixer, idle, flight, shot, flash }
      fallback.root.visible = false
      root.add(scene)
    },
    undefined,
    (error) => console.error('Chargement de Braise impossible', error),
  )
  return {
    root,
    animate(t, playing, dt) {
      if (!model) return fallback.animate(t, playing)
      const { idle, flight, mixer, shot, flash } = model
      const active = playing ? flight : idle
      if (active !== model.active) {
        model.active?.fadeOut(0.18)
        active.reset().fadeIn(0.18).play()
        model.active = active
      }
      mixer.update(dt)
      flash.update(shot.isRunning() ? shot.time : -1)
    },
    fire(position) {
      if (!model) return
      model.shot.reset().play()
      model.flash.mouth.getWorldPosition(position)
    },
    resetFire() {
      if (!model) return
      model.shot.stop()
      model.flash.update(-1)
    },
  }
}
