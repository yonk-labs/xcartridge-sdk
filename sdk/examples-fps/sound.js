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

const CLIPS = {
  bolt: both(hiss(0.12, 0.5, 38, 0.6), slide(520, 110, 0.13, 0.5)), arc: both(hiss(0.35, 0.9, 11, 0.5), slide(90, 70, 0.35, 0.7, saw)), flare: both(hiss(0.5, 0.2, 7, 1.1), slide(260, 90, 0.3, 0.4)),
  hit: clang(740, 0.12, 34, 0.18), break: both(hiss(0.5, 0.25, 9, 0.8), slide(700, 60, 0.6, 0.35, saw)), burst: both(hiss(0.8, 0.1, 5, 1.7), slide(110, 36, 0.6, 0.7)),
  hurt: slide(240, 110, 0.25, 0.5), die: slide(330, 50, 1, 0.45), pick: notes([784, 1175], 0.07, 0.13), key: notes([659, 880, 1319], 0.09, 0.14),
  door: both(hiss(0.5, 0.3, 7, 0.5), slide(70, 130, 0.4, 0.35)), locked: notes([196, 165], 0.11, 0.2), empty: clang(1300, 0.06, 60, 0.15), reload: notes([420, 520, 640], 0.32, 0.1),
  wake: notes([880, 1109], 0.05, 0.1), windup: slide(300, 1100, 0.3, 0.16), phase: both(clang(150, 1.6, 2.4, 0.4), hiss(0.9, 0.15, 4, 1)), alarm: notes([880, 660, 880, 660], 0.13, 0.12), heater: notes([392, 523, 659], 0.09, 0.14),
  won: notes([523, 659, 784, 1047, 784, 1047], 0.13, 0.14), lost: notes([392, 330, 262, 196], 0.2, 0.14), step: hiss(0.07, 0.3, 45, 0.35), dodge: hiss(0.22, 0.2, 13, 0.6), kick: both(hiss(0.14, 0.25, 22, 0.6), clang(170, 0.25, 16, 0.3)),
}
// A slow loop: wind, a low hum, and a far signal that repeats a little differently each time.
const CALL = [659, 0, 659, 784, 0, 0, 494, 0, 0, 0, 0, 0, 587, 0, 587, 740, 0, 0, 440, 0, 0, 0, 0, 0, 659, 0, 659, 988, 0, 784, 0, 0], BEAT = 0.4
const LOW = [82.4, 98, 73.4, 82.4]
const tune = context => {
  const seconds = CALL.length * BEAT, buffer = context.createBuffer(1, Math.floor(seconds * RATE), RATE), data = buffer.getChannelData(0)
  // Tails wrap round to the start, so the loop has no gap.
  const put = (at, long, voice) => { const from = Math.floor(at * RATE); for (let i = 0; i < RATE * long; i++) data[(from + i) % data.length] += voice(i / RATE) }
  CALL.forEach((hz, i) => {
    if (hz) for (const [late, level] of [[0, 0.05], [0.3, 0.02], [0.6, 0.008]]) put(i * BEAT + late, 0.9, t => (tone(t, hz) + 0.3 * tone(t, hz * 2)) * Math.exp(-t * 6) * level * Math.min(1, t * 300))
    if (i % 8 === 0) put(i * BEAT, BEAT * 8, t => (tone(t, LOW[i / 8]) + 0.5 * tone(t, LOW[i / 8] * 1.5) + 0.25 * tone(t, LOW[i / 8] * 2.01)) * Math.min(1, t * 1.5, (BEAT * 8 - t) * 1.5) * 0.085)
  })
  let wind = 0
  // Whole waves per loop, so the gusts meet at the ends.
  for (let i = 0; i < data.length; i++) { wind += ((Math.random() * 2 - 1) - wind) * 0.03; data[i] += wind * (0.35 + 0.25 * Math.sin(TAU * 2 * i / data.length)) }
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
