// The shell: saves, screens, taps and keys. The rules live in rules.js, and every change goes through `command`.
import { checkpoints } from './checkpoints.js'
import { debug, input, release, rpgui, runtime, storage, ui } from './sdk.js'
import { FOES, ITEMS, KINDS } from './data.js'
import { BARKS, PEOPLE, questOf } from './quests.js'
import { placeOf, thingOf } from './places.js'
import { beside, campaign, goal, health, here, holds, isEmpty, isOpen, jobsNow, legTo, news, openNow, points, startsAt } from './rules.js'
import { cap, list, nameAt, things, thingName } from './words.js'
import { artReady, face, picture } from './art.js'
import { createMap } from './map.js'
import { createBattle } from './battle.js'
import { createSound } from './sound.js'
import * as screens from './screens.js'
import { commandFor, goodsView } from './goods.js'

const { button } = screens, $ = id => document.getElementById(id)
const manifest = await (await fetch('./game.manifest.json')).json()
const calm = matchMedia('(prefers-reduced-motion: reduce)')
// A browser that blocks storage still plays.
const settings = { sound: true, fast: false }
try { Object.assign(settings, JSON.parse(localStorage.getItem(manifest.id + '/settings'))) } catch { /* the defaults */ }
const keep = () => { try { localStorage.setItem(manifest.id + '/settings', JSON.stringify(settings)) } catch { /* this visit only */ } }
const sound = createSound(settings.sound)
const buttons = input.createBindings({
  id: manifest.id, actions: ['up', 'down', 'left', 'right', 'use', 'bag', 'skills', 'journal', 'goal', 'nextUnit', 'cancel', 'pause'],
  labels: { cancel: 'Close, not now', use: 'Use, talk, go on', goal: 'Walk there', nextUnit: 'Next foe', pause: 'Menu, close' },
})
input.touchStyle(buttons); void buttons.learnKeyboard()
// The buttons that work now, for the How to play list.
const keyLine = () => input.connectedPad()
  ? buttons.text('Gamepad: the stick walks, and picks buttons in a menu. {use} uses what is next to you, {bag} bag, {skills} skills, {journal} journal, {goal} walk there, {cancel} closes a screen, {pause} menu. In a fight, {nextUnit} picks a target.', 'pad')
  : buttons.text('Keys: {up} {left} {down} {right} walk, {use} uses what is next to you, {bag} bag, {skills} skills, {journal} journal, {goal} walk there, {pause} opens or closes the menu. In a fight: 1 to 9 pick a skill, {nextUnit} a target, {use} uses it.')
// A finger going down may not start sound, only one coming up. Every tap tries, because a phone call can stop it.
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => sound.unlock(), { capture: true })

// ---- Saves. An older copy is kept every few commands, so a damaged save can go back. ----
let slot = null, revision = 0, saved = null, damaged = false, refused = false, blocked = false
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
const label = text => { $('save').textContent = text ?? (refused ? 'Not saving' : slot ? 'Saved' : 'Not saved: this browser blocks storage') }
label()
// The label is only on the title, unless something is wrong.
const unsaved = on => document.body.classList.toggle('unsaved', on)
unsaved(!slot)

let game, scene, s
const saves = storage.createSaveQueue({
  slot,
  snapshot: () => ({ ...game.snapshot(revision + 1), savedAt: Date.now() }),
  saved(snapshot) { revision = snapshot.revision; label(); unsaved(false) },
  conflict() {
    blocked = true
    label('Another tab is playing this game. Reload to go on here.')
    document.body.classList.add('blocked')
  },
  error(error) { recorder?.error(error); label('Could not save'); unsaved(true) },
})
const save = () => !refused && saves.save()

// One player choice. Returns the events it caused, or null when the rules refuse it.
function command(type, args = null) {
  if (blocked || refused || game.paused || !campaign.legal(s, { type, args })) return null
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args })
  if (!game.step()) return null
  s = game.view()
  save()
  return s.events
}

// ---- What is on the screen ----
const map = createMap(document.querySelector('canvas'))
let screen = 'title', sheet = null, talk = null, sure = false, note = damaged ? (saved ? 'Your save was damaged. You are back at an earlier point.' : 'Your save was damaged and could not be repaired.') : ''
const starting = ui.askFirst()
function show(next) {
  screen = next
  starting.clear()
  $('app').dataset.screen = next
  $('map').hidden = next !== 'map'
  $('battle').hidden = next !== 'battle'
  $('page').hidden = next === 'map' || next === 'battle'
  if (next === 'map') { map.layout(); map.read(s); hud() } else close()
  if (next === 'battle') { $('stage').dataset.bg = placeOf(s.map).bg; fight.open(s) }
  if (!$('page').hidden) { ui.patch($('page'), next === 'title' ? screens.title(s, { note, refused, history: !!slot && !blocked && revision > 0, sound: settings.sound }) : next === 'classes' ? screens.classes(s.phase !== 'new') : screens.over(s)); $('page').scrollTop = 0 }
  recorder?.scene(next, { map: s.map })
}
const current = () => s.phase === 'new' ? 'title' : s.phase

function hud() {
  if (screen !== 'map') return
  const left = s.party.reduce((n, p) => n + points(s, p.id), 0), fresh = news(s).length, a = near()
  ui.patch($('where'), `<b>${placeOf(s.map).name}</b><span class="purse">${s.bag.cash} coins</span>${s.party.map(p => { const { hp, max } = health(s, p.id); return `<span class="bar ${hp / max < 0.35 ? 'low' : ''}" title="${hp} of ${max} health"><i style="width:${hp / max * 100}%"></i></span>` }).join('')}`)
  ui.patch($('card'), screens.card(s))
  ui.patch($('tools'), `${button('Bag', 'open', { sheet: 'bag' })}${button(`Skills${left ? ` <em>${left}</em>` : ''}`, 'open', { sheet: 'skills' })}${button(`Journal${fresh ? ` <em>${fresh}</em>` : ''}`, 'open', { sheet: 'journal' })}${a ? button(a[1], 'near', {}, { cls: 'main' }) : ''}`)
}
// The thing next to the player that is most worth a button, and what the button says.
function near() {
  const verb = t => { const path = s.map + '/' + t.id; return t.to ? (t.up ? 'Go up' : 'Go down') : t.kind === 'foe' ? 'Fight' : t.loot ? !isOpen(s, path) && 'Open' : t.gather ? !isEmpty(s, path) && 'Gather' : t.kind === 'person' ? 'Talk' : t.rest === true || (t.rest && holds(s, t.rest)) ? 'Rest' : t.craft ? 'Make' : 'Look' }
  const steps = new Set(openNow(s).map(o => o.step.at)), all = beside(s).map(t => [t, verb(t)]).filter(x => x[1])
  return all.find(([t]) => steps.has(s.map + '/' + t.id)) ?? all[0]
}

// ---- Sheets over the map ----
function open(name, more = {}) { sheet = { name, who: 'hero', ...sheet, ...more, name }; wrong = ''; sure = false; $('sheet').hidden = name in GOODS; $('goods').hidden = !(name in GOODS); drawSheet(); $('sheet').scrollTop = 0; (name in GOODS ? $('goods').querySelector('[data-key]') : $('sheet').querySelector('.close'))?.focus({ preventScroll: true }) }
function close() { sheet = null; $('sheet').hidden = $('goods').hidden = true; if (screen === 'map') canvasFocus() }
const canvasFocus = () => document.activeElement?.blur()
const SHEETS = { skills: 'skillsScreen', journal: 'journalScreen' }
// The bag, the chest, the shops and crafting are item screens of the SDK, with the sound each choice makes.
const GOODS = { bag: 1, chest: 1, shop: 1, craft: 1 }, NOISE = { buy: 'found', sell: 'found', craft: 'made', upgrade: 'made', salvage: 'made', eat: 'heal' }
let wrong = ''
const goods = rpgui.itemScreen($('goods'), {
  cannot: wish => { const c = commandFor(s, sheet, wish); return typeof c === 'string' ? c : null },
  label: (wish, thing) => wish.from === 'shop' ? `Buy for ${thing.price}` : wish.to === 'shop' ? `Sell one for ${ITEMS[s.bag.items.find(i => i.id === thing.id).key].sell}` : thing.kind === 'Improve' ? 'Improve' : thing.kind === 'Take apart' ? 'Take apart' : wish.to === 'vault' ? 'Put in' : null,
  ask(wish) {
    const c = commandFor(s, sheet, wish)
    wrong = typeof c === 'string' ? c : ''
    if (wrong) return drawSheet()
    change(...c, NOISE[c[0]], c[0] === 'craft' && `Made: ${ITEMS[c[1].key].name}.`)
  },
  tab: who => { sheet.who = who; wrong = ''; drawSheet() },
  close: () => close(),
})
function drawSheet() {
  if (!sheet) return
  if (sheet.name in GOODS) return goods.draw({ ...goodsView(s, sheet), wrong })
  $('sheet').dataset.name = sheet.name
  ui.patch($('sheet'), sheet.name === 'menu' ? screens.menuScreen(s, { ...settings, sure, keys: keyLine() }) : screens[SHEETS[sheet.name]](s, sheet))
}
function dialog(html) { $('pick').innerHTML = html; if (!$('pick').open) $('pick').showModal(); $('pick').scrollTop = 0 }

// ---- Short messages at the top of the map ----
let lines = []
function tell(html, cls = '') {
  const mine = { html, cls, key: ++tell.n }
  lines = [...lines.slice(-3), mine]
  drawLines()
  setTimeout(() => { lines = lines.filter(x => x !== mine); drawLines() }, 4200)
}
tell.n = 0
const drawLines = () => ui.patch($('told'), lines.map(x => `<p class="${x.cls}" data-key="${x.key}">${x.html}</p>`).join(''))
// The news in a list of events. A finished story line is kept back for its own dialog.
let chapter = null
function report(events) {
  let fresh = []
  for (const e of events) {
    if (e.type === 'reward') { const got = [...things(e.items), e.coin > 0 && e.coin + ' coins', e.xp && e.xp + ' experience'].filter(Boolean); if (got.length) { tell('Got ' + list(got) + '.', 'good'); sound.play('found') } }
    if (e.type === 'quest' && !e.step) tell('New in the journal: ' + questOf(e.quest).title)
    if (e.type === 'quest' && e.end) { if (questOf(e.quest).kind === 'road') chapter = e.quest; else { tell(`Finished: ${questOf(e.quest).title}`, 'gold'); sound.play('level') } }
    if (e.type === 'award') tell('Award: ' + screens.awardName(e.id), 'gold')
    if (e.type === 'learned') tell(`You can make a ${ITEMS[e.key].name.toLowerCase()} now.`, 'good')
    if (e.type === 'news') fresh = e.things
    if (e.type === 'rest') { tell('Rested. Everybody is at full health, and what you gathered has grown back.', 'good'); sound.play('heal') }
    if (e.type === 'woke') tell(`You wake up. Everybody is at full health.`)
  }
  const noted = fresh.filter(path => thingOf(path).news)
  if (chapter) chapter = { quest: chapter.quest ?? chapter, fresh: noted }
  else for (const path of noted) tell(`${placeOf(path.split('/')[0]).name}: ${thingOf(path).news}`, 'new')
}
function endChapter() {
  if (!chapter || s.phase !== 'map' || talk) return
  const { quest, fresh } = chapter
  chapter = null
  sound.play('level')
  dialog(screens.chapter(s, quest, fresh))
}
// After any command on the map: redraw what may have changed.
function after(events) { if (!events) return false; report(events); map.read(s); hud(); drawSheet(); return true }

// ---- Walking. A tap cancels what the player was on the way to. ----
let trip = 0
async function walk(leg, mine) {
  if (!leg.path.length) return true
  const from = { x: s.x, y: s.y }
  const events = command('walk', { x: leg.path.at(-1).x, y: leg.path.at(-1).y })
  if (!events) return false
  const path = events.find(e => e.type === 'walk').path
  report(events)
  const going = map.go(path, from)
  map.read(s)
  const steps = setInterval(() => sound.play('step'), 270)
  await going
  clearInterval(steps)
  map.read(s)
  hud()
  return trip === mine
}
/** Goes to a thing, through stairs if it has to, and uses it. Stops in front of a fight. */
async function visit(path) {
  const mine = ++trip
  for (let i = 0; i < 12; i++) {
    const leg = legTo(s, path)
    if (!leg) return tell('There is no way there yet.')
    if (!await walk(leg, mine)) return
    if (leg.last || leg.thing.kind === 'foe') return use(leg.thing)
    travel(command('use', { id: leg.thing.id }))
    await new Promise(done => setTimeout(done, 260))
    if (trip !== mine) return
  }
}
function travel(events) {
  if (!after(events)) return
  $('map').classList.remove('arrive'); void $('map').offsetWidth; $('map').classList.add('arrive')
}

// ---- Using a thing: a story step first, then a job, then what the thing is for ----
function use(t) {
  const path = s.map + '/' + t.id, step = openNow(s).find(o => o.step.at === path && !o.step.when && !o.step.choices?.some(c => c.when))
  if (step && !step.missing.length) return tellStep(step)
  const doing = [t.craft && button(t.craft === 'pot' ? 'Brew something' : 'Make something', 'open', { sheet: 'craft' }, { cls: 'main' }), t.shop && button('Shop', 'open', { sheet: 'shop', shop: t.shop }),
    (t.rest === true || (t.rest && holds(s, t.rest))) && button('Rest', 'rest', { id: t.id }, { cls: 'main' }), t.chest && button('Open the chest', 'open', { sheet: 'chest' }), t.who === 'hesk' && s.party.some(p => p.taken.length) && button('Forget skills', 'respec')].filter(Boolean)
  const job = jobsNow(s).find(q => q.by === path)
  // A job on offer never closes the shop or the forge of whoever has it.
  if (job) return say(job.offer, [button('Take the job', 'take', { quest: job.id }, { cls: 'main' }), button('Not now', 'hush'), ...doing.map(b => b.replace('class="main"', 'class=""'))])
  if (t.kind === 'foe') return dialog(foeCard(t))
  if (t.to) return travel(command('use', { id: t.id }))
  if (t.loot && !isOpen(s, path)) return void after(command('use', { id: t.id }))
  if (t.gather) { if (isEmpty(s, path)) return tell('Nothing left here. It grows back when you rest.'); return void after(command('use', { id: t.id })) }
  if (t.jobs) return board()
  const text = t.kind === 'person' ? t.text ?? BARKS[t.who].find(([rule]) => holds(s, rule))[1] : t.kind === 'hearth' ? (holds(s, t.lit) ? 'The fire is steady. A good place to sit down.' : 'Cold stones and old ash.') : t.kind === 'camp' ? 'A bedroll and a small fire. It will do.' : t.text ?? (t.loot ? 'Empty.' : cap(thingName(t)) + '.')
  say([[t.kind === 'person' ? t.who : '', text]], doing.length ? [...doing, button('Leave', 'hush')] : null)
}
const foeCard = t => `<h2>${t.label}</h2><div class="foes">${t.foes.map(k => `<div>${picture(FOES[k].art, 96)}<b>${FOES[k].name}</b><small>${FOES[k].weak.length ? 'Weak to ' + list(FOES[k].weak.map(x => KINDS[x])) : ''}</small></div>`).join('')}</div>
  <p class="dim">${t.boss ? 'A big one. There is no running from this fight.' : t.again ? 'They come back after you rest.' : 'Once beaten, they stay gone.'}${startsAt(s, s.map + '/' + t.id) < 1 ? ` Still hurt from last time: ${Math.round(startsAt(s, s.map + '/' + t.id) * 100)}% health.` : ''} ${s.party.some(p => p.share < 0.6) ? '<b class="warn">Somebody in the party is hurt.</b>' : ''}</p>
  <div class="pair">${button('Fight', 'fight', { id: t.id }, { cls: 'main' })}${button('Not yet', 'shut')}</div>`
function board() {
  const jobs = jobsNow(s)
  dialog(`<h2>Notice board</h2>${jobs.length ? jobs.map(q => `<p><b>${q.title}.</b> ${q.summary} <small class="dim">Ask ${nameAt(q.by)}, ${placeOf(q.by.split('/')[0]).name}.</small></p>`).join('') : '<p>One notice, from last winter: "Lost: one glove. Found: one glove. See Hesk."</p>'}${button('Close', 'shut', {}, { cls: 'main' })}`)
}

// ---- Talking: one line at a time, then the choices ----
function tellStep({ quest, step }) {
  const finish = choice => {
    const events = command('quest', { quest: quest.id, step: step.id, ...(choice && { choice: choice.id }) })
    if (!events) return hush()
    if (step.id === 'ring') sound.play('bell')
    if (step.id === 'light') sound.play('fire')
    after(events)
    say([...(choice?.reply ? [['', choice.reply]] : []), ...(choice?.then ?? []), ...(step.then ?? [])], null)
  }
  if (!step.choices) return say(step.say ?? [], null, () => finish())
  say(step.say ?? [], step.choices.map(c => button(c.label, 'choose', { choice: c.id })))
  talk.choose = id => { const c = step.choices.find(x => x.id === id); if (c.retry) { talk.lines = [['', c.reply]]; talk.i = 0; drawTalk() } else finish(c) }
}
/** Shows lines, then `choices` or a last button. `then` runs after the last line. */
function say(lines, choices, then) {
  talk = { lines, i: 0, choices, then }
  if (!lines.length) return then ? then() : hush()
  trip++
  close()
  drawTalk()
}
function drawTalk() {
  const [who, text] = talk.lines[talk.i], last = talk.i === talk.lines.length - 1, p = PEOPLE[who]
  $('talk').hidden = false
  $('app').classList.add('talking')
  ui.patch($('talk'), `<div class="box ${p ? '' : 'plain'}" data-do="more" data-key="line">${p ? face(p.art, 84) : ''}<div>${p ? `<h3>${p.name}</h3>` : ''}<p>${text}</p></div></div>
    <div class="answers">${last && talk.choices ? talk.choices.join('') : button(last ? 'Go on' : 'Next', 'more', {}, { cls: 'main' }) + (talk.lines.length - talk.i > 2 ? button('Skip', 'last') : '')}</div>`)
  sound.play('talk')
  $('live').textContent = (p ? p.name + ': ' : '') + text
}
function hush() { talk = null; $('talk').hidden = true; $('app').classList.remove('talking'); endChapter() }

// ---- Fights ----
// A won fight can finish a story step. That news waits for the map.
let won = []
const fight = createBattle({ stage: $('stage'), panel: $('panel'), sound: sound.play, settings, say: text => { $('live').textContent = text }, send: args => {
  const before = structuredClone(s.fight.b.fighters), events = command('act', args)
  if (!events) return
  won.push(...events)
  fight.play(s, events, before)
} })
function startFight(id) {
  const hurt = Object.fromEntries(s.party.map(p => [p.id, health(s, p.id).hp])), left = startsAt(s, s.map + '/' + id), events = command('use', { id })
  if (!events) return
  $('pick').close()
  recorder?.event('fight', { foe: s.fight.foe })
  show('battle')
  // How everybody stood before the foes that were faster had their turns.
  const before = structuredClone(s.fight.b.fighters).map(f => ({ ...f, hp: hurt[f.id] ?? Math.max(1, Math.round(f.stats.maxHp * left)), ward: 0, statuses: [], reeling: false }))
  fight.play(s, events.filter(e => e.type !== 'fight'), before)
}

// ---- Buttons ----
const doing = {
  checkpoints: () => checkpoints({ slot, saves, revision, usable, describe: state => {
    if (state.phase === 'new') return 'New journey'
    return placeOf(state.map).name + ' · ' + (goal(state)?.step.title ?? 'The road is quiet')
  } }),
  continue: () => { show(current()); if (s.phase === 'map') map.read(s) },
  title: () => { note = ''; show('title') },
  classes() { if (screen === 'map' && !starting.tap('classes')) { sure = true; return drawSheet() } show('classes') },
  // The refused save moves to slot.archived() and a new game takes its place.
  async renew() {
    try { await storage.startOver(slot, runtime.createRuntime(manifest, campaign, 1), revision); return location.reload() } catch (error) { recorder?.error(error) }
    note = 'Could not start again. Reload and retry.'
    show('title')
  },
  begin({ cls }) {
    // A double tap on New game can land here, so a game under way is only replaced when asked twice.
    if (s.phase !== 'new' && !starting.tap('begin ' + cls)) return ui.patch($('page'), screens.classes(true, cls))
    mount(runtime.createRuntime(manifest, campaign, Math.floor(Math.random() * 2 ** 31)))
    const events = command('begin', { cls })
    if (!events) return
    show('map')
    say([['', 'The letter said: warden wanted, Emberford, bed and soup included, bring a coat. You brought a coat.'], ['', 'It is not enough coat. There is no smoke over the village. The inn has a light in one window.']], null)
  },
  roam: () => { if (command('roam')) show('map') },
  sound() { settings.sound = !settings.sound; sound.set(settings.sound); keep(); screen === 'title' ? show('title') : drawSheet() },
  fast() { settings.fast = !settings.fast; keep(); drawSheet() },
  open: ({ sheet, shop }) => { if (talk) hush(); trip++; open(sheet, shop && { shop }) },
  close, shut: () => $('pick').close(),
  controls: () => { void input.openControls(buttons) },
  who: ({ who }) => { sheet.who = who; drawSheet() },
  near: () => { const a = near(); if (a) { trip++; use(a[0]) } },
  walkTo({ at, quest }) { close(); if (quest && command('pin', { quest })) { map.read(s); hud() } visit(at) },
  pin: ({ quest }) => after(command('pin', { quest })),
  fight: ({ id }) => startFight(id),
  // Talk
  more() { if (!talk) return; if (talk.i < talk.lines.length - 1) { talk.i++; drawTalk() } else if (!talk.choices) { const { then } = talk; if (then) then(); else hush() } },
  last() { talk.i = talk.lines.length - 1; drawTalk() },
  choose: ({ choice }) => talk.choose(choice), hush,
  take({ quest }) { hush(); after(command('take', { quest })) },
  rest({ id }) { hush(); after(command('rest', { id })) },
  respec() { hush(); let any; for (const p of s.party) any = command('respec', { who: p.id }) || any; if (any) { hud(); tell('Everybody has their skill points back.'); open('skills') } },
  learn: ({ who, node }) => change('learn', { who, node }, 'level'),
  // Fight
  next() { const events = command('next'); if (!events) return; const seen = s.phase, all = [...won, ...events]; won = []; show(seen); if (seen === 'map') { after(all); endChapter() } else chapter = null },
  lesson: ({ id }) => { if (command('lesson', { id })) fight.draw(s) },
  ...fight.do,
}
function change(type, args, noise = 'tap', text) { if (!after(command(type, args))) return; sound.play(noise); if (text) tell(text, 'good') }
document.addEventListener('click', e => {
  const button = e.target.closest?.('[data-do]')
  if (!button || button.disabled) return
  if (!['more', 'use'].includes(button.dataset.do)) sound.play('tap')
  doing[button.dataset.do]({ ...button.dataset })
})
$('pick').addEventListener('click', e => { if (e.target === $('pick')) $('pick').close() })
// B on a pad asks the window to close, which a script has to do itself.
$('pick').addEventListener('cancel', () => $('pick').close())
$('pause').addEventListener('click', () => doing.open({ sheet: 'menu' }))
document.querySelector('canvas').addEventListener('click', e => {
  if (talk || sheet || game.paused) return
  const box = e.target.getBoundingClientRect(), c = map.pick(e.clientX - box.left, e.clientY - box.top)
  if (c.thing) return void visit(s.map + '/' + c.thing.id)
  if (campaign.legal(s, { type: 'walk', args: { x: c.x, y: c.y } })) walk({ path: [{ x: c.x, y: c.y }] }, ++trip)
})

// ---- Keys and pad ----
const WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
/** One action from a key or a pad button. False leaves it to the browser, or lets the pad press the button it is on. */
function press(name, event) {
  const at = document.activeElement?.closest?.('button,summary')
  // A pad presses the button it is on. On the skill already picked, it goes ahead and uses it.
  if (name === 'pause') {
    if ($('pick').open || (!game.paused && screen !== 'map' && screen !== 'battle')) return false
    event?.stopImmediatePropagation() // ui.mountScene would pause on Escape as well.
    if (game.paused) return event ? scene.resume() : false // It goes on with Start by itself.
    if (screen === 'battle' || talk) return scene.pause()
    return sheet ? close() : doing.open({ sheet: 'menu' })
  }
  if (game.paused || (name === 'use' && !event && at && !at.matches('.skills .on'))) return false
  if (name === 'use' && event?.repeat) return
  if ($('pick').open) return name === 'use' ? $('pick').querySelector('button.main')?.click() : name === 'cancel' ? $('pick').close() : false
  if (screen === 'battle') {
    // Tab still walks the buttons for somebody who is on one.
    if (name === 'nextUnit' && !(event?.code === 'Tab' && (at || event.shiftKey))) return fight.next(1)
    return name === 'use' ? $('panel').querySelector('.go button')?.click() : false
  }
  if (screen !== 'map') return false
  // The key that opens a sheet closes it too.
  if (name === 'cancel' || sheet && name === sheet.name) return sheet ? close() : talk?.choices && talk.i === talk.lines.length - 1 ? $('talk').querySelector('[data-do=hush]')?.click() : false
  if (talk) return name !== 'use' || (talk.choices && talk.i === talk.lines.length - 1) ? false : doing.more()
  if (sheet) return false
  if (WAYS[name]) {
    const [x, y] = WAYS[name]
    if (map.busy) return
    const to = here(s).find(t => t.solid && t.x === s.x + x && t.y === s.y + y)
    if (!to) walk({ path: [{ x: s.x + x, y: s.y + y }] }, ++trip)
    else if (!event?.repeat) use(to)
  } else if (name === 'use') { if (!near()) return false; doing.near() }
  else if (name === 'goal') { const o = goal(s); if (o) visit(o.step.at) }
  else if (['bag', 'skills', 'journal'].includes(name)) doing.open({ sheet: name })
  else return false
}
input.listen(buttons, {
  go: press,
  menu: () => document.querySelector('dialog[open]') ?? (!$('paused').hidden ? $('paused') : sheet ? sheet.name in GOODS ? $('goods') : $('sheet') : talk ? $('talk') : $('app')),
})
// Digits pick from the row of skills.
addEventListener('keydown', e => {
  if (screen !== 'battle' || game.paused || e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return
  e.preventDefault()
  fight.number(+e.key)
})
const named = () => { document.querySelector('canvas').setAttribute('aria-label', 'The map. ' + buttons.text('Walk with {up} {left} {down} {right}. {use} uses what is next to you.')); drawSheet() }
addEventListener('resize', () => { map.layout(); if (screen === 'battle') fight.draw() })
const style = () => { map.still(calm.matches) }
calm.addEventListener('change', style)
style()

// Null unless the page was opened with ?log or ?debug.
const recorder = debug.createRecorder({ id: manifest.id, build: manifest.version })
function mount(next) {
  scene?.dispose()
  game = next
  game.resume()
  s = game.view()
  recorder?.attach(game)
  // Leaving the page pauses, coming back goes on. The Menu button is a sheet of its own.
  scene = ui.mountScene(game, { pause: document.createElement('button'), overlay: $('paused'), resume: $('resume') }, {
    renderFrame(now) { if (screen === 'map') map.draw(now) },
    release() {},
    // A pause ends any animation at its result, so nothing is half done when the player comes back.
    suspend(paused) { sound.suspend(paused); if (paused) { map.cut(); if (screen === 'battle') fight.settle() } },
    checkpoint: saves.flush,
    dirty: () => saves.dirty,
  }, { autoResume: true })
}
mount(runtime.createRuntime(manifest, campaign, 1, saved ?? undefined))
show('title')
if (recorder) debug.recorderPanel(recorder)
artReady.then(() => { if (screen === 'map') map.layout() })
named(); buttons.onChange(named)
// A newer version waits until every tab is closed, unless the player takes it here.
release.updateButton({ when: () => screen === 'title', save: () => !slot || blocked || refused || save() }).catch(() => label('No offline copy in this browser'))
// For the browser tests and the console.
window.emberRoad = { view: () => game.view(), busy: () => map.busy || fight.busy, screen: () => screen, where: id => map.where(id) }
