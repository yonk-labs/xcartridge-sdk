// @vitest-environment jsdom
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { IDBFactory } from 'fake-indexeddb'
import { expect, test, vi } from 'vitest'
import { stamp } from '../cli/stamp.js'
import { controlsScreen, createBindings } from '../input/index.js'
import { offlineButton } from '../release/index.js'
import { createSaveSession, exportSave, openSlot } from '../storage/index.js'
import { makeRegion, placeAt } from '../places/index.js'
import { tmpTestDir } from './tmp-test-dir.js'

const deepFreeze = <T>(v: T): T => { if (v && typeof v === 'object' && !ArrayBuffer.isView(v) && !Object.isFrozen(v)) { Object.freeze(v); Object.values(v).forEach(deepFreeze) } return v }
const snap = (revision: number, state: unknown, saveVersion = 1) => ({ gameId: 'demo-game', saveVersion, revision, seed: 1, tick: revision, state })
const old = async () => { const idb = new IDBFactory(), slot = await openSlot('demo-game', 'main', idb, { keep: 3, every: 1 }); for (let i = 1; i <= 5; i++) await slot.commit(snap(i, { v: 1, gold: i * 100 }), i - 1); slot.close(); return idb }
const upgrade = (s: ReturnType<typeof snap>, to: number) => ({ ...s, saveVersion: to, state: { ...(s.state as object), v: to } })
const next = { gameId: 'demo-game', saveVersion: 2, keep: 3, every: 1, usable: (s: { state: unknown }) => (s.state as { v: number }).v === 2, upgrade } as const
/** Puts a record in the store as it is, past all checks. */
const put = (idb: IDBFactory, value: unknown) => new Promise<void>((ok, no) => { const r = idb.open('xcartridge/demo-game'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('saves', 'readwrite'); t.objectStore('saves').put(value, ['main', 'current']); t.oncomplete = () => { r.result.close(); ok() } } })

test('a save from an older build opens upgraded, and is stored only with the next save', async () => {
  const idb = await old(), s = await createSaveSession({ ...next, factory: idb })
  expect([s.status, s.revision, s.snapshot?.state]).toEqual(['loaded', 5, { v: 2, gold: 500 }])
  expect((await s.slot!.load())?.state, 'not touched yet').toEqual({ v: 1, gold: 500 })
  expect(await s.save(r => snap(r, { v: 2, gold: 501 }, 2))).toBe(true); s.close()
})
test('a damaged save comes back from an older checkpoint that can be upgraded', async () => {
  const idb = await old(); await put(idb, { ...snap(6, {}), tick: -1 })
  const s = await createSaveSession({ ...next, factory: idb })
  expect([s.status, (s.snapshot?.state as { v: number } | undefined)?.v]).toEqual(['repaired', 2])
  expect(await s.save(r => snap(r, { v: 2, gold: 9 }, 2))).toBe(true); s.close()
})
test('one failed read does not make a good save look broken', async () => {
  const idb = await old(), open = idb.open.bind(idb); let first = true
  idb.open = ((...a: Parameters<typeof open>) => { const r = open(...a); r.addEventListener('success', () => { const db = r.result, make = db.transaction.bind(db); db.transaction = ((...b: Parameters<typeof make>) => { const t = make(...b); if (first) { first = false; queueMicrotask(() => { try { t.abort() } catch { /* done */ } }) } return t }) as typeof make }); return r }) as typeof open
  const s = await createSaveSession({ gameId: 'demo-game', saveVersion: 1, factory: idb })
  expect([first, s.status, (s.snapshot?.state as { gold: number } | undefined)?.gold]).toEqual([false, 'loaded', 500]); s.close()
})
test('a refused save is not called saved', async () => {
  const s = await createSaveSession({ gameId: 'demo-game', saveVersion: 1, factory: await old(), usable: () => false })
  expect([s.status, await s.save(r => snap(r, {})), await s.flush()]).toEqual(['invalid', false, false]); s.close()
})
test('a save with an empty property can still be exported', async () => {
  const slot = await openSlot('demo-game', 'main', new IDBFactory()); await slot.commit(snap(1, { hp: 3, weapon: undefined }), 0)
  expect(JSON.parse((await exportSave(slot))!).state).toEqual({ hp: 3 }); slot.close()
})

test('new art on the server does not close a door on the old build', async () => {
  const worker = readFileSync('sdk/examples/sw.js', 'utf8').replace('__CACHE__', "'city/1'").replace('__FILES__', '["art/shop.glb"]').replace('const staged = false', 'const staged = true').replace('const hashes = {}', "const hashes = {'art/shop.glb':'sha256-old'}")
  let handler!: (e: unknown) => void; const kept: string[] = []
  new Function('self', 'caches', 'fetch', worker)({ registration: { scope: 'https://example.com/' }, addEventListener(type: string, fn: typeof handler) { if (type === 'fetch') handler = fn } },
    { open: async () => ({ match: async () => undefined, put: async (path: string) => { kept.push(path) } }) },
    async (request: Request) => { if (request.integrity) throw TypeError('Failed to fetch'); return new Response('new art') })
  let answer!: Promise<Response>; handler({ request: new Request('https://example.com/art/shop.glb'), respondWith(p: typeof answer) { answer = p } })
  expect(await (await answer).text()).toBe('new art'); expect(kept, 'art of another build is not kept').toEqual([])
})
test('a hard reload does not wait for a worker that never takes control', async () => {
  vi.useFakeTimers()
  try {
    const installing = Object.assign(new EventTarget(), { state: 'installing' })
    for (const [name, found, most] of [['hard reload', { active: {} }, 400], ['worker that cannot install', { installing }, 400]] as const) {
      vi.stubGlobal('navigator', { serviceWorker: Object.assign(new EventTarget(), { controller: null, getRegistration: async () => found }) })
      let over = false; void offlineButton(document.createElement('button')).then(() => { over = true })
      await vi.advanceTimersByTimeAsync(100); if ('installing' in found) { installing.state = 'redundant'; installing.dispatchEvent(new Event('statechange')) }
      await vi.advanceTimersByTimeAsync(most); expect(over, name).toBe(true)
    }
  } finally { vi.useRealTimers(); vi.unstubAllGlobals() }
})

test('a refused ninth key takes nothing away, and the right button can be bound without its menu', () => {
  const c = createBindings({ id: 'g', actions: ['jump', 'use'], store: null }), before = [...c.keysOf('use')]
  for (const k of 'KeyP KeyO KeyI KeyU KeyY KeyT KeyL KeyK'.split(' ').slice(0, 8 - c.keysOf('jump').length)) c.set('jump', 'keys', k)
  expect(() => c.set('jump', 'keys', before[0])).toThrow('more than 8'); c.adjust({ speed: 1.3 }); expect(c.keysOf('use')).toEqual(before)
  const d = createBindings({ id: 'h', actions: ['jump', 'use'], store: null }), host = document.createElement('div'); document.body.append(host); const s = controlsScreen(host, d); host.querySelector<HTMLButtonElement>('[data-of^="jump keys"]')!.click()
  const fire = (type: string) => { const e = new MouseEvent(type, { bubbles: true, cancelable: true, button: 2 }); if (type.startsWith('pointer')) Object.defineProperty(e, 'pointerType', { value: 'mouse' }); host.dispatchEvent(e); return e.defaultPrevented }
  expect(['pointerdown', 'mousedown', 'pointerup', 'auxclick', 'contextmenu'].map(fire).at(-1), 'the menu of the browser stays shut').toBe(true); expect(d.keys.Mouse2).toBe('jump'); s.close()
})

test('a town that a game has frozen still opens its doors', () => {
  const plain = makeRegion({ seed: 3, setting: 'town' }), frozen = deepFreeze(makeRegion({ seed: 3, setting: 'town' })), door = plain.doors.find(d => d.place)!
  expect(placeAt(frozen, door.id).tiles).toEqual(placeAt(plain, door.id).tiles); expect(placeAt(frozen, door.id), 'the same room again').toBe(placeAt(frozen, door.id))
})
test('art may be a link to a shared folder, a page may not', () => {
  const dir = tmpTestDir('xc-link-'), game = join(dir, 'game'); mkdirSync(game); writeFileSync(join(dir, 'shared.css'), 'a{}'); writeFileSync(join(dir, 'page.html'), '<head></head>')
  const write = (file: string) => writeFileSync(join(game, 'sw.js'), `const cache = self.registration.scope + "xcartridge/test/0000000000000000"\nconst files = ["${file}"]\nconst hashes = {}\n`)
  symlinkSync(join(dir, 'shared.css'), join(game, 'style.css')); write('style.css'); expect(stamp(game).build).toMatch(/^[0-9a-f]{16}$/)
  symlinkSync(join(dir, 'page.html'), join(game, 'page.html')); write('page.html'); expect(() => stamp(game)).toThrow('escapes')
})

test('the TypeScript sample asks for the version in release.json', () => {
  const { version } = JSON.parse(readFileSync('sdk/release.json', 'utf8')), dir = 'sdk/samples/typescript-game/'
  if (version.endsWith('-dev')) return // not published, so the sample still names the last release
  const pkg = JSON.parse(readFileSync(dir + 'package.json', 'utf8')), asks = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).filter(([name]) => name.startsWith('@xcartridge/'))
  expect(asks.length).toBeGreaterThan(3); expect(asks.filter(([, v]) => v !== version)).toEqual([]); expect(readFileSync(dir + 'README.md', 'utf8')).toContain('V=' + version)
})
