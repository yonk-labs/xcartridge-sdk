import { describe, it, test, expect } from 'vitest'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { reachableFiles, stripComments } from '../cli/import-graph.js'
import { tmpTestDir } from './tmp-test-dir.js'

const tmp = () => tmpTestDir('xc-import-graph-')

function write(root: string, file: string, contents: string): void {
  const path = join(root, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, contents)
}

test('follows a real relative import from the entry file', () => {
  const root = tmp()
  write(root, 'core/core.ts', `import { x } from '../packages/worldgen/src/index.js'\n`)
  write(root, 'packages/worldgen/src/index.ts', `export const x = 1\n`)

  const { reachable } = reachableFiles(root, 'core/core.ts')

  expect(reachable.has('core/core.ts')).toBe(true)
  expect(reachable.has('packages/worldgen/src/index.ts')).toBe(true)
})

test('does not mark unimported files as reachable', () => {
  const root = tmp()
  write(root, 'core/core.ts', `import { contract } from './contract.js'\n`)
  write(root, 'core/contract.ts', `export const contract = {}\n`)
  write(root, 'packages/worldgen/src/index.ts', `export const x = 1\n`)

  const { reachable } = reachableFiles(root, 'core/core.ts')

  expect(reachable.has('core/core.ts')).toBe(true)
  expect(reachable.has('core/contract.ts')).toBe(true)
  expect(reachable.has('packages/worldgen/src/index.ts')).toBe(false)
})

test('follows re-exports and transitive imports (multi-hop)', () => {
  const root = tmp()
  write(root, 'core/core.ts', `export * from '../packages/strategy-core/src/index.js'\n`)
  write(root, 'packages/strategy-core/src/index.ts', `export { fog } from './fog.js'\n`)
  write(root, 'packages/strategy-core/src/fog.ts', `export const fog = 1\n`)

  const { reachable } = reachableFiles(root, 'core/core.ts')

  expect(reachable.has('packages/strategy-core/src/index.ts')).toBe(true)
  expect(reachable.has('packages/strategy-core/src/fog.ts')).toBe(true)
})

test('block-commented imports do not create reachability', () => {
  const root = tmp()
  write(
    root,
    'core/core.ts',
    `/* import { x } from '../packages/worldgen/src/index.js' */\nexport const noop = 1\n`,
  )
  write(root, 'packages/worldgen/src/index.ts', `export const x = 1\n`)

  const { reachable } = reachableFiles(root, 'core/core.ts')

  expect(reachable.has('packages/worldgen/src/index.ts')).toBe(false)
})

test('line-commented imports do not create reachability', () => {
  const root = tmp()
  write(
    root,
    'core/core.ts',
    `// import { x } from '../packages/worldgen/src/index.js'\nexport const noop = 1\n`,
  )
  write(root, 'packages/worldgen/src/index.ts', `export const x = 1\n`)

  const { reachable } = reachableFiles(root, 'core/core.ts')

  expect(reachable.has('packages/worldgen/src/index.ts')).toBe(false)
})

test('index-barrel resolution: extensionless directory specifier resolves to index.ts', () => {
  const root = tmp()
  write(root, 'core/core.ts', `import { fog } from '../packages/strategy-core'\n`)
  write(root, 'packages/strategy-core/index.ts', `export const fog = 1\n`)

  const { reachable } = reachableFiles(root, 'core/core.ts')

  expect(reachable.has('packages/strategy-core/index.ts')).toBe(true)
})

test('unresolvable relative specifiers are tolerated, not thrown, and counted', () => {
  const root = tmp()
  write(root, 'core/core.ts', `import { x } from './does-not-exist.js'\n`)

  const { reachable, unresolvedCount } = reachableFiles(root, 'core/core.ts')

  expect(reachable.has('core/core.ts')).toBe(true)
  expect(unresolvedCount).toBeGreaterThan(0)
})

test('bare package specifiers are skipped without attempting resolution', () => {
  const root = tmp()
  write(root, 'core/core.ts', `import { describe } from 'vitest'\nexport const noop = 1\n`)

  const { reachable, unresolvedCount } = reachableFiles(root, 'core/core.ts')

  expect(reachable.has('core/core.ts')).toBe(true)
  expect(unresolvedCount).toBe(0)
})

test('missing entry file does not throw and yields an empty reachable set', () => {
  const root = tmp()
  mkdirSync(root, { recursive: true })

  expect(() => reachableFiles(root, 'core/core.ts')).not.toThrow()
  const { reachable } = reachableFiles(root, 'core/core.ts')
  expect(reachable.size).toBe(0)
})

describe('stripComments: one pass, strings before comments', () => {
  it('a glob in a LINE comment does not open a block comment that swallows imports', () => {
    const src = "// data lives in core/data/ops/*.json\nimport { a } from './a.js'\n/** doc */\nexport const x = 1\n"
    expect(stripComments(src)).toContain("import { a } from './a.js'")
  })
  it('keeps // and /* inside strings, drops real comments', () => {
    const src = "const u = 'https://x.y/*z'\n/* gone */ const k = \"a//b\" // gone too\n"
    const out = stripComments(src)
    expect(out).toContain("'https://x.y/*z'")
    expect(out).toContain('"a//b"')
    expect(out).not.toContain('gone')
  })
})
