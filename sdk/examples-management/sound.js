// Every sound is made here in code. Each clip is rendered once, after the first tap, and played on the SDK audio bus.
import { audio } from './sdk.js'

const tone = (t, hz) => Math.sin(t * hz * 6.2832)
const fade = (t, length) => Math.max(0, 1 - t / length) ** 2
const noise = () => Math.random() * 2 - 1
// A plucked string, for the little tunes.
const pluck = (t, hz) => (tone(t, hz) + tone(t, hz * 2) * 0.4 + tone(t, hz * 3) * 0.15) * Math.exp(-t * 7)
const tune = (notes, gap) => t => notes.reduce((n, hz, i) => n + (t >= i * gap ? pluck(t - i * gap, hz) : 0), 0) * 0.26
const effects = {
  tap: [0.05, t => tone(t, 520) * fade(t, 0.05) * 0.25],
  coin: [0.22, t => (tone(t, t < 0.06 ? 1320 : 1760) + tone(t, 2640) * 0.3) * fade(t, 0.22) * 0.16],
  open: [0.5, t => (pluck(t, 660) + (t > 0.12 ? pluck(t - 0.12, 880) : 0)) * 0.35],
  build: [0.5, t => [0, 0.16, 0.32].reduce((n, at) => n + (t >= at ? (noise() * 0.5 + tone(t - at, 170)) * fade(t - at, 0.1) : 0), 0) * 0.45],
  close: [0.3, t => (noise() * 0.3 + tone(t, 130 - t * 160)) * fade(t, 0.3) * 0.5],
  knock: [0.5, t => [0, 0.17].reduce((n, at) => n + (t >= at ? tone(t - at, 210) * fade(t - at, 0.09) : 0), 0) * 0.7],
  week: [0.9, t => (tone(t, 523) + tone(t, 1046) * 0.4 + tone(t, 1570) * 0.2) * Math.exp(-t * 5) * 0.28],
  rival: [0.6, tune([220, 208, 165], 0.15)],
  fair: [1.6, tune([392, 494, 587, 494, 587, 784, 740, 784], 0.15)],
  cat: [0.7, t => tone(t, 27) * noise() * Math.sin(t / 0.7 * 3.14) * 0.35],
  good: [0.9, tune([523, 659, 784], 0.13)],
  bad: [0.9, tune([330, 294, 247], 0.17)],
  won: [2, tune([392, 523, 659, 784, 659, 784, 1046], 0.19)],
  lost: [1.6, tune([392, 349, 311, 262], 0.28)],
}

export function createSound(on) {
  const bus = audio.audioBus(12)
  bus.gain('sfx', on ? 0.8 : 0)
  return {
    async unlock() {
      try {
        const context = await bus.unlock()
        for (const [name, [seconds, wave]] of Object.entries(effects)) bus.prepare(name, () => {
          const buffer = context.createBuffer(1, Math.ceil(seconds * context.sampleRate), context.sampleRate), data = buffer.getChannelData(0)
          for (let i = 0; i < data.length; i++) data[i] = wave(i / context.sampleRate)
          return buffer
        })
      } catch { /* no sound on this device */ }
    },
    play: name => bus.clip(name),
    set: value => bus.gain('sfx', value ? 0.8 : 0),
    suspend: value => bus.suspend(value).catch(() => {}),
  }
}
