// Changes a key, a mouse button and a pad button in the Controls window of a real game, reloads, and plays with them.
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const work = mkdtempSync(join(tmpdir(), 'sdk-controls-')), dir = join(work, 'game'), output = resolve('dist/xcartridge-sdk/browser')
mkdirSync(output, { recursive: true })
const cache = join(homedir(), '.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(), ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
execFileSync(process.execPath, ['sdk/cli/bin.mjs', 'new', 'controls-check', dir, '--city-fps'])
const server = createServer((req, res) => {
  const file = req.url.split('?')[0].slice(1) || 'index.html'
  if (!existsSync(join(dir, file))) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary' }[extname(file)] ?? 'application/octet-stream' })
  res.end(readFileSync(join(dir, file)))
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const url = 'http://127.0.0.1:' + server.address().port + '/', errors = []
const browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
try {
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 871 } })).newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    window.pad = { axes: [0, 0, 0, 0], down: [] }
    navigator.getGamepads = () => [{ id: 'Test pad', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: window.pad.axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.pad.down.includes(i), touched: false, value: +window.pad.down.includes(i) })) }]
  })
  const pad = async (...down) => { await page.evaluate(d => { window.pad.down = d }, down); await page.waitForTimeout(90) }
  const screen = name => page.waitForFunction(n => document.body.dataset.screen === n, name), at = of => page.locator(`[data-of="${of}"]`), says = () => page.locator('.controls [role=status]').textContent()
  const ready = () => page.waitForSelector('#play:enabled')
  await page.goto(url); await ready()
  await page.locator('#settings-open').click(); await screen('settings')
  await page.getByRole('button', { name: /^Controls/ }).click()
  await page.screenshot({ path: join(output, 'controls-desk.png') })
  await at('use keys KeyE').click(); await page.keyboard.press('KeyO')
  assert.match(await says(), /now on O\.$/)
  await at('reload keys KeyR').click(); await page.mouse.click(650, 400, { button: 'right' })
  assert.match(await says(), /now on Right mouse\.$/)
  await at('heal pad 12').click(); await pad(1); await pad()
  // B was Dodge, and the page says who lost it.
  assert.match(await says(), /now on B\. Dodge has none now\.$/)
  // Escape while it waits leaves the button alone. The next Escape closes this window and not the settings behind it.
  await at('map keys KeyM').click(); await page.keyboard.press('Escape'); assert.equal(await page.locator('dialog[open]').count(), 1)
  await page.keyboard.press('Escape'); assert.equal(await page.locator('dialog[open]').count(), 0)
  assert.equal(await page.evaluate(() => document.body.dataset.screen), 'settings')

  await page.reload(); await ready()
  assert.match(await page.locator('#keys').textContent(), /O to open.*Right mouse to reload/)
  await page.locator('#play').click(); await screen('setup'); await page.locator('#story-start').click(); await screen('play')
  await page.waitForFunction(() => document.pointerLockElement?.id === 'front')
  const run = () => page.evaluate(() => window.dryCreek.view().run)
  const full = (await run()).fps.player.clip
  await page.keyboard.press('KeyF'); await page.waitForFunction(n => { const { clip, gun } = window.dryCreek.view().run.fps.player; return clip[gun] < n }, Object.values(full)[0])
  const { clip, gun } = (await run()).fps.player
  await page.mouse.down({ button: 'right' }); await page.mouse.up({ button: 'right' })
  await page.waitForFunction(({ gun, n }) => window.dryCreek.view().run.fps.player.clip[gun] > n, { gun, n: clip[gun] })
  // The keyboard says O, and a pad says A.
  await page.evaluate(() => window.pad.axes = [0, 0, 0.6, 0]); await page.waitForTimeout(200); await page.evaluate(() => window.pad.axes = [0, 0, 0, 0])
  await pad(9); await screen('paused'); await pad()

  // A phone: the stick for the right thumb, and larger buttons.
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage()
  phone.setDefaultTimeout(15000); phone.on('pageerror', e => errors.push(e.message))
  await phone.goto(url); await phone.waitForSelector('#play:enabled'); await phone.locator('#settings-open').tap()
  await phone.getByRole('button', { name: /^Controls/ }).tap()
  const wide = await phone.evaluate(() => { const d = document.querySelector('dialog'); return [d.scrollWidth - d.clientWidth, document.documentElement.scrollWidth - innerWidth] })
  assert.deepEqual(wide, [0, 0], 'nothing runs off the side')
  await phone.screenshot({ path: join(output, 'controls-phone.png') })
  await phone.getByLabel('Touch: stick on the right').check(); await phone.getByLabel('Touch: size of buttons').fill('1.3')
  await phone.getByRole('button', { name: 'Done' }).last().tap(); await phone.locator('#settings-back').tap()
  await phone.locator('#play').tap(); await phone.locator('#story-start').tap(); await phone.waitForFunction(() => document.body.dataset.screen === 'play'); await phone.waitForTimeout(500)
  const box = await phone.locator('#fire').boundingBox()
  assert.ok(box.x < 60 && box.width > 125, 'the fire button is large and on the left: ' + JSON.stringify(box))
  await phone.screenshot({ path: join(output, 'controls-lefty.png') })
  assert.deepEqual(errors, [])
  console.log('Controls: changed, kept and played with. No page errors.')
} finally { await browser.close(); server.close(); rmSync(work, { recursive: true, force: true }) }
