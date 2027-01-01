import type { Bindings } from './bindings.js'
import { connectedPad, noFling, standardPad, stick as stickAt } from './index.js'

/** What the player is using now. `drag` is a mouse the browser would not hand over: dragging looks around. */
export type ShooterDevice = 'mouse' | 'drag' | 'keys' | 'touch' | 'pad'
export type ShooterControlsOptions = {
  /** The whole picture. The left half is the stick, the right half looks around. */
  field: HTMLElement
  /** The picture of the stick. It gets `left` and `top` where the thumb landed, and `--x` and `--y` in pixels. */
  knob: HTMLElement
  /** The fire button. A drag on it aims. It has the class `down` while it is held. */
  fire: HTMLElement
  /** True while the player is in the game, and not in a menu. */
  active(): boolean
  /** What `createBindings` made. Every key, mouse button and pad button then comes from there, and so do `settings`. Its `up` and `down`
   *  walk ahead and back. */
  bindings?: Bindings
  /** Read on every move, so a settings screen can change it. `speed` 1 is normal. */
  settings?: { readonly speed: number; readonly invert: boolean }
  /** Every gun there is, in the order of the number keys. */
  guns: readonly string[]
  /** The game's own actions, such as use, heal or dodge. Each gets a bit in the answer: 4, 8, 16 and so on. `run` counts as long as it is held.
   *  On a pad it lasts until the stick is let go, and a thumb runs by going past the ring of the stick, which then has the class `run`. */
  actions?: readonly string[]
  /** An action still counts this many ticks after the press, for a roll that was pressed a moment too early. */
  early?: Readonly<Record<string, number>>
  /** Without `bindings`: more keys by code, such as `{ KeyE: 'use', Space: 'fire' }`. Besides your actions they can be `ahead`, `back`, `left`,
   *  `right`, `turnLeft`, `turnRight`, `lookUp`, `lookDown`, `fire`, `reload`, `next`, `previous`, `map` and `pause`. */
  keys?: Readonly<Record<string, string>>
  /** Without `bindings`: more gamepad buttons by number, such as `{ 0: 'use' }`, with the same names. */
  pad?: Readonly<Record<number, string>>
  on: {
    /** The browser took the mouse back, usually after Escape. Pause the game. */
    lost(): void
    /** The map, the pause, and with `bindings` every other action that is none of play, such as `bag`. */
    toggle(what: string): void
    device?(name: ShooterDevice): void
  }
}

const RADIUS = 52
const KEYS: Record<string, string> = {
  KeyW: 'ahead', ArrowUp: 'ahead', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight',
  PageUp: 'lookUp', PageDown: 'lookDown', KeyF: 'fire', KeyR: 'reload', KeyQ: 'next', KeyM: 'map', Tab: 'map',
}
const PLAY = new Set(['ahead', 'back', 'left', 'right', 'turnLeft', 'turnRight', 'lookUp', 'lookDown', 'fire', 'reload', 'next', 'previous'])
const PAD: Record<number, string> = { 2: 'reload', 3: 'map', 4: 'previous', 5: 'next', 7: 'fire', 9: 'pause' }

/** Mouse, keys, touch and gamepad for a first or third-person game, as one answer per tick. The answer is a list of
 *  whole numbers, so it can be a command in a replay: right and ahead (-100 to 100), turn and look (1/10,000 radian),
 *  buttons (1 fire, 2 reload, then your actions), and the gun to change to, or -1. */
export function shooterControls({ field, knob, fire, active, bindings, settings = bindings?.options ?? { speed: 1, invert: false }, guns, actions = [], early = {}, keys, pad: buttons, on }: ShooterControlsOptions) {
  const abort = new AbortController(), opts = { signal: abort.signal }
  const own: Readonly<Record<string, string>> = bindings?.keys ?? { ...KEYS, Mouse0: 'fire', WheelUp: 'previous', WheelDown: 'next', ...keys }
  const walks = (name: string) => bindings ? name === 'up' ? 'ahead' : name === 'down' ? 'back' : name : name
  const nameOf = (code: string) => Object.hasOwn(own, code) ? walks(own[code]) : undefined
  let BUTTON: (readonly [number, string])[] = [], triggers = 0
  function learn() {
    BUTTON = Object.entries(bindings?.pad ?? { ...PAD, ...buttons }).map(([b, name]) => [1 << Number(b), walks(name)] as const)
    triggers = BUTTON.reduce((mask, [bit, name]) => name === 'fire' ? mask | bit : mask, 0)
  }
  learn()
  const held = new Set<string>(), taps = new Set<string>(), late = new Map<string, number>(), pad = standardPad(0.18)
  let turn = 0, look = 0, tool = -1, gone = 0, ramp = 0, device: ShooterDevice = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'
  let stickId: number | null = null, lookId: number | null = null, fireId: number | null = null
  let from = { x: 0, y: 0 }, last = from, aim = from, stick = { x: 0, y: 0 }
  let sprint = false, push = false // Running on a pad, and with a thumb.
  let locked = false, refused = false, mouseFire = false, dragging = false, leaving = false
  let sticks: ReturnType<typeof pad.poll> | null = null
  const use = (name: ShooterDevice) => { if (device !== name) { device = name; on.device?.(name) } }
  const swing = (dx: number, dy: number, k: number) => { turn += dx * k * settings.speed; look -= dy * k * settings.speed * (settings.invert ? -1 : 1) }
  const spot = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY })

  const pushed = (now: boolean) => { if (push !== now) { push = now; knob.classList.toggle('run', now) } }
  function clear() {
    held.clear(); taps.clear(); late.clear(); pad.clear()
    turn = look = 0; tool = -1; gone = 0; sticks = null
    stickId = lookId = fireId = null; stick = { x: 0, y: 0 }
    mouseFire = dragging = sprint = false; pushed(false)
    knob.hidden = true
    fire.classList.remove('down')
  }

  // ---- Mouse. The browser hands over the pointer only after a click, and may say no. ----
  // Browsers also say no for about a second after Escape, so it asks once more before giving up.
  // One refusal can arrive twice, as an event and as a failed promise, so only the first answer to a request counts.
  let again: ReturnType<typeof setTimeout> | 0 = 0, asked = false, second = false, lostAt = -Infinity, silence: ReturnType<typeof setTimeout> | 0 = 0
  // A menu that is closing. The game goes on when the mouse is here, so nobody is shot at while they cannot aim.
  let going: { go: () => void; click: boolean } | null = null
  const arrive = () => { const now = going; going = null; now?.go() }
  function refuse() {
    if (!asked) return
    asked = false; clearTimeout(silence || undefined)
    if (locked || !active() && !going || abort.signal.aborted) return
    if (!refused && !second) {
      second = true
      again = setTimeout(() => { again = 0; if (active() || going) grab(); else second = false }, Math.max(100, 1300 - (performance.now() - lostAt)))
      return
    }
    second = false
    // No browser gives the mouse to Escape. The menu stays open then, and its button works.
    if (going && !going.click) { going = null; return }
    if (!refused) { refused = true; on.device?.('drag') }
    arrive()
  }
  function grab() {
    if (locked || abort.signal.aborted) return
    asked = true; clearTimeout(silence || undefined)
    if (!field.requestPointerLock) return refuse()
    // Some never answer at all.
    if (going) silence = setTimeout(refuse, 2500)
    // Older browsers return nothing and send an event instead.
    try { Promise.resolve(field.requestPointerLock()).catch(refuse) } catch { refuse() }
  }
  document.addEventListener('pointerlockerror', refuse, opts)
  document.addEventListener('pointerlockchange', () => {
    const now = document.pointerLockElement === field
    if (now) { const wasRefused = refused; refused = asked = second = false; clearTimeout(silence || undefined); const changed = device !== 'mouse'; use('mouse'); if (wasRefused && !changed) on.device?.('mouse') }
    const lost = locked && !now
    locked = now
    if (lost && !leaving) lostAt = performance.now()
    if (now) arrive()
    if (now && !active()) return release()
    if (lost && !leaving) on.lost()
    leaving = false
  }, opts)
  function release() { if (locked) { leaving = true; document.exitPointerLock() } }
  function back(go: () => void, e?: Event) {
    const pe = e as Partial<PointerEvent> | undefined
    const click = (pe?.pointerType === undefined ? e instanceof MouseEvent && device !== 'touch' : pe.pointerType === 'mouse') && (pe?.detail ?? 0) > 0
    if (locked || !click && (device !== 'mouse' || refused)) return go()
    if (refused) { go(); return grab() }
    going = { go, click }
    if (!again) grab()
  }
  // Whoever chooses something else in the menu stays there.
  for (const kind of ['pointerdown', 'keydown'] as const) addEventListener(kind, () => { going = null }, { ...opts, capture: true })

  // A quick look around must not eat the next tap on a button.
  const calm = [noFling(field), noFling(fire)]
  field.addEventListener('pointerdown', e => {
    if (!active()) return
    if (e.pointerType === 'mouse') {
      if (locked) return
      if (!refused) return grab()
      // No lock: the left button drags the view and the right one fires. Each new click asks again.
      if (e.button === 2) mouseFire = true
      else { dragging = true; last = spot(e); grab() }
      field.setPointerCapture(e.pointerId)
      return
    }
    use('touch')
    field.setPointerCapture(e.pointerId)
    if (e.clientX < innerWidth / 2 !== !!bindings?.options.lefty && stickId === null) {
      stickId = e.pointerId; from = spot(e); stick = { x: 0, y: 0 }
      knob.hidden = false
      knob.style.cssText = `left:${from.x}px;top:${from.y}px;--x:0px;--y:0px`
    } else if (lookId === null) { lookId = e.pointerId; last = spot(e) }
  }, opts)
  field.addEventListener('pointermove', e => {
    if (!active()) return
    if (e.pointerType === 'mouse') {
      // A jump of hundreds of pixels is a known browser fault, not a hand.
      if (locked) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) swing(e.movementX, e.movementY, 0.0023) }
      else if (dragging) { swing(e.clientX - last.x, e.clientY - last.y, 0.005); last = spot(e) }
      return
    }
    if (e.pointerId === stickId) {
      const dx = e.clientX - from.x, dy = e.clientY - from.y, k = Math.min(1, RADIUS / (Math.hypot(dx, dy) || 1))
      stick = stickAt(dx, dy, RADIUS)
      pushed(actions.includes('run') && Math.hypot(dx, dy) > RADIUS * 1.5)
      knob.style.setProperty('--x', dx * k + 'px'); knob.style.setProperty('--y', dy * k + 'px')
    }
    if (e.pointerId === lookId) { swing(e.clientX - last.x, e.clientY - last.y, 0.0068); last = spot(e) }
  }, opts)
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    field.addEventListener(kind, e => {
      if (e.pointerType === 'mouse') { if (kind !== 'lostpointercapture' || !locked) mouseFire = dragging = false; return }
      if (e.pointerId === stickId) { stickId = null; stick = { x: 0, y: 0 }; pushed(false); knob.hidden = true }
      if (e.pointerId === lookId) lookId = null
    }, opts)
    fire.addEventListener(kind, e => { if (e.pointerId === fireId) { fireId = null; fire.classList.remove('down') } }, opts)
  }
  field.addEventListener('contextmenu', e => e.preventDefault(), opts)
  field.addEventListener('wheel', e => { if (active() && e.deltaY) { press('Wheel' + (e.deltaY > 0 ? 'Down' : 'Up')); e.preventDefault() } }, { ...opts, passive: false })
  // Mouse events, because a second button that goes down beside the first sends no pointer event of its own.
  field.addEventListener('mousedown', e => { if (locked && active() && press('Mouse' + e.button)) held.add('Mouse' + e.button) }, opts)
  addEventListener('mouseup', e => held.delete('Mouse' + e.button), opts)

  // The fire button also turns the view, so one thumb can aim and fire.
  fire.addEventListener('pointerdown', e => {
    if (!active() || fireId !== null) return
    use('touch')
    fire.setPointerCapture(e.pointerId)
    fireId = e.pointerId; aim = spot(e)
    taps.add('fire')
    fire.classList.add('down')
  }, opts)
  fire.addEventListener('pointermove', e => { if (e.pointerId === fireId) { swing(e.clientX - aim.x, e.clientY - aim.y, 0.0068); aim = spot(e) } }, opts)

  // ---- Keys and buttons ----
  /** Things that happen once and are no action. Returns false for the rest. */
  function once(name: string) {
    if (name === 'map' || name === 'pause' || bindings && !PLAY.has(name) && !actions.includes(name)) on.toggle(name)
    else if (name === 'next') gone++
    else if (name === 'previous') gone--
    else return false
    return true
  }
  function press(code: string) {
    const name = nameOf(code)
    if (!name || once(name)) return false
    taps.add(name)
    return true
  }
  addEventListener('keydown', e => {
    // Control is left to the browser. As a fire key, Control and W would close the tab.
    if (!active() || e.metaKey || e.altKey || e.ctrlKey) return
    const digit = /^Digit([1-9])$/.exec(e.code)
    if (digit && Number(digit[1]) <= guns.length) { tool = Number(digit[1]) - 1; return }
    if (!nameOf(e.code)) return
    e.preventDefault()
    if (e.repeat || !press(e.code)) return
    held.add(e.code)
    if (!locked) use(refused ? 'drag' : 'keys')
  }, opts)
  addEventListener('keyup', e => held.delete(e.code), opts)
  addEventListener('blur', clear, opts)
  const forget = bindings?.onChange(() => { learn(); clear() })
  const down = (name: string) => Number(taps.has(name) || [...held].some(code => nameOf(code) === name))

  return {
    /** Forgets everything that is held. Call it whenever the game stops being played. */
    clear,
    /** Asks for the mouse. Browsers only listen to this while a click is handled. */
    grab,
    /** Closes a menu: `go` runs when the mouse is back for whoever aims with it, and at once for everybody else. Call it with the click or key
     *  press that closed the menu. After Escape the browser keeps the mouse to itself, so `go` may not run, and the menu has to stay open. */
    back,
    /** Gives the mouse back, for a menu. */
    release,
    get device(): ShooterDevice { return device === 'keys' && refused ? 'drag' : device },
    /** A gun button on the screen: the place in `guns`. */
    choose(i: number) { tool = i },
    /** Any other button on the screen: one of `actions`, or `reload`. */
    press(name: string) { taps.add(name) },
    /** Once per frame, also in menus. Returns the gamepad buttons a menu needs, and `lost` when the pad went away. */
    poll() {
      const state = sticks = pad.poll(connectedPad())
      if (state.held || state.move.x || state.move.y || state.aim.x || state.aim.y) use('pad')
      const hit = (b: number) => !!(state.pressed & 1 << b)
      if (active()) for (const [bit, name] of BUTTON) if (state.pressed & bit && name !== 'fire' && !once(name)) { taps.add(name); if (name === 'run') sprint = true }
      if (Math.hypot(state.move.x, state.move.y) < 0.5) sprint = false
      return { ok: hit(0), back: hit(1), start: hit(9), up: hit(12), down: hit(13), left: hit(14), right: hit(15), lost: state.disconnected,
        /** Whether the button of an action went down, also in a menu. */
        did: (name: string) => BUTTON.some(([bit, n]) => n === walks(name) && !!(state.pressed & bit)) }
    },
    /** Once per tick of play. `mine` lists the guns the player has, and `now` is the one in hand. */
    tick(mine: readonly string[], now: string | null): number[] {
      const move = sticks?.move ?? { x: 0, y: 0 }, view = sticks?.aim ?? { x: 0, y: 0 }
      const x = stick.x + move.x + down('right') - down('left'), y = -stick.y - move.y + down('ahead') - down('back')
      // Arrow keys start slow, so a short press is a small turn.
      const way = down('turnRight') - down('turnLeft')
      ramp = way ? Math.min(1, ramp + 0.07) : 0
      const curve = (v: number) => v * Math.abs(v)
      turn += way * (0.012 + 0.034 * ramp) * settings.speed + curve(view.x) * 0.055 * settings.speed
      look += (down('lookUp') - down('lookDown')) * 0.02 - curve(view.y) * 0.03 * settings.speed * (settings.invert ? -1 : 1)
      const pick = gone ? guns.indexOf(mine[(mine.indexOf(now ?? '') + Math.sign(gone) + mine.length) % mine.length]) : tool
      let pressed = (mouseFire || fireId !== null || down('fire') || (sticks?.held ?? 0) & triggers ? 1 : 0) | (down('reload') ? 2 : 0)
      actions.forEach((name, i) => {
        const left = taps.has(name) ? early[name] ?? 1 : Math.max(0, (late.get(name) ?? 0) - 1)
        late.set(name, left)
        if (left || name === 'run' && (push || sprint || down(name))) pressed |= 4 << i
      })
      const cap = (v: number) => Math.max(-100, Math.min(100, Math.round(v * 100)))
      const out = [cap(x), cap(y), Math.round(turn * 1e4), Math.round(look * 1e4), pressed, pick]
      turn = look = 0; tool = -1; gone = 0
      taps.clear()
      return out
    },
    dispose() { abort.abort(); forget?.(); going = null; clearTimeout(again || undefined); clearTimeout(silence || undefined); for (const off of calm) off(); clear(); release() },
  }
}
