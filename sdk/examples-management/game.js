// The shell: saves, the clock, taps and keys. Rules live in rules.js, drawing in street.js, words in screens.js.
import { debug, input, release, runtime, storage, ui } from './sdk.js'
import { EVENTS, HOUSES, TRADES } from './data.js'
import { HOUSE_AT, PITCHES, reachable, shopAt, SPOTS, spotOf, trade, weekOf, yours } from './town.js'
import { costOf, market, rank, whyNot, worth } from './rules.js'
import { suggest } from './advice.js'
import { artReady, createStreet } from './street.js'
import { createSound } from './sound.js'
import * as screens from './screens.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')
// Settings, best years and which tips were used. A browser that blocks storage still plays.
const kept = (key, fallback) => { try { return { ...fallback, ...JSON.parse(localStorage.getItem(manifest.id + '/' + key)) } } catch { return fallback } }
const keep = (key, value) => { try { localStorage.setItem(manifest.id + '/' + key, JSON.stringify(value)) } catch { /* this visit only */ } }
const settings = kept('settings', { sound: true, speed: 1 }), best = kept('best', {}), taught = kept('taught', {})
const sound = createSound(settings.sound)
const buttons = input.createBindings({
  id: manifest.id, actions: ['time', 'faster', 'cancel', 'journal', 'pause'],
  more: { day: { label: 'One day', keys: ['KeyD'], pad: [3] }, until: { label: 'Until needed', keys: ['KeyN'], pad: [4] }, builds: { label: 'Build', keys: ['KeyB'] }, rivals: { label: 'Rivals', keys: ['KeyR'] } },
  labels: { time: 'Run a week or pause', faster: 'Speed', cancel: 'Back', journal: 'Almanac', pause: 'Menu' },
})
input.touchStyle(buttons); void buttons.learnKeyboard()
// The buttons that work now, for the How to play list.
const keyLine = () => input.connectedPad()
  ? `Gamepad: the cross or stick picks a place or a button and ${buttons.nameOfPad(0)} presses it. ${buttons.text('{time} runs a week or pauses, {day} one day, {until} until needed, {faster} speed, {journal} almanac, {cancel} goes back, {pause} menu.', 'pad')}`
  : buttons.text('Keys: {time} runs a week or pauses, {day} one day, {until} until needed, {faster} speed, {builds} build, {journal} almanac, {rivals} rivals, {cancel} goes back, {pause} menu.')
// A finger going down may not start sound, only one coming up. Every tap tries, because a phone call can stop it.
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => sound.unlock(), { capture: true })

// ---- Saves. keep and every turn on storage checkpoints: an older copy about once a week of play. ----
let slot = null, revision = 0, saved = null, damaged = false, refused = false, blocked = false, writing = false, dirty = false
const usable = snapshot => snapshot.saveVersion <= manifest.saveVersion && !!market.decode(snapshot.state, snapshot.saveVersion)
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 6, every: 8 })
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, usable))
  revision = saved?.revision ?? 0
  // The record can be whole and still be one these rules refuse. That can be this build's fault,
  // so nothing is replaced unless the player asks.
  try { refused = !!saved && !usable(saved) } catch { refused = true }
  if (refused) saved = null
} catch { slot = null }
const label = text => {
  $('save').textContent = text ?? (refused ? 'Not saving' : slot ? 'Saved' : 'Not saved: this browser blocks storage')
  // On the street the line only shows when something is wrong.
  document.body.classList.toggle('unsaved', $('save').textContent !== 'Saved')
}
label()

let game, scene, s
async function save() {
  dirty = true
  if (writing || !slot || blocked || refused) return
  writing = true
  try {
    while (dirty) {
      dirty = false
      if (await slot.commit(game.snapshot(revision + 1), revision) !== 'ok') {
        blocked = true
        label('Another tab is running this market. Reload to go on here.')
        return
      }
      revision++
      label()
    }
  } catch (error) { dirty = true; recorder?.error(error); label('Could not save') }
  finally { writing = false }
}

// One button per older save that these rules can still read.
async function listWeeks() {
  const box = $('restores')
  if (!slot || !box) return
  const good = (await slot.checkpoints()).filter(snap => { try { return usable(snap) && snap.state.phase === 'play' && snap.saveVersion > 1 } catch { return false } })
  box.replaceChildren(...good.map(snap => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = `Week ${weekOf(snap.state) + 1}, day ${snap.state.day % 7 + 1}: ${snap.state.cash} coins`
    button.onclick = () => restore(snap)
    return button
  }))
  if (!good.length) box.textContent = 'Nothing yet. Run a week or two.'
}
async function restore(snapshot) {
  if (writing || blocked) return
  writing = true
  try {
    // recover replaces the current save atomically and archives what it replaced.
    const observed = await slot.exportRaw(), next = { ...snapshot, revision: observed.revision + 1, backlog: 0 }
    if (await slot.recover(observed, next) !== 'ok') return label('Could not go back. Reload and try again.')
    revision = next.revision
    mount(runtime.createRuntime(manifest, market, next.seed, next))
    $('pick').close()
    show('market')
    say('You are back in week ' + (weekOf(s) + 1) + '.')
  } finally { writing = false }
}

// ---- Screens ----
const street = createStreet(document.querySelector('canvas'))
let screen = 'title', note = damaged ? (saved ? 'Your save was damaged. You are back at an earlier point.' : 'Your save was damaged and could not be repaired.') : ''
function show(next) {
  const changed = screen !== next
  screen = next
  $('app').dataset.screen = next
  $('market').hidden = next !== 'market'
  $('page').hidden = next === 'market'
  if (next === 'market') { render(); space() }
  else ui.patch($('page'), next === 'title' ? screens.title(s, { sound: settings.sound, note, refused, best: Object.entries(best) }) : next === 'levels' ? screens.levels(s.phase === 'play' && !s.result) : screens.over(s))
  if (changed) { $('page').scrollTop = 0; recorder?.scene(next, s.phase === 'play' ? { week: weekOf(s) + 1, coins: s.cash } : {}) }
}
function dialog(html) { ui.patch($('pick'), html); if (!$('pick').open) { $('pick').showModal(); $('pick').scrollTop = 0 } }
$('pick').addEventListener('click', e => { if (e.target === $('pick')) $('pick').close() })
// B on a pad asks the window to close, which a script has to do itself.
$('pick').addEventListener('cancel', () => $('pick').close())

// What the panel shows: one place on the street, a choice to confirm, the building list, a report, or home.
let at = {}, said = '', idea = null
const leave = () => { at = {}; said = '' }
function say(text) { said = text; render() }
const select = more => { at = more; said = ''; render() }

// ---- Decisions. They take no day and work while the clock is paused. ----
function decide(type, args = {}) {
  if (blocked || refused || !game.decide(type, args)) return false
  s = game.view()
  save()
  return true
}
// forecast plays the real rules on a copy, so a preview cannot disagree. The price is taken out, to show the week alone.
// A choice that costs too much is asked of a copy with full pockets: what would it bring?
let base = {}
function weekChange(c) {
  if (base.tick !== game.tick || base.game !== game) base = { game, tick: game.tick }
  const poor = whyNot(s, c).startsWith('Needs'), key = poor ? 'rich' : 'own'
  const from = poor ? base.copy ??= runtime.createRuntime(manifest, market, s.seed, { ...game.snapshot(revision), state: { ...s, cash: 100000 } }) : game
  base[key] ??= from.forecast(7).cash
  const then = from.forecast(7, c)
  return then ? then.cash - base[key] + costOf(s, c) : null
}
const noises = { open: 'open', upgrade: 'build', build: 'build', close: 'close', deed: 'good', house: 'good', price: 'tap', crier: 'knock' }
const fix = data => Object.fromEntries(Object.entries(data).filter(([k]) => !['do', 'key', 'type'].includes(k)).map(([k, v]) => [k, v !== '' && !isNaN(v) ? +v : v]))

const doing = {
  // Title, levels, settings
  continue: () => show(s.result ? 'over' : 'market'),
  title() { if (!$('paused').hidden) scene.resume(); running = ''; leave(); note = ''; show('title') },
  levels: () => show('levels'),
  // The refused save moves to slot.archived() and a new market takes its place.
  async renew() {
    try {
      await storage.startOver(slot, runtime.createRuntime(manifest, market, 1), revision)
      return location.reload()
    } catch (error) { recorder?.error(error) }
    note = 'Could not start again. Reload and retry.'
    show('title')
  },
  begin({ level }) {
    mount(runtime.createRuntime(manifest, market, Math.floor(Math.random() * 2 ** 31)))
    if (decide('begin', { level })) show('market')
  },
  stay() { if (decide('stay')) show('market') },
  sound() { settings.sound = !settings.sound; sound.set(settings.sound); keep('settings', settings); screen === 'title' ? show('title') : menu() },
  speed() { settings.speed = settings.speed % 3 + 1; keep('settings', settings); if (!$('paused').hidden) menu(); render() },
  // Panel
  leave() { leave(); render() },
  back() { select({ ...at, choice: null }) },
  builds: () => select({ builds: true }),
  pick(data) { const { type } = data, args = fix(data); at = { ...at, report: false, choice: { type, args } }; render() },
  where({ spot }) { at.choice.args.spot = +spot; render() },
  confirm() {
    const { type, args } = at.choice
    if (!decide(type, args)) return
    sound.play(noises[type])
    recorder?.event(screens.choiceName({ type, args }, s).toLowerCase(), { week: weekOf(s) + 1, coins: s.cash })
    if (type === 'price') taught.stall = true
    at = args.pitch !== undefined && shopAt(s, args.pitch) ? { pitch: args.pitch } : {}
    said = type === 'open' && yours(s).length === 1 ? '' : 'Done.'
    think()
    render()
  },
  idea() { const { type, args } = idea; at = { ...(args.pitch !== undefined && { pitch: args.pitch }), choice: { type, args } }; render() },
  settle({ who }) { if (decide('settle', { who })) { sound.play('good'); dialog(screens.rivals(s)); render() } },
  // Dialogs
  almanac() { taught.almanac = true; keep('taught', taught); dialog(screens.almanac(s)); render() },
  rivals: () => dialog(screens.rivals(s)), goal: () => dialog(screens.goal(s)), mood: () => dialog(screens.mood(s)),
  books() { dialog(screens.books(s)); listWeeks() },
  close: () => $('pick').close(),
  controls: () => { void input.openControls(buttons) },
  answer: ask,
  reply({ pick }) {
    const { id } = s.event
    if (!decide('answer', { pick: +pick })) return
    recorder?.event('answered ' + id, { choice: +pick + 1 })
    think()
    if (s.outcome) { sound.play(s.outcome.won ? 'good' : 'bad'); dialog(screens.outcome(s, s.outcome)) } else { sound.play('good'); $('pick').close() }
    render()
  },
  // Clock
  day: () => run('day'), week: () => run('week'), until: () => run('until'),
  goon() { running = running || 'week'; leave(); render() },
  hold() { running = ''; render() },
  // Pays off the days that are booked, all at once.
  skip() { while (running && game.backlog) pass(true); render() },
}
document.addEventListener('click', e => {
  const button = e.target.closest?.('[data-do]')
  if (!button || button.disabled) return
  sound.play('tap')
  doing[button.dataset.do]({ ...button.dataset })
})

// ---- The clock. A button books days, and frames pay them off. ----
let running = '', since = 0, stretch = 0
function run(kind) {
  if (blocked || refused || s.result || s.event || running) return
  const left = 7 - s.day % 7
  if (!game.backlog) game.schedule(kind === 'day' ? 1 : left)
  running = kind
  stretch = 1
  since = performance.now()
  leave()
  render()
}
const plans = state => Object.values(state.rivals).map(r => r.plan && r.plan.kind + r.plan.due).join()
// One day passes. At the end of a week the game decides if anybody needs the player.
function pass(quick = calm.matches) {
  const before = s, took = trade(s).filter(r => r.owner === 'you')
  game.drain(1)
  s = game.view()
  if (s.day === before.day) { while (game.backlog) game.drain(100); running = ''; return }
  if (!quick) for (const r of took) if (r.coins) street.pop(r.pitch, '+' + r.coins)
  if (took.length && !quick && settings.speed < 3) sound.play('coin')
  since = performance.now()
  save()
  if (s.day % 7 === 0) {
    const news = plans(s) !== plans(before) || s.met.length !== before.met.length || s.owing
    recorder?.event('week ' + weekOf(s), { coins: s.cash, worth: worth(s), place: rank(s) })
    think()
    if (s.result) return finish()
    if (running === 'until' && !news && !s.event && stretch < 4 && !Object.values(s.rivals).some(r => r.plan?.due === weekOf(s) + 1)) { stretch++; game.schedule(7); return }
    running = ''
    at = { report: true }
    sound.play(s.event ? 'knock' : news ? 'rival' : 'week')
    if (s.event) ask()
  } else if (!game.backlog) running = ''
}
function finish() {
  running = ''
  const { broke, rank: place } = s.result, mine = worth(s)
  if (!broke && !(best[s.level]?.worth > mine)) { best[s.level] = { worth: mine, rank: place }; keep('best', best) }
  recorder?.event(broke ? 'bankrupt' : 'year over', { worth: mine, place: place ?? 4 })
  sound.play(place === 1 ? 'won' : 'lost')
  show('over')
}
// Somebody is at the desk. The preview of each answer is a forecast too.
function ask() {
  if (!s.event) return
  const n = EVENTS.find(e => e.id === s.event.id).choices.length
  dialog(screens.visitor(s, Array.from({ length: n }, (_, pick) => game.forecast(7, { type: 'answer', args: { pick } })?.cash)))
}
// The one suggestion. It tries every choice on a copy of the street, so it runs once per change and not per frame.
function think() { idea = screen === 'title' ? null : suggest(s) }

// ---- The street and its buttons ----
const places = []
function space() {
  const box = $('street')
  street.layout(box.clientWidth, box.clientHeight)
  for (const { button, at, scale } of places) {
    const r = street.box(at, scale)
    Object.assign(button.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: Math.round(r.top + r.height) })
  }
}
function addPlace(at, scale, name, press) {
  const button = document.createElement('button')
  button.type = 'button'
  button.onclick = () => { sound.play('tap'); $('pick').close(); press() }
  $('places').append(button)
  places.push({ button, at, scale, name })
  return button
}
HOUSE_AT.forEach((at, house) => { addPlace(at, 1, () => HOUSES[house].name + (s.houses[house] === 'you' ? ', yours' : s.houses[house] ? ', sold' : ', for sale at ' + HOUSES[house].cost), () => select({ house })).dataset.house = house })
SPOTS.forEach((at, spot) => { addPlace(at, 0.7, () => ['West', 'Middle', 'River'][spot] + ' square, ' + (spotOf(s, spot) ?? 'free'), () => select({ spot })).dataset.spot = spot })
PITCHES.forEach(({ id, x, y }) => { addPlace({ x, y }, 1, () => {
  const shop = shopAt(s, id)
  return 'Pitch ' + (id + 1) + ', ' + (shop ? (shop.owner === 'you' ? 'your ' : 'rival ') + TRADES[shop.trade].name.toLowerCase() : reachable(s, id) ? 'empty' : 'no lane yet')
}, () => { if (shopAt(s, id)?.owner === 'you') { taught.stall = true; keep('taught', taught) } select({ pitch: id }) }).dataset.pitch = id })
addPlace({ x: 0, y: 2 }, 0.9, () => 'Town gate', () => select({ gate: 'town' })).dataset.gate = 'town'
addPlace({ x: 6, y: 2 }, 0.9, () => s.built.gate ? 'River gate' : 'River gate, shut', () => select({ gate: 'river' })).dataset.gate = 'river'
// People and the cat are not buttons, but a tap on them still answers.
$('street').addEventListener('click', e => {
  if (e.target.closest('button')) return
  const box = $('street').getBoundingClientRect(), hit = street.hit(e.clientX - box.left, e.clientY - box.top, s)
  if (hit?.cat) { sound.play('cat'); leave(); say('The cat purrs. It belongs to nobody and pays no rent.') }
  else if (hit) { const shop = shopAt(s, hit.pitch); leave(); say(hit.home ? 'On the way home with a full basket.' : shop ? `On the way to ${shop.owner === 'you' ? 'your' : 'the'} ${screens.stallName(s, hit.pitch)}.` : 'Just looking around.') }
  else { leave(); render() }
})
addEventListener('resize', () => { if (screen === 'market') { render(); space() } })

// The first weeks teach one thing at a time. Each line goes away once the player has done it.
function lesson() {
  const mine = yours(s)
  if (!mine.length) return s.cash < 150 ? '' : 'Tap the glowing pitch by the town gate to open your first stall.'
  if (s.day === 0) return mine.length < 2 ? `Your first stall is open. ${s.cash} coins are left. Open another, or press Run a week.` : 'Now press Run a week and watch who stops where.'
  if (weekOf(s) < 6 && !taught.stall) return 'Tap your own stall to see who buys there, and to change its prices or size.'
  if (weekOf(s) < 8 && !taught.almanac) return 'Fairs, fashion and weather are known ahead. Open the Almanac and plan for them.'
  return ''
}
const nearSpot = spot => spot === undefined ? [] : PITCHES.filter(p => Math.abs(p.x - SPOTS[spot].x) + Math.abs(p.y - SPOTS[spot].y) < 4).map(p => p.id)

function panel() {
  if (running) return `<div class="head"><h3>${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][s.day % 7]}</h3><p>${screens.where(s)}</p></div><div class="say"><p>${trade(s).filter(r => r.owner === 'you').map(r => `${TRADES[shopAt(s, r.pitch).trade].short}: <b>${r.customers}</b>`).join(', ') || 'Your pitches are empty'}${yours(s).length ? ' customers today.' : '.'}</p></div>`
  if (at.choice) {
    const c = at.choice, refused = whyNot(s, c)
    return screens.card(s, c, { refused, change: weekChange(c) })
  }
  if (at.report && s.report) return screens.report(s, idea)
  if (at.builds) return screens.builds(s)
  if (at.house !== undefined) return screens.house(s, at.house)
  if (at.gate) return screens.gate(s, at.gate === 'river')
  if (at.spot !== undefined) return spotOf(s, at.spot) ? screens.built(s, at.spot) : screens.builds(s, at.spot)
  if (at.pitch !== undefined) {
    if (shopAt(s, at.pitch)) return screens.stall(s, at.pitch)
    const now = reachable(s, at.pitch) ? Object.fromEntries(Object.keys(TRADES).map(id => [id, weekChange({ type: 'open', args: { pitch: at.pitch, trade: id } })])) : {}
    return screens.empty(s, at.pitch, now, !yours(s).length)
  }
  return screens.home(s, { tip: said || lesson(), idea })
}
function render() {
  if (screen !== 'market') return
  ui.patch($('ledger'), screens.ledger(s))
  ui.patch($('panel'), panel())
  ui.patch($('aside'), screens.aside(s))
  const who = s.event && EVENTS.find(e => e.id === s.event.id).who
  ui.patch($('clock'), screens.clock(s, { running, left: game.backlog, speed: settings.speed, wait: s.event && `Answer ${{ inspector: 'the inspector', landlady: 'your landlady', musician: 'the musician', merchant: 'Corvin', fishwife: 'Marta', sly: 'Fenwick' }[who]}` }))
  for (const { button, name } of places) { const text = name(); if (button.getAttribute('aria-label') !== text) button.setAttribute('aria-label', text) }
}

// ---- Frames ----
const DAY = [0, 1000, 480, 200]
function renderFrame(now) {
  if (screen !== 'market') return
  if (running && game.backlog && (calm.matches || now - since >= DAY[settings.speed])) {
    // With reduced motion a booked week is paid off at once.
    do pass(); while (calm.matches && running && game.backlog)
    render()
    if (screen !== 'market') return
  }
  const c = at.choice
  street.draw(now, s, {
    pitch: at.pitch, spot: c?.args.spot ?? at.spot, house: at.house, busy: !!running, hour: running ? Math.min(1, (now - since) / DAY[settings.speed]) : 0.4,
    ghost: c?.type === 'open' ? c.args.trade : null, near: nearSpot(c?.args.spot ?? at.spot), pulse: !yours(s).length && !s.day ? 0 : null,
  })
}
function menu() { ui.patch($('menu'), screens.menu(settings, keyLine())) }

/** One action from a key or a pad button. False leaves it to the browser. */
function onAction(name, event) {
  if ($('pick').open) return name === 'cancel' ? $('pick').close() : false
  if (event?.repeat) return
  if (name === 'pause') {
    if (event?.code === 'Escape') return false // ui.mountScene does that itself.
    if (game.paused) return event ? scene.resume() : false // It goes on with Start by itself.
    return scene.pause()
  }
  if (game.paused) return name === 'cancel' ? scene.resume() : false
  if (screen !== 'market') return false
  if (name === 'time') doing[running ? 'hold' : s.event ? 'answer' : game.backlog ? 'goon' : 'week']({})
  else if (name === 'cancel') doing[at.choice ? 'back' : 'leave']({})
  else doing[{ day: 'day', until: 'until', faster: 'speed', builds: 'builds', journal: 'almanac', rivals: 'rivals' }[name]]({})
}
input.listen(buttons, { go: onAction, menu: () => document.querySelector('dialog[open]') ?? ($('paused').hidden ? $('app') : $('paused')) })
calm.addEventListener('change', () => street.still(calm.matches))
street.still(calm.matches)

// Null unless the page was opened with ?log or ?debug.
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version })
function mount(next) {
  scene?.dispose()
  game = next
  game.resume()
  s = game.view()
  running = ''
  leave()
  street.clear()
  idea = s.phase === 'play' ? suggest(s) : null
  recorder?.attach(game)
  scene = ui.mountScene(game, { pause: $('pause'), overlay: $('paused'), resume: $('resume') }, {
    renderFrame,
    release() {},
    suspend(paused) { sound.suspend(paused); if (paused) menu(); else since = performance.now() },
    checkpoint: save,
    dirty: () => dirty,
  }, { autoResume: true })
}
mount(runtime.createRuntime(manifest, market, saved?.seed ?? 1, saved ?? undefined))
show('title')
if (recorder) { const host = document.createElement('div'); $('menu').after(host); debug.recorderPanel(recorder, host) }
artReady.then(() => render())
buttons.onChange(menu)
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: async () => { await save(); return !!(!dirty || !slot || blocked || refused) } }).catch(() => label('No offline copy in this browser'))
// For the browser tests and the console.
window.cobbleRow = { view: () => game.view(), backlog: () => game.backlog, screen: () => screen, running: () => !!running, folk: () => street.folk }
