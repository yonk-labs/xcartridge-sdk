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
const metal = (t, hz) => tone(t, hz) + 0.6 * tone(t, hz * 2.76) + 0.35 * tone(t, hz * 5.4)
const slide = (from, to, seconds, level, voice = tone) => render(seconds, t => voice(t, from + (to - from) * t / seconds / 2) * Math.exp(-t * 5) * level)
const clang = (hz, seconds, fade, level) => render(seconds, t => metal(t, hz) * Math.exp(-t * fade) * level)
const notes = (list, gap, level) => render(list.length * gap + 0.35, t => list.reduce((sum, hz, i) => t < i * gap ? sum : sum + metal(t - i * gap, hz) * Math.exp(-(t - i * gap) * 9) * level, 0))
let last = 0
const hiss = (seconds, dull, fade, level) => render(seconds, t => (last += ((Math.random() * 2 - 1) - last) * dull) * Math.exp(-t * fade) * level)
const both = (a, b) => context => { const x = a(context), y = b(context), long = x.length > y.length ? x : y, other = long === x ? y : x, p = long.getChannelData(0), q = other.getChannelData(0); for (let i = 0; i < q.length; i++) p[i] = Math.max(-1, Math.min(1, p[i] + q[i])); return long }

const CLIPS = {
  rivet: both(hiss(0.12, 0.5, 38, 0.6), slide(420, 90, 0.12, 0.5)), fan: hiss(0.45, 0.35, 9, 1), spring: slide(140, 620, 0.35, 0.45, metal),
  hit: clang(740, 0.12, 34, 0.18), break: both(hiss(0.5, 0.25, 9, 0.8), clang(310, 0.6, 8, 0.22)), burst: both(hiss(0.7, 0.12, 6, 1.6), slide(120, 40, 0.5, 0.6)),
  hurt: slide(240, 110, 0.25, 0.5), die: slide(330, 50, 1, 0.45), pick: notes([784, 1175], 0.07, 0.13), key: notes([659, 880, 1319], 0.09, 0.14),
  door: both(hiss(0.5, 0.08, 6, 1.2), slide(90, 60, 0.4, 0.3)), locked: notes([196, 165], 0.11, 0.2), empty: clang(1300, 0.06, 60, 0.15), reload: notes([420, 520, 640], 0.32, 0.1),
  wake: notes([330, 415], 0.06, 0.12), windup: slide(300, 900, 0.3, 0.16), phase: clang(196, 1.6, 2.4, 0.4), alarm: notes([880, 660, 880, 660], 0.13, 0.12), lamp: notes([523, 659, 784], 0.09, 0.14),
  won: notes([523, 659, 784, 1047, 784, 1047], 0.13, 0.14), lost: notes([392, 330, 262, 196], 0.2, 0.14), step: hiss(0.06, 0.12, 50, 0.5), dodge: hiss(0.22, 0.14, 13, 0.6), kick: both(hiss(0.14, 0.2, 22, 0.7), clang(190, 0.25, 16, 0.3)),
}
// A slow loop: two clocks that tick against each other, a low hum and a music box that keeps losing its place.
const BOX = [440, 0, 523, 0, 659, 0, 0, 0, 587, 0, 523, 0, 494, 0, 0, 0, 440, 0, 349, 0, 415, 0, 0, 0, 494, 0, 415, 0, 440, 0, 0, 0], BEAT = 0.36
const LOW = [110, 110, 87.3, 82.4]
const tune = context => {
  const seconds = BOX.length * BEAT, buffer = context.createBuffer(1, Math.floor(seconds * RATE), RATE), data = buffer.getChannelData(0)
  // Tails wrap round to the start, so the loop has no gap.
  const put = (at, long, voice) => { const from = Math.floor(at * RATE); for (let i = 0; i < RATE * long; i++) data[(from + i) % data.length] += voice(i / RATE) }
  BOX.forEach((hz, i) => {
    if (hz) put(i * BEAT, 1.2, t => metal(t, hz) * Math.exp(-t * 4) * 0.045 * Math.min(1, t * 400))
    put(i * BEAT, 0.05, t => tone(t, i % 2 ? 1900 : 2500) * Math.exp(-t * 120) * 0.09)
    if (i % 8 === 0) put(i * BEAT, BEAT * 8, t => (tone(t, LOW[i / 8]) + 0.4 * tone(t, LOW[i / 8] * 1.5)) * Math.min(1, t * 2, (BEAT * 8 - t) * 2) * 0.09)
  })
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
