// Every sound is made from sine and noise when the player first taps. No files to load.
import { audio } from './sdk.js'

const RATE = 22050
// `voice(t)` gives a sample from -1 to 1 at t seconds.
const render = (seconds, voice) => context => {
  const buffer = context.createBuffer(1, Math.ceil(seconds * RATE), RATE), data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = voice(i / RATE) * Math.min(1, (data.length - i) / 200)
  return buffer
}
const TAU = Math.PI * 2
const soft = (t, hz) => Math.sin(TAU * hz * t) + 0.3 * Math.sin(TAU * hz * 2 * t)
const slide = (from, to, seconds, level) => render(seconds, t => soft(t, from + (to - from) * t / seconds / 2) * Math.exp(-t * 5) * level)
const notes = (list, gap, level) => render(list.length * gap + 0.35, t => list.reduce((sum, hz, i) =>
  t < i * gap ? sum : sum + soft(t - i * gap, hz) * Math.exp(-(t - i * gap) * 9) * level, 0))
let last = 0
const hiss = (seconds, dull, fade, level) => render(seconds, t => (last += ((Math.random() * 2 - 1) - last) * dull) * Math.exp(-t * fade) * level)

const CLIPS = {
  jump: slide(300, 620, 0.2, 0.22), spring: slide(220, 1100, 0.4, 0.25), stomp: slide(520, 130, 0.18, 0.35),
  land: hiss(0.12, 0.12, 28, 0.9), puff: hiss(0.25, 0.3, 14, 0.25), thunder: hiss(0.9, 0.06, 4, 1.4),
  pickup: notes([784, 1175], 0.07, 0.2), light: notes([523, 659, 784], 0.09, 0.18), die: slide(420, 90, 0.5, 0.3),
  win: notes([523, 659, 784, 1047, 784, 1047], 0.13, 0.2), tap: slide(500, 560, 0.06, 0.15),
}
// A slow eight bar tune: plucked chords and a melody over them.
const CHORDS = [[196, 247, 294], [165, 196, 247], [131, 165, 196], [147, 185, 220]]
const MELODY = [587, 0, 494, 587, 659, 0, 587, 0, 494, 0, 440, 494, 392, 0, 0, 0, 523, 0, 494, 440, 392, 0, 440, 0, 494, 440, 392, 370, 440, 0, 0, 0]
const BEAT = 0.42
const tune = context => {
  const seconds = MELODY.length * BEAT, buffer = context.createBuffer(1, Math.floor(seconds * RATE), RATE), data = buffer.getChannelData(0)
  const pluck = (at, hz, level, fade) => {
    const from = Math.floor(at * RATE)
    // Tails wrap round to the start, so the loop has no gap.
    for (let i = 0; i < RATE * 1.4; i++) data[(from + i) % data.length] += soft(i / RATE, hz) * Math.exp(-i / RATE * fade) * level * Math.min(1, i / 60)
  }
  MELODY.forEach((hz, i) => {
    if (hz) pluck(i * BEAT, hz, 0.1, 3.2)
    const chord = CHORDS[Math.floor(i / 4) % 4]
    pluck(i * BEAT, chord[[0, 2, 1, 2][i % 4]], 0.09, 4)
  })
  return buffer
}

export function sounds() {
  const bus = audio.audioBus(14)
  let ready = false, playing = null, musicOn = true
  function music() {
    if (!ready || playing || !musicOn) return
    const source = context.createBufferSource()
    source.buffer = song
    source.loop = true
    if (bus.play(source, 'music', 0.6)) { playing = source; source.onended = () => { playing = null } }
  }
  let context, song
  return {
    // Browsers only allow sound after a tap or a key.
    async wake() {
      if (ready) return
      ready = true
      try {
        context = await bus.unlock()
        for (const [name, make] of Object.entries(CLIPS)) bus.prepare(name, make)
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
