// The shell: saves, screens, taps, keys and the clock. Rules live in rules.js, painting in draw.js.
import { debug, input, release, rendercanvas, runtime, storage, ui } from './sdk.js'
import { FOES, TOWERS } from './data.js'
import { MAPS } from './maps.js'
import { canCall, levelOf, mapOf, nextLevels, waveCount, watch } from './rules.js'
import { createField, loadArt, thumbnail } from './draw.js'
import { createSound } from './sound.js'
import * as screens from './screens.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')
// Settings stay on this device and out of the save.
const settings = { sound: true, music: true }
try { Object.assign(settings, JSON.parse(localStorage.getItem(manifest.id + '/settings'))) } catch { /* blocked or broken: use the defaults */ }
const sound = createSound(settings)
const buttons = input.createBindings({
  id: manifest.id, actions: ['up', 'down', 'left', 'right', 'use', 'cancel', 'time', 'faster', 'pause'],
  more: { wave: { label: 'Send the next wave', keys: ['KeyN'], pad: [3] }, sell: { label: 'Sell', keys: ['Backspace', 'KeyG'], pad: [4] } },
  labels: { up: 'Deck above', down: 'Deck below', left: 'Deck to the left', right: 'Deck to the right', use: 'Open, pay', cancel: 'Back', time: 'Pause or go on', pause: 'Menu' },
})
input.touchStyle(buttons); void buttons.learnKeyboard()
// The buttons that work now, for the How it works list.
const keyLine = () => input.connectedPad()
  ? `Gamepad: the cross or stick picks a deck or a button and ${buttons.nameOfPad(0)} presses it. ${buttons.text('{time} pauses, {faster} speed, {wave} sends a wave, {sell} sells, {cancel} goes back, {pause} menu.', 'pad')}`
  : buttons.text('Keys: {up} {left} {down} {right} move between decks, {use} opens one and pays, 1 to 4 pick, {cancel} goes back, {sell} sells, {wave} sends a wave, {faster} speed, {time} pause, {pause} menu.')
const drawMenu = () => s && ui.patch($('menu'), screens.menu(s, { settings, sure, keys: keyLine() }))
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => sound.unlock(), { capture: true })

// ---- Saves. An older copy is kept every few commits, so a damaged save can go back. ----
let slot = null, revision = 0, saved = null, damaged = false, refused = false, blocked = false, writing = false, dirty = false
const usable = snapshot => snapshot.saveVersion <= manifest.saveVersion && !!watch.decode(snapshot.state, snapshot.saveVersion)
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 4, every: 12 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, usable))
  revision = saved?.revision ?? 0
  // The record can be whole and still be one these rules refuse. That can be this build's fault,
  // so nothing is replaced unless the player asks.
  try { refused = !!saved && !usable(saved) } catch { refused = true }
  if (refused) saved = null
} catch { slot = null }
const label = text => {
  $('save').textContent = text ?? (refused ? 'Not saving' : slot ? 'Saved' : 'Not saved: this browser blocks storage')
  // A save that fails has to be seen where the player is.
  document.body.classList.toggle('unsaved', text === 'Could not save')
}
label()
async function save() {
  dirty = true
  if (writing || !slot || blocked || refused) return
  writing = true
  try {
    while (dirty) {
      dirty = false
      if (await slot.commit(game.snapshot(revision + 1), revision) !== 'ok') {
        blocked = true
        label('Another tab is playing this game. Reload to go on here.')
        document.body.classList.add('blocked')
        if (screen === 'play') openMenu()
        return
      }
      revision++
      label()
    }
  } catch (error) { dirty = true; recorder?.error(error); label('Could not save') }
  finally { writing = false }
}

// The rules drop their events after each tick. Collecting them here catches every tick, also at triple speed.
let heard = []
const rules = { ...watch, step(state, batch) { const next = watch.step(state, batch); heard.push(...next.events); return next } }
const game = runtime.createRuntime(manifest, rules, Math.floor(Math.random() * 2 ** 31), saved ?? undefined)
game.pause('scene')
let s = game.view()
// Null unless the page was opened with ?log or ?debug.
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version })
if (recorder) { recorder.attach(game); debug.recorderPanel(recorder) }

// One choice by the player. `hold` keeps the clock still for this tick. False when the rules refuse it.
function command(type, args = null) {
  if (blocked || refused || !watch.legal(s, { type, args })) return false
  const paused = game.paused
  game.resume()
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args })
  game.enqueue({ tick: game.tick + 1, seq: 1, type: 'hold', args: null })
  game.step()
  if (paused) game.pause(paused)
  s = game.view()
  listen()
  save()
  return true
}

// ---- Screens ----
const field = createField($('ground'), $('view'))
const quality = rendercanvas.resolutionController(2)
let screen = 'title', held = false, speed = 1, sure = '', note = damaged ? (saved ? 'Your save was damaged. You are back at an earlier point.' : 'Your save was damaged and could not be repaired.') : ''
// What is selected. pick: a tower kind, a level or 'sell'.
let at = { pad: null, pick: null, foe: null, health: null, lesson: '' }
const select = (more = {}) => { at = { pad: null, pick: null, foe: null, health: null, lesson: '', ...more } }

function show(next) {
  const changed = screen !== next
  screen = $('app').dataset.screen = next
  $('play').hidden = next !== 'play'
  $('page').hidden = next === 'play'
  if (next === 'play') openField()
  else {
    ui.patch($('page'), next === 'title' ? screens.title(s, { settings, note, refused }) : screens[next](s))
    if (next === 'maps') for (const canvas of $('page').querySelectorAll('canvas')) thumbnail(canvas, MAPS[canvas.dataset.map])
  }
  if (changed) $('page').scrollTop = 0
  clock()
  if (changed || next === 'play') recorder?.scene(next, s.run && next !== 'title' && next !== 'maps' ? { map: mapOf(s.run).name, mode: s.run.mode, wave: s.run.wave } : {})
}
// The rules only run on the play screen, with no menu, card or pause in the way.
function clock() {
  const go = screen === 'play' && !held && !blocked && $('paused').hidden && !$('meet').open && !document.hidden
  if (go) game.resume(); else game.pause(held ? 'user' : 'scene')
  return go
}
function openField() {
  space()
  const { pads } = mapOf(s.run)
  $('pads').innerHTML = pads.map((_, i) => `<button type="button" data-pad="${i}"></button>`).join('')
  places()
  render()
}
function space() {
  const box = $('field').getBoundingClientRect()
  field.layout(mapOf(s.run), box.width, box.height, quality.ratio(devicePixelRatio), Math.min(2, devicePixelRatio))
}
function places() {
  const size = Math.max(44, field.cell * 0.96)
  mapOf(s.run).pads.forEach((pad, i) => {
    const [x, y] = field.spot(pad)
    $('pads').children[i].style.cssText = `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px`
  })
}
addEventListener('resize', () => { if (screen === 'play') { space(); places() } })

const leaveMenu = () => { $('paused').hidden = true; sure = ''; asked.clear(); void sound.quiet(document.hidden) }
function openMenu() {
  if (screen !== 'play' || !$('paused').hidden) return
  $('paused').hidden = false
  $('resume').textContent = blocked ? 'Reload to go on here' : 'Back to the game'
  drawMenu()
  $('resume').focus({ preventScroll: true })
  clock()
  save()
}
// Pests met for the first time wait here, and each gets a card.
const cards = []
function nextCard() {
  if (screen !== 'play' || $('meet').open || !cards.length) return
  const kind = cards.shift(), def = FOES[kind]
  $('meet').innerHTML = `<h2>${kind === 'king' ? def.name : 'New pest: ' + def.name}</h2><img src="./art/${kind}.webp" alt="" height="120"><p>${def.about}</p><p class="good"><b>${def.beat}</b></p>${screens.button('Got it', 'met', { cls: 'main' })}`
  $('meet').showModal()
  clock()
}
$('meet').addEventListener('close', () => { nextCard(); clock() })
// B on a pad asks the card to close, which a script has to do itself.
$('meet').addEventListener('cancel', () => $('meet').close())

const setting = key => { settings[key] = !settings[key]; sound.set(); try { localStorage.setItem(manifest.id + '/settings', JSON.stringify(settings)) } catch { /* this visit only */ } screen === 'title' ? show('title') : drawMenu() }
const asked = ui.askFirst()
const twice = (key, act) => { if (!asked.tap(key)) { sure = key; return drawMenu() } leaveMenu(); act() }
function start(map, mode) {
  if (!command('start', { map, mode })) return
  field.clear(); cards.length = 0; ended = 0; held = false; heard = []
  select()
  show('play')
}
const doing = {
  // A wave may be under way, so the field waits until the player has looked around.
  continue: () => { held = s.run.wave > 0; ended = 0; select(); show('play') },
  title: () => { leaveMenu(); note = ''; show('title') },
  maps: () => show('maps'),
  sound: () => setting('sound'), music: () => setting('music'),
  // The refused save moves to slot.archived() and a new game takes its place.
  async renew() {
    try { await storage.startOver(slot, runtime.createRuntime(manifest, watch, 1), revision); return location.reload() } catch (error) { recorder?.error(error) }
    note = 'Could not start again. Reload and retry.'
    show('title')
  },
  start: ({ map, mode }) => start(Number(map), mode),
  again: () => twice('again', () => start(s.run.map, s.run.mode)),
  leave: () => twice('leave', () => { command('leave'); show('maps') }),
  met: () => $('meet').close(),
  controls: () => { void input.openControls(buttons) },
  pick({ pick }) { const id = pick === 'sell' || TOWERS[pick] ? pick : Number(pick); if (at.pick === id) return buy(); at.pick = id; render() },
  unpick() { at.pick = null; render() },
  back() { select(); render() },
  buy, aim({ aim }) { command('aim', { pad: at.pad, aim }); render() },
  foe({ kind }) { select({ foe: kind }); render() },
}
document.addEventListener('click', e => {
  const button = e.target.closest?.('[data-do]')
  if (!button || button.disabled) return
  sound.play('tap')
  doing[button.dataset.do]({ ...button.dataset })
})
$('resume').onclick = () => { if (blocked) return location.reload(); leaveMenu(); clock(); render() }
$('menu-open').onclick = openMenu
$('pause').onclick = () => { held = !held; clock(); render() }
$('speed').onclick = () => { speed = speed % 3 + 1; render() }
$('call').onclick = () => { if (command('call')) { held = false; clock(); render() } }

// ---- Building ----
function buy() {
  if (at.pick === null) return
  const tower = towerNow(), pick = at.pick
  const ok = pick === 'sell' ? command('sell', { pad: at.pad }) : tower ? command('raise', { pad: at.pad, level: pick }) : command('build', { pad: at.pad, kind: pick })
  if (!ok) return sound.play('no')
  recorder?.event(pick === 'sell' ? 'sold' : tower ? 'raised' : 'built', { guard: tower ? TOWERS[tower.kind].levels[pick]?.name ?? TOWERS[tower.kind].name : TOWERS[pick].name, wave: s.run.wave })
  // After a sale the spot is free again. After a purchase the new guard stays selected.
  at.pick = null
  render()
}
const towerNow = () => s.run?.towers.find(t => t.pad === at.pad)
$('field').addEventListener('click', e => {
  if (screen !== 'play' || s.run.done) return
  const pad = e.target.closest('[data-pad]'), box = $('field').getBoundingClientRect()
  sound.play('tap')
  if (pad) { const id = Number(pad.dataset.pad); at.pad === id && at.pick === null ? select() : at.pad === id || select({ pad: id }) }
  else {
    // A tap on a pest shows its card. A tap on bare ground puts everything away.
    const foe = field.foeAt(s.run, e.clientX - box.left, e.clientY - box.top)
    select(foe ? { foe: foe.kind, health: `${Math.ceil(foe.hp)} of ${foe.max}` } : {})
  }
  render()
})

// The first map teaches one thing at a time. Each line goes away once the player has done it.
function lesson() {
  const { run } = s
  if (run.map || run.mode !== 'normal' || s.best[0].normal) return ''
  if (!run.towers.length) return at.pad === null ? 'Tap a glowing deck beside the track.' : at.pick ? '' : 'Try the Bow. The ring shows how far it reaches.'
  if (!run.wave) return run.towers.length < 2 ? 'Good. You have coins for one more guard.' : 'Ready? Press Start wave 1.'
  if (run.wave < 3 && !run.towers.some(t => t.level)) return 'Beaten pests drop coins. Tap a guard to raise it.'
  if (run.wave < 4 && canCall(run)) return 'Feeling safe? Send the next wave early for extra coins.'
  return ''
}
const setText = (node, html) => { if (node.innerHTML !== html) node.innerHTML = html }
function render() {
  if (screen !== 'play') return
  const { run } = s, taught = lesson()
  at.lesson = taught
  setText($('lives'), `<b>${run.lives}</b> ${run.lives === 1 ? 'life' : 'lives'}`)
  setText($('coins'), `<b>${Math.floor(run.coins)}</b> coins`)
  setText($('wave'), `<b>${run.wave}${run.mode === 'stand' ? '' : '/' + waveCount(run)}</b> wave`)
  ui.patch($('panel'), screens.panel(s, at))
  const [text, off] = screens.callText(run)
  setText($('call'), text)
  $('call').disabled = off || !!run.done
  $('pause').textContent = held ? 'Play' : 'Pause'
  $('pause').classList.toggle('on', held)
  $('speed').textContent = speed + 'x'
  $('speed').setAttribute('aria-label', 'Speed ' + speed + ' times')
  $('held').hidden = !held || !!run.done
  const { pads } = mapOf(run)
  for (let i = 0; i < pads.length; i++) {
    const tower = run.towers.find(t => t.pad === i), text = tower ? `${levelOf(tower).name}, spot ${i + 1}` : `Empty spot ${i + 1}`
    if ($('pads').children[i].getAttribute('aria-label') !== text) $('pads').children[i].setAttribute('aria-label', text)
  }
}

// What the painter should mark on the field for the current choice.
function marks() {
  const { run } = s, tower = towerNow(), view = { pad: at.pad, ring: 0, next: 0, pulse: [] }
  if (tower) { view.ring = levelOf(tower).range; if (nextLevels(tower).includes(at.pick)) view.next = TOWERS[tower.kind].levels[at.pick].range }
  else if (at.pad !== null && TOWERS[at.pick]) view.ring = TOWERS[at.pick].levels[0].range
  // The best decks for a first guard: inside the bend, close to two stretches of the track.
  else if (at.pad === null && lesson() && run.towers.length < 2 && !run.wave) view.pulse = [6, 8].filter(i => !run.towers.some(t => t.pad === i))
  return view
}

// ---- Events ----
function listen() {
  const events = heard
  heard = []
  if (!events.length) return
  field.react(events, performance.now())
  for (const e of events) {
    if (e.type === 'shot') sound.play(e.kind)
    else if (e.type !== 'meet') sound.play(e.type)
    if (e.type === 'meet') cards.push(e.kind)
    if (e.type === 'wave') { recorder?.event('wave', { wave: e.wave, lives: s.run.lives, coins: Math.floor(s.run.coins), bonus: e.bonus }); $('live').textContent = 'Wave ' + e.wave }
    if (e.type === 'leak') recorder?.event('got through', { pest: FOES[e.kind].name, wave: s.run.wave, lives: s.run.lives })
    if (e.type === 'clear') { $('live').textContent = `Wave ${e.wave} beaten. ${e.coins} coins.`; save() }
    if (e.type === 'won' || e.type === 'lost') {
      recorder?.event(e.type, { map: mapOf(s.run).name, mode: s.run.mode, wave: s.run.wave, lives: s.run.lives })
      $('live').textContent = e.type === 'won' ? 'The village is safe.' : 'The village is lost.'
      select(); render(); save()
    }
  }
  nextCard()
}

// ---- Keys ----
function moveFocus(dx, dy) {
  const { pads } = mapOf(s.run), here = document.activeElement?.dataset?.pad ?? at.pad, spots = pads.map(p => field.spot(p))
  if (here === null || here === undefined) return $('pads').children[0].focus({ preventScroll: true })
  const [x, y] = spots[here]
  let best = null, cost = Infinity
  spots.forEach(([px, py], i) => {
    const along = (px - x) * dx + (py - y) * dy, off = Math.abs((px - x) * dy) + Math.abs((py - y) * dx)
    if (along > 1 && along + off * 2 < cost) { cost = along + off * 2; best = i }
  })
  if (best !== null) $('pads').children[best].focus({ preventScroll: true })
}
const arrows = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }
/** One action from a key or a pad button. False leaves it to the browser, or lets the pad press the button it is on. */
function press(name, event) {
  if (screen !== 'play') return false
  if (event?.repeat) return
  if ($('meet').open) return name === 'use' ? $('meet').close() : false
  if (!$('paused').hidden) return name === 'pause' || name === 'cancel' ? $('resume').click() : false
  // A pad walks every button with its cross, and presses the one it is on.
  if (!event && (arrows[name] || name === 'use')) return false
  if (arrows[name]) moveFocus(...arrows[name])
  else if (name === 'pause') openMenu()
  else if (name === 'time') $('pause').click()
  else if (name === 'faster') $('speed').click()
  else if (name === 'wave') $('call').click()
  else if (name === 'cancel') { select(); render() }
  else if (name === 'sell') { if (towerNow()) { at.pick = 'sell'; render() } }
  else if (name === 'use') { if (at.pick !== null) buy(); else document.activeElement?.closest?.('[data-pad]')?.click() }
}
input.listen(buttons, { go: press, menu: () => document.querySelector('dialog[open]') ?? ($('paused').hidden ? $('app') : $('paused')) })
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || screen !== 'play' || $('meet').open || !$('paused').hidden) return
  // A deck keeps the focus while the player walks them. Space still holds time there.
  if (buttons.keys[e.code] === 'time' && e.target.matches?.('[data-pad]')) { e.preventDefault(); return $('pause').click() }
  // Digits pick from the row under the field.
  if (!/^[1-4]$/.test(e.key) || at.pad === null) return
  const tower = towerNow(), pick = tower ? nextLevels(tower)[e.key - 1] : Object.keys(TOWERS)[e.key - 1]
  if (pick !== undefined) { e.preventDefault(); at.pick = pick; render() }
})
addEventListener('blur', () => { if (s.run?.wave) openMenu() })
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { openMenu(); if (screen === 'play') save() }
  clock()
  void sound.quiet(document.hidden)
})

// ---- The clock ----
let last = 0, time = 0, alpha = 0, lastSave = 0, lastPanel = 0, ended = 0
function frame(now) {
  requestAnimationFrame(frame)
  const passed = Math.min(100, now - last)
  last = now
  if (screen !== 'play' || document.hidden) return
  if (!s.run.done && !game.paused) {
    if (quality.sample(passed)) { space(); places() }
    // Triple speed is the same ticks, only sooner. The runtime runs three a frame at most.
    time += passed * speed
    if (game.frame(time)) { s = game.view(); listen() }
    alpha = game.alpha
    if (s.run.wave && now - lastSave > 5000) { lastSave = now; save() }
  }
  if (now - lastPanel > 200) { lastPanel = now; render() }
  field.draw(s.run, marks(), alpha, now, calm.matches)
  if (s.run.done) {
    ended ||= now
    if (now - ended > 1300) show('result')
  }
}

show('title')
try {
  await loadArt()
  if (screen === 'maps') show('maps')
  requestAnimationFrame(frame)
} catch (error) {
  recorder?.error(error)
  note = 'The pictures could not load. Reload to try again.'
  show('title')
}
buttons.onChange(drawMenu)
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: async () => { await save(); return !!(!dirty || !slot || blocked || refused) } }).catch(() => label('Offline play is not available'))
// For the browser tests and the console.
window.reedWatch = { view: () => game.view(), screen: () => screen, held: () => held || !!game.paused, spot: i => field.spot(mapOf(s.run).pads[i]) }
