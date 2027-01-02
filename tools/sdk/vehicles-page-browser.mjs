// Opens the vehicles page in a browser at desktop and phone size: drive, aim, shoot, get shot at, repair, every vehicle, the styles and the code, and fly.
//   node tools/sdk/vehicles-page-browser.mjs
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

const work = mkdtempSync(join(tmpdir(), 'xc-vehicles-page-')), dir = join(work, 'page'), shots = 'dist/xcartridge-sdk/browser'
execFileSync(process.execPath, ['sdk/cli/bin.mjs', 'vehicles', dir]); mkdirSync(shots, { recursive: true })
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }
const server = createServer((q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = join(dir, path === '/' ? 'index.html' : path); if (!existsSync(file)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) }).listen(0, '127.0.0.1')
await new Promise(done => server.on('listening', done))
const url = `http://127.0.0.1:${server.address().port}/`, cache = join(homedir(), '.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(), ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
const browser = await chromium.launch({ executablePath, args: ['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
async function visit(name, options) {
  const context = await browser.newContext(options), page = await context.newPage(), errors = [], phone = name === 'phone'
  page.setDefaultTimeout(40000); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('response', r => r.status() >= 400 && errors.push(r.url()))
  const press = target => phone ? page.locator(target).tap() : page.locator(target).click(), shot = label => page.screenshot({ path: `${shots}/vehicles-${name}-${label}.png` })
  const state = i => page.evaluate(i => { const { state, life } = window.vehiclesPage.both()[i]; return { ...state, life } }, i), code = () => page.locator('#code').textContent(), tools = async open => { if (await page.locator('#tools').isVisible() !== open) await press('#fold') }
  const pick = async (key, value) => { await tools(true); await page.dispatchEvent(`[data-key=${key}]`, 'pointerdown', { bubbles: true }); await page.selectOption(`[data-key=${key}]`, value); await page.waitForTimeout(80); await page.evaluate(() => window.vehiclesPage.ready()); if (phone) await tools(false) }
  await page.goto(url); await page.waitForFunction(() => window.vehiclesPage); await page.waitForTimeout(500); await shot('start')
  // Nothing sticks out, and what a finger has to hit is large enough and not covered.
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'nothing sticks out')
  assert.ok(await page.evaluate(() => { const b = document.getElementById('use').getBoundingClientRect(), on = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return on.id === 'use' && b.height >= 44 && b.bottom <= innerHeight }), 'the Fire button is free')
  const was = await state(0), { width, height } = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }))
  if (phone) {
    // A thumb on the left drives and shows its stick, while another finger aims on the right.
    const cdp = await context.newCDPSession(page), touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id]) => ({ x, y, id })) }), thumb = [90, height - 230, 1], other = [width - 90, height * 0.45, 2]
    await touch('touchStart', thumb); await touch('touchMove', [thumb[0] + 6, thumb[1] - 44, 1]); await touch('touchStart', [thumb[0] + 6, thumb[1] - 44, 1], other); await page.waitForTimeout(1500); assert.ok(await page.locator('#pad').isVisible()); await shot('drive'); assert.ok(await page.evaluate(() => window.vehiclesPage.held.aim), 'the finger aims'); await touch('touchEnd'); await page.waitForTimeout(100); assert.ok(!await page.locator('#pad').isVisible())
  } else { await page.mouse.move(width * 0.8, height * 0.45); await page.keyboard.down('w'); await page.keyboard.down('d'); await page.waitForTimeout(1500); await shot('drive'); await page.keyboard.up('w'); await page.keyboard.up('d') }
  const now = await state(0); assert.ok(Math.hypot(now.x - was.x, now.y - was.y) > 0.8 && now.left > 0.8, 'it drives'); assert.ok(now.turret !== was.turret, 'the turret follows'); if (!phone) assert.ok(now.yaw > was.yaw, 'right is right')
  await press('#use'); await page.waitForTimeout(150); assert.equal((await state(0)).shots, 1, 'one press is one shot'); await shot('fire'); await page.waitForTimeout(700); assert.equal((await state(0)).shots, 1, 'it loads')
  // Every vehicle comes, drives, and the one with a fast gun goes on firing. The code names both.
  for (const kind of ['panther', 't72', 'm1a1', 'bmp2', 'bradley', 'humvee']) { await pick('kind', kind); assert.equal((await state(0)).kind, kind); assert.match(await page.evaluate(() => document.getElementById('code').textContent), new RegExp(`vehicle-art \\./art/vehicles ${kind === 't72' ? 't72' : kind + ',t72'}\\n[^]*makeVehicle\\('${kind}'`)) }
  if (!phone) { const n = (await state(0)).shots; await page.keyboard.down('Space'); await page.waitForTimeout(1000); await page.keyboard.up('Space'); const more = (await state(0)).shots - n; assert.ok(more >= 4 && more <= 10, `the .50 fires ${more} times a second`) }
  await shot('humvee')
  // It fires back until you are out, and a repair starts again.
  await page.evaluate(() => { const [me, foe] = window.vehiclesPage.both(); me.life = 0.3; Object.assign(me.state, { x: -8, y: 12 }); Object.assign(foe.state, { x: 4, y: 14, speed: 0, turret: Math.PI - foe.state.yaw }); window.vehiclesPage.held.tap = true })
  await page.waitForFunction(() => window.vehiclesPage.both()[0].state.wreck !== null, null, { timeout: 30000 }); await page.waitForTimeout(900); await shot('hit'); assert.match(await page.locator('#where').textContent(), /Knocked out/); assert.equal(await page.locator('#use').textContent(), 'Repair'); await page.waitForTimeout(500); await press('#use'); await page.waitForTimeout(150); assert.equal((await state(0)).wreck, null, 'the same button repairs')
  await tools(true); await press('#blow'); await page.waitForTimeout(600); assert.ok((await state(0)).wreck > 0); await press('#repair'); await page.waitForTimeout(100); assert.equal((await state(0)).wreck, null); await shot('panel')
  await pick('kind', 't72'); await pick('style', 'comic'); await page.waitForTimeout(200); await shot('comic'); await pick('noir', 'classic'); await page.waitForTimeout(200); await shot('noir'); assert.match(await page.evaluate(() => document.getElementById('code').textContent), /style: 'comic', noir: 'classic'/); await pick('quality', 'ultra'); assert.match(await page.evaluate(() => document.getElementById('code').textContent), /vehicle-art [^\n]*,ultra\n[^]*quality: 'ultra'/)
  await tools(true); await press('#copy'); await page.waitForTimeout(100); assert.match(await page.locator('#said').textContent(), /Copied|by hand/)
  // What flies: a helicopter starts from the ground and climbs, a plane is in the air already. It fires, and it can be shot down and put back.
  await pick('style', 'regular'); await pick('noir', ''); await pick('quality', 'medium')
  const finger = phone && await context.newCDPSession(page)
  const hold = async (key, id, seconds) => {
    if (!phone) await page.keyboard.down(key)
    else { const b = await page.locator(id).boundingBox(); assert.ok(b && b.height >= 44 && b.y > 0, `${id} is there for a finger`); await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }] }) }
    await page.waitForTimeout(seconds * 1000)
    if (phone) await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await page.keyboard.up(key)
  }
  await pick('kind', 'apache'); assert.equal((await state(0)).above, 0); assert.match(await code(), /makeAircraft\('apache'/); assert.ok(await page.locator('#up').isVisible(), 'there is a button to climb')
  await hold('r', '#up', 7); const high = await state(0); assert.ok(high.above > 3 && high.rev === 1, `it climbs: ${high.above}`); await shot('apache')
  if (!phone) { const x = high.x, y = high.y; await page.keyboard.down('w'); await page.waitForTimeout(2000); await page.keyboard.up('w'); const on = await state(0); assert.ok(Math.hypot(on.x - x, on.y - y) > 3, 'it flies') }
  await press('#use'); await page.waitForTimeout(150); assert.ok((await state(0)).shots > 0, 'it fires')
  await tools(true); await press('#blow'); await page.waitForTimeout(700); if (phone) await tools(false); await shot('falling'); await page.waitForFunction(() => window.vehiclesPage.both()[0].state.wreck !== null); await page.waitForTimeout(1200); await shot('crashed'); await press('#use'); await page.waitForTimeout(150); assert.equal((await state(0)).wreck, null, 'the same button puts it back')
  for (const kind of ['a10', 'f16', 'b17']) { await pick('kind', kind); await page.waitForTimeout(1200); const s = await state(0); assert.ok(s.above > 20 && s.speed > 20, `${kind} flies`); await hold('b', '#drop', 1.5); assert.ok((await state(0)).bombs > 0, `${kind} drops`); await shot(kind) }
  // A train on its own railway, an armoured car with two guns, and an airship.
  const go = async seconds => { if (!phone) { await page.keyboard.down('w'); await page.waitForTimeout(seconds * 1000); await page.keyboard.up('w') } else { const at = [90, height - 230]; await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at[0], y: at[1] }] }); await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: at[0], y: at[1] - 44 }] }); await page.waitForTimeout(seconds * 1000); await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) } }
  await pick('kind', 'pacific'); const from = await state(0); await go(4); const went = await state(0); assert.ok(went.left - from.left > 4, `the train goes: ${went.left - from.left}`); assert.ok(!await page.locator('#use').isVisible(), 'an engine has nothing to fire'); assert.match(await code(), /vehicle-art \.\/art\/vehicles pacific,coach,supply,caboose\n[^]*makeTrain\(\['pacific', 'coach', 'supply', 'caboose'\], track\)[^]*stepTrain/); await shot('train')
  await pick('kind', 'warcar'); await page.waitForTimeout(300); await press('#use'); await page.waitForTimeout(200); const guns = await state(0); assert.ok(guns.shots + guns.twin.shots > 0, 'the armoured car fires'); await shot('warcar')
  await pick('kind', 'aerostat'); await hold('r', '#up', 5); const ship = await state(0); assert.ok(ship.up > 5, `the airship climbs: ${ship.up}`); await go(3); assert.ok((await state(0)).left > 3); await shot('airship')
  for (const kind of ['scarab', 'giltbus', 'brassfort']) { await pick('kind', kind); await go(1.5); assert.ok((await state(0)).left > 0.5, `${kind} drives`); await shot(kind) }
  await pick('kind', 't72'); assert.ok(!await page.locator('#up').isVisible()); await pick('style', 'comic'); await pick('noir', 'classic'); await pick('quality', 'ultra')

  const link = page.url(); await page.goto('about:blank'); await page.goto(link); await page.waitForFunction(() => window.vehiclesPage); assert.deepEqual(await page.evaluate(() => window.vehiclesPage.asked), { kind: 't72', other: 't72', style: 'comic', noir: 'classic', quality: 'ultra' })
  assert.deepEqual(errors, []); await context.close(); console.log(`ok   the vehicles page on a ${name}`)
}
try { await Promise.all([visit('desktop', { viewport: { width: 1280, height: 800 } }), visit('phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })]) } finally { await browser.close(); server.close(); rmSync(work, { recursive: true, force: true }) }
