// Every sound is made from sine and noise after the first tap. No files to load.
import { audio } from './sdk.js'

const RATE = 22050, TAU = Math.PI * 2
const tone = (t, hz) => Math.sin(TAU * hz * t)
const fade = (t, length) => Math.max(0, 1 - t / length) ** 2
const noise = () => Math.random() * 2 - 1
const notes = (list, gap, length) => [length, t => tone(t, list[Math.min(list.length - 1, Math.floor(t / gap))]) * fade(t, length) * 0.4]
// Each effect: seconds, then a function of time that returns a sample from -1 to 1.
const bang = (seconds, low, rough) => [seconds, t => (noise() * rough + tone(t, low - t * low * 0.6) * (1 - rough)) * fade(t, seconds)]
const effects = {
  tap: [0.05, t => tone(t, 520) * fade(t, 0.05) * 0.22],
  no: [0.12, t => tone(t, 165) * fade(t, 0.12) * 0.3],
  order: notes([420, 560], 0.05, 0.14),
  bullets: [0.2, t => noise() * fade(t % 0.055, 0.055) * (t < 0.17 ? 0.32 : 0)],
  rocket: [0.45, t => noise() * Math.min(1, t * 14) * fade(t, 0.45) * 0.4],
  shell: bang(0.4, 120, 0.55), bomb: bang(0.9, 70, 0.6), fell: bang(0.5, 90, 0.7), razed: bang(1.2, 55, 0.65),
  placed: [0.25, t => (noise() * 0.4 + tone(t, 170 + (t > 0.1 ? 80 : 0))) * fade(t % 0.1, 0.1) * 0.5],
  built: notes([392, 523, 659], 0.09, 0.45), trained: notes([330, 440], 0.09, 0.3), studied: notes([523, 659, 784, 988], 0.08, 0.5),
  alarm: [0.7, t => tone(t, t % 0.35 < 0.18 ? 620 : 470) * 0.22 * fade(t, 0.8)],
  won: notes([392, 494, 587, 784], 0.16, 1.2), lost: notes([294, 262, 220, 147], 0.22, 1.2),
}
// A slow march: a low drum, a bass and a few brass notes. The tails wrap round, so the loop has no gap.
const TUNE = [220, 0, 0, 0, 262, 0, 294, 0, 330, 0, 0, 0, 294, 0, 262, 0, 247, 0, 0, 0, 294, 0, 247, 0, 220, 0, 0, 0, 0, 0, 0, 0]
const BASS = [110, 82, 98, 110]
function song(context) {
  const beat = 0.42, buffer = context.createBuffer(1, Math.floor(TUNE.length * beat * RATE), RATE), data = buffer.getChannelData(0)
  const add = (at, seconds, wave) => { const from = Math.floor(at * RATE); for (let i = 0; i < seconds * RATE; i++) data[(from + i) % data.length] += wave(i / RATE) }
  TUNE.forEach((hz, i) => {
    if (hz) add(i * beat, 1.3, t => (tone(t, hz) + tone(t, hz * 2) * 0.4 + tone(t, hz * 3) * 0.15) * Math.exp(-t * 2.4) * 0.07 * Math.min(1, t * 30))
    if (i % 8 === 0) add(i * beat, 3.3, t => tone(t, BASS[i / 8]) * Math.sin(t / 3.3 * 3.14) * 0.09)
    if (i % 4 === 0 || i % 16 === 14) add(i * beat, 0.3, t => tone(t, 70 - t * 90) * Math.exp(-t * 12) * 0.3)
  })
  return buffer
}

export function createSound(settings) {
  const bus = audio.audioBus(16), last = {}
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
    // Forty rifles at triple speed must not become a buzz.
    play(name, now = performance.now()) { if (now - (last[name] ?? -1e9) > 70) { last[name] = now; bus.clip(name) } },
    set() { bus.gain('sfx', settings.sound ? 0.8 : 0); if (settings.music) music(); else playing?.stop() },
    quiet: value => bus.suspend(value).then(() => { if (!value) music() }).catch(() => {}),
  }
}
