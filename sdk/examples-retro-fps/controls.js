// Mouse, keys, touch and gamepad, turned into one answer per tick. Nothing here knows the rules.
import { input } from './sdk.js'
import { TOOL_LIST } from './data.js'

const STICK = 52, PAD = { A: 0, X: 2, Y: 3, LB: 4, RB: 5, RT: 7, START: 9, UP: 12, DOWN: 13 }

/** `on` tells the game about: lost (the mouse was let go), toggle(what) for 'pause' and 'map', and device(name). */
export function createControls({ field, knob, fire, active, settings, on }) {
  const held = new Set(), taps = new Set(), pad = input.standardPad(0.18)
  let turn = 0, look = 0, tool = -1, gone = 0, device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'
  let stickId = null, lookId = null, from = null, stick = { x: 0, y: 0 }, last = null, fireId = null, aim = null
  let locked = false, refused = false, mouseFire = false, dragging = false, leaving = false, sticks = null
  const use = name => { if (device !== name) { device = name; on.device(name) } }
  const speed = () => settings.speed
  const swing = (dx, dy, k) => { turn += dx * k * speed(); look -= dy * k * speed() * (settings.invert ? -1 : 1) }

  function clear() {
    held.clear(); taps.clear(); pad.clear()
    turn = look = 0; tool = -1; gone = 0; sticks = null
    stickId = lookId = fireId = null; stick = { x: 0, y: 0 }
    mouseFire = dragging = false
    knob.hidden = true
    fire.classList.remove('down')
  }

  // ---- Mouse. The browser hands over the pointer only after a click, and may say no. ----
  // Browsers also say no for about a second after Escape, so it asks once more before giving up.
  // One refusal can arrive twice, as an event and as a failed promise, so only the first answer to a request counts.
  let again = 0, asked = false
  function refuse() {
    if (!asked) return
    asked = false
    if (locked || !active()) return
    if (!refused && !again) { again = setTimeout(() => { if (active()) grab(); setTimeout(() => { again = 0 }, 500) }, 1300); return }
    if (!refused) { refused = true; on.device('drag') }
  }
  function grab() {
    if (locked) return
    asked = true
    if (!field.requestPointerLock) return refuse()
    // Older browsers return nothing and send an event instead.
    try { Promise.resolve(field.requestPointerLock()).catch(refuse) } catch { refuse() }
  }
  document.addEventListener('pointerlockerror', refuse)
  document.addEventListener('pointerlockchange', () => {
    const now = document.pointerLockElement === field
    if (now) { refused = false; use('mouse'); on.device('mouse') }
    const lost = locked && !now
    locked = now
    if (now && !active()) return release()
    if (lost && !leaving) on.lost()
    leaving = false
  })
  function release() { if (locked) { leaving = true; document.exitPointerLock() } }

  const wide = () => innerWidth / 2
  field.addEventListener('pointerdown', e => {
    if (!active()) return
    if (e.pointerType === 'mouse') {
      if (locked) { if (e.button === 0) mouseFire = true; return }
      if (!refused) return grab()
      // No lock: the left button drags the view and the right one fires. Each new click asks again.
      if (e.button === 2) mouseFire = true
      else { dragging = true; last = { x: e.clientX, y: e.clientY }; grab() }
      field.setPointerCapture(e.pointerId)
      return
    }
    use('touch')
    field.setPointerCapture(e.pointerId)
    if (e.clientX < wide() && stickId === null) {
      stickId = e.pointerId; from = { x: e.clientX, y: e.clientY }; stick = { x: 0, y: 0 }
      knob.hidden = false
      knob.style.cssText = `left:${from.x}px;top:${from.y}px;--x:0px;--y:0px`
    } else if (lookId === null) { lookId = e.pointerId; last = { x: e.clientX, y: e.clientY } }
  })
  field.addEventListener('pointermove', e => {
    if (!active()) return
    if (e.pointerType === 'mouse') {
      // A jump of hundreds of pixels is a known browser fault, not a hand.
      if (locked) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) swing(e.movementX, e.movementY, 0.0023) }
      else if (dragging) { swing(e.clientX - last.x, e.clientY - last.y, 0.005); last = { x: e.clientX, y: e.clientY } }
      return
    }
    if (e.pointerId === stickId) {
      const dx = e.clientX - from.x, dy = e.clientY - from.y, k = Math.min(1, STICK / (Math.hypot(dx, dy) || 1))
      stick = input.stick(dx, dy, STICK)
      knob.style.setProperty('--x', dx * k + 'px'); knob.style.setProperty('--y', dy * k + 'px')
    }
    if (e.pointerId === lookId) { swing(e.clientX - last.x, e.clientY - last.y, 0.0068); last = { x: e.clientX, y: e.clientY } }
  })
  const up = e => {
    if (e.pointerType === 'mouse') { if (e.type !== 'lostpointercapture' || !locked) { mouseFire = false; dragging = false } return }
    if (e.pointerId === stickId) { stickId = null; stick = { x: 0, y: 0 }; knob.hidden = true }
    if (e.pointerId === lookId) lookId = null
  }
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(kind, up)
  field.addEventListener('contextmenu', e => e.preventDefault())
  field.addEventListener('wheel', e => { if (active()) { gone += Math.sign(e.deltaY); e.preventDefault() } }, { passive: false })

  // The fire button also turns the view, so one thumb can aim and fire.
  fire.addEventListener('pointerdown', e => {
    if (!active() || fireId !== null) return
    use('touch')
    fire.setPointerCapture(e.pointerId)
    fireId = e.pointerId; aim = { x: e.clientX, y: e.clientY }
    taps.add('fire')
    fire.classList.add('down')
  })
  fire.addEventListener('pointermove', e => { if (e.pointerId === fireId) { swing(e.clientX - aim.x, e.clientY - aim.y, 0.0068); aim = { x: e.clientX, y: e.clientY } } })
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) fire.addEventListener(kind, e => { if (e.pointerId === fireId) { fireId = null; fire.classList.remove('down') } })

  // ---- Keys ----
  const KEYS = { KeyW: 'ahead', ArrowUp: 'ahead', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight', Space: 'fire', KeyF: 'fire', KeyR: 'reload', PageUp: 'lookUp', PageDown: 'lookDown', Home: 'level' }
  addEventListener('keydown', e => {
    // Control is left to the browser. As a fire key, Control and W would close the tab.
    if (!active() || e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'KeyM' || e.code === 'Tab') { e.preventDefault(); if (!e.repeat) on.toggle('map'); return }
    if (/^Digit[1-3]$/.test(e.code)) { tool = Number(e.code[5]) - 1; return }
    if (e.code === 'KeyQ' || e.code === 'KeyE') { if (!e.repeat) gone += e.code === 'KeyE' ? 1 : -1; return }
    const name = KEYS[e.code]
    if (!name) return
    e.preventDefault()
    if (e.repeat) return
    held.add(e.code); taps.add(name)
    if (!locked) use(refused ? 'drag' : 'keys')
  })
  addEventListener('keyup', e => held.delete(e.code))
  addEventListener('blur', clear)
  const on1 = name => taps.has(name) || [...held].some(code => KEYS[code] === name)

  let ramp = 0
  return {
    clear, grab, release,
    get device() { return device === 'keys' && refused ? 'drag' : device },
    choose(i) { tool = i },
    /** Once per frame. Returns the buttons pressed since the last frame, for menus too. */
    poll() {
      const state = pad.poll(input.connectedPad())
      if (state.held || state.move.x || state.move.y || state.aim.x || state.aim.y) use('pad')
      sticks = state
      const hit = b => !!(state.pressed & 1 << b)
      if (active()) {
        if (hit(PAD.LB)) gone--
        if (hit(PAD.RB)) gone++
        if (hit(PAD.X)) taps.add('reload')
        if (hit(PAD.Y)) on.toggle('map')
        if (hit(PAD.START)) on.toggle('pause')
      }
      return { ok: hit(PAD.A), start: hit(PAD.START), up: hit(PAD.UP), down: hit(PAD.DOWN), lost: state.disconnected }
    },
    /** One tick of play, as the whole numbers a `go` command holds. `mine` lists the tools the player has. */
    tick(mine, now) {
      const s = sticks ?? { move: { x: 0, y: 0 }, aim: { x: 0, y: 0 }, held: 0 }
      const x = stick.x + s.move.x + on1('right') - on1('left'), y = -stick.y - s.move.y + on1('ahead') - on1('back')
      // Arrow keys start slow, so a short press is a small turn.
      const way = on1('turnRight') - on1('turnLeft')
      ramp = way ? Math.min(1, ramp + 0.07) : 0
      const curve = v => v * Math.abs(v), flip = settings.invert ? -1 : 1
      turn += way * (0.012 + 0.034 * ramp) * speed() + curve(s.aim.x) * 0.055 * speed()
      look += (on1('lookUp') - on1('lookDown')) * 0.02 - curve(s.aim.y) * 0.03 * speed() * flip
      let pick = tool
      if (gone) pick = TOOL_LIST.indexOf(mine[(mine.indexOf(now) + Math.sign(gone) + mine.length) % mine.length])
      const fires = mouseFire || fireId !== null || on1('fire') || !!(s.held & (1 << PAD.RT | 1 << PAD.A))
      const cap = v => Math.max(-100, Math.min(100, Math.round(v * 100)))
      const out = [cap(x), cap(y), Math.round(turn * 1e4), Math.round(look * 1e4), (fires ? 1 : 0) | (on1('reload') ? 2 : 0), pick, settings.aid]
      turn = look = 0; tool = -1; gone = 0
      taps.clear()
      return out
    },
  }
}
