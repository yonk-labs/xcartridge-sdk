import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test } from 'vitest'
import { sdkAudit } from '../cli/audit.js'
import { sdkCommand } from '../cli/main.js'
import { tmpTestDir } from './tmp-test-dir.js'

const root = process.cwd()
const html = '<script type="module" src="./src/main.ts"></script>'
const manifest = JSON.stringify({ id: 'demo', version: '0.1.0', saveVersion: 1, profile: 'action', scheduler: 'fixed',
  tickHz: 30, renderer: 'canvas2d', offline: true, budgets: { initialJsKB: 200, firstPlayableKB: 3000, maxDpr: 2 } })
function game(files: Record<string, string>) {
  const dir = tmpTestDir('xc-audit-')
  for (const [name, text] of Object.entries({ 'index.html': html, 'game.manifest.json': manifest, ...files })) {
    mkdirSync(dirname(join(dir, name)), { recursive: true })
    writeFileSync(join(dir, name), text)
  }
  return dir
}
const audit = (dir: string) => sdkCommand(['audit', dir], root)
const status = (dir: string) => Object.fromEntries(audit(dir).capabilities.map((c: { name: string; status: string }) => [c.name, c.status]))

const ownEngine = `import { runtime } from './kit.mjs'
const rng = runtime.makeRng(1)
const db = indexedDB.open('saves', 1)
const ctx = new AudioContext()
requestAnimationFrame(function loop() { rng(); requestAnimationFrame(loop) })`

test('a valid manifest plus a borrowed RNG passes check but fails the audit', () => {
  const dir = game({ 'src/main.ts': ownEngine })
  sdkCommand(['bundle', join(dir, 'src/kit.mjs'), 'runtime.makeRng'], root)
  expect(sdkCommand(['check', join(dir, 'game.manifest.json')], root).id).toBe('demo')
  const report = audit(dir)
  expect(report.conforms).toBe(false)
  expect(report.failures).toEqual(['runtime', 'storage', 'audio'])
  expect(report.capabilities.find((c: { name: string }) => c.name === 'storage').rawApi).toEqual(['src/main.ts:3'])
})

test('typed package imports count only when called from code the page loads', () => {
  const wired = `import { createRuntime } from '@xcartridge/runtime'
import { openSlot, type SaveSlot } from '@xcartridge/storage'
const slot: SaveSlot = await openSlot<unknown>('demo')
const loop = createRuntime({} as never, {} as never)
requestAnimationFrame(() => loop)`
  expect(status(game({ 'src/main.ts': wired }))).toMatchObject({ runtime: 'integrated', storage: 'integrated', audio: 'unused' })
  // The same wiring in a file nothing imports is decoration.
  const dead = game({ 'src/main.ts': 'requestAnimationFrame(() => {})', 'src/unused.ts': wired })
  expect(status(dead)).toMatchObject({ runtime: 'hand-rolled', storage: 'unused' })
  // So is an import that is never called, or one that lives in a comment.
  const idle = game({ 'src/main.ts': "import { createRuntime } from '@xcartridge/runtime'\n// createRuntime()\nrequestAnimationFrame(() => {})" })
  expect(status(idle).runtime).toBe('hand-rolled')
})

test('documented exceptions waive one capability and need a real reason', () => {
  const dir = game({ 'src/main.ts': "indexedDB.open('live-saves', 1)" })
  expect(audit(dir).conforms).toBe(false)
  const file = join(dir, 'sdk-exceptions.json')
  writeFileSync(file, JSON.stringify({ storage: 'Live saves use this database. Migration is planned for 1.0.' }))
  expect(audit(dir)).toMatchObject({ conforms: true, failures: [] })
  writeFileSync(file, JSON.stringify({ storage: 'n/a' }))
  expect(() => audit(dir)).toThrow(/reason/)
  writeFileSync(file, JSON.stringify({ everything: 'We would like to skip the whole audit.' }))
  expect(() => audit(dir)).toThrow(/everything/)
})

test('reports stale SDK versions and service workers that clear other games', () => {
  const dir = game({
    'src/main.ts': "import { runtime } from './kit.mjs'\nruntime.createRuntime({}, {})",
    'src/kit.mjs': '// Xcartridge SDK 2.0.0-alpha.8 · runtime\nexport const runtime = {}\nindexedDB.open("x")',
    'sw.js': 'caches.keys().then(ks => ks.filter(k => k !== NAME).map(k => caches.delete(k)))',
  })
  const report = audit(dir)
  expect(report.conforms).toBe(true) // the bundle's own internals are never blamed on the game
  expect(report.sdkVersions).toEqual(['2.0.0-alpha.8'])
  expect(report.review.join('\n')).toMatch(/alpha\.8[\s\S]*sw\.js:1/)
  writeFileSync(join(dir, 'sw.js'), "caches.keys().then(ks => ks.filter(k => k.startsWith('demo/')).map(k => caches.delete(k)))")
  expect(audit(dir).review.join('\n')).not.toContain('sw.js')
})

test('a 0.x package that shares a module name is not the SDK', () => {
  const dir = game({ 'package.json': '{"dependencies":{"@xcartridge/match3":"0.1.0"}}', 'src/main.ts': 'play()' })
  expect(audit(dir).sdkVersions).toEqual([])
})

test('says so when the page loads a build instead of the source', () => {
  const dir = game({ 'index.html': '<script type="module" src="app.js"></script>', 'app.js': 'requestAnimationFrame(() => {})',
    'game.js': "import { createRuntime } from '@xcartridge/runtime'\ncreateRuntime()" })
  expect(audit(dir).review.join()).toContain('game.js imports the SDK, but index.html does not load it')
})

test('refuses to pass a game it could not read', () => {
  expect(() => audit(game({ 'index.html': '<p>empty</p>' }))).toThrow(/source/)
})

test('every starter conforms out of the box and carries its agent instructions', () => {
  const parent = tmpTestDir('xc-audit-starters-')
  const starters = sdkCommand(['starters'], root)
  for (const name of Object.keys(starters)) {
    const dir = join(parent, name)
    sdkCommand(['new', starters[name].id, dir, '--starter', name], root)
    const report = audit(dir)
    expect(report.failures, name).toEqual([])
    expect(report.review, name).toEqual([])
    expect(report.capabilities.find((c: { name: string }) => c.name === 'storage').status, name).toBe('integrated')
    expect(readFileSync(join(dir, 'AGENTS.md'), 'utf8')).toMatch(/^  `node ".*sdk\/cli\/bin\.mjs" audit \.`$/m)
    expect(readFileSync(join(dir, 'CLAUDE.md'), 'utf8')).toContain('@AGENTS.md')
    expect(readFileSync(join(dir, 'sw.js'), 'utf8')).not.toContain('AGENTS.md')
  }
}, 120000)

test('recognises a former SDK name only when told about it', () => {
  const dir = game({
    'package.json': '{"dependencies":{"@oldname/storage":"2.0.0-alpha.9"}}',
    'src/main.ts': "import { openSlot } from '@oldname/storage'\nopenSlot('demo')",
  })
  const storage = (r: ReturnType<typeof sdkAudit>) => r.capabilities.find(c => c.name === 'storage')!.status
  expect(storage(sdkAudit(dir, join(root, 'sdk')))).toBe('unused')
  const known = sdkAudit(dir, join(root, 'sdk'), ['oldname'])
  expect(storage(known)).toBe('integrated')
  expect(known.sdkVersions).toEqual(['2.0.0-alpha.9'])
})

test('a game that keeps its page in ui/ is judged on the source, not on its build', () => {
  const dir = game({
    'ui/index.html': '<script type="module" src="./game.js"></script>',
    'ui/main.ts': "import { createRuntime } from '@xcartridge/runtime'\ncreateRuntime({}, {})",
    'ui/game.js': 'indexedDB.open("x")',
    'ui/check.cjs': 'navigator.getGamepads()',
  })
  rmSync(join(dir, 'index.html'), { force: true })
  const report = audit(dir)
  expect(report.review.join('\n')).not.toContain('No page entry')
  expect(report.capabilities.flatMap((c: { rawApi: string[] }) => c.rawApi)).toEqual([])
})

test('the shooter controls and the key bindings count as input', () => {
  for (const name of ['createBindings', 'shooterControls']) {
    const dir = game({ 'src/main.ts': `import { ${name} } from '@xcartridge/input'\n${name}({})` })
    expect(status(dir).input, name).toBe('integrated')
  }
})
