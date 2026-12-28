// Every sound is made from sine and noise after the first tap. No files to load.
import { audio } from './sdk.js'

const RATE = 22050, TAU = Math.PI * 2
const tone = (t, hz) => Math.sin(TAU * hz * t)
const fade = (t, length) => Math.max(0, 1 - t / length) ** 2
const noise = () => Math.random() * 2 - 1
const notes = (list, gap, length) => [length, t => tone(t, list[Math.min(list.length - 1, Math.floor(t / gap))]) * fade(t, length) * 0.4]
// Each effect: seconds, then a function of time that returns a sample from -1 to 1.
const effects = {
  tap: [0.05, t => tone(t, 560) * fade(t, 0.05) * 0.25],
  no: [0.12, t => tone(t, 170) * fade(t, 0.12) * 0.3],
  build: [0.22, t => (noise() * 0.4 + tone(t, 180 + (t > 0.09 ? 90 : 0))) * fade(t % 0.09, 0.09) * 0.5],
  sell: notes([700, 560], 0.08, 0.25),
  bow: [0.1, t => (tone(t, 780 - t * 4200) * 0.35 + noise() * 0.18) * fade(t, 0.1) * 0.5],
  pot: [0.16, t => tone(t, 150 - t * 380) * fade(t, 0.16) * 0.45],
  heron: [0.3, t => noise() * Math.sin(t / 0.3 * 3.14) * 0.09],
  splash: [0.3, t => (noise() * 0.5 + tone(t, 110 - t * 160)) * fade(t, 0.3) * 0.5],
  fall: [0.14, t => tone(t, 330 - t * 1200) * fade(t, 0.14) * 0.3],
  leak: [0.5, t => (tone(t, 196) + tone(t, 147)) * fade(t, 0.5) * 0.35],
  wave: [0.8, t => (tone(t, 147) + tone(t, 220) * 0.6 + tone(t, 294) * 0.3) * Math.min(1, t * 12) * fade(t, 0.8) * 0.35],
  clear: notes([523, 659, 784], 0.09, 0.5),
  rage: [1, t => (tone(t, 70 + Math.sin(t * 30) * 12) + noise() * 0.25) * fade(t, 1) * 0.7],
  heal: notes([440, 660], 0.09, 0.3),
  won: notes([392, 494, 587, 784], 0.16, 1.2),
  lost: notes([294, 262, 220, 147], 0.22, 1.2),
}
// A slow evening tune over a low hum, with a frog now and then. The tails wrap round, so the loop has no gap.
const TUNE = [294, 0, 0, 349, 0, 440, 0, 0, 392, 0, 0, 349, 0, 294, 0, 0, 262, 0, 0, 330, 0, 392, 0, 0, 349, 0, 330, 0, 294, 0, 0, 0]
const BASS = [147, 117, 131, 110]
function song(context) {
  const beat = 0.5, buffer = context.createBuffer(1, Math.floor(TUNE.length * beat * RATE), RATE), data = buffer.getChannelData(0)
  const add = (at, seconds, wave) => { const from = Math.floor(at * RATE); for (let i = 0; i < seconds * RATE; i++) data[(from + i) % data.length] += wave(i / RATE) }
  TUNE.forEach((hz, i) => {
    if (hz) add(i * beat, 1.8, t => (tone(t, hz) + tone(t, hz * 2) * 0.25) * Math.exp(-t * 2.6) * 0.1 * Math.min(1, t * 90))
    if (i % 8 === 0) add(i * beat, 4, t => tone(t, BASS[i / 8]) * Math.sin(t / 4 * 3.14) * 0.09)
  })
  for (const at of [3.2, 3.7, 9.1, 14.4]) add(at, 0.22, t => tone(t, 130 + 40 * Math.sin(t * 160)) * Math.sin(t / 0.22 * 3.14) * 0.05)
  return buffer
}

export function createSound(settings) {
  const bus = audio.audioBus(14), last = {}
  let context, tune, playing = null
  function music() {
    if (!context || playing || !settings.music) return
    const source = context.createBufferSource()
    source.buffer = tune ??= song(context)
    source.loop = true
    if (bus.play(source, 'music', 0.55)) { playing = source; source.onended = () => { playing = null } }
  }
  bus.gain('sfx', settings.sound ? 0.8 : 0)
  return {
    // Browsers only allow sound after a tap or a key.
    async unlock() {
      try {
        const ready = await bus.unlock()
        for (const [name, [seconds, wave]] of Object.entries(effects)) bus.prepare(name, () => {
          const buffer = ready.createBuffer(1, Math.ceil(seconds * RATE), RATE), data = buffer.getChannelData(0)
          for (let i = 0; i < data.length; i++) data[i] = wave(i / RATE)
          return buffer
        })
        context = ready
        music()
      } catch { /* no sound on this device */ }
    },
    // Twelve bows at triple speed must not become a buzz.
    play(name, now = performance.now()) { if (now - (last[name] ?? -1e9) > 70) { last[name] = now; bus.clip(name) } },
    set() { bus.gain('sfx', settings.sound ? 0.8 : 0); if (settings.music) music(); else playing?.stop() },
    quiet: value => bus.suspend(value).then(() => { if (!value) music() }).catch(() => {}),
  }
}
