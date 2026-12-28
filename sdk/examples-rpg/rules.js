// The campaign: walking, talking, quests, the bag, crafting, skills, and starting and ending fights.
// Every player choice is one command, so the same seed and commands always give the same game.
// Nothing here knows about the screen.
import { achievements, characters, combat, inventory, loot, onboarding, progression, quests, runtime } from './sdk.js'
import { BAG, CAP, CLASSES, FOES, FRIENDS, ITEMS, RANK, SHOPS, SKILLS, SLOTS, STATUSES, TREE, XP } from './data.js'
import { EPILOGUE, QUESTS, ROAD } from './quests.js'
import { PLACES, START, placeOf, routeTo, thingOf, thingsNow, walkableNow } from './places.js'

export const { party } = combat
export const BATTLE = { skills: SKILLS, statuses: STATUSES, foes: Object.fromEntries(Object.entries(FOES).map(([k, f]) => [k, { moves: f.moves, phases: f.phases }])) }
export const tree = progression.skillTree(TREE)
export const nodeOf = id => TREE.find(n => n.id === id)

// ---- What is true right now ----
export const levelOf = s => 1 + progression.levelOf(s.xp, XP)
export const count = (s, key, place) => s.bag.items.reduce((n, i) => n + (i.key === key && !i.slot && (!place || i.place === place) ? i.count : 0), 0)
/** What the game itself knows. The quest module adds what the story has set. */
const gameFacts = s => ({
  flags: [...s.flags, ...s.down.map(id => 'down:' + id)],
  metrics: { 'nights:wager': s.rests - (s.began.wager ?? s.rests), 'have:lantern': count(s, 'lantern') },
})
export const facts = s => quests.questFacts(QUESTS, s.log, gameFacts(s))
export const holds = (s, rule, known = facts(s)) => !rule || quests.meetsRequirement(rule, known)
export const openNow = s => quests.openSteps(QUESTS, s.log, gameFacts(s))
/** Side jobs somebody has to offer, if that somebody is there. */
export const jobsNow = s => {
  const known = facts(s)
  return quests.availableQuests(QUESTS, s.log, gameFacts(s)).filter(q => { const [map, id] = q.by?.split('/') ?? []; return map && thingsNow(placeOf(map), known).some(t => t.id === id) })
}
export const here = s => thingsNow(placeOf(s.map), facts(s))
/** The things the player can use from where they stand. */
export const beside = s => here(s).filter(t => Math.abs(s.x - t.x) + Math.abs(s.y - t.y) <= 1)
const sees = (s, id) => beside(s).find(t => t.id === id)
export const isOpen = (s, path) => s.flags.includes('open:' + path)
export const isEmpty = (s, path) => s.down.includes(path)
const newsPaths = known => PLACES.flatMap(p => thingsNow(p, known).filter(t => t.news).map(t => p.id + '/' + t.id))
/** New things in old places that the player has not walked up to yet. */
export const news = s => newsPaths(facts(s)).filter(path => !s.seen.includes(path))

// ---- People ----
export const classOf = (s, id) => id === 'hero' ? s.cls : FRIENDS[id].class
export const nameOf = id => id === 'hero' ? 'You' : FRIENDS[id].name
export const worn = (s, id, slot) => s.bag.items.find(i => i.slot === id + ':' + slot)
export const itemOf = (s, id) => s.bag.items.find(i => i.id === id)
export const stoneIn = (s, item) => item?.parts.length ? itemOf(s, item.parts[0]) : undefined
const member = (s, id) => s.party.find(p => p.id === id)
export const treeOf = (s, id) => ({ owner: classOf(s, id), level: levelOf(s), earned: levelOf(s), taken: member(s, id).taken })
export const points = (s, id) => tree.points(treeOf(s, id))
const learn = (s, id, node) => { const n = nodeOf(node), t = treeOf(s, id); return n && !t.taken.includes(n.not) ? tree.learn(t, node) : null }
export const canLearn = (s, id, node) => !!learn(s, id, node)
export const canWear = (s, id, item) => { const d = ITEMS[item.key]; return !!d.slot && (!d.weapon || d.weapon === CLASSES[classOf(s, id)].weapon) }

/** What a worn item adds, upgrades included. */
export function gives(item) {
  const d = ITEMS[item.key], out = { ...d.gives }
  if (item.rank) { const stat = d.slot === 'weapon' ? Object.keys(d.gives)[0] : 'defense'; out[stat] = (out[stat] ?? 0) + item.rank * RANK[d.slot] }
  return out
}
/** Class, level, gear and skills added up, with the skills this person can use in a fight. `swap` tries on another item. */
export function sheet(s, id, swap) {
  const cls = CLASSES[classOf(s, id)], up = levelOf(s) - 1, { taken } = member(s, id)
  const gear = Object.keys(SLOTS).map(slot => swap && ITEMS[swap.key].slot === slot ? swap : worn(s, id, slot)).filter(Boolean)
  const base = Object.fromEntries(Object.entries(cls.base).map(([k, n]) => [k, n + (cls.grow[k] ?? 0) * up]))
  const { stats } = characters.derive(base, [
    ...gear.map(i => ({ source: i.key, mods: Object.entries(gives(i)).map(([stat, value]) => ({ stat, op: 'add', value })) })),
    ...progression.perkModifiers(TREE, taken)])
  for (const k of Object.keys(stats)) stats[k] = Math.round(stats[k])
  const weapon = gear.find(i => ITEMS[i.key].slot === 'weapon'), stone = stoneIn(s, weapon)
  const kind = (stone && ITEMS[stone.key].kind) ?? (weapon && ITEMS[weapon.key].kind) ?? cls.kind
  return { stats, kind, skills: [cls.hit + ':' + kind, ...(FRIENDS[id]?.skills ?? cls.skills), ...TREE.filter(n => n.skill && taken.includes(n.id)).map(n => n.skill)] }
}
const PACK = Object.keys(SKILLS).filter(k => k.startsWith('item:'))
// Health is kept as a share, so putting on better armor never heals or hurts.
export const health = (s, id) => { const { maxHp } = sheet(s, id).stats; return { hp: Math.max(1, Math.round(member(s, id).share * maxHp)), max: maxHp } }

// ---- The bag ----
const bag = (s, action) => { const r = inventory.transact(BAG, s.bag, action); if (r.ok) s.bag = r.state; return r.ok }
const could = (s, ...steps) => inventory.transactBatch(BAG, s.bag, steps).ok
// What does not fit in the bag goes to the chest at the inn.
const grant = (s, items = {}) => { for (const [key, n] of Object.entries(items)) bag(s, { type: 'grant', key, count: n }) }
/** Uses up loose items: a potion drunk, a lantern given. */
function spend(s, key, n = 1) {
  // From the bag first. The chest only fills up what a hand-over is short of.
  for (const place of ['bag', 'vault']) for (const i of s.bag.items) if (i.key === key && !i.slot && i.place === place) { const used = Math.min(n, i.count); i.count -= used; n -= used }
  s.bag.items = s.bag.items.filter(i => i.count)
  s.bag.revision++
}
const dress = (s, id, key) => s.bag.items.push({ id: ++s.bag.serial, key, count: 1, place: 'bag', slot: id + ':' + ITEMS[key].slot, rank: 0, durability: 0, parts: [] })

export const forgeLit = s => holds(s, { flag: 'quest:forge' })
/** What can be made where the player stands: `any` at a cold bench, `forge` once it burns, `pot` at the cauldron. */
export const stations = s => beside(s).flatMap(t => t.craft === 'pot' ? ['pot'] : t.craft ? forgeLit(s) ? ['any', 'forge'] : ['any'] : [])
export const recipes = s => { const known = facts(s); return Object.keys(ITEMS).filter(k => ITEMS[k].recipe).map(key => ({ key, known: holds(s, ITEMS[key].needs, known) })) }
export const lacks = (s, key) => Object.entries(ITEMS[key].recipe).map(([k, n]) => ({ key: k, need: n, have: count(s, k, 'bag') }))

// ---- Fights ----
// One draw of luck after another, with the place in the row kept in the save.
function lucky(s, job) { const rng = runtime.makeRng(s.rng), out = job(rng); s.rng = rng.state(); return out }
// Whatever beat the party stays hurt, a bit more each time, until it is beaten. A player who never crafts still
// gets past it, and one who prepares never notices.
const HURT = 0.2, MOST = 4
/** How much of its health a foe starts with. */
export const startsAt = (s, path) => Math.max(0.1, 1 - (thingOf(path).tires ?? HURT) * (s.hurt[path] ?? 0))
function foeFighter(kind, i, boost = 1, share = 1) {
  const f = FOES[kind], stats = { ...f.stats }
  for (const k of ['maxHp', 'attack', 'power', 'defense']) stats[k] = Math.round(stats[k] * boost)
  return party.makeFighter({ id: 'foe' + i, side: 'foe', kind, stats, weak: f.weak, resist: f.resist, maxStagger: f.stagger, hp: Math.round(stats.maxHp * share),
    skills: [...new Set([...f.moves, ...(f.phases ?? []).flatMap(p => p.moves)].map(m => m.skill))] })
}
function startFight(s, t) {
  const heroes = s.party.map(({ id }) => {
    const { stats, skills } = sheet(s, id)
    return party.makeFighter({ id, side: 'hero', kind: classOf(s, id), stats, skills: [...skills, ...PACK], hp: health(s, id).hp, focus: Math.ceil(stats.maxFocus * 0.6) })
  })
  const { battle, events } = lucky(s, rng => party.startBattle(BATTLE, [...heroes, ...t.foes.map((k, i) => foeFighter(k, i, t.boost, startsAt(s, s.map + '/' + t.id)))], rng, { noFlee: !!t.boss }))
  s.fight = { foe: s.map + '/' + t.id, b: battle, report: null }
  s.phase = 'battle'
  s.events.push({ type: 'fight', foe: s.fight.foe }, ...events)
  foesAct(s)
}
// Foes play their turns at once, so a save is always at a player's choice. The screen replays them from the events.
function foesAct(s) {
  lucky(s, rng => { while (party.upNow(s.fight.b)?.side === 'foe') { const r = party.act(BATTLE, s.fight.b, undefined, rng); s.fight.b = r.battle; s.events.push(...r.events) } })
  if (s.fight.b.result) settleFight(s)
}
// Common finds, and a rare one at least every fourth fight. A unique one is found once.
const FINDS = ['bread', 'bandage', 'red', 'blue', 'bomb'].map(id => ({ id, rare: false })).concat(['stone-fire', 'boots', 'stone-frost', 'gloves'].map(id => ({ id, rare: true, unique: true })))
const fightXp = t => t.foes.reduce((n, kind) => n + Math.round(FOES[kind].xp * (t.boost ?? 1)), 0)
function settleFight(s) {
  const { b, foe } = s.fight, t = thingOf(foe), report = { result: b.result, xp: 0, coin: 0, items: {}, from: levelOf(s), to: levelOf(s) }
  s.fight.report = report
  // Whoever fell gets up again with a quarter of their health.
  for (const p of s.party) { const f = b.fighters.find(x => x.id === p.id); p.share = f.hp > 0 ? f.hp / f.stats.maxHp : 0.25 }
  if (b.result === 'lost') {
    report.coin = -Math.min(25, Math.floor(s.bag.cash * 0.1))
    s.bag.cash += report.coin
    s.lost++
    s.hurt[foe] = Math.min(MOST, (s.hurt[foe] ?? 0) + 1)
    // Half of what the win would teach. Without it, a player who skipped everything could meet a boss they can never beat.
    report.xp = Math.round(fightXp(t) / 2)
    s.xp += report.xp
    report.to = levelOf(s)
  }
  if (b.result !== 'won') return
  delete s.hurt[foe]
  const add = (key, n = 1) => { report.items[key] = (report.items[key] ?? 0) + n }
  report.xp = fightXp(t)
  lucky(s, rng => {
    for (const kind of t.foes) {
      const f = FOES[kind]
      report.coin += f.coin
      // 1.4 means one for sure and a second one four times in ten.
      for (const [key, n] of Object.entries(f.drops)) { const got = Math.floor(n) + (rng() < n % 1 ? 1 : 0); if (got) add(key, got) }
    }
    const find = !t.boss && loot.recover(s.loot, FINDS, 4, rng())
    if (find) { s.loot = find.state; add(find.item.id) }
  })
  s.xp += report.xp
  s.bag.cash += report.coin
  s.won++
  grant(s, report.items)
  if (t.again) s.down.push(foe)
  else s.flags.push('beat:' + foe)
  report.to = levelOf(s)
}
/** Why a fight button is grey, or null. */
export function blocked(s, skill) {
  const { b } = s.fight
  return skill.startsWith('item:') && !count(s, skill.slice(5), 'bag') ? 'none' : party.skillBlocked(BATTLE, b, party.upNow(b)?.id, skill)
}

// ---- Awards ----
const ended = quest => x => +x.known.includes('quest:' + quest)
export const AWARDS = [
  { id: 'fire', name: 'It thinks about it', text: 'Light the cellar hearth', progress: ended('forge') },
  { id: 'note', name: 'One note', text: 'Light the hearth of the works', progress: ended('bell') },
  { id: 'door', name: 'Holding a door', text: 'Beat Aldous', progress: ended('warden') },
  { id: 'end', name: 'The last ember', text: 'Finish the story', progress: ended('ember') },
  { id: 'jobs', name: 'Good neighbor', text: 'Finish all five side jobs', goal: 5, progress: x => QUESTS.filter(q => q.by && x.known.includes('quest:' + q.id)).length },
  { id: 'maker', name: 'Better than bought', text: 'Make 12 things', goal: 12, progress: x => x.s.made },
  { id: 'fights', name: 'Road worn', text: 'Win 25 fights', goal: 25, progress: x => x.s.won },
  { id: 'top', name: 'Nothing left to teach', text: 'Reach level ' + CAP, goal: CAP, progress: x => levelOf(x.s) },
].map(a => ({ goal: 1, ...a }))
const awards = achievements.achievements(AWARDS)
export const awardRows = s => awards({ s, known: facts(s).flags }, s.awards).rows.map((row, i) => ({ ...AWARDS[i], ...row }))

// ---- Moving the story on ----
function pay(s, reward) {
  s.xp += reward.xp ?? 0
  s.bag.cash = Math.max(0, s.bag.cash + (reward.coin ?? 0))
  grant(s, reward.items)
  for (const [key, n] of Object.entries(reward.take ?? {})) spend(s, key, n)
  s.events.push({ type: 'reward', ...reward })
}
function told(s, { rewards, ...event }) { s.events.push({ type: 'quest', ...event }); for (const r of rewards) pay(s, r) }

// Runs after every command: steps the world finishes, friends who join, awards, and what is new in old places.
function advance(s, before) {
  const { log, events } = quests.advanceQuests(QUESTS, s.log, gameFacts(s))
  s.log = log
  for (const e of events) told(s, e)
  const now = facts(s)
  for (const [id, f] of Object.entries(FRIENDS)) if (now.flags.includes(f.joins) && !member(s, id)) {
    s.party.push({ id, share: 1, taken: [] })
    for (const key of f.brings) dress(s, id, key)
    s.events.push({ type: 'joined', who: id })
  }
  if (s.pin && now.flags.includes('quest:' + s.pin)) s.pin = null
  // Something may have appeared where the player stands. Step to the closest free tile.
  const free = walkableNow(placeOf(s.map), now)
  if (!free(s)) Object.assign(s, closest(free, s))
  const there = newsPaths(now), fresh = there.filter(path => !before.includes(path))
  if (fresh.length) s.events.push({ type: 'news', things: fresh })
  if (s.phase === 'map') for (const path of there) {
    const t = thingOf(path)
    if (path.startsWith(s.map + '/') && !s.seen.includes(path) && Math.abs(t.x - s.x) + Math.abs(t.y - s.y) <= 2) s.seen.push(path)
  }
  const got = awards({ s, known: now.flags }, s.awards)
  for (const id of got.added) s.events.push({ type: 'award', id })
  s.awards = got.earned
}
function closest(free, { x, y }) {
  for (let d = 1; d < 40; d++) for (let dy = d; dy >= -d; dy--) for (const dx of [d - Math.abs(dy), Math.abs(dy) - d]) if (free({ x: x + dx, y: y + dy })) return { x: x + dx, y: y + dy }
}
function goTo(s, path) {
  const t = thingOf(path)
  s.map = path.split('/')[0]
  Object.assign(s, t.solid ? closest(walkableNow(placeOf(s.map), facts(s)), t) : { x: t.x, y: t.y })
}

/** The first part of the way to a thing, on this map or another: the steps, the thing at their end, and whether that is the goal. */
export function legTo(s, path) {
  const [map, id] = path.split('/'), known = facts(s), from = { [s.map]: null }, todo = [s.map]
  for (const at of todo) for (const t of thingsNow(placeOf(at), known)) if (t.to && !(t.to.map in from)) { from[t.to.map] = { at, by: t }; todo.push(t.to.map) }
  let thing = thingsNow(placeOf(map), known).find(t => t.id === id), last = true
  if (!thing || !(map in from)) return null
  for (let m = map; m !== s.map; m = from[m].at) { thing = from[m].by; last = false }
  const place = placeOf(s.map), straight = routeTo(place, known, s, thing)
  if (straight) return { path: straight, thing, last }
  // A foe stands in the way. Go up to it.
  const foes = here(s).filter(t => t.kind === 'foe' && t !== thing), open = routeTo({ ...place, things: place.things.filter(t => !foes.includes(t)) }, known, s, thing) ?? []
  const block = open.findIndex(c => foes.some(f => f.x === c.x && f.y === c.y))
  return block < 0 ? null : { path: open.slice(0, block), thing: foes.find(f => f.x === open[block].x && f.y === open[block].y), last: false }
}
/** The step on the goal card: the pinned quest, or the story. */
export function goal(s) {
  const open = openNow(s)
  return open.find(o => o.quest.id === s.pin) ?? open.find(o => o.quest.kind === 'road') ?? open[0] ?? null
}
export const epilogue = s => { const known = facts(s); return EPILOGUE.filter(([rule]) => holds(s, rule, known)).map(([, text]) => text) }
export const roadDone = s => { const { flags } = facts(s); return ROAD.filter(q => flags.includes('quest:' + q)).length }

// ---- First-time explanations, shown the first time each thing matters ----
export const LESSONS = [
  { id: 'plan', prompt: 'The bubble over a foe shows what it will do next, to whom, and for how much. Plan around it.' },
  { id: 'focus', prompt: 'Skills cost focus, the blue number. Strike gives 2 back.' },
  { id: 'speed', prompt: 'The row at the top is the turn order. Faster fighters go first. Everybody goes once a round.' },
  { id: 'weak', prompt: 'It is weak to that. Weak hits do half again as much and fill the white bar under its health.' },
  { id: 'stagger', prompt: 'Its white bar is full, so it reels: it loses its next turn, and takes a quarter more until then.' },
  { id: 'status', prompt: 'The small tags on a fighter are statuses. Tap the fighter to read what they do.' },
  { id: 'taunt', prompt: 'Somebody is guarding. Attacks on one target must aim there. Attacks on everybody still hit everybody.' },
  { id: 'ward', prompt: 'The shield number is a ward. It soaks damage before health does.' },
]
export const lessons = onboarding.guide(LESSONS)

// ---- Commands: `ok` says if it is allowed, `run` does it. ----
const onMap = (s, a) => s.phase === 'map' && !!a && typeof a === 'object'
const at = (s, test) => beside(s).some(test)
const bench = s => at(s, t => t.craft === true)
const loose = (s, id) => { const i = itemOf(s, id); return i?.place === 'bag' && !i.slot ? i : null }
const slotFor = (s, a) => a.who + ':' + ITEMS[itemOf(s, a.id).key].slot
const fitting = (s, a) => [...itemOf(s, a.id).parts.map(part => ({ type: 'detach', id: a.id, part })), { type: 'attach', id: a.id, part: a.part }]
const battleAction = a => a.flee ? { flee: true } : a.pass ? { pass: true } : { skill: a.skill, target: a.target }

const act = {
  begin: {
    ok: (s, a) => s.phase === 'new' && Object.hasOwn(CLASSES, a?.cls),
    run(s, { cls }) {
      s.cls = cls
      s.party = [{ id: 'hero', share: 1, taken: [] }]
      dress(s, 'hero', CLASSES[cls].weapon + '-worn')
      s.phase = 'map'
    },
  },
  walk: {
    ok: (s, a) => onMap(s, a) && Number.isSafeInteger(a.x) && Number.isSafeInteger(a.y) && walkableNow(placeOf(s.map), facts(s))(a) && !!routeTo(placeOf(s.map), facts(s), s, a)?.length,
    run(s, a) { const path = routeTo(placeOf(s.map), facts(s), s, a); s.events.push({ type: 'walk', path }); Object.assign(s, path.at(-1)) },
  },
  // Stairs, a fight, a chest, or something to gather.
  use: {
    ok(s, a) {
      const t = onMap(s, a) && sees(s, a.id), path = t && s.map + '/' + t.id
      return !!t && (!!t.to || t.kind === 'foe' || (!!t.loot && !isOpen(s, path)) || (!!t.gather && !isEmpty(s, path)))
    },
    run(s, { id }) {
      const t = sees(s, id), path = s.map + '/' + id
      if (t.to) { goTo(s, t.to.map + '/' + t.to.at); s.events.push({ type: 'place', map: s.map }) }
      else if (t.kind === 'foe') startFight(s, t)
      else if (t.loot) { const { coin, ...items } = t.loot; s.flags.push('open:' + path); pay(s, { coin, items }) }
      else { s.down.push(path); pay(s, { items: t.gather }) }
    },
  },
  // Finish a step at the thing the player stands beside.
  quest: {
    ok(s, a) {
      const o = onMap(s, a) && openNow(s).find(x => x.quest.id === a.quest && x.step.id === a.step), [map, id] = o?.step?.at.split('/') ?? []
      return !!o && !o.step.when && !o.step.choices?.some(c => c.when) && map === s.map && !!sees(s, id) && quests.finishStep(QUESTS, s.log, a.quest, a.step, a.choice, gameFacts(s)).ok
    },
    run(s, a) { const r = quests.finishStep(QUESTS, s.log, a.quest, a.step, a.choice, gameFacts(s)); s.log = r.log; told(s, r.event) },
  },
  // Side jobs come from the person who has them. The notice board only says where to look.
  take: {
    ok(s, a) { const q = onMap(s, a) && jobsNow(s).find(x => x.id === a.quest); return !!q && at(s, t => s.map + '/' + t.id === q.by) },
    run(s, { quest }) { s.log = quests.startQuest(QUESTS, s.log, quest, gameFacts(s)); s.began[quest] = s.rests; s.events.push({ type: 'quest', quest }) },
  },
  rest: {
    ok: (s, a) => { const t = onMap(s, a) && sees(s, a.id); return !!t?.rest && (t.rest === true || holds(s, t.rest)) },
    run(s, { id }) { for (const p of s.party) p.share = 1; s.down = []; s.rests++; s.camp = s.map + '/' + id; s.events.push({ type: 'rest' }) },
  },
  // Fights
  act: {
    ok: (s, a) => s.phase === 'battle' && !s.fight.report && !!a && typeof a === 'object' && (a.flee === true || a.pass === true || (typeof a.skill === 'string' && !blocked(s, a.skill))) && party.canAct(BATTLE, s.fight.b, battleAction(a)),
    run(s, a) {
      const r = lucky(s, rng => party.act(BATTLE, s.fight.b, battleAction(a), rng))
      s.fight.b = r.battle
      s.events.push(...r.events)
      if (a.skill?.startsWith('item:')) spend(s, a.skill.slice(5))
      foesAct(s)
    },
  },
  next: {
    ok: s => s.phase === 'battle' && !!s.fight.report,
    run(s) {
      const { result } = s.fight.report
      s.fight = null
      s.phase = 'map'
      if (result === 'lost') { for (const p of s.party) p.share = 1; goTo(s, s.camp); s.events.push({ type: 'woke' }) }
      if (!s.ended && holds(s, { flag: 'quest:ember' })) { s.ended = true; s.phase = 'over' }
    },
  },
  roam: { ok: s => s.phase === 'over', run(s) { s.phase = 'map' } },
  // Bag. Every change goes through the inventory module, which refuses anything that does not add up.
  equip: {
    ok(s, a) { const i = onMap(s, a) && member(s, a.who) && itemOf(s, a.id); return !!i && canWear(s, a.who, i) && i.slot !== slotFor(s, a) && could(s, { type: 'equip', id: a.id, slot: slotFor(s, a) }) },
    run(s, a) { bag(s, { type: 'equip', id: a.id, slot: slotFor(s, a) }) },
  },
  unequip: { ok: (s, a) => onMap(s, a) && could(s, { type: 'unequip', id: a.id }), run(s, { id }) { bag(s, { type: 'unequip', id }) } },
  // One stone in a weapon. The old one comes out.
  fit: { ok: (s, a) => onMap(s, a) && ITEMS[loose(s, a.part)?.key]?.type === 'stone' && !!itemOf(s, a.id) && could(s, ...fitting(s, a)), run(s, a) { for (const step of fitting(s, a)) bag(s, step) } },
  craft: {
    ok: (s, a) => onMap(s, a) && typeof a.key === 'string' && Object.hasOwn(ITEMS, a.key) && !!ITEMS[a.key].recipe && holds(s, ITEMS[a.key].needs) && stations(s).includes(ITEMS[a.key].make) && could(s, { type: 'craft', key: a.key }),
    run(s, { key }) { bag(s, { type: 'craft', key }); s.made++; s.events.push({ type: 'made', key }) },
  },
  upgrade: { ok: (s, a) => onMap(s, a) && bench(s) && forgeLit(s) && could(s, { type: 'upgrade', id: a.id }), run(s, { id }) { bag(s, { type: 'upgrade', id }) } },
  salvage: {
    ok: (s, a) => onMap(s, a) && bench(s) && !!loose(s, a.id) && !itemOf(s, a.id).parts.length && could(s, { type: 'salvage', id: a.id }),
    run(s, { id }) {
      const { key } = itemOf(s, id), flag = ITEMS[key].needs?.flag
      bag(s, { type: 'salvage', id })
      // Taking a thing apart shows how it is made.
      if (flag?.startsWith('learned:') && !s.flags.includes(flag)) { s.flags.push(flag); s.events.push({ type: 'learned', key }) }
    },
  },
  buy: { ok: (s, a) => onMap(s, a) && at(s, t => SHOPS[t.shop]?.includes(a.key)) && could(s, { type: 'buy', key: a.key }), run(s, { key }) { bag(s, { type: 'buy', key }) } },
  sell: { ok: (s, a) => onMap(s, a) && at(s, t => t.shop) && !!loose(s, a.id) && could(s, { type: 'sell', id: a.id }), run(s, { id }) { bag(s, { type: 'sell', id }) } },
  store: { ok: (s, a) => onMap(s, a) && at(s, t => t.chest) && could(s, { type: 'store', id: a.id }), run(s, { id }) { bag(s, { type: 'store', id }) } },
  withdraw: { ok: (s, a) => onMap(s, a) && at(s, t => t.chest) && could(s, { type: 'withdraw', id: a.id }), run(s, { id }) { bag(s, { type: 'withdraw', id }) } },
  eat: {
    ok: (s, a) => onMap(s, a) && count(s, 'bread', 'bag') > 0 && s.party.some(p => p.share < 1),
    run(s) { spend(s, 'bread'); for (const p of s.party) p.share = Math.min(1, p.share + ITEMS.bread.use) },
  },
  // Skills
  learn: { ok: (s, a) => onMap(s, a) && !!member(s, a.who) && canLearn(s, a.who, a.node), run(s, { who, node }) { member(s, who).taken = learn(s, who, node).taken } },
  respec: { ok: (s, a) => onMap(s, a) && !!member(s, a.who)?.taken.length && at(s, t => t.who === 'hesk'), run(s, { who }) { member(s, who).taken = [] } },
  // Small things the screen remembers in the save
  pin: { ok: (s, a) => onMap(s, a) && openNow(s).some(o => o.quest.id === a.quest) && s.pin !== a.quest, run(s, { quest }) { s.pin = quest } },
  lesson: { ok: (s, a) => s.phase !== 'new' && LESSONS.some(l => l.id === a?.id) && !s.lessons.includes(a.id), run(s, { id }) { s.lessons = lessons.complete(s.lessons, id) } },
}

// ---- Saves ----
const GAME_FLAGS = new Set([...PLACES.flatMap(p => p.things.flatMap(t => t.kind === 'foe' && !t.again ? ['beat:' + p.id + '/' + t.id] : t.loot ? ['open:' + p.id + '/' + t.id] : [])),
  ...Object.values(ITEMS).map(d => d.needs?.flag).filter(f => f?.startsWith('learned:'))])
/** Every flag and number the game itself can set, for `checkQuests` and `checkPlaces`. */
export const GAME_FACTS = [...GAME_FLAGS, ...PLACES.flatMap(p => p.things.filter(t => t.again).map(t => 'down:' + p.id + '/' + t.id)), 'nights:wager', 'have:lantern']

const int = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi
function check(s) {
  const need = (ok, what) => { if (!ok) throw Error('Unreadable Ember Road save: ' + what) }
  const list = (v, ok) => Array.isArray(v) && new Set(v).size === v.length && v.every(ok)
  const thing = path => typeof path === 'string' && path.split('/').length === 2 ? thingOf(path) : undefined
  const answers = (step, e) => step && (step.choices ? step.choices.some(c => c.id === e.choice && !c.retry) : e.choice === undefined)
  need(s && s.v === 1 && ['new', 'map', 'battle', 'over'].includes(s.phase) && int(s.rng, 0, 2 ** 32), 'phase')
  need(int(s.xp, 0, 1e6) && [s.rests, s.won, s.lost, s.made].every(n => int(n, 0, 1e6)) && typeof s.ended === 'boolean' && Array.isArray(s.events) && s.events.every(e => typeof e?.type === 'string'), 'numbers')
  for (const [id, path] of Object.entries(quests.readQuestLog(s.log).paths)) { const q = QUESTS.find(x => x.id === id); need(q && path.every(e => answers(q.steps.find(x => x.id === e.step), e)), 'quest ' + id) }
  need(!quests.stuckQuests(QUESTS, s.log).length, 'a stuck quest')
  need(QUESTS.every(q => q.kind !== 'road' || !Object.hasOwn(s.log.paths, q.id) || holds(s, q.needs)), 'a line that is not open yet')
  need(list(s.flags, f => GAME_FLAGS.has(f)) && list(s.down, p => thing(p)?.again || thing(p)?.gather) && list(s.seen, p => !!thing(p)), 'flags')
  need(s.began && typeof s.began === 'object' && Object.entries(s.began).every(([q, n]) => QUESTS.some(x => x.id === q) && int(n, 0, s.rests)), 'jobs')
  need(list(s.awards, id => AWARDS.some(a => a.id === id)) && lessons.valid(s.lessons) && (s.pin === null || QUESTS.some(q => q.id === s.pin)), 'lists')
  need(s.hurt && typeof s.hurt === 'object' && Object.entries(s.hurt).every(([p, n]) => thing(p)?.kind === 'foe' && int(n, 1, MOST)), 'hurt')
  need(s.loot && int(s.loot.misses, 0, 99) && list(s.loot.unique, id => FINDS.some(f => f.id === id)), 'loot')
  inventory.validateInventory(BAG, s.bag)
  need((s.phase === 'battle') === !!s.fight, 'fight')
  if (s.phase === 'new') return need(s.cls === null && Array.isArray(s.party) && !s.party.length, 'party')
  need(Object.hasOwn(CLASSES, s.cls), 'class')
  const known = facts(s), ids = ['hero', ...Object.keys(FRIENDS).filter(id => known.flags.includes(FRIENDS[id].joins))]
  need(Array.isArray(s.party) && s.party.length === ids.length && s.party.every((p, i) => p?.id === ids[i] && Number.isFinite(p.share) && p.share > 0 && p.share <= 1 && list(p.taken, n => !p.taken.includes(nodeOf(n)?.not)) && points(s, p.id) >= 0), 'party')
  need(s.bag.items.every(i => !i.slot || (ids.includes(i.slot.split(':')[0]) && canWear(s, i.slot.split(':')[0], i))), 'gear')
  need(PLACES.some(p => p.id === s.map) && int(s.x, 0, 99) && int(s.y, 0, 99) && walkableNow(placeOf(s.map), known)(s), 'place')
  need(thing(s.camp)?.rest, 'camp')
  if (!s.fight) return
  const { b, foe, report } = s.fight, t = thing(foe)
  need(t?.kind === 'foe', 'foe')
  party.readBattle(BATTLE, b)
  const heroes = b.fighters.filter(f => f.side === 'hero').map(f => f.id), foes = b.fighters.filter(f => f.side === 'foe').map(f => f.kind)
  // Somebody can join the moment a fight is won, so there may be fewer in it than in the party.
  need(heroes.length && heroes.every((id, i) => id === ids[i]) && foes.join() === t.foes.join(), 'fighters')
  need(!!b.result === !!report && (report ? report.result === b.result && int(report.xp, 0, 1e5) && int(report.coin, -25, 1e5) && int(report.from, 1, CAP) && int(report.to, 1, CAP) && Object.keys(report.items).every(k => Object.hasOwn(ITEMS, k)) : party.upNow(b).side === 'hero'), 'fight state')
}

const fresh = seed => ({
  v: 1, rng: seed >>> 0, phase: 'new', cls: null, map: START.map, x: START.x, y: START.y, party: [], xp: 0, log: quests.emptyQuestLog(),
  // Stock is the shops' side of the bag. What nobody sells starts at 0, so it can still be sold to them.
  bag: inventory.emptyInventory(20, Object.fromEntries(Object.entries(ITEMS).map(([k, d]) => [k, d.buy ? 9999 : 0]))),
  flags: [], down: [], seen: [], began: {}, rests: 0, hurt: {}, won: 0, lost: 0, made: 0, ended: false, lessons: [], awards: [], loot: { misses: 0, unique: [] },
  camp: 'village/hesk', pin: null, fight: null, events: [],
})
export const campaign = {
  init: fresh,
  legal: (s, { type, args }) => Object.hasOwn(act, type) && !!act[type].ok(s, args),
  step(s, commands) {
    for (const { type, args } of commands) {
      const before = newsPaths(facts(s))
      s.events = []
      act[type].run(s, args)
      advance(s, before)
    }
    return s
  },
  project: s => s,
  encode: s => s,
  // Never trust a save. A bad one throws here and is not offered to the player.
  // Version 1 was a small demo with nothing to carry over, so it starts a new game.
  decode(raw, version = 2) {
    if (version < 2) return fresh(1)
    check(raw)
    return structuredClone(raw)
  },
}
