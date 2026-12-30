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

const CLIPS = {
  swing: hiss(0.16, 0.3, 16, 0.7), hit: both(clang(430, 0.16, 26, 0.3), hiss(0.1, 0.3, 36, 0.8)), bone: both(hiss(0.09, 0.6, 40, 0.7), slide(700, 260, 0.12, 0.3)), miss: hiss(0.2, 0.18, 14, 0.4), bow: both(hiss(0.18, 0.5, 20, 0.5), slide(320, 150, 0.12, 0.4)), knife: both(hiss(0.12, 0.6, 30, 0.4), clang(1900, 0.1, 40, 0.1)),
  light: both(notes([880, 1175, 1568], 0.04, 0.09), hiss(0.4, 0.5, 8, 0.2)), fire: hiss(0.9, 0.14, 4, 1.7), guard: both(clang(260, 0.4, 9, 0.3), hiss(0.06, 0.4, 50, 0.6)), dash: hiss(0.25, 0.4, 9, 0.4), heal: notes([523, 659, 784], 0.07, 0.11), fall: both(slide(180, 60, 0.4, 0.5), hiss(0.25, 0.1, 10, 0.8)),
  wake: notes([392, 311], 0.1, 0.16), mark: both(slide(70, 130, 0.7, 0.6, saw), hiss(0.5, 0.08, 4, 0.8)), charge: both(hiss(0.6, 0.1, 5, 2), slide(110, 40, 0.5, 0.7)), rise: slide(90, 240, 0.7, 0.4, saw), turn: notes([392, 523], 0.1, 0.13), foe: notes([262, 208], 0.12, 0.14),
  tap: clang(760, 0.05, 60, 0.12), door: both(hiss(0.35, 0.12, 9, 0.6), slide(95, 160, 0.4, 0.16, saw)), shut: both(clang(230, 0.14, 26, 0.3), hiss(0.1, 0.2, 30, 0.5)), step: hiss(0.05, 0.2, 60, 0.35), buy: notes([1175, 1568, 2093], 0.06, 0.09), hire: strum([294, 370, 440], 0.07, 0.24), drink: notes([392, 440, 523], 0.08, 0.1), chest: both(slide(130, 210, 0.3, 0.2, saw), notes([784, 1047], 0.12, 0.09)),
  talk: strum([294, 349], 0.08, 0.2), taken: strum([220, 294, 349, 440], 0.07, 0.24), clear: strum([294, 349, 440, 587, 698], 0.11, 0.28), won: strum([220, 294, 349, 440, 587, 698, 880], 0.13, 0.3), lost: strum([349, 294, 247, 220], 0.2, 0.24),
}
// A slow lute in the Dorian mode, three beats to the bar: a low string on one, the tune over it, and a quiet drone.
const BEAT = 0.36, LOW = [73.4, 73.4, 98, 73.4, 87.3, 98, 110, 73.4]
const HIGH = [294, 0, 349, 392, 0, 440, 523, 0, 440, 392, 0, 349, 330, 0, 294, 330, 0, 349, 294, 0, 0, 0, 0, 0, 440, 0, 523, 587, 0, 523, 440, 0, 392, 349, 0, 392, 440, 0, 0, 349, 0, 330, 294, 0, 0, 0, 0, 0]
const tune = context => {
  const seconds = HIGH.length * BEAT * 2, buffer = context.createBuffer(1, Math.floor(seconds * RATE), RATE), data = buffer.getChannelData(0)
  // Tails wrap round to the start, so the loop has no gap.
  const put = (at, wave) => { const from = Math.floor(at * RATE); for (let i = 0; i < wave.length; i++) data[(from + i) % data.length] += wave[i] * Math.min(1, (wave.length - i) / 2000) }
  for (let pass = 0; pass < 2; pass++) HIGH.forEach((hz, i) => {
    const at = (pass * HIGH.length + i) * BEAT, low = LOW[Math.floor(i / 6)]
    // The second time round the tune leaves gaps and answers an octave up.
    if (hz && (!pass || i % 4 !== 1)) put(at, pluck(pass && i % 6 === 0 ? hz * 2 : hz, 1.6, 0.1))
    if (i % 6 === 0) put(at, pluck(low, 2, 0.16))
    if (i % 6 === 3) { put(at, pluck(low * 1.5, 1.4, 0.07)); put(at, pluck(low * 2, 1.4, 0.05)) }
  })
  // Whole waves per loop, so the drone meets at the ends.
  const turns = Math.round(146.8 * data.length / RATE)
  for (let i = 0; i < data.length; i++) data[i] += (Math.sin(TAU * turns * i / data.length) * 0.02 + Math.sin(TAU * turns / 2 * i / data.length) * 0.025) * (1 + 0.5 * Math.sin(TAU * 6 * i / data.length))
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
          // One at a time, so the first blow does not wait for all of them.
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
