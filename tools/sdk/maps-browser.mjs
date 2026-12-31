// Opens the map table in a browser at desktop and phone size, looks at places and runs the code it hands out.
// It draws in 3D, so it needs a graphics chip.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))

const work = mkdtempSync(join(tmpdir(), 'xc-map-table-')), dir = join(work, 'page'), shots = 'dist/xcartridge-sdk/browser'
execFileSync(process.execPath, ['sdk/cli/bin.mjs', 'maps', dir])
mkdirSync(shots, { recursive: true })
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' }
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://x').pathname
  try { response.setHeader('content-type', TYPES[extname(path)] ?? 'text/html'); response.end(await readFile(join(dir, path === '/' ? 'index.html' : path))) } catch { response.writeHead(404).end() }
}).listen(0, '127.0.0.1')
await new Promise(done => server.on('listening', done))
const url = `http://127.0.0.1:${server.address().port}/`
const cache = join(homedir(), '.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(),
  ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
const browser = await chromium.launch({ executablePath, args: ['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
try {
  await Promise.all([['desk', { viewport: { width: 1300, height: 800 } }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]].map(async ([name, options]) => {
    const context = await browser.newContext(options), page = await context.newPage(), errors = [], phone = name === 'phone'
    page.setDefaultTimeout(20000)
    page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    const press = target => phone ? page.locator(target).tap() : page.locator(target).click()
    const settled = async () => { await page.evaluate(() => window.mapTable.ready()); await page.waitForTimeout(250) }
    const shot = async label => { await settled(); await page.screenshot({ path: `${shots}/maps-${name}-${label}.png` }) }
    const where = () => page.locator('#where').textContent(), here = () => page.evaluate(() => window.mapTable.here()), tools = async open => { if (phone && await page.locator('#tools').isVisible() !== open) await press('#fold') }
    // How many colours a small copy of the picture has. An empty picture has one or two.
    const colours = () => page.evaluate(() => { const { renderer, draw } = window.mapTable.view(); draw(); const c = Object.assign(document.createElement('canvas'), { width: 40, height: 40 }), x = c.getContext('2d'); x.drawImage(renderer.domElement, 0, 0, 40, 40); return new Set(new Uint32Array(x.getImageData(0, 0, 40, 40).data.buffer)).size })

    await page.goto(url); await page.waitForFunction(() => window.mapTable); await shot('town')
    assert.match(await where(), /^West town · \d+ × \d+ squares · \d+ doors$/)
    assert.ok(await colours() > 100, 'the town is drawn')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'nothing sticks out')

    // Through a door from the list, along the street on foot, and in again by the button.
    await tools(true)
    const door = await page.evaluate(() => window.mapTable.region().doors.find(d => d.name === 'Saloon').id)
    await press(`[data-door="${door}"]`); await tools(false); await shot('saloon')
    assert.equal((await here()).door, door)
    assert.match(await where(), /^Saloon/)
    assert.equal(await page.locator('#use').textContent(), 'Go outside')
    await press('#use'); await shot('street')
    assert.equal((await here()).door, null)
    const from = await page.evaluate(() => ({ ...window.mapTable.eye }))
    if (phone) {
      const cdp = await context.newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] })
      await touch('touchStart', 90, 600); await touch('touchMove', 90, 550); await page.waitForTimeout(500); await touch('touchEnd')
    } else { await page.locator('#view').click(); await page.keyboard.down('KeyW'); await page.waitForTimeout(500); await page.keyboard.up('KeyW') }
    const to = await page.evaluate(() => ({ ...window.mapTable.eye }))
    assert.ok(Math.hypot(to.x - from.x, to.y - from.y) > 0.8, 'the walker walks')

    // Look and feel: a ready style, one colour of my own, and back.
    await tools(true)
    const bright = () => page.evaluate(() => { const { renderer, draw } = window.mapTable.view(); draw(); const c = Object.assign(document.createElement('canvas'), { width: 20, height: 20 }), x = c.getContext('2d'); x.drawImage(renderer.domElement, 0, 0, 20, 20); return x.getImageData(0, 0, 20, 20).data.reduce((a, b) => a + b, 0) / 1600 })
    const before = await bright()
    await page.selectOption('#style', 'ashes'); await settled(); const dark = await bright()
    assert.ok(dark < before - 25, `ashes are darker: ${before} to ${dark}`)
    await page.locator('[data-style=Sky]').fill('#102030'); await page.locator('[data-style=Sky]').dispatchEvent('change'); await settled()
    assert.equal(await page.locator('#style').inputValue(), 'mine')
    assert.deepEqual((await page.evaluate(() => window.mapTable.style())).sky, ['#102030', '#8c6450'])
    assert.match(decodeURIComponent(page.url()), /style=.*#102030/)
    await tools(false); await shot('ashes'); await tools(true)
    await press('#plain'); await settled()
    assert.ok(Math.abs(await bright() - before) < 6, 'and back as it was')
    await tools(false)

    // One place on its own, with another look, and the code for it.
    await tools(true)
    await page.selectOption('[data-key=kind]', 'cave'); await page.selectOption('[data-key=look]', 'ice'); await page.selectOption('[data-key=lamps]', 'crystal')
    await press('#open'); await tools(false); await shot('ice')
    assert.ok(await colours() > 60, 'the cave is drawn')
    const code = await page.locator('#code').textContent(), file = join(dir, `code-${name}.mjs`)
    await writeFile(file, code.replace("'@xcartridge/places'", "'./places.mjs'") + '\nexport { map, here }\n')
    await writeFile(join(dir, 'places.mjs'), "import { places } from './sdk.js'\nexport const { makeRegion, withPlace, enterPlace, placeAt } = places\n")
    const mine = await import(pathToFileURL(file)), shown = await page.evaluate(() => { const { region, here } = window.mapTable; return import('./sdk.js').then(({ places }) => JSON.parse(JSON.stringify(places.placeAt(region(), here().door, here().level)))) })
    assert.deepEqual(JSON.parse(JSON.stringify(mine.map)), shown, 'the code gives the map on the screen')

    // The newest places: a harbor, a base in the desert, Main Street and a missile silo.
    for (const [label, era, setting, terrain] of [['harbor', 'modern', 'harbor', 'any'], ['base', 'modern', 'base', 'desert'], ['mainstreet', 'mainstreet', 'downtown', 'any']]) {
      await tools(true); await page.selectOption('[data-key=setting]', setting); await page.selectOption('[data-key=terrain]', terrain); await page.selectOption('[data-key=era]', era); await settled(); await tools(false); await shot(label)
      assert.ok(await colours() > 80, label + ' is drawn'); assert.match(await where(), new RegExp(`^${era === 'mainstreet' ? 'Main Street' : 'Modern'} ${setting}`))
    }
    await tools(true); await page.selectOption('[data-key=kind]', 'military'); await page.selectOption('[data-key=look]', ''); await page.selectOption('[data-key=lamps]', ''); await press('#open'); await tools(false); await shot('military')
    assert.ok(await colours() > 40, 'an army room is drawn')
    await tools(true); await page.selectOption('[data-key=setting]', 'town'); await page.selectOption('[data-key=terrain]', 'any'); await settled()

    // Another town, the check of every door, and the address opens the same map again.
    await tools(true)
    await page.selectOption('[data-key=era]', 'modern'); await page.selectOption('[data-key=light]', 'night'); await settled()
    if (!phone) await press('#above')
    await press('#check'); await page.waitForFunction(() => /every floor behind them/.test(document.querySelector('#said').textContent)); await shot('modern')
    // High on the desktop, drawn in ink, and a long alley. The view changes and the map stays.
    const town = await where()
    await page.selectOption('[data-key=light]', 'day'); if (!phone) await page.selectOption('[data-key=quality]', 'high')
    await page.selectOption('#style', 'comic'); await settled()
    assert.equal(await where(), town)
    assert.ok(await colours() > 60, 'the comic town is drawn')
    for (const drawn of ['cel', 'toon']) { await page.selectOption('#style', drawn); await settled(); assert.ok(await colours() > 60, `the ${drawn} town is drawn`) }
    await page.selectOption('#style', 'comic'); await settled()
    // Crooked houses change the picture and not the map.
    const straight = await page.locator('#view').screenshot(), crooked = page.locator('[data-style="Crooked houses"]')
    await crooked.fill('1'); await crooked.dispatchEvent('change'); await settled(); await shot('crooked')
    assert.deepEqual([(await page.evaluate(() => window.mapTable.style())).exaggerate, await where()], [1, town])
    assert.ok(!straight.equals(await page.locator('#view').screenshot()), 'the houses are crooked')
    await page.selectOption('[data-key=setting]', 'alley'); await settled(); await shot('comic-alley')
    assert.match(await where(), /^Modern alley/)
    // Noir leaves four inks, in a storm and in a room, and going back to colour brings the colours back.
    const inks = () => page.evaluate(() => { const { renderer, draw } = window.mapTable.view(); draw(); const gl = renderer.getContext(), w = renderer.domElement.width, h = renderer.domElement.height, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); const n = {}; for (const c of new Uint32Array(d.buffer)) n[c] = (n[c] ?? 0) + 1; return Object.values(n).sort((a, b) => b - a).slice(0, 4).reduce((a, b) => a + b, 0) / (w * h) })
    await page.selectOption('[data-key=setting]', 'town'); await page.selectOption('[data-key=light]', 'storm'); await settled(); await shot('storm'); assert.ok(await inks() < 0.5, 'a storm in colour')
    await page.selectOption('[data-style=Print]', 'pulp'); await settled(); await shot('noir'); assert.ok(await inks() > 0.97, 'noir prints in four inks'); assert.equal((await page.evaluate(() => window.mapTable.style())).noir.ink, 'pulp')
    // A factory: up the stairs to the catwalk on foot, and the hall as a map of its own.
    await page.selectOption('[data-key=kind]', 'factory'); await press('#open'); await settled(); assert.ok(await inks() > 0.97, 'and inside'); await page.selectOption('[data-style=Print]', ''); await settled(); assert.ok(await inks() < 0.6, 'and colour again')
    const climbed = await page.evaluate(async () => {
      const { places } = await import('./sdk.js'), { eye, region, here } = window.mapTable, { deck } = places.placeAt(region(), here().door), s = deck.stairs[0], dx = Math.sign(s.head.x - s.foot.x), dy = Math.sign(s.head.y - s.foot.y)
      Object.assign(eye, { x: s.x + s.w / 2 - dx * (s.w / 2 + 0.5), y: s.y + s.h / 2 - dy * (s.h / 2 + 0.5), z: 0, yaw: Math.atan2(dy, dx) }); return deck.height
    })
    const up = () => page.waitForFunction(high => window.mapTable.eye.z === high, climbed, { timeout: 15000 }) // a slow computer walks slower
    if (phone) { await tools(false); const cdp = await context.newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] }); await touch('touchStart', 90, 600); await touch('touchMove', 90, 540); await up(); await touch('touchEnd'); await tools(true) }
    else { await page.locator('#view').click(); await page.keyboard.down('KeyW'); await up(); await page.keyboard.up('KeyW') }
    await page.evaluate(() => Object.assign(window.mapTable.eye, { yaw: window.mapTable.eye.yaw + Math.PI * 0.8, pitch: -0.45 })); await page.waitForTimeout(300) // turned to look back over the hall
    await shot('catwalk'); assert.equal(await page.evaluate(() => window.mapTable.eye.z), climbed, 'the walker stands on the catwalk')
    await page.selectOption('[data-key=setting]', 'factory'); await settled(); await shot('factory'); assert.match(await where(), /^Modern factory/); assert.ok(await colours() > 60, 'the factory is drawn')
    // Ground with hills: over the edge of a trench with the button or the space bar, and out again.
    await page.selectOption('[data-key=setting]', 'battlefield'); await settled(); await shot('battlefield'); assert.match(await where(), /^Modern battlefield/); assert.ok(await colours() > 60, 'the battlefield is drawn')
    assert.deepEqual([await page.locator('[data-key=flooding]').isVisible() || phone, await page.locator('[data-key=halls]').isVisible()], [true, false])
    await tools(true); await page.selectOption('[data-key=flooding]', 'wet'); await settled(); await press('#walk'); await settled(); await tools(false)
    const edge = await page.evaluate(async () => {
      const { places } = await import('./sdk.js'), { eye, region } = window.mapTable, { map, town } = region(), W = town.width
      for (const c of Object.keys(town.battlefield.trenches).map(Number)) {
        const x = (c % W) * 2 + 1, y = Math.floor(c / W) * 2 + 1, over = places.vault(map, { x, y }, 0, -1)
        if (over && places.groundAt(map, x, y) < -1.8) { Object.assign(eye, { x: over.x, y: over.y, z: over.z, yaw: Math.PI / 2, pitch: -0.3 }); return over.z }
      }
    })
    const jump = async text => { await page.waitForFunction(t => !document.querySelector('#use').hidden && document.querySelector('#use').textContent === t, text); if (phone) await press('#use'); else await page.keyboard.press('Space'); return page.evaluate(async () => { const { eye } = window.mapTable, from = eye.z; for (let z = from, calm = 0, n = 0; calm < 12 && n < 600; n++) { await new Promise(requestAnimationFrame); calm = eye.z === z && z !== from ? calm + 1 : 0; z = eye.z } return eye.z }) } // until they have landed, however slow the picture is
    assert.ok(await jump('Jump down') < -1.8, 'in the trench'); await page.evaluate(() => Object.assign(window.mapTable.eye, { yaw: -Math.PI / 2 }))
    assert.ok(Math.abs(await jump('Climb out') - edge) < 0.4, 'and out again'); await page.evaluate(() => Object.assign(window.mapTable.eye, { yaw: Math.PI / 2, pitch: -0.35 })); await shot('trench'); await tools(true)
    for (const setting of ['camp', 'harbor', 'forest', 'jungle']) { await page.selectOption('[data-key=setting]', setting); await settled(); await shot(setting); assert.ok(await colours() > 60, `the ${setting} is drawn`) }
    // Open land: every landscape is drawn. A tap blows up, clears, and says where a house fits, and the camera never moves.
    await press('#above'); await page.selectOption('[data-key=setting]', 'openland'); await page.selectOption('[data-key=water]', 'river'); await settled(); await shot('openland'); assert.match(await where(), /^Modern open land · 144 × 104 squares · 0 doors$/)
    for (const [key, value] of [['hills', 'hilly'], ['terrain', 'desert'], ['terrain', 'alien']]) { await page.selectOption(`[data-key=${key}]`, value); await settled(); assert.ok(await colours() > 60, `${value} open land is drawn`) }
    await shot('alien')
    const tapped = async (how, find, room = 0) => {
      await tools(true); await page.selectOption('#tap', how); await tools(false)
      const at = await page.evaluate(async ([find, room]) => {
        const { places } = await import('./sdk.js'), { region, view, bird } = window.mapTable, { map, town } = region(), { camera, renderer } = view(), box = renderer.domElement.getBoundingClientRect()
        // The square of that kind nearest to the middle of the picture that a tap really reaches: nothing tall or no panel in front of it.
        const all = map.tiles.flatMap((row, y) => row.flatMap((t, x) => t === places.TILE[find] ? [[x, y]] : [])).sort((a, b) => Math.hypot(a[0] - bird.x, a[1] - bird.y) - Math.hypot(b[0] - bird.x, b[1] - bird.y))
        // What is left of it has to be in reach as well, so nothing tall stands close in front either.
        const tall = [places.TILE.TREE, places.TILE.WALL, places.TILE.RAMPART], open = (x, y) => Array.from({ length: 12 }, (_, i) => y + 2 + i).every(j => [-2, -1, 0, 1, 2].every(i => !tall.includes(map.tiles[j]?.[x + i])))
        let p; if (!all.some(([x, y]) => {
          if (find !== 'WALL' && !open(x, y)) return false
          p = camera.position.clone().set((x + 0.5) / 2, places.groundAt(map, x + 0.5, y + 0.5) / 2 + 0.02, (y + 0.5) / 2).project(camera)
          const at = [box.left + (p.x + 1) / 2 * box.width, box.top + (1 - p.y) / 2 * box.height], hit = document.elementFromPoint(...at)?.closest('#view') && window.mapTable.under(...at)
          return hit && map.tiles[hit.y][hit.x] === places.TILE[find] && (!room || places.canPlaceAt(region(), hit.x - 6, hit.y - 3, 'barracks'))
        })) throw Error('no tap reaches ' + find)
        return { x: box.left + (p.x + 1) / 2 * box.width, y: box.top + (1 - p.y) / 2 * box.height, eye: camera.matrixWorld.elements.join(), pieces: view().scene.children.length }
      }, [find, room])
      if (phone) await page.touchscreen.tap(at.x, at.y); else await page.mouse.click(at.x, at.y)
      await settled()
      if (how === 'blast') { await shot('falling'); await page.waitForFunction(n => window.mapTable.view().scene.children.length === n, at.pieces) } // what was hit comes down, and is gone
      assert.deepEqual(await page.evaluate(() => { const { camera, scene } = window.mapTable.view(); return [camera.matrixWorld.elements.join(), scene.children.length] }), [at.eye, at.pieces], `${how}: the camera stays, and nothing is left behind`)
    }
    const count = tile => page.evaluate(async t => { const { places } = await import('./sdk.js'); return window.mapTable.region().map.tiles.flat().filter(v => v === places.TILE[t]).length }, tile), trees = await count('TREE')
    await tapped('blast', 'TREE'); assert.deepEqual([await count('TREE'), await count('RUBBLE')], [trees - 4, 4], 'one tree is rubble')
    await tapped('blast', 'GRASS'); assert.equal(await count('CRATER'), 4); await shot('blown-up'); await tapped('bulldoze', 'CRATER'); await tapped('bulldoze', 'RUBBLE')
    assert.deepEqual([await count('CRATER'), await count('RUBBLE')], [0, 0], 'and cleared away')
    await tapped('blast', 'WATER'); assert.equal(await where(), 'Nothing here breaks.'); await tapped('fits', 'WATER'); assert.equal(await where(), 'No house of 4 by 4 squares fits here.')
    // The code it hands out makes the same map again.
    const same = () => page.evaluate(async () => { const { places } = await import('./sdk.js'), text = document.querySelector('#code').textContent.replace(/^import .*$/m, '') + '\nreturn region'; return JSON.stringify(new Function('makeRegion', 'destroyAt', 'buildAt', text)(places.makeRegion, places.destroyAt, places.buildAt).map.tiles) === JSON.stringify(window.mapTable.region().map.tiles) })
    assert.match(await page.locator('#code').textContent(), /import { makeRegion, destroyAt }/); assert.ok(await same(), 'the code gives this map')
    // A building goes up where the tap was, is drawn, and comes down again.
    const built = () => page.evaluate(() => (window.mapTable.region().town.placed ?? []).map(b => b.kind + (b.ruined ? ' wreck' : '')))
    await page.evaluate(() => { document.querySelector('[data-key=bases]').value = 'large'; document.querySelector('[data-key=bases]').onchange() }); await settled()
    const drawn = () => page.evaluate(() => window.mapTable.view().renderer.info.render.triangles), bare = await drawn()
    await tapped('build', 'GRASS', 1); assert.deepEqual(await built(), ['barracks']); assert.ok(await drawn() > bare, 'the barracks are in the picture'); await shot('built')
    assert.match(await page.locator('#code').textContent(), /import { makeRegion, buildAt }/); assert.ok(await same(), 'the code builds it too')
    await tapped('build', 'WATER'); assert.match(await where(), /no room here/); await tapped('blast', 'WALL'); assert.deepEqual(await built(), ['barracks wreck']); await shot('wreck'); await tapped('bulldoze', 'RUBBLE'); assert.deepEqual(await built(), []); assert.ok(await same(), 'and takes it away')
    await tools(true); await page.selectOption('[data-key=size]', 'vast'); await settled(); assert.match(await where(), / · 408 × 294 squares/); assert.ok(await colours() > 60, 'the largest is drawn'); await shot('vast')
    // Back in a town the sizes and the ground of open land are gone. A house goes with its door.
    await page.selectOption('[data-key=setting]', 'town'); await settled(); assert.deepEqual(await page.evaluate(() => ['size', 'terrain'].map(k => document.querySelector(`[data-key=${k}]`).value)), ['huge', 'any'])
    await page.selectOption('[data-key=size]', 'small'); await settled()
    const doors = () => page.evaluate(() => [window.mapTable.region().doors.length, document.querySelectorAll('#doors li').length]), [some] = await doors()
    await tapped('blast', 'WALL'); const [left, listed] = await doors(); assert.deepEqual([left, listed], [some - 1, some - 1], 'the door is gone from the list as well'); assert.ok(await colours() > 60, 'the town is drawn'); await shot('town-hit'); assert.ok(await same(), 'the code gives this town')
    // The road round every car is blown up, and every fifth car. The others still stand where the rules have them, and point the way they did.
    await tools(true); await page.selectOption('[data-key=setting]', 'downtown'); await settled()
    const cars = await page.evaluate(async () => {
      const { places } = await import('./sdk.js'), { region, view } = window.mapTable, r = region(), v = view(), round = n => Math.round(n * 100) / 100, { tiles } = r.town
      const drawn = () => { const out = []; v.scene.traverse(o => { if (o.isInstancedMesh && o.userData.block === 'vehicles') for (let i = 0; i < o.count; i++) { const m = o.instanceMatrix.array.slice(i * 16, i * 16 + 16); out.push([m[12] * 2, m[14] * 2, m[0], m[2]].map(round).join()) } }); return out }
      const before = new Set(drawn()), all = [...r.vehicles], hits = all.flatMap((c, n) => [...n % 5 ? [] : [[c.x, c.y]], ...[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([i, j]) => [c.tile[0] + i, c.tile[1] + j]).filter(([i, j]) => tiles[j]?.[i] === places.TILE.ROAD).map(([i, j]) => [i * 2 + 1, j * 2 + 1])])
      await v.redraw(hits.flatMap(([x, y]) => places.destroyAt(r, x, y)))
      const now = drawn(), bare = { ...r.town, before: undefined }
      return { all: all.length, left: r.vehicles.length, atRisk: r.vehicles.filter(c => places.vehicleAt(bare, ...c.tile).turn !== c.turn).length, turned: now.filter(c => !before.has(c)).length, astray: r.vehicles.filter(c => !now.some(d => d.startsWith([c.x, c.y].map(round).join() + ','))).length }
    })
    assert.ok(cars.left < cars.all && cars.atRisk > 0, 'some would turn if nothing remembered the road: ' + JSON.stringify(cars)); assert.deepEqual([cars.turned, cars.astray], [0, 0], 'cars that still stand do not turn or move: ' + JSON.stringify(cars))
    // A hit while somebody is inside shows when they come out, the same as for somebody who saw it happen.
    const [seen, later, untouched] = await page.evaluate(async () => {
      const { places } = await import('./sdk.js'), v = window.mapTable.view(), ask = { seed: 9, era: 'west', size: 'small' }, sum = () => { let n = 0, all = 0; v.scene.traverse(o => { if (o.isMesh && o.userData.block !== undefined) { const p = o.geometry.attributes.position; n++; all += p.count; for (let i = 0; i < p.array.length; i += 7) all += Math.abs(p.array[i]) } }); return [n, Math.round(all)].join() }
      const hit = r => r.doors.filter(d => !d.hatch).slice(0, 3).flatMap(d => { const b = r.town.buildings[Number(d.id.slice(1))]; return places.destroyAt(r, b.x * 2 + 2, b.y * 2 + 2) })
      const a = places.makeRegion(ask); await v.show(a, a.start); const whole = sum(); await v.redraw(hit(a)); const out = sum()
      const b = places.makeRegion(ask), door = b.doors.findLast(d => d.place && !d.hatch).id; await v.show(b, b.start); await v.show(b, { door, level: 0 }); await v.redraw(hit(b)); await v.show(b, b.start); const back = sum()
      await v.show(window.mapTable.region(), window.mapTable.here()); return [out, back, whole]
    })
    assert.equal(later, seen); assert.notEqual(seen, untouched)
    await page.selectOption('#tap', '')
    await page.selectOption('[data-key=setting]', 'industrial'); await page.selectOption('[data-key=halls]', 'open'); await settled(); await shot('halls')
    assert.ok(await page.evaluate(() => window.mapTable.region().town.buildings.some(b => b.hall)), 'the halls are open')
    // Three places asked for at once leave one standing.
    assert.equal(await page.evaluate(async () => {
      const { view, region, here } = window.mapTable, v = view(), r = region(), door = r.doors.find(d => d.place).id
      await Promise.all([v.show(r, { door, level: 0 }), v.show(r, r.start), v.show(r, { door, level: 0 }), v.show(r, here())])
      return v.scene.children.filter(o => o.isGroup && o !== v.actors).length
    }), 1)
    const link = page.url(), text = await where()
    await page.goto('about:blank'); await page.goto(link); await page.waitForFunction(() => window.mapTable); await settled()
    assert.equal(await where(), text)
    // Nonsense in the address is left out, not shown.
    await page.goto('about:blank'); await page.goto(url + '#era=space&seed=-4&kind=cheese&vehicles=9&look=__proto__&style=%7B%22sky%22%3A5%7D'); await page.waitForFunction(() => window.mapTable); await settled()
    assert.match(await where(), /^West town/)
    assert.deepEqual(errors, [])
    await context.close()
    console.log('maps', name, 'ok')
  }))
} finally { await browser.close(); server.close(); rmSync(work, { recursive: true, force: true }) }
