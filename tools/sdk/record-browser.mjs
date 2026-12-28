// Records real play with ?log and ?debug, exports it, and replays the file in Node.
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const work = mkdtempSync(join(tmpdir(), 'sdk-record-')), output = resolve('dist/xcartridge-sdk/browser')
mkdirSync(output, { recursive: true })
const cache = join(homedir(), '.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(),
  ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
const servers = []
async function serve(name) {
  const dir = join(work, name)
  execFileSync(process.execPath, ['sdk/cli/bin.mjs', 'new', 'record-' + name, dir, '--' + name])
  const server = createServer((req, res) => {
    const file = req.url.split('?')[0].slice(1) || 'index.html'
    if (!existsSync(join(dir, file))) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' }[extname(file)] })
    res.end(readFileSync(join(dir, file)))
  })
  servers.push(server)
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  return { dir, url: 'http://127.0.0.1:' + server.address().port + '/' }
}
const load = file => import(pathToFileURL(file))
const saved = async download => JSON.parse(readFileSync(await download.path(), 'utf8'))
const exported = async page => {
  if (!await page.locator('[data-recorder] details[open]').count()) await page.locator('[data-recorder] summary').click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-recorder] button:text-is("Export")')])
  return download
}
let browser
try {
  browser = await chromium.launch({ executablePath, headless: true })
  const open = async (url, options = {}) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, ...options })
    const page = await context.newPage(), hosts = new Set(), errors = []
    page.setDefaultTimeout(8000)
    page.on('request', r => { if (/^http/.test(r.url())) hosts.add(new URL(r.url()).host) })
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(url)
    return { context, page, hosts, errors }
  }
  const market = await serve('management'), post = await serve('platformer')
  for (const { dir } of [market, post]) writeFileSync(join(dir, 'package.json'), '{"type":"module"}')

  // Off: no panel, nothing stored.
  const off = await open(post.url)
  await off.page.click('#play:enabled'); await off.page.click('[data-route="0"]')
  await off.page.keyboard.press('ArrowRight')
  await off.page.click('#pause')
  assert.deepEqual(await off.page.evaluate(() => [localStorage.length, document.querySelectorAll('[data-recorder]').length, 'xcartridgeReport' in window]), [0, 0, false])
  await off.context.close()

  // Calendar game: play, restart, reload in the middle, export, replay in Node.
  const m = await open(market.url + '?debug')
  const idle = () => m.page.waitForFunction(() => !window.cobbleRow.backlog(), undefined, { timeout: 20000 })
  await m.page.click('[data-do=levels]'); await m.page.click('[data-level=normal]')
  await m.page.click('[data-pitch="0"]'); await m.page.click('[data-trade=bread]'); await m.page.click('[data-do=confirm]')
  await m.page.click('[data-do=week]'); await idle()
  await m.page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved')
  await m.page.waitForTimeout(300)
  await m.page.goto(market.url)
  await m.page.click('[data-do=continue]')
  await m.page.click('[data-do=week]'); await idle()
  // A visitor may be at the desk after the second week.
  if (await m.page.locator('#pick[open]').count()) await m.page.click('#pick [data-do=close]')
  await m.page.click('#pause')
  const report = await saved(await exported(m.page)), rules = await load(join(market.dir, 'rules.js')), { debug } = await load(join(market.dir, 'sdk.js'))
  const manifest = JSON.parse(readFileSync(join(market.dir, 'game.manifest.json')))
  assert.equal(report.recordings.length, 2)
  const again = debug.replayReport(manifest, rules.market, report)
  assert.deepEqual([again.matches, again.error], [true, null])
  assert.deepEqual(JSON.parse(JSON.stringify(again.runtime.view())), await m.page.evaluate(() => window.cobbleRow.view()))
  assert.equal(debug.replayReport(manifest, rules.market, report, { which: 0 }).tick, 9) // two decisions and seven days
  assert.match(report.text, /page closed/)
  await m.page.screenshot({ path: join(output, 'record-management.png') })
  assert.deepEqual([m.hosts.size, m.errors], [1, []])
  await m.context.close()

  // 60 ticks a second with held keys, full storage, a page error and a blocked clipboard.
  const p = await open(post.url + '?debug')
  await p.page.waitForSelector('[data-recorder]', { state: 'attached' })
  await p.page.click('#play:enabled'); await p.page.click('[data-route="0"]')
  await p.page.evaluate(() => { let s = 'x'.repeat(1 << 20); while (s) try { localStorage.setItem('fill' + Math.random(), s) } catch { s = s.slice(1) && s.slice(0, s.length >> 1) } })
  await p.page.keyboard.down('ArrowRight')
  await p.page.waitForTimeout(700)
  await p.page.keyboard.press('Space')
  await p.page.waitForFunction(() => window.skyPost.view().run.deaths > 0)
  await p.page.keyboard.up('ArrowRight')
  await p.page.evaluate(() => setTimeout(() => { throw Error('lost parcel') }))
  await p.page.waitForTimeout(6000)
  await p.page.click('#pause')
  const run = await saved(await exported(p.page))
  assert.match(run.text, /!! lost parcel/)
  assert.match(run.text, /keys ×2/)
  assert.ok(new Set(run.recordings[0].rows.map(r => JSON.stringify(r[2]))).size >= 2, 'standing and running')
  assert.deepEqual(p.errors, ['lost parcel'])
  await p.page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await p.page.locator('[data-recorder] textarea').first().fill('Fell off')
  await p.page.click('[data-recorder] button:text-is("Copy")')
  assert.match(await p.page.locator('[data-recorder] textarea').last().inputValue(), /Note: Fell off/)
  assert.equal(await p.page.evaluate(() => window.skyPost.screen()), 'paused')
  assert.equal(await p.page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await p.page.screenshot({ path: join(output, 'record-platformer.png') })
  await p.context.close()
  const sky = JSON.parse(readFileSync(join(post.dir, 'game.manifest.json')))
  const replayed = debug.replayReport(sky, (await load(join(post.dir, 'rules.js'))).sky, run)
  assert.equal(replayed.matches, true)
  // Running right with one early jump ends in the first gap. The replay must fall there too.
  const falls = replayed.runtime.view().run.deaths
  assert.ok(falls > 0)
  assert.match(run.text, /fell · route 1/)
  console.log(JSON.stringify({ calendarTicks: again.tick, platformerTicks: replayed.tick, falls, reportBytes: JSON.stringify(run).length, rows: run.recordings[0].rows.length }))
} finally {
  await browser?.close()
  servers.forEach(s => s.close())
  rmSync(work, { recursive: true, force: true })
}
