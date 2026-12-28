// Draft room for snake and linear drafts, built on the Player model in this package.
import type { Player } from './types.js'

export type DraftSlot = { id: string; round: number; overall: number; originalTeam: string; owner: string }
export type DraftSelection = { slotId: string; teamId: string; playerId: string }
export type DraftRoom = {
  status: 'live' | 'complete'
  teams: string[]
  order: DraftSlot[]
  cursor: number
  players: Record<string, Player>
  available: string[]
  selections: DraftSelection[]
  queues: Record<string, string[]>
  minimums: Record<string, number>
}
export type DraftReject = 'DRAFT COMPLETE' | 'NOT ON THE CLOCK' | 'STALE DRAFT PICK' |
  'PLAYER NOT AVAILABLE' | 'POSITION SUPPLY RESERVED' | 'POSITION MINIMUMS REQUIRED' |
  'UNKNOWN TEAM' | 'UNKNOWN PICK' | 'PICK ALREADY USED' | 'ROSTER MINIMUMS BLOCK TRANSFER' | 'INVALID QUEUE'
export type DraftResult = { ok: true; value: DraftRoom } | { ok: false; reason: DraftReject }
const reject = (reason: DraftReject): DraftResult => ({ ok: false, reason })
const countPosition = (room: DraftRoom, team: string, position: string) => room.selections
  .filter(s => s.teamId === team && room.players[s.playerId].position === position).length
const needed = (room: DraftRoom, team: string, pos: string) => Math.max(0, room.minimums[pos] - countPosition(room, team, pos))
const enoughPicks = (room: DraftRoom) => room.teams.every(team =>
  room.order.slice(room.cursor).filter(s => s.owner === team).length >=
  Object.keys(room.minimums).reduce((sum, pos) => sum + needed(room, team, pos), 0))

/** Build once per command, never once per candidate. Not saved: derived from state. */
function draftContext(room: DraftRoom) {
  const positions = Object.keys(room.minimums), counts = new Map<string, Map<string, number>>()
  const supply = new Map<string, number>(), demand = new Map<string, number>(), picks = new Map<string, number>()
  for (const team of room.teams) counts.set(team, new Map())
  for (const s of room.selections) {
    const pos = room.players[s.playerId].position ?? '', row = counts.get(s.teamId)!
    row.set(pos, (row.get(pos) ?? 0) + 1)
  }
  for (const id of room.available) {
    const pos = room.players[id].position ?? ''
    supply.set(pos, (supply.get(pos) ?? 0) + 1)
  }
  for (const slot of room.order.slice(room.cursor)) picks.set(slot.owner, (picks.get(slot.owner) ?? 0) + 1)
  const needs = new Map<string, Map<string, number>>(), unmet = new Map<string, number>()
  for (const team of room.teams) {
    const row = new Map<string, number>()
    for (const pos of positions) {
      const n = Math.max(0, room.minimums[pos] - (counts.get(team)!.get(pos) ?? 0))
      row.set(pos, n); demand.set(pos, (demand.get(pos) ?? 0) + n)
    }
    needs.set(team, row); unmet.set(team, [...row.values()].reduce((a, b) => a + b, 0))
  }
  return { supply, demand, picks, needs, unmet, available: new Set(room.available) }
}

/** Pool and positional supply must support the complete draft; rules never silently shrink. */
export function createDraftRoom(teams: string[], pool: Player[], options: {
  rounds: number; mode?: 'snake' | 'linear'; minimums?: Record<string, number>
}): DraftRoom {
  const { rounds, mode = 'snake', minimums = {} } = options
  if (!teams.length || teams.some(t => !t.trim()) || new Set(teams).size !== teams.length) throw new Error('Draft teams must be unique nonempty IDs')
  if (!Number.isSafeInteger(rounds) || rounds < 1 || !['snake', 'linear'].includes(mode)) throw new Error('Invalid draft rounds or mode')
  if (pool.some(p => !p.id || !Number.isFinite(p.rating)) || new Set(pool.map(p => p.id)).size !== pool.length) throw new Error('Invalid or duplicate draft players')
  if (pool.length < teams.length * rounds) throw new Error('Insufficient draft pool supply')
  if (Object.values(minimums).some(n => !Number.isSafeInteger(n) || n < 0) || Object.values(minimums).reduce((a, b) => a + b, 0) > rounds) throw new Error('Invalid positional minimums')
  for (const [pos, n] of Object.entries(minimums)) {
    if (pool.filter(p => p.position === pos).length < teams.length * n) throw new Error(`Insufficient ${pos} supply`)
  }
  const order: DraftSlot[] = []
  for (let round = 1; round <= rounds; round++) {
    const picking = mode === 'snake' && round % 2 === 0 ? [...teams].reverse() : teams
    for (const team of picking) order.push({ id: JSON.stringify([round, team]), round, overall: order.length + 1, originalTeam: team, owner: team })
  }
  return { status: 'live', teams: [...teams], order, cursor: 0,
    players: Object.fromEntries(pool.map(p => [p.id, { ...p }])), available: pool.map(p => p.id),
    selections: [], queues: Object.fromEntries(teams.map(t => [t, []])), minimums: { ...minimums } }
}

/** Returns the pick now on the clock, or null when none is left. */
export const currentDraftSlot = (room: DraftRoom): DraftSlot | null => room.order[room.cursor] ?? null

function pickBlocker(room: DraftRoom, team: string, playerId: string, context = draftContext(room)): DraftReject | null {
  if (!context.available.has(playerId)) return 'PLAYER NOT AVAILABLE'
  const pos = room.players[playerId].position ?? ''
  const fills = (context.needs.get(team)!.get(pos) ?? 0) > 0 ? 1 : 0
  if (context.picks.get(team)! - 1 < context.unmet.get(team)! - fills) return 'POSITION MINIMUMS REQUIRED'
  if ((context.supply.get(pos) ?? 0) - 1 < (context.demand.get(pos) ?? 0) - fills) return 'POSITION SUPPLY RESERVED'
  return null
}

/** Expected slot ID is required: retrying a command cannot consume the next pick. */
export function draftPlayer(room: DraftRoom, team: string, playerId: string, expectedSlotId: string): DraftResult {
  const slot = currentDraftSlot(room)
  if (!slot) return reject('DRAFT COMPLETE')
  if (slot.id !== expectedSlotId) return reject('STALE DRAFT PICK')
  if (slot.owner !== team) return reject('NOT ON THE CLOCK')
  const why = pickBlocker(room, team, playerId)
  if (why) return reject(why)
  const next = structuredClone(room)
  next.selections.push({ slotId: slot.id, teamId: team, playerId })
  next.available = next.available.filter(id => id !== playerId)
  for (const t of next.teams) next.queues[t] = next.queues[t].filter(id => id !== playerId)
  next.cursor++
  if (next.cursor === next.order.length) next.status = 'complete'
  return { ok: true, value: next }
}

/** Replaces a team's draft queue and returns the new room, or the reason it was refused. */
export function editDraftQueue(room: DraftRoom, team: string, ids: string[]): DraftResult {
  if (!room.teams.includes(team)) return reject('UNKNOWN TEAM')
  if (room.status === 'complete') return reject('DRAFT COMPLETE')
  if (ids.length > 100 || new Set(ids).size !== ids.length) return reject('INVALID QUEUE')
  if (ids.some(id => !room.available.includes(id))) return reject('PLAYER NOT AVAILABLE')
  const next = structuredClone(room)
  next.queues[team] = [...ids]
  return { ok: true, value: next }
}

/** Queue first, then caller-supplied observed score (default current rating), ID tie break.
 * Human and CPU choices pass the same minimum and supply checks. No RNG is consumed. */
export function chooseDraftPlayer(room: DraftRoom, score: (player: Player, team: string) => number = p => p.rating): string | null {
  const slot = currentDraftSlot(room)
  if (!slot) return null
  const context = draftContext(room)
  const legal = room.available.filter(id => !pickBlocker(room, slot.owner, id, context)), legalIds = new Set(legal)
  const queued = room.queues[slot.owner].find(id => legalIds.has(id))
  if (queued) return queued
  const ranked = legal.map(id => ({ id, score: score({ ...room.players[id] }, slot.owner) }))
  if (ranked.some(p => !Number.isFinite(p.score))) throw new Error('Draft scores must be finite')
  ranked.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  return ranked[0]?.id ?? null
}

/** Live-slot ownership is separate from immutable original slot identity. */
export function transferDraftSlot(room: DraftRoom, slotId: string, owner: string): DraftResult {
  if (!room.teams.includes(owner)) return reject('UNKNOWN TEAM')
  const index = room.order.findIndex(s => s.id === slotId)
  if (index < 0) return reject('UNKNOWN PICK')
  if (index < room.cursor) return reject('PICK ALREADY USED')
  const next = structuredClone(room)
  next.order[index].owner = owner
  if (!enoughPicks(next)) return reject('ROSTER MINIMUMS BLOCK TRANSFER')
  return { ok: true, value: next }
}
