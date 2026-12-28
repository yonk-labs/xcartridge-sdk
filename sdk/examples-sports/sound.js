// Every sound is made here from tones and noise, so there are no audio files to load.
import { audio } from './sdk.js'

const buffer = (context, seconds, wave) => {
  const rate = context.sampleRate, clip = context.createBuffer(1, Math.ceil(rate * seconds), rate), data = clip.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = wave(i / rate, i / data.length)
  return clip
}
const tone = (t, hz) => Math.sin(t * hz * Math.PI * 2)
const hiss = () => Math.random() * 2 - 1
// Noise with the sharp edge taken off, for crowds and nets.
const soft = weight => { let last = 0; return () => (last += (hiss() - last) * weight) }

const clips = {
  tap: c => buffer(c, 0.05, (t, x) => tone(t, 520) * (1 - x) ** 3 * 0.4),
  bounce: c => buffer(c, 0.12, (t, x) => tone(t, 110 - 60 * x) * (1 - x) ** 4),
  swish: c => { const n = soft(0.5); return buffer(c, 0.32, (t, x) => n() * Math.sin(x * Math.PI) ** 2 * 0.9) },
  clank: c => buffer(c, 0.22, (t, x) => (tone(t, 410) + tone(t, 673)) * (1 - x) ** 5 * 0.4),
  whistle: c => buffer(c, 0.38, (t, x) => tone(t, 2350 + 90 * Math.sign(tone(t, 28))) * Math.min(1, (1 - x) * 6, x * 30) * 0.25),
  buzzer: c => buffer(c, 0.8, (t, x) => (Math.sign(tone(t, 196)) + Math.sign(tone(t, 247))) * Math.min(1, (1 - x) * 8) * 0.16),
  crowd: c => { const n = soft(0.12); return buffer(c, 1.6, (t, x) => n() * Math.sin(Math.min(1, x * 3) * Math.PI / 2) * (1 - x) ** 1.4 * 2.2) },
  cheer: c => { const n = soft(0.2); return buffer(c, 2.6, (t, x) => n() * Math.min(1, x * 6) * (1 - x) * (1.6 + 0.4 * tone(t, 5))) },
}

export function sounds(on) {
  const bus = audio.audioBus()
  bus.gain('master', on ? 1 : 0)
  return {
    // Browsers only allow sound after a tap, so call this from one.
    async unlock() {
      try { await bus.unlock(); for (const [name, make] of Object.entries(clips)) bus.prepare(name, make) } catch { /* no sound on this device */ }
    },
    play(name, level = 0.6) { bus.clip(name, 'sfx', level) },
    set(value) { bus.gain('master', value ? 1 : 0) },
    hush(value) { bus.suspend(value).catch(() => {}) },
  }
}
