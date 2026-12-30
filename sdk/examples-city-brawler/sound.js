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

const thump = (hz, seconds, level) => both(slide(hz, hz * 0.35, seconds, level), hiss(seconds * 0.6, 0.35, 30, level * 0.9))
const CLIPS = {
  swish: hiss(0.13, 0.12, 14, 1), hit: thump(210, 0.11, 0.7), heavy: both(thump(150, 0.24, 1), clang(420, 0.12, 30, 0.12)), hurt: both(thump(260, 0.14, 0.6), slide(330, 190, 0.18, 0.25)),
  block: clang(640, 0.22, 16, 0.3), broken: both(clang(360, 0.4, 9, 0.35), hiss(0.2, 0.3, 14, 0.7)), stagger: notes([392, 330, 262], 0.06, 0.16), crash: both(thump(90, 0.5, 1.1), both(clang(180, 0.5, 8, 0.3), hiss(0.5, 0.2, 7, 1.2))),
  thud: thump(95, 0.2, 0.7), crate: both(hiss(0.24, 0.5, 16, 1), thump(170, 0.16, 0.6)), glass: both(clang(2300, 0.3, 14, 0.18), hiss(0.24, 0.9, 18, 0.5)), clang: clang(880, 0.35, 11, 0.24),
  grab: hiss(0.12, 0.2, 18, 0.9), take: clang(1200, 0.12, 30, 0.2), throw: both(hiss(0.3, 0.09, 8, 1.3), slide(180, 320, 0.2, 0.2)), jump: slide(190, 420, 0.13, 0.25), land: thump(120, 0.08, 0.35), spin: both(hiss(0.5, 0.1, 5, 1.5), notes([392, 523, 659, 784], 0.05, 0.12)),
  warn: clang(1480, 0.07, 45, 0.14), angry: growl(70, 0.7, 0.8), king: run([98, 98, 147, 98], 0.13, 0.28), hurl: hiss(0.2, 0.1, 11, 1), quake: both(thump(60, 0.8, 1.2), hiss(0.7, 0.08, 5, 1.4)), tired: slide(260, 140, 0.5, 0.18),
  door: both(thump(130, 0.18, 0.8), clang(230, 0.2, 18, 0.2)), cash: notes([1319, 1760], 0.05, 0.12), eat: notes([523, 659, 784], 0.07, 0.12), wind: notes([392, 523, 659, 1047], 0.08, 0.14), beaten: slide(240, 90, 0.22, 0.3),
  fall: slide(260, 50, 1, 0.5), again: run([330, 262, 196], 0.18, 0.18), go: notes([784, 784], 0.12, 0.13), buy: notes([1175, 1568, 2093], 0.06, 0.1), step: hiss(0.05, 0.12, 40, 0.5), flee: slide(420, 700, 0.25, 0.14),
  clear: run([196, 247, 294, 392], 0.1, 0.22), won: run([196, 247, 294, 392, 494, 587, 784], 0.12, 0.2, 0.9),
}
// Street music: a bass that jumps, claps on two and four, and a brass line that comes and goes.
const BEAT = 0.131, ROOT = [55, 55, 65.4, 73.4], BASS = [1, 0, 0, 1, 0, 2, 0, 1.5, 1, 0, 1, 0, 1.78, 0, 1.5, 0]
const BRASS = [0, 0, 0, 0, 0, 0, 4, 0, 4, 0, 0, 4.76, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 3.56, 0, 4, 0, 0, 0, 0, 0, 0, 0]
const tune = context => {
  const steps = 256, buffer = context.createBuffer(1, Math.floor(steps * BEAT * RATE), RATE), data = buffer.getChannelData(0)
  // Tails wrap round to the start, so the loop has no gap.
  const put = (at, wave) => { const from = Math.floor(at * RATE); for (let i = 0; i < wave.length; i++) data[(from + i) % data.length] += wave[i] }
  const made = new Map(), note = (hz, ...rest) => { const key = [hz, ...rest].join(); if (!made.has(key)) made.set(key, synth(hz, ...rest)); return made.get(key) }
  const noise = (long, fade, level) => Float32Array.from({ length: long }, (_, i) => (Math.random() - 0.5) * Math.exp(-i / fade) * level)
  const kick = Float32Array.from({ length: 2600 }, (_, i) => Math.sin(TAU * (46 * i / RATE + 1.8 * (1 - Math.exp(-i / 380)))) * Math.exp(-i / 780) * 0.24), clap = noise(2600, 620, 0.2), hat = noise(700, 130, 0.07)
  for (let i = 0; i < steps; i++) {
    const bar = i >> 4, root = ROOT[(bar >> 1) % 4], k = i % 16
    if (BASS[k]) put(i * BEAT, note(root * BASS[k], 0.19, 0.24, 0.2, 11))
    if (k === 0 || k === 6 || k === 10) put(i * BEAT, kick)
    if (k === 4 || k === 12) put(i * BEAT, clap)
    if (i % 2 === 0) put(i * BEAT, hat)
    if (bar % 8 > 3 && BRASS[i % 32]) for (const chord of [1, 1.26, 1.5]) put(i * BEAT, note(root * BRASS[i % 32] * chord, 0.24, 0.05, 0.5, 6))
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
