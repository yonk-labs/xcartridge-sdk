import { enableReviews } from './reviews.js'
// The shell: saves, input, sound and the live game's clock. Rules live in rules.js, screens in screens.js.
import { checkpoints } from './checkpoints.js'
import { debug, input, release, runtime, storage, ui } from './sdk.js'
import { league, why, myGame, sweetener, clubOf, find, table, clubName, tradeAssets } from './rules.js'
import * as Screens from './screens.js'
import { drawCourt, reveal } from './court.js'
import { sounds } from './sound.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')
let recorder = debug.createRecorder({ id: manifest.id, build: manifest.version }) // null unless opened with ?log or ?debug

// ---- Settings: small things that belong to the device, not to the career ----
const settings = { sound: true, speed: 'Normal' }
try { Object.assign(settings, JSON.parse(localStorage.getItem(manifest.id + '/settings'))) } catch { /* blocked or empty */ }
const keepSettings = () => { try { localStorage.setItem(manifest.id + '/settings', JSON.stringify(settings)) } catch { /* this visit only */ } }
const sound = sounds(settings.sound)
// A career has the id of the game, and so do the player's changes to the controls.
const buttons = input.createBindings({ id: manifest.id, actions: ['cancel', 'pause'], labels: { cancel: 'Back' } })
input.touchStyle(buttons); void buttons.learnKeyboard()
document.addEventListener('pointerup', () => sound.unlock(), true)
document.addEventListener('keydown', () => sound.unlock(), true)

// ---- Saves ----
// Version 1 was a small demo with nothing to bring back.
const readable = snapshot => { try { if (snapshot.saveVersion < 2) return false; runtime.createRuntime(manifest, league, 1, snapshot); return true } catch { return false } }
let slot = null, saved = null, refused = null, revision = 0, note = '', blocked = false
try {
  slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 4, every: 12 })
  const found = await storage.loadOrRepair(slot, readable)
  saved = found.snapshot
  revision = saved?.revision ?? 0
  if (found.damaged) note = saved ? 'Your save was damaged. This is an earlier one.' : 'Your save was damaged. Please start again.'
  else if (saved?.saveVersion < 2) { saved = null; note = 'This is a new, bigger Harbor League. Start a new career.' }
  else if (saved && !readable(saved)) {
    // The record is whole but these rules refuse it. That can be this build's fault, so nothing is replaced
    // until the player asks, and even then the old save stays in slot.archived().
    refused = { earlier: (await slot.older()).find(readable) ?? null }
    saved = null
    note = 'This save cannot be opened. It is still here. Nothing was erased.'
  }
} catch { slot = null; note = 'This browser does not keep saves. You can still play.' }

async function replaceSave(snapshot) {
  try {
    if (await slot.recover(await slot.exportRaw(), { ...snapshot, revision: revision + 1 }) === 'ok') return location.reload()
    note = 'Another tab changed this save. Reload and try again.'
  } catch { note = 'That did not work. Reload and try again.' }
  draw()
}

let game = null, scene = null, s = null, unsaved = 0
const status = text => { const el = $('save'); if (el) el.textContent = text; $('where').textContent = text }
const saves = storage.createSaveQueue({
  slot,
  snapshot: () => ({ ...(game ? game.snapshot(revision + 1) : saved), revision: revision + 1, savedAt: Date.now() }),
  saved(snapshot) { revision = snapshot.revision; saved = snapshot; status('Saved') },
  conflict() {
    blocked = true
    scene?.pause()
    status('Another tab is playing this career. Reload to go on.')
  },
  error(error) { recorder?.error(error); status('Could not save') },
})
function save() {
  if (!slot) status('Not saved')
  unsaved = 0
  return saves.save()
}

// ---- What is on screen now. None of it is part of the career. ----
const fresh = () => ({ tab: 'club', pick: 'gulls', start: null, moves: 'trade', trade: { club: null, give: [], get: [] }, sheet: null, planned: false, report: false, box: 'us', live: null })
let v = fresh(), confirming = false, where = ''
const replacing = ui.askFirst()

function toast(text) {
  $('toast').textContent = text
  $('toast').classList.add('on')
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => $('toast').classList.remove('on'), 2600)
}

function act(type, args = null) {
  if (blocked) { toast('Reload the page to go on.'); return false }
  if (!game || game.paused) return false
  const reason = why(s, { type, args })
  if (reason) { toast(reason); return false }
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args })
  if (!game.step()) return false
  s = game.view()
  // A live game saves now and then and at every stop. After a crash the same trips play out again.
  if (type !== 'play' || !s.live || s.live.halt || ++unsaved >= 6) save()
  return true
}

function body() {
  if (s.phase === 'choose') return Screens.chooseClub(s, v)
  if (v.report) return Screens.report(s, v)
  if (v.tab === 'squad') return Screens.squad(s, v)
  if (v.tab === 'moves') return Screens.moves(s, v)
  if (v.tab === 'league') return Screens.league(s)
  if (v.tab === 'history') return Screens.history(s)
  return { review: Screens.review, contracts: Screens.contracts, draft: Screens.draft, market: Screens.summerMarket, over: Screens.over }[s.phase]?.(s) ?? Screens.club(s, v)
}
function sheetHtml() {
  const name = v.sheet
  if (name === 'help') return Screens.help()
  if (name === 'ahead') return Screens.aheadSheet(s)
  if (name === 'training') return Screens.trainingSheet(s)
  return ['attack', 'defense', 'rotation'].includes(name) ? Screens.planSheet(s, name) : Screens.playerSheet(s, name.player)
}
function draw() {
  $('title').hidden = !!game
  $('app').hidden = !game
  if (!game) {
    ui.patch($('menu'), refused ? Screens.refused(!!refused.earlier) : Screens.title(saved && !confirming ? describe(saved.state) : '', confirming, settings.sound, !!slot && !blocked))
    $('title').querySelector('p').textContent = note || 'Run a basketball club. Pick the five, call the plays, build a champion.'
  } else {
    const bare = s.phase === 'choose' || s.phase === 'over' || !!v.live || v.report
    // Players or picks that left the club cannot stay in a half made offer.
    if (s.club) {
      const activeRival = v.trade.club ?? Object.keys(s.league.teams).find(c => c !== s.club)
      const ownAssets = new Set(tradeAssets(s, s.club))
      const rivalAssets = new Set(activeRival ? tradeAssets(s, activeRival) : [])
      v.trade.give = v.trade.give.filter(k => ownAssets.has(k))
      v.trade.get = v.trade.get.filter(k => rivalAssets.has(k))
    }
    if (v.start && !find(s, v.start)) v.start = null
    ui.patch($('top'), Screens.top(s))
    $('app').classList.toggle('bare', bare)
    $('tabs').hidden = bare
    if (!bare) ui.patch($('tabs'), Screens.tabs(s, v.tab))
    ui.patch($('main'), v.live ? Screens.live(s, s.live ?? s.report, v.live) : body())
    status(!slot ? 'Not saved' : blocked ? 'Reload to go on' : $('where').textContent)
    const now = v.live ? 'game' : v.report ? 'report' : s.phase === 'season' || s.phase === 'playoffs' ? v.tab : s.phase + '-' + v.tab + (s.phase === 'draft' && s.draft.open ? s.draft.at : '')
    if (now !== where) {
      where = now
      $('main').scrollTop = 0
      recorder?.scene(now, { year: s.league.year, round: s.round })
    }
  }
  const sheet = $('sheet')
  if (v.sheet) { ui.patch(sheet, sheetHtml()); if (!sheet.open) { sheet.showModal(); sheet.scrollTop = 0 } } else if (sheet.open) sheet.close()
}
function describe(state) {
  if (!state.club) return 'Choose your club'
  if (state.live) return state.live.sides.map(x => clubName(x.club) + ' ' + x.score).join(', ')
  return clubName(state.club) + ' ' + state.league.year + (state.phase === 'season' ? ', round ' + (state.round + 1) : state.phase === 'playoffs' ? ', playoffs' : ', summer')
}

// ---- The live game. The rules play a trip at a time. This part shows it and keeps the pace. ----
const isTrip = e => e.who !== undefined
function openLive() {
  const log = s.live.log, last = log.findLast(isTrip) ?? null
  v.live = { at: log.length, known: log.length, event: null, shown: last, before: last, score: s.live.sides.map(x => x.score), start: 0, told: true, hold: false, panel: null, speed: settings.speed }
}
function pace(e) { return (isTrip(e) ? 1350 : 800) * (settings.speed === 'Fast' ? 0.32 : 1) }
function catchUp() {
  const l = v.live, m = s.live ?? s.report
  Object.assign(l, { at: m.log.length, known: m.log.length, event: null, shown: m.log.findLast(isTrip) ?? null, score: m.sides.map(x => x.score) })
  l.before = l.shown
}
function noises(e, m) {
  if (e.kind === 'timeout') return sound.play('whistle')
  if (!isTrip(e)) return
  if (e.kind === 'lost') return sound.play(e.steal ? 'bounce' : 'whistle', 0.5)
  sound.play(e.pts ? 'swish' : 'clank', 0.5)
  if (e.pts && e.team === 0) sound.play('crowd', e.pts === 3 ? 0.7 : 0.35)
  if (!e.left) sound.play('buzzer', 0.4)
}
function renderFrame(now) {
  const l = v.live
  if (!l) return
  const m = s.live ?? s.report, canvas = document.querySelector('.court canvas')
  if (!canvas) return
  if (!l.event) {
    if (l.at < m.log.length) {
      l.event = m.log[l.at++]; l.start = now; l.told = false
      if (isTrip(l.event)) { l.before = l.shown; l.shown = l.event; if (settings.speed !== 'Fast') sound.play('bounce', 0.35) }
    } else if (m.over) {
      if (!l.end) { l.end = now + 1100; sound.play(m.sides.find(x => x.club === s.club).score === Math.max(...m.sides.map(x => x.score)) ? 'cheer' : 'whistle') }
      if (now >= l.end) { v.live = null; v.report = true; v.box = 'us'; return draw() }
    } else if (m.halt || l.hold) {
      const panel = m.halt ?? l.hold
      if (l.panel !== panel) { l.panel = panel; if (panel === 'break') sound.play('whistle'); draw() }
    } else act('play')
  }
  const e = l.event
  let t = 1
  if (e) {
    t = Math.min(1, (now - l.start) / pace(e))
    if (!l.told && t >= (isTrip(e) ? reveal(e) : 0)) {
      l.told = true
      l.known = l.at
      l.score = e.score
      noises(e, m)
      draw()
    }
    if (t >= 1) l.event = null
  }
  drawCourt(canvas.getContext('2d'), m, l.shown, l.before, e && isTrip(e) ? t : 1, s.club, calm.matches)
}

// ---- Taps ----
const actions = {
  new() { if (saved && !game) { confirming = true; replacing.clear(); replacing.tap('new') } else { if (game) stop(); start(null) } },
  fresh() { if (!replacing.tap('new')) return; confirming = false; start(null) },
  keep() { confirming = false },
  startAgain() { replaceSave(runtime.createRuntime(manifest, league, crypto.getRandomValues(new Uint32Array(1))[0]).snapshot(1)) },
  earlier() { replaceSave(refused.earlier) },
  checkpoints() {
    void checkpoints({ slot, saves, revision, usable: readable, describe: state => 'Season ' + state.league.year + ' · ' + describe(state) })
  },
  resume() { start(saved) },
  help() { v.sheet = 'help' },
  sound() { flipSound() },
  pick(id) { v.pick = id },
  tab(id) { v.tab = id; v.start = null },
  sheet(name) { v.sheet = name; if (name !== 'ahead' && name !== 'training') v.planned = true },
  // A player opened from the training list closes back to that list.
  close() { v.sheet = v.sheet?.from ?? null },
  player(id) { v.sheet = { player: id, from: v.sheet === 'training' ? 'training' : null } },
  plan(plan) { act('plan', plan) },
  start(id) { v.start = id },
  swap(pair) { if (act('swap', pair)) toast(find(s, pair[1]).name + ' starts.'); v.start = null },
  seg(id) { v.moves = id },
  rival(id) { v.trade = { club: id, give: v.trade.give, get: [] } },
  toggle([side, key]) {
    if (side === 'get') v.trade.club ??= (clubOf(s, key) && clubOf(s, key) !== s.club ? clubOf(s, key) : Object.keys(s.league.teams).find(c => c !== s.club))
    const list = v.trade[side]
    v.trade[side] = list.includes(key) ? list.filter(k => k !== key) : [...list, key]
  },
  sweeten() {
    const { get } = v.trade
    const rival = v.trade.club ?? (clubOf(s, get[0]) !== s.club ? clubOf(s, get[0]) : null) ?? Object.keys(s.league.teams).find(c => c !== s.club)
    const better = rival ? sweetener(s, rival, get) : null
    if (better) { v.trade.give = better; toast('They would say yes to ' + better.map(k => k.startsWith('pick:') ? 'a pick' : find(s, k).name).join(' and ') + '.') } else toast('Nothing you have changes their mind. Ask for someone else.')
  },
  box(id) { v.box = id },
  done() { v.report = false; v.tab = 'club' },
  quick() { if (act('tip') && act('finish')) { v.report = true; v.box = 'us' } },
  timeout() { if (act('timeout')) v.live.hold = 'timeout' },
  // Changes wait for the end of the trip, then the game stands still while you choose.
  subs(id) { v.live.subs = true; v.live.out = id; v.live.hold ||= 'subs' },
  out(id) { v.live.out = v.live.out === id ? null : id },
  sub(id) {
    const { out } = v.live
    if (!act('sub', { out, on: id })) return
    v.live.out = null
    catchUp()
    recorder?.event('sub', { quarter: s.live.quarter + 1 })
  },
  handBack() { act('handBack') },
  subsDone() { v.live.subs = false; v.live.out = null; if (v.live.panel === 'subs') { v.live.hold = false; v.live.panel = null } else if (v.live.hold === 'subs') v.live.hold = false },
  finish() { if (act('finish')) { v.live = null; v.report = true; v.box = 'us'; sound.play('buzzer', 0.4) } },
  speed() { settings.speed = settings.speed === 'Fast' ? 'Normal' : 'Fast'; v.live.speed = settings.speed; keepSettings() },
  skip() { if (act('skip')) { catchUp(); sound.play('buzzer', 0.4) } },
  coach(plan) { if (act('coach', plan)) catchUp() },
  goon() { if (v.live.panel === 'break') act('go'); v.live.hold = false; v.live.panel = null },
  shot(choice) { if (act('shot', choice)) v.live.panel = null },
  do([type, args]) {
    const before = s.club && table(s).find(r => r.id === s.club), phase = s.phase
    if (!act(type, args)) return
    if (type === 'tip') { openLive(); sound.play('whistle') }
    if (type === 'club') v.tab = 'club'
    if (type === 'sim') {
      v.sheet = null
      const after = table(s).find(r => r.id === s.club), games = after.played - before.played
      if (games) toast('You won ' + (after.wins - before.wins) + ' of ' + games + (games === 1 ? ' game.' : ' games.'))
    }
    if (type === 'release') { v.sheet = null; toast(s.news[0].text) }
    if (type === 'trade' || (type === 'answer' && args)) { v.trade = { club: v.trade.club, give: [], get: [] }; toast('Trade done.') }
    if (type === 'sign' || type === 'extend') toast('Signed.')
    if (type === 'draft') toast('Welcome to the club.')
    if (type === 'sign') return
    if (phase !== s.phase) { v.tab = 'club'; recorder?.event(s.phase, { year: s.league.year, trust: s.trust }) }
  },
}
document.addEventListener('click', e => {
  const button = e.target.closest?.('[data-act]')
  if (!button) { if (e.target === $('sheet')) { v.sheet = null; draw() } return }
  sound.play('tap', 0.4)
  actions[button.dataset.act](JSON.parse(button.dataset.arg))
  draw()
  // A button that went away must not take the keyboard with it.
  if (document.activeElement === document.body && game) $('main').focus({ preventScroll: true })
})
$('sheet').addEventListener('close', () => { if (v.sheet) { v.sheet = null; draw() } })

function flipSound() {
  settings.sound = !settings.sound
  sound.set(settings.sound)
  keepSettings()
  $('sound').textContent = settings.sound ? 'Sound: on' : 'Sound: off'
}
$('sound').textContent = settings.sound ? 'Sound: on' : 'Sound: off'
$('sound').onclick = flipSound
$('help').onclick = () => { v.sheet = 'help'; draw() }
$('controls').onclick = () => { void input.openControls(buttons) }
// B on a pad asks the window to close, which a script has to do itself.
$('sheet').addEventListener('cancel', () => $('sheet').close())
/** One action from a key or a pad button. False leaves it to the browser. */
function onAction(name, event) {
  if (!game || event?.repeat) return false
  if (name === 'pause') {
    if (event?.code === 'Escape' || v.sheet) return false // ui.mountScene does Escape itself.
    if (game.paused) return event ? scene.resume() : false // It goes on with Start by itself.
    return scene.pause()
  }
  if (v.sheet) v.sheet = v.sheet.from ?? null
  else if (game.paused) return scene.resume()
  else if (v.start) v.start = null
  else return false
  draw()
}
input.listen(buttons, { go: onAction, menu: () => $('sheet').open ? $('sheet') : !$('paused').hidden ? $('paused') : game ? $('app') : $('title') })
$('leave').onclick = async () => {
  if (!game || $('leave').disabled) return
  $('leave').disabled = true
  try { await save() } finally { $('leave').disabled = false }
  if (!game) return
  // A failed or blocked write must not cost the career while the page is open.
  if (!blocked) try { saved = game.snapshot(revision) } catch (error) { recorder?.error(error) }
  stop()
  draw()
}

// ---- Starting and leaving a career ----
function start(snapshot) {
  const seed = snapshot?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]
  v = fresh()
  note = ''
  game = runtime.createRuntime(manifest, league, seed, snapshot ?? undefined)
  if (game.paused) game.resume()
  s = game.view()
  if (s.live) openLive()
  recorder?.attach(game)
  draw()
  scene = ui.mountScene(game, { pause: $('pause'), overlay: $('paused'), resume: $('resume') }, {
    renderFrame,
    release() {},
    suspend(paused) { $('app').inert = paused; sound.hush(paused); if (paused && v.live && unsaved) save() },
    checkpoint: () => unsaved ? save() : saves.flush(),
    dirty: () => saves.dirty || unsaved > 0,
  }, { autoResume: () => !v.live }) // the live game has a clock, so it waits for a tap
  if (!snapshot) save()
}
function stop() {
  scene?.dispose()
  scene = game = null
  $('paused').hidden = true
  $('app').inert = false
  where = ''
  v = fresh()
}

if (recorder) debug.recorderPanel(recorder)
draw()
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => !game, save: () => !slot || blocked || !!refused || saves.flush() }).catch(() => {})
// For the browser tests and the console.
window.harborLeague = { view: () => s, screen: () => where, live: () => v.live, today: () => myGame(s), saved: () => !saves.dirty && !unsaved }

enableReviews(manifest, () => game, () => recorder, next => { recorder = next })
