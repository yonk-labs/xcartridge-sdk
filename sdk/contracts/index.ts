/** The game profile names a manifest may declare. */
export const profiles = ['casual','puzzle','city-tycoon','career-franchise','action','strategy','adventure','fleet'] as const
export type Schedule =
  | { scheduler?: 'fixed'; tickHz: 20 | 30 | 60; tickMs?: never }
  | { scheduler: 'timed-puzzle'; tickMs: number; tickHz?: never }
  | { scheduler: 'calendar' | 'turn' | 'move'; tickHz?: never; tickMs?: never }
export type Manifest = Schedule & {
  id: string
  version: string
  saveVersion: number
  profile?: typeof profiles[number]
  renderer: 'canvas2d' | 'webgl' | 'dom'
  offline: boolean
  /** Compressed first-load targets chosen by the game. firstPlayableKB is
   *  optional and covers only what loads before play starts, never the build. */
  budgets: { initialJsKB: number; firstPlayableKB?: number; maxDpr: number }
}
export type Command = { tick: number; seq: number; type: string; args: unknown }
export type Snapshot<T = unknown> = {
  gameId: string; saveVersion: number; revision: number; seed: number; tick: number; state: T
  /** Optional wall-clock time in milliseconds for checkpoint labels. */
  savedAt?: number
  pending?: Command[]
  backlog?: number
}
export interface GameModule<S, V> {
  init(seed: number): S
  step(state: S, commands: readonly Command[], dtSeconds: number): S
  project(state: Readonly<S>): V
  encode(state: S): unknown
  decode(raw: unknown, saveVersion: number): S
  legal?(state: Readonly<S>, command: Command): boolean
  /** Removes what the player must not learn, such as a rival's hidden plan, from the copy `forecast` runs on. */
  conceal?(draft: S): S
}
export type Commit = 'ok' | 'conflict' | 'duplicate'
export interface Storage {
  load(): Promise<Snapshot | null>
  commit(snapshot: Snapshot, expectedRevision: number, claims?: readonly string[]): Promise<Commit>
}
/** Throws an Error with `message` when `condition` is falsy, and narrows its type otherwise. */
export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}
/** Returns true for a safe integer of zero or more. */
export const natural = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) >= 0
const positive = (n: unknown) => natural(n) && n > 0
const object = (v: unknown): v is Record<string,unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const validId = (s: unknown): s is string => typeof s === 'string' && /^[a-z][a-z0-9-]+$/.test(s)

/** Validates a game manifest and returns a deep copy of it, or throws on the first invalid or unknown field. */
export function parseManifest(m: unknown): Manifest {
  ensure(object(m) && validId(m.id), 'Invalid game id')
  ensure(Object.keys(m).every(k => ['id','version','saveVersion','profile','scheduler','tickHz','tickMs','renderer','offline','budgets'].includes(k)), 'Unknown manifest field')
  ensure(typeof m.version === 'string' && /^\d+\.\d+\.\d+$/.test(m.version) && positive(m.saveVersion), 'Invalid version')
  ensure(m.profile === undefined || profiles.some(p => p === m.profile), 'Invalid profile')
  ensure(['canvas2d','webgl','dom'].some(r => r === m.renderer) && typeof m.offline === 'boolean', 'Invalid renderer or offline flag')
  const b = m.budgets
  ensure(object(b) && Object.keys(b).every(k => ['initialJsKB','firstPlayableKB','maxDpr'].includes(k)) &&
    positive(b.initialJsKB) && (b.firstPlayableKB === undefined || positive(b.firstPlayableKB)) &&
    typeof b.maxDpr === 'number' && b.maxDpr >= 1 && b.maxDpr <= 3, 'Invalid budgets')
  const mode = m.scheduler !== undefined ? m.scheduler : 'fixed'
  if (mode === 'fixed') ensure([20,30,60].some(rate => rate === m.tickHz) && m.tickMs === undefined, 'Expected tickHz only')
  else if (mode === 'timed-puzzle') ensure(positive(m.tickMs) && Number(m.tickMs) <= 10000 && m.tickHz === undefined, 'Expected tickMs only')
  else ensure(['calendar','turn','move'].some(s => s === mode) && m.tickMs === undefined && m.tickHz === undefined, 'Invalid scheduler or unexpected clock')
  return structuredClone(m) as Manifest
}

/** Throws unless the value is a well-formed command with a tick, sequence number, type and args. */
export function assertCommand(c: unknown): asserts c is Command {
  ensure(object(c) && positive(c.tick) && natural(c.seq) && typeof c.type === 'string' && c.type.trim() && 'args' in c, 'Invalid command')
}
/** Throws unless the value is a well-formed snapshot for this game id, including any pending commands. */
export function assertSnapshot(s: unknown, id: string): asserts s is Snapshot {
  ensure(object(s) && validId(id) && s.gameId === id && positive(s.saveVersion) && natural(s.revision) &&
    natural(s.tick) && natural(s.seed) && 'state' in s && s.state !== undefined, 'Invalid or foreign snapshot')
  if (s.backlog !== undefined) ensure(natural(s.backlog), 'Invalid calendar backlog')
  if (s.pending !== undefined) {
    ensure(Array.isArray(s.pending), 'Invalid pending commands')
    const keys = new Set<string>()
    for (const c of s.pending) {
      assertCommand(c)
      const key = c.tick + '/' + c.seq
      ensure(c.tick > s.tick && !keys.has(key), 'Stale or duplicate command')
      keys.add(key)
    }
  }
}
function plainData(v: unknown, seen: Set<object>): boolean {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return true
  if (typeof v === 'number') return Number.isFinite(v)
  if (typeof v !== 'object') return false
  if (seen.has(v)) return false
  if (Array.isArray(v)) {
    seen.add(v)
    for (let i = 0; i < v.length; i++) if (!Object.hasOwn(v, i) || !plainData(v[i], seen)) { seen.delete(v); return false }
    seen.delete(v)
    return true
  }
  const proto = Object.getPrototypeOf(v)
  if (proto !== Object.prototype && proto !== null) return false
  if (Object.getOwnPropertySymbols(v).length > 0) return false
  seen.add(v)
  // JSON leaves out a property that is undefined, and it reads the same afterwards.
  const ok = Object.values(v).every(item => item === undefined || plainData(item, seen))
  seen.delete(v)
  return ok
}
/** True when JSON keeps every part of the value. A Map, a typed array, Infinity, functions, symbols, sparse arrays or cycles fail.
 *  A property that is undefined is fine, undefined in an array is not. */
export const isPlainData = (v: unknown): boolean => plainData(v, new Set<object>())
