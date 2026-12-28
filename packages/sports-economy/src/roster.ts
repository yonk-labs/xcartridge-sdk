// Shared human/CPU/collectible-squad legality. Rules belong to the game.
export type RosterMember = {
  id: string; identity?: string; position: string; rating: number
  available?: boolean; cost?: number; era?: string
}
export type RosterRules = {
  minSize: number; maxSize: number; minimums?: Record<string, number>
  maximums?: Record<string, number>; valueCap?: number; era?: string
}
export type RosterIssue = { code: string; message: string; playerId?: string; position?: string }
export type RosterCheck = { legal: boolean; totalValue: number; shortfalls: Record<string, number>; issues: RosterIssue[] }

function checkMembers(members: readonly RosterMember[]) {
  if (members.some(p => !p.id || !p.position || !Number.isFinite(p.rating) || !Number.isFinite(p.cost ?? 0) || (p.cost ?? 0) < 0)) throw new Error('Invalid roster member')
}

/** Checks a roster against the rules and returns the issues and position shortfalls. */
export function validateRoster(members: readonly RosterMember[], rules: RosterRules): RosterCheck {
  checkMembers(members)
  if (![rules.minSize, rules.maxSize, ...Object.values(rules.minimums ?? {}), ...Object.values(rules.maximums ?? {})].every(n => Number.isSafeInteger(n) && n >= 0) || rules.minSize > rules.maxSize || (rules.valueCap !== undefined && (!Number.isFinite(rules.valueCap) || rules.valueCap < 0))) throw new Error('Invalid roster rules')
  const issues: RosterIssue[] = [], ids = new Set<string>(), identities = new Set<string>()
  if (members.length < rules.minSize || members.length > rules.maxSize) issues.push({ code: 'ROSTER_SIZE', message: `Roster needs ${rules.minSize}–${rules.maxSize} members` })
  for (const p of members) {
    if (ids.has(p.id)) issues.push({ code: 'DUPLICATE_PLAYER', message: 'Member appears twice', playerId: p.id })
    const identity = p.identity ?? p.id
    if (identities.has(identity)) issues.push({ code: 'DUPLICATE_IDENTITY', message: 'Only one version of a person may play', playerId: p.id })
    ids.add(p.id); identities.add(identity)
    if (p.available === false) issues.push({ code: 'UNAVAILABLE', message: 'Member is unavailable', playerId: p.id })
    if (rules.era !== undefined && p.era !== rules.era) issues.push({ code: 'WRONG_ERA', message: `Requires era ${rules.era}`, playerId: p.id })
  }
  const eligible = members.filter(p => p.available !== false && (rules.era === undefined || p.era === rules.era))
  const shortfalls: Record<string, number> = {}
  for (const [position, n] of Object.entries(rules.minimums ?? {})) {
    const have = new Set(eligible.filter(p => p.position === position).map(p => p.identity ?? p.id)).size
    if (have < n) {
      shortfalls[position] = n - have
      issues.push({ code: 'POSITION_MINIMUM', message: `Need ${n - have} more ${position}`, position })
    }
  }
  for (const [position, n] of Object.entries(rules.maximums ?? {})) {
    if (members.filter(p => p.position === position).length > n) issues.push({ code: 'POSITION_MAXIMUM', message: `At most ${n} ${position}`, position })
  }
  const totalValue = members.reduce((sum, p) => sum + (p.cost ?? 0), 0)
  if (rules.valueCap !== undefined && totalValue > rules.valueCap) issues.push({ code: 'OVER_VALUE_CAP', message: `Roster value exceeds ${rules.valueCap}` })
  return { legal: issues.length === 0, totalValue, shortfalls, issues }
}

/** Returns available member ids by position, best rating first, one entry per person. */
export function buildDepthChart(members: readonly RosterMember[]): Record<string, string[]> {
  checkMembers(members)
  const chart = new Map<string, string[]>(), seen = new Set<string>()
  const sorted = members.filter(p => p.available !== false).sort((a, b) => b.rating - a.rating || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  for (const p of sorted) {
    if (seen.has(p.identity ?? p.id)) continue
    seen.add(p.identity ?? p.id)
    if (!chart.has(p.position)) chart.set(p.position, [])
    chart.get(p.position)!.push(p.id)
  }
  return Object.fromEntries(chart)
}

export type LineupSlot = { id: string; positions: string[] }
/** Maximum-cardinality bipartite assignment. Reassign flexible members when a
 * specialist needs their slot; rating orders preferences, not a global score optimum. */
export function assignLineup(members: readonly RosterMember[], slots: readonly LineupSlot[]): { assignments: Record<string, string>; unfilled: string[] } {
  checkMembers(members)
  if (new Set(slots.map(s => s.id)).size !== slots.length || slots.some(s => !s.id || !s.positions.length)) throw new Error('Invalid lineup slots')
  const pool = members.filter(p => p.available !== false).sort((a, b) => b.rating - a.rating || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const assigned = new Map<string, RosterMember>(), owner = new Map<string, string>()
  const bySlot = new Map(slots.map(s => [s.id, s]))
  const fill = (slotId: string, visited: Set<string>): boolean => {
    for (const p of pool) {
      const identity = p.identity ?? p.id
      if (!bySlot.get(slotId)!.positions.includes(p.position) || visited.has(identity)) continue
      visited.add(identity)
      const previous = owner.get(identity)
      if (previous === undefined || fill(previous, visited)) {
        owner.set(identity, slotId); assigned.set(slotId, p); return true
      }
    }
    return false
  }
  const ordered = [...slots].sort((a, b) => pool.filter(p => a.positions.includes(p.position)).length - pool.filter(p => b.positions.includes(p.position)).length)
  for (const s of ordered) fill(s.id, new Set())
  return { assignments: Object.fromEntries([...assigned].map(([slot, p]) => [slot, p.id])), unfilled: slots.filter(s => !assigned.has(s.id)).map(s => s.id) }
}
