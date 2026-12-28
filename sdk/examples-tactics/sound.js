// Small synthesized effects through the SDK audio bus. Each clip is rendered once, after the first tap.
import { audio } from './sdk.js'

// Each effect: seconds, then a function of time that returns a sample from -1 to 1.
const tone = (t, hz) => Math.sin(t * hz * 6.2832)
const fade = (t, length) => Math.max(0, 1 - t / length) ** 2
const noise = () => Math.random() * 2 - 1
const effects = {
  tap: [0.05, t => tone(t, 620) * fade(t, 0.05) * 0.3],
  step: [0.07, t => (noise() * 0.5 + tone(t, 90)) * fade(t, 0.07) * 0.35],
  swing: [0.14, t => noise() * Math.sin(t / 0.14 * 3.14) * 0.3],
  shot: [0.16, t => (tone(t, 900 - t * 4200) * 0.4 + noise() * 0.3) * fade(t, 0.16)],
  hit: [0.18, t => (noise() * 0.6 + tone(t, 150 - t * 400)) * fade(t, 0.18) * 0.7],
  miss: [0.18, t => noise() * Math.sin(t / 0.18 * 3.14) * 0.14],
  fall: [0.45, t => tone(t, 190 - t * 260) * fade(t, 0.45) * 0.6],
  blast: [0.6, t => (noise() * 0.7 + tone(t, 70)) * fade(t, 0.6) * 0.8],
  magic: [0.35, t => (tone(t, 520 + t * 900) + tone(t, 780 + t * 900) * 0.5) * fade(t, 0.35) * 0.3],
  heal: [0.5, t => (tone(t, t < 0.15 ? 523 : t < 0.3 ? 659 : 784)) * fade(t, 0.5) * 0.35],
  round: [0.4, t => (tone(t, 147) + tone(t, 220) * 0.5) * fade(t, 0.4) * 0.4],
  won: [1.1, t => tone(t, [392, 494, 587, 784][Math.min(3, Math.floor(t / 0.16))]) * fade(t, 1.1) * 0.45],
  lost: [1.1, t => tone(t, [294, 262, 220, 147][Math.min(3, Math.floor(t / 0.22))]) * fade(t, 1.1) * 0.45],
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
