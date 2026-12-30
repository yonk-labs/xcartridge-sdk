// Four sounds, made from sine waves when the player first taps. No files to load.
import { audio } from './sdk.js'

const RATE = 22050
const notes = (list, gap, fade, level) => context => {
  const buffer = context.createBuffer(1, Math.ceil((list.length * gap + 0.3) * RATE), RATE), data = buffer.getChannelData(0)
  list.forEach((hz, n) => { for (let i = Math.floor(n * gap * RATE); i < data.length; i++) { const t = i / RATE - n * gap; data[i] += Math.sin(6.283 * hz * t) * Math.exp(-t * fade) * level * Math.min(1, t * 400) } })
  return buffer
}
const CLIPS = { pick: notes([660, 990], 0.05, 16, 0.2), home: notes([523, 659, 784, 1047], 0.07, 8, 0.2), angry: notes([233, 220, 233, 220], 0.05, 14, 0.3), sting: notes([330, 247, 165], 0.08, 9, 0.35), end: notes([784, 659, 523, 659, 784], 0.12, 6, 0.2) }

export function sounds() {
  const bus = audio.audioBus(8)
  let ready = false
  return {
    // Browsers only allow sound after a tap or a key.
    async wake() { if (ready) return; ready = true; try { await bus.unlock(); for (const [name, make] of Object.entries(CLIPS)) bus.prepare(name, make) } catch { ready = false } },
    play(name, level = 1) { if (CLIPS[name]) bus.clip(name, 'sfx', level) },
    on(yes) { bus.gain('sfx', yes ? 1 : 0) },
    quiet(value) { void bus.suspend(value).catch(() => {}) },
  }
}
