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
  // A tab that stays open for days never looks for a new build by itself.
  let looked = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - looked < 600_000) return
    looked = Date.now(); registration.update().catch(() => {})
  })
  const offer = () => {
    const next = registration.waiting
    if (next && workers.controller) ready(() => { asked = true; next.postMessage('xcartridge:update') })
  }
  const follow = () => {
    const next = registration.installing
    next?.addEventListener('statechange', () => { if (next.state === 'installed') offer() })
  }
  registration.addEventListener('updatefound', follow)
  // On a busy phone the browser finds the new build before this line runs, and tells nobody again.
  follow()
  offer()
}

/** A button for the title screen that appears when a newer version is waiting. Without it a player keeps the old one until every tab of the game is
 *  closed, which on a phone can take weeks. It shows while `when()` is true. A tap calls `save`, which returns true once the game is stored or there
 *  is nothing to lose, and only then switches. Style it with `.update-ready`. */
export async function updateButton({ when, save, text = 'Update ready', path }: { when: () => boolean; save: () => Promise<boolean> | boolean; text?: string; path?: string }) {
  await watchUpdates(apply => {
    document.querySelector('.update-ready')?.remove()
    const button = document.createElement('button'), style = document.createElement('style')
    style.textContent = ':where(.update-ready){position:fixed;z-index:60;top:max(8px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));min-height:44px;padding:8px 18px;border:2px solid #fff;border-radius:22px;background:#175c3c;color:#fff;font:600 16px/1.2 system-ui,sans-serif;cursor:pointer}.update-ready[hidden]{display:none}'
    button.type = 'button'; button.className = 'update-ready'; button.textContent = text; button.hidden = !when()
    button.append(style); document.body.append(button)
    const watch = setInterval(() => { if (button.isConnected) button.hidden = !when(); else clearInterval(watch) }, 300)
    button.onclick = async () => {
      button.disabled = true
      // A save may be on its way already, so it gets two seconds.
      let stored = false
      for (let i = 0; i < 20 && !stored; i++) { if (i) await new Promise(go => setTimeout(go, 100)); try { stored = await save() } catch { /* counts as not stored */ } }
      if (stored) return apply()
      button.disabled = false; button.firstChild!.textContent = 'Could not save. Tap to try again'
    }
  }, path)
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
