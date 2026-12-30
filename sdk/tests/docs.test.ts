// Every js, mjs and ts block in the guides runs here, exactly as printed.
//   console.log(x) // => value     the printed value must match
//   an ```html block just before   becomes the page body for the next block
//   ```js no-run                   skipped: only for shell-like fragments
import { buildSync } from 'esbuild'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { tmpTestDir } from './tmp-test-dir.js'

const root = process.cwd(), docs = 'sdk/docs'
const pages = [...readdirSync(docs).filter(f => f.endsWith('.md')).map(f => join(docs, f)), 'sdk/README.md', 'sdk/public/README.md', 'README.md']
  .filter((f, i, all) => existsSync(f) && all.indexOf(f) === i)
const alias = Object.fromEntries(Object.keys(JSON.parse(readFileSync('sdk/release.json', 'utf8')).modules)
  .map(name => ['@xcartridge/' + name, resolve('sdk', name, 'index.ts')]))
const setup = (html: string) => `import 'fake-indexeddb/auto'
import { JSDOM } from 'jsdom'
const { window: page } = new JSDOM(${JSON.stringify('<!doctype html><body>' + html)}, { url: 'http://localhost/', pretendToBeVisual: true })
for (const key of ['document','Element','HTMLElement','Event','KeyboardEvent','MouseEvent','AbortController','AbortSignal','requestAnimationFrame','cancelAnimationFrame','location','localStorage'])
  Object.defineProperty(globalThis, key, { value: typeof page[key] === 'function' && /^[a-z]/.test(key) ? page[key].bind(page) : page[key], configurable: true, writable: true })
globalThis.window = page
`

for (const page of pages) {
  const text = readFileSync(page, 'utf8')
  let html = '', n = 0
  for (const [, info, code] of text.matchAll(/^```([^\n]*)\n([\s\S]*?)^```$/gm)) {
    const [lang, flag] = info.trim().split(/\s+/)
    if (lang === 'html') { html = code; continue }
    if (!['js', 'mjs', 'ts'].includes(lang) || flag === 'no-run') continue
    const id = ++n, body = html
    html = ''
    test(`${page} example ${id}`, () => {
      const dir = tmpTestDir('sdk-docs-'), file = join(dir, 'example.mjs')
      writeFileSync(join(dir, 'in.ts'), code)
      buildSync({ entryPoints: [join(dir, 'in.ts')], bundle: true, format: 'esm', platform: 'node', target: 'es2022', alias, outfile: file, logLevel: 'silent' })
      const printed = execFileSync(process.execPath, ['--input-type=module', '-e', setup(body) + `await import(${JSON.stringify(file)}); process.exit(0)`],
        { cwd: root, encoding: 'utf8', timeout: 15000 }).trim()
      const wanted = [...code.matchAll(/\/\/ => (.*)$/gm)].map(m => m[1].trim())
      if (wanted.length) expect(printed.split('\n').map(s => s.trim())).toEqual(wanted)
    }, 20000)
  }
}

test('every relative link in the docs points at a real file and heading', () => {
  const slug = (s: string) => s.toLowerCase().replace(/[`*]/g, '').replace(/[^\w\- ]/g, '').trim().replace(/ /g, '-')
  // The public README is written for the root of the published repository.
  const bases = (page: string) => page === 'sdk/public/README.md' ? ['.', 'sdk/public'] : [dirname(page)]
  const broken: string[] = []
  for (const page of pages.filter(p => p !== 'README.md' || !existsSync('sdk/public'))) {
    const text = readFileSync(page, 'utf8').replace(/^```[\s\S]*?^```$/gm, '')
    for (const [, link] of text.matchAll(/\]\((?!https?:|mailto:)([^)\s]+)\)/g)) {
      const [path, hash] = link.split('#')
      const file = path ? bases(page).map(b => join(b, path)).find(existsSync) : page
      if (!file) broken.push(page + ' -> ' + link)
      else if (hash && file.endsWith('.md') && ![...readFileSync(file, 'utf8').matchAll(/^#+ (.*)$/gm)].some(m => slug(m[1]) === hash)) broken.push(page + ' -> ' + link)
    }
  }
  expect(broken).toEqual([])
})

test('the walk through the kit names every module, and only real ones', () => {
  const modules = Object.keys(JSON.parse(readFileSync('sdk/release.json', 'utf8')).modules)
  const rows = readFileSync(join(docs, 'components.md'), 'utf8').split('\n').filter(l => l.startsWith('| ') && l.includes('`')).join('\n')
  const named = new Set([...rows.matchAll(/`([a-z0-9-]+)`/g)].map(m => m[1]))
  expect([...named].sort()).toEqual(modules.sort())
})
