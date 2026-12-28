// Alliance and faction layer over the pairwise stance table. Alliances are sets with membership
// rules; a faction aggregates member stances; war and peace are declared by faction, so every cross
// pair flips and BOTH nations' stance maps update.
//
// Verbs return `{ ok: false, reason }` with a fixed reason string, never a silent no-op. All ops
// mutate a WORKING state in place (clone once at your boundary; the driver already does).

import { type Faction, type Stance, type WorldState, setStance, stanceBetween } from './nations.js'

/** Which faction a nation belongs to, or null (membership is exclusive). */
export const factionOf = (world: WorldState, nationId: string): Faction | null => {
  for (const faction of Object.values(world.factions)) {
    if (faction.members.includes(nationId)) return faction
  }
  return null
}

export type FoundFaction = { ok: true; faction: Faction } | { ok: false; reason: string }
export type FactionChange = { ok: true; faction: string } | { ok: false; reason: string }
export type FactionStanceChange = { ok: true; pairs: [string, string][] } | { ok: false; reason: string }

/** Found a faction. The founder must be an unaligned nation. */
export const foundFaction = (world: WorldState, id: string, founderId: string): FoundFaction => {
  if (world.factions[id]) return { ok: false, reason: `a faction called ${id} already exists` }
  if (!world.nations[founderId]) return { ok: false, reason: `no nation called ${founderId}` }
  const already = factionOf(world, founderId)
  if (already) return { ok: false, reason: `${founderId} already belongs to ${already.id}` }
  const faction: Faction = { id, members: [founderId] }
  world.factions[id] = faction
  return { ok: true, faction }
}

/**
 * Membership rules: EXCLUSIVE (one faction per nation; use stance maps for looser cooperation) and
 * the joiner must stand at `requireStance` (default 'ally') with EVERY current member.
 */
export const joinFaction = (
  world: WorldState,
  factionId: string,
  nationId: string,
  opts: { requireStance?: Stance } = {},
): FactionChange => {
  const faction = world.factions[factionId]
  if (!faction) return { ok: false, reason: `no faction called ${factionId}` }
  if (!world.nations[nationId]) return { ok: false, reason: `no nation called ${nationId}` }
  if (faction.members.includes(nationId)) return { ok: false, reason: `${nationId} is already in ${factionId}` }
  const other = factionOf(world, nationId)
  if (other) return { ok: false, reason: `${nationId} already belongs to ${other.id} (membership is exclusive)` }
  const requireStance = opts.requireStance ?? 'ally'
  for (const member of faction.members) {
    const s = stanceBetween(world, nationId, member)
    if (s !== requireStance) {
      return { ok: false, reason: `${nationId} stands at ${s} with ${member}; ${factionId} requires ${requireStance} with every member` }
    }
  }
  faction.members.push(nationId)
  return { ok: true, faction: factionId }
}

/** Leave (or be expelled from) the faction. The last member out dissolves
 *  the faction — an empty alliance is not a thing. */
export const leaveFaction = (world: WorldState, nationId: string): FactionChange => {
  const faction = factionOf(world, nationId)
  if (!faction) return { ok: false, reason: `${nationId} belongs to no faction` }
  faction.members = faction.members.filter((m) => m !== nationId)
  if (faction.members.length === 0) delete world.factions[faction.id]
  return { ok: true, faction: faction.id }
}

/** The faction's aggregated stance toward an outsider — deterministic
 *  precedence, most-hostile-wins: 'war' if ANY member is at war, 'ally' if
 *  ALL are allied, 'nap' if any has a pact, else 'peace'. */
export const factionStanceToward = (world: WorldState, factionId: string, targetId: string): Stance | null => {
  const faction = world.factions[factionId]
  if (!faction) return null
  const stances = faction.members.map((m) => stanceBetween(world, m, targetId))
  if (stances.includes('war')) return 'war'
  if (stances.every((s) => s === 'ally')) return 'ally'
  if (stances.includes('nap')) return 'nap'
  return 'peace'
}

/** Are two factions at war anywhere across their border? */
export const factionsAtWar = (world: WorldState, a: string, b: string): boolean => {
  const fa = world.factions[a]
  const fb = world.factions[b]
  if (!fa || !fb) return false
  return fa.members.some((x) => fb.members.some((y) => stanceBetween(world, x, y) === 'war'))
}

/** One side of a faction-wise declaration: a faction id, or a lone nation id
 *  acting as a singleton side. */
const sideMembers = (
  world: WorldState,
  id: string,
): { ok: true; members: string[] } | { ok: false; reason: string } => {
  if (world.factions[id]) return { ok: true, members: world.factions[id].members }
  if (world.nations[id]) return { ok: true, members: [id] }
  return { ok: false, reason: `no faction or nation called ${id}` }
}

const flipFactionStances = (
  world: WorldState,
  a: string,
  b: string,
  stance: Stance,
): FactionStanceChange => {
  if (a === b) return { ok: false, reason: `${a} cannot declare ${stance} on itself` }
  const sideA = sideMembers(world, a)
  if (!sideA.ok) return sideA
  const sideB = sideMembers(world, b)
  if (!sideB.ok) return sideB
  const pairs: [string, string][] = []
  for (const x of sideA.members) {
    for (const y of sideB.members) {
      if (x === y) return { ok: false, reason: `${x} is on both sides of ${a} vs ${b}` }
      setStance(world, x, y, stance)
      pairs.push([x, y])
    }
  }
  return { ok: true, pairs }
}

/** Declare war faction-wise: every member of `a` ends up at war with every
 *  member of `b` (each side a faction id or a lone nation id), both stance
 *  maps per pair. Returns the flipped pairs for event emission. */
export const declareFactionWar = (world: WorldState, a: string, b: string): FactionStanceChange =>
  flipFactionStances(world, a, b, 'war')

/** Declare peace faction-wise — the mirror of declareFactionWar. */
export const declareFactionPeace = (world: WorldState, a: string, b: string): FactionStanceChange =>
  flipFactionStances(world, a, b, 'peace')
