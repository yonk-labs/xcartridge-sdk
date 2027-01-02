// The screen: menus, clock, saves and sound. Rules live in rules.js, jobs in contracts.js, the picture in draw.js.
import { debug, fps, input, release, rendercanvas, rpgui, runtime, storage, ui } from './sdk.js'
import { STYLES } from './data.js'
import { AIM_HELP, BILL, FOES, GUNS, GUN_LIST, MODES, STEPS, clock, extras, goal, jobOf, nameAt, offer, onJob, people, posters, regionOf, stars, town, trouble, worldOf } from './rules.js'
import { SORTS } from './contracts.js'
import { bossOf, painter } from './draw.js'
import { commandFor, goodsView } from './goods.js'
import { sounds } from './sound.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// ---- Saves ----
let slot = null, revision = 0, saved = null, damaged = false, blocked = false
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, old => !!runtime.createRuntime(manifest, town, 1, old))) // An older copy only counts when these rules can open it.
  revision = saved?.revision ?? 0
} catch { slot = null }
const note = (text, bad = false) => { if ($('save').textContent !== text) $('save').textContent = text; $('save').classList.toggle('bad', bad) }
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
try { game = runtime.createRuntime(manifest, town, seed(), saved ?? undefined) } catch (error) {
  // The record is whole but these rules refuse it. That can be this build's fault, so nothing is erased
  // unless the player asks, and even then the old save stays in slot.archived().
  $('play').textContent = 'This save cannot be opened'
  $('settings-open').hidden = true
  $('fresh').hidden = false
  $('fresh').onclick = async () => {
    try {
      await storage.startOver(slot, runtime.createRuntime(manifest, town, seed()), revision)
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
const chosen = { sound: true, music: true, aid: coarse ? 2 : 1, mode: 'normal', picture: 'auto', look: Object.keys(STYLES)[0] }
try { Object.assign(chosen, JSON.parse(localStorage.getItem(manifest.id + ':settings'))) } catch { /* blocked or broken: use the defaults */ }
const PICTURE = { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' }
if (!AIM_HELP[chosen.aid]) chosen.aid = 1
if (!Object.hasOwn(MODES, chosen.mode)) chosen.mode = 'normal'
if (!Object.hasOwn(PICTURE, chosen.picture)) chosen.picture = 'auto'
if (!Object.hasOwn(STYLES, chosen.look)) chosen.look = Object.keys(STYLES)[0]
const noise = sounds()
/** The look and the quality to draw in. Phones start in Low. */
const drawing = () => [chosen.look, chosen.picture === 'auto' ? coarse ? 'low' : 'medium' : chosen.picture]
// Which button does what. A player can change all of it, and every hint reads it from here.
const buttons = input.createBindings({
  id: manifest.id, actions: ['up', 'down', 'left', 'right', 'turnLeft', 'turnRight', 'lookUp', 'lookDown', 'use', 'fire', 'run', 'crouch', 'prone', 'dodge', 'melee', 'reload', 'heal', 'next', 'previous', 'bag', 'map', 'pause'],
  labels: { up: 'Walk ahead', down: 'Walk back', left: 'Step left', right: 'Step right', heal: 'Drink a tonic', next: 'Next gun', previous: 'Last gun' },
})
input.touchStyle(buttons); void buttons.learnKeyboard()
const keep = () => { try { localStorage.setItem(manifest.id + ':settings', JSON.stringify(chosen)) } catch { /* private mode: forget it on reload */ } }
const after = (list, one) => { const all = Object.keys(list); return all[(all.indexOf(one) + 1) % all.length] }
const OPTIONS = [
  ['sound', 'Sound', () => chosen.sound ? 'On' : 'Off', () => { chosen.sound = !chosen.sound }],
  ['music', 'Music', () => chosen.music ? 'On' : 'Off', () => { chosen.music = !chosen.music }],
  ['controls', 'Controls', () => 'Change', () => { void input.openControls(buttons, { look: true, touch: true }) }],
  ['aid', 'Aim help', () => AIM_HELP[chosen.aid][0], () => { chosen.aid = (chosen.aid + 1) % AIM_HELP.length }],
  ['look', 'Art style', () => STYLES[chosen.look][0], () => { chosen.look = after(STYLES, chosen.look) }],
  ['picture', 'Quality', () => PICTURE[chosen.picture], () => { chosen.picture = after(PICTURE, chosen.picture) }],
]
for (const [key, name, value, change] of OPTIONS) {
  const button = document.createElement('button'), text = document.createElement('span'), state = document.createElement('b')
  button.type = 'button'; button.dataset.option = key
  text.textContent = name; state.textContent = value()
  button.append(text, state)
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
  if (next !== 'play') { controls.clear(); controls.release(); game.pause('scene'); $('chart').hidden = true }
  noise.quiet(next === 'paused' || document.hidden)
  if (focus) $(focus).focus({ preventScroll: true })
}
/** The place the player is in, in words. */
function place() {
  const run = state.run, name = nameAt(run), level = run.at.level
  return (name === 'street' ? run.away ? jobOf(run).name : 'Dry Creek' : name === 'House' ? 'A home' : name) + (level ? `, floor ${level + 1}` : '')
}
const controls = input.shooterControls({
  field: $('front'), knob: $('stick'), fire: $('fire'), bindings: buttons, guns: GUN_LIST, active: () => screen === 'play' && !blocked,
  actions: ['use', 'heal', 'run', 'crouch', 'dodge', 'melee', 'prone'], early: { dodge: 9 }, // A dodge pressed a moment too early still counts.
  on: {
    lost: () => pause(),
    toggle(what) { if (what === 'pause') pause(); else if (what === 'bag') unpack('pack'); else map() },
    device(name) { recorder?.event('controls', { name }); if (name === 'drag') say(buttons.text('The mouse stays free. Drag to look, right button or {fire} to fire.', 'drag'), 4) },
  },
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
let lesson = null, said = '', until = 0, ended = 0, stopped = 0, spot = null, near = null, asked = 0, fought = false, hid = false, tucked = false, rode = false, posture = 0
const play = event => controls.back(() => {
  drawTools()
  fought ||= state.run.stopped > 0
  show('play')
  if (blocked) return pause() // Another tab has the save, so nothing from here on would be kept.
  near = null; asked = 0
  if (paint.ready(state.run)) game.resume(); else travel()
}, event)
function begin(free, event) {
  if (blocked || lost) return
  choose('start', { mode: chosen.mode, free })
  paint.clear()
  // The first steps are taught by doing them, once, in the first game.
  lesson = state.games === 1 ? { step: 0, turned: 0, walked: 0 } : null
  ended = 0; said = ''; until = 0; hid = tucked = fought = state.games > 1
  if (free) say('The contract board is on the wall. Pick a job.', 5)
  play(event)
}
/** Draws the place again in the look and the quality that are chosen now. The map stays, so the game goes on where it was. */
async function dress() {
  const next = drawing()
  if (!paint || lost || String(next) === String(drawn)) return
  moving = true
  $('curtain').textContent = 'Drawing…'
  document.body.classList.add('moving')
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  try { await paint.dress(state.run, ...next); drawn = next; kept = { ...chosen } } catch (error) {
    // Without the network a look that was never fetched is not there. The one from before is.
    console.error(error)
    chosen.look = kept.look; chosen.picture = kept.picture
    for (const [key, , value] of OPTIONS) document.querySelector(`[data-option=${key}] b`).textContent = value()
    keep()
    note('That style did not load. Try again when you are online.', true)
    await paint.dress(state.run, ...drawn)
  } finally {
    moving = false
    document.body.classList.remove('moving')
  }
  fit()
}
/** Goes to the map the player is on now, behind a curtain, while the clock stands still. */
function travel() {
  if (moving) return
  moving = true
  $('curtain').textContent = place()
  document.body.classList.add('moving')
  game.pause('scene')
  recorder?.scene(place(), { step: state.run.step })
  // Two frames, so that the curtain is on the screen before the work starts.
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    try {
      await paint.show(state.run)
      fit()
      $('hint').textContent = ''
    } catch (error) {
      recorder?.error(error); console.error(error)
      $('curtain').textContent = 'This place did not load. Reload to try again. Your game is saved.'
      return
    }
    moving = false
    document.body.classList.remove('moving')
    // A thumb on the stick walks on through the door. What was pressed or turned behind the curtain is forgotten.
    controls.tick([], null)
    arrived = performance.now()
    if (screen !== 'play') still(); else if (blocked) pause(); else game.resume()
  }))
}
function pause() {
  if (screen !== 'play' || moving) return
  const run = state.run, left = extras(run), job = jobOf(run)
  $('paused-title').textContent = place()
  $('paused-note').textContent = `${MODES[run.mode].name} · ${clock(run.t)} · ${goal(run).text}.` + (!job && run.step < 5 && left.length ? ' Also: ' + left.map(name => name === 'Bank' ? 'robbers in the bank' : 'the payroll in the cave').join(' and ') + '.' : '')
  stopped = performance.now()
  show('paused', 'resume')
  still()
  paint.chart($('plan'), run, spot)
  save()
}
function resume(event) {
  if (blocked || lost || !state.run) return
  if (state.run.over) return result()
  play(event)
}
function map() { $('chart').hidden = !$('chart').hidden; if (!$('chart').hidden) chart() }
const chart = () => paint.chart($('chart').firstElementChild, state.run, spot)
function setup() {
  $('modes').replaceChildren(...Object.entries(MODES).map(([id, mode]) => {
    const button = document.createElement('button')
    button.type = 'button'; button.textContent = mode.name; button.dataset.mode = id
    button.setAttribute('aria-pressed', chosen.mode === id)
    button.onclick = () => { chosen.mode = id; keep(); setup(); $('modes').querySelector('[aria-pressed=true]').focus() }
    return button
  }))
  $('mode-note').textContent = MODES[chosen.mode].note + '.' + (state.best[chosen.mode] ? ` Your best time is ${clock(state.best[chosen.mode])}.` : '') + (state.run && !state.run.over ? ' A new game replaces the one you have.' : '')
  show('setup', 'story-start')
}
function title() {
  const on = state.run && !state.run.over
  $('play').textContent = on ? 'Continue' : 'Start'
  $('setup-open').hidden = !on
  $('settings-open').classList.toggle('only', !on)
  show('title', 'play')
  still()
}
const element = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el }

// ---- Talking, buying and the board ----
function talk(event) {
  paint.talk(event.id)
  if (event.shop) return unpack(event.shop, event.says.join(' '))
  $('talk-title').textContent = event.name
  $('words').replaceChildren(...event.says.map(line => element('p', line)))
  show('talk', 'talk-done')
}
// The pack, the locker and the shops are one screen of the SDK. It says what the player wants, and the rules decide.
let open = null, wrong = '', shown = null, mirror = null
const art = document.createElement('canvas')
const goods = rpgui.itemScreen($('goods'), {
  cannot: wish => { const c = commandFor(state.run, open.what, wish); return typeof c === 'string' ? c : null },
  label: (wish, thing) => wish.from === 'shop' ? `Buy for ${thing.price}` : wish.to === 'hero' && wish.place === 'hand' ? 'Hold it' : wish.to === 'vault' ? 'Put away' : null,
  look: (thing, pane) => { shown = pane === 'shop' || pane === 'bag' ? GUN_LIST.find(id => id === thing?.id) ?? null : null },
  ask(wish) {
    if (blocked || lost) return
    const command = commandFor(state.run, open.what, wish)
    wrong = typeof command === 'string' ? command : ''
    if (!wrong) {
      choose(...command)
      const [type, args] = command
      noise.play(type === 'drink' || args.id === 'meal' ? 'drink' : type === 'buy' ? 'buy' : 'pick')
      if (type === 'buy') recorder?.event('bought', { id: args.id, left: state.run.fps.player.ammo.cash })
      shown = null
    }
    stock()
  },
  close: () => leave(),
})
const stock = () => goods.draw({ ...goodsView(state.run, open.what, art, open.says), wrong })
/** `what` is `pack`, `locker`, or a shop. */
function unpack(what, says) {
  if (moving) return
  open = { what, says }; wrong = ''; shown = null
  stock(); show('goods')
  if (art.clientWidth) mirror ??= paint.mirror(art)
  $('goods').querySelector('[data-key]')?.focus({ preventScroll: true })
}
function leave(e) { mirror?.dispose(); mirror = null; paint.talk(null); play(e) }
function board() {
  const { run } = state, now = jobOf(run)
  $('board-title').textContent = now ? 'You have a job. Swap it?' : 'Contract board'
  $('posters').replaceChildren(...posters(run).map((job, i) => {
    const li = document.createElement('li'), button = document.createElement('button')
    button.type = 'button'; button.dataset.poster = i
    button.append(element('small', SORTS[job.sort].label + ' · danger ' + '★'.repeat(job.danger)), element('b', job.goal), element('span', SORTS[job.sort].outside ? 'One street, end to end, by coach' : job.sort === 'town' ? 'A whole town, two days by coach' : 'The coach takes you there'), element('i', '$' + job.pay))
    button.setAttribute('aria-label', `${job.goal}. ${SORTS[job.sort].label}, danger ${job.danger} of 5, pays ${job.pay} dollars`)
    button.onclick = e => {
      if (blocked || lost) return
      choose('take', { index: i })
      noise.play('taken')
      recorder?.event('contract', { sort: job.sort, job: job.job, danger: job.danger, seed: job.seed })
      say('Take the stagecoach outside. Mind your ammunition.', 5)
      play(e)
    }
    li.append(button)
    return li
  }))
  show('board')
  $('posters').querySelector('button').focus({ preventScroll: true })
}
function result() {
  const run = state.run, got = stars(run), best = state.best[run.mode]
  $('stars').textContent = '★'.repeat(got) + '☆'.repeat(3 - got)
  $('stars').setAttribute('aria-label', got + ' of 3 stars')
  $('tally').replaceChildren(...[['Time', clock(run.t) + (best === run.t ? ' · your best' : '')], ['Outlaws stopped', run.stopped], ['Knocked out', run.falls + (run.falls === 1 ? ' time' : ' times')], ['Money left', '$' + run.fps.player.ammo.cash]].map(([name, value]) => {
    const li = element('li', name)
    li.append(element('b', value))
    return li
  }))
  const left = extras(run)
  $('note').textContent = [left.length ? `Still open: ${left.map(n => n === 'Bank' ? 'the bank' : 'the cave').join(' and ')}.` : 'You cleared the bank and the cave too.', run.falls > 3 ? 'Fall three times or less for another star.' : '', 'The contract board has work in places nobody has seen yet.'].filter(Boolean).join(' ')
  recorder?.event('won', { mode: run.mode, seconds: Math.round(run.t / 60), falls: run.falls, stars: got })
  noise.play('won')
  show('result', 'stay')
}
/** Draws the game once behind a menu, where it stands. */
function still() {
  if (!paint || lost || moving || screen === 'play' || screen === 'title') return
  if (state.run && paint.ready(state.run)) paint.frame(state.run, null, 1, performance.now(), 0, true, null)
}
function say(text, seconds = 2.5) { said = text; until = performance.now() + seconds * 1000; $('status').textContent = text }

$('play').onclick = e => state.run && !state.run.over ? resume(e) : setup()
$('setup-open').onclick = setup
$('setup-back').onclick = title
$('story-start').onclick = e => begin(false, e)
$('board-start').onclick = e => begin(true, e)
// Pressed while the other thumb walks, so not with onclick.
input.onPress($('pause'), pause)
input.onPress($('chart-open'), map)
input.onPress($('pack-open'), () => unpack('pack'))
$('resume').onclick = resume
$('leave').onclick = title
$('talk-done').onclick = e => { paint.talk(null); play(e) }
$('board-done').onclick = play
$('stay').onclick = e => { if (blocked || lost) return; choose('stay'); say('The badge stays on. The contract board has work.', 5); play(e) }
$('again').onclick = setup
input.onPress($('offer'), () => controls.press('use'))
input.onPress($('tonic'), () => controls.press('heal'))
for (const what of ['crouch', 'prone', 'dodge', 'melee']) input.onPress($(what), () => controls.press(what))
for (const [button, from] of [['settings-open', 'title'], ['paused-settings', 'paused']]) $(button).onclick = () => { behind = from; show('settings', 'settings-back'); still() }
$('settings-back').onclick = async () => {
  if (moving) return
  await dress()
  if (behind === 'title') title(); else { show('paused', 'paused-settings'); still() }
}
addEventListener('keydown', e => {
  // During play the controls hear everything themselves. What they took must not count again for the screen it opened.
  if (e.repeat || e.defaultPrevented) return
  const what = buttons.actionOf(e), escape = what === 'pause', enter = ['Enter', 'NumpadEnter', 'Space'].includes(e.code)
  // The button that opened it closes it. Enter belongs to the thing that is chosen.
  if (screen === 'goods') { if (what === 'bag' || what === 'use' && !enter) { e.preventDefault(); leave(e) } return }
  if ((screen === 'talk' || screen === 'board') && (escape || what === 'use' && !(enter && e.target.closest?.('button')))) { e.preventDefault(); return screen === 'talk' ? $('talk-done').onclick(e) : play(e) }
  if (!escape) return
  // Escape first gives the mouse back, which pauses. Some browsers then send the key as well.
  if (screen === 'paused' && performance.now() - stopped > 300) resume(e)
  else if (screen === 'settings') $('settings-back').click()
  else if (screen === 'setup') title()
})
const keyLine = () => { $('keys').textContent = buttons.text('Mouse to look, {fire} to fire. {up} {left} {down} {right} to walk, and hold {run} to run. {dodge} dodges, {crouch} ducks, {prone} lies down, {melee} kicks. {use} to open, talk, search, take, and get on your horse. {heal} to drink a tonic. 1 to 4 or {next} for guns, {reload} to reload, {bag} for your pack, {map} for the map, {pause} to pause. Settings, Controls changes any of them.', 'mouse') }
keyLine(); buttons.onChange(keyLine)
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); if (saves.dirty) void saves.flush() }
  noise.quiet(document.hidden || screen === 'paused')
})
addEventListener('resize', fit)

// ---- What the player reads while playing ----
const toolButtons = GUN_LIST.map((id, i) => {
  const button = document.createElement('button')
  button.type = 'button'; button.dataset.gun = id
  input.onPress(button, () => controls.choose(i))
  $('tools').append(button)
  return button
})
const stance = fps.stanceSign()
$('hud').append(stance.element)
const write = (el, text) => { if (el.textContent !== text) el.textContent = text }
function drawTools() {
  const p = state.run.fps.player
  GUN_LIST.forEach((id, i) => {
    const button = toolButtons[i], gun = GUNS[id], stored = gun.ammo ? p.ammo[gun.ammo] ?? 0 : null, inside = p.clip[id]
    button.hidden = !p.guns.includes(id)
    write(button, p.reload && p.gun === id ? '···' : inside === undefined ? String(stored) : stored === null ? `${inside}/${gun.clip}` : `${inside} · ${stored}`)
    button.classList.toggle('none', !(inside ?? 0) && stored === 0)
    if (button.getAttribute('aria-pressed') !== String(p.gun === id)) button.setAttribute('aria-pressed', p.gun === id)
    button.setAttribute('aria-label', `${gun.name}, ${inside ?? stored} ready`)
  })
}
const WALK = 'Walk with {up} {left} {down} {right}. Hold {run} to run.', DOORS = 'Follow the arrow to the sheriff\'s office. {use} opens doors.'
const TEACH = {
  mouse: ['Move the mouse to look around.', WALK, DOORS],
  drag: ['Drag to look around.', WALK, DOORS],
  keys: ['Turn with {turnLeft} and {turnRight}, or click for the mouse.', WALK, DOORS],
  touch: ['Drag on the {lookSide} side to look around.', 'Drag on the {walkSide} side to walk, further to run.', 'Follow the arrow to the sheriff\'s office. Tap the yellow button at a door.'],
  pad: ['Look around with the right stick.', 'Walk with the left stick. {run} runs.', DOORS],
}
const SADDLE = {
  keys: '{up} rides, {left} and {right} turn the horse, {run} gallops. Look and shoot where you like.',
  touch: 'Push the {walkSide} side to ride, further to gallop, sideways to turn. Look and shoot where you like.',
  pad: 'The left stick rides and turns the horse, {run} gallops. Look and shoot where you like.',
}
const HIDES = 'They hide behind things and come up to shoot. Get round the side, or throw dynamite.'
const fight = () => controls.device === 'touch' ? 'Hold Fire and drag on it to aim. Duck behind a table, and dodge what you see coming.' : tell('{fire} fires. {crouch} ducks behind tables, {dodge} dodges, {melee} kicks them away.')
/** Fills in the buttons that work now, on what the player is using. */
const tell = words => buttons.text(words, controls.device)
/** What stands in front of a prompt, such as `E · `. */
const key = what => { const name = buttons.button(what, controls.device); return name && name + ' · ' }
/** Which way to walk for the goal, round walls and houses: it looks a few steps ahead. */
function wayTo(run, spot) {
  const p = run.fps.player, world = worldOf(run), open = { doors: run.fps.doors.map(() => 1) }, field = fps.walkField(world, open, spot.x, spot.y)
  let x = p.x, y = p.y
  for (let i = 0; i < 7; i++) { const step = fps.walkStep(world, open, field, x, y); if (!step) break; x += step.x; y += step.y }
  return Math.hypot(x - p.x, y - p.y) < 0.5 ? Math.atan2(spot.y - p.y, spot.x - p.x) : Math.atan2(y - p.y, x - p.x)
}
/** The customer asks, then the keeper answers. */
function heard(run) {
  const buyer = run.at.door !== null && people(run).find(w => w.pays)
  if (!buyer) return null
  if (deal.id !== buyer.id) deal = { id: buyer.id, from: run.fps.t }
  return run.fps.t - deal.from < 190 ? `“${buyer.pays[0]}”` : `“${buyer.pays[1]}”`
}
let deal = { id: '', from: 0 }
let heading = 0
function hud(now) {
  const run = state.run, p = run.fps.player, full = worldOf(run).player.hp, tonics = p.ammo.tonic ?? 0
  write($('hp'), String(Math.ceil(p.hp)))
  $('hp').style.setProperty('--part', Math.min(1, p.hp / full))
  $('hp').classList.toggle('low', p.hp <= full * 0.3)
  $('hp').setAttribute('aria-label', 'Health ' + Math.ceil(p.hp))
  write($('kit'), `$${p.ammo.cash}` + (run.job ? `   Job ${run.jobs + (run.job.done ? 0 : 1)}` : ''))
  $('tonic').hidden = !tonics
  write($('tonic'), `Tonic ${tonics}`)
  drawTools()
  // Nobody ducks, dodges or kicks in the saddle.
  $('crouch').hidden = $('dodge').hidden = !!p.ride
  $('crouch').setAttribute('aria-pressed', !!p.duck && !p.flat)
  // Lying down starts on the knees, so a thumb only finds the button there.
  $('prone').hidden = !p.duck; $('prone').setAttribute('aria-pressed', !!p.flat)
  const low = p.flat ? 2 : p.duck ? 1 : 0
  if (low !== posture) { posture = low; noise.play('cloth') }
  $('dodge').classList.toggle('wait', !!(p.dash?.left || p.dash?.rest))
  // Looking for doors and the way there costs more than a frame should, so ten times a second is enough.
  if (now - asked > 100) {
    asked = now
    const world = worldOf(run), cover = fps.coverNow(world, run.fps)
    stance.show(run.fps, cover, fps.shotBlocked(world, run.fps)); paint.covered(cover)
    if (!hid && now > until && run.fps.foes.some(f => fps.foeInCover(world, run.fps, f))) { hid = true; say(HIDES, 6) }
    else if (!tucked && low && cover === 'low' && now > until) { tucked = true; say(tell('Covered. Firing shows your head for a moment. {prone} lies down.'), 6) }
    near = offer(run)
    const g = goal(run)
    spot = g.x === undefined ? null : { x: g.x, y: g.y }
    $('goal').classList.toggle('none', !spot)
    if (spot) {
      const far = Math.hypot(spot.x - p.x, spot.y - p.y)
      heading = wayTo(run, spot)
      $('goal').classList.toggle('near', far < 2)
      write($('goal').lastElementChild, g.text + (far > 8 ? ` · ${Math.round(far * 1.2)}\u00a0m` : ''))
    } else write($('goal').lastElementChild, g.text)
    // A kick is only offered to a thumb while somebody is close enough for it.
    $('melee').hidden = !!p.ride || !run.fps.foes.some(f => f.mode !== 'broken' && Math.hypot(f.x - p.x, f.y - p.y) < 1.8)
    $('offer').hidden = !near
    if (near) { write($('offer'), near.shut ? near.text : key('use') + near.text); $('offer').classList.toggle('shut', !!near.shut); $('offer').classList.toggle('off', near.kind === 'off') }
    if (!fought && trouble(run)) { fought = true; say(fight(), 6) }
  }
  if (spot) $('goal').style.setProperty('--way', heading - p.yaw + 'rad')
  const boss = bossOf(run)
  $('boss').hidden = !boss
  if (boss) { write($('boss').firstElementChild, boss.name ?? jobOf(run).leader); $('boss').style.setProperty('--part', boss.part) }
  // What is said at the counter can be heard in the shop.
  const words = now < until ? null : heard(run)
  write($('hint'), run.wait ? 'You are down. Somebody drags you out.' : now < until ? said : lesson && !trouble(run) ? tell((TEACH[controls.device] ?? TEACH.keys)[lesson.step]) : words ?? '')
}
function teach(args) {
  if (!lesson) return
  lesson.turned += Math.abs(args[2]) / 1e4
  lesson.walked += Math.hypot(args[0], args[1]) / 100
  if (lesson.step === 0 && lesson.turned > 0.9) lesson.step = 1
  if (lesson.step === 1 && lesson.walked > 45) lesson.step = 2
  if (state.run.step > 0 || state.run.at.door) lesson = null
}
const PICKED = { tonic: 'A tonic', shells: '6 shells', rounds: '8 rifle rounds', wallet: 'A wallet: $8', purse: 'A full purse: $20', coins: '$3' }
let warned = 0
function happened(now) {
  const run = state.run
  if (!run) return
  paint.react(run, now, calm.matches)
  const p = run.fps.player, loud = e => Math.max(0.12, 1 - Math.hypot(e.x - p.x, e.y - p.y) / 16)
  for (const e of run.fps.events) {
    if (e.type === 'shot') noise.play(e.kind)
    else if (e.type === 'pick') { noise.play('pick'); if (e.kind !== 'coins') say(PICKED[e.kind], 1.6) }
    else if (e.type === 'attack') { const kind = FOES[e.kind ?? run.fps.foes.find(f => f.id === e.foe)?.kind]; if (kind?.role === 'shoot' || kind?.role === 'ride') noise.play('foe', loud(e)) }
    else if (e.type === 'phase') { noise.play('phase'); if (nameAt(run) === 'Abandoned Mine') say(run.fps.foes.find(f => f.id === e.foe)?.phase === 1 ? 'Harrow throws dynamite now. Watch the ground.' : 'He has his gun out again, and he is angry.', 3.5) }
    else if (e.type === 'die') { noise.play('die'); recorder?.event('fell', { place: place(), by: FOES[e.kind]?.name ?? 'own dynamite', x: Math.floor(p.x), y: Math.floor(p.y) }) }
    else if (e.type === 'windup') { if (now - warned > 90) { warned = now; noise.play('windup', loud(e)) } }
    // What was meant for the player hits what they hide behind.
    else if (e.type === 'spark') { if (FOES[e.kind] && p.duck && Math.hypot(e.x - p.x, e.y - p.y) < 1.7) noise.play('thud') }
    else {
      noise.play(e.type, loud(e))
      if (e.type === 'break' && e.kind === 'rider') noise.play('whinny', loud(e))
      if (e.type === 'mount' && !rode) { rode = true; say(tell(controls.device === 'touch' ? SADDLE.touch : controls.device === 'pad' ? SADDLE.pad : SADDLE.keys), 8) }
    }
  }
  // Riders are heard before they are seen.
  if (!run.wait && run.fps.t % 24 === 0) { const near = run.fps.foes.filter(f => f.ride && f.mode !== 'broken').map(loud).sort((a, b) => b - a)[0]; if (near > 0.13) noise.play('gallop', near * 0.8) }
  for (const e of run.events) {
    if (e.type === 'enter') { noise.play('door'); save() }
    if (e.type === 'shut') noise.play('shut')
    if (e.type === 'ambush') say('Harrow heard about the saloon. They are coming down the street!', 4)
    if (e.type === 'riders') { noise.play('whinny', 0.5); say(e.n > 1 ? 'Riders! An alley is too narrow for a horse.' : 'A rider! An alley is too narrow for a horse.', 4) }
    if (e.type === 'again') { noise.play('again'); save(); say(`Patched up for $${BILL}. ` + (e.back ? 'They are all back.' : 'Those you beat stay beaten.'), 4) }
    if (e.type === 'drink') noise.play('drink')
    if (e.type === 'chest') { noise.play('chest'); say(PICKED[e.kind], 2.5) }
    if (e.type === 'search') { noise.play('search'); say(e.found.map(kind => PICKED[kind]).join(' and '), 2) }
    if (e.type === 'floor') { noise.play('clear'); say('This floor is quiet.', 2.5); save() }
    if (e.type === 'clear') { noise.play('clear'); recorder?.event('cleared', { place: e.name }); say(e.name === 'Jail' ? `The jail is yours. You found the mine key and $${e.pay}.` : e.name === 'street' ? `The street is quiet. $${e.pay} from the townsfolk.` : `${e.name} cleared. $${e.pay} for you.`, 4); save() }
    if (e.type === 'harrow') { noise.play('clear'); recorder?.event('cleared', { place: 'Harrow' }); say('Harrow is done, and the rest run for it.', 5); save() }
    if (e.type === 'job') { noise.play('clear'); recorder?.event('job done', { name: e.name, pay: e.pay, falls: run.falls }); say(`Job done. $${e.pay} for you.`, 5); save() }
    if (e.type === 'talk') { noise.play('talk'); save(); talk(e) }
    if (e.type === 'board') { noise.play('talk'); board() }
    if (e.type === 'locker') { noise.play('chest'); unpack('locker') }
  }
}

// ---- The clock ----
function take(now) {
  if (game.tick === seenTick) return
  before = state
  state = game.view()
  seenTick = game.tick
  happened(now)
}
let arrived = 0, last = 0, lastSave = 0, lastChart = 0, stride = 0
function frame(now) {
  requestAnimationFrame(frame)
  const ms = now - last, dt = Math.min(0.1, ms / 1000)
  last = now
  if (document.hidden || lost || moving) return
  // A press belongs to the screen it was made on. Start must not pause and then resume in one frame.
  const on = screen, pad = controls.poll()
  if (on !== 'play') {
    menu(pad)
    if (screen === 'goods' && pad.did('bag')) leave()
    if (screen === 'title' && cover.draw(now, calm.matches)) paint.stroll(now, calm.matches, state.run)
    else if (screen === 'goods') mirror?.draw(shown ?? state.run.fps.player.gun, calm.matches ? 0 : now)
    else if (screen === 'talk') paint.frame(state.run, null, 1, now, dt, calm.matches, null)
    return
  }
  if (pad.lost) return pause()
  if (!paint.ready(state.run)) return travel()
  if (quality.sample(ms)) fit()
  if (!state.run.over) {
    // The callback runs before each tick, so what happened in every tick is seen even when two run in one frame.
    game.frame(now, tick => {
      take(now)
      // That may have opened a shop and stopped the clock. A command left for a tick that does not come would be in the way.
      if (game.paused) return
      const p = state.run.fps.player, args = screen === 'play' && paint.ready(state.run) ? [...controls.tick(p.guns, p.gun), chosen.aid] : [0, 0, 0, 0, 0, -1, chosen.aid]
      // Whoever taps twice at a door would walk straight out again, so for a moment the door does not listen.
      if (now - arrived < 300) args[4] &= ~4
      teach(args)
      game.enqueue({ tick, seq: 0, type: 'go', args })
    })
    take(now)
    if (screen !== 'play') return
    if (!paint.ready(state.run)) return travel()
    const run = state.run, p = run.fps.player
    const pace = Math.hypot(p.vx, p.vy), gait = !p.ride ? ['step', 1.15, 0.5] : p.fast ? ['gallop', 3.5, 0.6] : pace > 0.06 ? ['trot', 2.1, 0.5] : ['hoof', 0.9, 0.4]
    if ((stride += pace * dt * 60) > gait[1]) { stride = 0; noise.play(gait[0], gait[2]) }
    if (run.over) { ended = now; controls.clear(); save() } else if (now - lastSave > 5000) { lastSave = now; save() }
  } else if (now - ended > 700) return result()
  hud(now)
  if (!$('chart').hidden && now - lastChart > 200) { lastChart = now; chart() }
  paint.frame(state.run, before.run, state.run.over ? 1 : game.alpha, now, dt, calm.matches, spot)
}
// A gamepad walks through the buttons of a menu.
function menu(pad) {
  input.walkMenu(pad, { start: () => { if (screen === 'paused') resume() }, back: () => { if (screen === 'settings') $('settings-back').click(); else if (screen === 'setup') title(); else if (screen === 'goods') leave(); else if (screen === 'talk') $('talk-done').click(); else if (screen === 'board') play() } })
}

// Let the first worker cache the opening scene as it loads.
try {
  await release.updateButton({ when: () => screen === 'title', save: () => !slot || blocked || save() })
  await release.offlineButton($('offline'))
} catch { $('offline').textContent = 'Offline storage unavailable' }

try {
  try { paint = await painter($('view'), $('sight'), $('rim'), ...drawn) } catch (error) {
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
  for (const [id, picture] of Object.entries(paint.icons())) toolButtons[GUN_LIST.indexOf(id)].style.backgroundImage = `url(${picture})`
  await paint.show(state.run)
  if (!moving) await dress() // A style picked while all this was loading.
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
window.dryCreek = { view: () => game.view(), screen: () => screen, saving: () => saves.dirty, moving: () => moving, world: () => worldOf(state.run), region: () => regionOf(state.run), tick: () => game.tick, picture: () => paint?.info, onJob: () => onJob(state.run), step: () => STEPS[state.run.step] }
