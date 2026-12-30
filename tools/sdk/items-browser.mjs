// Every item screen at three sizes, then wearing, storing, buying, selling and making with a mouse, a finger and the keyboard.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const dir = mkdtempSync(join(tmpdir(), 'sdk-items-')), output = resolve('dist/xcartridge-sdk/browser'), cache = join(homedir(), '.cache/ms-playwright')
mkdirSync(output, { recursive: true }); cpSync('sdk/rpg-ui/icons', join(dir, 'icons'), { recursive: true })
execFileSync(process.execPath, ['sdk/cli/bin.mjs', 'people-art', 'west', join(dir, 'people'), 'revolver'])
await build({ entryPoints: ['tools/sdk/items-demo.ts'], bundle: true, format: 'esm', outfile: join(dir, 'demo.js'), logLevel: 'error' })
writeFileSync(join(dir, 'index.html'), '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Item screens</title><style>button{min-height:48px;min-width:48px;padding:8px 16px;border:3px solid red;box-shadow:2px 2px 0 red}h2,h3,p{margin:9px;text-transform:uppercase}.card,.cell,.row,.grid,.pane,.body,.side,.main{position:fixed;opacity:.2}html,body{margin:0;height:100%}#app{height:100dvh}</style><div id="app"></div><script type="module" src="demo.js"></script>')
const server = createServer((req, res) => {
  const file = join(dir, req.url.split('?')[0].slice(1) || 'index.html')
  if (!existsSync(file)) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.json': 'application/json' }[extname(file)] ?? 'application/octet-stream' }); res.end(readFileSync(file))
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(), ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
const url = 'http://127.0.0.1:' + server.address().port + '/', errors = [], browser = await chromium.launch({ executablePath, args: ['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
const open = async (kind, skin = 'wood', options = {}, person = false) => {
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 820 }, ...options })).newPage()
  page.setDefaultTimeout(8000); page.on('pageerror', e => errors.push(`${kind}: ${e.message}`))
  await page.goto(`${url}?kind=${kind}&skin=${skin}${person ? '' : '&nobody'}`); await page.waitForSelector('.items .it-pane')
  if (person) await page.waitForFunction(() => window.drawn, undefined, { timeout: 20000 })
  return page
}
const cell = (page, pane, name) => page.locator(`.it-cell[data-pane=${pane}][aria-label^="${name}"]`).first(), at = (page, place) => page.locator(`[data-place=${place}]`), pane = (page, id) => page.locator(`[data-drop=${id}] .it-grid`)
const state = page => page.evaluate(() => window.state), has = async (page, key, where) => (await state(page)).items.find(i => i.key === key && (where === undefined || i.place === where || i.slot === where)), mid = async l => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2] }
const since = Date.now(), lap = name => console.log(name, ((Date.now() - since) / 1000).toFixed(1) + ' s')
try {
  await Promise.all([[1300, 820], [390, 844], [844, 390]].map(async ([width, height]) => {
    for (const [kind, skin] of [['pack', 'wood'], ['storage', 'steel'], ['counter', 'wood'], ['rack', 'ink'], ['catalog', 'steel'], ['hire', 'wood'], ['recipes', 'wood'], ['bench', 'ink']]) {
      const page = await open(kind, skin, { viewport: { width, height } }, kind === 'pack' || kind === 'storage' && width === 390), first = page.locator('.it-cell[data-key],.it-row[data-key]').first()
      if (await first.count()) await first.click()
      const off = await page.evaluate(() => { const bad = [], all = [...document.querySelectorAll('.it-pane,.it-card,.items>header,.items .it-btn,.it-is-hero .it-cell,.it-bench .it-cell')]
        for (const e of all) { const r = e.getBoundingClientRect(), clip = e.closest('.it-grid,.it-rows,.it-rack'); if (r.right > innerWidth + 1 && !e.closest('.it-tabs') || !clip && r.bottom > innerHeight + 1) bad.push(e.className + ' runs off') }
        for (const pane of document.querySelectorAll('.it-pane')) { const cells = [...pane.querySelectorAll('.it-cell')].map(e => e.getBoundingClientRect()); cells.forEach((a, i) => cells.slice(i + 1).forEach(b => { if (a.left < b.right && b.left < a.right && a.top < b.bottom + 1 && b.top < a.bottom + 1) bad.push('places overlap in ' + pane.className) })) }
        for (const row of document.querySelectorAll('.it-row')) if (row.scrollHeight > row.clientHeight + 1) bad.push('a line cuts its words')
        const art = document.querySelector('.it-is-hero .it-art')?.getBoundingClientRect(), hero = document.querySelector('.it-is-hero')?.getBoundingClientRect()
        if (art && (art.width < 88 || art.height < 88)) bad.push(`the person has ${Math.round(art.width)}x${Math.round(art.height)}`)
        if (art && !document.querySelector('.it-is-hero .it-place') && art.width < hero.width - 40) bad.push('nothing worn, but room kept for it')
        for (const p of document.querySelectorAll('.it-pane')) if (p.scrollHeight > p.clientHeight + 2 && !p.matches('.it-is-hero')) bad.push(p.className + ' spills over')
        return bad })
      assert.deepEqual([...new Set(off)], [], `${kind} at ${width}x${height}`)
      await page.screenshot({ path: join(output, `items-${kind}-${width}.png`) }); await page.context().close()
    }
  }))

  lap('pictures')
  // A mouse: wear by dropping on the person, store, take back, and a drop that is refused.
  const desk = await open('storage'), drag = async (page, from, to) => { const [x, y] = await mid(from), [X, Y] = await mid(to); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 8, y + 4); await page.mouse.move(X, Y, { steps: 6 }) }
  await drag(desk, cell(desk, 'bag', 'Lucky stone'), desk.locator('.it-is-hero .it-art'))
  assert.equal(await desk.locator('.it-can').count() > 1, true, 'places that take it light up'); await desk.screenshot({ path: join(output, 'items-drag.png') })
  await desk.mouse.up(); assert.equal((await has(desk, 'amulet')).slot, 'charm')
  await drag(desk, cell(desk, 'bag', 'Tonic'), pane(desk, 'vault')); await desk.mouse.up(); assert.ok(await has(desk, 'tonic', 'vault'))
  await drag(desk, cell(desk, 'vault', 'Tonic'), pane(desk, 'bag')); await desk.mouse.up(); assert.ok(await has(desk, 'tonic', 'bag'))
  const before = JSON.stringify(await state(desk))
  await drag(desk, cell(desk, 'bag', 'Berries'), at(desk, 'head')); await desk.mouse.up(); assert.equal(JSON.stringify(await state(desk)), before, 'berries are no hat')
  await drag(desk, cell(desk, 'bag', 'Berries'), pane(desk, 'vault')); await desk.keyboard.press('Escape'); await desk.mouse.up(); assert.equal(JSON.stringify(await state(desk)), before, 'Escape puts it back')
  assert.equal(await desk.locator('.items-ghost').count(), 0)

  lap('mouse')
  // Buying and selling across the counter. Too dear says so and takes nothing.
  const shop = await open('counter')
  await drag(shop, cell(shop, 'shop', 'Double barrel'), pane(shop, 'bag')); assert.match(await shop.locator('.items-ghost span').textContent(), /Buy for \$40/); await shop.mouse.up()
  assert.equal((await state(shop)).cash, 56); assert.ok(await has(shop, 'shotgun', 'bag'))
  await drag(shop, cell(shop, 'shop', 'Lever rifle'), pane(shop, 'bag')); assert.match(await shop.locator('.items-ghost span').textContent(), /\$29 more/); await shop.mouse.up(); assert.equal((await state(shop)).cash, 56)
  await drag(shop, cell(shop, 'bag', 'Lucky stone'), pane(shop, 'shop')); await shop.mouse.up(); assert.equal((await state(shop)).cash, 116)

  lap('counter')
  // Only the keyboard: walk to a thing, choose it, and press its button.
  const keys = await open('pack'); await cell(keys, 'bag', 'Tonic').focus()
  await keys.keyboard.press('ArrowDown'); await keys.keyboard.press('ArrowUp'); assert.match(await keys.evaluate(() => document.activeElement.ariaLabel), /^Tonic/)
  while (!/^Work gloves/.test(await keys.evaluate(() => document.activeElement.ariaLabel))) await keys.keyboard.press('ArrowRight')
  await keys.keyboard.press('Enter'); assert.match(await keys.locator('.it-card h3').textContent(), /Work gloves/); await keys.keyboard.press('Enter')
  assert.equal((await has(keys, 'gloves')).slot, 'hands', 'pressing twice wears it')
  assert.ok(await keys.evaluate(() => document.querySelector('.items').contains(document.activeElement)), 'the keyboard is still in the screen')
  await keys.keyboard.press('Escape'); assert.equal(await keys.evaluate(() => window.left), true)

  lap('keyboard')
  // Making: by recipe, and by trying parts on the bench.
  const book = await open('recipes'); await book.locator('.it-row', { hasText: 'Padded vest' }).click(); await book.locator('.it-card .it-btn.it-main').click(); assert.ok(await has(book, 'padded-vest', 'bag')); assert.equal((await has(book, 'leather', 'bag')).count, 3)
  const bench = await open('bench'); for (const part of ['Berries', 'Bottle']) { await drag(bench, cell(bench, 'bag', part), bench.locator('[data-drop=bench]')); await bench.mouse.up() }
  assert.equal(await bench.locator('.it-out').getAttribute('aria-label'), 'Makes Tonic'); await bench.getByRole('button', { name: 'Mix' }).click()
  assert.deepEqual((await bench.evaluate(() => window.wishes.at(-1))).do, 'mix')

  lap('making')
  // A finger: a short hold lifts, a swipe up scrolls and moves nothing, a tap chooses.
  const phone = await open('storage', 'wood', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), cdp = await phone.context().newCDPSession(phone)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  let [x, y] = await mid(cell(phone, 'bag', 'Leather')), [X, Y] = await mid(pane(phone, 'vault'))
  await touch('touchStart', x, y); await phone.waitForTimeout(260); assert.equal(await phone.locator('.items-ghost').count(), 1, 'a hold lifts it')
  for (let i = 1; i <= 8; i++) await touch('touchMove', x + (X - x) * i / 8, y + (Y - y) * i / 8)
  await touch('touchEnd'); await phone.waitForTimeout(80); assert.ok(await has(phone, 'leather', 'vault'))
  ;[x, y] = await mid(cell(phone, 'bag', 'Berries')); const same = JSON.stringify(await state(phone)), top = () => pane(phone, 'bag').evaluate(e => e.scrollTop), was = await top()
  await touch('touchStart', x, y); for (let i = 1; i <= 8; i++) { await touch('touchMove', x, y - i * 14); await phone.waitForTimeout(16) } await touch('touchEnd'); await phone.waitForTimeout(150)
  assert.equal(JSON.stringify(await state(phone)), same); assert.ok(await top() > was, 'a swipe scrolls the pack')
  await cell(phone, 'bag', 'Tonic').tap(); assert.match(await phone.locator('.it-card h3').textContent(), /Tonic/)
  assert.deepEqual(errors, [])
  console.log('Item screens: seven layouts at three sizes, and mouse, finger and keyboard. No page errors.')
} finally { await browser.close(); server.close(); rmSync(dir, { recursive: true, force: true }) }
