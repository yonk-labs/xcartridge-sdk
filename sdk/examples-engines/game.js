// The page: clock, buttons, saves, sound and which engine draws. The rules are in rules.js.
// Each engine is one file with one job: draw what `look` returns. To use your own, copy one of them.
import { debug, input, release, rendercanvas, runtime, storage } from './sdk.js'
import { FULL, ROUND, STARS, TICKS, garden, look, starsFor, worth } from './rules.js'
import { sounds } from './sound.js'

const ENGINES = { phaser: () => import('./draw-phaser.js'), three: () => import('./draw-three.js') }

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const buttons = input.createBindings({ id: manifest.id, actions: ['up', 'down', 'left', 'right', 'pause'] })
input.touchStyle(buttons); void buttons.learnKeyboard()
const touch = matchMedia('(pointer: coarse)').matches
const hint = () => { $('keys').textContent = touch ? 'Drag anywhere to fly.' : buttons.text('Fly with {up} {left} {down} {right}, or drag.') }
hint(); buttons.onChange(hint)

// Saves
let slot = null, revision = 0, saved = null, damaged = false, blocked = false, writing = false, dirty = false
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, old => !!runtime.createRuntime(manifest, garden, 7, old))) // An older copy only counts when these rules can open it.
  revision = saved?.revision ?? 0
} catch { slot = null }
const note = (text, quiet) => { $('save').textContent = text; $('save').className = quiet ? 'calm' : '' }
note(!slot ? 'This browser cannot save here' : damaged ? 'Save was damaged · went back to an older one' : '')
async function save() {
  dirty = true
  if (writing || !slot || blocked) return
  writing = true
  try {
    while (dirty) {
      dirty = false
      if (await slot.commit(game.snapshot(revision + 1), revision) !== 'ok') { blocked = true; note('Open in another tab · reload to play here'); pause(); return }
      revision++; note('Saved', true)
    }
  } catch (error) { dirty = true; recorder?.error(error); note('Could not save') } finally { writing = false }
}
let game
try { game = runtime.createRuntime(manifest, garden, 7, saved ?? undefined) } catch (error) {
  // These rules refuse the save. That can be this build's fault, so nothing is erased unless the player asks.
  $('play').textContent = 'This save cannot be opened'; $('fresh').hidden = false
  $('fresh').onclick = async () => { try { await storage.startOver(slot, runtime.createRuntime(manifest, garden, 7), revision); location.reload() } catch { note('Could not start again. Reload and retry.') } }
  console.error(error)
  await new Promise(() => {}) // Nothing below can run without a game.
}
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version }) // Null without ?log or ?debug.
if (recorder) { recorder.attach(game); debug.recorderPanel(recorder) }

// Settings stay on this device and out of the save.
const settings = { view: 'both', sound: true }
try { Object.assign(settings, JSON.parse(localStorage.getItem(manifest.id + ':settings'))) } catch { /* blocked or broken: use the defaults */ }
if (!['phaser', 'three', 'both'].includes(settings.view)) settings.view = 'both'
const keep = () => { try { localStorage.setItem(manifest.id + ':settings', JSON.stringify(settings)) } catch { /* private mode */ } }
const noise = sounds()
const mute = () => { noise.on(settings.sound); $('sound').setAttribute('aria-pressed', settings.sound); $('sound').textContent = 'Sound ' + (settings.sound ? 'on' : 'off') }
mute(); $('sound').onclick = () => { settings.sound = !settings.sound; mute(); keep() }
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => noise.wake(), { capture: true })

// The engines. Each starts the first time it is wanted, and rests while nobody looks at it.
const views = {}, starting = {}, quality = rendercanvas.resolutionController(2, 45, { least: 0.75, pixels: 2.6e6 })
const shown = () => Object.keys(ENGINES).filter(id => settings.view === 'both' || settings.view === id)
function fit() {
  const ratio = quality.ratio(devicePixelRatio, innerWidth * innerHeight)
  for (const id of shown()) { const { clientWidth: w, clientHeight: h } = $(id); if (w && h) views[id]?.resize(w, h, ratio) }
}
/** Starts an engine. Two quick choices share one start, and after a failure the next choice tries again. */
async function begin(id) {
  const label = $(id).querySelector('span'); label.textContent = 'Loading…'
  try { const engine = await ENGINES[id](); views[id] = await engine.create($(id), calm); label.textContent = engine.name } catch (error) { starting[id] = null; recorder?.error(error); console.error(error); label.textContent = 'This device cannot show it' }
}
async function choose(view) {
  settings.view = document.body.dataset.view = view; keep()
  recorder?.event('engine', { view })
  for (const b of document.querySelectorAll('[data-engine]')) b.setAttribute('aria-pressed', b.dataset.engine === view)
  await Promise.all(shown().map(id => starting[id] ??= begin(id)))
  for (const id in views) views[id].show(shown().includes(id))
  fit()
}
for (const b of document.querySelectorAll('[data-engine]')) b.onclick = () => void choose(b.dataset.engine)
addEventListener('resize', fit)

// Screens. The clock of the game only runs on 'play'.
let screen = 'title', state = game.view(), before = state, heard = state.told
function show(next, focus) {
  screen = document.body.dataset.screen = next
  recorder?.scene(next)
  if (next !== 'play') { keys.clear(); drag = null; game.pause('scene') }
  if (focus) $(focus).focus({ preventScroll: true })
}
function start() {
  if (blocked) return
  game.resume(); game.enqueue({ tick: game.tick + 1, seq: 0, type: 'start', args: null }); game.step()
  state = before = game.view(); heard = state.told
  show('play'); save()
}
const resume = () => { if (blocked || !state.on) return; game.resume(); show('play') }
const pause = () => { if (screen === 'play') { show('paused', 'resume'); save() } }
function result() {
  const stars = starsFor(state.score), next = STARS[stars]
  $('result-title').textContent = state.score + ' points'
  $('stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars); $('stars').setAttribute('aria-label', stars + ' of 3 stars')
  $('note').textContent = (state.record ? 'Your best round yet. ' : 'Your best is ' + state.best + '. ') + (next ? next - state.score + ' more for the next star.' : 'All three stars.')
  recorder?.event('round', { score: state.score, stars, view: settings.view })
  show('result', 'next'); save()
}
$('play').onclick = () => state.on ? resume() : start()
$('again').onclick = $('next').onclick = start
$('resume').onclick = resume
$('controls').onclick = () => { void input.openControls(buttons) }
input.onPress($('pause'), pause)
addEventListener('keydown', e => { if (buttons.actionOf(e) === 'pause' && !e.repeat) screen === 'play' ? pause() : screen === 'paused' && resume() })
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); noise.quiet(document.hidden) })

// Steering: keys, a finger or the mouse, or a gamepad. The rules get whole numbers from -8 to 8.
const keys = input.bindInput($('stage'), { priority: [], opposites: [['left', 'right'], ['up', 'down']] }, buttons.keys, () => screen === 'play')
const pad = input.standardPad()
let drag = null
$('stage').addEventListener('pointerdown', e => { if (screen === 'play' && !drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, move: { x: 0, y: 0 } }; $('stage').setPointerCapture?.(e.pointerId) } })
$('stage').addEventListener('pointermove', e => { if (drag?.id === e.pointerId) drag.move = input.stick(e.clientX - drag.x, e.clientY - drag.y, 46) })
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) $('stage').addEventListener(kind, e => { if (drag?.id === e.pointerId) drag = null })
let stick = { x: 0, y: 0 }
function steer() {
  const held = keys.flush().move, x = held.includes('right') - held.includes('left'), y = held.includes('down') - held.includes('up')
  const to = x || y ? { x, y } : drag?.move ?? stick
  return [Math.round(to.x * 8), Math.round(to.y * 8)]
}

const put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text }
let last = 0, lastSave = 0
function frame(now) {
  requestAnimationFrame(frame)
  if (document.hidden) return
  const s = pad.poll(input.connectedPad()); stick = s.move
  if (screen === 'play' && (s.disconnected || buttons.padOf('pause').some(b => s.pressed & 1 << b))) pause()
  else if (screen !== 'play') input.walkMenu(s, { start: () => { if (screen === 'paused') resume() }, back: () => { if (screen === 'paused') resume() } })
  if (screen === 'play') {
    if (quality.sample(now - last)) fit()
    if (game.frame(now, tick => { before = game.view(); game.enqueue({ tick, seq: 0, type: 'fly', args: steer() }) })) {
      state = game.view()
      for (const n of state.news) if (n.id > heard) { heard = n.id; noise.play(n.type); if (n.type === 'home') { put('status', n.n + ' points'); save() } if (n.type === 'sting') put('status', 'Stung. You dropped your pollen.') }
    }
    if (!state.on) result()
    else if (now - lastSave > 5000) { lastSave = now; save() }
  }
  last = now
  const left = Math.ceil((ROUND - state.t) / TICKS), { load } = state.bee
  put('score', String(state.score)); put('time', Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'))
  put('load', load ? `${load === FULL ? 'Full' : load} ${load === FULL ? '' : load === 1 ? 'flower' : 'flowers'} = ${worth(load)}`.replace('  ', ' ') : state.on ? 'Find a flower' : state.best ? 'Best ' + state.best : '')
  // The same numbers go to every engine on the screen.
  const picture = look(before, state, screen === 'play' ? game.alpha : 1)
  for (const id of shown()) views[id]?.draw(picture)
}

void choose(settings.view).then(() => {
  $('play').disabled = false; $('play').textContent = state.on ? 'Continue' : 'Play'
  $('play').focus({ preventScroll: true })
})
requestAnimationFrame(frame)
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: async () => { await save(); return !dirty || !slot || blocked } }).catch(() => note('Offline play is not available'))
// For the browser tests and the console.
window.beeLine = { view: () => game.view(), screen: () => screen, engines: () => shown().filter(id => views[id]) }
