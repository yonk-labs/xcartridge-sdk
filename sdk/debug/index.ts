import { ensure, isPlainData, natural } from '../contracts/index.js'
import type { Command, GameModule, Manifest, Snapshot } from '../contracts/index.js'
import { createRuntime } from '../runtime/index.js'
import { afterPaint, diagnostics } from '../diagnostics/index.js'

export type RecordMode = 'log' | 'debug'
/** Rows are [first tick, how many ticks in a row, commands as [type, args, seq]]. */
type Row = [number, number, [string, unknown, number][]]
export type Recording = { build: string; start: Snapshot; rows: Row[]; to: number; end?: string }
export type Report = {
  format: 1; game: string; build: string; mode: RecordMode; at: string; note: string; device: string
  text: string; recordings: Recording[]
}
type Data = Record<string, number | string | boolean>
type Scene = { name: string; ms: number; note: string; taps: Record<string, number> }
type Recorded = {
  readonly tick: number; readonly paused: unknown
  snapshot(revision: number): Snapshot
  watch(listener: ((tick: number, commands: readonly Command[]) => void) | null): void
}
export type Recorder = NonNullable<ReturnType<typeof createRecorder>>

const MAX_LINES = 400, MAX_ROWS = 5000, WAIT_MS = 15000, FREEZE_MS = 1000, AWAY_MS = 60000, SLOW_MS = 50
const modeKey = (id: string) => 'xcartridge-record/' + id
const logKey = (id: string) => 'xcartridge-record-log/' + id
const movesKey = (id: string) => 'xcartridge-record-moves/' + id
const clock = (ms: number) => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0')
const describe = (data: Data) => Object.entries(data)
  .filter(([, v]) => typeof v !== 'object').map(([k, v]) => k + ' ' + String(v).slice(0, 128)).join(', ')

// Key order can differ between a played state and a decoded one, so keys are sorted first.
// Math.sin, atan2 and others differ in the last digits between browsers and Node, so fractions are rounded.
function fingerprint(state: unknown) {
  const text = JSON.stringify(state, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1))
    : typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(9) : v) ?? ''
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  return text.length + '-' + (hash >>> 0).toString(16)
}

/** Turns recording on or off for this browser. Off also deletes what was recorded. Takes effect on the next page load. */
export function setRecordMode(id: string, mode: RecordMode | null) {
  if (mode) return localStorage.setItem(modeKey(id), mode)
  for (const key of [modeKey(id), logKey(id), movesKey(id)]) localStorage.removeItem(key)
}
/** Reads `?log`, `?debug`, `?log=off` or `?debug=off` from the address, remembers it, and returns the mode or null. */
export function recordMode(id: string): RecordMode | null {
  const query = new URLSearchParams(location.search)
  const asked = (['debug', 'log'] as const).find(m => query.has(m))
  const mode = asked && query.get(asked) !== 'off' ? asked : null
  try {
    if (asked) setRecordMode(id, mode)
    const kept = localStorage.getItem(modeKey(id))
    return kept === 'log' || kept === 'debug' ? kept : null
  } catch { return mode } // blocked storage: this page only
}

/** Returns null unless recording is on. Otherwise notes scenes, events, errors, waits and freezes, and in debug mode
 *  every command. Nothing leaves the browser: the player copies or exports the report. */
export function createRecorder({ id, build, session = false }: { id: string; build?: string; session?: boolean }) {
  const mode = session ? 'debug' : recordMode(id)
  if (!mode) return null
  // `stamp` writes the real build into the page. A version number often stays the same between deploys.
  const version = document.querySelector<HTMLMetaElement>('meta[name=build]')?.content || build || 'unknown'
  const metrics = diagnostics(), abort = new AbortController()
  const fresh = () => ({ lines: [] as string[], totals: {} as Record<string, number>, active: 0, away: 0, slow: {} as Record<string, number>, scene: null as Scene | null })
  let log = fresh(), before: Recording | null = null, older: Recording | null = null, current: Recording | null = null, crash: Recording | null = null
  let runtime: Recorded | null = null, lastRow = '', full = false, lastText = '', repeats = 0, failedAt = -Infinity
  let last: number | undefined, hidden = false, quiet = 0, savedLog = 0, savedMoves = 0, raf = 0

  // A fault in here must never reach the game.
  const safe = <A extends unknown[]>(work: (...args: A) => void) => (...args: A) => {
    try { work(...args) } catch (error) { console.warn('Recorder:', error) }
  }
  function add(text: string, detail = '') {
    const line = clock(log.active).padStart(6) + '  ' + text + detail
    // An error in every frame would push everything else out.
    if (text === lastText && log.lines.length) log.lines[log.lines.length - 1] = line + ' ×' + (++repeats)
    else { repeats = 1; lastText = text; log.lines.push(line) }
    if (log.lines.length > MAX_LINES) log.lines.shift()
  }
  const summary = (s: Scene) => [s.name.toUpperCase() + ' ' + clock(s.ms), s.note,
    Object.entries(s.taps).map(([k, n]) => k + ' ×' + n).join(', ')].filter(Boolean).join(' · ')
  function close(why = '') {
    if (!log.scene) return
    log.totals[log.scene.name] = (log.totals[log.scene.name] ?? 0) + log.scene.ms
    add(summary(log.scene) + why)
    log.scene = null
  }
  const open = (name: string, note = '') => { log.scene = { name, ms: 0, note, taps: {} } }

  function joined(): Recording | null {
    return current && older ? { ...older, rows: [...older.rows, ...current.rows], to: current.to } : current
  }
  const played = (r: Recording | null) => !!r && r.to > r.start.tick
  function store(moves: boolean) {
    savedLog = log.active
    if (session) return
    // Turned off in Settings or in another tab: what was deleted stays deleted.
    try { if (!localStorage.getItem(modeKey(id))) return } catch { return }
    try { localStorage.setItem(logKey(id), JSON.stringify(log)) } catch { /* full or blocked: memory still has it */ }
    if (!moves || mode !== 'debug') return
    savedMoves = log.active
    // Until something is played, the recording from before a crash is the one to keep.
    const now = joined()
    try { localStorage.setItem(movesKey(id), JSON.stringify(crash ?? (played(now) ? now : before))) } catch { localStorage.removeItem(movesKey(id)) }
  }
  function begin() {
    const start = runtime!.snapshot(0)
    if (!isPlainData(start.state)) return add('The save holds more than plain data, so moves from here cannot be replayed')
    current = { build: version, start: JSON.parse(JSON.stringify(start)), rows: [], to: start.tick }
    lastRow = ''
  }
  function applied(tick: number, commands: readonly Command[]) {
    if (!current || full) return
    const row = current.rows.at(-1)
    // The same tick again: the rules threw, and the game goes on without the command. So does this recording. What led to the crash is kept beside it.
    if (row && tick < row[0] + row[1]) {
      if (crash?.to !== tick) crash = structuredClone(joined())
      if (row[1] > 1) row[1]--; else { current.rows.pop(); lastRow = '' }
    }
    if (commands.length) {
      const text = JSON.stringify(commands.map(c => [c.type, c.args ?? null, c.seq]))
      const tail = current.rows.at(-1)
      if (tail && tail[0] + tail[1] === tick && lastRow === text) tail[1]++
      else {
        if (current.rows.length >= MAX_ROWS) {
          const old = current
          try { begin() } catch { /* the state is broken, so keep what led to it */ }
          if (current === old) { full = true; return add('Moves after tick ' + old.to + ' are not recorded') }
          older = old
        }
        current.rows.push([tick, 1, JSON.parse(text)])
        lastRow = text
      }
    }
    current.to = tick
  }

  function fail(error: unknown) {
    const e = error as Partial<Error> | undefined
    const at = /[^/\s(]+:\d+:\d+/.exec(e?.stack ?? '')?.[0]
    add('!! ' + String(e?.message ?? error).slice(0, 200) + (at ? ' at ' + at : ''), runtime ? ' (tick ' + runtime.tick + ')' : '')
    // A frame loop can throw 60 times a second.
    if (performance.now() - failedAt < 2000) return
    failedAt = performance.now()
    store(true)
  }
  const own = (target: EventTarget | null) => target instanceof Element && !!target.closest('[data-recorder]')
  function acted(e: Event, what: string) {
    if (own(e.target)) return
    if (quiet >= WAIT_MS) add('waited ' + clock(quiet) + ' before the next move')
    quiet = 0
    if (!log.scene) open('play')
    const taps = log.scene!.taps
    if (what in taps || Object.keys(taps).length < 12) taps[what] = (taps[what] ?? 0) + 1
  }
  function tapped(e: PointerEvent) {
    // Disabled buttons swallow or redirect the event, so look at what is under the finger.
    const hit = document.elementsFromPoint?.(e.clientX, e.clientY).find(el => el.matches('button,a,input,select,summary,canvas,[role=button]'))
      ?? (e.target instanceof Element ? e.target : null)
    const name = hit?.getAttribute('aria-label') || (hit?.matches('button,a,summary,[role=button]') && [...hit.childNodes].map(n => n.textContent).join(' ').trim().replace(/\s+/g, ' ')) || hit?.id || hit?.localName || 'page'
    if (!own(e.target) && hit?.matches(':disabled,[aria-disabled=true]')) add('tapped "' + name.slice(0, 40) + '" while it was disabled')
    acted(e, name.slice(0, 40))
    if (!own(e.target)) afterPaint(e.timeStamp, ms => metrics.sample('input', ms))
  }
  function frame(now: number) {
    raf = requestAnimationFrame(loop)
    const gap = last === undefined ? 0 : now - last
    last = now
    if (hidden || gap > AWAY_MS || runtime?.paused) { log.away += gap; hidden = document.hidden; return }
    if (gap >= FREEZE_MS) add('screen froze for ' + (gap / 1000).toFixed(1) + ' s')
    if (gap) metrics.sample('frame', gap)
    if (gap > SLOW_MS) { const at = log.scene?.name ?? 'play'; log.slow[at] = (log.slow[at] ?? 0) + 1 }
    log.active += gap
    quiet += gap
    if (!log.scene) open('play')
    log.scene!.ms += gap
    if (log.active - savedLog > 5000) store(log.active - savedMoves > 30000)
  }
  const loop = safe(frame)

  safe(() => {
    if (session) return
    let kept: string | null = null, moves: string | null = null
    try { kept = localStorage.getItem(logKey(id)); moves = localStorage.getItem(movesKey(id)) } catch { /* blocked */ }
    try { if (kept) { log = { ...fresh(), ...JSON.parse(kept) }; close(' · page closed') } } catch { log = fresh() }
    try { if (moves) before = JSON.parse(moves) } catch { /* unreadable: start again */ }
    savedLog = savedMoves = log.active
  })()
  const on = { capture: true, signal: abort.signal }
  document.addEventListener('pointerdown', safe(tapped), on)
  document.addEventListener('keydown', safe(e => { if (!e.repeat) acted(e, 'keys') }), on)
  document.addEventListener('visibilitychange', safe(() => { hidden = true; if (document.hidden) store(true) }), on)
  window.addEventListener('pagehide', safe(() => store(true)), on)
  window.addEventListener('error', safe(e => fail(e.error ?? e.message)), on)
  window.addEventListener('unhandledrejection', safe(e => fail(e.reason)), on)
  raf = requestAnimationFrame(loop)
  // A missing value turns into text without any error, so nobody hears of it unless somebody reads the screen.
  const reader = typeof MutationObserver === 'undefined' ? null : new MutationObserver(safe((changes: MutationRecord[]) => {
    for (const { type, target, addedNodes } of changes) for (const node of type === 'characterData' ? [target] : addedNodes) {
      const near = node instanceof Element ? node : node.parentElement, odd = /.{0,24}(\bundefined\b|\bNaN\b|\[object \w+\]).{0,24}/.exec(node.textContent ?? '')
      if (odd && !own(near) && !near?.closest('script,style')) add('the screen says "' + odd[0].trim() + '"')
    }
  }))
  reader?.observe(document.documentElement, { subtree: true, childList: true, characterData: true })
  abort.signal.addEventListener('abort', () => reader?.disconnect())

  const device = () => window.innerWidth + 'x' + window.innerHeight + ' at ' + window.devicePixelRatio + 'x' + (window.matchMedia?.('(pointer: coarse)').matches ? ', touch' : '') + ', ' + navigator.userAgent
  function text(note = '') {
    const totals = { ...log.totals }
    if (log.scene) totals[log.scene.name] = (totals[log.scene.name] ?? 0) + log.scene.ms
    const m = metrics.export()
    return [
      id + ' play log, build ' + version,
      'Played ' + clock(log.active) + ', paused or away ' + clock(log.away),
      device(),
      m.frame ? 'Frames: ' + Math.round(m.frame.p95) + ' ms p95, ' + Math.round(m.frame.max) + ' ms worst' + (Object.keys(log.slow).length ? '. Over ' + SLOW_MS + ' ms: ' + Object.entries(log.slow).map(([at, n]) => n + ' in ' + at).join(', ') : '') + (m.input ? '. Tap to screen: ' + Math.round(m.input.p95) + ' ms p95' : '') : '',
      'Time: ' + Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([k, ms]) => k + ' ' + clock(ms)).join(', '),
      '', ...log.lines, log.scene ? clock(log.active).padStart(6) + '  now in ' + summary(log.scene) : '',
      ...note.trim() ? ['', 'Note: ' + note.trim()] : [],
    ].join('\n')
  }
  function report(note = ''): Report {
    const now = joined()
    let end: string | undefined
    if (now && !full) try { end = fingerprint(runtime!.snapshot(0).state) } catch { /* a broken state is what is being reported */ }
    return { format: 1, game: id, build: version, mode: mode!, at: new Date().toISOString(), note, device: device(), text: text(note),
      recordings: [before, crash, now && { ...now, end }].filter(r => !!r) }
  }
  function dispose() {
    abort.abort()
    cancelAnimationFrame(raf)
    runtime?.watch(null)
    delete (globalThis as { xcartridgeReport?: unknown }).xcartridgeReport
  }
  // For play-testing agents and browser tests.
  ;(globalThis as { xcartridgeReport?: unknown }).xcartridgeReport = report
  return {
    mode, text, report, dispose,
    get paused() { return !runtime || !!runtime.paused },
    get played() { return clock(log.active) },
    /** Names the screen or activity the player is in now and closes the one before. */
    scene: safe((name: string, data: Data = {}) => { close(); open(name, describe(data)) }),
    /** Adds one line. */
    event: safe((name: string, data: Data = {}) => add([name, describe(data)].filter(Boolean).join(' · '))),
    /** Adds an error the game caught itself. Uncaught ones are noted already. */
    error: safe(fail),
    /** Follows a runtime. Call again after replacing it, for example on restart. */
    attach: safe((next: Recorded) => {
      runtime?.watch(null)
      if (played(joined())) before = joined()
      older = current = null
      full = false
      runtime = next
      if (mode !== 'debug') return
      next.watch(safe(applied))
      begin()
    }),
    clear: safe(() => {
      const scene = log.scene?.name
      log = fresh()
      if (scene) open(scene)
      before = older = current = crash = null
      full = false
      lastText = ''
      if (runtime && mode === 'debug') begin()
      store(true)
    }),
  }
}

/** Adds a small panel with Copy, Export and Clear. It floats and shows only while the game is paused, or stays in
 *  `host` when you pass one. Returns a remove function. */
export function recorderPanel(recorder: Recorder, host?: HTMLElement) {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Node[]): HTMLElementTagNameMap[K] => {
    const el = document.createElement(tag)
    Object.assign(el, props)
    el.append(...kids)
    return el
  }
  const title = make('summary'), said = make('output')
  const note = make('textarea', { rows: 2, placeholder: 'What happened?' })
  const manual = make('textarea', { rows: 6, readOnly: true, hidden: true })
  note.setAttribute('aria-label', 'Your note')
  manual.setAttribute('aria-label', 'Report text')
  const button = (textContent: string, onclick: () => void) => make('button', { type: 'button', textContent, onclick })
  const copy = button('Copy', async () => {
    const text = recorder.text(note.value)
    try { await navigator.clipboard.writeText(text); said.textContent = 'Copied' } catch {
      manual.value = text
      manual.hidden = false
      manual.focus()
      manual.setSelectionRange(0, text.length)
      // Without https there is no navigator.clipboard. The old command still works there, also on a phone.
      let copied = false
      try { copied = document.execCommand('copy') } catch { /* the text stays selected */ }
      said.textContent = copied ? 'Copied' : 'Select the text and copy it'
    }
  })
  const save = button('Export', () => {
    const report = recorder.report(note.value), debug = recorder.mode === 'debug'
    const url = URL.createObjectURL(new Blob([debug ? JSON.stringify(report) : report.text], { type: debug ? 'application/json' : 'text/plain' }))
    make('a', { href: url, download: report.game + (debug ? '-debug.json' : '-log.txt') }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    said.textContent = 'Exported'
  })
  const clear = button('Clear', () => { recorder.clear(); manual.hidden = true; said.textContent = 'Cleared' })
  const what = make('p', { textContent: recorder.mode === 'debug'
    ? 'Export holds your save and every move. Copy holds the play log only. Nothing is sent by itself.'
    : 'Holds what you did, for how long, and your screen and browser. Nothing is sent by itself.' })
  const box = make('details', {}, title, what, note, make('div', {}, copy, save, clear), said, manual)
  // A shadow root keeps the game's own styles out.
  const root = make('div')
  root.dataset.recorder = ''
  root.style.cssText = 'all:initial;'
  root.attachShadow({ mode: 'open' }).append(box)
  const line = 'font:14px/1.4 system-ui,sans-serif;'
  box.style.cssText = line + 'color:#fff;background:#111;border:1px solid #888;border-radius:8px;padding:0 10px;text-align:left;box-sizing:border-box;' +
    (!host ? 'position:fixed;left:8px;bottom:8px;z-index:2147483647;max-width:calc(100vw - 16px);max-height:70vh;overflow:auto;' : '')
  title.style.cssText = 'cursor:pointer;padding:12px 0;'
  // Safari on iPhone zooms the page into a text box with type under 16px.
  for (const el of [note, manual]) el.style.cssText = line + 'font-size:16px;width:100%;min-width:220px;box-sizing:border-box;margin:8px 0;color:#111;background:#fff;'
  for (const el of [copy, save, clear]) el.style.cssText = line + 'min-height:44px;padding:0 14px;margin:0 8px 8px 0;color:#111;background:#eee;border:0;border-radius:6px;'
  // Typing a note must not steer, pause or restart the game.
  for (const type of ['keydown', 'keyup', 'pointerdown', 'click']) root.addEventListener(type, e => e.stopPropagation())
  const refresh = () => { root.style.display = host || recorder.paused ? 'block' : 'none'; title.textContent = (recorder.mode === 'debug' ? 'Debug' : 'Play log') + ' · ' + recorder.played }
  refresh()
  const timer = setInterval(refresh, 250)
  ;(host ?? document.body).append(root)
  return () => { clearInterval(timer); root.remove() }
}

/** Plays a debug report again with your rules and returns the runtime at the end, or at `until`. `matches` says whether
 *  the state is the one the player had, and is null when that is unknown. `error` is what the rules threw, if they did. */
export function replayReport<S, V>(manifest: Manifest, game: GameModule<S, V>, report: Report,
  { which = -1, until = Infinity, build, sample }: {
    which?: number; until?: number; build?: string
    sample?: (tick: number, view: () => V) => void
  } = {}) {
  ensure(report?.format === 1 && Array.isArray(report.recordings), 'Not a debug report')
  ensure(report.game === manifest.id, 'Report is from another game: ' + report.game)
  const recording = report.recordings.at(which)
  ensure(recording, 'This report has no moves to replay. Was it made with ?debug?')
  const { start, rows, to } = recording
  ensure(start?.saveVersion === manifest.saveVersion, 'Report uses save version ' + start?.saveVersion + ', the game uses ' + manifest.saveVersion)
  ensure(Array.isArray(rows) && natural(to) && to >= start.tick, 'Damaged report')
  const batches = new Map<number, Row[2]>()
  for (const [first, count, commands] of rows) for (let i = 0; i < count && first + i <= to; i++) batches.set(first + i, commands)
  const run = createRuntime(manifest, game, start.seed, { ...start, pending: [], backlog: 0 })
  run.resume()
  const last = Math.min(to, until)
  let error: string | null = null
  try {
    sample?.(run.tick, run.view)
    while (run.tick < last) {
      const tick = run.tick + 1
      for (const [type, args, seq] of batches.get(tick) ?? []) run.enqueue({ tick, seq, type, args })
      if (manifest.scheduler === 'calendar') { run.schedule(1); run.drain(1) }
      else ensure(run.step(), 'The recorded move at tick ' + tick + ' is no longer legal')
      sample?.(run.tick, run.view)
    }
  } catch (e) { error = e instanceof Error ? e.message : String(e) }
  const known = !error && last === to && recording.end
  return { runtime: run, tick: run.tick, error, matches: known ? fingerprint(run.snapshot(0).state) === recording.end : null,
    otherBuild: !!build && build !== recording.build }
}

/** Replay a player export in isolation. Reject foreign builds before running any rules and return only verified samples. */
export function reviewReport<S, V, T>(manifest: Manifest, game: GameModule<S, V>, report: Report, build: string, describe: (view: V) => T) {
  ensure(report?.game === manifest.id && report.format === 1 && Array.isArray(report.recordings), 'Choose a replay from this game.')
  const r = report.recordings.at(-1)
  ensure(r && r.start && r.end, 'This recording has no final state.')
  ensure(build && report.build === build && r.build === build, 'This replay needs a different game build.')
  const first = r.start.tick
  ensure(natural(first) && natural(r.to) && r.to >= first && r.to - first <= 100000 && Array.isArray(r.rows) && r.rows.length <= 2 * MAX_ROWS, 'Invalid replay length.')
  let previous = first, orders = 0
  for (const [tick, count, commands] of r.rows) {
    ensure(natural(tick) && tick > previous && natural(count) && count > 0 && tick + count - 1 <= r.to && Array.isArray(commands), 'Invalid replay sequence.')
    previous = tick + count - 1
    orders += commands.length * count
    ensure(orders <= 200000, 'Too many commands.')
  }
  const frames: { tick: number; state: T }[] = []
  const interval = Math.max(1, Math.ceil((r.to - first) / 60))
  const replay = replayReport(manifest, game, report, { sample(tick, view) {
    if (tick === r.to || (tick - first) % interval === 0) frames.push({ tick, state: describe(view()) })
  } })
  ensure(!replay.error && replay.tick === r.to && replay.matches === true, 'Replay did not reproduce the recorded result.')
  return { frames, orders, first, last: r.to }
}
