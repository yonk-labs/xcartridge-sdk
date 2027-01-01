// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { mapPointer, noFling, onPress } from '../input/index.js'

type Send = (type: string, x: number, y: number, id?: number, extra?: object) => boolean
const first = (send: Send, x: number, y: number, id: number) => send('pointerdown', x, y, id, { isPrimary: true })
function setup(options: { grab?: boolean } = {}) {
  const el = document.createElement('canvas')
  el.setPointerCapture = () => {}
  const log: string[] = []
  const n = (p: { x: number; y: number }) => `${p.x},${p.y}`
  const dispose = mapPointer(el, {
    tap: p => log.push('tap ' + n(p)), pan: (x, y) => log.push(`pan ${x},${y}`),
    zoom: (f, p) => log.push(`zoom ${f.toFixed(2)} ${n(p)}`), hover: p => log.push('hover ' + (p ? n(p) : 'out')),
    grab: options.grab ? from => { log.push('grab ' + n(from)); return (p, state) => log.push(state + ' ' + n(p)) } : undefined,
  })
  const send = (type: string, x: number, y: number, id = 1, extra: object = {}) =>
    el.dispatchEvent(Object.assign(new MouseEvent(type, { clientX: x, clientY: y, cancelable: true, ...extra }), { pointerId: id, pointerType: (extra as { pointerType?: string }).pointerType ?? 'mouse', isPrimary: !!(extra as { isPrimary?: boolean }).isPrimary }))
  return { el, log, send, dispose }
}

test('a click that slips a little is a tap, and a longer drag moves the view without a jump', () => {
  const { log, send } = setup()
  send('pointerdown', 50, 50); send('pointermove', 56, 53); send('pointerup', 56, 53)
  expect(log.splice(0)).toEqual(['tap 56,53'])
  send('pointerdown', 50, 50); send('pointermove', 62, 50); send('pointermove', 70, 55); send('pointerup', 70, 55)
  expect(log).toEqual(['pan 8,5'])
})

test('a finger whose end was never reported does not block later taps', () => {
  const { log, send } = setup({ grab: true })
  send('pointerdown', 10, 10, 1); send('pointermove', 40, 10, 1)
  expect(log.splice(0)).toEqual(['grab 10,10', 'move 40,10'])
  // The canvas left the page here, so finger 1 never came up.
  first(send, 50, 50, 7); send('pointerup', 50, 50, 7)
  expect(log.splice(0)).toEqual(['cancel 40,10', 'tap 50,50'])
  first(send, 100, 100, 8); send('pointerdown', 200, 100, 9); send('pointermove', 300, 100, 9)
  expect(log).toEqual(['pan 50,0', 'zoom 2.00 200,100'])
})

test('a pinch zooms about its middle, and the finger left behind carries on from where it is', () => {
  const { log, send } = setup()
  send('pointerdown', 100, 100, 1); send('pointerdown', 200, 100, 2)
  send('pointermove', 300, 100, 2)
  expect(log.splice(0)).toEqual(['pan 50,0', 'zoom 2.00 200,100'])
  send('pointerup', 100, 100, 1)
  send('pointermove', 303, 104, 2); send('pointerup', 303, 104, 2)
  expect(log).toEqual(['pan 3,4'])
})

test('a drag the game takes over never moves the view, and a second finger cancels it', () => {
  const { log, send } = setup({ grab: true })
  send('pointerdown', 10, 10); send('pointermove', 40, 10); send('pointerup', 45, 12); send('lostpointercapture', 45, 12)
  expect(log.splice(0)).toEqual(['grab 10,10', 'move 40,10', 'drop 45,12'])
  send('pointerdown', 10, 10, 1); send('pointermove', 40, 10, 1); send('pointerdown', 90, 10, 2)
  expect(log.splice(0)).toEqual(['grab 10,10', 'move 40,10', 'cancel 40,10'])
  send('pointerup', 90, 10, 2); send('pointerup', 40, 10, 1)
  expect(log).toEqual([])
})

test('right-drag moves the view, a right click is not a tap, and a lost pointer is not a tap', () => {
  const { log, send } = setup({ grab: true })
  send('pointerdown', 10, 10, 1, { button: 2 }); send('pointermove', 30, 10); send('pointermove', 35, 10); send('pointerup', 35, 10, 1, { button: 2 })
  expect(log.splice(0)).toEqual(['pan 5,0'])
  send('pointerdown', 10, 10, 1, { button: 2 }); send('pointerup', 10, 10, 1, { button: 2 })
  send('pointerdown', 10, 10); send('pointercancel', 10, 10)
  expect(log).toEqual([])
})

test('the wheel zooms at the pointer, hover follows the mouse, and dispose removes everything', () => {
  const { el, log, send, dispose } = setup({ grab: true })
  const wheel = (deltaY: number, deltaMode = 0) => {
    const e = new WheelEvent('wheel', { deltaY, deltaMode, clientX: 5, clientY: 6, cancelable: true })
    el.dispatchEvent(e); return e.defaultPrevented
  }
  expect(wheel(-100)).toBe(true); wheel(3, 1); wheel(100000)
  expect(log.splice(0)).toEqual(['zoom 1.16 5,6', 'zoom 0.86 5,6', 'zoom 0.70 5,6'])
  send('pointermove', 7, 8); send('pointerleave', 0, 0)
  expect(log.splice(0)).toEqual(['hover 7,8', 'hover out'])
  // A finger that lifts leaves the page too. That must not undo what it tapped.
  const finger = { pointerType: 'touch' }
  send('pointerdown', 7, 8, 1, finger); send('pointerup', 7, 8, 1, finger); send('pointerleave', 7, 8, 1, finger)
  expect(log.splice(0)).toEqual(['tap 7,8'])
  expect(el.style.touchAction).toBe('none')
  send('pointerdown', 10, 10); send('pointermove', 40, 10); log.length = 0
  dispose(); dispose()
  expect(log.splice(0)).toEqual(['cancel 40,10'])
  send('pointerdown', 1, 1); send('pointerup', 1, 1)
  expect([wheel(5), log, el.style.touchAction]).toEqual([false, [], ''])
})

test('a button pressed with a second finger works without a click, and a click is never counted twice', () => {
  const button = document.createElement('button')
  let presses = 0
  const stop = onPress(button, () => presses++)
  const touch = () => button.dispatchEvent(new Event('touchstart', { cancelable: true, bubbles: true }))
  expect([touch(), presses]).toEqual([false, 1]) // cancelled, so the browser sends no click after it
  button.click()
  expect(presses).toBe(2)
  button.disabled = true
  touch(); button.click()
  expect(presses).toBe(2)
  button.disabled = false
  stop(); touch(); button.click()
  expect(presses).toBe(2)
})

test('a drag area keeps the browser from taking a quick drag for a fling, and leaves its buttons alone', () => {
  const area = document.createElement('div'), button = area.appendChild(document.createElement('button')), fire = document.createElement('button')
  const stopped = (el: Element) => !el.dispatchEvent(new Event('touchstart', { bubbles: true, cancelable: true }))
  const off = noFling(area)
  noFling(fire)
  expect([stopped(area), stopped(button), stopped(fire)]).toEqual([true, false, true])
  off()
  expect(stopped(area)).toBe(false)
  const { el, dispose } = setup()
  expect(stopped(el)).toBe(true)
  dispose()
  expect(stopped(el)).toBe(false)
})

test('a right click gives an order, and a finger held still can take over the drag', () => {
  const el = document.createElement('canvas'), log: string[] = []; el.setPointerCapture = () => {}; vi.useFakeTimers()
  const dispose = mapPointer(el, { tap: () => log.push('tap'), pan: () => log.push('pan'), order: p => log.push(`order ${p.x},${p.y}`), hold: from => { log.push(`hold ${from.x},${from.y}`); return (p, state) => log.push(`${state} ${p.x},${p.y}`) } })
  const send = (type: string, x: number, y: number, extra: object = {}) => el.dispatchEvent(Object.assign(new MouseEvent(type, { clientX: x, clientY: y, cancelable: true, ...extra }), { pointerId: 1, isPrimary: true, pointerType: (extra as { pointerType?: string }).pointerType ?? 'touch' }))
  send('pointerdown', 10, 10, { button: 2, pointerType: 'mouse' }); send('pointerup', 10, 10, { button: 2, pointerType: 'mouse' }); expect(log.splice(0)).toEqual(['order 10,10'])
  send('pointerdown', 20, 20); vi.advanceTimersByTime(400); send('pointermove', 60, 50); send('pointerup', 60, 50); expect(log.splice(0)).toEqual(['hold 20,20', 'move 20,20', 'move 60,50', 'drop 60,50'])
  // A quick tap, and a drag that starts at once, are what they always were.
  send('pointerdown', 20, 20); send('pointerup', 20, 20); vi.advanceTimersByTime(400); send('pointerdown', 20, 20); send('pointermove', 60, 20); vi.advanceTimersByTime(400); send('pointermove', 70, 20); send('pointerup', 70, 20); expect(log).toEqual(['tap', 'pan'])
  dispose(); vi.useRealTimers()
})
