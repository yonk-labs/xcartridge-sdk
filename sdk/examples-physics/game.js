// The page: clock, aiming, buttons, saves and sound. The rules are in rules.js, the picture in draw.js.
import { debug, input, release, rendercanvas, runtime, storage } from './sdk.js'
import { bird, farm } from './rules.js'
import { LEVELS } from './levels.js'
import { aimOf, loadArt, painter } from './draw.js'
import { sounds } from './sound.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const buttons = input.createBindings({ id: manifest.id, actions: ['up', 'down', 'left', 'right', 'jump', 'pause'], labels: { up: 'Aim higher', down: 'Aim lower', left: 'Less power', right: 'More power', jump: 'Fire, or burst a melon' } })
input.touchStyle(buttons); void buttons.learnKeyboard()
let device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'
const how = () => { document.querySelector('.how').textContent = device === 'touch' ? 'Drag back anywhere, aim, let go.' : buttons.text('Drag back and let go. Or aim with {up} {down} {left} {right} and fire with {jump}.', device) }
how(); buttons.onChange(how)

// Saves
let slot = null, revision = 0, saved = null, damaged = false, blocked = false, writing = false, dirty = false
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, old => !!runtime.createRuntime(manifest, farm, 1, old))) // An older copy only counts when these rules can open it.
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
try { game = runtime.createRuntime(manifest, farm, 1, saved ?? undefined) } catch (error) {
  // These rules refuse the save. That can be this build's fault, so nothing is erased unless the player asks.
  $('play').textContent = 'This save cannot be opened'; $('fresh').hidden = false
  $('fresh').onclick = async () => { try { await storage.startOver(slot, runtime.createRuntime(manifest, farm, 1), revision); location.reload() } catch { note('Could not start again. Reload and retry.') } }
  console.error(error)
  await new Promise(() => {}) // Nothing below can run without a game.
}
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version }) // Null without ?log or ?debug.
if (recorder) { recorder.attach(game); debug.recorderPanel(recorder) }

// Settings stay on this device and out of the save.
const settings = { sound: true }
try { Object.assign(settings, JSON.parse(localStorage.getItem(manifest.id + ':settings'))) } catch { /* blocked or broken: use the defaults */ }
const noise = sounds()
const mute = () => { noise.on(settings.sound); $('sound').setAttribute('aria-pressed', settings.sound); $('sound').textContent = 'Sound ' + (settings.sound ? 'on' : 'off') }
mute(); $('sound').onclick = () => { settings.sound = !settings.sound; mute(); try { localStorage.setItem(manifest.id + ':settings', JSON.stringify(settings)) } catch { /* private mode */ } }
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => noise.wake(), { capture: true })

// Screens. The game clock only runs on 'play'.
let screen = 'title', state = game.view(), before = state, heard = state.told, ended = 0
const paint = painter($('view')), quality = rendercanvas.resolutionController(2)
const fit = () => paint.resize(quality.ratio(devicePixelRatio))
function show(next, focus) {
  screen = document.body.dataset.screen = next
  recorder?.scene(next === 'play' ? LEVELS[state.level].name : next)
  if (next !== 'play') { keys.clear(); drag = null; game.pause('scene') }
  if (focus) $(focus).focus({ preventScroll: true })
}
/** A choice from a menu: one command between two ticks. */
function choose(type, args = null) {
  game.resume(); game.enqueue({ tick: game.tick + 1, seq: 0, type, args }); game.step()
  state = before = game.view(); save()
}
function begin(level) { if (blocked) return; choose('start', level); ended = 0; aim = { angle: 300, power: 600 }; held = false; show('play'); say(LEVELS[level].name + '. ' + LEVELS[level].hint) }
const resume = () => { if (blocked || state.level === null) return; if (state.end) return result(); game.resume(); show('play') } // Paused after the last crow: the result is still to come.
const pause = () => { if (screen === 'play') { $('paused-title').textContent = LEVELS[state.level].name; show('paused', 'resume'); save() } }
function farms() {
  if (state.level !== null) choose('leave')
  $('total').textContent = state.best.reduce((a, b) => a + b, 0) + ' of ' + LEVELS.length * 3 + ' stars'
  $('cards').replaceChildren(...LEVELS.map((level, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), name = document.createElement('span'), stars = document.createElement('span')
    b.type = 'button'; b.dataset.level = i; b.disabled = i > state.open; name.textContent = `${i + 1}. ${level.name}`
    if (b.disabled) stars.textContent = 'Clear shed ' + i + ' first'
    else { stars.className = 'stars'; stars.textContent = '★'.repeat(state.best[i]) + '☆'.repeat(3 - state.best[i]); stars.setAttribute('role', 'img'); stars.setAttribute('aria-label', state.best[i] + ' of 3 stars') }
    b.append(name, stars); b.onclick = () => begin(i); li.append(b); return li
  }))
  show('farms'); $('cards').querySelectorAll('button')[state.open].focus({ preventScroll: true })
}
function result() {
  const won = state.end === 'won', stars = won ? Math.min(3, 1 + state.left.length) : 0, crows = state.things.filter(o => bird(o.k)).length, last = state.level === LEVELS.length - 1
  $('result-title').textContent = won ? last ? 'The farm is yours again' : 'All gone!' : crows === 1 ? 'One crow is laughing' : crows + ' crows are laughing'
  $('stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars); $('stars').setAttribute('aria-label', stars + ' of 3 stars')
  $('note').textContent = !won ? 'Out of pumpkins. Try another angle.' : stars === 3 ? 'With shots to spare.' : `Save ${3 - stars === 1 ? 'one more shot' : 'two more shots'} for three stars.`
  $('next').textContent = won ? last ? 'All sheds' : 'Next shed' : 'Try again'
  recorder?.event(state.end, { level: state.level + 1, stars, crows })
  show('result', 'next')
}
const say = text => { $('status').textContent = text }
$('play').onclick = () => state.level !== null && !state.end ? resume() : farms()
$('resume').onclick = resume
input.onPress($('again'), () => begin(state.level)); input.onPress($('pause'), pause)
$('leave').onclick = $('back').onclick = farms
$('next').onclick = () => state.end !== 'won' ? begin(state.level) : state.level < LEVELS.length - 1 ? begin(state.level + 1) : farms()
$('controls').onclick = () => { void input.openControls(buttons) }
addEventListener('keydown', e => { const what = buttons.actionOf(e); if (what && device !== 'keys') { device = 'keys'; how() } if (what === 'pause' && !e.repeat) screen === 'play' ? pause() : screen === 'paused' && resume() })
addEventListener('blur', pause); addEventListener('resize', fit)
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); noise.quiet(document.hidden) })

// Aiming. Drag back like a sling, or turn the catapult with keys or a gamepad.
let aim = { angle: 300, power: 600 }, drag = null, held = false, queue = []
const ready = () => screen === 'play' && !state.shot && !state.end && state.left
const between = (n, low, high) => Math.round(Math.max(low, Math.min(high, n)))
const fire = () => { if (state.shot) queue.push({ type: 'tap', args: null }); else if (ready()) { queue.push({ type: 'fire', args: [aim.angle, aim.power] }); held = false } }
$('view').addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') device = 'touch'
  if (screen !== 'play' || drag || e.button) return
  if (state.shot) return fire() // In the air a tap bursts the melon.
  if (ready()) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; $('view').setPointerCapture?.(e.pointerId) }
})
$('view').addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return
  const next = aimOf(drag.x - e.clientX, e.clientY - drag.y, Math.min(190, innerWidth * 0.36))
  Object.assign(drag, { toX: e.clientX, toY: e.clientY, far: !!next }) // Letting go close to the start is a change of mind.
  if (next) aim = next
})
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) $('view').addEventListener(kind, e => { if (drag?.id !== e.pointerId) return; const go = drag.far && kind === 'pointerup'; drag = null; if (go) fire() })
input.onPress($('burst'), fire)
const keys = input.bindInput($('hud'), { priority: ['jump'], opposites: [['left', 'right'], ['up', 'down']] }, buttons.keys, () => screen === 'play')
const pad = input.standardPad()
let stick = { x: 0, y: 0 }

const put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text }
let last = 0, lastSave = 0, drawn = ''
function frame(now) {
  requestAnimationFrame(frame)
  if (document.hidden) return
  const p = pad.poll(input.connectedPad()); stick = p.move
  if (screen === 'play') {
    if (p.disconnected || buttons.padOf('pause').some(b => p.pressed & 1 << b)) pause()
    if (buttons.padOf('jump').some(b => p.pressed & 1 << b)) fire()
  } else input.walkMenu(p, { start: () => { if (screen === 'paused') resume() }, back: () => { if (screen === 'paused') resume(); else if (screen === 'result') farms() } })
  if (screen === 'play') {
    if (quality.sample(now - last)) fit()
    const { move, button } = keys.flush(), turn = move.includes('up') - move.includes('down') - stick.y, push = move.includes('right') - move.includes('left') + stick.x, dt = Math.min(0.05, (now - last) / 1000)
    if (button === 'jump') fire()
    if (ready() && (turn || push)) { held = true; aim = { angle: between(aim.angle + turn * 420 * dt, 0, 850), power: between(aim.power + push * 620 * dt, 0, 1000) } }
    if (game.frame(now, tick => { before = game.view(); queue.splice(0).forEach((c, seq) => game.enqueue({ tick, seq, ...c })) })) {
      state = game.view()
      for (const n of state.news) if (n.id > heard) {
        heard = n.id; noise.play(n.type, n.type === 'hit' ? Math.min(1, n.n / 20) : 1)
        if (n.type === 'shoo') { const left = state.things.filter(o => bird(o.k)).length; say(left ? left + ' to go' : 'The last one is gone') }
        if (n.type === 'fire') recorder?.event('shot', { level: state.level + 1, angle: aim.angle / 10, power: aim.power })
      }
    }
    if (state.end && !ended) { ended = now; save() }
    if (state.end && now - ended > (calm ? 300 : 1300)) result()
    else if (state.shot && now - lastSave > 1500) { lastSave = now; save() }
  }
  last = now
  if (state.level !== null) {
    put('name', LEVELS[state.level].name)
    const shots = state.left
    if (drawn !== shots + state.level) { drawn = shots + state.level; $('shots').replaceChildren(...[...shots].map(c => { const img = new Image(); img.src = `./art/${c === 'm' ? 'melon' : 'pumpkin'}.svg`; img.alt = ''; return img })); $('shots').setAttribute('aria-label', shots.length + (shots.length === 1 ? ' shot left' : ' shots left')) }
    const hint = screen === 'play' && !state.shot && !state.end && state.left.length === LEVELS[state.level].shots.length ? LEVELS[state.level].hint : ''
    if ($('hint').textContent !== hint) $('hint').innerHTML = hint ? `<span>${hint}</span>` : ''
  }
  $('burst').hidden = !(screen === 'play' && device === 'touch' && state.shot?.kind === 'melon' && state.shot.tap === null)
  paint.scene(state, before, screen === 'play' ? game.alpha : 1, ready() && (drag?.far || held) ? { ...aim, grip: drag?.far ? drag : null } : null, now, calm)
}

try {
  await loadArt(); fit()
  $('play').disabled = false; $('play').textContent = state.level !== null && !state.end ? 'Continue' : 'Play'
  $('play').focus({ preventScroll: true })
  requestAnimationFrame(frame)
} catch (error) { recorder?.error(error); console.error(error); $('play').textContent = 'Could not load. Reload to try again.' }
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: async () => { await save(); return !dirty || !slot || blocked } }).catch(() => note('Offline play is not available'))
// For the browser tests and the console.
window.lastStraw = { view: () => game.view(), screen: () => screen, aim: () => aim, meters: paint.meters }
