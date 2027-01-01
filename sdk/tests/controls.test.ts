// @vitest-environment jsdom
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { STANDARD, bindInput, controlsScreen, createBindings, listen, padNames, type StandardAction } from '../input/index.js'

const shelf = (start: Record<string, string> = {}) => { const all = { ...start }; return { all, getItem: (k: string) => all[k] ?? null, setItem: (k: string, v: string) => { all[k] = v }, removeItem: (k: string) => { delete all[k] } } }
const SHOOTER: StandardAction[] = ['up', 'down', 'left', 'right', 'turnLeft', 'turnRight', 'use', 'dodge', 'fire', 'reload', 'heal', 'next', 'previous', 'map', 'pause']
const make = (store = shelf(), actions = SHOOTER) => createBindings({ id: 'test', actions, store })

describe('the shared controls', () => {
  it('gives each action its best button, and a second one where it is free', () => {
    const c = make()
    expect(c.keysOf('left')).toEqual(['KeyA'])
    expect(c.keysOf('turnLeft')).toEqual(['ArrowLeft'])
    expect(c.keysOf('up')).toEqual(['KeyW', 'ArrowUp'])
    expect(c.keysOf('use')).toEqual(['KeyE', 'Enter', 'NumpadEnter'])
    expect(c.padOf('use')).toEqual([0])
    expect(c.padOf('reload')).toEqual([2])
    // A game without turning keeps both ways to walk.
    expect(make(shelf(), ['left', 'right', 'jump']).keysOf('left')).toEqual(['KeyA', 'ArrowLeft'])
  })
  it('moves a key, says who lost it, keeps it for next time, and goes back to standard', () => {
    const store = shelf(), c = make(store), keys = c.keys, heard = vi.fn()
    c.onChange(heard)
    expect(c.set('heal', 'keys', 'KeyR', 'KeyH')).toBe('reload')
    expect(c.keys).toBe(keys) // Whoever holds it is up to date.
    expect([c.keys.KeyR, c.keys.KeyH, c.keysOf('reload')]).toEqual(['heal', undefined, []])
    c.set('fire', 'keys', 'Mouse2'); c.set('dodge', 'pad', 3, 1)
    c.adjust({ speed: 1.4, lefty: true })
    const again = make(store)
    expect([again.keysOf('fire'), again.padOf('dodge'), again.keys.KeyR, again.options.speed, again.options.lefty]).toEqual([['Mouse0', 'KeyF', 'Mouse2'], [3], 'heal', 1.4, true])
    again.reset()
    expect([again.keys.KeyR, again.changed, store.all]).toEqual(['reload', false, {}])
    expect(heard).toHaveBeenCalledTimes(4)
  })
  it('always leaves Escape on pause, and refuses keys the browser needs', () => {
    const c = make()
    for (const code of ['Escape', 'Digit1', 'F5', 'ControlLeft', 'nonsense']) expect(() => c.set('fire', 'keys', code), code).toThrow()
    c.set('fire', 'keys', 'KeyP'); c.unset('pause', 'keys', 'Escape')
    expect(c.keysOf('pause')).toEqual(['Escape'])
    expect(make(shelf({ 'test:controls': JSON.stringify({ keys: { pause: [], fire: ['Escape'] } }) })).keys.Escape).toBe('pause')
  })
  it('survives anything that is kept under its name', () => {
    for (const bad of ['', '{', 'null', '7', '[]', '{"keys":7}', '{"keys":{"fire":["Digit1"]}}', '{"keys":{"gone":["KeyZ"]},"options":{"speed":99,"size":"big"}}', '{"pad":{"fire":[99]}}']) {
      const c = make(shelf({ 'test:controls': bad }))
      expect([c.keys.Mouse0, c.keys.KeyE, c.pad[7], c.options.speed, c.options.size], bad).toEqual(['fire', 'use', 'fire', 1, 1])
    }
    const c = createBindings({ id: 'x', actions: ['use'], store: { getItem() { throw Error('no') }, setItem() { throw Error('no') }, removeItem() { throw Error('no') } } })
    c.set('use', 'keys', 'KeyO')
    expect(c.keys.KeyO).toBe('use')
  })
  it('names the button for the device in use', () => {
    const c = make()
    expect(['mouse', 'keys', 'pad', 'touch'].map(d => c.button('fire', d as 'mouse'))).toEqual(['Left mouse', 'F', 'RT', ''])
    expect(c.text('{use} opens doors. {fire} fires.', 'pad')).toBe('A opens doors. RT fires.')
    expect(c.text('Walk with {up} {left} {down} {right}. Turn with {turnLeft} and {turnRight}.', 'pad')).toBe('Walk with the left stick. Turn with the right stick.')
    c.set('use', 'keys', 'KeyO', 'KeyE')
    expect(c.text('{use} opens doors.')).toBe('O opens doors.')
    c.adjust({ lefty: true })
    expect(c.text('Drag on the {lookSide} side to look.', 'touch')).toBe('Drag on the left side to look.')
    expect(() => c.button('fly')).toThrow('no action fly')
    expect([padNames('DualSense (054c)')[0], padNames('Nintendo Pro')[0], padNames('Xbox')[0]]).toEqual(['Cross', 'B', 'A'])
  })
  it('leaves typing, shortcuts and a focused button alone', () => {
    const c = make(), press = (code: string, on: Element = document.body, more = {}) => { let got: string | null = null; on.addEventListener('keydown', e => { got = c.actionOf(e as KeyboardEvent) }, { once: true }); on.dispatchEvent(new KeyboardEvent('keydown', { code, ...more })); return got }
    const field = document.createElement('input'), button = document.createElement('button')
    document.body.append(field, button)
    expect([press('KeyE'), press('KeyE', document.body, { ctrlKey: true }), press('KeyE', field), press('Enter', button), press('KeyE', button)]).toEqual(['use', null, null, null, 'use'])
  })
  it('refuses a game that leaves an action without a key, or renames a standard one', () => {
    expect(() => createBindings({ id: 'x', actions: ['fire'], more: { wink: { label: 'Wink', keys: ['Mouse0'] } }, store: null })).toThrow('wink gets no key')
    expect(() => createBindings({ id: 'x', actions: [], more: { fire: { label: 'Fire' } }, store: null })).toThrow('standard action')
    expect(() => createBindings({ id: 'x', actions: ['fly' as 'fire'], store: null })).toThrow('not a standard action')
  })
  it('has no key twice as a first choice for things most games have together', () => {
    const together: StandardAction[] = ['up', 'down', 'left', 'right', 'use', 'reload', 'heal', 'next', 'map', 'bag', 'goal', 'endTurn', 'undo', 'cancel', 'time', 'pause']
    const first = together.map(n => STANDARD[n].keys![0])
    expect(new Set(first).size).toBe(first.length)
  })
  it('drives held actions from a mouse button and a changed key', () => {
    const c = createBindings({ id: 'x', actions: ['left', 'right', 'jump'], store: null }), root = document.createElement('div')
    const held = bindInput(root, { priority: ['jump'], opposites: [['left', 'right']] }, c.keys, () => true)
    c.set('jump', 'keys', 'Mouse2', 'Space')
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
    expect(held.flush().button).toBeNull()
    window.dispatchEvent(new MouseEvent('mousedown', { button: 2 }))
    expect(held.flush().button).toBe('jump')
    held.dispose()
  })
  it('walks with the stick and the d-pad of a gamepad, unless a player gave that button away', () => {
    const c = createBindings({ id: 'x', actions: ['left', 'right', 'jump'], store: null }), held = bindInput(document.createElement('div'), { priority: ['jump'], opposites: [['left', 'right']] }, c.keys, () => true)
    const pad = (x: number, ...on: number[]) => ({ axes: [x, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i) })) }) as unknown as Gamepad, move = (p: Gamepad) => { held.pollPad(p, c.pad); return held.flush().move }
    expect([move(pad(0)), move(pad(-0.9)), move(pad(0)), move(pad(0, 15)), move(pad(0.2))]).toEqual([[], ['left'], [], ['right'], []])
    c.set('jump', 'pad', 15); held.pollPad(pad(0), c.pad); held.flush()
    held.pollPad(pad(0, 15), c.pad); expect(held.flush()).toMatchObject({ button: 'jump', move: [] })
    held.dispose()
  })
})

describe('a menu or map game', () => {
  it('hears the cross and the stick first, moves the focus with what it refuses, and closes a window with B', () => {
    const c = make(shelf(), ['up', 'down', 'left', 'right', 'use', 'cancel', 'pause']), heard: string[] = [], down = new Set<number>(), axes = [0, 0, 0, 0]
    let takes = true, frame: FrameRequestCallback = () => {}, now = 0
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { frame = f; return 1 }); vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.stubGlobal('navigator', { getGamepads: () => [{ id: '', index: 0, connected: true, mapping: 'standard', timestamp: 1, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.has(i), touched: false, value: down.has(i) ? 1 : 0 })) }] })
    const tick = (...b: number[]) => { down.clear(); b.forEach(x => down.add(x)); frame(now += 400) }
    const stop = listen(c, { go: (name, e) => { heard.push(name + (e ? '' : ' pad')); return takes } })
    tick(); tick(12); tick(); axes[0] = 0.9; tick(); axes[0] = 0; tick()
    expect(heard).toEqual(['up pad', 'right pad'])
    document.body.innerHTML = '<button>one</button>'
    Object.defineProperty(document.querySelector('button')!, 'offsetParent', { value: document.body })
    takes = false; tick(13); tick()
    expect(document.activeElement?.textContent).toBe('one')
    const box = document.createElement('dialog'); document.body.append(box); box.setAttribute('open', ''); box.close = () => box.removeAttribute('open')
    tick(1); tick()
    expect(box.hasAttribute('open')).toBe(false)
    stop(); vi.unstubAllGlobals()
  })
  it('does a thing once for a key that is held, and walks on with a direction', () => {
    const c = make(), heard: string[] = [], stop = listen(c, { go: name => { heard.push(name) } })
    for (const [code, repeat] of [['KeyE', false], ['KeyE', true], ['KeyW', false], ['KeyW', true]] as const) document.body.dispatchEvent(new KeyboardEvent('keydown', { code, repeat, bubbles: true, cancelable: true }))
    expect(heard).toEqual(['use', 'up', 'up']); stop()
  })
})

describe('the controls screen', () => {
  const open = () => { const c = make(), host = document.createElement('div'); document.body.replaceChildren(host); return { c, host, screen: controlsScreen(host, c, { look: true, touch: true }), at: (of: string) => host.querySelector<HTMLButtonElement>(`[data-of="${of}"]`)! } }
  const key = (code: string) => dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true }))
  it('waits for a key, takes it, and says what lost it', () => {
    const { c, host, screen, at } = open()
    at('use keys KeyE').click()
    expect(screen.listening).toBe(true)
    key('Digit4')
    expect(host.querySelector('[role=status]')!.textContent).toContain('Press another one')
    key('KeyR')
    expect([screen.listening, c.keys.KeyR, host.querySelector('[role=status]')!.textContent]).toEqual([false, 'use', 'Open, talk, pick up is now on R. Reload has none now.'])
    expect(document.activeElement).toBe(at('use keys KeyR'))
  })
  it('Escape leaves it as it was, and Delete takes a key away', () => {
    const { c, screen, at } = open()
    at('use keys KeyE').click(); key('Escape')
    expect([screen.listening, c.keys.KeyE]).toEqual([false, 'use'])
    at('use keys KeyE').click(); key('Delete')
    expect(c.keysOf('use')).toEqual(['Enter', 'NumpadEnter'])
    screen.close()
    key('KeyZ')
    expect(c.keys.KeyZ).toBeUndefined()
  })
  it('changes how looking and touch feel', () => {
    const { c, host } = open(), [speed, invert] = host.querySelectorAll('input')
    speed.value = '1.8'; speed.dispatchEvent(new Event('input'))
    invert.checked = true; invert.dispatchEvent(new Event('change'))
    expect([c.options.speed, c.options.invert]).toEqual([1.8, true])
  })
})

// The owner found E on a door in one game and Enter in the next. A sample may name no letter key outside its list of actions.
describe('the samples', () => {
  const folders = readdirSync('sdk').filter(d => /^examples-|^starters$/.test(d) && d !== 'examples-rts-2d') // that one has the buttons of examples-rts
  it.each(folders)('%s takes its keys from the shared controls', folder => {
    const files = readdirSync('sdk/' + folder).filter(f => /\.(js|html)$/.test(f) && !['three.js', 'sdk.js', 'sw.js'].includes(f)), all = files.map(f => [f, readFileSync(`sdk/${folder}/${f}`, 'utf8')] as const)
    expect(all.some(([, text]) => text.includes('createBindings(')), 'has a list of actions').toBe(true)
    for (const [file, text] of all) {
      const rest = text.replace(/keys: ?\[[^\]]*\]/g, '')
      expect(rest.match(/['"`]Key[A-Z]['"`]|\bW ?,? ?A ?,? ?S ?,? ?D\b|\bPress [A-Z]\b|<kbd>[A-Z]</g) ?? [], file).toEqual([])
    }
  })
})
