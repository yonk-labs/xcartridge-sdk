// The screen: menus, clock, saves, sound and what the player points at. Rules live in rules.js and fight.js, quests in
// quests.js, the picture in draw.js.
import { debug, input, release, rendercanvas, rpgui, runtime, storage } from './sdk.js'
import { CLASSES, FOES, MODES, STEPS, STYLES, TALENTS } from './data.js'
import { at, choices, covers, dangers, forecast, levelOf, maxHp, odds, pathTo, reach, ready, shelter, skillOf, skillsOf, targets, unit, unitAt, up, victims } from './fight.js'
import { SORTS, heartOf } from './quests.js'
import { actions, canGoHome, clock, company, extras, goal, offer, posters, stars } from './rules.js'
import { doorName, jobOf, mapOf, nameAt, regionOf } from './world.js'
import { buyLabel, commandFor, goodsView } from './goods.js'
import { painter } from './draw.js'
import { sounds } from './sound.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// ---- Saves ----
let slot = null, revision = 0, saved = null, damaged = false, blocked = false
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, old => !!runtime.createRuntime(manifest, company, 1, old))) // An older copy only counts when these rules can open it.
  revision = saved?.revision ?? 0
} catch { slot = null }
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const note = (text, bad = false) => { if ($('save').textContent !== text) $('save').textContent = text; $('save').classList.toggle('bad', bad); $('save').classList.toggle('ok', text === 'Saved') }
note(!slot ? 'This browser cannot save here' : damaged ? (saved ? 'Save was damaged · went back to an older one' : 'Save was damaged · started again') : '')

const saves = storage.createSaveQueue({
  slot,
  snapshot: () => game.snapshot(revision + 1),
  saved(snapshot) { revision = snapshot.revision; if (!lost) note('Saved') },
  conflict() {
    blocked = true
    note('Open in another tab · reload to play here', true)
    if (screen === 'play') pause()
  },
  error(error) { recorder?.error(error); note('Could not save', true) },
})
const save = saves.save

const seed = () => Math.floor(Math.random() * 2 ** 31)
let game
try { game = runtime.createRuntime(manifest, company, seed(), saved ?? undefined) } catch (error) {
  // The record is whole but these rules refuse it. That can be this build's fault, so nothing is erased
  // unless the player asks, and even then the old save stays in slot.archived().
  $('play').textContent = 'This save cannot be opened'
  $('settings-open').hidden = true
  $('fresh').hidden = false
  $('fresh').onclick = async () => {
    try {
      await storage.startOver(slot, runtime.createRuntime(manifest, company, seed()), revision)
      location.reload()
    } catch { note('Could not start again. Reload and retry.', true) }
  }
  console.error(error)
  await new Promise(() => {}) // Nothing below can run without a game.
}
// Null unless the page was opened with ?log or ?debug.
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version })
if (recorder) { recorder.attach(game); debug.recorderPanel(recorder) }

// ---- Settings stay on this device and out of the save ----
const coarse = matchMedia('(pointer: coarse)').matches
const chosen = { sound: true, music: true, haste: 0, sure: coarse ? 1 : 0, mode: 'normal', picture: 'auto', look: Object.keys(STYLES)[0] }
try { Object.assign(chosen, JSON.parse(localStorage.getItem(manifest.id + ':settings'))) } catch { /* blocked or broken: use the defaults */ }
const HASTE = [['Normal', 1], ['Fast', 1.7], ['Very fast', 3]], PICTURE = { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' }
if (!HASTE[chosen.haste]) chosen.haste = 0
if (!Object.hasOwn(MODES, chosen.mode)) chosen.mode = 'normal'
if (!Object.hasOwn(PICTURE, chosen.picture)) chosen.picture = 'auto'
if (!Object.hasOwn(STYLES, chosen.look)) chosen.look = Object.keys(STYLES)[0]
const noise = sounds()
// Which button does what. A player can change all of it, and every hint reads it from here.
const buttons = input.createBindings({
  id: manifest.id, actions: ['up', 'down', 'left', 'right', 'use', 'cancel', 'endTurn', 'nextUnit', 'undo', 'map', 'bag', 'centre', 'rotateLeft', 'rotateRight', 'nearer', 'further', 'pause'],
  // A pad has no digits, so one of its buttons goes through the skills.
  more: { skill: { label: 'Next skill', pad: [4] } },
  labels: { up: 'Walk or point up', down: 'Walk or point down', left: 'Walk or point left', right: 'Walk or point right', use: 'Open, talk, act', nextUnit: 'Next hero', bag: 'Pack' },
})
input.touchStyle(buttons); void buttons.learnKeyboard()
/** The look and the quality to draw in. Phones start in Low. */
const drawing = () => [chosen.look, chosen.picture === 'auto' ? coarse ? 'low' : 'medium' : chosen.picture]
const keep = () => { try { localStorage.setItem(manifest.id + ':settings', JSON.stringify(chosen)) } catch { /* private mode: forget it on reload */ } }
const after = (list, one) => { const all = Object.keys(list); return all[(all.indexOf(one) + 1) % all.length] }
const OPTIONS = [
  ['sound', 'Sound', () => chosen.sound ? 'On' : 'Off', () => { chosen.sound = !chosen.sound }],
  ['music', 'Music', () => chosen.music ? 'On' : 'Off', () => { chosen.music = !chosen.music }],
  ['haste', 'Fight speed', () => HASTE[chosen.haste][0], () => { chosen.haste = (chosen.haste + 1) % HASTE.length }],
  ['sure', 'Ask before each move', () => chosen.sure ? 'Yes' : 'No', () => { chosen.sure = chosen.sure ? 0 : 1 }],
  ['look', 'Art style', () => STYLES[chosen.look][0], () => { chosen.look = after(STYLES, chosen.look) }],
  ['picture', 'Quality', () => PICTURE[chosen.picture], () => { chosen.picture = after(PICTURE, chosen.picture) }],
  ['controls', 'Controls', () => 'Change', () => { void input.openControls(buttons) }],
]
const element = (tag, text) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; return el }
for (const [key, name, value, change] of OPTIONS) {
  const button = element('button'), state = element('b', value())
  button.type = 'button'; button.dataset.option = key
  button.append(element('span', name), state)
  button.onclick = () => { change(); state.textContent = value(); keep(); noise.effects(chosen.sound); noise.music(chosen.music) }
  $('options').append(button)
}
noise.effects(chosen.sound); noise.music(chosen.music)
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => noise.wake(), { capture: true })

// ---- Screens. The game clock only runs on 'play'. ----
let screen = 'title', lost = false, behind = 'title', state = game.view(), before = state, seenTick = game.tick, paint = null, moving = false, drawn = drawing(), kept = { ...chosen }
const cover = rendercanvas.menuAnimation()
const quality = rendercanvas.resolutionController(2, 45, { least: 0.75, pixels: 2.6e6, slowFrames: 10 })
// High quality may draw twice the pixels.
const fit = () => { cover.invalidate(); paint?.resize(quality.ratio(devicePixelRatio, innerWidth * innerHeight / (chosen.picture === 'high' ? 2 : 1))); still(); if (!$('chart').hidden) chart() }
function show(next, focus) {
  if (next === 'title') cover.invalidate()
  screen = document.body.dataset.screen = next
  recorder?.scene(next === 'play' ? place() : next, next === 'play' ? { mode: state.run.mode, step: state.run.step } : undefined)
  if (next !== 'play') { keys.clear(); game.pause('scene'); $('chart').hidden = true }
  noise.quiet(next === 'paused' || document.hidden)
  if (focus) $(focus).focus({ preventScroll: true })
}
/** The place the squad is in, in words. */
function place() {
  const { run } = state, { door, level } = run.at
  const deep = mapOf(run).underground
  return (door === null ? run.away ? jobOf(run).name : 'The town' : door === 'quest' ? jobOf(run).name : doorName(run, door)) + (level ? deep ? `, ${level + 1} floors down` : `, upstairs` : '')
}
// ---- Mouse, touch, keys and gamepad. ----
let device = coarse ? 'touch' : 'mouse', turning = null
const playing = () => screen === 'play' && !blocked && !lost && !moving
const field = $('front')
// The right button turns the view. It is taken before the map sees it.
field.addEventListener('pointerdown', e => {
  if (!playing() || e.button !== 2) return
  e.stopImmediatePropagation()
  field.setPointerCapture(e.pointerId)
  turning = { id: e.pointerId, x: e.clientX }
})
field.addEventListener('pointermove', e => { if (turning?.id === e.pointerId) { e.stopImmediatePropagation(); const by = (e.clientX - turning.x) * 0.007; paint.want.yaw += by; paint.cam.yaw = paint.want.yaw; turning.x = e.clientX } })
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(kind, e => { if (turning?.id === e.pointerId) turning = null })
input.mapPointer(field, {
  tap: at => { if (playing()) point(at, true) },
  pan(dx, dy) { if (!playing()) return; const a = paint.ground(innerWidth / 2, innerHeight / 2), b = paint.ground(innerWidth / 2 - dx, innerHeight / 2 - dy); look(paint.want.x + b.x - a.x, paint.want.y + b.y - a.y); paint.cam.x = paint.want.x; paint.cam.y = paint.want.y; following = false },
  zoom(k, at) { if (playing()) zoom(k, paint.ground(at.x, at.y)) },
  hover(at) { if (at) device = 'mouse'; if (!playing()) return; hovered = at; if (state.run.fight) point(at, false) },
})
addEventListener('pointerdown', e => { device = e.pointerType === 'mouse' ? 'mouse' : 'touch' }, true)
addEventListener('keydown', () => { device = 'keys' }, true)
const DIRS = ['up', 'down', 'left', 'right']
const keys = input.bindInput($('hud'), { priority: [], opposites: [['left', 'right'], ['up', 'down'], ['rotateLeft', 'rotateRight'], ['nearer', 'further']] }, buttons.keys, playing)
const pads = input.standardPad(0.22)
/** One press of a key or a pad button while playing. */
function press(name) {
  const { fight } = state.run, chose = sel.skill || sel.fixed || ui.cursor
  if (name === 'pause') { if (fight && chose && device !== 'pad') { ui.cursor = null; return drop() } return pause() }
  if (name === 'map') return map()
  if (name === 'centre') return centre()
  if (name === 'bag') return unpack('pack', { who: fight && sel.who || 'h1' })
  if (!fight) { if (name === 'use') useNear(); return }
  if (name === 'use') { if (sel.aim === null && ui.cursor) aim(cursorCell()); commit() }
  if (name === 'nextUnit') next(1)
  if (name === 'skill') cycle()
  if (name === 'undo') undo()
  if (name === 'cancel') { if (sel.aim !== null || sel.skill) drop(); else undo() }
  if (name === 'endTurn') end()
}
addEventListener('keydown', e => {
  const digit = /^(Digit|Numpad)([1-9])$/.exec(e.code)
  if (digit && !e.repeat && playing() && state.run.fight) slots[digit[2] - 1]?.click()
})

// A menu choice is one command between ticks. The clock stands still again afterwards.
function choose(type, args = null) {
  game.resume()
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args })
  game.step()
  game.pause('scene')
  state = before = game.view()
  seenTick = game.tick
  save()
}
/** What the player asks for while the clock runs. It goes out with the next tick. */
const wishes = []
const order = (type, args = null) => { wishes.push({ type, args }) }

let lesson = null, said = '', until = 0, ended = 0, spot = null, close = null, asked = 0, following = true, hovered = null, fought = null
function play() {
  if (state.run.over) return result()
  show('play')
  if (blocked) return pause() // Another tab has the save, so nothing from here on would be kept.
  close = null; asked = 0; wishes.length = 0
  drawSquad(); refresh()
  if (!paint.ready(state.run)) return travel()
  // The street behind the title is the same map, so there was no journey that set the light and the view.
  paint.mood(state.run)
  if (state.run.fight && !zoomed) face(true)
  game.resume()
}
function begin(free) {
  if (blocked || lost) return
  choose('start', { mode: chosen.mode, free })
  paint.clear(); paint.reset()
  following = true; fought = null
  // The first steps are taught by doing them, once, in the first game.
  lesson = state.games === 1 ? { walk: !free, fight: 0 } : null
  ended = 0; said = ''; until = 0
  if (free) say('The guild board hangs on the wall. Pick a quest.', 5)
  play()
}
/** Draws the place again in the look and the quality that are chosen now. The map stays, so the game goes on where it was. */
async function dress() {
  const next = drawing(), run = behind === 'title' ? null : state.run
  if (!paint || lost || String(next) === String(drawn)) return
  moving = true
  $('curtain').textContent = 'Drawing…'
  document.body.classList.add('moving')
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  try { await paint.dress(run, ...next); drawn = next; kept = { ...chosen } } catch (error) {
    // Without the network a look that was never fetched is not there. The one from before is.
    console.error(error)
    chosen.look = kept.look; chosen.picture = kept.picture
    for (const [key, , value] of OPTIONS) document.querySelector(`[data-option=${key}] b`).textContent = value()
    keep()
    note('That style did not load. Try again when you are online.', true)
    await paint.dress(run, ...drawn)
  } finally {
    moving = false
    document.body.classList.remove('moving')
  }
  if (!run) dawn()
  fit()
}
/** The title looks over the town, wherever the squad is. After the story it shows the morning. */
const dawn = () => paint.mood(null, state.run?.step >= 5)
/** Goes to the map the squad is on now, or with null to the town behind the title. Behind a curtain, while the clock stands still. */
function travel(run = state.run) {
  if (moving) return
  moving = true
  $('curtain').textContent = run ? place() : ''
  document.body.classList.add('moving')
  game.pause('scene')
  if (run) recorder?.scene(place(), { step: run.step })
  // Two frames, so that the curtain is on the screen before the work starts.
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    try {
      await paint.show(run)
      if (run) {
        following = true
        paint.jump(run.lead.x, run.lead.y)
        if (run.fight) face(true)
      } else dawn()
      fit()
      $('hint').textContent = ''
    } catch (error) {
      recorder?.error(error); console.error(error)
      $('curtain').textContent = 'This place did not load. Reload to try again. Your game is saved.'
      return
    }
    moving = false
    document.body.classList.remove('moving')
    drawSquad(); refresh()
    if (screen !== 'play') still(); else if (blocked) pause(); else game.resume()
  }))
}
function pause() {
  if (screen !== 'play' || moving) return
  const { run } = state, left = extras(run)
  $('paused-title').textContent = place()
  $('paused-note').textContent = `${MODES[run.mode].name} · ${clock(run.t)} · ${goal(run).text}.` + (!run.quest && run.step < 5 && left.length ? ' Also: the watch house is full of Red Hoods.' : '')
  $('flee').hidden = !run.fight
  show('paused', 'resume')
  still()
  paint.chart($('plan'), run, spot)
  save()
}
function resume() { if (!blocked && !lost && state.run) play() }
function map() { $('chart').hidden = !$('chart').hidden; if (!$('chart').hidden) chart() }
const chart = () => paint.chart($('chart').firstElementChild, state.run, spot)
function setup() {
  $('modes').replaceChildren(...Object.entries(MODES).map(([id, mode]) => {
    const button = element('button', mode.name)
    button.type = 'button'; button.dataset.mode = id
    button.setAttribute('aria-pressed', chosen.mode === id)
    button.onclick = () => { chosen.mode = id; keep(); setup(); $('modes').querySelector('[aria-pressed=true]').focus() }
    return button
  }))
  $('mode-note').textContent = MODES[chosen.mode].note + '.' + (state.best[chosen.mode] ? ` Your best time is ${clock(state.best[chosen.mode])}.` : '') + (state.run && !state.run.over ? ' A new game replaces the one you have.' : '')
  show('setup', 'story-start')
}
function title() {
  const on = !!state.run // A finished story goes on to its last page, where the guild waits.
  $('play').textContent = on ? 'Continue' : 'Start'
  $('setup-open').hidden = !on
  $('settings-open').classList.toggle('only', !on)
  show('title', 'play')
  if (paint && !lost && !paint.ready(null)) travel(null)
}

// ---- Talking, buying, the board and the squad ----
function talk(event) {
  paint.talk(event.id)
  if (event.shop) return unpack(event.shop, { says: event.says.join(' ') })
  $('talk-title').textContent = event.name
  $('words').replaceChildren(...event.says.map(line => element('p', line)))
  show('talk', 'talk-done')
}
// The pack and the shops are one screen of the SDK. It says what the player wants, and the rules decide.
let open = null, wrong = '', mirror = null, rising = 0 // `rising` is when the talents open after a fight that brought a new level.
const art = document.createElement('canvas')
const goods = rpgui.itemScreen($('goods'), {
  cannot: wish => { const c = commandFor(state.run, open, wish); return typeof c === 'string' ? c : null },
  label: (wish, thing) => wish.from === 'shop' ? buyLabel(state.run, open.what, thing.id) : null,
  look(thing) { if (open.what === 'inn' && Object.hasOwn(CLASSES, thing?.id ?? '') && thing.id !== open.look) { open.look = thing.id; stock() } },
  tab(id) { open.who = id; wrong = ''; stock() },
  ask(wish) {
    if (blocked || lost) return
    const command = commandFor(state.run, open, wish)
    wrong = typeof command === 'string' ? command : ''
    if (!wrong) {
      choose(...command)
      const [type, { id }] = command
      if (type === 'learn') {
        recorder?.event('learned', { hero: posing(), talent: command[1].talent, level: levelOf(state.run.heroes.find(h => h.id === id)) + 1 })
        // On to the next hero who has something to choose.
        if (open.rise && !choices(state.run.heroes.find(h => h.id === open.who)).length) open.who = state.run.heroes.find(h => choices(h).length)?.id ?? open.who
      }
      noise.play(type === 'learn' ? 'hire' : type === 'drink' ? 'drink' : id === 'bed' ? 'heal' : Object.hasOwn(CLASSES, id) ? 'hire' : 'buy')
      if (type === 'buy') recorder?.event('bought', { id, left: state.run.coins })
    }
    stock()
  },
  close: () => leave(),
})
function stock() {
  const { run } = state
  goods.draw({ ...goodsView(run, open, art, faces.merchant && `url(${faces.merchant}) center/cover`), wrong })
  const hired = open.what === 'pack' && !run.fight && nameAt(run) === 'inn' && open.who !== 'h1' && run.heroes.find(h => h.id === open.who)
  if (!hired) return
  const part = element('button', `Let ${hired.name} go`)
  part.type = 'button'; part.className = 'it-btn'; part.id = 'part'
  part.onclick = () => { if (blocked || lost) return; choose('part', { id: hired.id }); open.who = 'h1'; stock(); goods.root.querySelector('button')?.focus() }
  goods.root.querySelector('nav').append(part)
}
/** `what` is `pack`, or the shop somebody keeps. */
function unpack(what, more) {
  if (screen === 'play' && moving) return
  // Opening the pack by hand also acknowledges the pending level-up prompt.
  if (what === 'pack') rising = 0
  open = { what, who: 'h1', look: Object.keys(CLASSES)[0], ...more }; wrong = ''
  stock(); show('goods')
  mirror = paint.mirror(art)
  ;(goods.root.querySelector('[data-key]') ?? goods.root.querySelector('button'))?.focus({ preventScroll: true })
}
/** Who stands on the canvas of the screen: the one looked at in the inn, else a hero. */
const posing = () => open.what === 'inn' ? open.look : state.run.heroes.find(h => h.id === (open.what === 'pack' ? open.who : 'h1')).kind
function leave() { document.activeElement?.blur(); mirror?.dispose(); mirror = null; paint.talk(null); play() }
function board() {
  const { run } = state
  $('board-title').textContent = run.quest ? 'You have a quest. Swap it?' : 'Guild board'
  $('posters').replaceChildren(...posters(run).map((job, i) => {
    const li = element('li'), button = element('button'), kind = SORTS[job.sort].label
    button.type = 'button'; button.dataset.poster = i
    button.append(element('small', `${kind} · danger ${'★'.repeat(job.danger)}`), element('b', job.goal), element('span', SORTS[job.sort].outside ? 'One street, end to end, by cart' : job.sort === 'village' ? 'A whole village, a day down the road' : 'Not far from the town gate'), element('i', job.pay + ' coins'))
    button.setAttribute('aria-label', `${job.goal}. ${kind}, danger ${job.danger} of 5, pays ${job.pay} coins`)
    button.onclick = () => {
      if (blocked || lost) return
      choose('take', { index: i })
      noise.play('taken')
      recorder?.event('quest', { sort: job.sort, job: job.job, danger: job.danger, seed: job.seed })
      say('The road starts at the town gate. Rest and buy potions first.', 5)
      play()
    }
    li.append(button)
    return li
  }))
  show('board')
  $('posters').querySelector('button').focus({ preventScroll: true })
}
function result() {
  const { run } = state, got = stars(run), best = state.best[run.mode]
  $('stars').textContent = '★'.repeat(got) + '☆'.repeat(3 - got)
  $('stars').setAttribute('aria-label', got + ' of 3 stars')
  $('tally').replaceChildren(...[['Time', clock(run.t) + (best === run.t ? ' · your best' : '')], ['Fights won', run.won], ['Fights lost', run.falls], ['Foes beaten', run.stopped], ['Coins left', run.coins]].map(([name, value]) => { const li = element('li', name); li.append(element('b', value)); return li }))
  $('note').textContent = [extras(run).length ? 'The watch house is still full of Red Hoods.' : 'You cleared the watch house too.', run.falls > 2 ? 'Lose two fights or fewer for another star.' : '', 'The guild board has quests in places nobody has seen yet.'].filter(Boolean).join(' ')
  recorder?.event('won', { mode: run.mode, seconds: Math.round(run.t / 60), falls: run.falls, stars: got })
  noise.play('won')
  show('result', 'stay')
}
/** Draws the game once behind a menu, where it stands. */
function still() {
  if (!paint || lost || moving || screen === 'play' || screen === 'title') return
  if (state.run && paint.ready(state.run)) paint.frame(state.run, null, 1, performance.now(), 0, true, ui)
}
function say(text, seconds = 2.5) { said = text; until = performance.now() + seconds * 1000; $('status').textContent = text }
let bannerTimer = 0
function banner(text, foe) { const b = $('banner'); b.textContent = text; b.className = foe ? 'foe' : ''; void b.offsetWidth; b.classList.add('on'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { b.className = '' }, 1100); $('status').textContent = text }

// ---- The camera. It moves when the player moves it, when the squad walks, and to show what a foe does off the screen.
// Choosing, opening and closing never move it. ----
function look(x, y) { const m = mapOf(state.run); paint.want.x = Math.max(0, Math.min(m.width, x)); paint.want.y = Math.max(0, Math.min(m.height, y)) }
function zoom(k, on) {
  const was = paint.want.dist, now = Math.max(8, Math.min(44, was / k)), part = now / was
  // A zoom the player chose in a fight stays.
  if (zoomed) zoomed = now
  paint.want.dist = now
  if (on && !following) look(on.x + (paint.want.x - on.x) * part, on.y + (paint.want.y - on.y) * part)
}
function centre() {
  const f = state.run.fight && sel.who && paint.figure(sel.who)
  if (f) look(f.x, f.y); else following = true
}
/** The part of the screen that no panel covers. */
function free() {
  const low = innerHeight <= 480, tall = innerWidth < innerHeight
  // On a tall screen the camera buttons end at `lens`; below them the whole width is free.
  return { lens: tall ? 328 : Infinity, l: low ? 120 : 8, r: innerWidth - (low ? 284 : tall ? 58 : 64), t: low ? 60 : tall ? 176 : 112, b: innerHeight - (low ? 40 : 206) }
}
/** Brings a spot of the map into view when a panel or the edge hides it. */
function see(at) {
  if (!at) return
  const p = paint.project(at.x, at.y, 0.7), f = free()
  if (p.x < f.l || p.x > f.r || p.y < f.t || p.y > f.b) look(at.x, at.y)
}
/** At the start of a fight: everybody in one picture, squad and foes. Afterwards the old zoom comes back. */
let zoomed = null
function face(now) {
  const { run } = state, { want } = paint, map = mapOf(run), all = up(run).map(u => at(map, u.cell)), f = free(), cos = Math.cos(want.yaw), sin = Math.sin(want.yaw)
  // How far apart they stand to the right and up the screen.
  const span = way => { const n = all.map(way); return [(Math.min(...n) + Math.max(...n)) / 2, Math.max(...n) - Math.min(...n) + 4.5] }, [right, wide] = span(p => (p.y + 0.5) * cos - (p.x + 0.5) * sin), [ahead, deep] = span(p => (p.x + 0.5) * cos + (p.y + 0.5) * sin)
  following = false
  zoomed ??= want.dist
  const see = paint.span(), fits = Math.max(wide / see.wide * innerWidth / (f.r - f.l), deep / see.deep * innerHeight / (f.b - f.t))
  want.dist = Math.max(want.dist, Math.min(34, fits))
  // The middle of the free part is not the middle of the screen.
  const dx = (innerWidth / 2 - (f.l + f.r) / 2) / innerWidth * see.wide * want.dist, dy = ((f.t + f.b) / 2 - innerHeight / 2) / innerHeight * see.deep * want.dist, r = right + dx, a = ahead + dy
  look(a * cos - r * sin, a * sin + r * cos)
  if (now) { paint.jump(want.x, want.y); paint.cam.dist = want.dist }
}

// ---- Pointing. On foot a tap walks there or to what stands there. In a fight it shows first what would happen. ----
/** What the picture shows of the choice: squares, path, odds. */
const ui = { who: null, stops: null, range: null, targets: null, covers: null, path: null, odds: null, to: null, good: false, plans: null, spot: null, cursor: null, haste: 1, lantern: null, free: null }
const sel = { who: null, skill: null, aim: null }
function point(p, press) {
  if (!p) { if (!sel.fixed && state.run.fight) { sel.aim = null; preview() } return }
  const { run } = state
  if (!run.fight) {
    if (!press) return
    let best = null
    for (const o of actions(run)) { const f = o.kind === 'talk' ? paint.figure('p' + o.id) ?? o : o, q = paint.project(f.x, f.y, o.kind === 'talk' ? 0.8 : 0.7), far = Math.hypot(q.x - p.x, q.y - p.y); if (far < (coarse ? 46 : 36) && (!best || far < best.far)) best = { o, far } }
    const g = best?.o ?? paint.ground(p.x, p.y)
    following = true
    order('walk', { x: g.x, y: g.y, ...best && { id: best.o.id } })
    paint.ping(g.x, g.y); noise.play('tap', 0.6)
    return
  }
  if (paint.busy) { if (press) hurry = true; return }
  ui.cursor = null
  const cell = cellAt(p)
  if (press) aim(cell, true); else if (!sel.fixed) { sel.aim = cell; preview() }
}
/** The square under a point of the screen. Someone who stands there counts from head to foot. */
function cellAt(p) {
  const { run } = state, map = mapOf(run)
  let best = null
  for (const u of up(run)) { const f = paint.figure(u.id); if (!f) continue; for (const z of [0.25, 0.75, 1.2]) { const q = paint.project(f.x, f.y, z * f.big), far = Math.hypot(q.x - p.x, q.y - p.y); if (far < 20 && (!best || far < best.far)) best = { cell: u.cell, far } } }
  if (best) return best.cell
  const g = paint.ground(p.x, p.y), x = Math.floor(g.x), y = Math.floor(g.y)
  return x < 0 || y < 0 || x >= map.width || y >= map.height ? null : y * map.width + x
}
const hero = () => state.run.fight && sel.who ? unit(state.run, sel.who) : null
/** What choosing this square would do: { type, args, text, label } or null with the reason in `text`. */
function plan(cell) {
  const { run } = state, u = hero()
  if (!u || cell === null) return { text: u ? about(u) : '' }
  const there = unitAt(run, cell), skill = sel.skill
  if (skill) {
    const def = skillOf(u, skill), why = ready(run, u, skill)
    if (why) return { text: `<b>${def.name}</b>. ${def.text} <span class="bad">${why}.</span>` }
    const list = targets(run, u, skill)
    if (!list.includes(cell)) return { text: `<b>${def.name}</b>. ${def.text}` + (list.length ? '' : ` <span class="bad">${def.at === 'ally' ? 'Nobody in reach is hurt.' : 'Nobody in reach.'}</span>`) }
    const hits = victims(run, u, skill, cell), heal = def.heal && there ? Math.min(def.heal, there.max - there.hp) : 0
    const all = def.heal && def.area ? up(run, 'hero').filter(h => h.hp < h.max && covers(run, u, skill, cell).includes(h.cell)).map(name) : null
    return { type: 'act', args: { id: u.id, skill, to: cell }, covers: def.area ? covers(run, u, skill, cell) : null, odds: hits, good: !def.attack && !def.damage,
      text: `<b>${def.name}</b>. ` + (all ? all.length ? `Heals ${all.join(', ')} by up to ${def.heal}.` : 'Nobody near is hurt.' : heal ? `Heals ${name(there)} by ${heal}.` : hits.length ? hits.map(h => `${name(unit(run, h.id))}: ${h.chance}% for ${h.damage}${def.times ? ', twice' : ''}`).slice(0, 3).join(', ') + (hits.length > 3 ? ` and ${hits.length - 3} more` : '') + '.' + (hits.some(h => unit(run, h.id).side === 'hero') ? ' <span class="bad">Hits your own.</span>' : '') + (hits.length === 1 && hits[0].why.length ? ' ' + hits[0].why.join(', ') + '.' : '') : def.text),
      label: def.name }
  }
  if (there?.side === 'foe') {
    const why = ready(run, u, 'strike')
    if (targets(run, u, 'strike').includes(cell) && !why) { const o = odds(run, u, there); return { type: 'act', args: { id: u.id, skill: 'strike', to: cell }, odds: [{ id: there.id, ...o }], label: `Attack · ${o.chance}%`, text: `<b>${name(u)} hits ${name(there)}</b> ${o.chance} times in 100, for ${o.damage}. ` + o.why.join(', ') + (o.why.length ? '.' : '') } }
    return { text: `${about(there)} <span class="bad">${why || (u.reach > 2 ? 'No clear shot from here' : 'Out of reach from here')}.</span>` }
  }
  if (there) return { text: about(there), who: there.id }
  if (!u.ap) return { text: `${name(u)} has no actions left. ` + about(u) }
  const r = reach(run, u)
  if (!r.stops.includes(cell)) return { text: about(u) }
  const risk = dangers(run, u, cell), { all, safe, cover } = shelter(run, cell), who = all.length === 1 ? 'the ' + name(all[0]) : all.length + ' with bows'
  return { type: 'move', args: { id: u.id, to: cell }, path: pathTo(r, cell), to: cell, label: 'Move here',
    text: `<b>Move here.</b> ` + (risk.length ? `<span class="bad">${risk.length === 1 ? name(unit(run, risk[0].id)) + ' can' : risk.length + ' foes can'} reach you here, for up to ${risk.reduce((n, d) => n + d.damage, 0)}.</span>` : 'Nobody can reach you here next turn.') + (!all.length ? '' : !safe ? ` <span class="bad">No cover from ${who}: arrows do 1 more.</span>` : safe < all.length ? ` Cover from ${safe} of ${who}.` : ` <span class="good">Cover from ${who}: ${cover}% harder to hit.</span>`) }
}
const name = u => u.side === 'hero' ? state.run.heroes.find(h => h.id === u.id).name : FOES[u.kind].name
const about = u => u.side === 'hero' ? `<b>${name(u)}</b>, ${CLASSES[u.kind].name.toLowerCase()}, ${u.hp} of ${u.max} health. ` + (u.ap ? `${u.ap === 2 ? 'Two actions' : 'One action'} left: move, attack once, or use a skill.` : 'Done for this turn.') : `<b>${name(u)}</b>, ${u.hp} of ${u.max} health, hits for ${u.damage}. ${FOES[u.kind].text}`
let now = { text: '' }
function preview() {
  const { run } = state
  if (!run?.fight || run.fight.result || !paint) return
  const u = hero(), acts = u && !paint.busy
  now = plan(sel.aim)
  Object.assign(ui, { who: sel.who, covers: now.covers ?? null, odds: now.odds ?? null, path: now.path ?? null, to: now.to ?? null, good: !!now.good, stops: null, shelter: null, range: null, targets: null })
  if (acts && sel.skill) {
    const def = skillOf(u, sel.skill), list = ready(run, u, sel.skill) ? [] : targets(run, u, sel.skill)
    ui.good = !def.attack && !def.damage
    if (def.at === 'spot') ui.range = list; else ui.targets = list
  } else if (acts) {
    if (u.ap) { ui.stops = reach(run, u).stops; ui.shelter = ui.stops.map(c => [c, shelter(run, c).cover]).filter(c => c[1]) }
    ui.targets = ready(run, u, 'strike') ? [] : targets(run, u, 'strike')
  }
  if ($('info').innerHTML !== now.text) $('info').innerHTML = now.text
  $('commit').disabled = !now.type || !!paint.busy
  $('commit').textContent = now.type ? now.label : sel.skill ? 'Choose a target' : 'Choose a square'
}
/** A skill like Guard needs no target. With one chosen, somebody it reaches stands for the skill itself, and any other square is a change of mind. */
function meant(cell) {
  const u = hero(), def = u && sel.skill && skillOf(u, sel.skill)
  if (!def || def.at !== 'self' || cell === u.cell) return cell
  const side = unitAt(state.run, cell)?.side
  if (def.area && !ready(state.run, u, sel.skill) && side === (def.attack || def.dazes ? 'foe' : 'hero') && covers(state.run, u, sel.skill, u.cell).includes(cell)) return u.cell
  drop()
  return cell
}
/** Points at a square. Doing so again, or a click when moves are not asked for, does it. */
function aim(cell, press) {
  if (cell === null || paint.busy) return
  cell = meant(cell)
  const there = unitAt(state.run, cell)
  if (there?.side === 'hero' && !sel.skill && there.id !== sel.who) { pick(there.id); return }
  const again = sel.fixed && sel.aim === cell
  sel.aim = cell; sel.fixed = true
  preview()
  if (!now.type) { sel.fixed = false; return }
  noise.play('tap', 0.5)
  if (press && (again || !chosen.sure && device === 'mouse')) commit()
}
function commit() {
  if (!now.type || paint.busy || wishes.length) return
  order(now.type, now.args)
  sel.skill = null; sel.aim = null; sel.fixed = false; ui.cursor = null
}
function drop() { sel.skill = null; sel.aim = null; sel.fixed = false; refresh() }
function pick(id) { if (paint.busy) return; sel.who = id; sel.skill = null; sel.aim = null; sel.fixed = false; noise.play('tap', 0.6); refresh() }
function next(way) {
  const list = up(state.run, 'hero'), live = list.filter(u => u.ap), from = live.length ? live : list
  if (!from.length) return
  const i = from.findIndex(u => u.id === sel.who)
  pick(from[(i + way + from.length) % from.length].id)
}
function skill(id) {
  const u = hero()
  if (!u || paint.busy) return
  if (sel.skill === id) { if (now.type) return commit(); return drop() }
  sel.skill = id; sel.fixed = false
  // What needs no pointing is ready at once. With one target there is nothing to choose either.
  const list = ready(state.run, u, id) ? [] : targets(state.run, u, id)
  const { at: where } = skillOf(u, id)
  sel.aim = where === 'self' ? u.cell : where !== 'spot' && list.length === 1 ? list[0] : null
  sel.fixed = sel.aim !== null
  noise.play('tap', 0.6)
  refresh()
}
function cycle() { const u = hero(); if (!u) return; const list = [null, ...deck(u).filter(id => !ready(state.run, u, id) && id !== 'strike')], i = list.indexOf(sel.skill), id = list[(i + 1) % list.length]; if (id) { sel.skill = null; skill(id) } else drop() }
function undo() { if (!paint.busy && state.run.fight?.undo.length) { order('undo'); sel.aim = null; sel.fixed = false } }
function end() { if (paint.busy || !state.run.fight || state.run.fight.result || wishes.length) return; drop(); order('end'); banner('Their turn', true); noise.play('foe') }
const cursorCell = () => Math.floor(ui.cursor.y) * mapOf(state.run).width + Math.floor(ui.cursor.x)
/** Moves the square pointer by keys or a stick, as seen on the screen. */
function nudge(x, y) {
  if (paint.busy) return
  const u = hero(), map = mapOf(state.run), from = ui.cursor ?? (u ? at(map, u.cell) : null)
  if (!from) return
  const q = Math.round((paint.want.yaw + Math.PI / 2) / (Math.PI / 2)), [dx, dy] = [[x, y], [-y, x], [-x, -y], [y, -x]][((q % 4) + 4) % 4]
  ui.cursor = { x: Math.max(0, Math.min(map.width - 1, Math.floor(from.x) + dx)) + 0.5, y: Math.max(0, Math.min(map.height - 1, Math.floor(from.y) + dy)) + 0.5 }
  sel.aim = meant(cursorCell()); sel.fixed = false
  preview()
}
const deck = u => [...skillsOf(u), 'potion', 'flask']

const slots = Array.from({ length: 7 }, (_, i) => {
  const button = element('button')
  button.type = 'button'
  input.onPress(button, () => { const u = hero(); if (u) skill(deck(u)[i]) })
  $('skills').append(button)
  return button
})
/** Everything that follows from the state and the choice: buttons, squares and what the foes will do. */
function refresh() {
  const { run } = state, { fight } = run ?? {}
  document.body.classList.toggle('fight', !!fight)
  $('deck').hidden = !fight || !!fight.result
  if (!fight || fight.result) {
    Object.assign(ui, { who: null, stops: null, shelter: null, range: null, targets: null, covers: null, path: null, odds: null, to: null, plans: null, cursor: null })
    if (!fight) sel.who = sel.skill = sel.aim = null
    return drawSquad()
  }
  if (!hero() || hero().hp <= 0) sel.who = up(run, 'hero')[0]?.id ?? null
  // When the chosen one is done, the next who is not takes over. The camera stays where it is.
  if (!hero()?.ap && !sel.skill) sel.who = up(run, 'hero').find(u => u.ap)?.id ?? sel.who
  ui.plans = forecast(run)
  const u = hero(), idle = !up(run, 'hero').some(u => u.ap)
  const many = u ? deck(u).length : 6
  slots[6].hidden = many < 7; $('skills').classList.toggle('seven', many > 6)
  if (u) deck(u).forEach((id, i) => {
    const button = slots[i], def = skillOf(u, id), why = ready(run, u, id), key = `${id}/${why}/${sel.skill === id}/${def.uses ? run[def.uses] : u.cd[id] ?? ''}`
    if (button.dataset.key === key) return
    button.dataset.key = key; button.dataset.skill = id
    button.innerHTML = `<svg viewBox="0 0 28 28" aria-hidden="true"><use href="#i-${id}"/></svg><span>${def.name}</span>` + (def.uses ? `<small>${run[def.uses]}</small>` : u.cd[id] ? `<small>${u.cd[id]}</small>` : '')
    button.setAttribute('aria-pressed', sel.skill === id)
    button.setAttribute('aria-label', def.name + (why ? ', ' + why.toLowerCase() : ''))
    // It can still be pressed, to read what it does and why not now.
    button.style.opacity = why ? 0.45 : 1
  })
  $('undo').disabled = !fight.undo.length
  $('end').classList.toggle('ready', idle)
  preview()
  drawSquad()
}
/** The cards of the squad: health, and in a fight the actions that are left. */
let faces = {}, cardsKey = ''
function drawSquad() {
  const { run } = state
  if (!run) return
  const rows = run.heroes.map(h => { const u = run.fight && unit(run, h.id), f = u && paint?.figure(h.id), hp = f?.hp ?? u?.hp ?? h.hp; return { h, hp: Math.max(0, hp), max: u?.max ?? maxHp(run, h), ap: u ? u.ap : null, on: u && sel.who === h.id, learns: !run.fight && choices(h).length > 0 } }), key = JSON.stringify(rows.map(r => [r.h.id, r.h.name, r.hp, r.max, r.ap, r.on, r.learns])) + Object.keys(faces).length
  if (key === cardsKey) return
  cardsKey = key
  const had = document.activeElement?.dataset?.hero
  $('cards').replaceChildren(...rows.map(({ h, hp, max, ap, on, learns }) => {
    const li = element('li'), button = element('button'), face = element('img'), bar = element('i')
    button.type = 'button'; button.dataset.hero = h.id
    button.style.setProperty('--tone', CLASSES[h.kind].colour)
    button.classList.toggle('down', !hp)
    if (ap !== null) button.setAttribute('aria-pressed', !!on)
    button.setAttribute('aria-label', `${h.name}, ${CLASSES[h.kind].name}, ${hp} of ${max} health` + (ap === null ? '' : `, ${ap} actions left`) + (learns ? ', can learn a talent' : ''))
    face.src = faces[h.kind] ?? 'data:,'; face.alt = ''
    bar.style.setProperty('--part', hp / max)
    button.append(face, element('b', h.name), bar)
    if (learns) button.append(element('em', '+'))
    if (ap !== null) { const pips = element('span'); for (let i = 0; i < 2; i++) { const pip = element('b'); pip.className = ap > i ? 'on' : ''; pips.append(pip) } button.append(pips) }
    input.onPress(button, () => { if (state.run.fight) { if (unit(state.run, h.id).hp > 0) pick(h.id) } else unpack('pack', { who: h.id }) })
    li.append(button)
    return li
  }))
  if (had) $('cards').querySelector(`[data-hero=${had}]`)?.focus({ preventScroll: true })
}

$('play').onclick = () => state.run ? resume() : setup()
$('setup-open').onclick = setup
$('setup-back').onclick = title
$('story-start').onclick = () => begin(false)
$('board-start').onclick = () => begin(true)
$('resume').onclick = resume
$('leave').onclick = title
$('flee').onclick = () => { if (blocked || lost) return; choose('flee'); play() }
$('talk-done').onclick = () => { paint.talk(null); play() }
input.onPress($('pack-open'), () => { if (playing()) press('bag') })
$('board-done').onclick = play
$('stay').onclick = () => { if (blocked || lost) return; choose('stay'); say('The guild board has quests for you.', 5); play() }
$('again').onclick = setup
const useNear = () => { if (close) order('use'); else if (canGoHome(state.run)) order('home') }
for (const [id, go] of [['pause', pause], ['chart-open', map], ['offer', useNear], ['home', () => order('home')], ['commit', () => commit()], ['undo', undo], ['end', end], ['centre', centre], ['turn-left', () => { paint.want.yaw -= Math.PI / 4 }], ['turn-right', () => { paint.want.yaw += Math.PI / 4 }]]) input.onPress($(id), go)
for (const [button, from] of [['settings-open', 'title'], ['paused-settings', 'paused']]) $(button).onclick = () => { behind = from; show('settings', 'settings-back'); still() }
$('settings-back').onclick = async () => {
  if (moving) return
  await dress()
  if (behind === 'title') title(); else { show('paused', 'paused-settings'); still() }
}
// The menus. While playing, the keys are read once a frame.
addEventListener('keydown', e => {
  if (e.repeat || e.defaultPrevented || screen === 'play') return
  const what = buttons.actionOf(e), out = what === 'pause' || what === 'cancel'
  // The button that opened the pack closes it.
  if (screen === 'goods') { if (out || what === 'bag') { e.preventDefault(); leave() } return }
  if (!out) return
  e.preventDefault()
  back()
})
/** One step back out of a menu. */
function back() {
  if (screen === 'paused') resume()
  else if (screen === 'goods') leave()
  else if (screen === 'talk') $('talk-done').click()
  else if (screen === 'board') play()
  else if (screen === 'settings') $('settings-back').click()
  else if (screen === 'setup') title()
}
const keyLine = () => { $('keys').textContent = buttons.text('Click to walk, talk and fight. Drag to move the view, right-drag or {rotateLeft} and {rotateRight} to turn it, wheel to zoom, {centre} to go back to the squad. {up} {left} {down} {right} walk too, and {use} opens and talks. In a fight: {nextUnit} for the next hero, 1 to 6 for skills, {up} {left} {down} {right} and {use} to point and act, {undo} to undo, {endTurn} to end the turn. {map} for the map, {bag} for the pack, {pause} to pause.', 'mouse') }
keyLine(); buttons.onChange(keyLine)
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); if (saves.dirty) void saves.flush() }
  noise.quiet(document.hidden || screen === 'paused')
})
addEventListener('resize', fit)

// ---- What the player reads while playing ----
const write = (el, text) => { if (el.textContent !== text) el.textContent = text }
const WALK = { mouse: 'Click where the squad should walk. Drag to move the view.', touch: 'Tap where the squad should walk. Drag to move the view, pinch to zoom.', keys: 'Walk with {up} {left} {down} {right}. {use} opens doors.', pad: 'Walk with {up}. {use} opens doors.' }
const FIGHT = [
  ['Each hero has two actions. Blue squares are in reach: pick one to move.', run => run.fight.units.some(u => u.side === 'hero' && u.ap < 2)],
  ['A red frame is a foe you can hit. Pick it to see the odds first.', run => run.fight.units.some(u => u.side === 'hero' && u.hit) || run.fight.round > 1],
  ['The tags over their heads show what they will do. Then end your turn.', run => run.fight.round > 1],
]
function hud(t) {
  const { run } = state, { fight } = run
  write($('kit'), many(run.coins, 'coin') + (run.potion ? '   ' + many(run.potion, 'potion') : '') + (fight ? `   Round ${fight.round}` + (fight.hold ? ` of ${fight.hold}` : '') : ''))
  document.body.classList.toggle('busy', !!fight && paint.busy)
  // Looking for doors and the way there costs more than a frame should, so ten times a second is enough.
  if (t - asked > 100) {
    asked = t
    close = fight ? null : offer(run)
    const g = goal(run), lead = run.lead
    spot = g.x === undefined ? null : { x: g.x, y: g.y }
    $('goal').classList.toggle('none', !spot || !!fight)
    const far = spot ? Math.hypot(spot.x - lead.x, spot.y - lead.y) : 0
    write($('goal').lastElementChild, fight ? fight.hold ? `Hold out for ${fight.hold} rounds` : `Beat them all: ${up(run, 'foe').length} left` + (fight.waves.length ? ', more are coming' : '') : g.text + (far > 8 ? ` · ${Math.round(far * 1.2)}\u00a0m` : ''))
    ui.spot = spot && far > 1.2 ? spot : null
    if (run.quest && fight?.hold) { const h = heartOf(jobOf(run), regionOf(run)); ui.lantern = { x: h.x, y: h.y } }
    $('offer').hidden = !close
    if (close) { const key = close.shut ? '' : buttons.button('use', device); write($('offer'), (key && key + ' · ') + close.text); $('offer').classList.toggle('shut', !!close.shut) }
    $('home').hidden = !!fight || !canGoHome(run)
    if (fight) drawSquad()
  }
  if (spot && !fight) { const a = paint.project(run.lead.x, run.lead.y), b = paint.project(spot.x, spot.y); $('goal').style.setProperty('--way', Math.atan2(b.x - a.x, a.y - b.y) + 'rad') }
  let teach = ''
  if (lesson?.walk) { if (run.at.door !== null || run.step) lesson.walk = false; else teach = buttons.text(WALK[device], device) }
  if (lesson && fight && !fight.result && lesson.fight < FIGHT.length && !paint.busy) { if (FIGHT[lesson.fight][1](run)) lesson.fight++; teach = FIGHT[lesson.fight]?.[0] ?? '' }
  write($('hint'), t < until ? said : teach)
}

let hurry = false
/** Takes in what happened in one tick. */
function happened() {
  const { run } = state
  if (!run) return
  paint.react(run)
  let calls = false
  for (const e of run.events) {
    if (e.type === 'fight') { calls = true; if (paint.ready(run)) face(false); until = 0; banner(e.size > 3 ? 'They see you!' : 'To arms!', true); noise.play('wake'); recorder?.event('fight', { place: place(), foes: e.size }) }
    if (e.type === 'move' || e.type === 'swing' || e.type === 'cast' || e.type === 'round' || e.type === 'end') calls = true
    if (e.type === 'enter') { noise.play('door'); calls = true }
    if (e.type === 'shut') { noise.play('shut'); say(e.text + '.', 3) }
    if (e.type === 'ambush') say('An ambush! The Red Captain wants the big house back.', 4)
    if (e.type === 'won') { calls = true; noise.play('clear'); following = true; recorder?.event('won fight', { place: place(), fell: e.fell }); say(`The fight is won. ${e.coins} coins, ${e.xp} XP.` + (e.lost.length ? ` You lost ${e.lost.join(' and ')}.` : e.fell ? ' The fallen get up, badly hurt.' : '') + (e.healed ? ' Your healer mends 3 on everyone.' : ''), 4) }
    if (e.type === 'level') { rising = performance.now() + 1500; noise.play('won'); recorder?.event('level up', { heroes: e.ids.length, level: levelOf(run.heroes.find(h => h.id === e.ids[0])) + 1 }) }
    if (e.type === 'carried') { calls = true; following = true; noise.play('lost'); recorder?.event('lost fight', { place: place(), bill: e.bill }); say(`Beaten. The town patched you up for ${e.bill} coins.` + (e.lost.length ? ` You lost ${e.lost.join(' and ')}.` : ' Those you beat earlier stay beaten.'), 6) }
    if (e.type === 'clear') { recorder?.event('cleared', { place: e.name }); say({ hideout: `The big house is empty. You find ${e.pay} coins.`, street: `The street is yours. The townsfolk give you ${e.pay} coins.`, watch: `The watch house is free again. ${e.pay} coins from the town.`, crypt: `The Bone Captain falls apart. ${e.pay} coins in his grave.` }[e.name], 5) }
    if (e.type === 'quest') { noise.play('won'); recorder?.event('quest done', { goal: e.goal, pay: e.pay, falls: run.falls }); say(`${e.goal}: done. ${e.pay} coins for you.`, 5); calls = true }
    if (e.type === 'chest') { noise.play('chest'); say(e.kind === 'coins' ? `${e.coins} coins.` : e.kind === 'potion' ? 'A potion.' : 'A fire flask.', 2.5); calls = true }
    if (e.type === 'lifted') say(`You take the ${e.what}. Something heard you.`, 4)
    if (e.type === 'lit') say('The lantern burns. Now they all come.', 4)
    if (e.type === 'talk') { noise.play('talk'); calls = true; talk(e) }
    if (e.type === 'board') { noise.play('talk'); board() }
  }
  if (calls) { save(); refresh() }
  if (run.step !== before.run?.step || run.heroes.length !== before.run?.heroes.length) drawSquad()
}

// ---- The clock ----
function take() {
  if (game.tick === seenTick) return
  before = state
  state = game.view()
  seenTick = game.tick
  happened()
}
let last = 0, lastSave = 0, lastChart = 0, stride = 0, beat = 0
function frame(t) {
  requestAnimationFrame(frame)
  const ms = t - last, dt = Math.min(0.1, ms / 1000)
  last = t
  if (document.hidden || lost || moving || !paint) return
  // A press belongs to the screen it was made on. Start must not pause and then resume in one frame.
  const on = screen, from = input.connectedPad(), pad = pads.poll(from)
  if (pad.held || pad.move.x || pad.move.y || pad.aim.x || pad.aim.y) device = 'pad'
  if (on !== 'play') {
    input.walkMenu(pad, { start: () => { if (screen === 'paused') resume() }, back })
    if (screen === 'goods' && buttons.padOf('bag').some(b => pad.pressed & 1 << b)) leave()
    if (screen === 'title' && cover.draw(t, calm.matches)) paint.stroll(t, calm.matches)
    else if (screen === 'talk') paint.frame(state.run, null, 1, t, dt, calm.matches, ui)
    else if (screen === 'goods') mirror?.draw(posing(), calm.matches ? 0 : t)
    return
  }
  if (pad.disconnected) return pause()
  if (!paint.ready(state.run)) return travel()
  if (quality.sample(ms)) fit()
  keys.pollPad(from, buttons.pad)
  const { pressed, move } = keys.flush()
  for (const name of pressed) if (screen === 'play') press(name)
  if (screen !== 'play') return
  const { fight } = state.run, held = name => +move.includes(name)
  const x = held('right') - held('left'), y = held('down') - held('up'), turn = held('rotateRight') - held('rotateLeft') + pad.aim.x, out = held('further') - held('nearer') + pad.aim.y
  if (turn) { paint.want.yaw += turn * dt * 1.8; paint.cam.yaw = paint.want.yaw }
  if (out) zoom(Math.exp(-out * dt * 1.4))
  const cos = Math.cos(paint.want.yaw), sin = Math.sin(paint.want.yaw), way = [-sin * x - cos * y, cos * x - sin * y], fresh = pressed.some(name => DIRS.includes(name))
  if (fresh && !fight && !$('chart').hidden) map()
  // In a fight the directions move the square pointer, a square at a time.
  if (fight && (x || y) && (fresh || t > beat)) { beat = t + (fresh ? 320 : 170); nudge(x, y); see(ui.cursor) }
  if (!fight && (way[0] || way[1])) following = true
  // The fight is over once everything has been shown.
  if (fight?.result && !paint.busy && !wishes.length) { if (!ended) ended = t; else if (t - ended > 450) { ended = 0; order('next') } }
  // A new level: the talents open by themselves, once the end of the fight has been seen.
  if (rising && t > rising && !fight && !wishes.length && !moving && screen === 'play') {
    rising = 0
    const first = state.run.heroes.find(h => choices(h).length)
    if (first) return unpack('pack', { who: first.id, rise: true })
  }
  // The callback runs before each tick, so what happened in every tick is seen even when two run in one frame.
  game.frame(t, tick => {
    take()
    if (game.paused) return // Somebody speaks: this tick is asked for again when the game goes on.
    const going = screen === 'play' && paint.ready(state.run), cap = v => Math.max(-100, Math.min(100, Math.round(v * 100)))
    game.enqueue({ tick, seq: 0, type: 'go', args: going && !state.run.fight ? way.map(cap) : [0, 0] })
    if (going) wishes.splice(0).forEach((w, i) => game.enqueue({ tick, seq: i + 1, ...w }))
  })
  take()
  if (screen !== 'play') return
  if (!paint.ready(state.run)) return travel()
  const { run } = state
  ui.free = free()
  if (!run.fight) {
    if (following) { paint.want.x = run.lead.x; paint.want.y = run.lead.y }
    stride += Math.hypot(run.lead.x - (before.run?.lead.x ?? run.lead.x), run.lead.y - (before.run?.lead.y ?? run.lead.y))
    if (stride > 0.8) { stride = 0; noise.play('step', 0.4) }
  } else if (paint.busy && paint.acting) see(paint.acting)
  if (t - lastSave > 8000) { lastSave = t; save() }
  hud(t)
  if (!$('chart').hidden && t - lastChart > 200) { lastChart = t; chart() }
  ui.haste = HASTE[chosen.haste][1] * (hurry ? 3 : 1)
  if (!run.fight && zoomed) { paint.want.dist = zoomed; zoomed = null }
  paint.frame(run, before.run, game.alpha, t, dt, calm.matches, ui)
}
// Let the first worker cache the opening scene as it loads.
try {
  await release.updateButton({ when: () => screen === 'title', save: () => !slot || blocked || save() })
  await release.offlineButton($('offline'))
} catch { $('offline').textContent = 'Offline storage unavailable' }

try {
  try {
    paint = await painter($('view'), $('sight'), ...drawn, {
      sound: name => noise.play(name),
      turn() { banner('Your turn'); noise.play('turn') },
      idle() { hurry = false; refresh() },
    })
  } catch (error) {
    console.error(error)
    if (!document.createElement('canvas').getContext('webgl2')) {
      $('story').textContent = 'This game needs 3D graphics (WebGL), and this browser has none or has it turned off. Try another browser, or turn on hardware acceleration in its settings.'
      $('play').textContent = 'No 3D here'
    }
    throw error
  }
  // The graphics chip can be taken away at any time, by sleep, a driver or another tab. The game says so and starts again.
  paint.canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    pause()
    lost = true
    save()
    $('resume').disabled = true
    note('The graphics stopped. Reload to go on.' + (slot && !blocked ? ' Your place is saved.' : ''), true)
  })
  faces = paint.faces()
  await paint.show(null)
  if (!moving) await dress() // A style picked while all this was loading.
  dawn()
  paint.reset()
  if (state.run) paint.jump(state.run.lead.x, state.run.lead.y)
  fit()
  $('play').disabled = false
  title()
  requestAnimationFrame(frame)
} catch (error) {
  recorder?.error(error)
  if (paint) console.error(error)
  if ($('play').textContent.startsWith('Loading')) $('play').textContent = 'Could not load. Reload to try again.'
}
// For the browser tests and the console.
window.lantern = { view: () => game.view(), map: () => mapOf(state.run), screen: () => screen, moving: () => moving, busy: () => !!paint?.busy, tick: () => game.tick, picture: () => paint?.info, project: (x, y, z) => paint.project(x, y, z), sizeOf: id => paint.figure(id)?.big ?? 1, ground: (x, y) => paint.ground(x, y), goal: () => goal(state.run), actions: () => actions(state.run), step: () => STEPS[state.run.step], sel: () => ({ ...sel, plan: now.type ?? null }) }
