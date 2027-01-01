import type { PauseReason } from '../runtime/index.js'

// A host owns the only RAF for its scene. The pause path changes persistent
// controls synchronously, before any checkpoint or heavy game update.
const hosts = new WeakSet<object>()
/** Drives a runtime's render loop, pause overlay and visibility handling, and returns pause, resume and dispose. */
export function mountScene(runtime: {
  readonly paused: PauseReason | null
  pause(reason: PauseReason): void
  resume(): void
  dispose(): void
}, controls: { pause: HTMLButtonElement; overlay: HTMLElement; resume: HTMLButtonElement }, hooks: {
  /** Called each animation frame while running. Omit for pure DOM turn/move games to avoid idle 60Hz RAF wakeups. */
  renderFrame?(time: number): void
  release(): void
  suspend?(paused: boolean): void
  checkpoint?(): void
  /** False when nothing changed since the last save. An idle tab must not write
   * over, or lock out, another tab that is being played. */
  dirty?(): boolean
  dispose?(): void
}, options: {
  /** For screens with no clock: coming back to the tab continues play. A pause the
   * player chose still waits for them. Leave off for anything timed, or pass a
   * function when only some screens are, such as `() => screen !== 'battle'`. */
  autoResume?: boolean | (() => boolean)
  /** When false, Escape, blur and gamepad Start will not open or toggle the pause overlay (e.g. while on Title or Game Over). */
  active?: () => boolean
} = {}) {
  if (hosts.has(runtime)) throw Error('Scene already mounted')
  hosts.add(runtime)
  const abort = new AbortController()
  const opts = { signal: abort.signal }
  let raf: number | undefined
  let disposed = false
  let chosen = false
  const isActive = () => options.active ? options.active() : true
  const externalModalOpen = () =>
    [...document.querySelectorAll('dialog[open]')].some(d => !d.contains(controls.overlay))
    || !!document.querySelector('.controls[data-pad]')
  function draw(now: number) {
    raf = undefined
    if (disposed || runtime.paused || document.hidden || !hooks.renderFrame) return
    // One bad frame is reported as an error. It must not stop the game.
    try { hooks.renderFrame(now) } finally { start() }
  }
  function start() {
    if (!disposed && hooks.renderFrame && raf === undefined && !runtime.paused && !document.hidden) raf = requestAnimationFrame(draw)
  }
  function stop() {
    if (raf !== undefined) cancelAnimationFrame(raf)
    raf = undefined
  }
  function pause(reason: PauseReason = 'user') {
    if (disposed) return
    // Losing focus must not turn a pause the player chose into an automatic one.
    chosen = reason === 'user' || reason === 'scene' || (chosen && !!runtime.paused)
    runtime.pause(reason)
    controls.overlay.hidden = false
    controls.pause.disabled = true
    stop()
    hooks.release()
    hooks.suspend?.(true)
    if (!document.hidden) controls.resume.focus({ preventScroll: true })
  }
  function resume() {
    if (document.hidden || disposed || !runtime.paused || controls.resume.disabled) return
    hooks.release()
    runtime.resume()
    controls.overlay.hidden = true
    controls.pause.disabled = false
    hooks.suspend?.(false)
    start()
  }
  // Frames stop on pause, so a pad needs its own way out. Start must be up first, then pressed.
  let startHeld = true
  const padTimer = setInterval(() => {
    // A test may tear its page down without dispose().
    if (typeof document === 'undefined') return clearInterval(padTimer)
    if (!runtime.paused || document.hidden || !isActive() || externalModalOpen()) { startHeld = true; return }
    let held = false
    try { held = !!navigator.getGamepads?.().some(pad => pad?.connected && pad.buttons[9]?.pressed) } catch { /* refused */ }
    if (held && !startHeld && !controls.resume.disabled) resume()
    startHeld = held
  }, 50)
  function back() {
    const auto = options.autoResume
    if (!chosen && isActive() && (typeof auto === 'function' ? auto() : auto)) resume()
  }
  controls.pause.addEventListener('click', () => pause(), opts)
  controls.resume.addEventListener('click', resume, opts)
  window.addEventListener('keydown', e => {
    // Escape closes an open dialog first. It must not also pause the game behind it.
    if (!e.repeat && e.code === 'Escape' && isActive() && !externalModalOpen()) runtime.paused ? resume() : pause()
  }, opts)
  window.addEventListener('blur', () => { if (isActive()) pause('blur') }, opts)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (isActive()) pause('hidden')
      if (hooks.dirty?.() ?? true) hooks.checkpoint?.()
    } else {
      if (runtime.paused) back()
      else start()
    }
  }, opts)
  window.addEventListener('focus', back, opts)
  if (runtime.paused || (document.hidden && isActive())) pause(runtime.paused ?? 'hidden')
  else { controls.overlay.hidden = true; controls.pause.disabled = false; start() }
  return { pause, resume, dispose() {
    if (disposed) return
    disposed = true
    clearInterval(padTimer)
    stop()
    abort.abort()
    hooks.release()
    runtime.dispose()
    hooks.dispose?.()
  } }
}

/** For a button that asks before it acts. `tap(key)` is false the first time, so show the question, and true on a
 *  later tap. The second half of a double click lands on the same spot, so it does not count as an answer. */
export function askFirst(wait = 500) {
  let key: string | null = null, since = 0
  return {
    /** The key being asked about, or null. */
    get asking() { return key },
    tap(name: string) {
      if (key !== name) { key = name; since = performance.now(); return false }
      if (performance.now() - since < wait) return false
      key = null
      return true
    },
    /** Forget the question, when the player does something else. */
    clear() { key = null },
  }
}

/** Returns a function that writes text to a node at most once per interval and only when it changes. */
export function meter(node: HTMLElement, interval = 150) {
  let previous = -Infinity
  return (now: number, value: string) => {
    if (now - previous < interval) return
    previous = now
    if (node.textContent !== value) node.textContent = value
  }
}

/** Escapes HTML special characters (`&`, `<`, `>`, `"`, `'`) so state or player text can be placed safely inside text nodes or quoted attributes passed to `patch()`. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, ch =>
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;')
}

const patched = new WeakMap<Element, string>()
/** Updates a panel to match `html` and keeps the elements already on screen, so a
 * tap, focus, scroll or typed text survives a refresh. A tap held on a row while
 * that row moves can be lost. Give rows that come, go or
 * move a unique `data-key`. An element marked `data-keep` is left alone after its
 * first render. A `<details>` or `<dialog>` stays as the player left it. Only `patch` may write inside `root`. Escape player text yourself. */
export function patch(root: Element, html: string) {
  if (patched.get(root) === html) return
  const next = root.ownerDocument.createElement('template')
  next.innerHTML = html
  const focused = root.ownerDocument.activeElement as HTMLElement | null
  morph(root, next.content)
  patched.set(root, html)
  // Moving a row takes focus away from it.
  if (focused && focused !== root.ownerDocument.activeElement && root.contains(focused)) focused.focus({ preventScroll: true })
}
const keyOf = (node: Node) => (node as HTMLElement).dataset?.key
function morph(from: Node, to: Node) {
  const wanted = [...to.childNodes]
  const keys = new Set(wanted.map(keyOf))
  const keyed = new Map<string, Node>()
  // Rows that left go first, so their neighbours keep their own elements.
  for (const node of [...from.childNodes]) {
    const k = keyOf(node)
    if (k === undefined) continue
    if (!keys.has(k)) from.removeChild(node)
    else if (!keyed.has(k)) keyed.set(k, node)
  }
  let at = from.firstChild
  for (const want of wanted) {
    const key = keyOf(want)
    const have = key === undefined ? at : keyed.get(key) ?? null
    if (!have || have.nodeName !== want.nodeName || keyOf(have) !== key) { from.insertBefore(want, at); continue }
    if (have === at) at = at.nextSibling
    else from.insertBefore(have, at)
    if (have.nodeType !== 1) { if (have.nodeValue !== want.nodeValue) have.nodeValue = want.nodeValue; continue }
    const old = have as Element, now = want as Element
    if (old.hasAttribute('data-keep')) continue
    const players = (name: string) => name === 'open' && /^(DETAILS|DIALOG)$/.test(old.nodeName)
    for (const name of old.getAttributeNames()) if (!now.hasAttribute(name) && !players(name)) old.removeAttribute(name)
    for (const { name, value } of now.attributes) if (old.getAttribute(name) !== value && !players(name)) old.setAttribute(name, value)
    morph(old, now)
  }
  while (at) { const rest = at.nextSibling; from.removeChild(at); at = rest }
}

/** Keeps scene building and event playback from tripping over each other. `play` waits for the latest `show`, and a
 *  new `show`, `play` or `cut` ends the running one even if its animation never settles. Each promise is true if it finished. */
export function playback() {
  type Job = (signal: AbortSignal) => unknown
  let current = new AbortController(), building = 0, playing = 0, turn = 0
  let built: Promise<boolean> = Promise.resolve(true)
  function run(job: Job) {
    current.abort()
    const { signal } = current = new AbortController()
    return Promise.race([
      new Promise<boolean>(done => signal.addEventListener('abort', () => done(false), { once: true })),
      (async () => {
        await null // so a job that calls show() itself is the newer one
        if (signal.aborted) return false
        try { await job(signal) } catch (error) { if (!signal.aborted) throw error }
        return !signal.aborted
      })(),
    ])
  }
  return {
    /** True while the scene loads or plays. Refuse commands then. */
    get busy() { return building + playing > 0 },
    /** True only during `play`, so highlights can still be drawn while the scene loads. */
    get playing() { return playing > 0 },
    /** Builds the scene. After each await in `job`, stop if `signal.aborted`. */
    show(job: Job): Promise<boolean> {
      building++
      const result = run(job).finally(() => { building-- })
      built = result.catch(() => false)
      return result
    },
    /** Plays events on the built scene. After each await in `job`, stop if `signal.aborted`. */
    async play(job: Job): Promise<boolean> {
      const mine = ++turn
      playing++
      try {
        let latest, ready
        do ready = await (latest = built); while (latest !== built)
        return ready && mine === turn && await run(job)
      } finally { playing-- }
    },
    /** Stops everything, for example when the player leaves the screen. */
    cut() { turn++; current.abort() },
  }
}

export type ChoiceRow = { text:string; active?:boolean; disabled?:boolean }
// Caller owns styling. Keep nodes stable across updates so focus and touch
// targets survive changes to prices, health, assignments and availability.
export function choiceList(root:HTMLElement,count:number,onSelect:(index:number)=>void){
  if(!Number.isInteger(count)||count<1||count>1000)throw Error('Invalid row count')
  const info=document.createElement('div')
  info.className='entry'
  const rows=Array.from({length:count},(_,i)=>{
    const el=document.createElement('button')
    el.type='button'
    el.dataset.row=String(i)
    el.onclick=()=>onSelect(i)
    el.hidden=true
    return el
  })
  root.append(info,...rows)
  return {
    render(summary:string,entries:readonly ChoiceRow[]){
      if(entries.length>count)throw Error('Too many choices')
      info.textContent=summary
      rows.forEach((el,i)=>{
        const line=entries[i]
        el.hidden=!line
        el.textContent=line?.text??''
        el.disabled=!line||!!line.disabled
        el.classList.toggle('active',!!line?.active)
        if(line?.active===undefined)el.removeAttribute('aria-pressed')
        else el.setAttribute('aria-pressed',String(line.active))
      })
    },
    dispose(){ info.remove();for(const row of rows){row.onclick=null;row.remove()} }
  }
}

/** Adds a grid of numbered buttons to `root` and returns the cells and a dispose function. */
export function tileButtons(root:HTMLElement,columns:number,rows:number,onSelect:(index:number)=>void){
  if(![columns,rows].every(n=>Number.isInteger(n)&&n>0)||columns*rows>4096)throw Error('Invalid board dimensions')
  const previous=root.style.gridTemplateColumns
  root.style.gridTemplateColumns='repeat('+columns+',1fr)'
  const cells=Array.from({length:rows*columns},(_,i)=>{
    const el=document.createElement('button')
    el.type='button'
    el.dataset.cell=String(i)
    el.setAttribute('aria-label','Cell '+(i+1))
    el.onclick=()=>onSelect(i)
    root.append(el)
    return el
  })
  return {cells,dispose(){
    for(const el of cells){el.onclick=null;el.remove()}
    root.style.gridTemplateColumns=previous
  }}
}
