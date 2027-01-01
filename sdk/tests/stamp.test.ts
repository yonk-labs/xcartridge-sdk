import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { tmpTestDir } from './tmp-test-dir.js'

const root = process.cwd()
function game() {
  const dir = join(tmpTestDir('xc-stamp-'), 'game')
  sdkCommand(['new', 'my-game', dir], root)
  return { dir, read: (f: string) => readFileSync(join(dir, f), 'utf8'), write: (f: string, s: string) => writeFileSync(join(dir, f), s), stamp: () => sdkCommand(['stamp', dir], root) }
}

/** Runs the worker's install step against a host that serves `serve(path)`. */
async function install(worker: string, serve: (path: string) => string) {
  const stored = new Map<string, string>()
  let done: Promise<unknown> = Promise.resolve()
  const self = { registration: { scope: 'https://example.com/' }, addEventListener: (type: string, f: (e: unknown) => void) => {
    if (type === 'install') f({ waitUntil: (p: Promise<unknown>) => { done = p } }) } }
  const fetch = async (request: Request) => {
    const body = serve(request.url.slice('https://example.com/'.length))
    // What a browser does with Request.integrity.
    if (request.integrity && request.integrity !== 'sha256-' + createHash('sha256').update(body).digest('base64')) throw TypeError('Failed to fetch')
    return new Response(body)
  }
  new Function('self', 'caches', 'fetch', worker)(self, { has: async () => false, delete: async () => true, open: async () => ({ put: async (path: string, page: Response) => { stored.set(path, await page.text()) } }) }, fetch)
  await done
  return stored
}

test('stamp gives edited files a new build, and running it twice changes nothing', () => {
  const { dir, read, write, stamp } = game()
  const first = stamp()
  expect(read('sw.js')).toContain(`"xcartridge/my-game/${first.build}"`)
  const files = ['sw.js', 'index.html'].map(read)
  expect(stamp().build).toBe(first.build)
  expect(['sw.js', 'index.html'].map(read)).toEqual(files)
  write('game.js', read('game.js') + '\n// edit')
  expect(stamp().build).not.toBe(first.build)
  expect(read('index.html').match(/name="build"/g)).toHaveLength(1)
  mkdirSync(join(dir, 'art')); write('art/ship.png', 'x')
  expect(stamp().notOffline).toEqual(['art/ship.png'])
})

test('stamping twice changes nothing when the page is indented', () => {
  const { read, write, stamp } = game()
  write('index.html', read('index.html').replace('</head>', '\n  </head>'))
  const first = stamp(), page = read('index.html')
  expect(stamp().build).toBe(first.build)
  expect(read('index.html')).toBe(page)
})

test('a deploy that mixes old and new files is never saved, and host tags in a page are fine', async () => {
  const { read, write, stamp } = game()
  const page = (path: string) => read(path === '' ? 'index.html' : path)
  // Before the first stamp nothing is checked, so an edited game still works offline.
  write('game.js', read('game.js') + '\n// edit')
  expect((await install(read('sw.js'), page)).size).toBeGreaterThan(5)
  stamp()
  const old = { page: read('index.html'), code: read('game.js') }
  write('game.js', old.code + '\n// next')
  stamp()
  const worker = read('sw.js')
  await expect(install(worker, p => p === 'game.js' ? old.code : page(p))).rejects.toThrow('Failed to fetch')
  await expect(install(worker, p => p === '' ? old.page : page(p))).rejects.toThrow('./ is from another build')
  const tagged = await install(worker, p => page(p).replace('</body>', '<script></script></body>'))
  expect(tagged.get('./')).toContain('<script></script></body>')
  expect(tagged.get('game.js')).toContain('// next')
})

test('stamp explains what it cannot do and leaves the files alone', () => {
  const { read, write, stamp } = game()
  const worker = read('sw.js')
  write('sw.js', worker.replace('"game.js"', '"gone.js"'))
  expect(stamp).toThrow(/missing: gone.js/)
  write('sw.js', worker.replace('const hashes = {}\n', ''))
  expect(stamp).toThrow(/Copy sw.js from a new game/)
  expect(read('index.html')).not.toContain('name="build"')
})
