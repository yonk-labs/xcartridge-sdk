import {execFileSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
import { test, expect } from 'vitest'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { sdkCommand } from '../cli/main.js'
import { tmpTestDir } from './tmp-test-dir.js'

test('starter creates a standalone, budgeted bundle and refuses to overwrite it', () => {
  const root = process.cwd()
  const dir = join(tmpTestDir('xc-starter-'),'game')
  const bundle = sdkCommand(['new','local-game',dir],root)
  expect(bundle.playableBytes).toBeLessThan(1_500_000)
  expect(bundle.jsBytes).toBeLessThan(350000)
  expect(sdkCommand(['check',join(dir,'game.manifest.json')],root).id).toEqual('local-game')
  expect(readFileSync(join(dir,'sw.js'),'utf8')).toContain(bundle.build)
  expect(()=>sdkCommand(['new','local-game',dir],root)).toThrow(/exists/)
  expect(()=>sdkCommand(['new','../invalid',dir+'-2'],root)).toThrow(/Invalid game id/)
  const report = join(dir,'runs.json')
  writeFileSync(report,'[]')
  expect(sdkCommand(['gate',report,'local-game',bundle.build],root).metricGate).toBe(false)
})

// It writes every sample with all its art, about 200 MB.
test('SDK starters expose named profiles and independent offline scenes',{timeout:60_000},()=>{
  const root=process.cwd(), parent=tmpTestDir('xc-genre-')
  const list=sdkCommand(['starters'],root)
  for(const name of Object.keys(list).filter(k=>k!=='tidepool')){
    const dir=join(parent,name)
    const bundle=sdkCommand(['new',list[name].id,dir,'--starter',name],root)
    const manifest=sdkCommand(['check',join(dir,'game.manifest.json')],root)
    expect(manifest.scheduler).toBe(list[name].scheduler)
    expect(bundle.starter).toBe(name)
    expect(bundle.files).toContain('sdk.js')
    // Offline play needs every file the game loads, pictures included.
    const worker=readFileSync(join(dir,'sw.js'),'utf8')
    for(const file of bundle.files.filter((f:string)=>!['sw.js','AGENTS.md','CLAUDE.md'].includes(f)))expect(worker).toContain(JSON.stringify(file))
  }
  expect(()=>sdkCommand(['new','test','--starter','missing'],root)).toThrow(/Choose/)
  expect(()=>sdkCommand(['new','test','--rpg','--puzzle'],root)).toThrow()
})

test('existing game bundles just the selected exports with no starter, and never overwrites',()=>{
  const root=process.cwd(),parent=tmpTestDir('xc-components-')
  const file=join(parent,'features.mjs')
  expect(sdkCommand(['components','inventory'],root).packages.inventory.exports).toContain('transact')
  const result=sdkCommand(['bundle',file,'inventory.emptyInventory,progression.skillTree,ui.choiceList'],root)
  expect(result.namespaces).toEqual(['inventory','progression','ui'])
  const check="import * as api from './features.mjs';console.log(JSON.stringify([Object.keys(api.inventory),api.inventory.emptyInventory(8).cash,typeof api.ui.choiceList]))"
  expect(JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',check],{cwd:parent,encoding:'utf8'})))
    .toEqual([['emptyInventory'],8,'function'])
  expect(()=>sdkCommand(['bundle',file,'deck'],root)).toThrow(/exist/)
  expect(()=>sdkCommand(['bundle',file+'.mjs','deck.missingCard'],root)).toThrow()
  expect(()=>sdkCommand(['bundle',file+'.mjs','../test'],root)).toThrow()
  expect(readdirSync(parent)).toEqual(['features.mjs'])
})

test('the service worker shows local edits and still serves a deployed game from its cache', async () => {
  const sw = readFileSync(join(process.cwd(),'sdk/examples/sw.js'),'utf8').replace('__CACHE__',"'demo/1'").replace('__FILES__',"['game.js']")
  const load = async (origin: string, online: boolean) => {
    let handler: (e: unknown) => void = () => {}, answer: Promise<string> = Promise.resolve('')
    const self = { registration: { scope: origin + '/' }, addEventListener: (type: string, f: typeof handler) => { if (type === 'fetch') handler = f } }
    const caches = { open: async () => ({ match: async () => 'cached' }) }
    const fetch = async () => { if (!online) throw Error('offline'); return 'server' }
    new Function('self', 'caches', 'fetch', sw)(self, caches, fetch)
    handler({ request: { method: 'GET', url: origin + '/game.js', headers: new Headers() }, respondWith: (p: Promise<string>) => { answer = p } })
    return answer
  }
  expect(await load('http://127.0.0.1:8080', true)).toBe('server')
  expect(await load('http://localhost:8080', false)).toBe('cached')
  expect(await load('https://example.com', true)).toBe('cached')
})

test('pages a host redirects are stored as plain copies, and a missing file stops the install', async () => {
  const sw = readFileSync(join(process.cwd(),'sdk/examples/sw.js'),'utf8').replace('__CACHE__',"'demo/1'").replace('__FILES__',"['./','index.html']")
  const install = async (status: number) => {
    const stored = new Map<string, Response>()
    let done: Promise<unknown> = Promise.resolve()
    const self = { registration: { scope: 'https://example.com/' }, addEventListener: (type: string, f: (e: unknown) => void) => {
      if (type === 'install') f({ waitUntil: (p: Promise<unknown>) => { done = p } }) } }
    const put = async (path: string, page: Response) => { stored.set(path, page) }
    // What Cache.addAll does: keep the response exactly as it arrived.
    const addAll = async (list: Request[]) => { for (const r of list) stored.set(r.url, await fetch(r)) }
    const fetch = async (request: Request) => {
      const page = new Response('<h1>hi</h1>', { status, headers: { 'content-type': 'text/html' } })
      Object.defineProperty(page, 'redirected', { value: request.url.endsWith('/index.html') })
      return page
    }
    new Function('self', 'caches', 'fetch', sw)(self, { has: async () => false, delete: async () => true, open: async () => ({ put, addAll }) }, fetch)
    await done
    return stored
  }
  const stored = await install(200)
  expect([...stored.values()].map(page => page.redirected)).toEqual([false, false])
  expect(await stored.get('index.html')!.text()).toBe('<h1>hi</h1>')
  expect(stored.get('index.html')!.headers.get('content-type')).toBe('text/html')
  await expect(install(404)).rejects.toThrow(/Cannot cache/)
})

test('a cached sound answers the partial requests that media players send', async () => {
  const sw = readFileSync(join(process.cwd(),'sdk/examples/sw.js'),'utf8').replace('__CACHE__',"'demo/1'").replace('__FILES__',"['song.mp3']")
  const ask = async (range?: string) => {
    let handler: (e: unknown) => void = () => {}, answer!: Promise<Response>
    const self = { registration: { scope: 'https://example.com/' }, addEventListener: (type: string, f: typeof handler) => { if (type === 'fetch') handler = f } }
    const caches = { open: async () => ({ match: async () => new Response('0123456789', { headers: { 'content-type': 'audio/mpeg' } }) }) }
    new Function('self', 'caches', 'fetch', sw)(self, caches, async () => { throw Error('offline') })
    handler({ request: { method: 'GET', url: 'https://example.com/song.mp3', headers: new Headers(range ? { range } : {}) }, respondWith: (p: Promise<Response>) => { answer = p } })
    const page = await answer
    return [page.status, await page.text(), page.headers.get('content-range'), page.headers.get('content-type')]
  }
  expect(await ask()).toEqual([200, '0123456789', null, 'audio/mpeg'])
  expect(await ask('bytes=2-4')).toEqual([206, '234', 'bytes 2-4/10', 'audio/mpeg'])
  expect(await ask('bytes=8-')).toEqual([206, '89', 'bytes 8-9/10', 'audio/mpeg'])
  expect(await ask('bytes=0-99')).toEqual([206, '0123456789', 'bytes 0-9/10', 'audio/mpeg'])
  expect(await ask('bytes=-3')).toEqual([206, '789', 'bytes 7-9/10', 'audio/mpeg'])
  expect(await ask('bytes=-20')).toEqual([206, '0123456789', 'bytes 0-9/10', 'audio/mpeg'])
  expect((await ask('bytes=-0'))[0]).toBe(416)
  expect((await ask('bytes=50-'))[0]).toBe(416)
})

test('a large offline install bounds open responses and only discards its own new cache on failure', async () => {
  const files = Array.from({ length: 25 }, (_, i) => 'asset-' + i)
  const sw = readFileSync(join(process.cwd(), 'sdk/examples/sw.js'), 'utf8')
    .replace('__CACHE__', "'demo/2'").replace('__FILES__', JSON.stringify(files))
  for (const existing of [false, true]) {
    let pending = 0, peak = 0, install!: Promise<void>
    const deleted: string[] = []
    const self = { registration: { scope: 'https://example.com/' }, addEventListener(type: string, fn: (e: unknown) => void) {
      if (type === 'install') fn({ waitUntil(p: Promise<void>) { install = p } })
    } }
    const caches = {
      has: async () => existing,
      open: async () => ({ put: async () => { await Promise.resolve(); pending-- } }),
      delete: async (key: string) => deleted.push(key),
    }
    const fetch = async (request: Request) => {
      peak = Math.max(peak, ++pending)
      return new Response('', { status: request.url.endsWith('asset-24') ? 404 : 200 })
    }
    new Function('self', 'caches', 'fetch', sw)(self, caches, fetch)
    await expect(install).rejects.toThrow('Cannot cache asset-24')
    expect(peak).toBeLessThanOrEqual(6)
    expect(deleted).toEqual(existing ? [] : ['https://example.com/demo/2'])
  }
})

test('a staged city initially fetches the shell, but a broken update cannot displace a visited area', async () => {
  const worker = readFileSync('sdk/examples/sw.js', 'utf8').replace('__CACHE__', "'city/2'")
    .replace('__FILES__', '["game.js","art/shop.glb"]').replace('const staged = false', 'const staged = true')
  for (const active of [false, true]) {
    const kept = new Set(['https://example.com/city/1'])
    const requests: string[] = []
    let install!: Promise<void>
    const self = { registration: { scope: 'https://example.com/', active }, addEventListener(type: string, fn: (event: unknown) => void) {
      if (type === 'install') fn({ waitUntil(work: Promise<void>) { install = work } })
    } }
    const caches = { has: async (key: string) => kept.has(key), delete: async (key: string) => kept.delete(key),
      open: async (key: string) => { kept.add(key); return { put: async () => {} } } }
    new Function('self', 'caches', 'fetch', worker)(self, caches, async (request: Request) => {
      requests.push(new URL(request.url).pathname)
      return new Response('', { status: request.url.endsWith('.glb') ? 404 : 200 })
    })
    if (active) {
      await expect(install).rejects.toThrow('Cannot cache art/shop.glb')
      expect([...kept]).toEqual(['https://example.com/city/1'])
    } else {
      await install
      expect(requests).toEqual(['/game.js'])
    }
  }
})
