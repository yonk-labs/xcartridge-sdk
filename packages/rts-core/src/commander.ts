// The other side's commander. It gives the same orders a person can, pays the same, and knows only what `seenBy` shows it.
// A level changes how fast and how well it thinks. The rules stay the same.
import { HOUSES, RULES, SQUADS, TECHS } from './data.js'
import type { HouseKind, SquadKind, TechId } from './data.js'
import { away, gridOf, length, open, squareOf } from './land.js'
import type { Land, Rect } from './land.js'
import { groundwork, has, locked, powerOf, roomOf, seenBy, unfit, unready, untrained } from './battle.js'
import type { Battle, Command, House, Level, Side, Squad } from './battle.js'

type Ask = Omit<Command, 'side'>
/** `every`: seconds between two thoughts. `crews`: how many squads of engineers it wants. `wave`: army room before it attacks, and `more` for every next
 *  time. `late`: seconds it waits with each new building. `match`: how much it answers what it has seen. `raids`, `pulls`: whether it hits gatherers, and
 *  leaves a lost fight. `guard`: army room it wants to have at home for each minute played, before it builds anything grand. */
export type Mind = { every: number; crews: number; wave: number; more: number; late: number; match: number; raids: boolean; pulls: boolean; learns: boolean; guard: number }
/** Decision intervals, army targets and tactics for each commander difficulty. */
export const MINDS: Record<Level, Mind> = {
  easy: { every: 12, crews: 3, wave: 22, more: 4, late: 70, match: 0.2, raids: false, pulls: false, learns: false, guard: 1.5 },
  normal: { every: 6, crews: 4, wave: 32, more: 8, late: 42, match: 0.4, raids: false, pulls: true, learns: true, guard: 4 },
  hard: { every: 3, crews: 6, wave: 46, more: 8, late: 10, match: 1, raids: true, pulls: true, learns: true, guard: 8 },
}
// What it builds, in this order, and which units it likes more. Tents come by themselves when the army is nearly full. The seed of a battle picks one of these
// characters, so the same land is not played the same way each time.
const CHARACTERS: { plan: HouseKind[]; likes: Partial<Record<SquadKind, number>> }[] = [
  { plan: ['power', 'barracks', 'refinery', 'motorpool', 'lab', 'turret', 'power', 'airfield', 'turret', 'refinery', 'power', 'factory', 'turret', 'barracks', 'motorpool', 'turret', 'power', 'refinery'], likes: {} },
  // Tanks first.
  { plan: ['power', 'barracks', 'refinery', 'motorpool', 'power', 'lab', 'motorpool', 'refinery', 'factory', 'turret', 'power', 'airfield', 'turret', 'barracks', 'turret', 'power', 'refinery'], likes: { car: 1.4, tank: 1.4, heavy: 1.3, rifles: 0.8 } },
  // Many soldiers, and helicopters.
  { plan: ['power', 'barracks', 'refinery', 'barracks', 'lab', 'turret', 'power', 'motorpool', 'airfield', 'turret', 'refinery', 'power', 'barracks', 'turret', 'factory', 'motorpool', 'power', 'refinery'], likes: { rifles: 1.4, rockets: 1.3, heli: 1.5, tank: 0.8 } },
]
const STUDY: TechId[] = ['tools', 'plates', 'medics', 'heavy', 'quick', 'vests', 'mend', 'aim', 'optics', 'wells', 'walls', 'guns']

type Notes = Side['mind'] & { waves?: number; out?: boolean; since?: number; raid?: number; goal?: [number, number]; skip?: Partial<Record<HouseKind, number>> }

/** What the commander of a side wants now. Empty between two thoughts. */
export function think(s: Battle, land: Land, side: number): Ask[] {
  const me = s.sides[side]!, note = me.mind as Notes, mind = { ...MINDS[note.level], ...(note.like as Partial<Mind> | undefined) }, hz = RULES.hz
  const { plan, likes } = CHARACTERS[note.style ?? (Math.abs(s.seed) + side) % CHARACTERS.length]!
  if ((s.tick + side * 9) % Math.round(mind.every * hz)) return []
  const v = seenBy(s, land, side), out: Ask[] = [], home = v.houses.find(b => b.kind === 'command'); if (!home) return []
  const W = land.width, hx = home.x + home.w / 2, hy = home.y + home.h / 2, [ex, ey] = land.starts[1 - side]!, count = (k: HouseKind) => v.houses.filter(b => b.kind === k).length
  const crews = v.squads.filter(q => q.kind === 'engineers'), army = v.squads.filter(q => q.kind !== 'engineers' && q.kind !== 'plane'), planes = v.squads.filter(q => q.kind === 'plane')
  const room = roomOf(s, side), power = powerOf(s, side), sites = v.houses.filter(b => b.done < 1), purse = { wood: me.wood, ore: me.ore, fuel: me.fuel }
  const spend = (cost: { wood?: number; ore?: number; fuel?: number }) => { purse.wood -= cost.wood ?? 0; purse.ore -= cost.ore ?? 0; purse.fuel -= cost.fuel ?? 0 }
  const enough = (cost: { wood?: number; ore?: number; fuel?: number }) => purse.wood >= (cost.wood ?? 0) && purse.ore >= (cost.ore ?? 0) && purse.fuel >= (cost.fuel ?? 0)

  const worth = (q: { kind: SquadKind; hp: number }) => SQUADS[q.kind].room * q.hp / SQUADS[q.kind].hp, strength = army.reduce((n, q) => n + worth(q), 0)
  // With too few soldiers for the time of day, soldiers come first.
  const thin = count('barracks') > 0 && strength < Math.min(40, s.tick / hz / 60 * mind.guard)

  // Where its engineers can walk or cut their way to. Worked out only when somebody asks.
  let ground: Uint8Array | null = null
  const reached = () => {
    if (ground) return ground
    const { code } = gridOf(s, land), line = crews.map(q => squareOf(land, q.x, q.y)); ground = new Uint8Array(code.length); for (const k of line) ground[k] = 1
    for (let n = 0; n < line.length; n++) for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const x = line[n]! % W + a!, y = Math.floor(line[n]! / W) + b!, k = y * W + x; if (x >= 0 && y >= 0 && x < W && y < land.height && !ground[k] && (code[k] === 2 || open(code[k]!, side))) { ground[k] = 1; line.push(k) } }
    return ground
  }
  const reach = ({ x, y, w, h }: Rect) => { const g = reached(); for (let j = Math.max(0, y - 1); j <= Math.min(land.height - 1, y + h); j++) for (let i = Math.max(0, x - 1); i <= Math.min(W - 1, x + w); i++) if (g[j * W + i]) return true; return false }

  // ---- What next? One building at a time. ----
  const want = next()
  function next(): HouseKind | null {
    if (sites.length > (note.level === 'hard' ? 1 : 0)) return null
    const skip = (k: HouseKind) => (note.skip?.[k] ?? -9999) > s.tick - hz * 60
    if (room.all < RULES.maxRoom && !skip('tent') && room.used > room.all - 12 && count('barracks')) return 'tent'
    if (count('barracks') && power.made < power.used + 1 && !skip('power')) return 'power'
    const need = new Map<HouseKind, number>()
    for (const k of plan) { const n = (need.get(k) ?? 0) + 1; need.set(k, n); if (count(k) >= n || skip(k)) continue; if (k === 'factory' && !has(s, side, 'heavy')) continue; if (k === 'refinery' && !field()) continue; if (thin && k !== 'refinery' && purse.wood + purse.ore < 500) return null; return k }
    // More than it can spend: more places to train.
    if (purse.wood > 350 && purse.ore > 350) for (const k of ['barracks', 'motorpool'] as const) if (count(k) < 4 && !skip(k)) return k
    return null
  }
  // An oil field nobody has, the nearest one first, and not next to somebody's guns.
  function field(): [number, number] | undefined {
    return land.oil.filter(([x, y]) => !v.houses.some(b => b.kind === 'refinery' && away(b, x, y) === 0) && !v.known.some(b => away(b, x, y) < 10) && reach({ x: x - 1, y: y - 1, w: 3, h: 3 })).sort((a, b) => length(a[0] - hx, a[1] - hy) - length(b[0] - hx, b[1] - hy)).find(([x, y]) => length(x - hx, y - hy) < length(x - ex, y - ey) + 6)
  }
  function site(kind: HouseKind): [number, number] | null {
    const { w, h } = HOUSES[kind]
    if (kind === 'refinery') {
      const f = field(); if (!f) return null
      for (const [dx, dy] of [[4, 3], [3, 3], [5, 3], [4, 2], [4, 4], [2, 3], [6, 3], [4, 1], [4, 5]]) if (!unfit(s, land, side, kind, f[0] - dx!, f[1] - dy!)) return [f[0] - dx!, f[1] - dy!]
      return null
    }
    // Defences go to the side the enemy comes from, everything else stays near home.
    const front = HOUSES[kind].group === 'defence', far = length(ex - hx, ey - hy), cx = hx + (front ? (ex - hx) / far * 10 : 0), cy = hy + (front ? (ey - hy) / far * 9 : 0)
    let best: [number, number] | null = null, least = Infinity
    for (let y = Math.max(1, Math.floor(cy - 28)); y < Math.min(land.height - h - 1, cy + 28); y++) for (let x = Math.max(1, Math.floor(cx - 30)); x < Math.min(W - w - 1, cx + 30); x++) {
      const d = length(x + w / 2 - cx, y + h / 2 - cy) + (front && v.houses.some(b => b.kind === kind && away(b, x, y) < 5) ? 12 : 0) + (land.oil.some(([a, b]) => x < a + 6 && x + w > a - 5 && y < b + 6 && y + h > b - 4) ? 40 : 0); // that place is for a refinery
      if (d < least && !unfit(s, land, side, kind, x, y) && reach({ x, y, w, h })) { const all = d + groundwork(s, land, kind, x, y).time * 0.5; if (all < least) { least = all; best = [x, y] } }
    }
    return best
  }
  const waited = s.tick - (note.since ?? 0) >= mind.late * hz
  let saving: { wood?: number; ore?: number; fuel?: number } = {}
  if (want && crews.length && waited) {
    const cost = HOUSES[want].cost
    if (!locked(s, side, want) && enough(cost)) {
      const at = site(want), crew = crews.slice().sort((a, b) => busy(a) - busy(b) || (at ? length(a.x - at[0], a.y - at[1]) - length(b.x - at[0], b.y - at[1]) : 0)).slice(0, crews.length > 4 ? 2 : 1)
      if (!at && want !== 'refinery') (note.skip ??= {})[want] = s.tick // no room for it now: something else first
      if (at) { out.push({ type: 'build', args: { ids: crew.map(q => q.id), kind: want, x: at[0], y: at[1] } }); spend(cost); note.since = s.tick }
      else if (want === 'refinery' && !v.squads.some(q => q.order.do === 'go')) { const f = field(), scout = army.find(q => q.order.do === 'stand') ?? crew[0]; if (f && scout) out.push({ type: 'go', args: { ids: [scout.id], x: f[0], y: f[1] } }) }
    } else if (!locked(s, side, want)?.startsWith('Needs a ')) saving = cost
  }
  for (const b of sites) if (!crews.some(q => q.order.do === 'build' && q.order.id === b.id)) { const q = crews.filter(c => c.order.do !== 'build').sort((a, c) => away(b, a.x, a.y) - away(b, c.x, c.y))[0]; if (!reach(b) && crews.length) out.push({ type: 'sell', args: { id: b.id } }); else if (q) out.push({ type: 'help', args: { ids: [q.id], id: b.id } }) }
  if (!sites.length && note.level !== 'easy') { const worn = v.houses.find(b => b.done >= 1 && b.hp < HOUSES[b.kind].hp * 0.7 && b.hurt > hz * 8); if (worn && !crews.some(q => q.order.do === 'build')) { const q = crews[0]; if (q) out.push({ type: 'help', args: { ids: [q.id], id: worn.id } }) } }
  function busy(q: Squad) { return q.order.do === 'build' ? 2 : q.carries ? 1 : 0 }

  // ---- Gatherers: more of what runs short. ----
  const digs = (kind: number) => crews.filter(q => q.order.do === 'gather' && land.ground[q.order.at] === kind).length
  const armed = count('motorpool') > 0, share = Math.max(0.25, Math.min(0.8, (armed ? 0.42 : count('barracks') ? 0.55 : 0.66) + (me.ore - me.wood) / 700))
  let wood = digs(2), ore = digs(3)
  const { code } = gridOf(s, land)
  const dig = (q: Squad) => {
    const kind = wood + ore === 0 || wood / (wood + ore + 1e-9) < share ? 2 : 3
    for (const k of [kind, 5 - kind]) {
      let best = -1, least = Infinity
      for (let i = 0; i < code.length; i++) if (code[i] === k && me.seen[i]) { const x = i % W, y = Math.floor(i / W), d = length(x - hx, y - hy) + length(x - q.x, y - q.y) * 0.3 + (v.known.some(b => away(b, x, y) < 9) ? 60 : 0); if (d < least && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const nx = x + a!, ny = y + b!; return nx >= 0 && ny >= 0 && nx < W && ny < land.height && code[ny * W + nx] === 0 })) { least = d; best = i } }
      if (best >= 0) { out.push({ type: 'gather', args: { ids: [q.id], at: best } }); if (k === 2) wood++; else ore++; return }
    }
  }
  for (const q of crews) if (q.order.do === 'stand' && !out.some(o => (o.args.ids as number[] | undefined)?.includes(q.id))) dig(q)
  if (s.tick % (hz * 10) < mind.every * hz && crews.length > 3) {
    const now = wood / Math.max(1, wood + ore), from = now > share + 0.15 ? 2 : now < share - 0.15 ? 3 : 0, q = from && crews.find(c => c.order.do === 'gather' && !c.carries && land.ground[c.order.at] === from)
    if (q) { if (from === 2) wood--; else ore--; dig(q) }
  }

  // ---- Research ----
  if (mind.learns && !me.study && count('lab')) { const id = STUDY.find(t => !unready(s, side, t) || unready(s, side, t)!.startsWith('Needs ') && !/laboratory|better|quick|deep|field|body|long|tougher|heavy|strong/.test(unready(s, side, t)!)); if (id && !thin && army.length > 3) { if (!unready(s, side, id) && enough(TECHS[id].cost)) { out.push({ type: 'study', args: { tech: id } }); spend(TECHS[id].cost) } else if (!saving.ore && !saving.wood) saving = TECHS[id].cost } }

  // ---- Training ----
  const left = (cost: { wood?: number; ore?: number; fuel?: number }) => purse.wood - (saving.wood ?? 0) >= (cost.wood ?? 0) && purse.ore - (saving.ore ?? 0) >= (cost.ore ?? 0) && purse.fuel - (saving.fuel ?? 0) >= (cost.fuel ?? 0)
  const train = (house: House, kind: SquadKind, first = false) => { const cost = SQUADS[kind].cost; if (untrained(s, side, house, kind) || !(first ? enough(cost) : left(cost))) return false; out.push({ type: 'train', args: { id: house.id, kind } }); spend(cost); return true }
  const crewsWanted = Math.min(mind.crews, 4 + Math.floor(s.tick / hz / 40))
  if (crews.length + home.queue.length < crewsWanted && home.queue.length < 1) train(home, 'engineers', crews.length < 5)
  const foes = tally(v.foes.map(q => q.kind)), rooms = tally(army.map(q => q.kind)); for (const q of v.houses.flatMap(b => b.queue)) rooms[q.kind] = (rooms[q.kind] ?? 0) + 1
  const metal = (foes.car ?? 0) + (foes.tank ?? 0) * 2 + (foes.heavy ?? 0) * 3 + (foes.heli ?? 0) * 2 + (foes.plane ?? 0) + Number(note.metal ?? 0) * 0.9, flesh = (foes.rifles ?? 0) + (foes.rockets ?? 0) + Number(note.flesh ?? 0) * 0.9
  note.metal = Math.min(12, metal); note.flesh = Math.min(12, flesh)
  // How much of each kind it would like, as parts of the army. What it has seen shifts that.
  const tilt = metal + flesh ? (metal - flesh) / (metal + flesh) * mind.match : 0
  const wish: Partial<Record<SquadKind, number>> = { rifles: 3 - tilt * 1.4, rockets: 2.4 + tilt * 2, car: 1.2 - tilt * 0.7, tank: 3.4 - tilt * 0.6, heavy: 3.2, heli: 1.5 + tilt * 0.5, plane: 1 }
  for (const k in likes) wish[k as SquadKind]! *= likes[k as SquadKind]!
  for (const b of v.houses) {
    if (b.done < 1 || b.queue.length > (note.level === 'hard' ? 1 : 0) || b.kind === 'command') continue
    const kinds = (Object.keys(SQUADS) as SquadKind[]).filter(k => SQUADS[k].from === b.kind).sort((x, y) => (rooms[x] ?? 0) / (wish[x] ?? 1) - (rooms[y] ?? 0) / (wish[y] ?? 1))
    // What it wants most, or something nearly as good. Otherwise it waits: cheap things are not an army.
    const worst = ((rooms[kinds[0]!] ?? 0) + 1) / (wish[kinds[0]!] ?? 1) * 1.6
    for (const k of kinds) if (((rooms[k] ?? 0) + 1) / (wish[k] ?? 1) <= worst && !untrained(s, side, b, k)?.includes('research') && train(b, k, thin)) { rooms[k] = (rooms[k] ?? 0) + 1; break }
  }

  // ---- The army ----
  const near = v.foes.filter(q => v.houses.some(b => away(b, q.x, q.y) < 11)), threat = near.reduce((n, q) => n + worth(q), 0)
  const ids = (list: Squad[]) => list.map(q => q.id)
  if (near.length) {
    const [t] = near.slice().sort((a, b) => length(a.x - hx, a.y - hy) - length(b.x - hx, b.y - hy)), help = army.filter(q => q.order.do !== 'attack' && (!note.out || length(q.x - t!.x, q.y - t!.y) < 26 || threat > strength * 0.35) && !q.target)
    if (help.length && (Number(note.guard ?? -999) < s.tick - hz * 4)) { note.guard = s.tick; out.push({ type: 'charge', args: { ids: ids(help), x: t!.x, y: t!.y } }); if (threat > strength * 0.35) note.out = false }
  } else if (note.out) {
    // On the way. The nearest building it knows of is the goal, and without one the place where they landed.
    const cx = army.reduce((n, q) => n + q.x, 0) / (army.length || 1), cy = army.reduce((n, q) => n + q.y, 0) / (army.length || 1)
    const about = v.foes.filter(q => length(q.x - cx, q.y - cy) < 14).reduce((n, q) => n + worth(q), 0) + v.known.filter(b => b.kind === 'turret' && length(b.x - cx, b.y - cy) < 12).length * 5
    if (!army.length || (mind.pulls && about > strength * 1.5 && strength < mind.wave) || strength < mind.wave * 0.25) { note.out = false; note.rest = s.tick; if (army.length) out.push({ type: 'retreat', args: { ids: ids(army) } }) }
    else {
      const goal = target(cx, cy), idle = army.filter(q => q.order.do === 'stand' && !q.target)
      if (idle.length) out.push({ type: 'charge', args: { ids: ids(idle), x: goal[0], y: goal[1] } })
    }
  } else if (strength >= Math.min(mind.wave + (note.waves ?? 0) * mind.more, RULES.maxRoom * 0.62) && s.tick - Number(note.rest ?? -9999) > hz * 25) {
    note.waves = (note.waves ?? 0) + 1; note.out = true
    const goal = target(hx, hy); out.push({ type: 'charge', args: { ids: ids(army), x: goal[0], y: goal[1] } })
  } else {
    // Waits in front of the base, together.
    const far = length(ex - hx, ey - hy), gx = hx + (ex - hx) / far * 13, gy = hy + (ey - hy) / far * 12, stray = army.filter(q => q.order.do === 'stand' && !q.target && q.hp > SQUADS[q.kind].hp * 0.6 && length(q.x - gx, q.y - gy) > 10 && length(q.post[0] - gx, q.post[1] - gy) > 10)
    if (stray.length) out.push({ type: 'charge', args: { ids: ids(stray), x: gx, y: gy } })
    // A scout looks at what they are up to, and a raid goes for the people who gather.
    if (mind.raids && s.tick - Number(note.raid ?? 0) > hz * 70) { const cars = army.filter(q => (q.kind === 'car' || q.kind === 'heli') && q.hp > SQUADS[q.kind].hp * 0.7); if (cars.length) { note.raid = s.tick; const prey = v.known.find(b => b.kind === 'refinery' || b.kind === 'tent'); out.push({ type: 'charge', args: { ids: ids(cars.slice(0, 2)), x: prey ? prey.x + prey.w / 2 : ex, y: prey ? prey.y + prey.h + 1 : ey } }) } }
  }
  for (const p of planes) if (p.order.do === 'stand' && p.high === 0 && p.since > SQUADS.plane.gun.reload * hz && p.hp > SQUADS.plane.hp * 0.5) {
    const guns = v.known.filter(b => b.kind === 'turret').length, prey = near.find(q => SQUADS[q.kind].skin !== 'air') ?? v.known.slice().sort((a, b) => value(b.kind) - value(a.kind) || a.id - b.id)[0]
    if (prey && guns < 6) out.push({ type: 'attack', args: { ids: [p.id], id: prey.id } })
  }
  function value(k: HouseKind) { return { turret: 9, refinery: 7, power: 6, airfield: 6, factory: 5, motorpool: 5, barracks: 4, lab: 3, command: 2, tent: 2 }[k as string] ?? 0 }
  function target(x: number, y: number): [number, number] {
    const k = v.known.filter(b => !HOUSES[b.kind].line && b.kind !== 'gate').sort((a, b) => away(a, x, y) - away(b, x, y))[0], end = v.known.find(b => b.kind === 'command')
    // With a strong army it goes for the command post.
    const to = end && strength > 45 ? end : k; return to ? [to.x + to.w / 2, to.y + to.h + 1] : [ex, ey]
  }
  return out
}
const tally = (kinds: SquadKind[]) => { const n: Partial<Record<SquadKind, number>> = {}; for (const k of kinds) n[k] = (n[k] ?? 0) + 1; return n }
