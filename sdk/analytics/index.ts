export type Fields = Record<string, number | string | boolean>
export type Sample = { event: string; at: number; data: Fields }
// Game chooses explicit dimensions. No browser, network or identifiers by default.
export function eventLog(
  names: readonly string[],
  keys: readonly string[],
  capacity = 128,
) {
  if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 4096)
    throw Error('Invalid event capacity')
  let rows: Sample[] = []
  return {
    record(event: string, data: Fields = {}, at = Date.now()) {
      if (!names.includes(event) || !Number.isSafeInteger(at) || at < 0)
        throw Error('Invalid event')
      const safe = Object.entries(data).filter(
        ([k, v]) =>
          keys.includes(k) &&
          (typeof v === 'boolean' ||
            Number.isFinite(v) ||
            (typeof v === 'string' && v.length <= 128)),
      )
      rows.push({ event, at, data: Object.fromEntries(safe) })
      if (rows.length > capacity) rows.shift()
    },
    read: () => structuredClone(rows),
    acknowledge(n: number) {
      if (Number.isSafeInteger(n) && n > 0) rows = rows.slice(n)
    },
    clear() {
      rows = []
    },
  }
}
/** Returns, for each day offset, how many users were old enough to measure and how many came back on that day. */
export function retention(
  visits: readonly { user: string; at: number }[],
  asOf: number,
  days = [1, 7],
) {
  const byUser = new Map<string, Set<number>>()
  for (const { user, at } of visits) {
    if (!user || !Number.isFinite(at) || at > asOf) continue
    const active = byUser.get(user) ?? new Set<number>()
    active.add(Math.floor(at / 86400000))
    byUser.set(user, active)
  }
  return days.map((day) => {
    let eligible = 0,
      returned = 0
    for (const active of byUser.values()) {
      let first = Infinity
      for (const d of active) first = Math.min(first, d)
      if (first + day >= Math.floor(asOf / 86400000)) continue
      eligible++
      if (active.has(first + day)) returned++
    }
    return {
      day,
      eligible,
      returned,
      rate: eligible ? returned / eligible : null,
    }
  })
}
export type PulseRow = {
  game: string; build: string; user: string; session: string; device: 'mobile' | 'desktop'
  firstInput: number | null; objective: number | null; active: number; runs: number
  modes: Record<string, number>; place: string; frame: number | null
}
// A collector may drop rows with unexpected characters, so clean labels here.
const label = (s: string, max: number) => s.replace(/[^\w .:/-]/g, '-').slice(0, max) || 'unknown'
// One growing summary per play session. Each send replaces the last, so a lost
// request costs nothing. Collects in memory only. The game asks for consent,
// supplies the random user ID and does the sending.
export function sessionPulse(id: { game: string; build: string; session: string }, clock: () => number = () => performance.now()) {
  const start = clock()
  const seconds = () => Math.max(0, Math.round((clock() - start) / 1000))
  let firstInput: number | null = null, objective: number | null = null, frame: number | null = null
  let active = 0, runs = 0, place = 'title'
  const modes: Record<string, number> = {}
  return {
    /** First deliberate action, not a page load. */
    input() { firstInput ??= seconds() },
    /** The first goal a new player is asked to reach. */
    objective() { objective ??= seconds() },
    run(mode: string) {
      const key = label(mode, 32)
      if (!Object.hasOwn(modes, key) && Object.keys(modes).length >= 8) return
      runs++
      modes[key] = (modes[key] ?? 0) + 1
    },
    /** Where the player is now. The last value is where they left. */
    at(name: string) { place = label(name, 48) },
    /** Playing time. Long gaps are a sleeping tab, not play. */
    tick(ms: number) { if (ms > 0 && ms < 1000) active += ms },
    frame(p95: number) { if (Number.isFinite(p95) && p95 > 0) frame = Math.min(10000, Math.round(p95)) },
    row(user: string, device: PulseRow['device']): PulseRow {
      return { ...id, user, device, firstInput, objective, active: Math.round(active / 1000), runs, modes: { ...modes }, place, frame }
    },
  }
}
