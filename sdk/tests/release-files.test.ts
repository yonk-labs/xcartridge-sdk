import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
import { expect, test } from 'vitest'

type ModuleSpec = { seeds?: string[]; dependencies?: string[]; seedExports?: Record<string, string> }

// `seeds` in release.json is what ships. Every reachable package file must either be listed in
// this module's `seeds` or exported via `seedExports` on one of its declared `dependencies`.
test('release.json lists every package file a module needs (locally or via declared dependency seedExports)', () => {
  const { modules } = JSON.parse(readFileSync('sdk/release.json', 'utf8')) as { modules: Record<string, ModuleSpec> }
  const missing: string[] = []
  for (const [name, { seeds = [], dependencies = [] }] of Object.entries(modules)) {
    const owned = new Set(seeds)
    const depProvided = new Set(dependencies.flatMap(dep => Object.values(modules[dep]?.seedExports ?? {})))
    const seen = new Set<string>(), queue = [`sdk/${name}/index.ts`]
    while (queue.length) {
      const file = queue.pop()!
      if (seen.has(file) || !existsSync(file)) continue
      seen.add(file)
      // Another SDK module ships its own files.
      if (file.startsWith('sdk/') && !file.startsWith(`sdk/${name}/`)) continue
      // A seed provided by a declared dependency stops traversal at the ownership boundary.
      if (file.startsWith('packages/')) {
        const seed = file.slice(9, -3)
        if (!owned.has(seed) && depProvided.has(seed)) continue
      }
      for (const m of readFileSync(file, 'utf8').matchAll(/from\s+['"](\.[^'"]+)\.js['"]/g)) {
        queue.push(normalize(join(dirname(file), m[1])) + '.ts')
      }
    }
    for (const f of seen) {
      if (!f.startsWith('packages/')) continue
      const seed = f.slice(9, -3)
      if (!owned.has(seed) && !depProvided.has(seed)) missing.push(`${name}: ${seed}`)
    }
  }
  expect(missing).toEqual([])
})
