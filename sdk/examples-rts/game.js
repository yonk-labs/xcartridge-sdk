import { enableReviews } from './reviews.js'
// The shell: saves, screens, picking, orders, keys and the clock. The battle is in the SDK's `rts`, the game around it in rules.js, the picture in draw.js.
import { debug, input, release, rendercanvas, rts, runtime, storage, ui } from './sdk.js'
import { objective } from './missions.js'
import { TEAMS, MISSIONS, STYLES } from './data.js'
import { GAME, askOf, forget, worldOf } from './land.js'
import { rules } from './rules.js'
import { createPicture } from './draw.js'
import { oilNear, refineryOn } from './field.js'
import { createSound } from './sound.js'
import * as screens from './screens.js'

const { GROUND, HOUSES, SQUADS } = rts
const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const coarse = matchMedia('(pointer: coarse)')
// Settings stay on this device and out of the save.
const settings = { sound: true, music: true, picture: coarse.matches ? 'low' : 'medium' }
try { Object.assign(settings, JSON.parse(localStorage.getItem(manifest.id + '/settings'))) } catch { /* blocked or broken: use the defaults */ }
const sound = createSound(settings)
const buttons = input.createBindings({
  id: manifest.id, actions: ['up', 'down', 'left', 'right', 'use', 'cancel', 'nearer', 'further', 'centre', 'time', 'faster', 'pause'],
  more: {
    idle: { label: 'Next idle engineers', keys: ['KeyN'], pad: [5] }, // not Tab as well: that walks the buttons, and everything can be done with keys alone
    army: { label: 'Pick the whole army', keys: ['KeyQ'], pad: [4] }, build: { label: 'Build', keys: ['KeyB'], pad: [3] }, study: { label: 'Research', keys: ['KeyR'], pad: [6] },
    stop: { label: 'Stop', keys: ['KeyG'] }, hold: { label: 'Hold this place', keys: ['KeyH'] }, march: { label: 'Move without fighting', keys: ['KeyM'], pad: [7] }, retreat: { label: 'Retreat', keys: ['KeyT'] },
  },
  labels: { up: 'Look north', down: 'Look south', left: 'Look west', right: 'Look east', use: 'Pick, or give the order, in the middle', cancel: 'Drop, or close', centre: 'Go to my base', time: 'Pause or go on', pause: 'Menu' },
})
input.touchStyle(buttons); void buttons.learnKeyboard()
const keyLine = () => input.connectedPad() ? `Gamepad: the stick moves the view, ${buttons.nameOfPad(0)} picks and gives orders, the cross walks the buttons.` : buttons.text('Keys: {up} {left} {down} {right} move the view, {idle} idle engineers, {army} army, {build} build, {study} research, {time} pause, {faster} speed, {centre} base. Shift and a digit keeps a group, the digit picks it.')
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => sound.unlock(), { capture: true })

// ---- Saves. An older copy is kept every few commits, so a damaged save can go back. ----
let slot = null, revision = 0, saved = null, damaged = false, refused = false, blocked = false
const usable = snapshot => snapshot.saveVersion <= manifest.saveVersion && !!rules.decode(structuredClone(snapshot.state))
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 4, every: 12 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, usable))
  revision = saved?.revision ?? 0
  // The record can be whole and still be one these rules refuse. That can be this build's fault, so nothing is replaced unless the player asks.
  try { refused = !!saved && !usable(saved) } catch { refused = true }
  if (refused) saved = null
} catch { slot = null }
const label = text => { $('save').textContent = text ?? (refused ? 'Not saving' : slot ? 'Saved' : 'Not saved: this browser blocks storage'); document.body.classList.toggle('unsaved', text === 'Could not save') }
label()
const saves = storage.createSaveQueue({
  slot,
  snapshot: () => game.snapshot(revision + 1),
  saved(snapshot) { revision = snapshot.revision; label() },
  conflict() {
    blocked = true
    label('Another tab is playing this game. Reload to go on here.')
    document.body.classList.add('blocked')
    openMenu()
  },
  error(error) { recorder?.error(error); label('Could not save') },
})
const save = () => !refused && saves.save()

// The rules change their state in place. So where everybody was one step ago, and what is new, is noted on the way.
let was = new Map(), heard = []
const told = new WeakSet()
const watched = { ...rules, step(state, batch) {
  was = new Map(state.battle?.squads.map(q => [q.id, { x: q.x, y: q.y, yaw: q.yaw }]))
  const next = rules.step(state, batch)
  for (const e of next.battle?.events ?? []) if (!told.has(e)) { told.add(e); heard.push(e) }
  return next
} }
const game = runtime.createRuntime(manifest, watched, Math.floor(Math.random() * 2 ** 31), saved ?? undefined)
game.pause('scene')
let s = game.view()
// Null unless the page was opened with ?log or ?debug.
let recorder = debug.createRecorder({ id: manifest.id, build: manifest.version })
if (recorder) { recorder.attach(game); debug.recorderPanel(recorder) }

// ---- Orders ----
/** An order for the next step. While time stands still it is carried out at once, and time stays where it is. */
function order(type, args = {}, now = held) {
  if (blocked || refused) return
  if (!now) return game.enqueueNext(type, args)
  const paused = game.paused
  game.resume()
  game.enqueueNext(type, args); game.enqueueNext('freezeTick', null)
  game.step()
  if (paused) game.pause(paused)
  after()
}

// ---- Screens ----
let screen = 'title', held = false, speed = 1, sure = '', loading = false, pic = null, ended = 0
let note = damaged ? (saved ? 'Your save was damaged. You are back at an earlier point.' : 'Your save was damaged and could not be repaired.') : ''
// A shared seed repeats a skirmish opening without changing saved games or missions.
const requested = new URLSearchParams(location.search).get('seed')
const battleSeed = () => /^\d{1,6}$/.test(requested) ? Number(requested) : Math.floor(Math.random() * 1e6)
const choice = { map: 0, level: 'easy', style: s.ask?.style }
if (s.ask) Object.assign(choice, { map: s.ask.map, level: s.ask.level })
// What is picked, what is being placed (`plan`), and what the next tap means (`arm`).
let picked = new Set(), house = 0, foe = null, plan = null, arm = '', sheet = '', box = null, groups = {}, say = { text: '', until: 0, bad: false }
const pings = []
const world = () => worldOf(s.ask)
const drop = () => { picked = new Set(); house = 0; foe = null; plan = null; arm = ''; sure = '' }

function show(next) {
  screen = $('app').dataset.screen = next
  $('play').hidden = next !== 'play'; $('page').hidden = next === 'play'
  if (next !== 'play') { ui.patch($('page'), next === 'title' ? screens.title(s, { settings, note, refused }) : next === 'setup' ? screens.setup(s, choice, GAME.endless) : screens.result(s)); $('page').scrollTop = 0 }
  if (next === 'result') {
    $('paused').hidden = true; sure = ''
    $('page').querySelector('[data-do=again]')?.focus({ preventScroll: true })
  }
  clock()
  if (next !== 'play') recorder?.scene(next)
}
function clock() {
  const go = screen === 'play' && s.battle?.won === null && !held && !loading && !blocked && $('paused').hidden && !document.hidden
  if (go) game.resume(); else game.pause(held ? 'user' : 'scene')
}
let drawn = null
let flat = !GAME.looks
async function picture() {
  if (GAME.flat) {
    const gl = !settings.flat && document.createElement('canvas').getContext('webgl2')
    flat = !gl
    if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  const make = flat && GAME.flat ? (await GAME.flat()).createPicture : createPicture
  return make($('view'), $('sight'), settings.picture)
}
async function play(ask = null) {
  drop(); sheet = ''; held = false; ended = 0; heard = []; groups = {}; pings.length = 0; say.until = 0; $('paused').hidden = true
  loading = true; $('wait').hidden = false; show('play')
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  try {
    pic ??= await picture()
    if (ask) order('begin', ask, true)
    recorder?.scene('play', { map: s.ask.map ?? s.ask.seed, level: s.ask.level })
    fit()
    if (drawn !== world()) { drawn = world(); await pic.open(drawn); mapOf() }
    const b = s.battle, home = b.houses.find(h => h.side === 0 && h.kind === 'command')
    pic.settle(b); pic.mist(b, true)
    if (home) Object.assign(pic.eye, { x: home.x + home.w / 2, y: home.y + home.h + 1, far: innerWidth < innerHeight ? 74 : 62 })
    while (pic.busy) await new Promise(done => setTimeout(done, 20))
    await pic.prepare()
  } catch (error) { console.error(error); recorder?.error(error); note = 'The pictures could not load. Reload to try again.'; drawn = null; loading = false; $('wait').hidden = true; return show('title') }
  if (ask) void save()
  if (flat && GAME.looks && !settings.flat) tell('Using 2D graphics because WebGL is unavailable.')
  loading = false; $('wait').hidden = true; last = performance.now(); clock(); render()
}
function begin(ask) { void play(ask) }
const leaveMenu = () => { $('paused').hidden = true; sure = ''; clock(); void sound.quiet(document.hidden) }
const drawMenu = () => ui.patch($('menu'), screens.menu({ settings, sure, speed, flat, keys: keyLine() }))
function openMenu() {
  if (screen !== 'play' || loading || s.battle?.won !== null || !$('paused').hidden) return
  $('paused').hidden = false; $('resume').textContent = blocked ? 'Reload to go on here' : 'Back to the battle'
  drawMenu(); $('resume').focus({ preventScroll: true }); clock(); void save()
}
// The panel grows when it has more to show. The view keeps its place, so only what is always there counts.
const low = () => { const map = $('map').getBoundingClientRect(), tools = $('tools').getBoundingClientRect(); return innerHeight - Math.min(map.top, tools.top) + 8 }
const middle = () => ({ x: innerWidth / 2, y: (innerHeight - low() + $('bar').offsetHeight) / 2 })
const quality = rendercanvas.resolutionController(2, 20, { least: GAME.looks ? 0.65 : 1, pixels: GAME.looks ? 2200000 : Infinity })
function fit() { pic?.resize(quality.ratio(devicePixelRatio, innerWidth * innerHeight), low(), $('bar').offsetHeight) }
addEventListener('resize', fit)

const keep = () => { try { localStorage.setItem(manifest.id + '/settings', JSON.stringify(settings)) } catch { /* this visit only */ } }
const redraw = () => screen === 'play' ? drawMenu() : show(screen)
const twice = (key, act) => { if (sure !== key) { sure = key; $('paused').hidden ? render() : drawMenu(); return } sure = ''; act() }
const ids = (kind = '') => s.battle.squads.filter(q => picked.has(q.id) && (!kind || q.kind === kind)).map(q => q.id)
const tell = (text, bad = false, seconds = 4) => { say = { text, bad, until: performance.now() + seconds * 1000 } }
const mine = test => s.battle.squads.filter(q => q.side === 0 && test(q))
const idle = q => q.kind === 'engineers' && q.order.do === 'stand'
const pick = (list, add = false) => { const all = add ? new Set(picked) : new Set(); for (const id of list) all.has(id) && add && list.length === 1 ? all.delete(id) : all.add(id); drop(); picked = all; sheet = ''; render() }

const doing = {
  continue: () => void play(), setup: () => show('setup'), title: () => { note = ''; show('title') },
  sound: () => { settings.sound = settings.music = !settings.sound; sound.set(); keep(); redraw() },
  graphics: () => {
    settings.flat = !settings.flat; keep()
    pic?.dispose(); $('view').replaceChildren(); pic = drawn = null; forget()
    show('title')
  },
  picture: () => { settings.picture = { low: 'medium', medium: 'high', high: 'low' }[settings.picture]; keep(); drawMenu(); void pic?.setQuality(settings.picture) },
  controls: () => { void input.openControls(buttons) },
  async renew() { try { await storage.startOver(slot, runtime.createRuntime(manifest, rules, 1), revision); return location.reload() } catch (error) { recorder?.error(error) } note = 'Could not start again. Reload and retry.'; show('title') },
  map: ({ map }) => { choice.map = map === 'new' ? null : Number(map); show('setup') }, level: ({ level }) => { choice.level = level; show('setup') },
  speed: () => { speed = speed % 3 + 1; render(); drawMenu() },
  style: () => { choice.style = choice.style === undefined ? 0 : choice.style + 1 < STYLES.length ? choice.style + 1 : undefined; show('setup') },
  mission: ({ mission }) => { const { map, seed, level } = MISSIONS[mission]; begin({ map, seed, level, mission: Number(mission) }) },
  begin: () => begin({ map: choice.map, style: choice.style, seed: battleSeed(), level: choice.level }),
  again: () => begin(s.ask),
  leave: () => twice('leave', () => { leaveMenu(); void save(); show('title') }),
  yield: () => twice('yield', () => { leaveMenu(); order('yield', {}, true); void save() }),
  // While playing
  sheet: ({ sheet: next }) => { sheet = sheet === next ? '' : next; plan = null; arm = ''; render() },
  idle() { const list = mine(idle), all = list.length ? list : mine(q => q.kind === 'engineers'); if (!all.length) return tell('You have no engineers. The command post trains them.', true); const q = all[(all.findIndex(o => picked.has(o.id)) + 1) % all.length]; pick([q.id]); look(q.x, q.y) },
  army() { const list = mine(q => q.kind !== 'engineers'); if (list.length) pick(list.map(q => q.id)) },
  only: ({ kind }) => pick(ids(kind)), drop: () => { drop(); render() },
  stop: () => order('stop', { ids: ids() }), hold: () => order('hold', { ids: ids() }), retreat: () => { order('retreat', { ids: ids() }); sound.play('order') },
  arm: ({ arm: next }) => { arm = next; render() }, disarm: () => { arm = ''; render() },
  plan({ kind }) { sheet = ''; const { x, y } = pic.eye, oil = kind === 'refinery' && oilNear(s.battle, world().land, x, y)
    plan = { kind, x: 0, y: 0, from: null, why: null, work: null }; if (oil) { look(...oil); move(oil[0] + 0.5, oil[1] + 0.5) } else move(x, y); render() },
  unplan: () => { plan = null; render() }, place,
  train: ({ kind }) => { order('train', { id: house, kind }); sound.play('order') }, cancel: ({ n }) => order('cancel', { id: house, n: Number(n) }),
  study: ({ tech }) => { order('study', { tech }); sound.play('order') },
  sell: () => twice('sell', () => { pic.sold(house); order('sell', { id: house }); house = 0 }),
}
document.addEventListener('click', e => {
  const at = e.target.closest?.('[data-do]'); if (!at || at.disabled) return
  sound.play('tap'); doing[at.dataset.do]({ ...at.dataset }); if (screen === 'play' && $('paused').hidden) render()
  if (e.detail && screen === 'play') at.blur() // after a click the keys belong to the field again
})
$('resume').onclick = () => { if (blocked) return location.reload(); leaveMenu(); render() }
$('menu-open').onclick = openMenu
$('pause').onclick = () => { held = !held; clock(); render() }
$('speed').onclick = doing.speed
$('objective').onclick = () => { const goal = objective(s, world().land); if (goal) look(...goal.at) }

// ---- Building ----
function move(x, y) {
  const b = s.battle, { land } = world(), { w, h } = HOUSES[plan.kind]
  plan.x = Math.max(1, Math.min(land.width - w - 1, Math.round(x - w / 2))); plan.y = Math.max(1, Math.min(land.height - h - 1, Math.round(y - h / 2)))
  // A refinery jumps to the oil that is under the finger.
  if (plan.kind === 'refinery') { const o = land.oil.find(([a, c]) => Math.hypot(a + 0.5 - x, c + 0.5 - y) < 5); if (o) { const good = refineryOn(b, land, o, plan.x, plan.y); if (good) [plan.x, plan.y] = good } }
  check()
}
function check() {
  const [x, y] = plan.from ?? [plan.x, plan.y]
  const quote = rts.quoteBuild(s.battle, world().land, 0, plan.kind, x, y, plan.from ? [plan.x, plan.y] : undefined)
  plan.quote = quote
  plan.work = plan.from ? null : quote.sites[0].work
  plan.why = mine(q => q.kind === 'engineers').length ? quote.why : 'Train engineers at the command post.'
  if (plan.why) for (const site of quote.sites) site.ok = false
}
/** The engineers for a job: the picked ones, or whoever is idle or near. */
function crew(x, y) {
  const own = ids('engineers'); if (own.length) return own
  const cost = q => Math.hypot(q.x - x, q.y - y) + (idle(q) ? 0 : q.order.do === 'gather' ? 12 : 60), best = mine(q => q.kind === 'engineers').sort((a, b) => cost(a) - cost(b))[0]
  return best ? [best.id] : []
}
function place({ more = false } = {}) {
  if (!plan) return // a press that came late: the building is placed already
  const spec = HOUSES[plan.kind]; check()
  if (plan.why) { sound.play('no'); return tell(plan.why, true) }
  if (spec.line && !plan.from) { plan.from = [plan.x, plan.y]; check(); return render() }
  const [x, y] = plan.from ?? [plan.x, plan.y]
  order('build', { kind: plan.kind, x, y, ...(plan.from && { to: [plan.x, plan.y] }), ids: crew(plan.x, plan.y) }); sound.play('order')
  recorder?.event('build requested', { what: spec.name, x, y })
  if (more || spec.line) { plan.from = null; check() } else plan = null
  render()
}

// ---- Tapping, dragging and pointing ----
const look = (x, y) => { pic.eye.x = x; pic.eye.y = y }
function houseAt(sq) {
  if (!sq) return null
  const b = s.battle, all = [...b.houses.filter(h => h.side === 0), ...b.sides[0].known]
  // A tall front hides the ground behind it, so a tap that lands just behind a building means the building.
  for (const d of [0, 1, 2]) { const h = all.find(h => sq[0] >= h.x && sq[0] < h.x + h.w && sq[1] + d >= h.y && sq[1] + d < h.y + h.h); if (h) return h }
  return null
}
const ping = (x, y, colour) => pings.push({ x, y, colour, t: 0 })
/** Sends whoever is picked to do what makes sense there. */
function give(q, sq, how = 'charge') {
  const b = s.battle, { land } = world(), h = q ? null : houseAt(sq), all = ids(), diggers = ids('engineers'), rest = all.filter(id => !diggers.includes(id))
  if (!sq && !q) return
  if (!all.length) { if (house && sq) { order('rally', { id: house, x: sq[0], y: sq[1] }); ping(...sq, '#ffffff'); sound.play('order') } return }
  sound.play('order')
  if (how === 'go') {
    const [x, y] = sq ?? [q.x, q.y]
    order('go', { ids: all, x, y }); return ping(x, y, '#ffffff')
  }
  if (q?.side === 1 || h?.side === 1) { const t = q ?? h; order('attack', { ids: all, id: t.id }); return ping(q ? q.x : h.x + h.w / 2, q ? q.y : h.y + h.h / 2, TEAMS[1].colour) }
  const [x, y] = sq ?? [q.x, q.y], full = h && b.houses.find(o => o.id === h.id)
  if (full && diggers.length && (full.done < 1 || full.hp < HOUSES[full.kind].hp)) { order('help', { ids: diggers, id: full.id }); if (rest.length) order(how, { ids: rest, x, y }); return ping(x, y, '#ffd35c') }
  const at = near(x, y)
  if (at >= 0 && diggers.length) { order('gather', { ids: diggers, at }); if (rest.length) order(how, { ids: rest, x, y }); return ping(at % land.width + 0.5, Math.floor(at / land.width) + 0.5, '#ffd35c') }
  if (rest.length) order('charge', { ids: rest, x, y })
  if (diggers.length) order('go', { ids: diggers, x, y })
  ping(x, y, TEAMS[0].colour)
}
/** The tree or rock under a finger, or -1. A crown hangs over the squares behind its trunk. */
function near(x, y) {
  const { land } = world(), b = s.battle
  for (const [i, j] of [[0, 0], [0, 1], [0, 2], [1, 0], [-1, 0], [1, 1], [-1, 1]]) { const a = Math.floor(x) + i, c = Math.floor(y) + j, k = c * land.width + a; if (a >= 0 && c >= 0 && a < land.width && c < land.height && (land.ground[k] === GROUND.tree || land.ground[k] === GROUND.rock) && b.left[k] !== 0 && b.sides[0].seen[k]) return k }
  return -1
}
let tapped = { at: -1e9, x: 0, y: 0 }
function tap({ x, y }, e) {
  if (loading || s.battle.won !== null) return
  const touch = e?.pointerType === 'touch', b = s.battle, sq = pic.squareAt(x, y), q = pic.squadAt(b, x, y, touch, picked.size > 0), double = performance.now() - tapped.at < 350 && Math.hypot(x - tapped.x, y - tapped.y) < 24
  tapped = { at: double ? -1e9 : performance.now(), x, y }; sheet = ''
  if (plan) {
    if (!sq) return
    const { w, h, line } = HOUSES[plan.kind]
    // A tap inside an invalid preview must still be able to shift it to a legal site.
    const confirm = !plan.why && sq[0] >= plan.x && sq[0] < plan.x + w && sq[1] >= plan.y && sq[1] < plan.y + h
    if (!(touch && confirm)) move(...sq)
    if (!touch || confirm || line) return place({ more: e?.shiftKey })
    return render()
  }
  if (arm) { const how = arm; arm = ''; if (how === 'rally') { if (sq) { order('rally', { id: house, x: sq[0], y: sq[1] }); ping(...sq, '#ffffff') } } else give(q, sq, how); return render() }
  if (q && q.side === 0) return double ? pick(mine(o => o.kind === q.kind && Math.hypot(o.x - q.x, o.y - q.y) < 16).map(o => o.id)) : pick([q.id], e?.shiftKey)
  const h = q ? null : houseAt(sq)
  if ((touch || !e) && picked.size) { const own = h?.side === 0 ? b.houses.find(o => o.id === h.id) : null; if (!own || (ids('engineers').length && (own.done < 1 || own.hp < HOUSES[own.kind].hp))) { give(q, sq); return render() } }
  drop()
  if (h?.side === 0) { house = h.id; sound.play('tap') }
  else if (q || h) foe = (q ?? h).id
  render()
}
const front = $('front')
input.mapPointer(front, {
  tap, order: ({ x, y }) => { if (loading || s.battle.won !== null) return; if (plan || arm) { plan = null; arm = ''; return render() } give(pic.squadAt(s.battle, x, y, false), pic.squareAt(x, y)) },
  pan: (dx, dy) => pic?.pan(dx, dy), zoom: (k, at) => pic?.zoom(k, at.x, at.y),
  // With a mouse, dragging draws a box. A finger moves the map, and draws the box after holding still.
  grab: (from, e) => e.pointerType === 'mouse' && !plan ? boxing(from, e) : undefined, hold: (from, e) => plan ? undefined : (navigator.vibrate?.(15), boxing(from, e)),
  hover: at => { if (at && plan && pic) { const sq = pic.squareAt(at.x, at.y); if (sq) { move(...sq); render() } } },
})
const boxing = (from, e) => (to, state) => {
  box = state === 'move' ? { x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), w: Math.abs(to.x - from.x), h: Math.abs(to.y - from.y) } : null
  if (state !== 'drop') return
  const r = { x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), w: Math.abs(to.x - from.x), h: Math.abs(to.y - from.y) }, all = pic.inBox(s.battle, r), fighters = all.filter(q => q.kind !== 'engineers')
  if (all.length) pick((fighters.length ? fighters : all).map(q => q.id), e.shiftKey)
}

// ---- The small map ----
const map = $('map'), ink = map.getContext('2d')
let paper = null
const TINTS = { desert: ['#8a744c', '#c9ae78'], woodland: ['#47553a', '#7f9358'], jungle: ['#37503a', '#5f8f4e'], alien: ['#4a3d63', '#8a6fa8'] }
function mapOf() {
  const { land } = world(), [shut, open] = TINTS[askOf(s.ask).terrain] ?? TINTS.woodland, colours = [shut, open, '#3d5a34', '#a86a50', '#4f86a3']
  paper = new OffscreenCanvas(land.width, land.height); const c = paper.getContext('2d')
  for (let i = 0; i < land.ground.length; i++) { c.fillStyle = colours[land.ground[i]]; c.fillRect(i % land.width, Math.floor(i / land.width), 1, 1) }
  c.fillStyle = '#14110e'; for (const [x, y] of land.oil) c.fillRect(x - 1, y - 1, 3, 3)
}
function drawMap() {
  const b = s.battle, { land } = world(), me = b.sides[0], k = 2, W = land.width, H = land.height
  if (map.width !== W * k) { map.width = W * k; map.height = H * k }
  ink.imageSmoothingEnabled = false; ink.drawImage(paper, 0, 0, W * k, H * k)
  const mist = ink.getImageData(0, 0, W * k, H * k), d = mist.data
  for (let y = 0; y < H * k; y++) for (let x = 0; x < W * k; x++) { const v = me.seen[(y >> 1) * W + (x >> 1)], f = v === 2 ? 1 : v ? 0.62 : 0.12, i = (y * W * k + x) * 4; d[i] *= f; d[i + 1] *= f; d[i + 2] *= f }
  ink.putImageData(mist, 0, 0)
  const rect = (h, side) => { ink.fillStyle = TEAMS[side].colour; ink.fillRect(h.x * k, h.y * k, h.w * k, h.h * k) }
  for (const h of b.houses) if (h.side === 0) rect(h, 0); for (const h of me.known) rect(h, 1)
  for (const q of b.squads) if (q.side === 0 || me.seen[Math.floor(q.y) * W + Math.floor(q.x)] === 2) { ink.fillStyle = picked.has(q.id) ? '#fff' : TEAMS[q.side].colour; ink.fillRect(q.x * k - 2, q.y * k - 2, 4, 4) }
  const goal = objective(s, land)
  if (goal) { ink.strokeStyle = '#ffd137'; ink.lineWidth = 3; ink.beginPath(); ink.arc(goal.at[0] * k, goal.at[1] * k, 9, 0, 7); ink.stroke() }
  for (const p of pings) if (p.big) { ink.strokeStyle = '#ff5c4a'; ink.lineWidth = 2; ink.beginPath(); ink.arc(p.x * k, p.y * k, 4 + p.t % 1 * 14, 0, 7); ink.stroke() }
  const c = [[0, 0], [innerWidth, 0], [innerWidth, innerHeight], [0, innerHeight]].map(([x, y]) => pic.squareAt(x, y) ?? null); if (c.every(Boolean)) { ink.strokeStyle = '#ffffffc0'; ink.lineWidth = 1.5; ink.beginPath(); c.forEach(([x, y], i) => i ? ink.lineTo(x * k, y * k) : ink.moveTo(x * k, y * k)); ink.closePath(); ink.stroke() } else { ink.strokeStyle = '#ffffffc0'; ink.strokeRect(pic.eye.x * k - 14, pic.eye.y * k - 10, 28, 20) }
}
const spotOn = e => { const r = map.getBoundingClientRect(), { land } = world(); return [Math.max(0, Math.min(land.width - 0.1, (e.clientX - r.left) / r.width * land.width)), Math.max(0, Math.min(land.height - 0.1, (e.clientY - r.top) / r.height * land.height))] }
map.addEventListener('pointerdown', e => { if (loading) return; e.preventDefault()
  if (e.button === 2) {
    if (plan || arm) { plan = null; arm = ''; return render() }
    return give(null, spotOn(e))
  }
  if (arm) { const how = arm; arm = ''; if (how === 'rally') order('rally', { id: house, x: spotOn(e)[0], y: spotOn(e)[1] }); else give(null, spotOn(e), how); return render() } map.setPointerCapture(e.pointerId); look(...spotOn(e)) })
map.addEventListener('pointermove', e => { if (map.hasPointerCapture(e.pointerId)) look(...spotOn(e)) })
map.addEventListener('contextmenu', e => e.preventDefault())

// ---- What is on the screen besides the field ----
const setText = (node, html) => { if (node.innerHTML !== html) node.innerHTML = html }
function render() {
  if (screen !== 'play' || !s.battle) return
  const b = s.battle, { land } = world(), now = performance.now()
  const goal = objective(s, land)
  $('objective').hidden = !goal || !!sheet
  if (goal) $('objective').textContent = goal.text + (goal.left ? ' · ' + screens.clock(goal.left) : '')
  ui.patch($('goods'), screens.goods(b))
  ui.patch($('tools'), screens.tools(b, { sheet, idle: mine(idle).length, army: mine(q => q.kind !== 'engineers').length }))
  ui.patch($('panel'), screens.panel(b, land, { picked, house, foe, plan, arm, sure, touch: coarse.matches, keys: buttons.text('{build} Build · {army} Army · {idle} Engineers') }))
  $('sheet').hidden = !sheet; if (sheet) ui.patch($('sheet'), sheet === 'build' ? screens.build(b, mine(q => q.kind === 'engineers').length) : screens.study(b))
  $('pause').textContent = held ? 'Go on' : 'Pause'; $('pause').classList.toggle('on', held); $('speed').textContent = speed + 'x'; $('speed').setAttribute('aria-label', `Speed ${speed} times`)
  const message = say.until > now && (!held || say.bad)
  setText($('say'), message ? say.text : held ? 'Paused. You can still give orders.' : ''); $('say').classList.toggle('bad', message && say.bad)
}

// ---- After every step of the rules ----
function after() {
  s = game.view(); const b = s.battle, events = heard; heard = []
  if (!b || !pic || loading || drawn !== worldOf(s.ask)) return
  pic.react(events, b); pic.settle(b); pic.mist(b)
  const here = new Set(b.squads.map(q => q.id)); for (const id of picked) if (!here.has(id)) picked.delete(id)
  if (house && !b.houses.some(h => h.id === house)) house = 0
  if (plan) check()
  const seen = (x, y) => b.sides[0].seen[Math.floor(y) * world().land.width + Math.floor(x)] === 2, close = (x, y) => Math.hypot(x - pic.eye.x, y - pic.eye.y) < pic.eye.far * 0.7
  for (const e of events) {
    if (e.is === 'refused' && e.side === 0) {
      recorder?.event('refused', { command: e.command, reason: e.reason })
      tell(e.reason, true); sound.play('no')
    }
    else if (e.is === 'shot') { if (seen(e.x, e.y) && close(e.x, e.y)) sound.play(e.look) }
    else if (e.is === 'fell' || e.is === 'razed') { if (e.side === 0 || seen(e.x, e.y)) sound.play(e.is); if (e.is === 'razed') { recorder?.event(e.side ? 'destroyed' : 'lost building', { what: HOUSES[e.kind].name }); if (e.side === 0) tell(e.kind === 'command' ? 'Your command post has fallen.' : `You lost a ${HOUSES[e.kind].name.toLowerCase()}.`, true); else if (e.kind === 'command') tell('Their command post has fallen.') } }
    else if (e.side === 0 && e.is === 'built') { sound.play('built'); tell(`${HOUSES[e.kind].name} ready.`) }
    else if (e.side === 0 && e.is === 'trained') { sound.play('trained'); recorder?.event('trained', { what: SQUADS[e.kind].name }) }
    else if (e.side === 0 && e.is === 'studied') { sound.play('studied'); tell(`Research done: ${rts.TECHS[e.tech].name}.`) }
    else if (e.side === 0 && e.is === 'placed') sound.play('placed')
    else if (e.side === 0 && e.is === 'alarm') { sound.play('alarm'); tell('Your base is under attack.', true, 5); pings.push({ x: e.x, y: e.y, colour: TEAMS[1].colour, t: 0, big: true }) }
    else if (e.is === 'over') { sound.play(e.won === 0 ? 'won' : 'lost'); recorder?.event(e.won === 0 ? 'won' : 'lost', { level: s.ask.level, minutes: Math.round(b.tick / rts.RULES.hz / 60) }); drop(); sheet = ''; $('paused').hidden = true; clock(); void save() }
  }
}

// ---- Keys and pads ----
const down = new Set(), WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, pads = input.standardPad(0.25)
addEventListener('keydown', e => { const way = buttons.keys[e.code]; if (WAYS[way]) down.add(way) }); addEventListener('keyup', e => down.delete(buttons.keys[e.code])); addEventListener('blur', () => down.clear())
const leaning = () => { const p = input.connectedPad(); return !!p && Math.hypot(p.axes[0], p.axes[1]) > 0.3 }
/** One action from a key or a pad button. False leaves it to the browser, or lets the pad press the button it is on. */
function press(name, event) {
  if (screen !== 'play' || loading || s.battle.won !== null) return false
  if (!$('paused').hidden) return (name === 'pause' || name === 'cancel') && !event?.repeat ? $('resume').click() : false
  if (name === 'pause' && event?.code === 'Escape' && (sheet || plan || arm)) name = 'cancel' // Escape closes what is open before it opens the menu
  if (WAYS[name]) return event || leaning() ? undefined : false
  if (event?.repeat && name !== 'nearer' && name !== 'further') return
  const button = document.activeElement?.closest?.('#play button')
  if (name === 'use') { if (button) return event ? false : button.click(); return tap(middle(), null) }
  if (name === 'pause') openMenu()
  else if (name === 'time') $('pause').click()
  else if (name === 'faster') $('speed').click()
  else if (name === 'cancel') { if (sheet) sheet = ''; else if (plan?.from) { plan.from = null; check() } else if (plan || arm) { plan = null; arm = '' } else drop(); render() }
  else if (name === 'nearer' || name === 'further') pic.zoom(name === 'nearer' ? 1.15 : 1 / 1.15, innerWidth / 2, innerHeight / 2)
  else if (name === 'centre') { const h = s.battle.houses.find(h => h.side === 0 && h.kind === 'command'); if (h) look(h.x + h.w / 2, h.y + h.h) }
  else if (name === 'idle') doing.idle()
  else if (name === 'army') doing.army()
  else if (name === 'build' || name === 'study') { doing.sheet({ sheet: name }); if (sheet) $('sheet').querySelector('.grid button:enabled')?.focus() }
  else if (name === 'march') { if (picked.size) { arm = 'go'; render() } }
  else if (picked.size) doing[name]()
}
input.listen(buttons, { go: press, menu: () => document.querySelector('dialog[open]') ?? (!$('paused').hidden ? $('paused') : screen === 'play' && sheet ? $('sheet') : $('app')) })
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || screen !== 'play' || !$('paused').hidden) return
  const n = /^Digit([1-9])$/.exec(e.code)?.[1]; if (!n) return
  if (e.shiftKey) { if (picked.size) { groups[n] = [...picked]; tell(`Group ${n}: ${screens.many(picked.size, 'squad')}.`) } } else if (groups[n]) pick(groups[n].filter(id => s.battle.squads.some(q => q.id === id)))
})
document.addEventListener('visibilitychange', () => { if (document.hidden) openMenu(); clock(); void sound.quiet(document.hidden) })

// ---- The clock ----
let last = 0, lastSave = 0, lastPanel = 0, lastMap = 0
function frame(now) {
  requestAnimationFrame(frame)
  const passed = Math.min(100, now - last), dt = passed / 1000
  last = now
  if (screen !== 'play' || document.hidden || !pic || loading) return
  if (!game.paused) { if (quality.sample(passed)) fit(); if (game.frame(now, undefined, speed)) after(); if (now - lastSave > 15000) { lastSave = now; void save() } }
  if ($('paused').hidden) {
    const p = pads.poll(input.connectedPad()), fast = pic.eye.far * 0.75 * dt
    let dx = p.move.x, dy = p.move.y; for (const way of down) { dx += WAYS[way][0]; dy += WAYS[way][1] }
    if (dx || dy) { if (Math.hypot(p.move.x, p.move.y)) document.activeElement?.blur?.(); const { land } = world(); look(Math.max(2, Math.min(land.width - 2, pic.eye.x + dx * fast)), Math.max(2, Math.min(land.height - 2, pic.eye.y + dy * fast)))
      const sq = plan && pic.squareAt(middle().x, middle().y); if (sq) { move(...sq); render() } } // without a mouse it is built in the middle, so it is shown there
    if (p.aim.y) pic.zoom(1 - p.aim.y * dt * 1.5, innerWidth / 2, innerHeight / 2)
  }
  for (let i = pings.length - 1; i >= 0; i--) { pings[i].t += dt; if (pings[i].t > (pings[i].big ? 5 : 0.5)) pings.splice(i, 1) }
  const plans = plan?.quote.sites ?? null
  pic.frame(s.battle, was, held ? 1 : game.alpha, held || game.paused ? 0 : dt * speed, { picked, house, plan: plans, box, pings: pings.filter(p => !p.big).map(p => [p.x, p.y, p.t * 2, p.colour]) })
  if (now - lastPanel > 200) { lastPanel = now; render() }
  if (now - lastMap > 250) { lastMap = now; drawMap() }
  if (s.battle.won !== null) { ended ||= now; if (now - ended > 3200) show('result') }
}
show('title')
requestAnimationFrame(frame)
buttons.onChange(() => { if (!$('paused').hidden) drawMenu() })
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: () => !slot || blocked || refused || save() }).catch(() => label('Offline play is not available'))
// For the browser tests and the console.
window.supplyLine = { rush: n => { speed = n }, view: () => game.view(), screen: () => screen, loading: () => loading, held: () => held || !!game.paused, land: () => world().land, look, zoom: far => { pic.eye.far = far }, eye: () => ({ ...pic.eye }), square: (x, y) => pic.squareAt(x, y), spot: (x, y) => pic.at(x, y), info: () => ({ ...pic.renderer?.info.render, renderer: flat ? '2d' : '3d', droppedMs: game.droppedMs }), order }

enableReviews(manifest, () => game, () => recorder, next => { recorder = next })
