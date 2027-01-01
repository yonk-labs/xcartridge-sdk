// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { createSaveQueue, restoreCheckpoint, exportSave, importSave, loadOrRepair, openSlot, startOver } from '../storage/index.js'
import type { Snapshot } from '../contracts/index.js'
import { createRuntime } from '../runtime/index.js'
import { stackLabel } from '../render-canvas/index.js'
import { sightClear } from '../tactics/index.js'
import { mountScene, patch, playback } from '../ui/index.js'

const at = (revision: number, saveVersion = 1) => ({ gameId: 'garden', saveVersion, revision, seed: 1, tick: 0, state: { plants: revision } })
async function setup(commits: ReturnType<typeof at>[], raw: unknown, options = {}) {
  const factory = new IDBFactory()
  const slot = await openSlot('garden', 'main', factory, options)
  for (const snapshot of commits) expect(await slot.commit(snapshot, snapshot.revision - 1)).toBe('ok')
  if (raw !== undefined) await damage(factory, raw)
  return slot
}
const damage = (factory: IDBFactory, raw: unknown) => new Promise<void>(done => {
  const open = factory.open('xcartridge/garden')
  open.onsuccess = () => {
    const tx = open.result.transaction('saves', 'readwrite')
    tx.objectStore('saves').put(raw, ['main', 'current'])
    tx.oncomplete = () => { open.result.close(); done() }
  }
})

test('a damaged save goes back to the newest usable checkpoint and saving works again', async () => {
  const raw = { gameId: 'garden', saveVersion: 1, revision: 4 }
  const slot = await setup([at(1), at(2), at(3), at(4)], raw, { keep: 3, every: 1 })
  await expect(slot.commit(at(5), 4)).rejects.toThrow() // the fault this repairs
  const { snapshot, damaged } = await loadOrRepair(slot, s => (s.state as { plants: number }).plants < 3)
  expect([damaged, snapshot?.revision, snapshot?.state]).toEqual([true, 5, { plants: 2 }])
  expect(await slot.load()).toEqual(snapshot)
  expect(await slot.archived()).toEqual(raw)
  expect(await slot.commit(at(6), 5)).toBe('ok')
  slot.close()
})

test('a damaged save can go back to the backup of the previous save version', async () => {
  const slot = await setup([at(1), at(2, 2)], { gameId: 'garden', saveVersion: 2, revision: 2 })
  expect((await loadOrRepair(slot)).snapshot).toMatchObject({ saveVersion: 1, revision: 3, state: { plants: 1 } })
  expect(await slot.commit(at(4, 2), 3)).toBe('ok')
  slot.close()
})

test('with nothing to go back to, the slot is cleared and a new game can save', async () => {
  for (const raw of ['garbage', null, { state: {} }]) {
    const slot = await setup([at(1)], raw)
    expect(await loadOrRepair(slot)).toEqual({ snapshot: null, damaged: true })
    expect(await slot.archived()).toEqual(raw)
    expect(await slot.commit(at(1), 0)).toBe('ok')
    expect(await loadOrRepair(slot)).toEqual({ snapshot: at(1), damaged: false })
    slot.close()
  }
})

test('a readable save is never replaced', async () => {
  const slot = await setup([at(1)], undefined)
  await expect(slot.recover(at(1), null)).rejects.toThrow('Readable save protected')
  const flaky = { ...slot, load: () => Promise.reject(Error('Read aborted')) }
  await expect(loadOrRepair(flaky)).rejects.toThrow('Read aborted')
  expect(await slot.load()).toEqual(at(1))
  slot.close()
})

const later = () => { let done = () => {}; const promise = new Promise<void>(r => { done = r }); return { promise, done } }
const never = () => new Promise<void>(() => {})

test('playback waits for the scene, and counts loading as busy but not as playing', async () => {
  const stage = playback(), art = later(), log: string[] = []
  const shown = stage.show(async () => { await art.promise; log.push('built') })
  expect([stage.busy, stage.playing]).toEqual([true, false])
  const played = stage.play(() => { log.push('played') })
  await Promise.resolve()
  expect(log).toEqual([])
  art.done()
  expect(await Promise.all([shown, played])).toEqual([true, true])
  expect([log, stage.busy]).toEqual([['built', 'played'], false])
})

test('a rebuild, a newer play or leaving frees an animation that never ends', async () => {
  const stage = playback()
  for (const end of [() => stage.show(() => {}), () => stage.play(() => {}), () => stage.cut()]) {
    const seen = vi.fn(), stuck = stage.play(async signal => { signal.addEventListener('abort', seen); await never() })
    await new Promise(r => setTimeout(r))
    expect(stage.playing).toBe(true)
    await end()
    expect(await stuck).toBe(false)
    expect(seen).toHaveBeenCalledOnce()
    expect(stage.busy).toBe(false)
  }
})

test('a newer scene replaces one still loading, and play uses the newer one', async () => {
  const stage = playback(), log: string[] = []
  const first = stage.show(never), played = stage.play(() => { log.push('played') })
  const second = stage.show(async () => { await new Promise(r => setTimeout(r)); log.push('second') })
  expect(await Promise.all([first, second, played])).toEqual([false, true, true])
  expect(log).toEqual(['second', 'played'])
})

test('leaving during loading cancels the waiting play, and errors still surface', async () => {
  const stage = playback(), run = vi.fn()
  const shown = stage.show(never), played = stage.play(run)
  stage.cut()
  expect(await Promise.all([shown, played])).toEqual([false, false])
  expect(run).not.toHaveBeenCalled()
  await expect(stage.show(() => { throw Error('no art') })).rejects.toThrow('no art')
  expect(await stage.play(run)).toBe(false)
  expect(stage.busy).toBe(false)
  await stage.show(() => {})
  await expect(stage.play(() => { throw Error('bad event') })).rejects.toThrow('bad event')
  expect(stage.busy).toBe(false)
})

test('a state its own decode refuses is never offered as a save', () => {
  const manifest = { id: 'garden', version: '1.0.0', saveVersion: 1, scheduler: 'turn' as const, renderer: 'dom' as const, offline: false, budgets: { initialJsKB: 100, maxDpr: 2 } }
  type State = { plants: number }
  const game = createRuntime<State, State>(manifest, {
    init: () => ({ plants: 1 }), step: state => ({ plants: state.plants - 1 }), project: s => s, encode: s => s,
    decode(raw) { const s = raw as State; if (s.plants < 0) throw Error('Invalid garden'); return s },
  }, 1)
  const turn = () => { game.enqueue({ tick: game.tick + 1, seq: 0, type: 'pick', args: null }); game.step() }
  turn()
  expect(game.snapshot(1).state).toEqual({ plants: 0 })
  turn()
  expect(() => game.snapshot(2)).toThrow('Invalid garden')
  expect(game.view()).toEqual({ plants: -1 }) // the game itself carries on
})

test('of two plays waiting for the scene, only the newer one runs', async () => {
  const stage = playback(), old = vi.fn(), art = later()
  void stage.show(() => art.promise)
  const first = stage.play(old), second = stage.play(() => {})
  art.done()
  expect(await Promise.all([first, second])).toEqual([false, true])
  expect(old).not.toHaveBeenCalled()
})

test('clearing a damaged save lets the new game earn its rewards, and leaves other slots alone', async () => {
  const factory = new IDBFactory(), slot = await openSlot('garden', 'main', factory), other = await openSlot('garden', 'other', factory)
  await slot.commit(at(1), 0, ['quest/a']); await other.commit(at(1), 0, ['quest/a'])
  await damage(factory, 'garbage')
  expect((await loadOrRepair(slot)).snapshot).toBeNull()
  expect(await slot.commit(at(1), 0, ['quest/a'])).toBe('ok')
  expect(await other.commit(at(2), 1, ['quest/a'])).toBe('duplicate')
  slot.close(); other.close()
})

test('a usable check that throws moves on to the next older save', async () => {
  const slot = await setup([at(1), at(2), at(3)], 'garbage', { keep: 3, every: 1 })
  const decode = (s: { revision: number }) => { if (s.revision > 1) throw Error('Invalid save'); return true }
  expect((await loadOrRepair(slot, decode)).snapshot?.state).toEqual({ plants: 1 })
  slot.close()
})

test('the backup from an upgrade counts as newer than older checkpoints, and older than later ones', async () => {
  const saves = Array.from({ length: 9 }, (_, i) => at(i + 1))
  const early = await setup([...saves, at(10, 2)], 'garbage', { keep: 2, every: 10 })
  expect((await loadOrRepair(early)).snapshot?.state).toEqual({ plants: 9 })
  early.close()
  const late = await setup([at(1), at(2, 2), at(3, 2), at(4, 2)], 'garbage', { keep: 1, every: 1 })
  expect((await late.older()).map(s => s.revision)).toEqual([3, 1])
  late.close()
})

test('a failed read of the older saves leaves the slot as it was', async () => {
  const slot = await setup([at(1)], 'garbage')
  await expect(loadOrRepair({ ...slot, older: () => Promise.reject(Error('Read aborted')) })).rejects.toThrow('Read aborted')
  expect(await slot.exportRaw()).toBe('garbage')
  slot.close()
})

test('a scene that rebuilds itself while building can still play', async () => {
  const stage = playback()
  void stage.show(() => { void stage.show(() => {}) })
  expect(await stage.play(() => {})).toBe(true)
})

test('focus follows a row that moves', () => {
  document.body.innerHTML = '<div id="list"></div>'
  const list = document.querySelector('#list')!, rows = (ids: string) => patch(list, [...ids].map(id => `<button data-key="${id}">${id}</button>`).join(''))
  rows('abc')
  const b = list.querySelector<HTMLElement>('[data-key=b]')!
  b.focus(); rows('bac')
  expect(document.activeElement).toBe(b)
})

test('one frame that throws does not end the render loop', () => {
  const frames: FrameRequestCallback[] = [], button = () => document.createElement('button')
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  const drawn = vi.fn().mockImplementationOnce(() => { throw Error('bad save') })
  const scene = mountScene({ paused: null, pause() {}, resume() {}, dispose() {} },
    { pause: button(), overlay: button(), resume: button() }, { renderFrame: drawn, release() {} })
  expect(() => frames[0](0)).toThrow('bad save')
  frames[1](16)
  expect(drawn).toHaveBeenCalledTimes(2)
  scene.dispose(); vi.unstubAllGlobals()
})

test('sightClear reads whole numbers as tile middles, like the rest of tactics', () => {
  const wall = (...cells: string[]) => (x: number, y: number) => cells.includes(x + ',' + y)
  const a = { x: 0, y: 1 }, b = { x: 1, y: 0 }
  expect([sightClear(a, b, wall('1,1')), sightClear(a, b, wall('0,0'))]).toEqual([false, false])
  expect(sightClear(a, b, wall('2,1', '0,2'))).toBe(true)
  expect(sightClear({ x: 0, y: 0 }, { x: 4, y: 0 }, wall('0,1', '2,1', '4,1'))).toBe(true)
})

test('after going back to an older save, a claim can be saved again but a second tab cannot', async () => {
  const factory = new IDBFactory(), slot = await openSlot('garden', 'main', factory)
  await slot.commit(at(1), 0); await slot.commit(at(2, 2), 1, ['quest/a'])
  await damage(factory, 'garbage')
  const { snapshot } = await loadOrRepair(slot)
  const from = snapshot!.revision
  expect(await slot.commit(at(from + 1, 2), from, ['quest/a'])).toBe('duplicate')
  expect(await slot.commit(at(from + 1, 2), from)).toBe('ok')
  expect(await slot.commit(at(from + 1, 2), from)).toBe('conflict')
  slot.close()
})

test('an exported save comes back in another slot, and a refused file changes nothing', async () => {
  const read = (s: Snapshot) => { if (s.saveVersion > 2) throw Error('From a newer build'); return { ...s, saveVersion: 2 } }
  const from = await openSlot('garden', 'main', new IDBFactory()), to = await openSlot('garden', 'main', new IDBFactory())
  expect(await exportSave(from)).toBeNull()
  await from.commit(at(1), 0)
  const text = (await exportSave(from))!
  await to.commit(at(1, 2), 0); await to.commit(at(2, 2), 1); await to.commit(at(3, 2), 2)
  // An old version is upgraded first, so it can replace a save from the current one.
  expect(await importSave(to, text, read)).toMatchObject({ revision: 4, saveVersion: 2, state: { plants: 1 } })
  expect(await to.commit(at(5, 2), 4)).toBe('ok')
  for (const [bad, why] of [['nope', 'Not a save file'], ['{}', 'Not a save file'], [JSON.stringify(at(1, 3)), 'newer build'],
    [text.replace('"garden"', '"other"'), 'foreign snapshot']]) await expect(importSave(to, bad, read)).rejects.toThrow(why)
  expect((await to.load())?.revision).toBe(5)
  from.close(); to.close()
})

test('a save that a text file would damage is not exported', async () => {
  const slot = await openSlot('garden', 'main', new IDBFactory())
  let revision = 0
  for (const state of [{ owned: new Map([['spade', 1]]) }, { best: Infinity }, { seeds: new Uint8Array(3) }]) {
    await slot.commit({ ...at(1), revision: revision + 1, state }, revision++)
    await expect(exportSave(slot)).rejects.toThrow('more than plain data')
  }
  slot.close()
})

test('labels that would cover each other step up, and distant ones stay', () => {
  const taken: { x: number; y: number; width: number }[] = [], put = (x: number, y: number) => stackLabel(taken, { x, y, width: 40 }, 12)
  expect([put(0, 100), put(20, 100), put(10, 95), put(200, 100)]).toEqual([100, 88, 71, 100])
})

test('starting over replaces a readable save, keeps the old one and never touches a newer one', async () => {
  const slot = await setup([at(1), at(2)], undefined)
  const fresh = { snapshot: (revision: number) => ({ ...at(revision), state: { plants: 0 } }) }
  expect(await startOver(slot, fresh, 2)).toBe(3)
  // A second tab that still shows the refused save must not replace the new game.
  await expect(startOver(slot, fresh, 2)).rejects.toThrow('another tab')
  expect((await slot.load())?.state).toEqual({ plants: 0 })
  expect(await slot.archived()).toEqual(at(2))
  expect(await slot.commit(at(4), 3)).toBe('ok')
  const newer = await setup([at(1, 2)], undefined)
  await expect(startOver(newer, fresh, 1)).rejects.toThrow('Newer save protected')
  expect(await newer.load()).toEqual(at(1, 2))
})

test('puts back the newest older save that still loads when the rules refuse the current one', async () => {
  const slot = await openSlot('older-choice', 'main', new IDBFactory(), { keep: 3, every: 1 })
  const at = (revision: number, plants: number) =>
    ({ gameId: 'older-choice', saveVersion: 1, revision, seed: 1, tick: 0, state: { plants }, backlog: 0, pending: [] })
  for (const [i, plants] of [4, 7, -1].entries()) expect(await slot.commit(at(i + 1, plants), i)).toBe('ok')
  const older = (await slot.older()).find(s => (s.state as { plants: number }).plants >= 0)!
  expect(await startOver(slot, { snapshot: revision => ({ ...older, revision }) }, 3)).toBe(4)
  expect(await slot.load()).toMatchObject({ revision: 4, state: { plants: 7 } })
  expect(await slot.archived()).toMatchObject({ state: { plants: -1 } })
})

test('autosaves share a drain and commit only the latest state after a pending write', async () => {
  let revision = 0, tick = 1, release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  const commit = vi.fn(async (_next: Snapshot, _expected: number) => { await gate; return 'ok' as const })
  const queue = createSaveQueue({
    slot: { commit }, snapshot: () => ({ ...at(revision + 1), tick }),
    saved(next) { revision = next.revision }, conflict: vi.fn(), error: vi.fn(),
  })
  const first = queue.save()
  await Promise.resolve()
  expect(commit).toHaveBeenCalledTimes(1)
  tick++
  expect(queue.save()).toBe(first)
  tick++
  expect(queue.save()).toBe(first)
  expect(queue.flush()).toBe(first)
  expect(queue.dirty).toBe(true)
  release()
  expect(await first).toBe(true)
  expect(queue.dirty).toBe(false)
  expect(await queue.flush()).toBe(true)
  expect(commit.mock.calls.map(([s, expected]) => [s.tick, s.revision, expected])).toEqual([[1,1,0],[3,2,1]])
})

test('save errors can be retried, while a stale tab stops committing', async () => {
  const error = vi.fn(), conflict = vi.fn(), saved = vi.fn()
  const commit = vi.fn(async () => 'conflict' as const).mockRejectedValueOnce(Error('out of space'))
  let broken = true
  const queue = createSaveQueue({
    slot: { commit }, snapshot() { if (broken) throw Error('bad snapshot'); return at(1) },
    saved, conflict, error,
  })
  expect(await queue.save()).toBe(false)
  broken = false
  expect(await queue.flush()).toBe(false)
  expect(queue.dirty).toBe(true)
  expect(error).toHaveBeenCalledTimes(2)
  expect(await queue.flush()).toBe(false)
  expect(queue.blocked).toBe(true)
  expect(await queue.save()).toBe(false)
  expect(await queue.flush()).toBe(false)
  expect(commit).toHaveBeenCalledTimes(2)
  expect(conflict).toHaveBeenCalledTimes(1)
  expect(saved).not.toHaveBeenCalled()
})

test('a checkpoint never displaces a newer tab and a confirmed restore archives the previous run', async () => {
  const slot = await setup([at(1), at(2)], undefined, { keep: 4, every: 1 })
  const first = (await slot.checkpoints())[0]!
  expect(await slot.commit(at(3), 2)).toBe('ok')
  expect(await restoreCheckpoint(slot, first, 2)).toBe('conflict')
  expect(await slot.load()).toEqual(at(3))
  expect(await restoreCheckpoint(slot, first, 3)).toBe('ok')
  expect(await slot.archived()).toEqual(at(3))
  expect(await slot.load()).toMatchObject({ ...at(1), revision: 4, savedAt: expect.any(Number) })
  expect(await restoreCheckpoint(slot, at(3), 4)).toBe('ok')
  expect((await slot.load())?.state).toEqual(at(3).state)
  slot.close()
})
