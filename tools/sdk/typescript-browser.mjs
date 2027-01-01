// Play Night Catch against the SDK sources, without installing a local package release.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const root = resolve(import.meta.dirname, '../..')
const dir = join(root, 'sdk/samples/typescript-game')
const output = join(root, 'dist/xcartridge-sdk/browser')
mkdirSync(output, { recursive: true })
const app = await build({
  entryPoints: [join(dir, 'src/main.ts')], alias: { '@xcartridge': join(root, 'sdk') },
  bundle: true, write: false, format: 'esm', target: 'es2022', minify: true,
})
const files = new Map([
  ['/', ['text/html', readFileSync(join(dir, 'index.html'))]],
  ['/style.css', ['text/css', readFileSync(join(dir, 'style.css'))]],
  ['/main.js', ['text/javascript', app.outputFiles[0].contents]],
])
const server = createServer((req, res) => {
  const file = files.get(req.url)
  if (!file) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': file[0] }).end(file[1])
})
const cache = join(homedir(), '.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(),
  ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
const browser = await chromium.launch({ executablePath })
try {
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const url = 'http://127.0.0.1:' + server.address().port
  for (const [width, height] of [[390,844],[844,390]]) {
    const context = await browser.newContext({ viewport: {width,height}, hasTouch: true })
    const errors = []
    context.on('page', p => p.on('pageerror', error => errors.push(error.message)))
    const page = await context.newPage()
    const ready = p => p.waitForFunction(() => document.querySelector('#hours').textContent)
    const hours = () => page.locator('#hours').textContent()
    await page.goto(url)
    await ready(page)
    await page.keyboard.press('s')
    assert.equal(await hours(), '15')
    await page.locator('#pause').tap()
    await page.keyboard.press('c')
    assert.equal(await hours(), '15')
    await page.locator('#resume').tap()
    await page.keyboard.press('c')
    await page.getByText('Saved · 1').waitFor()
    const hold = await page.locator('#hold').textContent()
    await page.reload()
    await ready(page)
    assert.equal(await hours(), '14')
    assert.equal(await page.locator('#hold').textContent(), hold)
    if (await page.locator('#resume').isVisible()) await page.locator('#resume').tap()
    for (let i = 0; i < 14 && await page.locator('#cast').isEnabled(); i++) {
      await page.locator(await page.locator('#stow').isEnabled() ? '#stow' : '#cast').tap()
    }
    assert.match(await page.locator('#status').textContent(), /You (win|lose)!?\.?$/)
    const end = await hours()
    await page.keyboard.press('c')
    assert.equal(await hours(), end)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await page.screenshot({ path: join(output, 'night-catch-' + width + '.png'), fullPage: true })
    const waitForSave = tick => page.waitForFunction(async tick => {
      const db = await new Promise(resolve => {
        const open = indexedDB.open('xcartridge/night-catch')
        open.onsuccess = () => resolve(open.result)
      })
      try {
        return await new Promise(resolve => {
          const req = db.transaction('saves').objectStore('saves').get(['main','current'])
          req.onsuccess = () => resolve(req.result?.tick === tick)
        })
      } finally { db.close() }
    }, tick)
    await page.locator('#again').tap()
    await waitForSave(0)
    const stale = await context.newPage()
    await stale.goto(url)
    await ready(stale)
    await page.bringToFront()
    await page.locator('#cast').tap()
    await waitForSave(1)
    await stale.bringToFront()
    if (await stale.locator('#resume').isVisible()) await stale.locator('#resume').tap()
    await stale.locator('#cast').tap()
    await stale.getByText(/another tab/).waitFor()
    for (const id of ['cast','stow','again']) assert.ok(await stale.locator('#'+id).isDisabled())
    assert.deepEqual(errors, [])
    console.log(width, 'pause, restore, end, restart and conflict passed')
    await context.close()
  }
} finally {
  server.close()
  await browser.close()
}
