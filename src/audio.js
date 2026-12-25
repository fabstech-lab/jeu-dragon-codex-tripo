let engine,
  enabled = true
export function unlock() {
  if (!enabled || !window.AudioContext) return
  engine ??= new AudioContext()
  if (engine.state === 'suspended') engine.resume()
}
export function toggle() {
  enabled = !enabled
  if (enabled) {
    unlock()
    sound('gem')
  }
  return enabled
}
function note(freq, end, duration, type = 'sine', delay = 0, vol = 0.09) {
  const osc = engine.createOscillator(),
    gain = engine.createGain()
  const t = engine.currentTime + delay
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + duration)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.009)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(gain).connect(engine.destination)
  osc.start(t)
  osc.stop(t + duration)
}
export function sound(event) {
  if (!enabled || !engine) return
  if (event === 'gem') {
    note(932, 932, 0.23)
    note(1397, 1397, 0.32, 'sine', 0.075)
  }
  if (event === 'hit') {
    note(185, 42, 0.33, 'triangle', 0, 0.22)
    note(572, 876, 0.2, 'sine', 0.045)
  }
  if (event === 'fire') note(415, 57, 0.22, 'triangle', 0, 0.078)
  if (event === 'caught') note(272, 52, 0.52, 'sawtooth', 0, 0.064)
  if (event === 'start' || event === 'end') {
    const chord = event === 'start' ? [440, 554, 660] : [523, 659, 784, 1047]
    chord.forEach((f, i) => note(f, f, 0.52, 'triangle', i * 0.11, 0.15))
  }
}
