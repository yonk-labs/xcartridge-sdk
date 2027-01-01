// Every full game, in a real browser: a new version offers itself on the title screen only, waits for a save that works, and keeps the game.
// And a save that fails while playing is there to see. node tools/sdk/update-browser.mjs [starter ...]
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { appendFileSync, cpSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const root = resolve(import.meta.dirname, '../..'), out = join(root, 'dist/xcartridge-sdk/browser'), work = mkdtempSync(join(tmpdir(), 'update-')), cache = join(homedir(), '.cache/ms-playwright')
mkdirSync(out, { recursive: true })
const starters = JSON.parse(readFileSync(join(root, 'sdk/starters.json'), 'utf8')), wanted = process.argv.slice(2)
const names = Object.keys(starters).filter(k => k !== 'tidepool' && starters[k].modules.includes('release') && (!wanted.length || wanted.includes(k)))
const cli = (...args) => execFileSync(process.execPath, [join(root, 'sdk/cli/bin.mjs'), ...args], { stdio: 'pipe' }), type = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }
const GO = /^\s*(start|new \w+|play|take the badge|walk home|walk into town|go down|begin|got it|set out|continue|run the|1\.|low road|reed bend|erase|yes)/i
const jobsAtOnce = Number(process.env.SDK_JOBS ?? 4)
if (!Number.isSafeInteger(jobsAtOnce) || jobsAtOnce < 1) throw Error('SDK_JOBS must be a positive integer')
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? join(cache, readdirSync(cache).filter(d => /^chromium-/.test(d)).sort().at(-1), 'chrome-linux64/chrome'), args: ['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })

async function check(name, width) {
  const a = join(work, name, 'a'), b = join(work, name, 'b'), height = width === 390 ? 844 : 390, tag = `${name} ${width}`
  let dir = a
  const web = createServer((req, res) => { const file = join(dir, req.url === '/' ? 'index.html' : decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!existsSync(file) || statSync(file).isDirectory()) return res.writeHead(404).end(); res.writeHead(200, { 'content-type': type[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); createReadStream(file).pipe(res) })
  await new Promise(go => web.listen(0, '127.0.0.1', go))
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), page = await context.newPage(), errors = []
  page.on('pageerror', e => errors.push(String(e).slice(0, 200))); page.setDefaultTimeout(30000)
  await page.addInitScript(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...args) { if (window.failing) throw Error('the disk is full'); return put.apply(this, args) } })
  const build = () => page.evaluate(() => document.querySelector('meta[name=build]').content), shot = part => page.screenshot({ path: join(out, `update-${name}-${width}-${part}.jpg`), type: 'jpeg', quality: 72 }), ready = page.locator('.update-ready')
  const battle = name === 'rts' || name === 'rts-2d'
  const start = async () => {
    if (/^city-(brawler|tactics|fps|tps)$/.test(name)) {
      // The worker can now take control before the first models finish loading.
      await page.locator('#play:enabled').tap({ timeout: 90000 })
      const choice = page.locator('#story-start:visible, #pause:visible')
      await choice.first().waitFor()
      if (await page.locator('#story-start').isVisible()) await page.locator('#story-start').tap()
      await page.locator('#pause:visible').waitFor()
      return
    }
    if (battle) {
      // A numbered map matches the generic starter expression and just selects itself.
      await page.locator('[data-do=setup]').tap()
      await page.locator('[data-do=begin]').tap()
      await page.waitForFunction(() => window.supplyLine?.view().battle && !supplyLine.loading())
      return
    }
    for (let i = 0; i < 6; i++) {
      const go = page.locator('button:visible').filter({ hasText: GO }).first()
      if (!await go.isEnabled({ timeout: i ? 900 : 6000 }).catch(() => false)) break
      await go.tap({ timeout: 3000 }).catch(() => {})
      await page.waitForTimeout(500)
    }
  }
  try {
    // On localhost itself the worker always takes fresh files, so this uses a name below it.
    await page.goto(`http://game.localhost:${web.address().port}/`); await page.waitForFunction(() => navigator.serviceWorker.controller); const old = await build()
    if (existsSync(join(a, 'shell.js'))) {
      // These games have a pause menu instead of a title. Leave an actual failed write pending.
      await page.locator('#restart').tap()
      await page.waitForFunction(() => /Saved · [1-9]/.test(document.querySelector('#save').textContent))
      await page.evaluate(() => { window.failing = true })
      await page.locator('#restart').tap()
      await page.waitForFunction(() => /could not save/i.test(document.querySelector('#save').textContent))
      dir = b
      await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
      await ready.waitFor({ state: 'attached' })
      assert.equal(await ready.isVisible(), false)
      await page.locator('#pause').tap()
      await ready.tap()
      await page.waitForFunction(() => /could not save/i.test(document.querySelector('.update-ready')?.textContent))
      assert.equal(await build(), old)
      const outcome = await page.locator('#status').textContent()
      await page.evaluate(() => { window.failing = false })
      await Promise.all([page.waitForEvent('load'), ready.tap()])
      await page.waitForFunction(old => document.querySelector('meta[name=build]').content !== old, old)
      await page.locator('#pause:text-is("Resume")').waitFor()
      assert.equal(await page.locator('#status').textContent(), outcome)
      assert.deepEqual(errors, [])
      console.log('ok ', tag, 'paused update retried and restored')
      return true
    }
    await start(); await page.waitForTimeout(1500); assert.equal(await ready.count(), 0, 'nothing new yet')
    // A save fails while somebody plays.
    await page.evaluate(() => { window.failing = true; dispatchEvent(new Event('failing')) })
    const seen = () => page.evaluate(() => { const el = [...document.querySelectorAll('#save, #where')].find(e => /could not save/i.test(e.textContent)); if (!el) return false; const r = el.getBoundingClientRect(); return getComputedStyle(el).display !== 'none' && r.width > 20 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && r.top >= 0 && r.left >= 0 })
    if (battle) {
      await page.locator('#menu-open').tap()
      await page.waitForFunction(() => document.querySelector('#save').textContent === 'Could not save')
      await page.locator('#resume').tap()
    }
    let shown = await seen()
    for (let i = 0; i < 36 && !shown; i++) { if (i % 6 === 0) await (name === 'puzzle-levels' ? page.locator('#retry') : page.locator('button:visible:enabled').filter({ hasNotText: /menu|pause|title|leave|copy|export|erase|delete/i }).first()).tap({ timeout: 800 }).catch(() => {}); if (i % 3 === 0) await page.keyboard.press(['Enter', ' ', 'ArrowRight'][i % 9 / 3]); await page.waitForTimeout(400); shown = await seen() }
    await shot('failed'); const playing = await page.evaluate(() => (document.querySelector('#app') ?? document.body).dataset.screen ?? '-')
    // The next version goes online.
    dir = b; await page.evaluate(() => { window.failing = false }); await page.reload(); await ready.waitFor({ timeout: 90000 }); await page.waitForTimeout(900); await shot('ready')
    const over = await page.evaluate(() => { const r = document.querySelector('.update-ready').getBoundingClientRect(); return [...document.querySelectorAll('button, a, input, h1, h2')].filter(e => !e.matches('.update-ready') && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })).filter(e => { const words = document.createRange(); words.selectNodeContents(e); const big = e.matches('h1, h2'); return [...big ? words.getClientRects() : [e.getBoundingClientRect()]].some(q => { const air = big ? q.height * 0.24 : 0; return q.width && q.left < r.right && q.right > r.left && q.top + air < r.bottom && q.bottom - air > r.top }) }).map(e => e.textContent.trim().slice(0, 30)) })
    // While somebody plays it is out of the way.
    let hides = true; if (name !== 'puzzle-levels') { await start(); await page.waitForTimeout(700); hides = !await ready.isVisible(); await page.reload(); await ready.waitFor({ timeout: 90000 }) }
    // Harbor League has nothing open on its title screen, so nothing can be lost there.
    if (name !== 'sports-sim') { await page.evaluate(() => { window.failing = true }); await ready.tap(); await page.waitForFunction(() => /could not save/i.test(document.querySelector('.update-ready')?.textContent)); assert.equal(await build(), old, 'a failed save keeps the old version open') }
    await page.evaluate(() => { window.failing = false }); const saves = () => page.evaluate(async () => (await indexedDB.databases()).length); const kept = await saves()
    await Promise.all([page.waitForEvent('load'), ready.tap()]); await page.waitForFunction(old => document.querySelector('meta[name=build]').content !== old, old)
    await page.waitForTimeout(800); assert.equal(await ready.count(), 0, 'and it is gone'); assert.ok(await saves() >= kept && kept > 0, 'the save is there')
    console.log(`${shown && hides && !over.length && !errors.length ? 'ok ' : 'BAD'} ${tag.padEnd(20)} failed save ${shown ? 'shown' : 'HIDDEN'} on "${playing}", button ${hides ? 'hides' : 'STAYS'} in play${over.length ? ', COVERS ' + JSON.stringify(over) : ''} ${errors.join(' | ')}`)
    return shown && hides && !over.length && !errors.length
  } catch (error) { await shot('stuck').catch(() => {}); console.log('BAD', tag, String(error).split('\n')[0].slice(0, 220), errors.join(' | ')); return false } finally { await context.close(); web.close(); web.closeAllConnections() }
}

let good = true
try {
  for (const name of names) {
    const a = join(work, name, 'a'), b = join(work, name, 'b')
    mkdirSync(join(work, name)); cli('new', name, a, '--starter', name); cpSync(a, b, { recursive: true }); appendFileSync(join(b, 'game.js'), '\n// the next version\n'); cli('stamp', a); cli('stamp', b)
  }
  const jobs = names.flatMap(name => [[name, 390], [name, 844]])
  await Promise.all(Array.from({ length: Math.min(jobs.length, jobsAtOnce) }, async () => { for (let job; (job = jobs.shift());) good = await check(...job) && good }))
} finally { await browser.close(); rmSync(work, { recursive: true, force: true }) }
console.log(good ? 'all good' : 'problems'); process.exitCode = good ? 0 : 1
