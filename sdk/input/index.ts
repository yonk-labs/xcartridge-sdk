import { TapLatch, type LatchConfig } from '../../packages/input-latch/src/input-latch.js'
export { TapLatch }
export type { TickInput } from '../../packages/input-latch/src/input-latch.js'
export { shooterControls, type ShooterControlsOptions, type ShooterDevice } from './shooter.js'
export { STANDARD, canBind, createBindings, padNames, type Action, type Bindings, type BindingsOptions, type ControlOptions, type StandardAction } from './bindings.js'
export { controlsScreen, listen, moveFocus, openControls, touchStyle, walkMenu } from './screen.js'

/** Converts a drag offset into an x and y direction of length 0 to 1, with a dead zone. */
export function stick(dx: number, dy: number, radius: number, deadZone = 0.15) {
  if (!(radius > 0 && deadZone >= 0 && deadZone < 1)) throw Error('Invalid stick bounds')
  const distance = Math.hypot(dx,dy)
  const amount = Math.max(0, Math.min(1, (distance / radius - deadZone) / (1 - deadZone)))
  return { x: dx / (distance || 1) * amount, y: dy / (distance || 1) * amount }
}

// Controls opt in via data-action. Multiple physical sources can hold one action.
export function bindInput(root: HTMLElement, config: LatchConfig, keys: Readonly<Record<string,string>>, active: () => boolean) {
  const abort = new AbortController()
  const opts = { signal: abort.signal }
  const latch = new TapLatch(config)
  const sources = new Map<string,string>()
  function down(id: string, action: string) {
    if (!active() || sources.has(id)) return
    sources.set(id,action)
    latch.tap(action)
    latch.setHeld(action,true)
  }
  function up(id: string) {
    const action = sources.get(id)
    sources.delete(id)
    if (action && ![...sources.values()].includes(action)) latch.setHeld(action,false)
  }
  const walk = (name: string | undefined) => name && Object.values(keys).includes(name) ? name : undefined
  let neutralRequired = false
  function clear() { sources.clear(); latch.reset(); neutralRequired = true }
  window.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !active() || !Object.hasOwn(keys,e.code)) return
    if (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable=true]')) return
    if (e.target instanceof Element && e.target.closest('button,a') && ['Space','Enter'].includes(e.code)) return
    e.preventDefault()
    down(e.code,keys[e.code])
  }, opts)
  window.addEventListener('keyup', e => up(e.code), opts)
  // A player may have put an action on the mouse.
  const free = (e: Event) => !(e.target instanceof Element && e.target.closest('button,a,input,select,textarea,summary,[data-action]'))
  window.addEventListener('mousedown', e => { const code = 'Mouse' + e.button; if (Object.hasOwn(keys,code) && active() && free(e)) { e.preventDefault(); down(code,keys[code]) } }, opts)
  window.addEventListener('mouseup', e => up('Mouse' + e.button), opts)
  window.addEventListener('contextmenu', e => { if (Object.hasOwn(keys,'Mouse2') && active() && free(e)) e.preventDefault() }, opts)
  window.addEventListener('wheel', e => { if (!e.deltaY) return; const code = e.deltaY > 0 ? 'WheelDown' : 'WheelUp'; if (Object.hasOwn(keys,code) && active()) { e.preventDefault(); latch.tap(keys[code]) } }, { ...opts, passive: false })
  // A clicked button keeps focus, so Space would press it again instead of acting in
  // the game. Keyboard focus stays: a click made with a key has no detail count.
  window.addEventListener('click', e => {
    if ((keys.Space || keys.Enter) && e.detail && e.target instanceof Element) e.target.closest<HTMLElement>('button,a')?.blur()
  }, { ...opts, capture: true })
  window.addEventListener('blur', clear, opts)
  document.addEventListener('visibilitychange', clear, opts)
  root.addEventListener('pointerdown', e => {
    const target = e.target instanceof Element && e.target.closest<HTMLElement>('[data-action]')
    if (!target || !target.dataset.action || !active() || e.button !== 0) return
    target.setPointerCapture(e.pointerId)
    down('p' + e.pointerId, target.dataset.action)
  }, opts)
  root.addEventListener('click', e => {
    const target = e.target instanceof Element && e.target.closest<HTMLElement>('[data-action]')
    if (active() && e.detail === 0 && target && target.dataset.action) latch.tap(target.dataset.action)
  }, opts)
  for (const kind of ['pointerup','pointercancel','lostpointercapture'] as const)
    root.addEventListener(kind, e => {
      up('p' + e.pointerId)
      if (kind === 'pointercancel') latch.clear()
    }, opts)
  return {
    clear,
    /** `buttons` is a list by number, or the `pad` of `createBindings`. With that one the left stick and a free d-pad also
     *  hold `left`, `right`, `up` and `down`, if `keys` has them. */
    pollPad(pad: Gamepad | null, buttons: readonly string[] | Readonly<Record<number,string>>) {
      if (!active()) { clear(); return }
      // A held stick can otherwise walk the player out of a pause menu on the first frame.
      if (neutralRequired) {
        if (!pad || pad.buttons.some(b => b.pressed) || (!Array.isArray(buttons) && pad.axes.slice(0,2).some(a => Math.abs(a) > 0.4))) return
        neutralRequired = false
      }
      for (let i = 0; i < 17; i++) {
        const action = buttons[i] ?? (Array.isArray(buttons) ? undefined : walk(['up','down','left','right'][i-12]))
        if (action && pad?.buttons[i]?.pressed) down('g'+i,action)
        else up('g'+i)
      }
      if (!Array.isArray(buttons)) for (const [axis,sign,name] of [[0,-1,'left'],[0,1,'right'],[1,-1,'up'],[1,1,'down']] as const) {
        const action = walk(name)
        if (action && (pad?.axes[axis] ?? 0) * sign > 0.4) down('s'+name,action)
        else up('s'+name)
      }
    },
    flush() { if (!active()) clear(); return latch.flush() },
    dispose() { abort.abort(); clear() },
  }
}

/** Runs `go` when a button is pressed, also while another finger holds a stick. Browsers send a click only for a
 *  finger that is alone, so `onclick` misses the second thumb. Mouse, keys and screen readers still use the click.
 *  Use it for buttons that are pressed during play. Returns a function that removes it. */
export function onPress(button: HTMLButtonElement, go: () => void) {
  const abort = new AbortController(), { signal } = abort
  button.addEventListener('touchstart', e => {
    e.preventDefault() // No click follows, which could land on whatever `go` puts under the finger.
    if (!button.disabled) go()
  }, { signal, passive: false })
  button.addEventListener('click', go, { signal })
  return () => abort.abort()
}

/** Put it on anything a finger drags across: a look area, a stick, a map. Without it, Chromium takes the end of a
 *  quick drag for a fling, and the next tap within about 300 ms only stops that: the button gets its pointer events
 *  and never a click. Touches on `target` then make no click or mouse events of their own, so read pointer events
 *  there. Buttons inside it still work. `mapPointer` does this itself. Returns a function that removes it. */
export function noFling(target: HTMLElement) {
  const abort = new AbortController()
  target.addEventListener('touchstart', e => {
    const button = e.target instanceof Element && e.target.closest('button,a,input,select,textarea')
    if (e.cancelable && (!button || button === target)) e.preventDefault()
  }, { signal: abort.signal, passive: false })
  return () => abort.abort()
}

/** A position in CSS pixels from the top left of the element. */
export type Point = { x: number; y: number }

/** Tap, drag, pinch and wheel on a map or board, for mouse, touch and pen. A press that slips less than `slop`
 *  pixels is still a tap. Returns a function that removes it. Put it on the canvas, not on a parent of your buttons. */
export function mapPointer(target: HTMLElement, on: {
  /** A left click or a touch that did not turn into a drag. */
  tap?(at: Point, event: PointerEvent): void
  /** Move the view by this many pixels. */
  pan?(dx: number, dy: number): void
  /** Scale the view by `factor` and keep the point `at` in place. */
  zoom?(factor: number, at: Point): void
  /** Called when a left or touch drag begins. Return a function to use the drag yourself, for a selection box or
   *  a wall, or nothing to move the view. `cancel` means a second finger or a lost pointer ended it. */
  grab?(from: Point, event: PointerEvent): ((to: Point, state: 'move' | 'drop' | 'cancel') => void) | undefined
  /** A click with the right button, for an order. A finger has none, so there a tap has to do both. */
  order?(at: Point, event: PointerEvent): void
  /** Like `grab`, for a finger that stays still for a third of a second. So one finger can move the view and still draw a box. */
  hold?(from: Point, event: PointerEvent): ((to: Point, state: 'move' | 'drop' | 'cancel') => void) | undefined
  /** The mouse is over this point with no button down, or has left (null). */
  hover?(at: Point | null): void
}, slop = 10) {
  const abort = new AbortController(), opts = { signal: abort.signal }
  const held = new Map<number, Point>(), keepClicks = noFling(target)
  let start: Point = { x: 0, y: 0 }, last = start, spread = 0
  let button = 0, dragging = false
  let using: ReturnType<NonNullable<typeof on.grab>>, still: ReturnType<typeof setTimeout> | undefined
  const touchAction = target.style.touchAction
  target.style.touchAction = 'none'

  const at = (e: MouseEvent): Point => {
    const box = target.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }
  // One finger is its own centre, so lifting the other finger never makes the view jump.
  function measure() {
    const [a, b = a] = [...held.values()]
    if (!a) return
    last = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    spread = Math.hypot(a.x - b.x, a.y - b.y)
  }
  function stopUsing(state: 'drop' | 'cancel', to = last) {
    const job = using
    using = undefined
    job?.(to, state)
  }
  target.addEventListener('pointerdown', e => {
    if (e.target instanceof Element && e.target !== target && e.target.closest('button,a,input,select,textarea')) return
    // The first finger down means no other is. One that was down when the canvas left the page never reported its end.
    if (e.isPrimary && held.size) { held.clear(); stopUsing('cancel') }
    target.setPointerCapture(e.pointerId)
    held.set(e.pointerId, at(e))
    if (held.size === 1) { start = at(e); button = e.button; dragging = false }
    else { stopUsing('cancel'); dragging = true }
    clearTimeout(still)
    if (on.hold && held.size === 1 && e.pointerType !== 'mouse') still = setTimeout(() => { if (!dragging && held.size === 1 && (using = on.hold!(start, e))) { dragging = true; using(last, 'move') } }, 330)
    measure()
  }, opts)
  target.addEventListener('pointermove', e => {
    const to = at(e)
    if (!held.has(e.pointerId)) { if (e.pointerType === 'mouse') on.hover?.(to); return }
    held.set(e.pointerId, to)
    if (!dragging) {
      if (Math.hypot(to.x - start.x, to.y - start.y) < slop) return
      dragging = true
      clearTimeout(still)
      if (button === 0) using = on.grab?.(start, e)
      measure()
      using?.(to, 'move')
      return
    }
    if (using) { measure(); using(to, 'move'); return }
    const before = last, wide = spread
    measure()
    if (last.x !== before.x || last.y !== before.y) on.pan?.(last.x - before.x, last.y - before.y)
    if (held.size > 1 && wide > 0 && spread > 0 && spread !== wide) on.zoom?.(spread / wide, last)
  }, opts)
  const end = (e: PointerEvent) => {
    if (!held.delete(e.pointerId)) return
    clearTimeout(still)
    const up = e.type === 'pointerup'
    if (using) stopUsing(up ? 'drop' : 'cancel', up ? at(e) : last)
    else if (up && !dragging && button === 0) on.tap?.(at(e), e)
    else if (up && !dragging && button === 2) on.order?.(at(e), e)
    measure()
  }
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) target.addEventListener(kind, end, opts)
  target.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !held.size) on.hover?.(null) }, opts)
  target.addEventListener('contextmenu', e => e.preventDefault(), opts)
  target.addEventListener('wheel', e => {
    e.preventDefault()
    // Firefox can report lines instead of pixels. A trackpad pinch arrives as a small wheel with Ctrl held.
    const pixels = Math.max(-240, Math.min(240, e.deltaY * [1, 33, 240][e.deltaMode]))
    if (pixels) on.zoom?.(Math.exp(-pixels * (e.ctrlKey ? 0.01 : 0.0015)), at(e))
  }, { ...opts, passive: false })
  return () => {
    if (abort.signal.aborted) return
    abort.abort()
    clearTimeout(still)
    keepClicks()
    held.clear()
    stopUsing('cancel')
    target.style.touchAction = touchAction
  }
}

/** The first gamepad in use, or null. A page inside a frame can be refused access, and asking then throws. */
export function connectedPad(): Gamepad | null {
  try { return navigator.getGamepads?.().find(pad => pad?.connected) ?? null } catch { return null }
}

// Poll once per display frame. Consume edges immediately, and keep the axes for
// all simulation steps in that frame. Reset on focus loss and context changes.
export function standardPad(deadZone = 0.21) {
  if (!Number.isFinite(deadZone) || deadZone < 0 || deadZone >= 1) throw Error('Invalid dead zone')
  let device = '', held = 0, waiting = false
  function clear() { held = 0; waiting = true }
  function poll(pad: Pick<Gamepad,'id'|'index'|'axes'|'buttons'|'connected'> | null) {
    const id = pad?.connected ? pad.index + '/' + pad.id : ''
    const disconnected = !!device && device !== id
    if (disconnected) clear()
    device = id
    const axis=(i:number)=>Number.isFinite(pad?.axes[i]) ? pad!.axes[i] : 0
    const move=stick(axis(0),axis(1),1,deadZone)
    const aim=stick(axis(2),axis(3),1,deadZone)
    let mask=0
    if (id) for(let i=0;i<17;i++){
      const b=pad?.buttons[i]
      if(b && (b.pressed || b.value > .55)) mask |= 1 << i
    }
    if(!id || waiting){
      if(id && !mask && !move.x && !move.y && !aim.x && !aim.y)waiting=false
      move.x=move.y=aim.x=aim.y=0
      mask=0
    }
    const pressed=mask & ~held
    held=mask
    return {connected:!!id,disconnected,move,aim,held,pressed}
  }
  return {poll,clear}
}

// Fixed-tick input history for a short challenge URL. Each 18-bit packet
// contains a 13-bit input and a repeat count of 1–32 ticks. Keep simulation
// version, loadout and seed in the game's own envelope.
const tapeDigits='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
function tapeLimit(n:number){
  if(!Number.isSafeInteger(n)||n<1||n>65536)throw Error('Invalid tape limit')
}
/** Run-length encodes per-tick input values into a URL-safe string. */
export function encodeTape(frames:readonly number[],maxTicks:number):string{
  tapeLimit(maxTicks)
  if(!frames.length||frames.length>maxTicks)throw Error('Invalid replay length')
  let out=''
  for(let i=0;i<frames.length;){
    const value=frames[i++]
    if(!Number.isInteger(value)||value<0||value>8191)throw Error('Invalid replay input')
    let repeat=0
    while(repeat<31&&frames[i]===value){repeat++;i++}
    const word=value|(repeat<<13)
    out+=tapeDigits[word>>12]+tapeDigits[(word>>6)&63]+tapeDigits[word&63]
  }
  return out
}
/** Decodes a string from encodeTape back into per-tick input values, throwing on bad or overlong text. */
export function decodeTape(text:string,maxTicks:number):number[]{
  tapeLimit(maxTicks)
  if(typeof text!=='string'||!text.length||text.length%3||text.length>maxTicks*3||/[^A-Za-z0-9_-]/.test(text))
    throw Error('Malformed replay')
  const frames:number[]=[]
  for(let i=0;i<text.length;i+=3){
    const word=tapeDigits.indexOf(text[i])*4096+tapeDigits.indexOf(text[i+1])*64+tapeDigits.indexOf(text[i+2])
    const count=(word>>13)+1
    if(frames.length+count>maxTicks)throw Error('Replay too long')
    for(let n=0;n<count;n++)frames.push(word&8191)
  }
  return frames
}
