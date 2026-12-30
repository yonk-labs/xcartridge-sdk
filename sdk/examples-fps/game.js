// The screen: menus, clock, saves and sound. Rules live in rules.js and the picture in draw.js.
import { debug, input, release, rendercanvas, runtime, storage, ui } from './sdk.js'
import { AIM_HELP, LEVELS, ITEMS, MODES, DRONES, TOOLS, TOOL_LIST, station, clock, hintAt, dronesOn, worldOf } from './rules.js'
import { bossOf, loadArt, painter } from './draw.js'
import { sounds } from './sound.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// ---- Saves ----
let slot = null, revision = 0, saved = null, damaged = false, blocked = false, writing = false, dirty = false
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, old => !!runtime.createRuntime(manifest, station, 1, old))) // An older copy only counts when these rules can open it.
  revision = saved?.revision ?? 0
} catch { slot = null }
const note = (text, bad = false) => { if ($('save').textContent !== text) $('save').textContent = text; $('save').classList.toggle('bad', bad) }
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
        note('Open in another tab · reload to play here', true)
        if (screen === 'play') pause()
        return
      }
      revision++
      if (!lost) note('Saved')
    }
  } catch (error) { dirty = true; recorder?.error(error); note('Could not save', true) }
  finally { writing = false }
}

const seed = () => Math.floor(Math.random() * 2 ** 31)
let game
try { game = runtime.createRuntime(manifest, station, seed(), saved ?? undefined) } catch (error) {
  // The record is whole but these rules refuse it. That can be this build's fault, so nothing is erased
  // unless the player asks, and even then the old save stays in slot.archived().
  $('play').textContent = 'This save cannot be opened'
  $('settings-open').hidden = true
  $('fresh').hidden = false
  $('fresh').onclick = async () => {
    try {
      await storage.startOver(slot, runtime.createRuntime(manifest, station, seed()), revision)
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
const chosen = { sound: true, music: true, aid: coarse ? 2 : 1, mode: 'normal' }
try { Object.assign(chosen, JSON.parse(localStorage.getItem(manifest.id + ':settings'))) } catch { /* blocked or broken: use the defaults */ }
if (!AIM_HELP[chosen.aid]) chosen.aid = 1
if (!Object.hasOwn(MODES, chosen.mode)) chosen.mode = 'normal'
const noise = sounds()
// Which button does what. A player can change all of it, and every hint reads it from here.
const buttons = input.createBindings({
  id: manifest.id, actions: ['up', 'down', 'left', 'right', 'turnLeft', 'turnRight', 'lookUp', 'lookDown', 'fire', 'run', 'crouch', 'dodge', 'melee', 'reload', 'next', 'previous', 'map', 'pause'],
  labels: { up: 'Walk ahead', down: 'Walk back', left: 'Step left', right: 'Step right', next: 'Next tool', previous: 'Last tool' },
})
input.touchStyle(buttons); void buttons.learnKeyboard()
/** Fills in the buttons that work now, on what the player is using. */
const tell = words => buttons.text(words, controls.device)
const keep = () => { try { localStorage.setItem(manifest.id + ':settings', JSON.stringify(chosen)) } catch { /* private mode: forget it on reload */ } }
const OPTIONS = [
  ['sound', 'Sound', () => chosen.sound ? 'On' : 'Off', () => { chosen.sound = !chosen.sound }],
  ['music', 'Music', () => chosen.music ? 'On' : 'Off', () => { chosen.music = !chosen.music }],
  ['controls', 'Controls', () => 'Change', () => { void input.openControls(buttons, { look: true, touch: true }) }],
  ['aid', 'Aim help', () => AIM_HELP[chosen.aid][0], () => { chosen.aid = (chosen.aid + 1) % AIM_HELP.length }],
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
let screen = 'title', lost = false, behind = 'title', state = game.view(), before = state, seenTick = game.tick, paint = null
const quality = rendercanvas.resolutionController(2)
const fit = () => { paint?.resize(quality.ratio(2)); if (screen !== 'play') still(); if (!$('chart').hidden) chart() }
function show(next, focus) {
  screen = document.body.dataset.screen = next
  document.body.classList.toggle('art', !state.run || next === 'title' || next === 'levels' || (next === 'settings' && behind === 'title'))
  recorder?.scene(next === 'play' ? 'level ' + (state.run.level + 1) : next, next === 'play' ? { mode: state.run.mode } : undefined)
  if (next !== 'play') { controls.clear(); controls.release(); game.pause('scene'); $('chart').hidden = true }
  noise.quiet(next === 'paused' || document.hidden)
  if (focus) $(focus).focus({ preventScroll: true })
}
const controls = input.shooterControls({
  field: $('front'), knob: $('stick'), fire: $('fire'), bindings: buttons, guns: TOOL_LIST, active: () => screen === 'play' && !blocked,
  actions: ['run', 'crouch', 'dodge', 'melee'], early: { dodge: 9 }, // A dodge pressed a moment too early still counts.
  on: {
    lost: () => pause(),
    toggle(what) { if (what === 'pause') pause(); else map() },
    device(name) { recorder?.event('controls', { name }); if (name === 'drag') say(buttons.text('The mouse stays free. Drag to look, right button or {fire} to fire.', 'drag'), 4) },
  },
})
// The browser only gives the mouse to a click, so ask while handling one.
const byMouse = e => e?.pointerType === 'mouse' && e.detail > 0

// A menu choice is one command between ticks.
function choose(type, args = null) {
  game.resume()
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args })
  game.step()
  state = before = game.view()
  seenTick = game.tick
  save()
}
let lesson = null, said = '', until = 0, ended = 0, stopped = 0
function enter(event) {
  paint.clear()
  drawTools()
  // The first steps are taught by doing them, once, on the first visit to the first level.
  lesson = state.run.level === 0 && !Object.keys(state.best[0]).length && !state.run.t ? { step: 0, turned: 0, walked: 0 } : null
  ended = 0; said = ''; until = 0
  if (!lesson) say(LEVELS[state.run.level].goal, 4)
  show('play')
  game.resume()
  if (byMouse(event)) controls.grab()
}
function begin(level, event) {
  if (blocked || lost) return
  choose('start', { level, mode: chosen.mode })
  enter(event)
}
function pause() {
  if (screen !== 'play') return
  const run = state.run
  $('paused-title').textContent = LEVELS[run.level].name
  $('paused-note').textContent = `${MODES[run.mode].name} · ${clock(run.t)} · ${LEVELS[run.level].goal}`
  stopped = performance.now()
  asking.clear(); $('again').textContent = 'Restart level'; $('leave').textContent = 'Leave'
  show('paused', 'resume')
  still()
  paint.automap($('plan'), run)
  save()
}
function resume(event) {
  if (blocked || lost || !state.run) return
  if (state.run.over) return result()
  drawTools()
  show('play')
  game.resume()
  if (byMouse(event)) controls.grab()
}
function map() { $('chart').hidden = !$('chart').hidden; if (!$('chart').hidden) chart() }
const chart = () => paint.automap($('chart'), state.run)
function levels() {
  asking.clear()
  $('modes').replaceChildren(...Object.entries(MODES).map(([id, mode]) => {
    const button = document.createElement('button')
    button.type = 'button'; button.textContent = mode.name; button.dataset.mode = id
    button.setAttribute('aria-pressed', chosen.mode === id)
    button.onclick = () => { chosen.mode = id; keep(); levels(); $('modes').querySelector('[aria-pressed=true]').focus() }
    return button
  }))
  $('mode-note').textContent = MODES[chosen.mode].note + '.'
  $('cards').replaceChildren(...LEVELS.map((level, i) => {
    const item = document.createElement('li'), button = document.createElement('button'), best = state.best[i][chosen.mode]
    button.type = 'button'; button.dataset.level = i; button.disabled = i > state.open
    button.style.setProperty('--wall', `url(art/wall-${['station', 'machine', 'ice'][i]}.webp)`)
    const line = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el }
    const last = line('span', i > state.open ? 'Finish level ' + i + ' first' : best ? 'Best time ' + clock(best) : 'Not finished on ' + MODES[chosen.mode].name)
    button.append(line('b', i + 1 + '. ' + level.name), line('span', level.goal), last)
    button.onclick = e => {
      // A level under way would be lost, so ask once.
      if (state.run && !state.run.over && !asking.tap('level' + i)) { last.textContent = `Tap again to drop level ${state.run.level + 1} at ${clock(state.run.t)}`; return }
      begin(i, e)
    }
    item.append(button)
    return item
  }))
  $('erase').textContent = 'Erase my progress'
  show('levels')
  still()
  $('cards').querySelectorAll('button')[state.open].focus({ preventScroll: true })
}
function title() {
  const on = state.run && !state.run.over
  $('play').textContent = on ? `Continue level ${state.run.level + 1}` : state.open || state.games ? 'Play' : 'Start'
  $('levels-open').hidden = !on
  $('settings-open').classList.toggle('only', !on)
  show('title', 'play')
  still()
}
function result() {
  const run = state.run, won = run.over === 'won', end = run.level === LEVELS.length - 1, best = state.best[run.level][run.mode]
  $('result-title').textContent = !won ? 'Out of heat packs' : end ? 'The signal is off' : LEVELS[run.level].name + ' is quiet'
  $('tally').replaceChildren(...[['Time', clock(run.t) + (won && best === run.t ? ' · your best' : '')], ['Drones stopped', `${run.broken} (${dronesOn(run.level)} at the start)`], ['Knocked out', run.falls + (run.falls === 1 ? ' time' : ' times')], ['Heat packs left', run.packs]].map(([name, value]) => {
    const li = document.createElement('li'), b = document.createElement('b')
    li.textContent = name; b.textContent = value; li.append(b)
    return li
  }))
  $('note').textContent = won ? (end ? `The drones know you again. Finished on ${MODES[run.mode].name}.${run.mode === 'hard' ? '' : ' There is a harder way.'}` : 'Your tools and heat packs come along.')
    : 'Try this level again with full heat packs. ' + (run.mode === 'gentle' ? 'Look at the floor marks and keep moving.' : 'Gentle gives you five.')
  $('next').textContent = won ? (end ? 'All levels' : 'Next level') : 'Try again'
  $('replay').hidden = !won
  $('back').hidden = won && end
  recorder?.event(won ? 'level done' : 'run lost', { level: run.level + 1, mode: run.mode, seconds: Math.round(run.t / 60), falls: run.falls, broken: run.broken })
  noise.play(won ? 'won' : 'lost')
  show('result', 'next')
}
/** Draws the game once behind a menu, where it stands. Menus without a game have the title art. */
function still() {
  if (paint && !lost && !document.body.classList.contains('art')) paint.scene(state.run, null, 1, performance.now(), 0, true)
}
function say(text, seconds = 2.5) { said = text; until = performance.now() + seconds * 1000; $('status').textContent = text }

const asking = ui.askFirst()
$('play').onclick = e => state.run && !state.run.over ? resume(e) : state.games ? levels() : begin(0, e)
$('levels-open').onclick = levels
$('levels-back').onclick = title
// Pressed while the other thumb walks, so not with onclick.
input.onPress($('pause'), pause)
input.onPress($('chart-open'), map)
for (const what of ['crouch', 'dodge', 'melee']) input.onPress($(what), () => controls.press(what))
$('resume').onclick = resume
$('leave').onclick = () => title()
$('back').onclick = levels
$('replay').onclick = e => begin(state.run.level, e)
$('again').onclick = e => {
  if (!asking.tap('again')) { $('again').textContent = 'Tap again to restart'; return }
  if (blocked || lost) return
  choose('retry')
  enter(e)
}
$('next').onclick = e => {
  if (blocked || lost) return
  const run = state.run
  if (run.over === 'won' && run.level === LEVELS.length - 1) return levels()
  choose(run.over === 'won' ? 'next' : 'retry')
  enter(e)
}
for (const [button, from] of [['settings-open', 'title'], ['paused-settings', 'paused']]) $(button).onclick = () => { behind = from; show('settings', 'settings-back'); still() }
$('settings-back').onclick = () => { if (behind === 'title') title(); else { show('paused', 'paused-settings'); still() } }
$('erase').onclick = () => {
  if (blocked) return
  if (!asking.tap('erase')) { $('erase').textContent = 'Tap again to erase everything'; return }
  choose('erase')
  levels()
}
addEventListener('keydown', e => {
  // During play the controls hear everything themselves.
  if (e.repeat || buttons.actionOf(e) !== 'pause') return
  // Escape first gives the mouse back, which pauses. Some browsers then send the key as well.
  if (screen === 'paused' && performance.now() - stopped > 300) resume()
  else if (screen === 'settings') $('settings-back').click()
})
const keyLine = () => { $('keys').textContent = buttons.text('Mouse to look, {fire} to fire. {up} {left} {down} {right} to walk, and hold {run} to run. {dodge} dodges, {crouch} ducks, {melee} kicks. {turnLeft} and {turnRight} turn. 1 2 3 or {next} for tools, {reload} to reload, {map} for the map, {pause} to pause.', 'mouse') }
keyLine(); buttons.onChange(keyLine)
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); if (dirty) save() }
  noise.quiet(document.hidden || screen === 'paused')
})
addEventListener('resize', fit)

// ---- What the player reads while playing ----
const toolButtons = TOOL_LIST.map((id, i) => {
  const button = document.createElement('button')
  button.type = 'button'; button.dataset.tool = id
  input.onPress(button, () => controls.choose(i))
  $('tools').append(button)
  return button
})
const write = (el, text) => { if (el.textContent !== text) el.textContent = text }
function drawTools() {
  const p = state.run.fps.player
  TOOL_LIST.forEach((id, i) => {
    const button = toolButtons[i], left = TOOLS[id].ammo ? p.ammo[TOOLS[id].ammo] ?? 0 : p.clip[id]
    button.hidden = !p.guns.includes(id)
    write(button, p.reload && p.gun === id ? '···' : TOOLS[id].ammo ? String(left) : left + '/' + TOOLS[id].clip)
    button.classList.toggle('none', !!TOOLS[id].ammo && !left)
    if (button.getAttribute('aria-pressed') !== String(p.gun === id)) button.setAttribute('aria-pressed', p.gun === id)
    button.setAttribute('aria-label', `${TOOLS[id].name}, ${left} left`)
  })
}
const WALK = 'Walk with {up} {left} {down} {right}. Hold {run} to run.'
const TEACH = {
  mouse: ['Move the mouse to look around.', WALK, 'Hold {fire} to fire.'],
  drag: ['Drag to look around.', WALK, 'Hold {fire} or the right button to fire.'],
  keys: ['Turn with {turnLeft} and {turnRight}, or click for the mouse.', WALK, 'Hold {fire} to fire.'],
  touch: ['Drag on the {lookSide} side to look around.', 'Drag on the {walkSide} side to walk, further to run.', 'Hold Fire to shoot. Drag on it to aim.'],
  pad: ['Look around with the right stick.', 'Walk with the left stick. {run} runs.', 'Hold {fire} to fire.'],
}
function hud(now) {
  const run = state.run, p = run.fps.player
  write($('hp'), String(Math.ceil(p.hp)))
  $('hp').style.setProperty('--part', p.hp / 100)
  $('hp').classList.toggle('low', p.hp <= 30)
  $('hp').setAttribute('aria-label', 'Health ' + Math.ceil(p.hp))
  write($('kit'), `Heat packs ${run.packs}` + (p.keys.length ? '\nCard: ' + p.keys.join(', ') : ''))
  drawTools()
  $('crouch').setAttribute('aria-pressed', !!p.duck)
  $('dodge').classList.toggle('wait', !!(p.dash?.left || p.dash?.rest))
  // A kick is only offered to a thumb while somebody is close enough for it.
  $('melee').hidden = !run.fps.foes.some(f => f.mode !== 'broken' && Math.hypot(f.x - p.x, f.y - p.y) < 1.3)
  const boss = bossOf(run)
  $('boss').hidden = boss === null
  if (boss !== null) $('boss').style.setProperty('--part', boss)
  write($('hint'), run.wait ? (run.packs ? 'Your suit gave out. Back to the last heater.' : 'Your suit gave out. That was the last heat pack.') : now < until ? said : lesson ? tell((TEACH[controls.device] ?? TEACH.keys)[lesson.step]) : hintAt(run))
}
function teach(args) {
  if (!lesson) return
  lesson.turned += Math.abs(args[2]) / 1e4
  lesson.walked += Math.hypot(args[0], args[1]) / 100
  if (lesson.step === 0 && lesson.turned > 0.9) lesson.step = 1
  if (lesson.step === 1 && lesson.walked > 45) lesson.step = 2
  if (lesson.step === 2 && args[4] & 1) { lesson = null; say(controls.device === 'touch' ? 'Dodge when they aim at you. Duck to hide and to shoot straighter. Up close, kick.' : tell('{dodge} dodges when they aim at you. {crouch} ducks, to hide and to shoot straighter. Up close, {melee} kicks.'), 7) }
}
const PICKED = { patch: 'Patch kit: suit repaired', supply: 'Supplies: cells and flares', orange: 'Orange card. Something heard that.', blue: 'Blue card. Something heard that.', arc: 'Arc coil. ' + TOOLS.arc.note, flare: 'Flare launcher. ' + TOOLS.flare.note }
let warned = 0
function happened(now) {
  const run = state.run
  if (!run) return
  paint.react(run, now, calm.matches)
  const p = run.fps.player, loud = e => Math.max(0.15, 1 - Math.hypot(e.x - p.x, e.y - p.y) / 13)
  for (const e of run.fps.events) {
    if (e.type === 'shot') noise.play(e.kind)
    else if (e.type === 'pick') { noise.play(ITEMS[e.kind].key ? 'key' : 'pick'); say(PICKED[e.kind], ITEMS[e.kind].gun ? 4 : 2); if (ITEMS[e.kind].key) save() }
    else if (e.type === 'locked') { noise.play('locked'); say(`This door needs the ${e.kind} card.`) }
    else if (e.type === 'phase') { noise.play('phase'); say(e.amount === 1 ? 'One plate down. Now it throws shells. Watch the floor.' : 'One plate left. It charges. Step out of the lane.', 3.5) }
    else if (e.type === 'die') { noise.play('die'); recorder?.event('broke down', { level: run.level + 1, by: DRONES[e.kind]?.name ?? 'own flare', x: Math.floor(p.x), y: Math.floor(p.y) }) }
    else if (e.type === 'windup') { if (now - warned > 90) { warned = now; noise.play('windup', loud(e)) } }
    else if (e.type !== 'spark' && e.type !== 'attack') noise.play(e.type, loud(e))
  }
  for (const e of run.events) {
    if (e === 'heater') { noise.play('heater'); say('Heater on. You wake up here now.'); save() }
    if (e === 'alarm') noise.play('alarm')
    if (e === 'found') say('Standing still? They are coming for you.', 4)
    if (e === 'again') say(run.packs === 1 ? 'One heat pack left.' : run.packs ? run.packs + ' heat packs left.' : 'No heat packs left. Careful now.', 3)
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
let last = 0, lastSave = 0, lastChart = 0, stride = 0
function frame(now) {
  requestAnimationFrame(frame)
  const ms = now - last, dt = Math.min(0.1, ms / 1000)
  last = now
  if (document.hidden) return
  // A press belongs to the screen it was made on. Start must not pause and then resume in one frame.
  const on = screen, pad = controls.poll()
  if (on !== 'play') return menu(pad)
  if (screen !== 'play') return
  if (pad.lost) return pause()
  if (quality.sample(ms)) fit()
  if (!state.run.over) {
    // The callback runs before each tick, so what happened in every tick is seen even when two run in one frame.
    game.frame(now, tick => {
      take(now)
      const p = state.run.fps.player, args = [...controls.tick(p.guns, p.gun), chosen.aid]
      teach(args)
      game.enqueue({ tick, seq: 0, type: 'go', args })
    })
    take(now)
    const run = state.run, p = run.fps.player
    if ((stride += Math.hypot(p.vx, p.vy) * dt * 60) > 1.15) { stride = 0; noise.play('step', 0.5) }
    if (run.over) { ended = now; controls.clear(); save() } else if (now - lastSave > 5000) { lastSave = now; save() }
  } else if (now - ended > (calm.matches || state.run.over === 'lost' ? 200 : 1100)) return result()
  if (screen !== 'play') return
  hud(now)
  if (!$('chart').hidden && now - lastChart > 200) { lastChart = now; chart() }
  paint.scene(state.run, before.run, state.run.over ? 1 : game.alpha, now, dt, calm.matches)
}
// A gamepad walks through the buttons of a menu.
function menu(pad) {
  input.walkMenu(pad, { start: () => { if (screen === 'paused') resume() }, back: () => { if (screen === 'settings') $('settings-back').click(); else if (screen === 'levels') title() } })
}

// The graphics chip can be taken away at any time, by sleep, a driver or another tab. The game waits and says so.
$('view').addEventListener('webglcontextlost', e => {
  e.preventDefault()
  lost = true
  pause()
  $('resume').disabled = true
  $('resume').textContent = 'Picture lost. Waiting…'
  note('The graphics stopped. If this stays, reload. Your place is saved.', true)
})
// three.js puts itself back in order in its own listener, which may run after this one. So this waits a moment.
$('view').addEventListener('webglcontextrestored', () => setTimeout(() => {
  lost = false
  paint.warm(state.run ?? sample())
  $('resume').disabled = false
  $('resume').textContent = 'Resume'
  note('')
  still()
}))
const sample = () => station.step(station.init(1), [{ type: 'start', args: { level: 0, mode: 'normal' } }]).run

try {
  const art = await loadArt()
  try { paint = painter($('view'), $('sight'), $('rim'), art) } catch (error) {
    console.error(error)
    $('story').textContent = 'This game needs 3D graphics (WebGL), and this browser has none or has it turned off. Try another browser, or turn on hardware acceleration in its settings.'
    $('play').textContent = 'No 3D here'
    throw error
  }
  paint.warm(state.run ?? sample())
  for (const [id, picture] of Object.entries(paint.icons())) toolButtons[TOOL_LIST.indexOf(id)].style.backgroundImage = `url(${picture})`
  fit()
  $('play').disabled = false
  title()
  requestAnimationFrame(frame)
} catch (error) {
  recorder?.error(error)
  if (paint) console.error(error)
  if ($('play').textContent === 'Loading…') $('play').textContent = 'Could not load. Reload to try again.'
}
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: async () => { await save(); return !dirty || !slot || blocked } }).catch(() => note('Offline play is not available', true))
// For the browser tests and the console.
window.signalStation = { view: () => game.view(), screen: () => screen, world: () => worldOf(state.run), tick: () => game.tick, picture: () => paint?.info }
