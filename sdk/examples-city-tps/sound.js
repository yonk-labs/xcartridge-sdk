// Every sound is made from waves and noise when the player first taps. No files to load.
import { audio } from './sdk.js'

const RATE = 22050, TAU = Math.PI * 2
// `voice(t)` gives a sample from -1 to 1 at t seconds.
const render = (seconds, voice) => context => {
  const buffer = context.createBuffer(1, Math.ceil(seconds * RATE), RATE), data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.max(-1, Math.min(1, voice(i / RATE))) * Math.min(1, (data.length - i) / 200)
  return buffer
}
const tone = (t, hz) => Math.sin(TAU * hz * t)
const saw = (t, hz) => tone(t, hz) + 0.5 * tone(t, hz * 2) + 0.33 * tone(t, hz * 3) + 0.25 * tone(t, hz * 4)
const metal = (t, hz) => tone(t, hz) + 0.6 * tone(t, hz * 2.76) + 0.35 * tone(t, hz * 5.4)
const slide = (from, to, seconds, level, voice = tone) => render(seconds, t => voice(t, from + (to - from) * t / seconds / 2) * Math.exp(-t * 5) * level)
const clang = (hz, seconds, fade, level) => render(seconds, t => metal(t, hz) * Math.exp(-t * fade) * level)
const notes = (list, gap, level) => render(list.length * gap + 0.35, t => list.reduce((sum, hz, i) => t < i * gap ? sum : sum + metal(t - i * gap, hz) * Math.exp(-(t - i * gap) * 9) * level, 0))
let last = 0
const hiss = (seconds, dull, fade, level) => render(seconds, t => (last += ((Math.random() * 2 - 1) - last) * dull) * Math.exp(-t * fade) * level)
const both = (a, b) => context => { const x = a(context), y = b(context), long = x.length > y.length ? x : y, other = long === x ? y : x, p = long.getChannelData(0), q = other.getChannelData(0); for (let i = 0; i < q.length; i++) p[i] = Math.max(-1, Math.min(1, p[i] + q[i])); return long }

// A cheap synthesizer: two saws a little out of tune, through a filter that closes.
const synth = (hz, seconds, level, open = 0.3, fade = 4) => {
  const out = new Float32Array(Math.ceil(seconds * RATE))
  let a = 0, b = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE, k = 0.02 + open * Math.exp(-t * fade)
    a += (((t * hz) % 1) + ((t * hz * 1.007) % 1) - 1 - a) * k; b += (a - b) * k
    out[i] = b * level * Math.min(1, i / 90, (out.length - i) / 500)
  }
  return out
}
const run = (list, gap, level, long = 0.6) => context => {
  const buffer = context.createBuffer(1, Math.ceil((list.length * gap + long) * RATE), RATE), data = buffer.getChannelData(0)
  list.forEach((hz, i) => synth(hz, long, level, 0.5, 6).forEach((v, k) => { data[Math.floor(i * gap * RATE) + k] += v }))
  return buffer
}
/** A throat: a low saw that wobbles, with breath in it. */
const growl = (hz, seconds, level) => both(render(seconds, t => saw(t, hz) * (0.6 + 0.4 * tone(t, 27)) * Math.sin(Math.PI * Math.min(1, t / seconds)) * level * 0.5), hiss(seconds, 0.2, 5, level * 0.5))

const CLIPS = {
  nailer: both(hiss(0.13, 0.6, 38, 1.3), clang(720, 0.1, 45, 0.35)), pump: both(hiss(0.6, 0.26, 8, 2.2), slide(115, 32, 0.38, 0.9)), smg: both(hiss(0.14, 0.42, 32, 1.4), slide(210, 70, 0.09, 0.5)), canister: hiss(0.3, 0.12, 9, 0.7),
  foe: both(hiss(0.16, 0.38, 26, 0.9), slide(180, 70, 0.1, 0.4)), spit: both(hiss(0.24, 0.1, 14, 1.1), slide(320, 120, 0.2, 0.25)), growl: growl(74, 0.45, 0.6), roar: growl(46, 0.9, 0.9), hit: both(hiss(0.08, 0.3, 50, 0.7), slide(190, 80, 0.08, 0.5)), break: both(hiss(0.3, 0.1, 12, 1), slide(150, 50, 0.4, 0.45)), burst: both(hiss(0.9, 0.1, 5, 2.2), slide(95, 28, 0.7, 0.8)),
  hurt: slide(210, 120, 0.2, 0.6), die: slide(240, 45, 1, 0.5), pick: notes([1568, 2093], 0.05, 0.09), empty: clang(1500, 0.05, 70, 0.2), reload: notes([700, 560, 940], 0.18, 0.06), windup: clang(1900, 0.09, 40, 0.16),
  door: both(hiss(0.3, 0.14, 10, 0.6), clang(210, 0.25, 14, 0.2)), shut: both(clang(280, 0.14, 26, 0.32), hiss(0.1, 0.2, 30, 0.5)), wake: growl(92, 0.3, 0.4), phase: both(growl(38, 1.3, 0.9), clang(98, 1.4, 2.6, 0.35)),
  dodge: both(hiss(0.32, 0.08, 7, 1.5), slide(150, 60, 0.2, 0.2)), kick: hiss(0.16, 0.2, 20, 0.7), cloth: hiss(0.13, 0.09, 22, 0.8), thud: both(hiss(0.09, 0.3, 40, 0.8), slide(150, 70, 0.09, 0.5)), pin: slide(1900, 800, 0.16, 0.12), search: both(hiss(0.28, 0.3, 11, 0.4), notes([988, 1319], 0.09, 0.09)), dodged: notes([1047, 1568, 2349], 0.045, 0.1), heal: notes([523, 659, 784], 0.08, 0.1), buy: notes([1175, 1568, 2093], 0.06, 0.09), chest: both(clang(330, 0.2, 18, 0.25), notes([784, 1047], 0.12, 0.09)), step: hiss(0.06, 0.13, 50, 0.45),
  phone: render(0.9, t => (tone(t, 440) + tone(t, 480)) * 0.12 * (t < 0.75 ? 0.7 + 0.3 * Math.sign(tone(t, 20)) : 0)), power: both(slide(40, 110, 1.6, 0.6, saw), clang(160, 0.5, 9, 0.5)),
  talk: run([220, 330], 0.08, 0.16, 0.4), taken: run([330, 330, 440], 0.1, 0.16, 0.4), clear: run([220, 277, 330, 440, 554], 0.09, 0.2), won: run([220, 277, 330, 440, 554, 659, 880], 0.12, 0.2, 0.9), again: run([330, 262, 196], 0.18, 0.18),
}
// Night music: a bass that runs in eighths, a slow high line, a soft beat, and the hum of the city.
const BEAT = 0.155, BASS = [55, 55, 43.65, 43.65, 65.4, 65.4, 49, 49], STEP = [1, 1, 2, 1, 1, 2, 1, 1.5]
const HIGH = [440, 0, 0, 523, 0, 0, 659, 0, 587, 0, 0, 523, 0, 0, 0, 0, 440, 0, 0, 349, 0, 0, 523, 0, 494, 0, 0, 392, 0, 0, 0, 0]
const tune = context => {
  const steps = BASS.length * 16, buffer = context.createBuffer(1, Math.floor(steps * BEAT * RATE), RATE), data = buffer.getChannelData(0)
  // Tails wrap round to the start, so the loop has no gap.
  const put = (at, wave) => { const from = Math.floor(at * RATE); for (let i = 0; i < wave.length; i++) data[(from + i) % data.length] += wave[i] }
  const made = new Map(), note = (hz, ...rest) => { const key = [hz, ...rest].join(); if (!made.has(key)) made.set(key, synth(hz, ...rest)); return made.get(key) }
  const kick = Float32Array.from({ length: 2600 }, (_, i) => Math.sin(TAU * (48 * i / RATE + 1.6 * (1 - Math.exp(-i / 420)))) * Math.exp(-i / 800) * 0.2), hat = Float32Array.from({ length: 900 }, (_, i) => (Math.random() - 0.5) * Math.exp(-i / 180) * 0.07)
  for (let i = 0; i < steps; i++) {
    put(i * BEAT, note(BASS[i >> 4] * STEP[i % 8], 0.2, 0.2, 0.13, 9))
    if (i % 8 === 0) put(i * BEAT, kick)
    if (i % 4 === 2) put(i * BEAT, hat)
    const hz = HIGH[(i >> 1) % HIGH.length]
    if (hz && i % 2 === 0) put(i * BEAT, note(hz, 1.1, 0.075, 0.2, 2.5))
    if (i % 32 === 0) for (const k of [2, 3, 4]) put(i * BEAT, note(BASS[i >> 4] * k, 4.9, 0.05, 0.05, 0.4))
  }
  return buffer
}

export function sounds() {
  const bus = audio.audioBus(16)
  let ready = false, playing = null, musicOn = true, context, song
  function music() {
    if (!song || playing || !musicOn) return
    const source = context.createBufferSource()
    source.buffer = song
    source.loop = true
    if (bus.play(source, 'music', 0.6)) { playing = source; source.onended = () => { playing = null } }
  }
  return {
    // Browsers only allow sound after a finger comes up or a key goes down.
    async wake() {
      if (ready) return
      ready = true
      try {
        context = await bus.unlock()
        for (const [name, make] of Object.entries(CLIPS)) {
          bus.prepare(name, make)
          // One at a time, so the first shot does not wait for all of them.
          await new Promise(done => setTimeout(done))
        }
        song = tune(context)
        music()
      } catch { ready = false }
    },
    play(name, level = 1) { bus.clip(name, 'sfx', level) },
    effects(on) { bus.gain('sfx', on ? 1 : 0) },
    music(on) { musicOn = on; if (on) music(); else playing?.stop() },
    quiet(value) { void bus.suspend(value).then(() => { if (!value) music() }).catch(() => {}) },
  }
}
