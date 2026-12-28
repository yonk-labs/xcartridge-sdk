import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
import { expect, test } from 'vitest'

// `seeds` in release.json is what ships. A package file a module needs but does not list is missing from the release.
test('release.json lists every package file a module needs', () => {
  const { modules } = JSON.parse(readFileSync('sdk/release.json', 'utf8')) as { modules: Record<string, { seeds?: string[] }> }
  const missing: string[] = []
  for (const [name, { seeds = [] }] of Object.entries(modules)) {
    const seen = new Set<string>(), queue = [`sdk/${name}/index.ts`]
    while (queue.length) {
      const file = queue.pop()!
      if (seen.has(file) || !existsSync(file)) continue
      seen.add(file)
      // Another module ships its own files.
      if (file.startsWith('sdk/') && !file.startsWith(`sdk/${name}/`)) continue
      for (const m of readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)\.js'/g)) queue.push(normalize(join(dirname(file), m[1])) + '.ts')
    }
    for (const f of seen) if (f.startsWith('packages/') && !seeds.includes(f.slice(9, -3))) missing.push(`${name}: ${f.slice(9, -3)}`)
  }
  expect(missing).toEqual([])
})
