// Small synthesized effects through the SDK audio bus. Each clip is rendered once, after the first tap.
import { audio } from './sdk.js'

// Each effect: seconds, then a function of time that returns a sample from -1 to 1.
const tone = (t, hz) => Math.sin(t * hz * 6.2832)
const fade = (t, length) => Math.max(0, 1 - t / length) ** 2
const noise = () => Math.random() * 2 - 1
const effects = {
  tap: [0.05, t => tone(t, 520) * fade(t, 0.05) * 0.25],
  card: [0.09, t => noise() * Math.sin(t / 0.09 * 3.14) * 0.22],
  hit: [0.2, t => (noise() * 0.6 + tone(t, 130 - t * 300)) * fade(t, 0.2) * 0.6],
  block: [0.14, t => (tone(t, 340) + tone(t, 510) * 0.5) * fade(t, 0.14) * 0.3],
  guard: [0.16, t => (tone(t, 210 + t * 500) + noise() * 0.15) * fade(t, 0.16) * 0.35],
  ouch: [0.3, t => (noise() * 0.6 + tone(t, 80)) * fade(t, 0.3) * 0.7],
  thunder: [0.9, t => (noise() * (0.5 + 0.5 * tone(t, 9)) + tone(t, 48)) * fade(t, 0.9) * 0.6],
  sink: [0.6, t => (tone(t, 170 - t * 180) + noise() * 0.25) * fade(t, 0.6) * 0.45],
  coin: [0.35, t => tone(t, t < 0.08 ? 880 : 1175) * fade(t, 0.35) * 0.25],
  bell: [0.8, t => (tone(t, 392) + tone(t, 1047) * 0.35) * fade(t, 0.8) * 0.3],
  won: [1.2, t => tone(t, [294, 370, 440, 587][Math.min(3, Math.floor(t / 0.17))]) * fade(t, 1.2) * 0.45],
  lost: [1.2, t => tone(t, [220, 196, 165, 110][Math.min(3, Math.floor(t / 0.24))]) * fade(t, 1.2) * 0.45],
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
