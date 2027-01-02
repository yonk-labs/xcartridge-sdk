// Every sound is made from sine and noise when the player first taps. No files to load.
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

// A plucked string: a short noise that runs round a loop and gets duller each time.
const pluck = (hz, seconds, level) => {
  const n = Math.round(RATE / hz), loop = Float32Array.from({ length: n }, () => Math.random() * 2 - 1), out = new Float32Array(Math.ceil(seconds * RATE))
  for (let i = 0; i < out.length; i++) { const k = i % n; out[i] = loop[k] * level; loop[k] = (loop[k] + loop[(k + 1) % n]) * 0.4985 }
  return out
}
const strum = (list, gap, level) => context => {
  const buffer = context.createBuffer(1, Math.ceil((list.length * gap + 0.9) * RATE), RATE), data = buffer.getChannelData(0)
  list.forEach((hz, i) => pluck(hz, 0.9, level).forEach((v, k) => { data[Math.floor(i * gap * RATE) + k] += v * Math.min(1, (0.9 * RATE - k) / 900) }))
  return buffer
}

const hooves = (beats, level) => render(beats.at(-1) + 0.12, t => beats.reduce((sum, at, i) => t < at ? sum : sum + (tone(t - at, 310 - i * 40) * 0.6 + tone(t - at, 142) * 0.7 + (Math.random() - 0.5) * 0.5) * Math.exp(-(t - at) * 62) * level, 0))
/** High, shaking, and falling away. */
const whinny = (seconds, level) => { let turn = 0; return render(seconds, t => { const k = t / seconds; turn += (980 - 520 * k + 70 * Math.sin(TAU * 13 * t)) / RATE; return saw(turn, 1) * 0.5 * (0.55 + 0.45 * Math.sin(TAU * 13 * t)) * Math.min(1, t * 18) * (1 - k) * level }) }

const CLIPS = {
  revolver: both(hiss(0.32, 0.45, 15, 1.5), slide(190, 45, 0.2, 0.7)), shotgun: both(hiss(0.55, 0.28, 9, 2.1), slide(120, 34, 0.35, 0.9)), rifle: both(hiss(0.7, 0.55, 9, 1.4), slide(260, 50, 0.25, 0.8)), dynamite: hiss(0.3, 0.12, 9, 0.7),
  foe: both(hiss(0.25, 0.35, 17, 0.9), slide(150, 50, 0.15, 0.4)), hit: both(hiss(0.08, 0.35, 50, 0.7), slide(210, 90, 0.08, 0.5)), break: both(hiss(0.3, 0.12, 12, 1), slide(170, 60, 0.35, 0.4)), burst: both(hiss(1.1, 0.09, 4, 2.4), slide(90, 26, 0.8, 0.9)),
  hurt: slide(210, 120, 0.2, 0.6), die: slide(240, 45, 1, 0.5), pick: notes([1319, 1760], 0.05, 0.1), empty: clang(1500, 0.05, 70, 0.2), reload: notes([900, 760, 1020], 0.2, 0.06), windup: clang(2100, 0.08, 45, 0.16),
  door: both(hiss(0.35, 0.12, 9, 0.6), slide(95, 160, 0.4, 0.16, saw)), shut: both(clang(320, 0.12, 30, 0.3), hiss(0.1, 0.2, 30, 0.5)), wake: notes([330, 392], 0.06, 0.14), phase: both(clang(110, 1.4, 2.6, 0.4), hiss(0.7, 0.15, 5, 0.9)),
  drink: notes([392, 440, 523], 0.08, 0.1), buy: notes([1175, 1568, 2093], 0.06, 0.09), chest: both(slide(130, 210, 0.3, 0.2, saw), notes([784, 1047], 0.12, 0.09)), step: hiss(0.07, 0.16, 45, 0.5), kick: hiss(0.16, 0.2, 20, 0.7), cloth: hiss(0.13, 0.09, 22, 0.8), thud: both(hiss(0.09, 0.3, 40, 0.8), slide(150, 70, 0.09, 0.5)), pin: slide(1900, 800, 0.16, 0.12), dodge: hiss(0.22, 0.14, 13, 0.6), search: both(hiss(0.28, 0.3, 11, 0.4), notes([988, 1319], 0.09, 0.09)),
  // Hooves: a hollow knock with a little dirt in it. One for a walk, two for a trot, three for a gallop.
  hoof: hooves([0], 0.4), trot: hooves([0, 0.13], 0.42), gallop: hooves([0, 0.075, 0.17], 0.5), whinny: whinny(0.95, 0.22), mount: both(hooves([0.16, 0.3], 0.35), hiss(0.2, 0.09, 14, 0.7)), dismount: both(hooves([0.1], 0.2), hiss(0.16, 0.09, 20, 0.8)), ram: both(hiss(0.14, 0.25, 26, 1), slide(130, 55, 0.16, 0.7)),
  talk: strum([220, 294], 0.08, 0.2), taken: strum([196, 247, 294, 392], 0.07, 0.24), clear: strum([247, 330, 392, 494, 659], 0.11, 0.28), won: strum([196, 247, 294, 392, 494, 587, 784], 0.13, 0.3), again: strum([330, 262, 220], 0.2, 0.24),
}
// A slow walk on one guitar: a low string on the beat, a few high notes that leave room, and wind behind it.
const BEAT = 0.42, LOW = [82.4, 82.4, 98, 110, 82.4, 82.4, 73.4, 61.7]
const HIGH = [330, 0, 392, 0, 494, 0, 0, 440, 392, 0, 0, 0, 330, 0, 0, 0, 294, 0, 330, 0, 392, 0, 0, 0, 440, 0, 494, 0, 0, 0, 0, 0, 587, 0, 494, 0, 440, 0, 0, 392, 440, 0, 0, 0, 392, 0, 330, 0, 294, 0, 0, 294, 330, 0, 0, 0, 247, 0, 0, 0, 0, 0, 0, 0]
const tune = context => {
  const seconds = HIGH.length * BEAT, buffer = context.createBuffer(1, Math.floor(seconds * RATE), RATE), data = buffer.getChannelData(0)
  // Tails wrap round to the start, so the loop has no gap.
  const put = (at, wave) => { const from = Math.floor(at * RATE); for (let i = 0; i < wave.length; i++) data[(from + i) % data.length] += wave[i] * Math.min(1, (wave.length - i) / 2000) }
  HIGH.forEach((hz, i) => {
    if (hz) put(i * BEAT, pluck(hz, 1.8, 0.1))
    if (i % 4 === 0) put(i * BEAT, pluck(LOW[Math.floor(i / 8)], 1.9, 0.15))
    if (i % 4 === 2) put(i * BEAT, pluck(LOW[Math.floor(i / 8)] * 1.5, 1.2, 0.07))
  })
  let wind = 0
  // Whole waves per loop, so the gusts meet at the ends.
  for (let i = 0; i < data.length; i++) { wind += ((Math.random() * 2 - 1) - wind) * 0.02; data[i] += wind * (0.22 + 0.16 * Math.sin(TAU * 2 * i / data.length)) }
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
    if (bus.play(source, 'music', 0.7)) { playing = source; source.onended = () => { playing = null } }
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
