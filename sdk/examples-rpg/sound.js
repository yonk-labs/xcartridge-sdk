// Small synthesized effects through the SDK audio bus. Each clip is rendered once, after the first tap.
import { audio } from './sdk.js'

// Each effect: seconds, then a function of time that returns a sample from -1 to 1.
const tone = (t, hz) => Math.sin(t * hz * 6.2832)
const fade = (t, length) => Math.max(0, 1 - t / length) ** 2
const noise = () => Math.random() * 2 - 1
const tune = (notes, each, length) => [length, t => { const n = Math.min(notes.length - 1, Math.floor(t / each)); return tone(t, notes[n]) * fade(t - n * each, length - n * each) * 0.4 }]
const effects = {
  tap: [0.05, t => tone(t, 520) * fade(t, 0.05) * 0.25],
  step: [0.06, t => (noise() * 0.4 + tone(t, 90)) * fade(t, 0.06) * 0.25],
  talk: [0.06, t => tone(t, 330 + t * 900) * fade(t, 0.06) * 0.16],
  swing: [0.14, t => noise() * Math.sin(t / 0.14 * 3.14) * 0.3],
  hit: [0.18, t => (noise() * 0.6 + tone(t, 150 - t * 400)) * fade(t, 0.18) * 0.7],
  weak: [0.26, t => (noise() * 0.5 + tone(t, 210 - t * 300) + tone(t, 640) * 0.4) * fade(t, 0.26) * 0.6],
  fall: [0.45, t => tone(t, 190 - t * 260) * fade(t, 0.45) * 0.6],
  heal: tune([523, 659, 784], 0.12, 0.5),
  ward: [0.3, t => (tone(t, 392) + tone(t, 588) * 0.5) * fade(t, 0.3) * 0.3],
  bell: [1.8, t => (tone(t, 196) + tone(t, 392.6) * 0.5 + tone(t, 531) * 0.3) * fade(t, 1.8) * 0.45],
  fire: [1, t => (noise() * 0.25 + tone(t, 110 + t * 60) * 0.5) * Math.min(1, t * 8) * fade(t, 1)],
  found: tune([587, 784], 0.09, 0.32),
  made: [0.35, t => (tone(t, 1180) * 0.4 + noise() * 0.3) * fade(t % 0.17, 0.17) * 0.5],
  level: tune([392, 523, 659, 784], 0.11, 0.8),
  won: tune([392, 494, 587, 784], 0.16, 1.1),
  lost: tune([294, 262, 220, 147], 0.22, 1.2),
}

export function createSound(on) {
  const bus = audio.audioBus(10)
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
