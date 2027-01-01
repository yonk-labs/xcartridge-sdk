import { describe, expect, it, vi } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { JSDOM } from 'jsdom'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isPlainData, parseManifest } from '../contracts/index.js'
import { createRuntime } from '../runtime/index.js'
import { createSaveQueue, createSaveSession, loadOrRepair, openSlot, restoreCheckpoint } from '../storage/index.js'
import { createBindings } from '../input/bindings.js'
import { escapeHtml, mountScene, patch } from '../ui/index.js'
import { audioBus } from '../audio/index.js'
import { countOf, emptyInventory, transact, transactBatch, type Rules } from '../inventory/index.js'
import { discoveryBook, experiments, skillTree } from '../progression/index.js'
import { missionProgress } from '../../packages/missions/src/progress.js'
import { makeRegion, thingsIn } from '../../packages/place-maps/src/places.js'
import { clear } from '../../packages/rts-core/src/land.js'
import { stamp } from '../cli/stamp.js'
import { peopleFiles } from '../cli/people.js'
import { fileURLToPath } from 'node:url'

const repoRoot = fileURLToPath(new URL('../../', import.meta.url))

describe('SDK audit fixes', () => {
  it('contracts.isPlainData rejects functions, symbols, bigint, sparse arrays and cycles, and works as an Array.every callback', () => {
    expect(isPlainData({ a: 1, b: [true, 'x', null] })).toBe(true)
    expect([{ a: 1 }, { b: 'ok' }].every(isPlainData)).toBe(true)
    expect(isPlainData(undefined)).toBe(false)
    expect(isPlainData({ hp: 3, weapon: undefined }), 'saves like this were always exported').toBe(true)
    expect(isPlainData([undefined])).toBe(false)
    // eslint-disable-next-line no-sparse-arrays
    expect(isPlainData([1, , 3])).toBe(false)
    expect(isPlainData({ [Symbol('k')]: 1 })).toBe(false)
    expect(isPlainData(() => {})).toBe(false)
    expect(isPlainData(Symbol('s'))).toBe(false)
    expect(isPlainData(1n)).toBe(false)
    expect(isPlainData(Infinity)).toBe(false)
    const cyc: Record<string, unknown> = {}
    cyc.self = cyc
    expect(isPlainData(cyc)).toBe(false)
    expect(() => parseManifest({
      id: 'demo-game', version: '1.0.0', saveVersion: 1, renderer: 'dom',
      offline: true, scheduler: 'turn', profile: undefined, budgets: { initialJsKB: 100, firstPlayableKB: undefined, maxDpr: 2 },
    })).not.toThrow()
  })

  it('storage protects foreign saves, recovers BigInt/circular damaged records, isolates saved() errors, and migrates checkpoints', async () => {
    const idb = new IDBFactory()
    const slotA = await openSlot('game-a', 'main', idb, { keep: 3, every: 1, database: 'shared-test-db' })
    const foreign = { gameId: 'game-b', saveVersion: 1, revision: 1, seed: 1, tick: 0, state: { n: 1 } }
    // Seed a valid save from game-b sharing the DB; game-a must NOT automatically wipe game-b's save.
    const slotB = await openSlot('game-b', 'main', idb, { database: 'shared-test-db' })
    expect(await slotB.commit(foreign, 0)).toBe('ok')
    await expect(loadOrRepair(slotA)).rejects.toThrow('Invalid or foreign snapshot')
    expect(await slotB.load()).toEqual(foreign)
    slotA.close(); slotB.close()

    // Circular/BigInt damaged record recovers without JSON.stringify TypeError.
    const idb2 = new IDBFactory()
    const dbReq = idb2.open('xcartridge/cyc-game', 1)
    await new Promise<void>((res, rej) => {
      dbReq.onupgradeneeded = () => { dbReq.result.createObjectStore('saves'); dbReq.result.createObjectStore('claims') }
      dbReq.onsuccess = () => {
        const tx = dbReq.result.transaction('saves', 'readwrite')
        const weird: Record<string, unknown> = { big: 10n }
        weird.self = weird
        tx.objectStore('saves').put(weird, ['main', 'current'])
        tx.oncomplete = () => { dbReq.result.close(); res() }
        tx.onerror = () => rej(tx.error)
      }
      dbReq.onerror = () => rej(dbReq.error)
    })
    const slotCyc = await openSlot('cyc-game', 'main', idb2)
    const cycRes = await loadOrRepair(slotCyc)
    expect(cycRes.damaged).toBe(true)
    expect(cycRes.snapshot).toBeNull()

    // createSaveQueue: null slot flush returns false; saved() throw does not re-dirty and cause conflict.
    const nullQueue = createSaveQueue({
      slot: null,
      snapshot: () => ({ gameId: 'cyc-game', saveVersion: 1, revision: 1, seed: 1, tick: 0, state: {} }),
      saved() {}, conflict() {}, error() {},
    })
    expect(await nullQueue.flush()).toBe(false)

    let rev = 0
    const conflicts = vi.fn()
    const errors = vi.fn()
    const q = createSaveQueue({
      slot: slotCyc,
      snapshot: () => ({ gameId: 'cyc-game', saveVersion: 1, revision: rev + 1, seed: 1, tick: 0, state: { rev: rev + 1 } }),
      saved(snap) { rev = snap.revision; if (snap.revision === 1) throw Error('UI hook failed') },
      conflict: conflicts,
      error: errors,
    })
    expect(await q.save()).toBe(false)
    expect(errors).toHaveBeenCalledTimes(1)
    expect(q.dirty).toBe(false)
    expect(conflicts).not.toHaveBeenCalled()

    // restoreCheckpoint with upgrade callback across saveVersion 1 -> 2.
    const v1 = { gameId: 'cyc-game', saveVersion: 1, revision: 1, seed: 1, tick: 1, state: { v: 1 } }
    const v2 = { gameId: 'cyc-game', saveVersion: 2, revision: 2, seed: 1, tick: 2, state: { v: 2 } }
    expect(await slotCyc.commit(v2, 1)).toBe('ok')
    const restored = await restoreCheckpoint(slotCyc, v1, 2, (older, targetVersion) => ({ ...older, saveVersion: targetVersion, state: { v: 2, from: 1 } }))
    expect(restored).toBe('ok')
    const loaded = await slotCyc.load()
    expect(loaded?.saveVersion).toBe(2)
    expect(loaded?.revision).toBe(3)
    slotCyc.close()
  })

  it('storage.createSaveSession exposes discriminated statuses, owns revision, protects foreign/newer saves, and restores upgraded checkpoints', async () => {
    const idb = new IDBFactory()
    // 1. Empty -> save -> loaded -> revision stays in sync even if onSaved throws.
    let notified = 0
    const s1 = await createSaveSession({
      gameId: 'sess-game', saveVersion: 1, factory: idb, keep: 3, every: 1,
      onSaved() { notified++; if (notified === 1) throw Error('UI error') },
    })
    expect(s1.status).toBe('empty')
    expect(await s1.save(rev => ({ gameId: 'sess-game', saveVersion: 1, revision: rev, seed: 7, tick: 1, state: { n: 1 } }))).toBe(true)
    expect(s1.revision).toBe(1)
    expect(s1.status).toBe('loaded')
    expect(await s1.save(rev => ({ gameId: 'sess-game', saveVersion: 1, revision: rev, seed: 7, tick: 2, state: { n: 2 } }))).toBe(true)
    expect(s1.revision).toBe(2)
    s1.close()

    // 2. Newer-version save is protected (blocks startOver and save).
    const s2 = await createSaveSession({ gameId: 'sess-game', saveVersion: 2, factory: idb, keep: 3, every: 1 })
    expect(s2.status).toBe('loaded')
    expect(await s2.save(rev => ({ gameId: 'sess-game', saveVersion: 2, revision: rev, seed: 7, tick: 3, state: { n: 3 } }))).toBe(true)
    s2.close()

    const sOld = await createSaveSession({ gameId: 'sess-game', saveVersion: 1, factory: idb })
    expect(sOld.status).toBe('newer-version')
    expect(sOld.blocked).toBe(true)
    await expect(sOld.startOver({ snapshot: rev => ({ gameId: 'sess-game', saveVersion: 1, revision: rev, seed: 1, tick: 0, state: {} }) })).rejects.toThrow('Newer save protected')
    sOld.close()

    // 3. Upgrade and restore an older v1 checkpoint on v2 session.
    const s2b = await createSaveSession({
      gameId: 'sess-game', saveVersion: 2, factory: idb, keep: 3, every: 1,
      upgrade: (older, target) => ({ ...older, saveVersion: target, state: { ...(older.state as Record<string, unknown>), upgraded: true } }),
    })
    const cps = await s2b.checkpoints()
    expect(cps.length).toBeGreaterThan(0)
    expect(cps.every(c => c.saveVersion === 2)).toBe(true)
    expect(await s2b.restore(cps[0])).toBe('ok')
    expect(s2b.revision).toBe(4)
    expect((s2b.snapshot?.state as { upgraded?: boolean }).upgraded).toBe(true)
    s2b.close()

    // 4. Foreign save sharing a database reports 'foreign' and never wipes the other game's save.
    const sForeign = await createSaveSession({ gameId: 'other-game', saveVersion: 1, factory: idb, database: 'xcartridge/sess-game' })
    expect(sForeign.status).toBe('foreign')
    expect(sForeign.blocked).toBe(true)
    await expect(sForeign.startOver({ snapshot: rev => ({ gameId: 'other-game', saveVersion: 1, revision: rev, seed: 1, tick: 0, state: {} }) })).rejects.toThrow('Foreign save protected')
    sForeign.close()

    // 5. Invalid save refused by usable() reports 'invalid' and allows explicit startOver().
    const sInvalid = await createSaveSession({ gameId: 'sess-game', saveVersion: 2, factory: idb, usable: () => false })
    expect(sInvalid.status).toBe('invalid')
    expect(sInvalid.refused).not.toBeNull()
    const nextRev = await sInvalid.startOver({ snapshot: rev => ({ gameId: 'sess-game', saveVersion: 2, revision: rev, seed: 9, tick: 0, state: { fresh: true } }) })
    expect(nextRev).toBe(5)
    expect(sInvalid.status).toBe('loaded')
    sInvalid.close()
  })

  it('runtime sharedView caches per generation, enqueueNext skips restored seqs, and frame calls afterTick', () => {
    const manifest = { id: 'rt-test', version: '1.0.0', saveVersion: 1, renderer: 'canvas2d' as const, offline: false, tickHz: 60 as const, budgets: { initialJsKB: 100, maxDpr: 2 } }
    let projections = 0
    const game = {
      init: (seed: number) => ({ n: seed }),
      step: (s: { n: number }, cmds: readonly { type: string }[]) => ({ n: s.n + 1 + cmds.length }),
      project: (s: { n: number }) => { projections++; return { n: s.n } },
      encode: (s: { n: number }) => s,
      decode: (raw: unknown) => raw as { n: number },
    }
    const saved = {
      gameId: 'rt-test', saveVersion: 1, revision: 1, seed: 5, tick: 10, state: { n: 5 },
      pending: [{ tick: 11, seq: 0, type: 'old', args: null }],
    }
    const rt = createRuntime(manifest, game, 5, saved)
    rt.resume()
    const a = rt.sharedView(), b = rt.sharedView()
    expect(a).toBe(b)
    expect(projections).toBe(1)
    expect(rt.view()).not.toBe(a)
    // enqueueNext picks seq 1 because seq 0 was restored from saved.pending
    const cmd = rt.enqueueNext('new', { x: 1 })
    expect(cmd).toEqual({ tick: 11, seq: 1, type: 'new', args: { x: 1 } })
    const afterTicks: number[] = []
    rt.frame(0, undefined, 1, t => afterTicks.push(t))
    rt.frame(34, undefined, 1, t => afterTicks.push(t))
    expect(afterTicks).toEqual([11, 12])
    const c = rt.sharedView()
    expect(c).not.toBe(a)
    expect(c.n).toBe(9)
    rt.dispose()
  })

  it('input createBindings tolerates persisted override colliding with a newly added action', () => {
    const map = new Map<string, string>()
    const store = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => { map.set(k, v) },
      removeItem: (k: string) => { map.delete(k) },
    }
    // Player rebound 'use' to KeyH in an earlier version before 'heal' existed.
    map.set('bind-test:controls', JSON.stringify({ keys: { use: ['KeyH'] }, pad: {}, options: {} }))
    const b = createBindings({ id: 'bind-test', actions: ['use', 'heal'], store })
    expect(b.keys.KeyH).toBe('use')
    expect(b.keysOf('heal')).toEqual([])
    expect(() => b.set('use', 'pad', 1.5)).toThrow()
    expect(() => b.unset('nonexistent', 'keys', 'KeyE')).toThrow()
  })

  it('ui escapeHtml escapes special chars; mountScene skips RAF without renderFrame and honors active & disabled resume', () => {
    expect(escapeHtml(`<img src="x" onerror='a&b'>`)).toBe('&lt;img src=&quot;x&quot; onerror=&#39;a&amp;b&#39;&gt;')
    const dom = new JSDOM('<!doctype html><div id="o" hidden><button id="r">Resume</button></div><button id="p">Pause</button><div id="host"></div>')
    Object.defineProperty(dom.window.document, 'hidden', { value: false, configurable: true })
    const prevWin = globalThis.window, prevDoc = globalThis.document, prevRaf = globalThis.requestAnimationFrame, prevAC = globalThis.AbortController
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, AbortController: dom.window.AbortController })
    const rafSpy = vi.fn(() => 1)
    globalThis.requestAnimationFrame = rafSpy as unknown as typeof requestAnimationFrame
    try {
      let paused: 'user' | 'hidden' | 'scene' | 'blur' | 'restore' | null = null
      let active = false
      const rt = { get paused() { return paused }, pause(r: typeof paused) { paused = r }, resume() { paused = null }, dispose() {} }
      const p = dom.window.document.getElementById('p') as HTMLButtonElement
      const o = dom.window.document.getElementById('o') as HTMLElement
      const r = dom.window.document.getElementById('r') as HTMLButtonElement
      const scene = mountScene(rt, { pause: p, overlay: o, resume: r }, { release() {} }, { active: () => active })
      expect(rafSpy).not.toHaveBeenCalled()
      // Escape while inactive (e.g. Title screen) does NOT open Pause.
      dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { code: 'Escape' }))
      expect(paused).toBeNull()
      active = true
      dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { code: 'Escape' }))
      expect(paused).toBe('user')
      // Escape while Resume is disabled must NOT unpause.
      r.disabled = true
      dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { code: 'Escape' }))
      expect(paused).toBe('user')
      scene.dispose()

      // patch() preserves keyed elements cleanly with O(1) lookup.
      const host = dom.window.document.getElementById('host')!
      patch(host, '<span data-key="a">1</span><span data-key="b">2</span>')
      const nodeB = host.querySelector('[data-key="b"]')
      patch(host, '<span data-key="b">2</span><span data-key="a">1</span>')
      expect(host.firstElementChild).toBe(nodeB)
    } finally {
      Object.assign(globalThis, { window: prevWin, document: prevDoc, requestAnimationFrame: prevRaf, AbortController: prevAC })
    }
  })

  it('audioBus.dispose tolerates already-stopped sources, re-streams cleanly after unstream, and updates loop().playing', async () => {
    const prevAC = globalThis.AudioContext
    let closed = false
    let mediaSourcesCreated = 0
    class FakeAudioContext {
      state = 'running'
      currentTime = 0
      destination = {}
      resume = vi.fn(async () => {})
      suspend = vi.fn(async () => {})
      close = vi.fn(async () => { closed = true })
      createGain = () => ({ gain: { value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect(x: unknown) { return x }, disconnect: vi.fn() })
      createBufferSource = () => ({ buffer: null, loop: false, connect(x: unknown) { return x }, disconnect: vi.fn(), addEventListener() {}, start() {}, stop: vi.fn() })
      createMediaElementSource = () => { mediaSourcesCreated++; return { connect(x: unknown) { return x }, disconnect: vi.fn() } }
    }
    globalThis.AudioContext = FakeAudioContext as unknown as typeof AudioContext
    try {
      const bus = audioBus()
      await bus.unlock()
      bus.prepare('song', () => ({} as AudioBuffer))
      const handle = bus.loop('song')!
      expect(handle.playing).toBe(true)
      const src = {
        connect(x: unknown) { return x }, disconnect: vi.fn(), addEventListener() {}, start() {},
        stop() { throw new Error('InvalidStateError') },
      } as unknown as AudioScheduledSourceNode
      expect(bus.play(src)).toBe(true)
      const media = { paused: true, pause: vi.fn(), play: vi.fn(async () => {}) } as unknown as HTMLMediaElement
      expect(bus.stream(media)).toBe(true)
      expect(bus.unstream(media)).toBe(true)
      expect(bus.unstream(media)).toBe(false)
      // Re-streaming the same media element reuses its MediaElementAudioSourceNode without recreating it.
      expect(bus.stream(media)).toBe(true)
      expect(mediaSourcesCreated).toBe(1)
      await bus.dispose()
      expect(closed).toBe(true)
      expect(handle.playing).toBe(false)
    } finally {
      globalThis.AudioContext = prevAC
    }
  })

  it('inventory supports consume-by-key, countOf, and full-bag transactBatch swaps', () => {
    const rules: Rules = {
      capacity: 1,
      catalog: {
        herb: { name: 'Herb', stack: 5 },
        sword: { name: 'Sword', slots: ['hand'], sell: 10 },
        axe: { name: 'Axe', slots: ['hand'] },
      },
    }
    let s = emptyInventory(0, { sword: 0 })
    s = transact(rules, s, { type: 'grant', key: 'herb', count: 3 }).state
    expect(countOf(s, 'herb')).toBe(3)
    const spent = transact(rules, s, { type: 'consume', key: 'herb', count: 2 })
    expect(spent.ok).toBe(true)
    expect(countOf(spent.state, 'herb')).toBe(1)
    expect(transact(rules, spent.state, { type: 'consume', key: 'herb', count: 2 }).ok).toBe(false)

    // Full bag (capacity 1 holds herb): equip sword (grant -> vault -> withdraw+equip), then unequip+sell!
    let full = spent.state
    full = transact(rules, full, { type: 'grant', key: 'sword' }).state // overflows to vault because bag capacity=1
    const swordId = full.items.find(i => i.key === 'sword')!.id
    const equipFromVault = transactBatch(rules, full, [{ type: 'withdraw', id: swordId }, { type: 'equip', id: swordId, slot: 'hand' }])
    expect(equipFromVault.ok).toBe(true)
    expect(equipFromVault.state.items.find(i => i.id === swordId)?.slot).toBe('hand')
    const sellEquipped = transactBatch(rules, equipFromVault.state, [{ type: 'unequip', id: swordId }, { type: 'sell', id: swordId }])
    expect(sellEquipped.ok).toBe(true)
    expect(sellEquipped.state.cash).toBe(10)
  })

  it('progression skillTree enforces excludes and experiments consumes self-pairs', () => {
    const tree = skillTree([
      { id: 'fire', mods: [], excludes: ['ice'] },
      { id: 'ice', mods: [] },
    ])
    const s0 = { owner: 'hero', level: 1, earned: 2, taken: [] as string[] }
    const s1 = tree.learn(s0, 'fire')!
    expect(s1).not.toBeNull()
    expect(tree.learn(s1, 'ice')).toBeNull()
    expect(tree.available(s1)).toEqual([])
    expect(() => tree.points({ ...s0, taken: ['fire', 'ice'] })).toThrow('Invalid learned skill')
    expect(() => skillTree([
      { id: 'root', mods: [] },
      { id: 'mid', mods: [], requires: ['root'] },
      { id: 'bad', mods: [], requires: ['mid'], excludes: ['root'] },
    ])).toThrow('Skill excludes its own prerequisite')

    const exp = experiments([{ id: 'double-hit', first: 'hit', then: 'hit', within: 5, repeats: 2 }])
    let book = discoveryBook()
    book = exp.record(book, 'hit', 1)
    book = exp.record(book, 'hit', 2)
    expect(book.counts['double-hit']).toBe(1)
    book = exp.record(book, 'hit', 3)
    // Third hit starts a new pair rather than double-counting the consumed second hit.
    expect(book.counts['double-hit']).toBe(1)
    expect(book.unlocked).toEqual([])
  })

  it('missions.missionProgress uses meetsRequirement for lte/eq/missing metrics', () => {
    const lteMission = { id: 'cool', label: 'Keep heat low', reward: {}, goal: { kind: 'state' as const, requirement: { metric: 'heat', lte: 10 } } }
    expect(missionProgress(lteMission, { metrics: { heat: 50 } }, { claimedIds: [] }).status).toBe('in_progress')
    expect(missionProgress(lteMission, { metrics: { heat: 5 } }, { claimedIds: [] }).status).toBe('claimable')
    const eqMission = { id: 'exact', label: 'Exact level', reward: {}, goal: { kind: 'state' as const, requirement: { metric: 'level', eq: 5 } } }
    expect(missionProgress(eqMission, { metrics: { level: 6 } }, { claimedIds: [] }).status).toBe('in_progress')
    expect(missionProgress(eqMission, { metrics: { level: 5 } }, { claimedIds: [] }).status).toBe('claimable')
    const missingMetric = { id: 'zero', label: 'Zero', reward: {}, goal: { kind: 'state' as const, requirement: { metric: 'x', gte: 0 } } }
    expect(missionProgress(missingMetric, { metrics: {} }, { claimedIds: [] }).status).toBe('in_progress')
  })

  it('place-maps thingsIn returns cached mutation-proof copies and rts clear handles a === b', () => {
    const region = makeRegion({ seed: 5, era: 'west', size: 'small' })
    const door = region.doors.find(d => d.place)!
    const first = thingsIn(region, { door: door.id, level: 0 })
    const second = thingsIn(region, { door: door.id, level: 0 })
    expect(second).toEqual(first)
    expect(second).not.toBe(first)
    first.push({ id: 'mutated', kind: 'door', x: 0, y: 0 })
    expect(thingsIn(region, { door: door.id, level: 0 }).length).toBe(second.length)

    const land = { width: 20, height: 20 } as Parameters<typeof clear>[0]
    const code = new Uint8Array(land.width * land.height)
    expect(clear(land, code, 0, 10, 10, false)).toBe(true)
  })

  it('SDK CLI security guards reject traversal and malformed people quality suffixes', () => {
    expect(() => peopleFiles(join(repoRoot, 'sdk'), 'west', 'west-sheriff:high:extra')).toThrow()

    const dir = mkdtempSync(join(tmpdir(), 'xc-stamp-sec-'))
    try {
      mkdirSync(join(dir, 'game'))
      writeFileSync(join(dir, 'game', 'sw.js'),
        'const cache = self.registration.scope + "xcartridge/test/0000000000000000"\nconst files = ["../outside.txt"]\nconst hashes = {}\n')
      writeFileSync(join(dir, 'outside.txt'), 'secret')
      expect(() => stamp(join(dir, 'game'))).toThrow('Path escapes game folder')
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })
})
