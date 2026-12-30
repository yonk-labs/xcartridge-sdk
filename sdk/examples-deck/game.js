// The shell: saves, screens, taps, drags and keys. Rules live in rules.js and fight.js, HTML in screens.js and fightview.js.
import { debug, input, release, runtime, storage, ui } from './sdk.js'
import { CARDS, FOES, LEVELS, WORDS } from './data.js'
import { blockedBy, cardById, foeByKey, forecast, living, needsFoe, preview, spec } from './fight.js'
import { voyage } from './rules.js'
import { cardHtml, cardName, relicHtml, wordHtml } from './cards.js'
import { fit, foesHtml, footHtml, handHtml, shipHtml } from './fightview.js'
import { intent, powerText, wordsIn } from './words.js'
import { createFx } from './fx.js'
import { createSound } from './sound.js'
import * as screens from './screens.js'

const $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const stillness = matchMedia('(prefers-reduced-motion: reduce)')
// Settings and best results. A browser that blocks storage still plays.
const kept = (key, fallback) => { try { return { ...fallback, ...JSON.parse(localStorage.getItem(manifest.id + '/' + key)) } } catch { return fallback } }
const keep = (key, value) => { try { localStorage.setItem(manifest.id + '/' + key, JSON.stringify(value)) } catch { /* this visit only */ } }
const settings = kept('settings', { sound: true, fast: false, taught: false }), best = kept('best', {})
const sound = createSound(settings.sound)
const buttons = input.createBindings({
  id: manifest.id, actions: ['left', 'right', 'use', 'endTurn', 'cancel', 'pause'], more: { draw: { label: 'Draw pile', keys: ['KeyG'], pad: [3] } },
  labels: { left: 'Foe to the left', right: 'Foe to the right', use: 'Play the card', cancel: 'Put the card back', pause: 'Menu' },
})
input.touchStyle(buttons); void buttons.learnKeyboard()
// The buttons that work now, for the How to play list.
const keyLine = () => input.connectedPad()
  ? `Gamepad: the cross or stick picks a card or a foe and ${buttons.nameOfPad(0)} presses it. ${buttons.text('{endTurn} ends the turn, {draw} draw pile, {cancel} puts the card back, {pause} menu.', 'pad')}`
  : buttons.text('Keys: 1 to 9 pick a card, {left} and {right} pick a foe, {use} plays, {endTurn} ends the turn, {draw} draw pile, {cancel} puts the card back, {pause} menu.')
// A finger going down may not start sound, only one coming up. Every tap tries, because a phone call can stop it.
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => sound.unlock(), { capture: true })

// ---- Saves. An older copy is kept every few commands, so a damaged save can go back. ----
let slot = null, revision = 0, saved = null, damaged = false, refused = false, blocked = false, writing = false, dirty = false
const usable = snapshot => snapshot.saveVersion <= manifest.saveVersion && !!voyage.decode(snapshot.state, snapshot.saveVersion)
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
  $('save').textContent = 'Saving'
  try {
    while (dirty) {
      dirty = false
      if (await slot.commit(game.snapshot(revision + 1), revision) !== 'ok') {
        blocked = true
        label('Another tab is playing this voyage. Reload to go on here.')
        document.body.classList.add('blocked')
        return
      }
      revision++
    }
    label()
  } catch (error) { dirty = true; recorder?.error(error); label('Could not save') }
  finally { writing = false }
}

// One player choice. Returns the events it caused, or null when the rules refuse it.
function command(type, args = null) {
  if (blocked || refused || game.paused || ending || !voyage.legal(s, { type, args })) return null
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args })
  if (!game.step()) return null
  s = game.view()
  save()
  return s.events
}

// ---- Screens ----
let screen = 'title', note = damaged ? (saved ? 'Your save was damaged. You are back at an earlier point.' : 'Your save was damaged and could not be repaired.') : ''
let chosen = null, look = null, number = '', record = false, ending = false
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() }
const pages = {
  title: () => screens.title(s, { sound: settings.sound, note, refused, best: bestLine() }),
  levels: () => screens.levels(best, { replacing: !['new', 'over'].includes(s.phase), today: today(), number }),
  map: () => screens.map(s, { wide: innerWidth > innerHeight, look }),
  reward: () => screens.reward(s, { chosen }), port: () => screens.port(s, { chosen }), over: () => screens.over(s, { best: best[s.level], record }),
}
const bestLine = () => { const top = Math.max(-1, ...Object.keys(best).filter(k => best[k].won).map(Number)); return top >= 0 ? `Won on ${LEVELS[top].name}.` : best[0] ? screens.bestText(best[0]) : '' }
function show(next = s.phase === 'new' ? 'levels' : s.phase) {
  const changed = screen !== next
  screen = next
  $('app').dataset.screen = next
  $('fight').hidden = next !== 'fight'
  $('page').hidden = next === 'fight'
  $('top').hidden = ['title', 'levels', 'over'].includes(next)
  ui.patch($('purse'), $('top').hidden ? '' : screens.purse(s))
  if (next === 'map' && !look) { const lanes = [0, 1, 2, 3].filter(lane => voyage.legal(s, { type: 'sail', args: { lane } })); if (lanes.length === 1) look = [s.row + 1, lanes[0]] }
  if (next === 'fight') render()
  else ui.patch($('page'), (pages[next] ?? (() => screens[next](s)))())
  if (changed) { $('page').scrollTop = 0; recorder?.scene(next, s.phase === 'new' ? {} : { stop: screens.where(s), hull: s.hull, ...(s.f && { foes: s.last }) }) }
}
// Goes to the screen the state is on now, after any choice outside a fight.
function moved(events, name) {
  if (!events) return
  chosen = look = null
  $('pick').close()
  if (name) sound.play(name)
  if (s.phase === 'over') finish()
  if (s.phase === 'fight') { at = fresh(); dealt = true }
  show()
}
function finish() {
  const { won, sea, row } = s.end, old = best[s.level], mine = { won, sea, row, turns: s.stats.turns, hull: s.hull }
  record = !old || (won !== old.won ? won : won ? mine.turns < old.turns : sea * 10 + row > old.sea * 10 + old.row)
  if (record) { best[s.level] = mine; keep('best', best) }
  sound.play(won ? 'won' : 'lost')
  recorder?.event(won ? 'voyage won' : 'voyage lost', { stop: screens.where(s), turns: s.stats.turns, by: s.end.by })
}

let why = '', want = null, choiceAt = null
const doing = {
  continue: () => { if (s.phase === 'fight') { at = fresh(); dealt = true } show() },
  title: () => { $('pick').close(); if (!$('paused').hidden) scene.resume(); note = ''; show('title') },
  levels: () => show('levels'),
  // The refused save moves to slot.archived() and a new voyage takes its place.
  async renew() {
    try {
      await storage.startOver(slot, runtime.createRuntime(manifest, voyage, 1), revision)
      return location.reload()
    } catch (error) { recorder?.error(error) }
    note = 'Could not start again. Reload and retry.'
    show('title')
  },
  today() { number = $('seed').value = String(today()); show('levels') },
  begin({ level }) {
    const typed = Number($('seed').value.replace(/\D/g, '') || NaN), seed = typed < 2 ** 32 ? typed : Math.floor(Math.random() * 1e6)
    mount(runtime.createRuntime(manifest, voyage, seed))
    record = false
    moved(command('begin', { level: Number(level), seed, teach: !settings.taught }), 'bell')
  },
  sound() { settings.sound = !settings.sound; sound.set(settings.sound); keep('settings', settings); screen === 'title' ? show('title') : menu() },
  fast() { settings.fast = !settings.fast; keep('settings', settings); style(); menu() },
  teach() { settings.taught = false; keep('settings', settings); menu() },
  // Map: the first tap shows what is there, the second one, or the button, sails.
  look({ row, lane }) {
    if (look?.[0] === +row && look[1] === +lane && voyage.legal(s, { type: 'sail', args: { lane: +lane } }) && +row === s.row + 1) return doing.sail()
    look = [+row, +lane]
    show('map')
  },
  sail: () => { if (look?.[0] === s.row + 1) moved(command('sail', { lane: look[1] }), 'bell') },
  // Rewards, camp, port and events
  offer({ i }) { chosen = chosen === +i ? null : +i; show() },
  take: ({ i }) => moved(command('take', { i: i === '' ? null : Number(i) }), 'card'),
  relic: ({ id }) => moved(command('relic', { id }), 'coin'),
  buy: ({ what, i }) => moved(command('buy', { what, i: +i }), 'coin'),
  mend: () => moved(command('mend'), 'coin'),
  repair: () => moved(command('repair'), 'guard'),
  leave: () => moved(command('leave'), 'tap'),
  choose: ({ i }) => moved(command('choose', { i: +i }), 'coin'),
  pick({ why: reason, i }) { why = reason; want = null; choiceAt = i; dialog(screens.picker(s, why)) },
  picked({ id }) { want = id || null; dialog(screens.picker(s, why, want)) },
  sure: () => moved(screen === 'event' ? command('choose', { i: +choiceAt, id: want }) : command(why, { id: want }), 'bell'),
  // Looking closer
  close: () => $('pick').close(),
  controls: () => { void input.openControls(buttons) },
  relics: () => dialog(screens.relics(s)),
  'relic-info': ({ id }) => dialog(`<p class="found">${relicHtml(id)}</p>${screens.closer}`),
  read({ id, up }) { const c = cardById(s, id); if (c) read(up ? { ...c, up: true } : c) },
  word: ({ word }) => dialog((word === 'power' ? `<h2>Lasting cards</h2>${Object.entries(s.f.powers).map(([k, n]) => `<p>${powerText(k, n)}</p>`).join('')}` : `<h2>${WORDS[word][0]}</h2>`) + wordHtml(word) + screens.closer),
  pile({ pile }) {
    const cards = ids => ids.map(id => cardById(s, id)).sort((a, b) => cardName(a) < cardName(b) ? -1 : 1), piles = s.f?.piles
    if (pile === 'deck') return dialog(screens.list(`Your deck, ${s.deck.length} cards`, [['', cards(s.deck.map(c => c.id))]]))
    dialog(pile === 'draw' ? screens.list('Draw pile', [['In no special order. You draw from here.', cards(piles.draw)]])
      : screens.list('Discard pile', [['Shuffled into the draw pile when that is empty', cards(piles.discard)], ...(piles.exhaust.length ? [['Out of this fight', cards(piles.exhaust)]] : [])]))
  },
  // Fight
  card: ({ id }) => tapCard(id),
  foe: ({ foe }) => at.card && at.aiming ? play(at.card, foe) : aboutFoe(foeByKey(s.f, foe)),
  end: endTurn,
  skip() { settings.taught = true; keep('settings', settings); render() },
}
document.addEventListener('click', e => {
  const button = e.target.closest?.('[data-do]')
  if (!button) return
  // A greyed button says why on its face. The say line repeats it in a fight.
  if (button.classList.contains('off') && !['card', 'offer', 'read'].includes(button.dataset.do)) { tell((button.querySelector('small:last-child') ?? button.querySelector('em'))?.textContent ?? ''); return }
  sound.play('tap')
  doing[button.dataset.do]({ ...button.dataset })
})
function dialog(html) { ui.patch($('pick'), html); if (!$('pick').open) $('pick').showModal(); $('pick').scrollTop = 0 }
$('pick').addEventListener('click', e => { if (e.target === $('pick')) $('pick').close() })
// B on a pad asks the window to close, which a script has to do itself.
$('pick').addEventListener('cancel', () => $('pick').close())
function tell(text) { if ($('live').textContent !== text) $('live').textContent = text }
function read(c) {
  dialog(`<div class="closeup">${cardHtml(c, { s: s.f?.piles.hand.includes(c.id) ? s : null, attrs: 'tabindex="-1"' })}<div>${wordsIn(c).map(wordHtml).join('') || '<p>No special words on this one.</p>'}${!c.up && CARDS[c.card].up ? `<p><b>Upgraded:</b> ${cardHtml({ ...c, up: true }).match(/aria-label="[^.]*\. ([^"]*)"/)[1]}</p>` : ''}</div></div>${screens.closer}`)
}
function aboutFoe(foe) {
  const def = FOES[foe.id], words = ['guard', 'fury', 'crack', 'soak'].filter(k => foe[k])
  dialog(`<div class="closeup"><img class="pic" src="./art/${def.art}.webp" alt=""><div><h2>${def.name}</h2><p>${def.text}</p><p><b>Next, ${intent(s, foe).long.replace(/^./, x => x.toLowerCase())}</b></p>${def.barbs ? `<p>It has ${def.barbs} Barbs.</p>` : ''}${words.map(wordHtml).join('')}</div></div>${screens.closer}`)
}

// ---- The fight ----
// card: selected or pointed at. aiming: it waits for a foe. held: lifted. foe: the one aimed at.
const fresh = () => ({ card: null, aiming: false, held: false, foe: null, sure: false, say: '' })
let at = fresh(), dealt = false, last = ''
const fx = createFx($('scene'), $('fx'), sound.play)

function render() {
  if (screen !== 'fight' || !s.f || ending) return
  const cast = forecast(s), seen = at.card && s.f.piles.hand.includes(at.card) && !blockedBy(s, at.card) ? previewOf(at.card) : null
  ui.patch($('foes'), foesHtml(s, at, cast, seen))
  ui.patch($('ship'), shipHtml(s, cast, seen))
  const hand = $('hand'), size = fit(s.f.piles.hand.length, hand.clientWidth, hand.clientHeight)
  hand.style.cssText = `--w:${size.w}px;--h:${size.h}px;--cols:${size.cols};--fs:${Math.max(11, Math.min(17, size.w * 0.108, size.h * 0.105))}px`
  hand.classList.toggle('tiny', size.w < 100)
  ui.patch(hand, handHtml(s, at))
  ui.patch($('foot'), footHtml(s, cast, at.sure))
  ui.patch($('say'), saying(cast, seen))
  ui.patch($('purse'), screens.purse(s))
  $('scene').style.setProperty('--sea', `url(./art/${['coast', 'reefs', 'storm'][s.sea]}.webp)`)
  if (dealt) { dealt = false; fx.deal([...hand.children]) }
}
// The preview of a card. With several foes and none picked, each shows what it alone would get.
function previewOf(id) {
  const c = cardById(s, id), foes = living(s.f)
  if (!needsFoe(c) || foes.length === 1 || at.foe) return preview(s, id, at.foe ?? foes[0].key)
  const all = foes.map(x => [x.key, preview(s, id, x.key)])
  return { ...all[0][1], foes: Object.fromEntries(all.map(([key, p]) => [key, p.foes[key]])) }
}
const lesson = () => {
  const { did, piles } = s.f
  if (!s.teach || settings.taught || s.row || s.sea) return ''
  if (!did.attack) return '<b>1 of 3.</b> The raiders come at you. Tap a Cutlass to hit them. Its cost in energy is in the corner.'
  if (!did.guard && !did.end) return piles.energy ? '<b>2 of 3.</b> The red tag shows what they do next. Tap Brace. Guard stops that much damage.' : '<b>2 of 3.</b> Guard cards stop the damage shown in the red tag. Try Brace next turn.'
  if (!did.end) return '<b>3 of 3.</b> Out of energy? Press End turn. They act, then you get five new cards. Hold any card to read it.'
  return ''
}
function saying(cast, seen) {
  const { f } = s, tip = lesson()
  if (at.sure) return `<p>You have ${f.piles.energy} energy and cards you can still play.</p>`
  if (at.card && at.aiming) return `<p><b>${cardName(cardById(s, at.card))}.</b> ${at.foe && seen ? aimText(seen) : 'Now tap a foe. Tap the card again to put it back.'}</p>`
  if (at.say) return `<p>${at.say}</p>`
  if (tip) return `<p class="tip">${tip}</p><button type="button" data-do="skip">Skip tips</button>`
  if (last) return `<p>${last}</p>`
  return f.turn === 1 ? `<p><b>${[...new Set(living(f).map(x => FOES[x.id].name))].join(', ')}.</b> ${living(f).length === 1 ? FOES[living(f)[0].id].text : 'Tap a foe to read about it.'}</p>` : ''
}
const aimText = seen => { const foe = foeByKey(s.f, at.foe), p = seen.foes[at.foe]; return p.sinks ? `Sinks ${FOES[foe.id].name}.` : `${FOES[foe.id].name} would go from ${foe.hp} to ${p.hp}.` }

function tapCard(id) {
  if (screen !== 'fight' || ending || !s.f.piles.hand.includes(id)) return
  const c = cardById(s, id), off = blockedBy(s, id), was = at.card === id && at.aiming
  at = fresh()
  if (off) { at.say = `<b>${cardName(c)}.</b> ${off}`; tell(off); return render() }
  if (!needsFoe(c) || living(s.f).length === 1) return play(id, living(s.f)[0].key)
  if (!was) at = { ...fresh(), card: id, aiming: true, held: true }
  render()
}
function play(id, to) { if (needsFoe(cardById(s, id)) ? to : (to = undefined, true)) after(command('play', to ? { id, to } : { id }), 'card') }
const passing = ui.askFirst()
function endTurn() {
  const spare = s.f.piles.hand.some(id => !blockedBy(s, id) && spec(cardById(s, id)).kind !== 'hazard')
  if (!at.sure && spare && s.f.piles.energy) { at = { ...fresh(), sure: true }; passing.clear(); passing.tap('end'); return render() }
  if (at.sure && !passing.tap('end')) return
  dealt = true
  after(command('end'), 'bell')
}
// The state is final at once. A finished fight stays on screen for half a second, so the last blow can be seen.
function after(events, name) {
  if (!events) { dealt = false; return }
  at = fresh()
  sound.play(name)
  last = story(events)
  tell(last)
  if (s.phase === 'fight') { render(); return fx.play(events) }
  recorder?.event(s.phase === 'over' && !s.end.won ? 'fight lost' : 'fight won', { foes: s.last, hull: s.hull })
  settings.taught ||= s.phase !== 'over'
  keep('settings', settings)
  ending = true
  fx.play(events)
  setTimeout(() => { ending = false; last = ''; fx.clear(); moved(events) }, stillness.matches ? 250 : settings.fast ? 300 : 500)
}
// What just happened, in one line.
function story(events) {
  const name = key => { const foe = s.f && foeByKey(s.f, key); return foe ? FOES[foe.id].name : 'The last foe' }, out = []
  const lost = events.filter(e => e.type === 'strike' || e.type === 'sting').reduce((n, e) => n + e.damage, 0), stopped = events.filter(e => e.type === 'strike').reduce((n, e) => n + e.blocked, 0)
  const bolt = events.find(e => e.type === 'lightning')
  if (bolt) out.push(`Lightning strikes for ${bolt.n}.`)
  for (const e of events) {
    if (e.type === 'sink') out.push(`${name(e.foe)} sinks.`)
    if (e.type === 'rage') out.push(`${name(e.foe)} changes its plan.`)
    if (e.type === 'regrow') out.push('An arm has grown back.')
    if (e.type === 'steal') out.push(`${e.n} coins are gone.`)
    if (e.type === 'bottle') out.push('The bottle breaks, and the ship stays afloat.')
    if (e.type === 'squall') out.push(`The storm rises and takes ${e.n} hull. It will get worse.`)
  }
  if (events.some(e => e.type === 'strike' || e.type === 'sting')) out.push(lost ? `You lost ${lost} hull${stopped ? `, ${stopped} blocked` : ''}.` : `You blocked all ${stopped} damage.`)
  return out.join(' ')
}

// ---- Pointer: hover or press shows the preview, a drag plays, a long press reads. A plain tap is a click. ----
let press = null, swallow = false
const cardAt = e => screen === 'fight' && !ending ? e.target.closest?.('#hand .card') : null
function point(id) {
  if (at.aiming || at.card === id) return
  at = { ...at, card: id, say: '' }
  render()
}
$('hand').addEventListener('pointerover', e => { const el = cardAt(e); if (el && e.pointerType === 'mouse' && !press) point(el.dataset.id) })
$('hand').addEventListener('pointerleave', () => { if (!press && !at.aiming) point(null) })
$('hand').addEventListener('contextmenu', e => { const el = cardAt(e); e.preventDefault(); if (el && !press) read(cardById(s, el.dataset.id)) })
$('foes').addEventListener('pointerover', e => { if (at.aiming && e.pointerType === 'mouse') { at.foe = e.target.closest('[data-foe]')?.dataset.foe ?? null; render() } })
$('hand').addEventListener('pointerdown', e => {
  const el = cardAt(e)
  swallow = false
  if (!el || press || e.button) return
  const id = el.dataset.id
  press = { id, el, x: e.clientX, y: e.clientY, pointer: e.pointerId, ghost: null, timer: setTimeout(() => { swallow = true; drop(); read(cardById(s, id)) }, 480) }
  // Without this, the end of a quick drag counts as a fling, and that eats the next tap on a button.
  el.ontouchmove = e => { if (press?.ghost) e.preventDefault() }
  if (!at.aiming) point(id)
})
const foeUnder = e => document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest?.('[data-foe]')).find(Boolean)?.dataset.foe ?? null
addEventListener('pointermove', e => {
  if (!press || e.pointerId !== press.pointer) return
  if (!press.ghost) {
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 12) return
    clearTimeout(press.timer)
    swallow = true
    press.ghost = press.el.cloneNode(true)
    press.ghost.classList.add('dragged')
    // The copy leaves #hand, so it takes the card size along.
    press.ghost.style.cssText = $('hand').style.cssText
    document.body.append(press.ghost)
    at = { ...fresh(), card: press.id, aiming: needsFoe(cardById(s, press.id)) && !blockedBy(s, press.id) }
    render()
  }
  press.ghost.style.left = e.clientX + 'px'
  press.ghost.style.top = e.clientY + 'px'
  const foe = at.aiming ? foeUnder(e) : null
  if (foe !== at.foe) { at.foe = foe; render() }
})
function drop() { clearTimeout(press?.timer); press?.ghost?.remove(); press = null }
addEventListener('pointerup', e => {
  if (!press || e.pointerId !== press.pointer) return
  const { id, ghost } = press
  drop()
  if (!ghost) { if (e.pointerType !== 'mouse' && !at.aiming) at.card = null; return }
  const c = cardById(s, id), off = blockedBy(s, id), all = living(s.f), up = e.clientY < $('hand').getBoundingClientRect().top
  const to = foeUnder(e) ?? (up && all.length === 1 ? all[0].key : null)
  at = fresh()
  if (off && up) at.say = `<b>${cardName(c)}.</b> ${off}`
  else if (up && !needsFoe(c)) return play(id)
  else if (to) return play(id, to)
  render()
})
addEventListener('pointercancel', () => { if (press) { drop(); at = fresh(); render() } })
// The click after a drag or a long press is not a tap.
document.addEventListener('click', e => { if (swallow && e.target.closest?.('#hand')) { e.stopPropagation(); e.preventDefault() } swallow = false }, true)

/** One action from a key or a pad button. False leaves it to the browser, or lets the pad press the button it is on. */
function onAction(name, event) {
  if ($('pick').open) return name === 'cancel' ? $('pick').close() : false
  if (event?.repeat) return
  if (name === 'pause') {
    if (event?.code === 'Escape') return false // ui.mountScene does that itself.
    if (game.paused) return event ? scene.resume() : false // It goes on with Start by itself.
    return scene.pause()
  }
  if (game.paused) return name === 'cancel' ? scene.resume() : false
  if (screen !== 'fight' || ending) return false
  if (name === 'endTurn') endTurn()
  else if (name === 'draw') doing.pile({ pile: 'draw' })
  else if (name === 'cancel') { at = fresh(); render() }
  // A pad moves the focus to a foe and presses it, so the rest is for keys.
  else if (!event || !at.aiming) return false
  else if (name === 'use') return at.foe ? play(at.card, at.foe) : false
  else {
    const foes = living(s.f), step = name === 'right' ? 1 : foes.length - 1
    at.foe = foes[(foes.findIndex(x => x.key === at.foe) + step + foes.length) % foes.length].key
    render()
  }
}
input.listen(buttons, { go: onAction, menu: () => document.querySelector('dialog[open]') ?? ($('paused').hidden ? $('app') : $('paused')) })
// Digits pick a card from the hand.
addEventListener('keydown', e => {
  if (screen !== 'fight' || game.paused || ending || e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('pick').open || !/^\d$/.test(e.key)) return
  e.preventDefault()
  const id = s.f.piles.hand[(Number(e.key) + 9) % 10]
  if (id && at.aiming && at.card === id && at.foe) play(id, at.foe)
  else if (id) { tapCard(id); if (at.aiming) { at.foe = living(s.f)[0].key; render() } }
})

// ---- Menu and the frame loop ----
function menu() {
  if (!s) return
  ui.patch($('menu'), `${s.map ? `<p>${screens.where(s)}. ${LEVELS[s.level].name}, voyage number ${s.seed}.</p>` : ''}
    <div class="grid two"><button type="button" data-do="sound">Sound: ${settings.sound ? 'on' : 'off'}</button><button type="button" data-do="fast">Speed: ${settings.fast ? 'fast' : 'normal'}</button>
    <button type="button" data-do="teach" class="${settings.taught ? '' : 'off'}">Tips on the next voyage${settings.taught ? '' : '<small>On</small>'}</button><button type="button" data-do="title">Save and go to title</button><button type="button" data-do="controls">Controls</button></div>
    <h3>How to play</h3><ul><li>You have 3 energy and 5 cards each turn. What you do not play is dropped, and comes back later.</li><li>The tag over a foe is its next move. The small line is what gets through your Guard.</li><li>Tap a card to play it. With several foes, tap the card, then the foe. You can also drag it.</li><li>Hold a card to read it in large. Tap a mark or a foe to read about it.</li><li>From turn 15 the storm itself hits you, harder each turn.</li></ul>
    <h3>Words on the cards</h3>${Object.keys(WORDS).map(wordHtml).join('')}
    <p class="keys">${keyLine()}</p>`)
}
function style() { fx.style({ calm: stillness.matches, fast: settings.fast }); document.body.classList.toggle('fast', settings.fast) }
stillness.addEventListener('change', style)
style()
addEventListener('resize', () => { drop(); show(screen) })

// Null unless the page was opened with ?log or ?debug.
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version })
function mount(next) {
  scene?.dispose()
  game = next
  game.resume()
  s = game.view()
  at = fresh()
  last = ''
  recorder?.attach(game)
  scene = ui.mountScene(game, { pause: $('pause'), overlay: $('paused'), resume: $('resume') }, {
    renderFrame() {},
    release() { if (press) { drop(); at = fresh() } },
    suspend(paused) { sound.suspend(paused); if (paused) menu(); else if (screen === 'fight') render() },
    checkpoint: save,
    dirty: () => dirty,
  }, { autoResume: true })
}
mount(runtime.createRuntime(manifest, voyage, 1, saved ?? undefined))
show('title')
if (recorder) debug.recorderPanel(recorder)
buttons.onChange(menu)
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: async () => { await save(); return !!(!dirty || !slot || blocked || refused) } }).catch(() => label('No offline copy in this browser'))
// For the browser tests and the console.
window.stormDeck = { view: () => game.view(), screen: () => screen, busy: () => ending || writing }
