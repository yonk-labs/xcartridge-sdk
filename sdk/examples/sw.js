const cache = self.registration.scope + __CACHE__
const files = __FILES__
// `xcartridge stamp` fills these in before each deploy. Empty means nothing is checked.
const hashes = {}
const build = cache.slice(cache.lastIndexOf('/')+1)
self.addEventListener('install', event => event.waitUntil((async () => {
  // While a deploy rolls out, a host can serve old and new files together. One file from another
  // build stops the install, the last good copy stays in use, and the browser tries again next visit.
  const pages = await Promise.all(files.map(async path => {
    const page = await fetch(new Request(new URL(path,self.registration.scope),{cache:'reload',integrity:hashes[path] ?? ''}))
    if (!page.ok) throw Error('Cannot cache '+path+': '+page.status)
    // Hosts may add their own tags to a page, so it is matched by build ID and not by hash.
    if (Object.keys(hashes).length && !hashes[path] && !(await page.clone().text()).includes('content="'+build+'"'))
      throw Error(path+' is from another build')
    // Many hosts redirect /index.html to /. Browsers refuse to open a page from a
    // redirected response, so keep a plain copy.
    return page.redirected ? new Response(await page.blob(),{headers:page.headers}) : page
  }))
  const c = await caches.open(cache)
  await Promise.all(files.map((path,i) => c.put(path,pages[i])))
})()))
// Never force an update during an active session. The page asks, once the player agrees.
self.addEventListener('message', event => { if (event.data === 'xcartridge:update') self.skipWaiting() })
// Media players ask for a file in parts, and Safari may refuse a sound that comes back whole.
const part = async (request,page) => {
  const range = page && /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') ?? '')
  if (!range) return page
  const all = await page.blob(), from = +range[1], to = Math.min(range[2] ? +range[2] : all.size-1,all.size-1)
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
  const path = decodeURI(url.pathname.slice(new URL(self.registration.scope).pathname.length)) || './'
  if (!files.includes(path)) return
  // On your own machine the files change as you edit them, so the cache is only the offline fallback.
  const local = ['localhost','127.0.0.1'].includes(url.hostname)
  event.respondWith(caches.open(cache).then(async c => local
    ? fetch(event.request,{cache:'no-store'}).catch(async error => (await part(event.request,await c.match(path))) ?? Promise.reject(error))
    : (await part(event.request,await c.match(path))) ?? fetch(event.request)))
})
