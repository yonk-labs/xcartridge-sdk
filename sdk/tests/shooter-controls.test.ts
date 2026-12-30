// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { shooterControls } from '../input/index.js'

let c: ReturnType<typeof shooterControls>, field: HTMLElement, fire: HTMLButtonElement, knob: HTMLElement, live: boolean, log: string[]
const settings = { speed: 1, invert: false }
function send(el: EventTarget, type: string, values: object = {}) {
  const e = new Event(type, { bubbles: true, cancelable: true })
  for (const [k, value] of Object.entries(values)) Object.defineProperty(e, k, { value })
  el.dispatchEvent(e)
}
const finger = (el: EventTarget, type: string, pointerId: number, clientX = 0, clientY = 0) => send(el, type, { pointerType: 'touch', pointerId, button: 0, clientX, clientY })
const key = (code: string, type = 'keydown') => send(window, type, { code, repeat: false })
const tick = () => c.tick(['pistol', 'rifle'], 'pistol')

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  ;[field, knob] = [document.createElement('div'), document.createElement('i')]
  fire = document.createElement('button')
  field.setPointerCapture = fire.setPointerCapture = () => {}
  live = true; log = []
  c = shooterControls({
    field, knob, fire, settings, active: () => live, guns: ['pistol', 'shotgun', 'rifle'], actions: ['use', 'roll'], early: { roll: 3 },
    keys: { KeyE: 'use', Space: 'roll' }, pad: { 0: 'use' }, on: { lost: () => log.push('lost'), toggle: what => log.push(what), device: name => log.push(name) },
  })
})
afterEach(() => { c.dispose(); vi.useRealTimers(); vi.unstubAllGlobals() })

test('two thumbs walk and look, and the fire button aims', () => {
  finger(field, 'pointerdown', 1, 100, 300); finger(field, 'pointermove', 1, 100, 200)
  finger(field, 'pointerdown', 2, 900, 300); finger(field, 'pointermove', 2, 950, 290)
  expect(knob.hidden).toBe(false)
  expect(tick()).toEqual([0, 100, 3400, 680, 0, -1])
  finger(field, 'pointerup', 2); finger(fire, 'pointerdown', 3, 10, 10); finger(fire, 'pointermove', 3, 20, 10)
  expect(tick()).toEqual([0, 100, 680, 0, 1, -1])
  finger(fire, 'pointerup', 3); finger(field, 'pointerup', 1)
  expect(tick()).toEqual([0, 0, 0, 0, 0, -1])
  // A press shorter than a tick still fires once.
  finger(fire, 'pointerdown', 4); finger(fire, 'pointerup', 4)
  expect([tick()[4], tick()[4]]).toEqual([1, 0])
  expect([c.device, log]).toEqual(['touch', ['touch']])
})

test('keys walk, fire and change guns, an action has its own bit, and an early press waits', () => {
  key('KeyW'); key('KeyD'); key('KeyF'); key('KeyE')
  expect(tick()).toEqual([100, 100, 0, 0, 5, -1])
  key('KeyW', 'keyup'); key('KeyD', 'keyup'); key('KeyF', 'keyup')
  key('Space')
  expect([tick()[4], tick()[4], tick()[4], tick()[4]]).toEqual([8, 8, 8, 0])
  key('KeyQ')
  expect(tick()[5], 'next is the next gun the player has').toBe(2)
  key('Digit2')
  expect(tick()[5]).toBe(1)
  key('Digit4')
  expect(tick()[5], 'there is no fourth gun').toBe(-1)
  key('KeyM')
  expect(log).toEqual(['map'])
  c.press('use'); c.choose(2)
  expect(tick()).toEqual([0, 0, 0, 0, 4, 2])
})

test('running lasts as long as its key, and a thumb runs past the ring', () => {
  c.dispose()
  c = shooterControls({ field, knob, fire, settings, active: () => live, guns: ['pistol'], actions: ['use', 'run'], keys: { ShiftLeft: 'run' }, on: { lost() {}, toggle() {} } })
  key('ShiftLeft'); expect([tick()[4], tick()[4], tick()[4]]).toEqual([8, 8, 8])
  key('ShiftLeft', 'keyup'); expect(tick()[4]).toBe(0)
  finger(field, 'pointerdown', 1, 100, 300); finger(field, 'pointermove', 1, 100, 240); expect([tick()[4], knob.classList.contains('run')]).toEqual([0, false])
  finger(field, 'pointermove', 1, 100, 200); expect([tick()[4], tick()[4], knob.classList.contains('run')]).toEqual([8, 8, true])
  finger(field, 'pointerup', 1); expect([tick()[4], knob.classList.contains('run')]).toEqual([0, false])
})

test('nothing gets through in a menu, and nothing is still held after it', () => {
  key('KeyW'); finger(field, 'pointerdown', 1, 100, 300)
  live = false; c.clear()
  key('KeyF'); finger(field, 'pointerdown', 2, 900, 300)
  live = true
  expect([tick(), knob.hidden]).toEqual([[0, 0, 0, 0, 0, -1], true])
})

test('a browser that will not give the mouse is asked twice, then dragging looks around', () => {
  let asked = 0
  field.requestPointerLock = () => { asked++; document.dispatchEvent(new Event('pointerlockerror')); return Promise.resolve() }
  const click = () => send(field, 'pointerdown', { pointerType: 'mouse', pointerId: 9, button: 0, clientX: 100, clientY: 100 })
  click()
  expect([asked, log]).toEqual([1, []])
  vi.advanceTimersByTime(1300)
  expect([asked, log]).toEqual([2, ['drag']])
  click(); send(field, 'pointermove', { pointerType: 'mouse', pointerId: 9, clientX: 120, clientY: 100 })
  expect([tick()[2], c.device]).toEqual([1000, 'drag'])
})

test('Escape takes the mouse back and pauses, a menu gives it back quietly, and dispose removes everything', () => {
  const lock = (el: Element | null) => { Object.defineProperty(document, 'pointerLockElement', { value: el, configurable: true }); document.dispatchEvent(new Event('pointerlockchange')) }
  field.requestPointerLock = () => { lock(field); return Promise.resolve() }
  document.exitPointerLock = () => lock(null)
  c.grab(); c.release()
  expect(log.includes('lost')).toBe(false)
  c.grab(); lock(null)
  expect(log.at(-1)).toBe('lost')
  c.dispose()
  key('KeyF'); finger(field, 'pointerdown', 1, 100, 300)
  expect(tick()[4]).toBe(0)
})
