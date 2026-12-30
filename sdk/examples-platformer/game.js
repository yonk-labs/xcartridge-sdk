// The screen: menus, input, clock, saves and sound. Rules live in rules.js, painting in draw.js.
import { debug, input, release, rendercanvas, runtime, storage, ui } from './sdk.js'
import { LEVELS, MAPS, TILE, clock, sky, stars } from './rules.js'
import { loadArt, painter } from './draw.js'
import { sounds } from './sound.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const BITS = { left: 1, right: 2, jump: 4 }
// Which button does what. A player can change it, and every hint reads it from here.
const buttons = input.createBindings({ id: manifest.id, actions: ['left', 'right', 'jump', 'pause'] })
input.touchStyle(buttons); void buttons.learnKeyboard()
let device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'
/** Fills in the buttons that work now. */
const tell = words => buttons.text(words, device)
const keyLine = () => { document.querySelector('.keys').textContent = tell('Run with {left} and {right}, jump with {jump}, pause with {pause}') }
keyLine(); buttons.onChange(keyLine)
const using = name => { if (device !== name) { device = name; keyLine() } }
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') using('touch') })

// Saves
let slot = null, revision = 0, saved = null, damaged = false, blocked = false, writing = false, dirty = false
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, old => !!runtime.createRuntime(manifest, sky, 103, old))) // An older copy only counts when these rules can open it.
  revision = saved?.revision ?? 0
} catch { slot = null }
const note = text => { if ($('save').textContent !== text) $('save').textContent = text; document.body.classList.toggle('unsaved', text === 'Could not save') }
note(!slot ? 'This browser cannot save here' : damaged ? (saved ? 'Save was damaged · went back to an older one' : 'Save was damaged · started again') : '')

async function save() {
  dirty = true
  if (writing || !slot || blocked) return
  writing = true
  try {
    while (dirty) {
      dirty = false
      if (await slot.commit(game.snapshot(revision + 1), revision) !== 'ok') {
        blocked = true
        note('Open in another tab · reload to play here')
        if (screen === 'play') pause()
        return
      }
      revision++
      note('Saved')
    }
  } catch (error) { dirty = true; recorder?.error(error); note('Could not save') }
  finally { writing = false }
}

let game
try { game = runtime.createRuntime(manifest, sky, 103, saved ?? undefined) } catch (error) {
  // The record is whole but these rules refuse it. That can be this build's fault, so nothing is erased
  // unless the player asks, and even then the old save stays in slot.archived().
  $('play').textContent = 'This save cannot be opened'
  $('fresh').hidden = false
  $('fresh').onclick = async () => {
    try {
      await storage.startOver(slot, runtime.createRuntime(manifest, sky, 103), revision)
      location.reload()
    } catch { note('Could not start again. Reload and retry.') }
  }
  console.error(error)
  await new Promise(() => {}) // Nothing below can run without a game.
}
// Null unless the page was opened with ?log or ?debug.
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version })
if (recorder) { recorder.attach(game); debug.recorderPanel(recorder) }

// Settings stay on this device and out of the save.
const settings = { sound: true, music: true }
try { Object.assign(settings, JSON.parse(localStorage.getItem(manifest.id + ':settings'))) } catch { /* blocked or broken: use the defaults */ }
const noise = sounds()
for (const key of ['sound', 'music']) {
  const show = () => {
    $(key).setAttribute('aria-pressed', settings[key])
    $(key).textContent = (key === 'sound' ? 'Sound ' : 'Music ') + (settings[key] ? 'on' : 'off')
    key === 'sound' ? noise.effects(settings.sound) : noise.music(settings.music)
  }
  $(key).onclick = () => {
    settings[key] = !settings[key]
    show()
    try { localStorage.setItem(manifest.id + ':settings', JSON.stringify(settings)) } catch { /* private mode: forget it on reload */ }
  }
  show()
}
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => noise.wake(), { capture: true })

// Screens. The game clock only runs on 'play'.
let screen = 'title', state = game.view(), before = state, snap = true
const paint = painter($('view'))
const quality = rendercanvas.resolutionController(2)
function fit() {
  // Keep the ground clear of the thumb buttons. A mouse and keyboard need no room.
  const below = matchMedia('(any-pointer: fine) and (hover: hover)').matches ? 0 : innerHeight > innerWidth ? 118 : 50
  paint.resize(quality.ratio(devicePixelRatio), screen === 'title' ? 0 : below)
  snap = true
}
function show(next, focus) {
  screen = document.body.dataset.screen = next
  recorder?.scene(next === 'play' ? 'route ' + (state.run.level + 1) : next)
  if (next !== 'play') { controls.clear(); game.pause('scene') }
  noise.quiet(next === 'paused' || document.hidden)
  fit()
  if (focus) $(focus).focus({ preventScroll: true })
}
const controls = input.bindInput($('pad'), { priority: ['jump'], opposites: [['left', 'right']] }, buttons.keys, () => screen === 'play')
const gamepad = input.standardPad()

// A menu choice is one command between ticks.
function choose(type, args = null) {
  game.resume()
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args })
  game.step()
  state = before = game.view()
  save()
}
function begin(level) {
  if (blocked) return
  choose('start', level)
  paint.clear()
  show('play')
  say(LEVELS[level].name)
}
function pause() {
  if (screen !== 'play') return
  $('paused-title').textContent = LEVELS[state.run.level].name
  show('paused', 'resume')
  save()
}
function resume() {
  if (blocked || !state.run || state.run.done) return
  game.resume()
  show('play')
}
function routes() {
  if (state.run) choose('map')
  const total = LEVELS.reduce((n, _, i) => n + stars(i, state.best[i]), 0)
  $('total').textContent = total + ' of ' + LEVELS.length * 3 + ' stars'
  $('cards').replaceChildren(...LEVELS.map((level, i) => {
    const best = state.best[i], locked = i > state.open, won = stars(i, best)
    const item = document.createElement('li'), button = document.createElement('button')
    button.type = 'button'
    button.className = level.sky
    button.disabled = locked
    button.dataset.route = i
    const line = (text, name) => { const span = document.createElement('span'); span.textContent = text; if (name) span.className = name; return span }
    const row = line('★'.repeat(won) + '☆'.repeat(3 - won), 'stars')
    row.setAttribute('role', 'img')
    row.setAttribute('aria-label', won + ' of 3 stars')
    button.append(line(i + 1 + '. ' + level.name), locked ? line('Finish route ' + i + ' first') : row, line(best ? clock(best.time) : ''))
    button.onclick = () => begin(i)
    item.append(button)
    return item
  }))
  erasing.clear()
  $('erase').textContent = 'Erase my progress'
  show('routes')
  $('cards').querySelectorAll('button')[state.open].focus({ preventScroll: true })
}
function result() {
  const { level, time, stamps, record, deaths } = state.last, target = LEVELS[level].target, end = level === LEVELS.length - 1
  $('result-title').textContent = end ? 'All the mail is home' : 'Delivered!'
  const rows = [['Delivered in ' + clock(time), true], [stamps + ' of 3 stamps', stamps === 3], ['Under ' + clock(target * 60), time <= target * 60]]
  $('earned').replaceChildren(...rows.map(([text, won]) => {
    const li = document.createElement('li')
    li.textContent = text
    li.className = won ? 'won' : ''
    li.setAttribute('aria-label', text + (won ? ', star earned' : ', no star'))
    return li
  }))
  $('note').textContent = (record ? 'Your best time yet. ' : '') + (deaths ? 'Fell ' + deaths + (deaths === 1 ? ' time.' : ' times.') : 'Not a single fall.')
  $('next').textContent = end ? 'All routes' : 'Next route'
  recorder?.event('delivered', { level: level + 1, seconds: Math.round(time / 60), stamps, falls: deaths })
  show('result', 'next')
}
function say(text) { $('status').textContent = text }

$('play').onclick = () => state.run && !state.run.done ? resume() : routes()
input.onPress($('pause'), pause) // also while a thumb holds a direction
$('resume').onclick = resume
$('again').onclick = $('replay').onclick = () => begin(state.run.level)
$('leave').onclick = $('back').onclick = routes
$('next').onclick = () => state.run.level + 1 < LEVELS.length ? begin(state.run.level + 1) : routes()
const erasing = ui.askFirst()
$('erase').onclick = () => {
  if (blocked) return
  if (!erasing.tap('erase')) { $('erase').textContent = 'Tap again to erase every time and star'; return }
  choose('erase')
  routes()
}
$('keys-open').onclick = () => { void input.openControls(buttons) }
addEventListener('keydown', e => {
  const what = buttons.actionOf(e)
  if (what) using('keys')
  if (what !== 'pause' || e.repeat) return
  if (screen === 'play') pause()
  else if (screen === 'paused') resume()
})
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); if (dirty) save() }
  noise.quiet(document.hidden || screen === 'paused')
})
addEventListener('resize', fit)

function happened() {
  const run = state.run
  paint.react(run, calm.matches)
  for (const e of run.events) {
    noise.play(e === 'respawn' ? 'puff' : e, e === 'land' ? 0.5 : 1)
    if (e === 'pickup') { $('stamps').textContent = run.me.collected.length + ' / 3'; say('Stamp ' + run.me.collected.length + ' of 3') }
    if (e === 'light') { say('Lantern lit. You start from here now.'); save() }
    if (e === 'die') { say('Ouch. Back to the last lantern.'); recorder?.event('fell', { route: run.level + 1, column: Math.floor(run.me.body.x / TILE), cause: run.me.cause ?? 'touched' }) }
    if (e === 'respawn') snap = true
  }
}

let last = 0, lastSave = 0, ended = 0
/** A gamepad runs and jumps, and walks through the buttons of a menu. */
function pad() {
  const from = input.connectedPad(), s = gamepad.poll(from)
  if (s.held || s.move.x) using('pad')
  controls.pollPad(from, buttons.pad)
  const pausing = buttons.padOf('pause').some(b => s.pressed & 1 << b)
  if (screen === 'play') { if (pausing || s.disconnected) pause(); return }
  input.walkMenu(s, { start: () => { if (screen === 'paused') resume() }, back: () => { if (screen === 'paused') resume(); else if (screen === 'result') routes() } })
}
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  if (document.hidden) return
  pad()
  if (screen === 'play' && quality.sample(dt * 1000)) fit()
  if (screen === 'title' || !state.run) return paint.cover(now, calm.matches)
  if (screen === 'play' && !state.run.done && !game.paused) {
    ended = now
    const steps = game.frame(now, tick => {
      // Runs before each tick, so events from every tick are seen even when two run in one frame.
      if (tick > 1 && fresh) { state = game.view(); happened(); fresh = false }
      const { move, button } = controls.flush()
      game.enqueue({ tick, seq: 0, type: 'keys', args: [...move, button].reduce((n, k) => n | (BITS[k] ?? 0), 0) })
      before = game.view()
      fresh = true
    })
    if (steps) { state = game.view(); happened(); fresh = false }
    const run = state.run
    $('time').textContent = clock(run.t)
    $('stamps').textContent = run.me.collected.length + ' / 3'
    const col = run.me.body.x / TILE, hint = LEVELS[run.level].hints.findLast(([from]) => from <= col)
    const text = hint && col < hint[0] + 16 ? tell(hint[1]) : ''
    if ($('hint').textContent !== text) $('hint').textContent = text
    if (run.done) { controls.clear(); save() } else if (now - lastSave > 5000) { lastSave = now; save() }
  } else if (screen === 'play' && now - ended > (calm.matches ? 200 : 900)) result()

  const run = state.run, old = before.run ?? run, a = screen === 'play' && !run.done && old.level === run.level && !run.wait ? game.alpha : 1
  const far = Math.abs(run.me.body.x - old.me.body.x) + Math.abs(run.me.body.y - old.me.body.y) > 60
  const x = far ? run.me.body.x : old.me.body.x + (run.me.body.x - old.me.body.x) * a
  const y = far ? run.me.body.y : old.me.body.y + (run.me.body.y - old.me.body.y) * a
  paint.follow(run, x, y, dt, snap)
  snap = false
  paint.scene(run, run.t - 1 + a, x, y, now, calm.matches)
}
let fresh = false

try {
  await loadArt()
  fit()
  paint.cover(0, true)
  $('play').disabled = false
  $('play').textContent = state.run && !state.run.done ? 'Continue route ' + (state.run.level + 1) : state.best[0] ? 'Continue' : 'Play'
  $('play').focus({ preventScroll: true })
  requestAnimationFrame(frame)
} catch (error) {
  recorder?.error(error)
  $('play').textContent = 'Could not load. Reload to try again.'
}
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: async () => { await save(); return !dirty || !slot || blocked } }).catch(() => note('Offline play is not available'))
// For the browser tests and the console.
window.skyPost = { view: () => game.view(), screen: () => screen, column: () => game.view().run?.me.body.x / TILE, maps: MAPS }
