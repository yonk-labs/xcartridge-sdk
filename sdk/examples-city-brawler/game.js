// The screen: menus, controls, clock, saves and sound. Rules live in rules.js, the picture in draw.js.
import { debug, input, release, rendercanvas, rpgui, runtime, storage } from './sdk.js'
import { STYLES } from './data.js'
import { ALLEYS, FOES, FOOD, MENU, MODES, WEAPONS, alleyOf, brawl, cannotBuy, goal, inReach, kings, most, useful, weaponNear } from './rules.js'
import { painter } from './draw.js'
import { sounds } from './sound.js'

const $ = id => document.getElementById(id), write = (el, text) => { if (el.textContent !== text) el.textContent = text }
const element = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el }
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// ---- Saves ----
let slot = null, revision = 0, saved = null, damaged = false, blocked = false
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, old => !!runtime.createRuntime(manifest, brawl, 1, old))) // An older copy only counts when these rules can open it.
  revision = saved?.revision ?? 0
} catch { slot = null }
const note = (text, bad = false) => { write($('save'), text); $('save').classList.toggle('bad', bad) }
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
try { game = runtime.createRuntime(manifest, brawl, seed(), saved ?? undefined) } catch (error) {
  // The record is whole but these rules refuse it. That can be this build's fault, so nothing is erased
  // unless the player asks, and even then the old save stays in slot.archived().
  $('play').textContent = 'This save cannot be opened'
  $('settings-open').hidden = true
  $('fresh').hidden = false
  $('fresh').onclick = async () => {
    try {
      await storage.startOver(slot, runtime.createRuntime(manifest, brawl, seed()), revision)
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
const chosen = { sound: true, music: true, mode: 'normal', picture: 'auto', look: Object.keys(STYLES)[0] }
try { Object.assign(chosen, JSON.parse(localStorage.getItem(manifest.id + ':settings'))) } catch { /* blocked or broken: use the defaults */ }
const PICTURE = { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' }
if (!Object.hasOwn(MODES, chosen.mode)) chosen.mode = 'normal'
if (!Object.hasOwn(PICTURE, chosen.picture)) chosen.picture = 'auto'
if (!Object.hasOwn(STYLES, chosen.look)) chosen.look = Object.keys(STYLES)[0]
const noise = sounds()
/** The look and the quality to draw in. Phones start in Low. */
const drawing = () => [chosen.look, chosen.picture === 'auto' ? coarse ? 'low' : 'medium' : chosen.picture]
const keep = () => { try { localStorage.setItem(manifest.id + ':settings', JSON.stringify(chosen)) } catch { /* private mode: forget it on reload */ } }
const after = (list, one) => { const all = Object.keys(list); return all[(all.indexOf(one) + 1) % all.length] }
// Which button does what. A player can change all of it, and every hint reads it from here.
const buttons = input.createBindings({ id: manifest.id, actions: ['up', 'down', 'left', 'right', 'punch', 'kick', 'grab', 'jump', 'special', 'use', 'pause'], labels: { special: 'Spin', use: 'Pick up' } })
input.touchStyle(buttons); void buttons.learnKeyboard()
const OPTIONS = [
  ['sound', 'Sound', () => chosen.sound ? 'On' : 'Off', () => { chosen.sound = !chosen.sound }],
  ['music', 'Music', () => chosen.music ? 'On' : 'Off', () => { chosen.music = !chosen.music }],
  ['look', 'Art style', () => STYLES[chosen.look][0], () => { chosen.look = after(STYLES, chosen.look) }],
  ['picture', 'Quality', () => PICTURE[chosen.picture], () => { chosen.picture = after(PICTURE, chosen.picture) }],
  ['controls', 'Controls', () => 'Change', () => { void input.openControls(buttons, { touch: true }) }],
]
for (const [key, name, value, change] of OPTIONS) {
  const button = document.createElement('button'), state = element('b', value())
  button.type = 'button'; button.dataset.option = key
  button.append(element('span', name), state)
  button.onclick = () => { change(); state.textContent = value(); keep(); noise.effects(chosen.sound); noise.music(chosen.music) }
  $('options').append(button)
}
noise.effects(chosen.sound); noise.music(chosen.music)
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => noise.wake(), { capture: true })

// ---- Controls: a stick under the left thumb, four buttons, keys, or a gamepad ----
const BLOWS = ['punch', 'kick', 'jump', 'grab', 'spin']
const keys = input.bindInput($('hands'), { priority: [], opposites: [['left', 'right'], ['up', 'down']] }, buttons.keys, () => screen === 'play')
const pressed = new Set(), gamepad = input.standardPad()
let device = coarse ? 'touch' : 'keys', thumb = null, lean = { x: 0, y: 0 }, padMove = { x: 0, y: 0 }
const letGo = () => { keys.clear(); pressed.clear(); thumb = null; lean = { x: 0, y: 0 }; $('stick').hidden = true; gamepad.clear() }
addEventListener('keydown', e => { if (screen === 'play' && buttons.actionOf(e)) device = 'keys' })
input.noFling($('front'))
$('front').addEventListener('pointerdown', e => {
  if (screen !== 'play' || thumb || e.pointerType === 'mouse') return
  device = 'touch'
  // The stick appears where the thumb comes down, but never half off the screen.
  thumb = { id: e.pointerId, x: Math.max(64, e.clientX), y: Math.min(innerHeight - 64, e.clientY) }
  $('front').setPointerCapture(e.pointerId)
  Object.assign($('stick').style, { left: thumb.x + 'px', top: thumb.y + 'px' })
  $('stick').hidden = false
  drag(e)
})
function drag(e) {
  if (e.pointerId !== thumb?.id) return
  const dx = e.clientX - thumb.x, dy = e.clientY - thumb.y, far = Math.hypot(dx, dy), k = Math.min(1, 46 / (far || 1))
  lean = input.stick(dx, dy, 46)
  $('stick').style.setProperty('--x', dx * k + 'px'); $('stick').style.setProperty('--y', dy * k + 'px')
}
$('front').addEventListener('pointermove', drag)
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) $('front').addEventListener(kind, e => { if (e.pointerId === thumb?.id) { thumb = null; lean = { x: 0, y: 0 }; $('stick').hidden = true } })
for (const button of document.querySelectorAll('[data-do]')) button.addEventListener('pointerdown', e => { e.preventDefault(); if (screen === 'play') { if (e.pointerType !== 'mouse') device = 'touch'; pressed.add(button.dataset.do) } })
/** The command for one tick, in whole numbers. A press goes into exactly one tick. */
function command() {
  const { move, pressed: taps } = keys.flush(), on = way => move.includes(way) ? 1 : 0
  // The key that opens doors and picks things up in every game takes what lies here. It never throws or grabs.
  for (const name of taps) if (name !== 'use') pressed.add(name === 'special' ? 'spin' : name); else if (weaponNear(state.run) && !inReach(state.run)) pressed.add('grab')
  let x = lean.x || padMove.x || on('right') - on('left'), y = lean.y || padMove.y || on('down') - on('up'), bits = 0
  BLOWS.forEach((name, i) => { if (pressed.has(name)) bits |= 1 << i })
  pressed.clear()
  // A thumb is never quite level. Mostly sideways is sideways.
  if (device !== 'keys' && Math.abs(y) < Math.abs(x) * 0.28) y = 0
  return [Math.round(x * 100), Math.round(y * 100), bits]
}

// ---- Screens. The game clock only runs on 'play'. ----
let screen = 'title', lost = false, behind = 'title', state = game.view(), before = state, seenTick = game.tick, paint = null, moving = false, drawn = drawing(), kept = { ...chosen }
const cover = rendercanvas.menuAnimation()
const quality = rendercanvas.resolutionController(2, 45, { least: 0.75, pixels: 2.6e6, slowFrames: 10 })
// High quality may draw twice the pixels.
const fit = () => { cover.invalidate(); paint?.resize(quality.ratio(devicePixelRatio, innerWidth * innerHeight / (chosen.picture === 'high' ? 2 : 1))); still() }
function show(next, focus) {
  if (next === 'title') cover.invalidate()
  screen = document.body.dataset.screen = next
  recorder?.scene(next === 'play' ? alleyOf(state.run).name : next, next === 'play' ? { mode: state.run.mode, fight: state.run.stop + 1 } : undefined)
  if (next !== 'play') { letGo(); game.pause('scene') }
  noise.quiet(next === 'paused' || document.hidden)
  if (focus) $(focus).focus({ preventScroll: true })
}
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
/** The first alley stands behind the title, wherever a saved game is. */
const front = brawl.step(brawl.init(1), [{ type: 'start', args: { mode: 'normal' } }]).run
let lesson = null, said = '', until = 0, ended = 0, stopped = 0, bannerUntil = 0
function play() {
  show('play')
  if (blocked) return pause() // Another tab has the save, so nothing from here on would be kept.
  if (paint.ready(state.run)) game.resume(); else travel()
}
function begin(shift) {
  if (blocked || lost) return
  choose('start', { mode: chosen.mode, shift })
  // The moves are taught by doing them, once, in the first game.
  lesson = state.games === 1 ? 0 : null
  opening()
}
function opening() { said = ''; until = 0; ended = 0; paint.clear(); banner(alleyOf(state.run).name, alleyOf(state.run).intro, 4.5); play() }
function banner(title, text, seconds) { $('banner').firstElementChild.textContent = title; $('banner').lastElementChild.textContent = text; bannerUntil = performance.now() + seconds * 1000; $('status').textContent = `${title}. ${text}` }
/** Draws the place again in the look and the quality that are chosen now. The map stays, so the game goes on where it was. */
async function dress() {
  const next = drawing(), run = behind === 'title' ? front : state.run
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
  fit()
}
/** Goes to the place Dee is in now, or to the alley behind the title. Behind a curtain, while the clock stands still. */
function travel(run = state.run) {
  if (moving) return
  moving = true
  $('curtain').textContent = run === front ? '' : run.inside ? alleyOf(run).room.name : alleyOf(run).name
  document.body.classList.add('moving')
  game.pause('scene')
  // Two frames, so that the curtain is on the screen before the work starts.
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    try { await paint.show(run); fit() } catch (error) {
      recorder?.error(error); console.error(error)
      $('curtain').textContent = 'This place did not load. Reload to try again. Your game is saved.'
      return
    }
    moving = false
    document.body.classList.remove('moving')
    keys.flush(); pressed.clear()
    if (bannerUntil) bannerUntil = Math.max(bannerUntil, performance.now() + 3500)
    if (screen !== 'play') still(); else if (blocked) pause(); else game.resume()
  }))
}
/** Fills in the buttons that work now, on what the player is using. */
const tell = words => buttons.text(words, device)
const MOVES = [['{punch} {punch} {punch}', 'three punches, the last one lifts'], ['{punch} {kick}', 'punch, then a kick that sends them flying'], ['{kick}', 'breaks a guard'], ['{grab}', 'grab: {punch} is a knee, {grab} or a direction throws'], ['{use}', 'takes a weapon from the ground. Food you just walk over'], ['{jump} {kick}', 'flying kick'], ['{special}', 'Spin, when the blue bar is full']]
const TOUCH_MOVES = [['Punch ×3', 'the last one lifts'], ['Punch, Kick', 'sends them flying'], ['Kick', 'breaks a guard'], ['Grab', 'then Punch for a knee, or Grab to throw'], ['Take', 'a weapon on the ground. Food you just walk over'], ['Jump, Kick', 'flying kick'], ['Spin', 'when the blue bar is full']]
const moves = () => $('moves').replaceChildren(...(device === 'touch' ? TOUCH_MOVES : MOVES).map(([what, text]) => { const li = document.createElement('li'); li.append(element('b', tell(what)), ' ' + tell(text)); return li }))
function pause() {
  if (screen !== 'play' || moving) return
  const run = state.run
  $('paused-title').textContent = alleyOf(run).name
  $('paused-note').textContent = `${MODES[run.mode].name} · fight ${Math.min(run.stop + 1, alleyOf(run).fights.length)} of ${alleyOf(run).fights.length} · $${run.cash}`
  moves()
  stopped = performance.now()
  show('paused', 'resume')
  still()
  save()
}
function resume() {
  if (blocked || lost || !state.run) return
  if (state.run.over) return over()
  play()
}
function setup() {
  $('modes').replaceChildren(...Object.entries(MODES).map(([id, mode]) => {
    const button = element('button', mode.name)
    button.type = 'button'; button.dataset.mode = id
    button.setAttribute('aria-pressed', chosen.mode === id)
    button.onclick = () => { chosen.mode = id; keep(); setup(); $('modes').querySelector('[aria-pressed=true]').focus() }
    return button
  }))
  const best = state.best[chosen.mode], done = Object.keys(state.best).length > 0
  $('mode-note').textContent = MODES[chosen.mode].note + '.' + (best ? ` Your best walk home: ${best.join(' ')}.` : '') + (state.run && !lastRun() ? ' A new game replaces the one you have.' : '')
  $('shift-start').disabled = !done
  $('shift-note').textContent = done ? `A new alley every time, and each one is harder.${state.shift ? ` You have reached shift ${state.shift}.` : ''}` : 'Walk Dee home once to open the Late Shift: a new alley every time.'
  show('setup', 'story-start')
}
const lastRun = () => state.run?.over === 'won'
function title() {
  const on = state.run && !lastRun()
  $('play').textContent = on ? 'Continue' : 'Start'
  $('setup-open').hidden = !on
  show('title', 'play')
  if (paint && !lost && !paint.ready(front)) travel(front)
}

// ---- The diner, between two alleys ----
const LETTERS = { S: 'Nobody laid a hand on you. Almost.', A: 'A good walk.', B: 'It could have gone better.', C: 'You got there.' }
function over() {
  const run = state.run
  if (run.over === 'won') return result()
  const { tally, ranks } = run, letter = ranks.at(-1), after = run.shift ? null : ALLEYS[run.alley + 1]
  shop = { title: `${alleyOf(run).name} is free`, says: `Rank ${letter}. ${LETTERS[letter]} ${tally.stopped} beaten, best chain ${tally.chain}, hit ${tally.hits} times${tally.falls ? `, fell ${tally.falls === 1 ? 'once' : tally.falls + ' times'}` : ''}.` }
  $('next').textContent = after ? `On to ${after.name}` : `Shift ${run.shift + 1}`
  menu(); show('diner', 'next')
  if (art.clientWidth) mirror ??= paint.mirror(art)
}
// The menu is a screen of the SDK: Dee with what she has, and a card for each thing on sale. The rules decide.
let shop = null, mirror = null
const art = document.createElement('canvas'), icon = rpgui.iconAt('./art/icons/')
const counter = rpgui.itemScreen($('menu'), {
  skin: 'ink',
  cannot: ({ thing, place }) => place ? 'Buy it first' : cannotBuy(state.run, thing) || null,
  ask({ thing: id }) {
    if (blocked || lost || cannotBuy(state.run, id)) return
    choose('buy', { id })
    noise.play('buy')
    recorder?.event('bought', { id, left: state.run.cash })
    menu()
  },
})
function menu() {
  const { run } = state, all = Object.entries(MENU).map(([id, item]) => ({ id, name: item.name, text: item.note + '.', icon: icon(item.icon), price: '$' + item.price, why: cannotBuy(run, id) || undefined, worn: item.worn }))
  counter.draw({
    ...shop, money: '$' + run.cash,
    panes: [
      { id: 'dee', type: 'hero', name: 'Dee', art, stats: { Health: most(run) }, places: all.filter(t => t.worn).map(t => ({ id: t.id, name: t.worn, icon: t.icon, thing: run.has[t.id] ? { id: t.id, name: t.name, icon: t.icon, text: t.text } : undefined })) },
      { id: 'shop', type: 'rack', name: 'On the menu', things: all.map(({ worn, ...t }) => t) },
    ],
  })
}
function result() {
  const run = state.run
  $('tally').replaceChildren(...ALLEYS.map((alley, i) => { const li = element('li', alley.name); li.append(element('b', run.ranks[i])); return li }))
  noise.play('won')
  show('result', 'late')
}
const next = () => { if (blocked || lost) return; choose('next'); opening() }
/** Draws the game once behind a menu, where it stands. */
function still() { if (paint && !lost && !moving && screen !== 'play' && screen !== 'title' && state.run && paint.ready(state.run)) paint.draw(state.run, null, 1, performance.now(), 0, true) }
function say(text, seconds = 2.5) { said = text; until = performance.now() + seconds * 1000; $('status').textContent = text }

$('play').onclick = () => state.run && !lastRun() ? resume() : setup()
$('setup-open').onclick = setup
$('setup-back').onclick = title
$('story-start').onclick = () => begin(false)
$('shift-start').onclick = () => begin(true)
// Pressed while the other thumb walks, so not with onclick.
input.onPress($('pause'), pause)
$('resume').onclick = resume
$('leave').onclick = $('diner-leave').onclick = title
$('next').onclick = $('late').onclick = next
$('again').onclick = setup
for (const [button, from] of [['settings-open', 'title'], ['paused-settings', 'paused']]) $(button).onclick = () => { behind = from; show('settings', 'settings-back'); still() }
$('settings-back').onclick = async () => {
  if (moving) return
  await dress()
  if (behind === 'title') title(); else { show('paused', 'paused-settings'); still() }
}
addEventListener('keydown', e => {
  if (e.repeat || buttons.actionOf(e) !== 'pause') return
  if (screen === 'play') pause()
  else if (screen === 'paused' && performance.now() - stopped > 200) resume()
  else if (screen === 'settings') $('settings-back').click()
  else if (screen === 'setup') title()
})
const keyLine = () => { $('keys').textContent = buttons.text('{up} {left} {down} {right} to walk. {punch} punch, {kick} kick, {grab} grab or throw, {jump} jump, {special} spin, {pause} pause.') + ' ' + buttons.text('On a gamepad: {punch} punch, {kick} kick, {grab} grab, {jump} jump, {special} spin.', 'pad') }
keyLine(); buttons.onChange(() => { keyLine(); if (state.run) moves() })
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); if (saves.dirty) void saves.flush() }
  noise.quiet(document.hidden || screen === 'paused')
})
addEventListener('resize', fit)

// ---- What the player reads while playing ----
const TEACH = {
  keys: ['Walk with {up} {left} {down} {right}.', '{punch} punches. Three in a row lift them off their feet.', '{kick} kicks. It reaches further.', 'Stand close and press {grab} to grab somebody, then {grab} again to throw.'],
  touch: ['Drag on the {walkSide} side to walk.', 'Tap Punch. Three in a row lift them off their feet.', 'Kick reaches further.', 'Stand close and tap Grab, then Grab again to throw.'],
}
TEACH.pad = TEACH.keys
// The first time each kind shows up, its answer is told once.
const NEWS = { blade: 'Blades run at you. Step up or down the alley as they come.', bottler: 'Bottles land in the red ring. Get out of it, then get to him.', lid: 'A lid stops punches. Kick it, or grab him.', bruiser: 'Bruisers do not flinch. When he puts his head down, step aside and let him find the wall.' }
const LORDS = { knuckles: 'Knuckles gets tired after three swings. That is your turn.', ace: 'Ace runs, Deuce throws. Pick one and stay on them.', moose: 'Moose charges. Let him hit the wall.', lady: 'Her lid comes back. Kick her while it is in the air.', king: 'The King stamps his foot. Jump over the ring.' }
const met = new Set()
let shownKings = '', broken = 0
/** What lies next to Dee, by name, and the button for it. A crate says so until two are broken. */
function tag(run) {
  const it = run.over || run.wait ? null : useful(run), show = !!it && (it.does !== 'break' || broken < 2 && !run.lock)
  $('tag').hidden = !show
  if (!show) return
  const key = device === 'touch' ? '' : tell(it.does === 'take' ? device === 'pad' ? '{grab}' : '{use}' : it.does === 'break' ? '{punch}' : '')
  write($('tag').firstElementChild, key)
  write($('tag').lastElementChild, it.does === 'take' ? WEAPONS[it.kind].name : it.does === 'full' ? `${FOOD[it.kind].name}: health is full` : 'Break it open')
  const at = paint.project(it.x, it.y, it.does === 'break' ? 0.95 : 0.6), half = $('tag').offsetWidth / 2
  $('tag').style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - half * 2 - 8, at.x - half)))}px, ${Math.round(at.y)}px) translateY(-100%)`
}
function hud(now) {
  const run = state.run, h = run.hero, full = most(run)
  write($('hp'), '')
  $('hp').style.setProperty('--part', Math.max(0, h.hp / full))
  $('hp').classList.toggle('low', h.hp <= full * 0.3)
  $('hp').setAttribute('aria-label', `Health ${Math.max(0, h.hp)} of ${full}`)
  $('heat').style.setProperty('--part', run.heat / 100)
  $('heat').classList.toggle('full', run.heat >= 100)
  $('spin').hidden = run.heat < 100
  write($('cash'), `$${run.cash}`)
  write($('weapon'), run.weapon ? `${WEAPONS[run.weapon.kind].name} ×${run.weapon.uses}` : '')
  write($('chain'), run.chain.n > 2 ? `${run.chain.n} hits` : '')
  const near = inReach(run), item = !near && weaponNear(run), grab = document.querySelector('[data-do=grab]')
  write(grab, run.hold || run.weapon && !near && !item ? 'Throw' : item ? 'Take' : 'Grab')
  grab.classList.toggle('on', !!(near || item || run.hold))
  tag(run)
  const top = kings(run), key = top.map(k => k.kind).join()
  if (key !== shownKings) { shownKings = key; $('boss').replaceChildren(...top.map(k => { const div = element('div', FOES[k.kind].name); div.className = 'king'; div.append(document.createElement('i')); return div })) }
  top.forEach((k, i) => $('boss').children[i].style.setProperty('--part', k.hp / k.full))
  const free = !run.lock && !run.done && !run.wait && !run.over
  $('go').hidden = !free || now < bannerUntil + 400
  $('go').classList.toggle('up', goal(run).startsWith('Go into'))
  $('banner').classList.toggle('on', now < bannerUntil)
  $('rim').style.opacity = h.hp <= full * 0.3 && h.hp > 0 ? 0.35 + (calm.matches ? 0 : Math.sin(now / 180) * 0.15) : 0
  write($('hint'), now < bannerUntil ? '' : run.wait ? 'Dee is down. Up again in a moment.' : now < until ? said : lesson !== null ? tell(TEACH[device][lesson]) : goal(run).startsWith('Go into') ? goal(run) : '')
}
function teach(run) {
  if (lesson === null) return
  if (lesson === 0 && run.hero.walked > 160) lesson = 1
  for (const e of run.events) if (e.type === 'hit' && e.by === 'dee') { if (lesson === 1 && run.tally.stopped > 0) lesson = 2; else if (lesson === 2 && e.move === 'kick') lesson = 3 }
  if (lesson === 3 && run.events.some(e => e.type === 'throw') || run.stop > 1) lesson = null
}
function happened(now) {
  const run = state.run
  if (!run) return
  paint.react(run, now, calm.matches)
  teach(run)
  for (const e of run.events) {
    if (e.type === 'hit') noise.play(e.who === 'dee' ? 'hurt' : e.heavy ? 'heavy' : 'hit')
    else if (e.type === 'swish') noise.play(e.move === 'spin' ? 'spin' : 'swish', 0.6)
    else if (e.type === 'warn') noise.play('warn', 0.8)
    else if (!['over', 'alley', 'fight', 'enter'].includes(e.type)) noise.play(e.type)
    if (e.type === 'fight') { recorder?.event('fight', { n: e.n + 1, hp: run.hero.hp }); save() }
    if (e.type === 'king') { const lord = run.foes.find(f => FOES[f.kind].king); banner(e.name, LORDS[lord?.kind] ?? '', 3.5) }
    if (e.type === 'angry') say(`${e.name} has had enough of this!`, 2.5)
    if (e.type === 'go' || e.type === 'clear') { recorder?.event('fight won', { n: run.stop, hp: run.hero.hp, hits: run.tally.hits }); save() }
    if (e.type === 'fall') recorder?.event('fell', { fight: run.stop + 1, wave: run.wave, by: run.foes.filter(f => f.hp > 0).map(f => f.kind).join(' ') })
    if (e.type === 'again') { save(); say(run.mode === 'hard' ? 'Back to the start of the alley.' : run.tries > 1 ? 'Up again. They are getting tired too.' : 'Up again.', 2.5) }
    if (e.type === 'wind') say('Second wind!', 2)
    if (e.type === 'crate') broken++
    if (e.type === 'eat') say(`${FOOD[e.kind].name}: ${FOOD[e.kind].heals} health.`, 1.6)
    if (e.type === 'take') say(`${WEAPONS[e.kind].name}: punch to swing it, grab to throw it.`, 2.2)
    if (e.type === 'over') recorder?.event('alley done', { rank: e.rank, falls: run.tally.falls, hits: run.tally.hits, seconds: Math.round(run.tally.t / 60) })
    if (e.type === 'enter') { recorder?.scene(e.name); save() }
  }
  if (!met.has('crate') && !run.lock && run.boxes.some(b => Math.abs(b.x - run.hero.x) < 220)) { met.add('crate'); say('Crates break. Some of them have food inside.', 5) }
  if (lesson === null || run.stop > 0) for (const f of run.foes) if (NEWS[f.kind] && !met.has(f.kind)) { met.add(f.kind); if (run.alley < 3 && !run.shift) say(NEWS[f.kind], 5) }
}

// ---- The clock ----
function take(now) {
  if (game.tick === seenTick) return
  before = state
  state = game.view()
  seenTick = game.tick
  happened(now)
}
let last = 0, lastSave = 0, stride = 0
function frame(now) {
  requestAnimationFrame(frame)
  const ms = now - last, dt = Math.min(0.1, ms / 1000)
  last = now
  if (document.hidden || lost || moving) return
  const from = input.connectedPad(), pad = gamepad.poll(from)
  if (pad.connected && (pad.pressed || pad.move.x || pad.move.y)) device = 'pad'
  const pausing = buttons.padOf('pause').some(b => pad.pressed & 1 << b)
  if (screen !== 'play') { menus(pad); if (screen === 'diner') mirror?.draw(!!state.run.has.pan, calm.matches ? 0 : now); if (screen === 'title' && paint.ready(front) && cover.draw(now, calm.matches)) paint.idle(front, calm.matches ? 0 : now); return }
  if (pad.disconnected || pausing) return pause()
  keys.pollPad(from, buttons.pad)
  padMove = pad.move
  if (!paint.ready(state.run)) return travel()
  if (quality.sample(ms)) fit()
  if (!state.run.over) {
    // The callback runs before each tick, so what happened in every tick is seen even when two run in one frame.
    game.frame(now, tick => {
      take(now)
      if (game.paused) return
      game.enqueue({ tick, seq: 0, type: 'go', args: paint.ready(state.run) ? command() : [0, 0, 0] })
    })
    take(now)
    if (!paint.ready(state.run)) return travel()
    if ((stride += (state.run.hero.pace || 0) / 40) > 0.62) { stride = 0; noise.play('step', 0.5) }
    if (state.run.over) { ended = now; letGo(); save() } else if (now - lastSave > 5000) { lastSave = now; save() }
  } else if (now - ended > 500) return over()
  hud(now)
  paint.draw(state.run, before.run, state.run.over ? 1 : game.alpha, now, dt, calm.matches)
}
// A gamepad walks through the buttons of a menu.
function menus(pad) {
  input.walkMenu(pad, { start: () => { if (screen === 'paused') resume() }, back: () => { if (screen === 'settings') $('settings-back').click(); else if (screen === 'setup') title() } })
}

// Let the first worker cache the opening scene as it loads.
try {
  await release.updateButton({ when: () => screen === 'title', save: () => !slot || blocked || save() })
  await release.offlineButton($('offline'))
} catch { $('offline').textContent = 'Offline storage unavailable' }

try {
  try { paint = await painter($('view'), ...drawn) } catch (error) {
    console.error(error)
    if (!document.createElement('canvas').getContext('webgl2')) {
      $('story').textContent = 'This game needs 3D graphics (WebGL), and this browser has none or has it turned off. Try another browser, or turn on hardware acceleration in its settings.'
      $('play').textContent = 'No 3D here'
    }
    throw error
  }
  const { renderer } = paint.view
  renderer.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    if (screen === 'play') pause()
    lost = true
    save()
    $('resume').disabled = true
    note('The graphics stopped · reload to go on.' + (slot && !blocked ? ' Your game is saved.' : ''), true)
  })
  await paint.show(front)
  if (!moving) await dress() // A style picked while all this was loading.
  fit()
  paint.idle(front, 0)
  $('play').disabled = false
  title()
  // For tests and for the curious: the live game, and a way to press what a player presses.
  window.alleys = { get state() { return state }, get screen() { return screen }, get moving() { return moving }, paint, press: name => pressed.add(name), walk: (x, y) => { lean = { x, y }; device = 'touch' }, game,
    /** Draws any moment of any game, for a picture. */
    async still(run) { show('play'); game.pause('scene'); lesson = null; state = before = { ...state, run }; moving = true; await paint.show(run); fit(); const now = performance.now(); paint.react(run, now, true); hud(now); paint.draw(run, null, 1, now + 40, 0.03, true) } }
  requestAnimationFrame(frame)
} catch (error) { recorder?.error(error); console.error(error); if (!$('play').textContent.startsWith('No')) $('play').textContent = 'The game did not load. Reload to try again.' }
