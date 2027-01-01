import { canBind, type Bindings, type ControlOptions } from './bindings.js'
import { connectedPad, standardPad } from './index.js'

const CSS = `.controls{text-align:left}.controls table{width:100%;border-collapse:collapse}.controls th{font-weight:inherit;text-align:left;padding:.2em .6em .2em 0}.controls thead th{opacity:.7;font-size:.85em}
.controls td{padding:.15em 0}.controls td button{min-width:2.75em;min-height:2.75em;margin:.1em .25em .1em 0;padding:.2em .6em;width:auto;font:inherit;font-size:.9em}.controls td button.none{outline:2px solid #ff5a36}
.controls td button[aria-pressed=true]{outline:3px solid currentColor}.controls [role=status]{min-height:1.4em;margin:.4em 0}.controls .feel{display:grid;grid-template-columns:repeat(auto-fit,minmax(11em,1fr));gap:.5em 1em;margin:.6em 0}
.controls .feel label{display:flex;gap:.5em;align-items:center;justify-content:space-between;min-height:2.75em}.controls .feel input[type=range]{flex:1;min-width:5em}.controls .feel input[type=checkbox]{width:1.5em;height:1.5em}
.controls-box{box-sizing:border-box;width:min(46rem,100vw - 1rem);max-height:calc(100dvh - 1rem);overflow:auto;border:0;border-radius:12px;padding:1rem;background:var(--controls-back,#171b22);color:var(--controls-ink,#f3f0e8)}
.controls-box::backdrop{background:#000a}.controls-box h2{margin:0}.controls-box>header{display:flex;justify-content:space-between;align-items:center;position:sticky;top:-1rem;margin:-1rem -1rem .5rem;padding:.75rem 1rem;background:inherit;z-index:1}
.controls-box button{background:#fff2;color:inherit;border:1px solid #fff4;border-radius:8px;min-height:2.75em;padding:.3em .9em;font:inherit;cursor:pointer}.controls-box button:disabled{opacity:.5;cursor:default}.controls-box button:focus-visible{outline:3px solid #ffd257;outline-offset:1px}`

/** The screen where a player changes keys, mouse and pad buttons, and how looking around and touch feel. It fills `host`, and takes its
 *  letters and colours from there. `has` leaves out what the game does not have. Returns `listening`, which is true while it waits for a
 *  key (leave Escape alone then), and `close` for when the screen goes away. */
export function controlsScreen(host: HTMLElement, controls: Bindings, has: { look?: boolean; touch?: boolean } = {}) {
  const doc = host.ownerDocument, abort = new AbortController(), opts = { signal: abort.signal, capture: true }
  if (!doc.getElementById('controls-css')) doc.head.append(Object.assign(doc.createElement('style'), { id: 'controls-css', textContent: CSS }))
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Record<string, unknown> = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] => { const e = doc.createElement(tag); Object.assign(e, more); e.append(...inside); return e }
  const box = make('div', { className: 'controls' }), table = make('div'), says = make('p', {}), feel = make('div', { className: 'feel' })
  says.setAttribute('role', 'status')
  let wait: { name: string; kind: 'keys' | 'pad'; old?: string | number } | null = null, frame = 0

  /** One button for each key it has, and one to add another. */
  function cell(name: string, kind: 'keys' | 'pad') {
    const all: (string | number)[] = kind === 'keys' ? controls.keysOf(name) : controls.padOf(name), out = make('td')
    const stick = kind === 'pad' && controls.list[name].stick
    if (stick && !all.length) { out.append(make('small', { textContent: stick + ' stick' })); return out }
    // Something that has no button at all any more stands out.
    const lost = !controls.keysOf(name).length && !controls.padOf(name).length && !controls.list[name].stick
    for (const old of [...all, undefined]) {
      if (old === undefined && all.length > 2) continue
      const word = old === undefined ? '+' : kind === 'keys' ? controls.nameOfKey(String(old)) : controls.nameOfPad(Number(old))
      const b = make('button', { type: 'button', textContent: word, className: lost ? 'none' : '', disabled: old === 'Escape' })
      b.setAttribute('aria-label', `${controls.label(name)}, ${kind === 'keys' ? 'key or mouse button' : 'gamepad button'}: ${old === undefined ? all.length ? 'add one' : 'none' : word}`)
      b.setAttribute('aria-pressed', String(!!wait && wait.name === name && wait.kind === kind && wait.old === old))
      b.dataset.of = `${name} ${kind} ${old ?? ''}`
      b.onclick = () => ask(name, kind, old)
      out.append(b)
    }
    return out
  }
  function show(focus = (doc.activeElement as HTMLElement | null)?.dataset?.of) {
    table.replaceChildren(make('table', {}, make('thead', {}, make('tr', {}, make('th', { textContent: 'Action' }), make('th', { textContent: 'Keys and mouse' }), make('th', { textContent: 'Gamepad' }))),
      make('tbody', {}, ...controls.names.map(name => { const head = make('th', { textContent: controls.label(name), scope: 'row' }); return make('tr', {}, head, cell(name, 'keys'), cell(name, 'pad')) }))))
    if (focus) table.querySelector<HTMLElement>(`[data-of="${focus}"]`)?.focus({ preventScroll: true })
  }
  function ask(name: string, kind: 'keys' | 'pad', old?: string | number) {
    if (kind === 'pad' && !connectedPad()) { says.textContent = 'Press any button on your gamepad first, then try again.'; return }
    wait = { name, kind, old }
    says.textContent = `${controls.label(name)}: press ${kind === 'keys' ? 'a key or a mouse button' : 'a button on the gamepad'}. Esc leaves it${old === undefined ? '' : ', Delete takes it away'}.`
    show(); cancelAnimationFrame(frame); if (kind === 'pad') box.dataset.pad = 'busy'; else delete box.dataset.pad; if (kind === 'pad') watch(new Set(connectedPad()?.buttons.flatMap((b, i) => b.pressed ? [i] : [])))
  }
  function done(to?: string | number) {
    if (!wait) return
    const { name, kind, old } = wait; wait = null
    if (to === undefined) { says.textContent = ''; delete box.dataset.pad }
    else {
      const lost = controls.set(name, kind, to, old), word = kind === 'keys' ? controls.nameOfKey(String(to)) : controls.nameOfPad(Number(to)), left = lost && (kind === 'keys' ? controls.keysOf(lost) : controls.padOf(lost)).length
      says.textContent = `${controls.label(name)} is now on ${word}.${lost ? ` ${controls.label(lost)} ${left ? 'keeps its other one' : 'has none now'}.` : ''}`
    }
    show(`${name} ${kind} ${to ?? old ?? ''}`)
  }
  function watch(down: Set<number>) {
    if (wait?.kind !== 'pad') return
    const now = new Set(connectedPad()?.buttons.flatMap((b, i) => b.pressed ? [i] : []) ?? []), hit = [...now].find(b => !down.has(b) && b < 17)
    if (hit !== undefined) {
      done(hit)
      // Menus leave the pad alone until this button is up again, or it would also press something here.
      const lift = () => {
        if (abort.signal.aborted) { delete box.dataset.pad; return }
        if (connectedPad()?.buttons[hit]?.pressed) frame = requestAnimationFrame(lift)
        else delete box.dataset.pad
      }
      return lift()
    }
    frame = requestAnimationFrame(() => watch(now))
  }
  const stop = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation() }
  addEventListener('keydown', e => {
    if (!wait) return
    stop(e)
    if (e.repeat) return
    if (e.code === 'Escape') return done()
    if (e.code === 'Delete' && wait.old !== undefined) { const { name, kind, old } = wait; wait = null; delete box.dataset.pad; controls.unset(name, kind, old!); says.textContent = ''; return show(`${name} ${kind} `) }
    if (wait.kind === 'pad') return
    if (!canBind(e.code)) { says.textContent = 'That key belongs to the browser or to a row of choices. Press another one.'; return }
    done(e.code)
  }, opts)
  // The press that answers must not also press what is under the mouse, so the click that follows it is taken too.
  let taken = false
  addEventListener('pointerdown', e => { taken = wait?.kind === 'keys' && e.pointerType === 'mouse'; if (taken) { stop(e); done('Mouse' + e.button) } }, opts)
  addEventListener('pointerup', e => { if (taken && e.pointerType === 'mouse') setTimeout(() => { taken = false }, 0) }, opts)
  for (const kind of ['mousedown', 'click', 'auxclick', 'contextmenu'] as const) addEventListener(kind, e => { if (taken) { stop(e); if (kind === 'click' || kind === 'contextmenu') taken = false /* auxclick comes before the menu of the right button */ } }, opts)
  addEventListener('wheel', e => { if (wait?.kind === 'keys' && e.deltaY) { stop(e); done(e.deltaY > 0 ? 'WheelDown' : 'WheelUp') } }, { ...opts, passive: false })

  function knobs() {
    const bar = (word: string, key: 'speed' | 'size', min: number, max: number) => { const i = make('input', { type: 'range', min: String(min), max: String(max), step: '0.1', value: String(controls.options[key]) }); i.oninput = () => controls.adjust({ [key]: Number(i.value) }); return make('label', {}, word, i) }
    const tick = (word: string, key: 'invert' | 'lefty') => { const i = make('input', { type: 'checkbox', checked: controls.options[key] }); i.onchange = () => controls.adjust({ [key]: i.checked } as Partial<ControlOptions>); return make('label', {}, word, i) }
    feel.replaceChildren(...has.look ? [bar('Looking speed', 'speed', 0.4, 2.5), tick('Up looks down', 'invert')] : [], ...has.touch ? [tick('Touch: stick on the right', 'lefty'), bar('Touch: size of buttons', 'size', 0.8, 1.6)] : [])
  }
  const back = make('button', { type: 'button', textContent: 'Back to standard' })
  back.onclick = () => { wait = null; cancelAnimationFrame(frame); delete box.dataset.pad; controls.reset(); says.textContent = 'Everything is back to standard.'; knobs(); show() }
  box.append(feel, says, table, back); host.replaceChildren(box); knobs(); show()
  const off = controls.onChange(() => { if (!wait) show() })
  return { get listening() { return !!wait }, close() { wait = null; cancelAnimationFrame(frame); abort.abort(); off(); host.replaceChildren() } }
}

/** Opens the controls screen in a window over the game, with its own Done button. Pause the game first. The promise ends when it closes. */
export function openControls(controls: Bindings, has: { look?: boolean; touch?: boolean } = {}, title = 'Controls'): Promise<void> {
  const box = document.createElement('dialog'), head = document.createElement('header'), name = document.createElement('h2'), done = document.createElement('button'), host = document.createElement('div')
  const from = document.activeElement as HTMLElement | null, abort = new AbortController()
  box.className = 'controls-box'; name.id = 'controls-title'; name.textContent = title; box.setAttribute('aria-labelledby', name.id)
  done.type = 'button'; done.textContent = 'Done'
  head.append(name, done); box.append(head, host); document.body.append(box)
  const screen = controlsScreen(host, controls, has)
  box.showModal(); done.focus()
  return new Promise(end => {
    const close = () => { if (!box.isConnected) return; abort.abort(); screen.close(); box.close(); box.remove(); from?.focus({ preventScroll: true }); end() }
    done.onclick = close
    box.addEventListener('cancel', e => { e.preventDefault(); if (!screen.listening) close() })
    // The game behind must not hear the keys that are pressed here. Escape closes this window and nothing else.
    addEventListener('keydown', e => { if (e.code === 'Escape' && !screen.listening) { e.preventDefault(); close() } e.stopPropagation() }, { signal: abort.signal, capture: true })
  })
}

/** Moves the focus to the nearest button in a direction, for a pad or arrow keys. Give the open menu, or the whole page. */
export function moveFocus(x: number, y: number, root: ParentNode = document) {
  const all = [...root.querySelectorAll<HTMLElement>('button:enabled,input:enabled,select:enabled,summary,[tabindex="0"]')].filter(b => (b.offsetParent || b.getClientRects().length > 0) && b.tabIndex >= 0 && !b.closest('[inert]'))
  const now = document.activeElement as HTMLElement | null
  if (!now || !all.includes(now)) return all[0]?.focus()
  const mid = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }, [cx, cy] = mid(now)
  let best: HTMLElement | null = null, least = Infinity
  for (const b of all) {
    if (b === now) continue
    const [bx, by] = mid(b), along = (bx - cx) * x + (by - cy) * y, aside = Math.abs((bx - cx) * y) + Math.abs((by - cy) * x)
    // Something straight ahead wins from something nearer but off to the side.
    if (along > 4 && along + aside * 2.5 < least) { least = along + aside * 2.5; best = b }
  }
  best?.focus(); best?.scrollIntoView({ block: 'nearest' })
}

/** True while the Controls window waits for a button of the pad. Nothing else may use the pad then. */
const padBusy = () => !!document.querySelector('.controls[data-pad]')

/** B on a pad does what Escape does to a window: it asks first, and closes it unless the game says no. */
const leave = (over: HTMLDialogElement) => { if (over.dispatchEvent(new Event('cancel', { cancelable: true }))) over.close() }

/** Walks through the buttons of an open menu with a pad. It takes what `shooterControls` or `standardPad` gave from `poll`. Call it once a frame while a menu is open. `back`
 *  and `start` are what B and Start do in this menu. They wait while a window such as Controls is open over it, and B closes that. */
export function walkMenu(from: { ok?: boolean; back?: boolean; start?: boolean; up?: boolean; down?: boolean; left?: boolean; right?: boolean } | { pressed: number }, { back, start, menu = 'main > section' }: { back?(): void; start?(): void; menu?: string } = {}) {
  if (padBusy()) return
  const hit = 'pressed' in from ? (b: number) => !!(from.pressed & 1 << b) : null, pad = 'pressed' in from ? { ok: hit!(0), back: hit!(1), start: hit!(9), up: hit!(12), down: hit!(13), left: hit!(14), right: hit!(15) } : from
  const over = document.querySelector<HTMLDialogElement>('dialog[open]'), root = over ?? [...document.querySelectorAll<HTMLElement>(menu)].find(m => m.getClientRects().length)
  if (pad.back) { if (over) leave(over); else back?.() }
  else if (pad.start) { if (!over) start?.() }
  else if (!root) return
  else if (pad.ok) (root.contains(document.activeElement) ? document.activeElement as HTMLElement : root.querySelector<HTMLElement>('button:enabled'))?.click()
  else if (pad.up || pad.down || pad.left || pad.right) moveFocus(Number(!!pad.right) - Number(!!pad.left), Number(!!pad.down) - Number(!!pad.up), root)
}

const WAYS = ['up', 'down', 'left', 'right'], STEP: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

/** Everything a menu, card or map game needs: `go` hears an action for each key, mouse button, wheel turn and pad button, and returns
 *  false when it did nothing with it. A pad also walks through the buttons on the page and presses them, so every game can be played
 *  with one. `event` is null for a pad. Returns a function that stops it. */
export function listen(controls: Bindings, { active = () => true, go, menu = () => document.querySelector('dialog[open]') ?? document as ParentNode }: {
  active?(): boolean; go(action: string, event: Event | null): boolean | void
  /** What a pad walks through now, such as an open dialog. */
  menu?(): ParentNode
}) {
  const abort = new AbortController(), opts = { signal: abort.signal }, pad = standardPad(0.4)
  // A key that is held down walks on, and does nothing else twice.
  const say = (name: string | null | undefined, e: Event) => { if (name && active() && ((e as KeyboardEvent).repeat && !WAYS.includes(name) || go(name, e) !== false)) e.preventDefault() }
  const free = (e: Event) => !(e.target instanceof Element && e.target.closest('button,a,input,select,textarea,summary'))
  addEventListener('keydown', e => say(controls.actionOf(e), e), opts)
  addEventListener('mousedown', e => { if (free(e)) say(controls.keys['Mouse' + e.button], e) }, opts)
  addEventListener('contextmenu', e => { if (controls.keys.Mouse2 && active() && free(e)) e.preventDefault() }, opts)
  addEventListener('wheel', e => { if (e.deltaY) say(controls.keys[e.deltaY > 0 ? 'WheelDown' : 'WheelUp'], e) }, { ...opts, passive: false })
  // The cross and the stick go to the game first, as up, down, left and right. What it does not want moves the focus.
  const turn = (way: string, over: Element | null) => { if (over || !controls.list[way] || !active() || go(way, null) === false) moveFocus(...STEP[way], over ?? menu()) }
  let frame = 0, beat = 0
  function look(now: number) {
    const from = connectedPad()
    frame = from ? requestAnimationFrame(look) : 0
    const s = pad.poll(from), hit = (b: number) => !!(s.pressed & 1 << b), over = document.querySelector<HTMLDialogElement>('dialog[open]')
    if (padBusy()) return
    if (over && hit(1)) return leave(over)
    for (let b = 0; b < 17; b++) {
      if (!hit(b) || !over && controls.pad[b] && active() && go(controls.pad[b], null) !== false) continue
      if (b === 0) { const root = over ?? menu(), at = document.activeElement as HTMLElement | null; if (at && at !== document.body && root.contains(at)) at.click(); else moveFocus(0, 1, root) }
      if (b > 11 && b < 16) turn(WAYS[b - 12], over)
    }
    if (Math.hypot(s.move.x, s.move.y) < 0.5) beat = 0
    else if (now > beat) { beat = now + (beat ? 150 : 320); const flat = Math.abs(s.move.x) > Math.abs(s.move.y); turn(WAYS[flat ? s.move.x < 0 ? 2 : 3 : s.move.y < 0 ? 0 : 1], over) }
  }
  const start = () => { if (!frame && connectedPad()) frame = requestAnimationFrame(look) }
  addEventListener('gamepadconnected', start, opts); start()
  return () => { abort.abort(); cancelAnimationFrame(frame) }
}

/** Puts the player's choices for touch on the page: the class `lefty`, and `--touch` for the size of buttons. */
export function touchStyle(controls: Bindings, root: HTMLElement = document.documentElement) {
  const put = () => { root.classList.toggle('lefty', controls.options.lefty); root.style.setProperty('--touch', String(controls.options.size)) }
  put(); return controls.onChange(put)
}
