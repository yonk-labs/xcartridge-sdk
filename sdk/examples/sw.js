const cache = self.registration.scope + __CACHE__
const files = __FILES__
// `xcartridge stamp` fills these in before each deploy. Empty means nothing is checked.
const hashes = {}
const assets = new Set(files)
const stamped = Object.keys(hashes).length > 0
const build = cache.slice(cache.lastIndexOf('/')+1)
// The city starters cache art as the player visits each scene.
const staged = false
const art = path => staged && path.startsWith('art/')
async function download(path) {
  const page = await fetch(new Request(new URL(path,self.registration.scope),{cache:'reload',integrity:hashes[path] ?? ''}))
  if (!page.ok) throw Error('Cannot cache '+path+': '+page.status)
  // Hosts may add tags to HTML. Match the build ID there, and use integrity on all other files.
  if (stamped && !hashes[path] && !(await page.clone().text()).includes('content="'+build+'"'))
    throw Error(path+' is from another build')
  if (!page.redirected) return page
  const headers = new Headers(page.headers)
  headers.delete('content-encoding')
  headers.delete('content-length')
  return new Response(await page.blob(), { headers })
}
async function fill(c, paths) {
  let index = 0
  try {
    await Promise.all(Array.from({length:Math.min(6,paths.length)},async () => {
      while (index < paths.length) {
        const path = paths[index++]
        await c.put(path,await download(path))
      }
    }))
  } catch (error) { index = paths.length; throw error }
}
self.addEventListener('install', event => event.waitUntil((async () => {
  // An update must still open every area visited on the old build, even without a network.
  const initial = staged && !self.registration.active ? files.filter(path => !art(path)) : files
  const existing = await caches.has(cache)
  const c = await caches.open(cache)
  try { await fill(c,initial) } catch (error) {
    if (!existing) await caches.delete(cache)
    throw error
  }
})()))
let saving
async function missing(c) {
  const kept = new Set((await c.keys()).map(req => req.url))
  return files.filter(path => art(path) && !kept.has(new URL(path,self.registration.scope).href))
}
self.addEventListener('message', event => {
  if (!event.ports?.[0] || !['offline:check','offline:save'].includes(event.data)) return
  const reply = value => event.ports[0].postMessage(value)
  if (!staged) { reply(0); return }
  event.waitUntil((async () => {
    const c = await caches.open(cache)
    if (event.data === 'offline:save') {
      saving ??= missing(c).then(paths => fill(c,paths)).finally(() => { saving = null })
      await saving
    }
    reply((await missing(c)).length)
  })().catch(() => reply(-1)))
})
// Never force an update during an active session. The page asks, once the player agrees.
self.addEventListener('message', event => { if (event.data === 'xcartridge:update') self.skipWaiting() })
// Media players ask for a file in parts, and Safari may refuse a sound that comes back whole.
const part = async (request,page) => {
  const range = page && /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('range') ?? '')
  if (!range || (!range[1] && !range[2])) return page
  const all = await page.blob()
  const from = range[1] ? +range[1] : Math.max(0,all.size-Number(range[2]))
  const to = range[1] && range[2] ? Math.min(+range[2],all.size-1) : all.size-1
  if (from > to) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+all.size}})
  return new Response(all.slice(from,to+1),{status:206,headers:{'Content-Type':page.headers.get('Content-Type') ?? '',
    'Content-Length':String(to-from+1),'Content-Range':`bytes ${from}-${to}/${all.size}`,'Accept-Ranges':'bytes'}})
}
// Ignore API and other game requests.
self.addEventListener('activate', event => event.waitUntil((async () => {
  const prefix = cache.slice(0,cache.lastIndexOf('/')+1)
  for (const key of await caches.keys()) if (key.startsWith(prefix) && key !== cache) await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return
  let path
  try { path = decodeURI(url.pathname.slice(new URL(self.registration.scope).pathname.length)) || './' } catch { return }
  if (!assets.has(path)) return
  // On your own machine the files change as you edit them, so the cache is only the offline fallback.
  // Staged art is still cached on successful local fetch so offline development & browser tests work on 127.0.0.1.
  const local = ['localhost','127.0.0.1'].includes(url.hostname)
  if (local) {
    event.respondWith(caches.open(cache).then(async c => {
      try {
        const page = await fetch(event.request,{cache:'no-store'})
        if (art(path) && page.ok && page.status === 200) {
          try { await c.put(path, page.clone()) } catch { /* ignore quota */ }
        }
        return page
      } catch (error) {
        return (await part(event.request,await c.match(path))) ?? Promise.reject(error)
      }
    }))
    return
  }
  if (art(path)) {
    event.respondWith((async () => {
      const c = await caches.open(cache)
      const hit = await c.match(path)
      if (hit) return part(event.request,hit)
      let page
      // The site may already have a newer build. Its art is better than a door that does not open, but it is not kept.
      try { page = await download(path) } catch { return fetch(event.request) }
      // A full disk must not make the online game unplayable.
      try { await c.put(path,page.clone()) } catch { /* Settings checks the actual cache. */ }
      return part(event.request,page)
    })())
    return
  }
  event.respondWith(caches.open(cache).then(async c => (await part(event.request,await c.match(path))) ?? fetch(event.request)))
})
