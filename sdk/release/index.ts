/** Registers `sw.js` and calls `ready(apply)` when a newer build is waiting, also one left waiting by the last visit.
 *  A plain reload cannot switch to it while the game is open. Save, then call `apply()`: it switches and reloads.
 *  If another tab switched first, `ready` is called here too, because this tab still runs the old code. */
export async function watchUpdates(ready: (apply: () => void) => void, path = './sw.js') {
  const workers = navigator.serviceWorker
  if (!workers) return
  let had = !!workers.controller, asked = false
  workers.addEventListener('controllerchange', () => {
    if (asked) location.reload()
    else if (had) ready(() => location.reload())
    had = true
  })
  const registration = await workers.register(path)
  const offer = () => {
    const next = registration.waiting
    if (next && workers.controller) ready(() => { asked = true; next.postMessage('xcartridge:update') })
  }
  registration.addEventListener('updatefound', () => {
    const next = registration.installing
    next?.addEventListener('statechange', () => { if (next.state === 'installed') offer() })
  })
  offer()
}

/** Returns the build name, version and channel joined for display, or throws if one is blank. */
export function buildLabel(name: string, version: string, channel: string) {
  if (!name.trim() || !version.trim() || !channel.trim())
    throw Error('Missing build identity')
  return [name, version, channel].join(' · ')
}
/** Names of the checks a release must pass. */
export const readinessChecks = [
  'tests',
  'campaign',
  'recovery',
  'rollback',
  'offline',
  'feedback',
  'privacy',
  'share',
  'staging',
  'controller',
  'ios',
  'android',
  'humans',
  'stability',
  'difficulty',
] as const
export type Evidence = {
  build: string
  checks: Record<string, string>
  players: number
  wave: number
  match: number
  upgrade: number
  sessions: number
  crashes: number
  lost: number
  bytes: number
  fps: number
  inputP95: number
  minutes: number
  pauseTaps: number
  rates: number[]
}
// Total build size is reported, never judged. Art, audio and later chapters can
// be as large as the game needs. Pass a limit only if this game chose one.
export function betaStatus(
  build: string,
  e: Partial<Evidence>,
  limit = Infinity,
) {
  const gaps: string[] = []
  if (!build || build !== e.build) gaps.push('stale build')
  for (const name of readinessChecks)
    if (typeof e.checks?.[name] !== 'string' || !e.checks[name].trim())
      gaps.push(name)
  const count = (n: unknown): n is number =>
    Number.isSafeInteger(n) && Number(n) >= 0
  const n = e.players
  if (!count(n) || n < 15) gaps.push('15 human testers')
  for (const [name, min] of [
    ['wave', 0.85],
    ['match', 0.75],
    ['upgrade', 0.8],
  ] as const) {
    const wins = e[name]
    if (!count(n) || !n || !count(wins) || wins > n || wins / n < min)
      gaps.push(name)
  }
  if (
    !count(e.sessions) ||
    !e.sessions ||
    e.sessions < (n ?? 0) ||
    !count(e.crashes) ||
    e.crashes / e.sessions > 0.01
  )
    gaps.push('99% crash-free')
  if (e.lost !== 0) gaps.push('save losses')
  if (!count(e.bytes) || !e.bytes || e.bytes > limit) gaps.push('size')
  if (
    !Number.isFinite(e.minutes) ||
    e.minutes! < 15 ||
    !Number.isFinite(e.fps) ||
    e.fps! < 30 ||
    !Number.isFinite(e.inputP95) ||
    e.inputP95! < 0 ||
    e.inputP95! > 100 ||
    !count(e.pauseTaps) ||
    e.pauseTaps < 20
  )
    gaps.push('device performance')
  if (
    !Array.isArray(e.rates) ||
    e.rates.length !== 3 ||
    [0.8, 0.6, 0.2].some(
      (target, i) =>
        !Number.isFinite(e.rates![i]) ||
        Math.abs(e.rates![i] - target) > 0.05000001,
    )
  )
    gaps.push('difficulty')
  return { build, ready: gaps.length === 0, gaps }
}
