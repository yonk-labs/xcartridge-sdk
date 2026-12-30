// The screen. rules.js decides what a swap does and levels.js holds the levels.
import { debug, input, match3, release, runtime, storage, ui } from './sdk.js'
import { MATERIALS, deal, apply, won, hint, legal } from './rules.js'
import levels from './levels.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const buttons = input.createBindings({ id: manifest.id, actions: ['cancel', 'pause'], labels: { cancel: 'Put the tile back' } })
input.touchStyle(buttons); void buttons.learnKeyboard()

const ART = {
  leaf: '<path d="M6 34C6 14 20 6 35 5c1 17-8 30-26 29z" fill="#6fbf4a"/><path d="M8 33C16 24 22 18 30 11" stroke="#2f6b25" stroke-width="3" fill="none"/>',
  berry: '<circle cx="13" cy="26" r="9" fill="#d5355a"/><circle cx="27" cy="26" r="9" fill="#e4486b"/><circle cx="20" cy="15" r="9" fill="#c22a50"/><path d="M20 8q3-6 10-5" stroke="#3f7d32" stroke-width="3" fill="none"/>',
  sun: '<path d="M20 2l4 10 10-4-4 10 8 4-9 4 4 10-10-4-3 10-4-10-10 4 4-10-8-4 9-4-4-10 10 4z" fill="#ffc93c"/><circle cx="20" cy="21" r="6" fill="#e8781f"/>',
  dew: '<path d="M20 3c8 12 13 17 13 24a13 11 0 0 1-26 0c0-7 5-12 13-24z" fill="#5cc3ee"/><circle cx="15" cy="27" r="3" fill="#fff"/>',
  bloom: '<g fill="#c79bf2"><circle cx="20" cy="10" r="8"/><circle cx="30" cy="18" r="8"/><circle cx="26" cy="30" r="8"/><circle cx="14" cy="30" r="8"/><circle cx="10" cy="18" r="8"/></g><circle cx="20" cy="21" r="6" fill="#fff1a8"/>',
  ice: '<rect x="3" y="3" width="34" height="34" rx="6" fill="#d4f2fb"/><path d="M8 14l8-8M8 26L28 7M20 33l13-13" stroke="#7fc4dc" stroke-width="3"/>',
  pot: '<path d="M9 17h22l-4 20H13z" fill="#d9773f"/><rect x="6" y="12" width="28" height="7" rx="2" fill="#ee965b"/><path d="M20 12V4m0 4q-7-7-9-1 3 6 9 3m0-3q7-7 9-1-3 6-9 3" fill="#8fd166" stroke="#8fd166" stroke-width="2"/>',
  special: '<path d="M20 3l5 11 12 2-9 8 3 13-11-7-11 7 3-13-9-8 12-2z" fill="#ffd45e" stroke="#8a5a00" stroke-width="2"/>',
}
const icon = key => '<svg viewBox="0 0 40 40" aria-hidden="true">' + ART[key] + '</svg>'
const MARKS = { 'line-h': '↔', 'line-v': '↕', blast: '✸', wild: '★', seek: '➶' }
const kindName = t => t.kind === match3.CRATE ? 'ice' : t.kind === match3.CARGO ? 'pot' : MATERIALS[t.kind]

// State is plain data, so it saves and restores as it is.
const start = (s, index) => Object.assign(s, { level: index, play: deal(levels[index]), history: [] })
const garden = {
  init: () => start({ cleared: 0 }, 0),
  legal(s, { type, args }) {
    if (type === 'retry') return true
    if (type === 'open') return Number.isInteger(args) && !!levels[args] && args <= s.cleared
    return type === 'swap' && !won(levels[s.level], s.play) && !!apply(levels[s.level], s.play, args)
  },
  step(s, [{ type, args }]) {
    if (type === 'retry') return start(s, s.level)
    if (type === 'open') return start(s, args)
    s.play = apply(levels[s.level], s.play, args)
    s.history.push(args)
    if (won(levels[s.level], s.play)) s.cleared = Math.max(s.cleared, s.level + 1)
    return s
  },
  project: s => s,
  encode: s => s,
  decode(raw) {
    const s = raw
    if (!s || !levels[s.level] || !s.play?.board?.cells || !Array.isArray(s.history) || !Number.isInteger(s.cleared))
      throw Error('Unreadable garden save')
    return structuredClone(s)
  },
}

let slot = null, revision = 0, saved = null, damaged = false, blocked = false, writing = false, dirty = false, game = null
try {
  slot = await storage.openSlot(manifest.id)
  ;({ snapshot: saved, damaged } = await storage.loadOrRepair(slot, old => !!runtime.createRuntime(manifest, garden, 1, old))) // An older copy only counts when these rules can open it.
  revision = saved?.revision ?? 0
  try { game = runtime.createRuntime(manifest, garden, 1, saved ?? undefined) } catch (error) {
    if (!saved || !confirm('This save cannot be opened. Start again? The old one is kept.')) throw error
    game = runtime.createRuntime(manifest, garden, 1)
    revision = await storage.startOver(slot, game, revision)
  }
} catch { slot = game = null }
const label = () => { $('save').textContent = slot ? 'Saved · ' + revision : 'Session only' }
label()
if (damaged) $('save').textContent = 'Save was damaged · started again'
game ??= runtime.createRuntime(manifest, garden, 1)
// Null unless the page was opened with ?log or ?debug.
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version })
if (recorder) { recorder.attach(game); debug.recorderPanel(recorder) }

async function save() {
  dirty = true
  if (writing || !slot || blocked) return
  writing = true
  try {
    while (dirty) {
      dirty = false
      if (await slot.commit(game.snapshot(revision + 1), revision) !== 'ok') {
        blocked = true
        scene.pause()
        $('save').textContent = 'Stale tab · reload'
        return
      }
      revision++
      label()
    }
  } catch (error) { dirty = true; recorder?.error(error); $('save').textContent = 'Could not save' }
  finally { writing = false }
}

let picked = null, hinted = [], cells = [], columns = 0, shown = [], scene

function act(type, args) {
  if (blocked) return false
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args })
  if (!game.step()) return false
  picked = null
  hinted = []
  if (type !== 'swap') shown = []
  draw()
  save()
  return true
}

function pick(i) {
  if (picked === null) { picked = i; return draw() }
  const from = picked
  if (from !== i && match3.adjacent(game.view().play.board, from, i)) {
    if (act('swap', [from, i])) return
    picked = null
    draw()
    $('status').textContent = 'That swap matches nothing.'
    return
  }
  picked = from === i ? null : i
  draw()
}

// Levels differ in size, so the cell buttons are rebuilt when the size changes.
let tiles = null
function build(board) {
  const size = board.w + 'x' + board.h
  if (columns === size) return
  columns = size
  tiles?.dispose()
  tiles = ui.tileButtons($('board'), board.w, board.h, pick)
  cells = tiles.cells
  shown = []
}

// One tab stop for the whole bed. Arrows move inside it and skip holes. A pad's cross only reaches tab stops, so with one every tile is a stop.
let cursor = 0
function focusable(i) {
  cursor = i
  cells.forEach((el, n) => { el.tabIndex = n === i || input.connectedPad() ? 0 : -1 })
}
$('board').addEventListener('keydown', e => {
  const { w, h } = game.view().play.board
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
  if (!step) return
  e.preventDefault()
  let x = cursor % w, y = Math.floor(cursor / w)
  do { x += step[0]; y += step[1] } while (x >= 0 && x < w && y >= 0 && y < h && cells[y * w + x].classList.contains('hole'))
  if (x < 0 || x >= w || y < 0 || y >= h) return
  focusable(y * w + x)
  cells[cursor].focus()
})

function draw() {
  const s = game.view(), level = levels[s.level], { board } = s.play
  const done = won(level, s.play), out = !done && !s.play.moves
  build(board)
  $('where').textContent = 'Level ' + (s.level + 1) + ' of ' + levels.length
  $('name').textContent = level.name
  $('moves').firstElementChild.textContent = s.play.moves
  $('order').replaceChildren(...Object.entries(level.goals).map(([key, need]) => {
    const item = document.createElement('li'), have = Math.min(need, s.play.got[key] ?? 0)
    item.innerHTML = icon(key)
    item.append(have + ' / ' + need + ' ' + key)
    item.classList.toggle('done', have >= need)
    return item
  }))
  const dealt = !shown.length // A new bed appears at once. Only tiles that change drop in.
  board.cells.forEach((t, i) => {
    const el = cells[i], name = t.kind === match3.WALL ? null : kindName(t)
    const key = t.id + '/' + t.special
    if (shown[i] !== key) {
      el.innerHTML = name ? icon(name) : ''
      el.classList.remove('new')
      if (!dealt) { void el.offsetWidth; el.classList.add('new') }
      shown[i] = key
    }
    el.classList.toggle('hole', !name)
    el.classList.toggle('special', !!t.special)
    el.dataset.mark = MARKS[t.special] ?? ''
    el.classList.toggle('picked', picked === i)
    el.classList.toggle('hinted', hinted.includes(i))
    el.disabled = !name || done || out
    el.setAttribute('aria-pressed', String(picked === i))
    el.setAttribute('aria-label', (name ?? 'hole') + (t.special ? ' ' + t.special : '') + ', row ' + (Math.floor(i / board.w) + 1) + ', column ' + (i % board.w + 1))
  })
  focusable(board.cells[cursor]?.kind === match3.WALL || cursor >= board.cells.length ? board.cells.findIndex(t => t.kind !== match3.WALL) : cursor)
  const message = done ? 'Order filled with ' + s.play.moves + ' swaps to spare.' + (s.level + 1 === levels.length ? ' The glasshouse is in bloom. You win!' : '')
    : out ? 'Out of swaps. Retry the level. The same bed is dealt again.'
    : s.history.length ? 'Swap two neighbors. ' + legal(s.play).length + ' swaps work now.'
    : 'Fill the order. Pick a tile, then a neighbor.'
  if ($('status').textContent !== message) $('status').textContent = message
  $('hint').disabled = done || out
  $('next').hidden = !done || s.level + 1 === levels.length
  $('map').replaceChildren(...levels.map((l, i) => {
    const item = document.createElement('li'), button = document.createElement('button')
    button.type = 'button'
    button.dataset.level = i
    button.textContent = (i + 1) + '. ' + l.name + (i < s.cleared ? ' ✓' : '')
    button.disabled = i > s.cleared
    button.setAttribute('aria-current', String(i === s.level))
    button.onclick = () => { showMap(false); act('open', i) }
    item.append(button)
    return item
  }))
}

function showMap(open) {
  $('map').hidden = !open
  $('levels').setAttribute('aria-expanded', String(open))
}

$('hint').onclick = () => {
  const s = game.view()
  hinted = hint(levels[s.level], s.play, s.history) ?? []
  picked = null
  draw()
  $('status').textContent = 'Try the two dashed tiles.'
}
$('retry').onclick = () => act('retry', null)
$('next').onclick = () => act('open', game.view().level + 1)
$('levels').onclick = () => showMap($('map').hidden)
$('controls').onclick = () => { void input.openControls(buttons) }
/** One action from a key or a pad button. False leaves it to the browser. A pad also walks the tiles and buttons and presses them. */
function onAction(name, event) {
  if (event?.repeat) return false
  if (name === 'pause') {
    if (event?.code === 'Escape') return false // ui.mountScene does that itself.
    if (game.paused) return event ? scene.resume() : false // It goes on with Start by itself.
    return scene.pause()
  }
  if (game.paused) return scene.resume()
  if (!$('map').hidden) return showMap(false)
  if (picked === null) return false
  picked = null
  draw()
}
input.listen(buttons, { go: onAction, menu: () => $('paused').hidden ? document.querySelector('main') : $('paused') })

// No clock here, so returning to the tab carries straight on (autoResume).
scene = ui.mountScene(game, { pause: $('pause'), overlay: $('paused'), resume: $('resume') }, {
  renderFrame() {},
  release() { picked = null },
  suspend(paused) { for (const el of [$('board'), document.querySelector('nav'), $('map')]) el.inert = paused },
  checkpoint: save,
  dirty: () => dirty,
}, { autoResume: true })
draw()
addEventListener('gamepadconnected', draw)
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => true, save: async () => { await save(); return !dirty || !slot || blocked } }).catch(() => { $('save').textContent = 'Offline cache unavailable' })
// For the browser tests and the console.
window.glassGarden = { view: () => game.view() }
