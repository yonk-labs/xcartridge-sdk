// Opens the people page in a browser at desktop and phone size: one person, a crowd, moves, the code, and sprite sheets saved as a zip.
//   node tools/sdk/people-page-browser.mjs
// It draws in 3D, so it needs a graphics chip.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))

const work = mkdtempSync(join(tmpdir(), 'xc-people-page-')), dir = join(work, 'page'), shots = 'dist/xcartridge-sdk/browser'
execFileSync(process.execPath, ['sdk/cli/bin.mjs', 'people', dir]); mkdirSync(shots, { recursive: true })
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' }
const server = createServer((q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = join(dir, path === '/' ? 'index.html' : path); if (!existsSync(file)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) }).listen(0, '127.0.0.1')
await new Promise(done => server.on('listening', done))
const url = `http://127.0.0.1:${server.address().port}/`, cache = join(homedir(), '.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(), ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
const browser = await chromium.launch({ executablePath, args: ['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
async function visit(name, options) {
  const context = await browser.newContext(options), page = await context.newPage(), errors = [], phone = name === 'phone'
  page.setDefaultTimeout(40000); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('response', r => r.status() >= 400 && errors.push(r.url()))
  const press = target => phone ? page.locator(target).tap() : page.locator(target).click(), settled = async () => { await page.waitForTimeout(60); await page.evaluate(() => window.peoplePage.ready()); await page.waitForTimeout(350) }
  const shot = label => page.screenshot({ path: `${shots}/people-${name}-${label}.png` }), pick = async (key, value) => { await page.selectOption(`[data-key=${key}]`, value); await settled() }, where = () => page.locator('#where').textContent(), code = () => page.locator('#code').textContent()
  /** How much of the picture is not background. */
  const drawn = () => page.evaluate(() => { const { renderer, draw } = window.peoplePage; draw(); const c = Object.assign(document.createElement('canvas'), { width: 80, height: 80 }), x = c.getContext('2d'); x.drawImage(renderer.domElement, 0, 0, 80, 80); const d = x.getImageData(0, 0, 80, 80).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 143) + Math.abs(d[i + 1] - 169) + Math.abs(d[i + 2] - 184) > 90) n++; return n })
  await page.goto(url); await page.waitForFunction(() => window.peoplePage); await settled()
  const tools = async open => { if (phone && await page.locator('#tools').isVisible() !== open) await press('#fold') }
  assert.ok(await drawn() > 150, 'somebody stands there'); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'nothing sticks out'); await shot('one')
  await tools(true); await press('#crowd'); await pick('era', 'mainstreet'); await tools(false); await settled(); assert.match(await where(), /^12 people, \d+ outfits$/); assert.ok(await drawn() > 300, 'a crowd stands there'); await shot('crowd')
  assert.match(await code(), /people-art mainstreet [^]*people-mainstreet[^]*style: 'mainstreet', mainstreet \}/)
  // A monster only when asked for, somebody ready-made, a weapon and a move by name.
  await tools(true); await press('#one'); await pick('role', 'monster'); assert.match(await page.evaluate(() => window.peoplePage.cast()[0].who.look), /^mainstreet-/)
  await pick('era', 'ready'); await pick('look', 'skeleton-knight'); await pick('weapon', 'sword'); await pick('move', 'overhead'); assert.match(await code(), /people-art modern \.\/art\/townspeople skeleton-knight,sword,overhead[^]*moves: \['overhead'\]/); await tools(false); await shot('ready')
  // A hat and an extra, in noir, and a dozen random fighters.
  await tools(true); await pick('hat', 'hat-pirate'); await pick('extra', 'addon-tesla'); await pick('noir', 'steel'); assert.match(await code(), /skeleton-knight,sword,hat-pirate,addon-tesla,overhead[^]*noir: 'steel'[^]*wears/); assert.deepEqual(await page.evaluate(() => window.peoplePage.cast()[0].who.wears), ['hat-pirate', 'addon-tesla']); await tools(false); await shot('hat')
  await tools(true); await press('#mix'); await settled(); assert.equal(await where(), '12 random fighters'); assert.equal(await page.evaluate(() => new Set(window.peoplePage.cast().flatMap(p => [...p.who.wears, p.who.weapon])).size), 36, 'no part comes twice'); await tools(false); await shot('fighters'); await tools(true); await press('#one'); await pick('hat', ''); await pick('extra', ''); await pick('noir', '')
  // Every move of the library plays on somebody.
  if (!phone) for (const m of await page.evaluate(() => [...document.querySelector('[data-key=move]').options].map(o => o.value))) await pick('move', m)
  // Sprite sheets, and the zip with its licence.
  await tools(true); await pick('era', 'west'); await pick('role', 'police'); await pick('move', 'walk'); await pick('directions', '4'); await press('#make'); await settled()
  assert.match(await page.locator('#said').textContent(), /^\d+ pictures on one image/); assert.deepEqual(await page.evaluate(() => window.peoplePage.sheets().cut), []); await page.locator('#played').scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await shot('sprites')
  const [saved] = await Promise.all([page.waitForEvent('download'), press('#save')]), zip = readFileSync(await saved.path()).toString('latin1')
  for (const f of ['sprites.json', 'sheet-0.png', 'how-to-use.txt', 'SOURCES.txt']) assert.ok(zip.includes(f), f); assert.match(saved.suggestedFilename(), /^west-.*-sprites\.zip$/)
  await page.fill('#moves', 'idle,dance'); await press('#make'); await settled(); assert.match(await page.locator('#said').textContent(), /dance/, 'a move that is not there is named')
  // The address opens the same person again.
  const address = page.url(), who = await page.evaluate(() => window.peoplePage.cast()[0].who); await page.goto('about:blank'); await page.goto(address); await page.waitForFunction(() => window.peoplePage); await settled()
  assert.deepEqual(await page.evaluate(() => window.peoplePage.cast()[0].who), who)
  assert.deepEqual(errors.filter(e => !/dance/.test(e)), []); console.log(`people page, ${name}: good`); await context.close()
}
try { await Promise.all([visit('desk', { viewport: { width: 1300, height: 800 } }), visit('phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })]) } finally { await browser.close(); server.close(); rmSync(work, { recursive: true, force: true }) }
