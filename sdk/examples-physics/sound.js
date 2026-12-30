// Every sound is made from sine waves and noise when the player first taps. No files to load.
import { audio } from './sdk.js'

const RATE = 22050, TAU = 6.283
const make = (seconds, voice) => context => { const buffer = context.createBuffer(1, Math.ceil(seconds * RATE), RATE), data = buffer.getChannelData(0); let low = 0; for (let i = 0; i < data.length; i++) { const t = i / RATE; low += (Math.random() * 2 - 1 - low) * 0.2; data[i] = voice(t, low) * Math.min(1, (data.length - i) / 300) } return buffer }
const notes = (list, gap) => make(list.length * gap + 0.4, t => list.reduce((sum, hz, i) => t < i * gap ? sum : sum + Math.sin(TAU * hz * (t - i * gap)) * Math.exp(-(t - i * gap) * 8) * 0.2, 0))
const CLIPS = {
  fire: make(0.45, (t, n) => Math.sin(TAU * (90 + 160 * t) * t) * Math.exp(-t * 9) * 0.5 + n * Math.exp(-t * 12) * 0.8), hit: make(0.2, (t, n) => Math.sin(TAU * 105 * t) * Math.exp(-t * 26) * 0.6 + n * Math.exp(-t * 40) * 0.7),
  break: make(0.35, (t, n) => n * Math.exp(-t * 11) * 1.6 * (Math.sin(t * 190) > -0.2 ? 1 : 0.2)), boom: make(1.1, (t, n) => Math.sin(TAU * (70 - 30 * t) * t) * Math.exp(-t * 4) * 0.7 + n * Math.exp(-t * 5) * 1.6),
  shoo: make(0.34, t => Math.sign(Math.sin(TAU * (520 - 380 * t) * t)) * Math.sin(TAU * 43 * t) * Math.exp(-t * 7) * 0.16), burst: make(0.22, (t, n) => n * Math.exp(-t * 18) * 1.3), puff: make(0.2, (t, n) => n * Math.exp(-t * 16) * 0.5),
  won: notes([523, 659, 784, 1047, 1319], 0.11), lost: notes([392, 330, 262], 0.18),
}
export function sounds() {
  const bus = audio.audioBus(12)
  let ready = false
  return {
    // Browsers only allow sound after a tap or a key.
    async wake() { if (ready) return; ready = true; try { await bus.unlock(); for (const [name, clip] of Object.entries(CLIPS)) bus.prepare(name, clip) } catch { ready = false } },
    play(name, level = 1) { if (CLIPS[name]) bus.clip(name, 'sfx', level) },
    on(yes) { bus.gain('sfx', yes ? 1 : 0) },
    quiet(value) { void bus.suspend(value).catch(() => {}) },
  }
}
