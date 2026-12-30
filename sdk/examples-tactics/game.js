// The shell: saves, screens, taps and keys. Rules live in rules.js and battle.js, drawing in board.js.
import { debug, input, release, runtime, storage, ui } from './sdk.js'
import { CLASSES, FOES, PROPS, SKILLS } from './data.js'
import { MAPS, goalText } from './maps.js'
import { campaign } from './rules.js'
import { dangers, fed, fighters, inReach, isThing, lineFrom, living, near, pathTo, reach, ready, shelter, skillsOf, targets, unit, unitAt, victims, watchers } from './battle.js'
import { plan } from './foes.js'
import { artOf, artReady, createBoard } from './board.js'
import { createSound } from './sound.js'
import * as screens from './screens.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')
// Settings and past wins. A browser that blocks storage still plays.
const kept = (key, fallback) => { try { return { ...fallback, ...JSON.parse(localStorage.getItem(manifest.id + '/' + key)) } } catch { return fallback } }
const keep = (key, value) => { try { localStorage.setItem(manifest.id + '/' + key, JSON.stringify(value)) } catch { /* this visit only */ } }
const settings = kept('settings', { sound: true, fast: false }), won = kept('won', {})
const sound = createSound(settings.sound)
const buttons = input.createBindings({
  id: manifest.id, actions: ['nextUnit', 'undo', 'endTurn', 'cancel', 'pause'], more: { foes: { label: 'Show foes', keys: ['KeyF'], pad: [3] } },
  labels: { nextUnit: 'Next hero', pause: 'Menu' },
})
input.touchStyle(buttons); void buttons.learnKeyboard()
// The buttons that work now, for the How to play list.
const keyLine = () => input.connectedPad()
  ? `Gamepad: the cross or stick picks a tile or a button and ${buttons.nameOfPad(0)} presses it. ${buttons.text('{nextUnit} next hero, {foes} foes, {endTurn} end turn, {cancel} cancel, {pause} menu.', 'pad')}`
  : buttons.text('Keys: arrows look around, Enter picks, {nextUnit} next hero, 1 to 3 skills, {undo} undo, {foes} foes, {endTurn} end turn, {cancel} cancel, {pause} menu.')
// A finger going down may not start sound, only one coming up. Every tap tries, because a phone call can stop it.
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => sound.unlock(), { capture: true })

// ---- Saves. An older copy is kept every few commands, so a damaged save can go back. ----
let slot = null, revision = 0, saved = null, damaged = false, refused = false, blocked = false, writing = false, dirty = false
const usable = snapshot => snapshot.saveVersion <= manifest.saveVersion && !!campaign.decode(snapshot.state, snapshot.saveVersion)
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
        label('Another tab is playing this campaign. Reload to go on here.')
        document.body.classList.add('blocked')
        return
      }
      revision++
      label()
    }
  } catch (error) { dirty = true; recorder?.error(error); label('Could not save') }
  finally { writing = false }
}

// One player choice. Returns the events it caused, or null when the rules refuse it.
function command(type, args = null) {
  if (blocked || refused || game.paused || !campaign.legal(s, { type, args })) return null
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args })
  if (!game.step()) return null
  s = game.view()
  save()
  return s.events
}

// ---- Screens ----
const board = createBoard(document.querySelector('canvas'), $('cells'), tapTile)
let screen = 'title', at = null, note = damaged ? (saved ? 'Your save was damaged. You are back at an earlier point.' : 'Your save was damaged and could not be repaired.') : ''
function show(next) {
  const changed = screen !== next
  screen = next
  $('app').dataset.screen = next
  $('battle').hidden = next !== 'battle'
  $('page').hidden = next === 'battle'
  if (next === 'battle') openBattle()
  else ui.patch($('page'), next === 'title' ? screens.title(s, { won: Object.entries(won), sound: settings.sound, note, refused })
    : next === 'levels' ? screens.levels(s.phase !== 'new' && s.phase !== 'over') : screens[next](s))
  if (changed) { $('page').scrollTop = 0; recorder?.scene(next, s.b ? { map: s.b.map, round: s.b.round } : { battle: s.stage + 1 }) }
}
// The screen the saved state belongs to.
const current = () => s.phase === 'new' ? 'levels' : s.phase

const doing = {
  continue: () => show(current()),
  title: () => { $('pick').close(); if (!$('paused').hidden) scene.resume(); note = ''; show('title') },
  levels: () => show('levels'),
  // The refused save moves to slot.archived() and a new campaign takes its place.
  async renew() {
    try {
      await storage.startOver(slot, runtime.createRuntime(manifest, campaign, 1), revision)
      return location.reload()
    } catch (error) { recorder?.error(error) }
    note = 'Could not start again. Reload and retry.'
    show('title')
  },
  begin({ level }) {
    mount(runtime.createRuntime(manifest, campaign, Math.floor(Math.random() * 2 ** 31)))
    if (command('begin', { level })) show('battle')
  },
  sound() { settings.sound = !settings.sound; sound.set(settings.sound); keep('settings', settings); screen === 'title' ? show('title') : menu() },
  fast() { settings.fast = !settings.fast; keep('settings', settings); style(); menu() },
  next() {
    const from = s.phase
    if (!command('next')) return
    if (from === 'battle') recorder?.event(s.report.won ? 'won' : 'lost', { map: s.report.map, rounds: s.report.rounds, fell: s.report.fell.length })
    if (s.phase === 'over' && s.report.won) { won[s.level] = Math.max(won[s.level] ?? 0, s.medals); keep('won', won) }
    show(s.phase)
  },
  way: ({ to }) => { if (command('way', { to })) show('camp') },
  squad: ({ id }) => { if (command('squad', { id })) show('camp') },
  who: ({ item }) => dialog(screens.pickHero(s, item)),
  buy: ({ item, id }) => { if (command('buy', { item, id })) { sound.play('heal'); show('camp'); $('pick').close(); tell('Bought ' + item + '.') } },
  promote: ({ id }) => dialog(screens.pickPerk(s.heroes.find(h => h.id === id))),
  about: ({ id }) => dialog(screens.about(s.heroes.find(h => h.id === id))),
  perk: ({ id, perk }) => { if (command('promote', { id, perk })) { sound.play('won'); $('pick').close(); show('camp') } },
  close: () => $('pick').close(),
  controls: () => { void input.openControls(buttons) },
  deploy: () => { if (command('deploy')) { pointed(); last = []; show('battle') } },
  retreat() {
    if (!retreating.tap('retreat')) { at.leaving = true; return menu() }
    scene.resume()
    if (command('retreat')) { pointed(); show('battle') }
  },
  // Battle panel
  skill: ({ skill }) => pickSkill(skill),
  hero({ id }) { clear(); at.foe = null; at.foes = false; at.hero = id; render() },
  confirm, undo, end: endTurn, foes: () => { at.foes = !at.foes; at.foe = null; clear(); render() }, cancel: () => { clear(); render() }, leave: () => { at.hero = null; at.foe = null; clear(); render() },
}
document.addEventListener('click', e => {
  const button = e.target.closest?.('[data-do]')
  if (!button || button.disabled) return
  sound.play('tap')
  doing[button.dataset.do]({ ...button.dataset })
})
function dialog(html) { $('pick').innerHTML = html; if (!$('pick').open) $('pick').showModal() }
$('pick').addEventListener('click', e => { if (e.target === $('pick')) $('pick').close() })
// B on a pad asks the window to close, which a script has to do itself.
$('pick').addEventListener('cancel', () => $('pick').close())
function tell(text) { if ($('live').textContent !== text) $('live').textContent = text }

// ---- Battle ----
let last = [], since = 0
const retreating = ui.askFirst(), ending = ui.askFirst()
const clear = () => { ending.clear(); at.skill = null; at.to = null; at.sure = false; at.say = ''; since = performance.now() }
const pointed = () => { at = { hero: null, skill: null, to: null, foe: null, foes: false, sure: false, leaving: false } }
pointed()

function space() {
  const wide = innerWidth > innerHeight, panel = $('panel').parentElement
  const map = MAPS[s.b.map], across = wide ? map.on.length : map.on[0].length
  panel.classList.toggle('wide', wide)
  // The panel keeps a fixed share, so nothing the player selects can change the size of a tile.
  if (wide) board.layout(s.b, Math.min(innerWidth - (innerWidth > 1000 ? 380 : 270), across * 120), innerHeight, true)
  else board.layout(s.b, Math.min(innerWidth, across * 70), Math.max(300, innerHeight - 52 - (innerHeight < 720 ? 204 : 232)), false)
}
function openBattle() {
  space()
  render()
}
addEventListener('resize', () => { if (screen !== 'battle') return; board.cut(); space(); render(); board.draw(performance.now()) })

const heroNow = () => at.hero && s.b.units.find(u => u.id === at.hero && u.hp > 0)
const nameOf = u => CLASSES[u.kind]?.name ?? FOES[u.kind].name
const letter = c => 'ABCDEFGHIJ'[c % s.b.w] + (s.b.h - Math.floor(c / s.b.w))
const idle = () => fighters(s.b, 'hero').filter(u => u.actions > 0)

function tapTile(c) {
  if (screen !== 'battle' || game.paused) return
  // A tap during an animation finishes it. It does nothing else.
  if (board.busy) { board.cut(); return }
  if (s.b.result) return
  sound.play('tap')
  const u = heroNow(), t = unitAt(s.b, c)
  at.sure = false
  ending.clear()
  // The second tap on the same tile confirms, but not when it is the tail of a double tap.
  if (at.to === c) { if (performance.now() - since > 250) confirm(); return }
  if (at.skill && u) {
    if (aims(u, at.skill).includes(c)) { at.to = c; since = performance.now() } else { clear(); at.say = 'That is out of reach. Pick a gold tile.' }
    return render()
  }
  clear()
  at.foe = null
  if (t?.side === 'hero' && !isThing(t)) at.hero = t.id
  else if (u && t && !ready(u, 'strike') && targets(s.b, u, 'strike').includes(c)) { at.skill = 'strike'; at.to = c }
  else if (t) at.foe = t.id
  else if (u && u.actions && reach(s.b, u).stops.includes(c) && c !== u.cell) at.to = c
  else at.say = ground(c)
  render()
}
const aims = (u, skill) => targets(s.b, u, skill)

function ground(c) {
  const land = s.b.land[c], prop = s.b.props[c]
  if (prop) return { boulder: 'Boulder', crates: 'Crates', wall: 'Low wall', pine: 'Pine', arch: 'Stone arch' }[prop] + (PROPS[prop].tall ? '. High cover: 40% harder to hit from behind it. Blocks sight.' : '. Cover: 20% harder to hit from behind it.')
  return s.b.traps.includes(c) ? 'Your trap. It does 4 damage to the first foe here.' : { '^': 'High ground. +15% to hit from here, and foes below have 15% less.', ',': 'Rough ground. Takes 2 steps to enter.', '!': 'Fire. Nobody walks in, but a push costs 4 health.', '=': 'The road the cart follows.', E: 'The way out.' }[land] ?? 'Open ground.' + (heroNow() ? ' Out of reach this action.' : '')
}

function pickSkill(skill) {
  const u = heroNow()
  if (!u || board.busy || ready(u, skill)) return
  if (at.skill === skill) { clear(); return render() }
  clear()
  at.foe = null
  at.skill = skill
  if (SKILLS[skill].at === 'self') at.to = u.cell
  render()
}

async function act(type, args) {
  const events = command(type, args)
  if (!events) return
  clear()
  at.foe = null
  const ending = type === 'end', u = heroNow()
  // A hero with nothing left to do steps back, so the squad row shows who is next.
  if (ending || !u || (!u.actions && !skillsOf(u).some(k => !ready(u, k)))) at.hero = null
  last = story(events)
  if (type === 'use') at.say = last.join(' ')
  overlay({ quiet: true })
  // Your own moves are quick, so the panel waits. The foes' turn shows a Skip button.
  if (ending) panel(true)
  else $('panel').classList.add('busy')
  const done = await board.play(events, sound.play, ending)
  // A newer command may have started its own animation. Only the latest one tidies up.
  if (done || !board.busy) finishPlay()
}
function finishPlay() {
  board.sync(s.b)
  $('panel').classList.remove('busy')
  if (screen !== 'battle') return
  tell(last.join(' '))
  if (s.b.result) recorder?.event(s.b.result, { map: s.b.map, round: s.b.round })
  render()
}
function confirm() {
  const u = heroNow()
  if (!u || at.to === null || board.busy) return
  return at.skill ? act('use', { id: u.id, skill: at.skill, to: at.to }) : act('move', { id: u.id, to: at.to })
}
function undo() { if (!board.busy) act('undo') }
function endTurn() {
  if (board.busy) return board.cut()
  if (idle().length && !at.sure) { clear(); ending.tap('end'); at.sure = true; at.foe = null; return render() }
  if (at.sure && !ending.tap('end')) return
  act('end')
}

// Events in words, for the screen reader and for "What happened" in the menu.
function story(events) {
  const b = s.b, who = id => { const u = b?.units.find(x => x.id === id); return u ? nameOf(u) : 'Somebody' }
  return events.flatMap(e => e.type === 'hit' ? (e.by ? `${who(e.by)} hits ${who(e.id)} for ${e.damage}.` : `${who(e.id)} takes ${e.damage}.`) : e.type === 'miss' ? `${who(e.by)} misses ${who(e.id)}.`
    : e.type === 'fall' ? `${who(e.id)} falls.` : e.type === 'heal' ? `${who(e.id)} gets ${e.amount} health back.` : e.type === 'spawn' ? `A new foe arrives: ${FOES[e.unit.kind].name}.` : e.type === 'mark' ? 'Tiles are marked. Step off them.'
    : e.type === 'round' ? `Round ${e.round}. Your turn.` : e.type === 'end' ? (e.result === 'won' ? 'Victory.' : 'Defeat.') : [])
}

// What the board should highlight for the current choice.
function overlay({ quiet = false } = {}) {
  const { b } = s, u = heroNow(), map = MAPS[b.map], view = { ground: map.ground, selected: u?.id }
  if (!quiet && !b.result) {
    view.coming = b.waves.filter(w => w.round === b.round + 1)
    const foe = at.foe && unit(b, at.foe)
    if (at.foes || (foe?.side === 'foe' && !isThing(foe))) {
      const count = new Map(), lines = []
      for (const f of foe ? [foe] : fighters(b, 'foe')) {
        const p = plan(b, f), hit = new Set()
        if (f.numb) continue
        for (const from of p.r.stops) for (let c = 0; c < b.land.length; c++) if (!b.props[c] && inReach(b, f, 'strike', from, c)) hit.add(c)
        for (const c of hit) count.set(c, (count.get(c) ?? 0) + 1)
        if (p.target) lines.push([f.cell, unit(b, p.target).cell])
      }
      view.red = [...count.keys()]
      if (!foe) view.counts = [...count]
      view.lines = lines
    } else if (u && at.skill) {
      view.aim = aims(u, at.skill)
      if (at.to !== null) {
        const def = SKILLS[at.skill]
        view.area = def.at === 'line' ? lineFrom(b, u, u.cell, at.to) : def.at === 'cell' ? [at.to, ...near(b, at.to)].filter(c => !b.props[c]) : [at.to]
        view.chances = victims(b, u, at.skill, at.to).map(v => [unit(b, v.id).cell, v.chance + '%'])
      } else if (SKILLS[at.skill].at === 'foe') view.chances = view.aim.map(c => [c, victims(b, u, at.skill, c)[0].chance + '%'])
    } else if (u) {
      const r = reach(b, u), from = at.to ?? u.cell
      if (u.actions) { view.blue = r.stops.filter(c => c !== u.cell); view.cover = view.blue.map(c => [c, shelter(b, c).cover]).filter(c => c[1]) }
      if (at.to !== null) { view.path = pathTo(r, at.to); view.ghost = { cell: at.to, kind: u.kind }; view.lines = dangers(b, u, at.to).map(d => [unit(b, d.id).cell, at.to]) }
      if (!u.attacked && u.actions > (at.to === null ? 0 : 1)) view.chances = targets(b, u, 'strike', from).map(c => [c, victims(b, u, 'strike', c, from)[0].chance + '%'])
    } else if (idle().length) view.pulse = lesson() && !b.did.move ? 'archer' : idle()[0].id
  }
  board.show(view)
  board.buttons.forEach((button, c) => { const text = describe(c, view); if (button.getAttribute('aria-label') !== text) button.setAttribute('aria-label', text) })
}

function describe(c, view) {
  const t = unitAt(s.b, c), bits = [letter(c)]
  if (t) bits.push(`${nameOf(t)}, ${t.side === 'hero' ? 'yours' : 'foe'}, health ${t.hp} of ${t.max}` + (t.actions !== undefined ? `, ${t.actions} actions left` : ''))
  else bits.push(ground(c).split('.')[0])
  if (view.blue?.includes(c)) bits.push('can move here')
  const cover = view.cover?.find(x => x[0] === c)
  if (cover) bits.push(cover[1] + '% cover')
  if (view.aim?.includes(c)) bits.push('can aim here')
  const chance = view.chances?.find(x => x[0] === c)
  if (chance) bits.push(chance[1] + ' to hit')
  if (s.b.marks.some(m => m.cells.includes(c))) bits.push('marked, will be hit next turn')
  return bits.join('. ')
}

// The first battle teaches one thing at a time. Each line goes away once the player has done it.
function lesson() {
  const { b } = s, { did } = b, u = heroNow()
  if (b.map !== 'low-road' || s.stage || b.result) return ''
  if (!did.move) return !u ? 'Tap Sella, the archer in blue. Then you can move her.' : 'Blue tiles are in reach. Tap one to see what it means. Nothing happens until you confirm.'
  if (!did.strike) return u && !u.attacked && u.actions && targets(b, u, 'strike').length ? 'A foe is in range. The number is your chance to hit. Tap the foe.' : idle().length ? 'Each hero has 2 actions a turn, shown as gold dots. Stay behind boulders and crates.' : 'No actions left. Press End turn, and the foes act.'
  if (!did.end) return idle().length ? 'You can move after an attack too. When you are done, press End turn.' : 'Everybody is done. Press End turn, and the foes act.'
  if (!Object.keys(did).some(k => !['move', 'strike', 'end', 'brace'].includes(k))) return 'Every hero has a skill. Try Shove with Brann, Watch with Sella or Rally with Aldric.'
  if (b.round < 5) return 'The Foes button shows every tile they could hit next turn.'
  return ''
}

function progress() {
  const { b } = s, { goal } = MAPS[b.map], things = living(b).filter(isThing)
  if (goal === 'escort' || goal === 'hold') return `${nameOf(things[0] ?? { kind: 'cart' })}: ${things[0]?.hp ?? 0} health.`
  if (goal === 'break') return things.length > 1 || b.map !== 'outer-gate' ? `${things.length} left.` : `${things[0]?.hp ?? 0} health left.`
  if (goal === 'reach') return `${fighters(b, 'hero').filter(h => b.land[h.cell] === 'E').length} there.`
  if (goal === 'slay') return fed(b) ? 'Put out the fires first.' : 'He can be hurt now.'
  return `${fighters(b, 'foe').length + b.waves.length} left.`
}

const state = u => [u.hold && 'Keeps its post until you come close.', u.numb && 'Frozen: cannot attack next turn.', u.pinned && 'Pinned: cannot move next turn.', u.watch && 'On watch: shoots the first one that moves in its sight.', u.boost && u.side === 'foe' && `War chant: +${u.boost} damage.`,
  u.ward && 'Warded: the next hit does nothing.', u.brace && 'Braced: 20% harder to hit.', u.bulwark && 'Behind a bulwark: 2 less damage per hit.', u.whet && 'Sharp blade: +2 damage on the next hit.'].filter(Boolean).join(' ')

// What a tile does against the foes who shoot. Nothing when none is near enough.
function sheltered(b, cell) {
  const { all, safe, cover } = shelter(b, cell), who = all.length === 1 ? `the ${nameOf(all[0])}` : `${all.length} who shoot`
  return !all.length ? '' : !safe ? `<b class="bad">No cover from ${who}: hits do 1 more.</b>` : safe < all.length ? `Cover from ${safe} of ${who}.` : `<b class="good">Cover from ${who}: ${cover}% harder to hit.</b>`
}

function preview(u) {
  const { b } = s
  if (at.skill) {
    const list = victims(b, u, at.skill, at.to), plain = SKILLS[at.skill].text
    if (!list.length) return SKILLS[at.skill].attack && SKILLS[at.skill].at !== 'self' ? 'Nobody would be hit there.' : plain
    return list.map(v => {
      const t = unit(b, v.id), rest = Math.max(0, t.hp - v.damage)
      return `<b>${nameOf(t)}: ${v.chance}% to hit, ${v.damage} damage</b>${rest ? `, leaves ${rest} of ${t.max}` : `. ${isThing(t) ? 'Breaks it' : 'Beats it'}`}.${list.length < 3 && v.why.length ? ` <span class="why">${v.why.join(', ')}</span>` : ''}`
    }).join('<br>') + (at.skill === 'strike' || list.length > 1 ? '' : `<br>${plain.replace(/^\d damage\.? ?(and )?/, '').replace(/^./, x => x.toUpperCase())}`)
  }
  const path = pathTo(reach(b, u), at.to), shots = watchers(b, u, path), foes = dangers(b, u, at.to), mark = b.marks.find(m => m.cells.includes(at.to))
  return [shots.length ? `<b class="bad">${nameOf(shots[0])} is on watch and will shoot.</b>` : '', mark ? `<b class="bad">This tile will be hit for ${mark.damage}.</b>` : '',
    foes.length ? `<b class="bad">${foes.length === 1 ? '1 foe' : foes.length + ' foes'} could hit ${nameOf(u)} here, for up to ${foes.reduce((n, d) => n + d.damage, 0)}.</b>` : '<b class="good">No foe can hit this tile next turn.</b>',
    sheltered(b, at.to), b.land[at.to] === '^' ? 'High ground: +15% to hit.' : '', b.land[at.to] === 'E' && MAPS[b.map].goal === 'reach' ? 'Stay here to get out.' : ''].filter(Boolean).join(' ')
}

function panel(playing = false) {
  const { b } = s, u = heroNow(), foe = !u || at.foe ? at.foe && unit(b, at.foe) : null, map = MAPS[b.map], who = foe?.hp > 0 ? foe : u
  const card = who && `<div class="card ${who.side === 'foe' ? 'theirs' : 'ours'}"><img src="./art/${artOf(who.kind)}.webp" alt=""><p><b>${nameOf(who)}</b><br>${CLASSES[who.kind] ? CLASSES[who.kind].job + ' · ' : ''}${who.hp}/${who.max} health${who.actions === undefined ? '' : ` · ${who.actions} ${who.actions === 1 ? 'action' : 'actions'}`}</p><button type="button" data-do="leave" aria-label="Unselect">&times;</button></div>`
  const b2 = (label, action, cls = '', off = false, more = '') => `<button type="button" data-key="${action}${more.replace(/\W/g, '')}" data-do="${action}" class="${cls}" ${more} ${off ? 'disabled' : ''}>${label}</button>`
  const tip = lesson()
  let text, foot = b2('Undo', 'undo', '', !b.undo.length) + b2('Foes', 'foes', at.foes ? 'on' : '') + b2('End turn', 'end', idle().length ? '' : 'main')
  if (playing) { text = 'Tap the board or press Skip to see the result at once.'; foot = b2('Skip', 'end', 'wide') }
  else if (b.result) { text = b.result === 'won' ? '<b class="good">The field is yours.</b>' : '<b class="bad">The squad cannot go on.</b>'; foot = b2('Go on', 'next', 'main wide') }
  else if (at.sure) { text = `<b>${idle().map(nameOf).join(', ')} can still act.</b> End the turn anyway?`; foot = b2('Keep playing', 'cancel') + b2('End anyway', 'end', 'main') }
  else if (at.to !== null && u) { text = preview(u); foot = b2('Cancel', 'cancel') + b2(at.skill ? SKILLS[at.skill].name : 'Move here', 'confirm', 'main') }
  else if (at.skill && u) { text = `<b>${SKILLS[at.skill].name}.</b> ${SKILLS[at.skill].text}${aims(u, at.skill).length ? ' Pick a gold tile.' : ' <b class="bad">Nothing in range from here.</b>'}`; foot = b2('Cancel', 'cancel', 'wide') }
  else if (foe?.hp > 0) {
    const aim = foe.side === 'foe' && !isThing(foe) ? plan(b, foe) : null
    text = `${FOES[foe.kind].text} ${aim ? `Move ${foe.move}, range ${foe.range}, damage ${foe.damage}. ` : ''}${state(foe)} ${aim?.target ? `<b>Now aims at ${nameOf(unit(b, aim.target))}.</b>` : ''}`
  }
  else if (at.foes) text = 'Red tiles can be hit next turn. The number is how many foes reach it. Lines show who they aim at now.'
  else if (at.say) text = at.say + (tip ? `<br><span class="tip">${tip}</span>` : '')
  else if (tip) text = `<span class="tip">${tip}</span>`
  else if (u) text = (state(u) || (u.actions ? (u.attacked ? 'Already attacked. Can still move or use a skill.' : 'Tap a blue tile to move or a foe to attack.') : 'No actions left this turn.')) + `<p class="facts">Move ${u.move}, range ${u.range}, damage ${u.damage}, ${u.aim}% to hit.${skillsOf(u).slice(0, -1).map(k => ` <b>${SKILLS[k].name}:</b> ${SKILLS[k].text}`).join('')}</p>`
  else if (b.round === 1) text = map.story
  else text = last.filter(x => !x.startsWith('Round')).slice(-5).join(' ') || 'Tap a hero.'
  if (b.marks.length && !who && !playing && !b.result) text = '<b class="bad">Orange tiles will be hit when you end the turn. Step off them.</b> ' + text
  const skills = u && !foe && !playing && !b.result ? skillsOf(u).map(k => { const off = ready(u, k); return b2(`${SKILLS[k].name}<small>${off || (SKILLS[k].free ? 'Free' : '1 action')}</small>`, 'skill', at.skill === k ? 'on' : '', !!off, `data-skill="${k}"`) }).join('')
    // With nobody picked, the row shows the squad instead.
    : !who && !playing && !b.result && !at.sure ? fighters(b, 'hero').map(h => `<button type="button" data-key="hero${h.id}" data-do="hero" data-id="${h.id}" class="mini${h.actions ? '' : ' spent'}" aria-label="${nameOf(h)}, ${h.actions} actions left"><img src="./art/${h.kind}.webp" alt="">${'●'.repeat(h.actions) || 'done'}</button>`).join('') : ''
  ui.patch($('panel'), `<div class="top">${card || `<div class="card none"><p>${playing ? 'The foes move.' : b.result ? map.name : idle().length ? 'Your turn. Pick a hero.' : 'Everybody has acted.'}</p></div>`}</div><div class="say">${text}</div><div class="skills" ${skills ? '' : 'hidden'}>${skills}</div><div class="foot">${foot}</div>`)
  $('goal').innerHTML = `${goalText(map)} <b>${progress()}</b>`
  $('round').innerHTML = `Round<b>${Math.min(b.round, map.limit)}/${map.limit}</b>`
}
function render() { overlay(); panel() }

// ---- Menu, keys and the frame loop ----
function menu() {
  const fighting = screen === 'battle' && !s.b.result
  ui.patch($('menu'), `${fighting ? `<p>${MAPS[s.b.map].name}. ${goalText(MAPS[s.b.map])}</p>` : ''}
    <div class="pair"><button type="button" data-do="sound">Sound: ${settings.sound ? 'on' : 'off'}</button><button type="button" data-do="fast">Speed: ${settings.fast ? 'fast' : 'normal'}</button><button type="button" data-do="controls">Controls</button></div>
    ${last.length && screen === 'battle' ? `<h3>What just happened</h3><p>${last.join(' ')}</p>` : ''}
    <h3>How to play</h3><ul><li>Each hero has 2 actions a turn, and one attack.</li><li>Tap once to look. Tap again, or press the button, to do it.</li><li>Boulders, crates and walls give 20% cover. Pines and arches give 40%. Only the side facing the shot counts, so go around.</li><li>A shield on a tile means cover from every foe who could shoot at it, from where they stand now. A half shield is 20%, a full one 40%.</li><li>A shot at somebody in the open does 1 more damage.</li><li>Blades and magic ignore cover.</li><li>! marks where a new foe arrives next round.</li></ul>
    <p class="keys">${keyLine()}</p>
    <div class="pair">${fighting ? `<button type="button" data-do="retreat" class="${at.leaving ? 'danger' : ''}">${at.leaving ? 'Yes, give up this battle' : 'Retreat'}</button>` : ''}<button type="button" data-do="title">Title</button></div>
    ${at.leaving ? `<p class="warn">A retreat counts as a defeat. Second chances left: ${s.banners}.</p>` : ''}`)
}
/** One action from a key or a pad button. False leaves it to the browser. */
function press(name, event) {
  if ($('pick').open) return name === 'cancel' ? $('pick').close() : false
  if (event?.repeat) return
  if (name === 'pause') {
    if (event?.code === 'Escape') return false // ui.mountScene does that itself.
    if (game.paused) return event ? scene.resume() : false // It goes on with Start by itself.
    return scene.pause()
  }
  if (game.paused) return name === 'cancel' ? scene.resume() : false
  if (screen !== 'battle') return false
  if (name === 'nextUnit') {
    // Tab goes from hero to hero. From any other tile or button it still walks the page.
    const on = document.activeElement?.closest?.('button,summary')
    if (event?.code === 'Tab' && (event.shiftKey || (on && +on.dataset.cell !== heroNow()?.cell))) return false
    const list = fighters(s.b, 'hero').filter(h => h.actions > 0), next = list[(list.findIndex(h => h.id === at.hero) + 1) % list.length]
    if (next && !board.busy) { board.focusCell(next.cell); clear(); at.foe = null; at.hero = next.id; render() }
  } else if (name === 'undo') undo()
  else if (name === 'foes') doing.foes()
  else if (name === 'endTurn') endTurn()
  else if (name === 'cancel') doing.cancel()
  else return false
}
input.listen(buttons, { go: press, menu: () => document.querySelector('dialog[open]') ?? ($('paused').hidden ? $('app') : $('paused')) })
// Digits pick from the row of skills.
addEventListener('keydown', e => {
  if (screen !== 'battle' || game.paused || e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('pick').open || !/^[1-3]$/.test(e.key)) return
  const u = heroNow(), k = u && skillsOf(u)[e.key - 1]
  if (k) { e.preventDefault(); pickSkill(k) }
})
function style() { board.style({ still: calm.matches, fast: settings.fast }) }
calm.addEventListener('change', style)
style()

// Null unless the page was opened with ?log or ?debug.
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version })
function mount(next) {
  scene?.dispose()
  game = next
  game.resume()
  s = game.view()
  pointed()
  last = []
  recorder?.attach(game)
  scene = ui.mountScene(game, { pause: $('pause'), overlay: $('paused'), resume: $('resume') }, {
    renderFrame(now) { if (screen === 'battle') board.draw(now) },
    release() {},
    // A pause ends any animation at its result, so nothing is half done when the player comes back.
    suspend(paused) { sound.suspend(paused); if (paused) { board.cut(); at.leaving = false; retreating.clear(); menu() } },
    checkpoint: save,
    dirty: () => dirty,
  }, { autoResume: true })
}
mount(runtime.createRuntime(manifest, campaign, 1, saved ?? undefined))
show('title')
if (recorder) debug.recorderPanel(recorder)
artReady.then(() => { board.refresh() })
buttons.onChange(menu)
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: async () => { await save(); return !!(!dirty || !slot || blocked || refused) } }).catch(() => label('No offline copy in this browser'))
// For the browser tests and the console.
window.stonePass = { view: () => game.view(), busy: () => board.busy, screen: () => screen }
