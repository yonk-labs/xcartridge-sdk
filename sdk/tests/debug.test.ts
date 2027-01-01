// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { GameModule, Manifest } from '../contracts/index.js'
import { createRecorder, recorderPanel, recordMode, replayReport, reviewReport, setRecordMode } from '../debug/index.js'
import { createRuntime } from '../runtime/index.js'

type S = { x: number; log: string[] }
const base = { id: 'pond', version: '1.0.0', saveVersion: 1, renderer: 'dom', offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } } as const
const fixed: Manifest = { ...base, scheduler: 'fixed', tickHz: 60 }
const turn: Manifest = { ...base, scheduler: 'turn' }, calendar: Manifest = { ...base, scheduler: 'calendar' }
const rules: GameModule<S, S> = {
  init: seed => ({ x: seed, log: [] }),
  step(s, commands, dt) {
    s.x = s.x * 1.01 + dt
    for (const c of commands) {
      if (c.type === 'boom') throw Error('pond burst')
      s.x += Number(c.args)
      if (c.type === 'say') s.log.push('said ' + c.args)
    }
    return s
  },
  project: s => s, encode: s => s, decode: s => ({ log: [...(s as S).log], x: (s as S).x }), // other key order on purpose
}
const visit = (search: string) => history.replaceState(null, '', '/' + search)
const file = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
const made: { dispose(): void }[] = []
const record = () => { const r = createRecorder({ id: 'pond', build: 'b1' }); if (r) made.push(r); return r! }
const pass = (ms: number) => vi.advanceTimersByTime(ms)

beforeEach(() => { vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'setInterval', 'clearInterval', 'Date'] }) })
afterEach(() => { made.splice(0).forEach(r => r.dispose()); vi.useRealTimers(); vi.restoreAllMocks(); localStorage.clear(); document.body.innerHTML = ''; Reflect.deleteProperty(document, 'elementsFromPoint'); visit('') })

test('off records nothing; the flag sticks until =off, which deletes the log', () => {
  const write = vi.spyOn(Storage.prototype, 'setItem')
  expect(record()).toBeNull()
  expect(write).not.toHaveBeenCalled()
  expect('xcartridgeReport' in globalThis).toBe(false)
  visit('?log')
  expect(record().mode).toBe('log')
  pass(6000)
  visit('')
  expect(recordMode('pond')).toBe('log')
  expect(recordMode('other')).toBeNull()
  expect(localStorage.length).toBe(2)
  visit('?log=off')
  expect(recordMode('pond')).toBeNull()
  expect(localStorage.length).toBe(0)
  setRecordMode('pond', 'debug')
  visit('')
  expect(record().mode).toBe('debug')
})

test('the log tells when the screen shows a value that is not there', async () => {
  visit('?log')
  document.body.innerHTML = '<p id="card">Reward: 40</p>'
  const log = record()
  const card = document.getElementById('card')!, own = document.createElement('div')
  own.dataset.recorder = ''
  own.textContent = 'undefined'
  document.body.append(own)
  card.textContent = `Reward: ${[40][1]} coins`
  card.after(Object.assign(document.createElement('p'), { textContent: 'An undefinedness of 12, Nando' }))
  await null
  card.firstChild!.nodeValue = `Speed ${Number('fast')}`
  await null
  expect(log.text().match(/the screen says .*/g)).toEqual(['the screen says "Reward: undefined coins"', 'the screen says "Speed NaN"'])
})

test('the log shows scenes, events, waits, taps and errors the way a tester lived them', () => {
  visit('?log')
  document.body.innerHTML = '<button id="go">Launch  boat</button><button id="no" disabled>Sell</button><input value="secret">'
  const log = record()
  log.scene('harbour', { day: 2 })
  pass(20000)
  document.getElementById('go')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
  document.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'q' }))
  document.elementsFromPoint = () => [document.getElementById('no')!]
  document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
  log.event('boat lost', { hull: 0 })
  log.scene('market')
  for (let i = 0; i < 3; i++) window.dispatchEvent(new ErrorEvent('error', { error: Error('no stall') }))
  pass(65000)
  const text = log.text(' confusing ')
  expect(text).toContain('waited 0:19 before the next move')
  expect(text).toContain('tapped "Sell" while it was disabled')
  expect(text).toContain('boat lost · hull 0')
  expect(text).toMatch(/HARBOUR 0:19 · day 2 · Launch boat ×1, keys ×1, Sell ×1/)
  expect(text).toMatch(/!! no stall.* ×3/)
  expect(text).toMatch(/Time: market 1:0\d, harbour 0:19/)
  expect(text).toMatch(/Note: confusing$/)
  expect(text).not.toMatch(/secret|\bq\b/)
  expect((globalThis as { xcartridgeReport?: () => { recordings: unknown[] } }).xcartridgeReport!().recordings).toEqual([])
})

test('paused time does not count as play', () => {
  visit('?log')
  const log = record(), run = createRuntime(fixed, rules, 1)
  log.attach(run)
  pass(3000)
  run.pause()
  pass(10000)
  run.resume()
  expect(log.text()).toMatch(/Played 0:0[23], paused or away 0:(09|10)/)
})

test('a freeze is noted, a hidden tab is not', () => {
  visit('?log')
  let frame: FrameRequestCallback = () => {}
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { frame = f; return 1 })
  const log = record()
  frame(0); frame(16); frame(3216)
  expect(log.text()).toContain('screen froze for 3.2 s')
  expect(log.text()).toContain('Over 50 ms: 1 in play')
  document.dispatchEvent(new Event('visibilitychange'))
  frame(9000); frame(9016)
  expect(log.text().match(/froze/g)).toHaveLength(1)
  expect(log.text()).toContain('Played 0:03, paused or away 0:05')
  vi.unstubAllGlobals()
})

test('a debug report replays each kind of game to the same state', () => {
  visit('?debug')
  const play = {
    fixed: [fixed, (run: ReturnType<typeof createRuntime<S, S>>) => {
      for (let i = 0; i < 300; i++) { if (i % 100 < 50) run.enqueue({ tick: run.tick + 1, seq: 1, type: 'steer', args: 1 }); run.step() }
    }],
    turn: [turn, (run: ReturnType<typeof createRuntime<S, S>>) => {
      for (const args of [3, 3, 5]) { run.enqueue({ tick: run.tick + 1, seq: 0, type: 'say', args }); run.step() }
    }],
    calendar: [calendar, (run: ReturnType<typeof createRuntime<S, S>>) => {
      run.schedule(5); run.drain(3); run.decide('say', 4); run.forecast(9); run.drain(100)
    }],
  } as const
  for (const [manifest, moves] of Object.values(play)) {
    // Start from a loaded save, with a command still waiting.
    const first = createRuntime(manifest, rules, 7)
    first.enqueue({ tick: 1, seq: 0, type: 'say', args: 9 })
    const run = createRuntime(manifest, rules, 7, first.snapshot(1)), log = createRecorder({ id: 'pond', build: 'b1' })!
    if (manifest === turn) { run.resume(); run.step() }
    log.attach(run)
    run.resume()
    moves(run)
    const report = file(log.report())
    log.dispose()
    if (manifest === fixed) expect(report.recordings.at(-1)!.rows.length).toBeLessThan(8)
    const again = replayReport(manifest, rules, report, { build: 'b2' })
    expect(again).toMatchObject({ matches: true, error: null, tick: run.tick, otherBuild: true })
    expect(again.runtime.view()).toEqual(run.view())
    expect(replayReport(manifest, rules, report, { until: run.tick - 1 })).toMatchObject({ tick: run.tick - 1, matches: null })
    const changed = { ...rules, step: (s: S, c: never[], dt: number) => { const next = rules.step(s, c, dt); next.x += 1; return next } }
    expect(replayReport(manifest, changed, report).matches).toBe(false)
  }
})

test('a crash in the rules is recorded, survives a reload and happens again in the replay', () => {
  visit('?debug')
  const run = createRuntime(turn, rules, 1), log = record()
  log.attach(run)
  const move = (type: string, args = 1) => { run.enqueue({ tick: run.tick + 1, seq: 0, type, args }); return run.step() }
  move('say'); move('say')
  expect(() => move('boom')).toThrow('pond burst')
  expect(run.step()).toBe(false) // a frame loop would try again, and the move is gone
  window.dispatchEvent(new ErrorEvent('error', { error: Error('pond burst') }))
  log.dispose()
  for (let reload = 0; reload < 2; reload++) {
    const later = record()
    later.attach(createRuntime(turn, rules, 1))
    window.dispatchEvent(new Event('pagehide'))
    expect(later.text()).toContain('!! pond burst')
    expect(replayReport(turn, rules, file(later.report()), { which: 0 })).toMatchObject({ error: 'pond burst', tick: 2, matches: null })
    later.dispose()
  }
})

test('a game that goes on after a crash keeps the moves that led to it', () => {
  visit('?debug')
  const run = createRuntime(fixed, rules, 1), log = record()
  log.attach(run)
  const tick = (type?: string) => { if (type) run.enqueue({ tick: run.tick + 1, seq: 0, type, args: 1 }); return run.step() }
  tick('say'); tick(); expect(() => tick('boom')).toThrow('pond burst')
  tick(); tick('say'); tick()
  const report = file(log.report())
  expect(report.recordings.length).toBe(2)
  expect(replayReport(fixed, rules, report, { which: 0 })).toMatchObject({ error: 'pond burst', tick: 2 })
  // These rules change the state before they throw, which the replay cannot know. It must not claim a match.
  expect(replayReport(fixed, rules, report)).toMatchObject({ error: null, tick: 5, matches: false })
  window.dispatchEvent(new Event('pagehide')); log.dispose()
  const later = record(); later.attach(createRuntime(fixed, rules, 1))
  expect(replayReport(fixed, rules, file(later.report()), { which: 0 }).error).toBe('pond burst')
})

test('a very long session keeps the latest moves', () => {
  visit('?debug')
  const run = createRuntime(turn, rules, 1), log = record()
  log.attach(run)
  for (let i = 0; i < 12000; i++) { run.enqueue({ tick: i + 1, seq: 0, type: 'steer', args: i % 2 }); run.step() }
  const report = file(log.report()), [kept] = report.recordings
  expect(kept.start.tick).toBeGreaterThan(0)
  expect(kept.rows.length).toBeGreaterThanOrEqual(5000)
  expect(kept.rows.length).toBeLessThanOrEqual(10000)
  expect(replayReport(turn, rules, report)).toMatchObject({ matches: true, tick: 12000 })
})

test('reports that do not fit the game are refused', () => {
  visit('?debug')
  const log = record()
  expect(() => replayReport(turn, rules, log.report())).toThrow('no moves')
  log.attach(createRuntime(turn, rules, 1))
  const report = file(log.report())
  expect(() => replayReport({ ...turn, id: 'lake' }, rules, report)).toThrow('another game: pond')
  expect(() => replayReport({ ...turn, saveVersion: 2 }, rules, report)).toThrow('save version 1, the game uses 2')
  expect(() => replayReport(turn, rules, {} as never)).toThrow('Not a debug report')
})

test('blocked storage, saves that are not plain data and a broken state never stop the game', () => {
  visit('?debug')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('full') })
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const log = record(), run = createRuntime(turn, rules, 1)
  log.attach(run)
  run.enqueue({ tick: 1, seq: 0, type: 'say', args: 1 })
  expect(run.step()).toBe(true)
  pass(40000)
  expect(replayReport(turn, rules, file(log.report())).matches).toBe(true)
  const odd = createRuntime(turn, { ...rules, encode: () => new Map() as never, decode: () => rules.init(1) }, 1)
  log.attach(odd)
  odd.enqueue({ tick: 1, seq: 0, type: 'say', args: 1 })
  expect(odd.step()).toBe(true)
  expect(log.text()).toContain('cannot be replayed')
  const broken = createRuntime(turn, { ...rules, decode: () => { throw Error('bad') } }, 1)
  log.attach(broken)
  broken.enqueue({ tick: 1, seq: 0, type: 'say', args: 1 })
  expect(broken.step()).toBe(true)
  expect(warn).toHaveBeenCalled()
})

test('the panel shows only while paused, copies, falls back to plain text and keeps typing to itself', async () => {
  visit('?log')
  const log = record(), run = createRuntime(turn, rules, 1), keys = vi.fn()
  log.attach(run)
  const remove = recorderPanel(log), root = document.querySelector<HTMLElement>('[data-recorder]')!, box = root.shadowRoot!.querySelector('details')!
  const [note, manual] = box.querySelectorAll('textarea'), [copy, , clear] = box.querySelectorAll('button')
  expect(root.style.display).toBe('none')
  run.pause(); pass(300)
  expect(root.style.display).toBe('block')
  window.addEventListener('keydown', keys)
  note.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, composed: true, code: 'Escape' }))
  window.removeEventListener('keydown', keys)
  expect(keys).not.toHaveBeenCalled()
  note.value = 'stuck here'
  const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(Error('blocked'))
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  copy.click(); await Promise.resolve(); await Promise.resolve()
  expect(writeText.mock.calls[0][0]).toContain('Note: stuck here')
  expect(manual.hidden).toBe(true)
  copy.click(); await Promise.resolve(); await Promise.resolve()
  expect(manual.hidden).toBe(false)
  expect(manual.value).toContain('Note: stuck here')
  log.event('old news')
  clear.click()
  expect(log.text()).not.toContain('old news')
  remove()
  expect(document.querySelector('[data-recorder]')).toBeNull()
})

test('a last-digit difference between browsers still matches, a real one does not', () => {
  visit('?debug')
  const run = createRuntime(turn, rules, 1), log = record()
  log.attach(run)
  run.enqueue({ tick: 1, seq: 0, type: 'steer', args: -0.9598718785352349 }); run.step()
  const report = file(log.report())
  const nudged = (by: number): typeof rules => ({ ...rules, step: (s, c, dt) => { const next = rules.step(s, c, dt); next.x += by; return next } })
  expect(replayReport(turn, nudged(2e-16), report).matches).toBe(true)
  expect(replayReport(turn, nudged(1e-6), report).matches).toBe(false)
})

test('switching off while playing deletes the recording and it stays deleted', () => {
  visit('?debug')
  const log = record(), run = createRuntime(turn, rules, 1)
  log.attach(run)
  run.enqueue({ tick: 1, seq: 0, type: 'say', args: 1 }); run.step()
  window.dispatchEvent(new Event('pagehide'))
  expect(localStorage.length).toBe(3)
  setRecordMode('pond', null)
  log.error(Error('late'))
  pass(40000)
  window.dispatchEvent(new Event('pagehide'))
  expect(localStorage.length).toBe(0)
})

test('a decision that throws does not end the replay early', () => {
  visit('?debug')
  const tidy: typeof rules = { ...rules, step: (s, c, dt) => { if (c[0]?.type === 'boom') throw Error('pond burst'); return rules.step(s, c, dt) } }
  // `rules` changes the state before it throws. The replay cannot know that, and must not claim a match.
  for (const [game, matches] of [[tidy, true], [rules, false]] as const) {
    const run = createRuntime(calendar, game, 1), log = record()
    log.attach(run)
    run.decide('say', 1)
    expect(() => run.decide('boom', 1)).toThrow('pond burst')
    run.schedule(5); run.drain(100); run.decide('say', 2)
    expect(replayReport(calendar, game, file(log.report()))).toMatchObject({ matches, error: null, tick: run.tick })
    log.dispose()
  }
})

test('days that pass without a command survive a reload and a restart', () => {
  visit('?debug')
  const aging = { ...rules, step: (s: S, c: never[], dt: number) => { if (s.log.length === 40) throw Error('day 40'); s.log.push(''); return rules.step(s, c, dt) } }
  const run = createRuntime(calendar, aging, 1), log = record()
  log.attach(run)
  run.schedule(90)
  expect(() => run.drain(100)).toThrow('day 40')
  log.error(Error('day 40'))
  log.attach(createRuntime(calendar, aging, 1))
  expect(replayReport(calendar, aging, file(log.report()), { which: 0 }).error).toBe('day 40')
  log.dispose()
  const later = record()
  later.attach(createRuntime(calendar, aging, 1))
  expect(replayReport(calendar, aging, file(later.report()), { which: 0 })).toMatchObject({ error: 'day 40', tick: 40 })
})

test('a state that breaks in a long session keeps the moves that led to it', () => {
  visit('?debug')
  const run = createRuntime(turn, rules, 1), log = record()
  log.attach(run)
  const move = (args: unknown) => { run.enqueue({ tick: run.tick + 1, seq: 0, type: 'steer', args }); run.step() }
  for (let i = 0; i < 3999; i++) move(i % 2)
  move('1e999')
  for (let i = 0; i < 3000; i++) move(i % 2)
  const report = file(log.report())
  expect(report.recordings).toHaveLength(1)
  expect(report.text).toContain('Moves after tick 5000 are not recorded')
  expect(replayReport(turn, rules, report)).toMatchObject({ tick: 5000, matches: null, error: null })
})

test('an error in every frame takes one line and few writes, and the page build wins', () => {
  visit('?debug')
  document.head.innerHTML = '<meta name="build" content="stamped">'
  const run = createRuntime(turn, rules, 1), log = record()
  document.head.innerHTML = ''
  log.attach(run)
  log.scene('fight')
  const write = vi.spyOn(Storage.prototype, 'setItem')
  for (let i = 0; i < 120; i++) { run.enqueue({ tick: i + 1, seq: 0, type: 'say', args: 1 }); run.step(); log.error(Error('bad paint')); pass(16) }
  expect(log.text().match(/bad paint/g)).toHaveLength(1)
  expect(log.text()).toContain('(tick 120) ×120')
  expect(write.mock.calls.length).toBeLessThanOrEqual(4)
  expect(log.report().build).toBe('stamped')
  log.clear()
  pass(3000)
  expect(log.text()).toContain('now in FIGHT')
})

test('a button made of several parts keeps the spaces between them', () => {
  visit('?log')
  const log = record()
  document.body.innerHTML = '<button><span>Bakery</span><span>in a week: 125c</span></button>'
  document.querySelector('button')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
  pass(1000)
  expect(log.text()).toContain('Bakery in a week: 125c ×1')
})

test('session review verifies the last tick, rejects other builds before decode and leaves storage alone', () => {
  const log = createRecorder({ id: 'pond', build: 'spring', session: true })!
  made.push(log)
  const run = createRuntime(fixed, rules, 6)
  log.attach(run)
  for (let i = 1; i <= 201; i++) {
    if (i > 20) run.enqueue({ tick: i, seq: 0, type: 'say', args: 1 })
    run.step()
  }
  window.dispatchEvent(new Event('pagehide'))
  expect(localStorage.length).toBe(0)
  const saved = file(log.report())
  const decode = vi.fn(rules.decode)
  const check = () => reviewReport(fixed, { ...rules, decode }, saved, 'spring', s => s.x)
  saved.recordings[0]!.build = 'summer'
  expect(check).toThrow('different game build')
  expect(decode).not.toHaveBeenCalled()
  saved.recordings[0]!.build = 'spring'
  const reviewed = check()
  expect(reviewed.frames.at(-1)).toEqual({ tick: run.tick, state: run.view().x })
  expect(reviewed.frames.length).toBeLessThanOrEqual(61)
  expect(reviewed.orders).toBe(181)
  saved.recordings[0]!.rows[0]![1] = Number.MAX_SAFE_INTEGER
  expect(check).toThrow('Invalid replay sequence')
  saved.recordings[0]!.rows[0]![1] = 181
  saved.recordings[0]!.end = 'different'
  expect(check).toThrow('did not reproduce')
})
