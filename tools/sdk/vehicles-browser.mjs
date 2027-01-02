// Tries the vehicles in a real browser: does the picture stand where the rules say, do the tracks roll without sliding, the styles, fire and
// smoke, the wreck, and what is left when they go. It also makes pictures to look at, of the aircraft as well.
//   node tools/sdk/vehicles-browser.mjs
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const work = mkdtempSync(join(tmpdir(), 'vehicles-')), shots = 'dist/xcartridge-sdk/browser'; mkdirSync(shots, { recursive: true })
await build({ stdin: { contents: "export * as rules from './sdk/vehicles/index.ts'; export * as view from './sdk/vehicles-view/index.ts'; export * as folk from './sdk/people/index.ts'; export * as THREE from './sdk/examples-city-fps/three.js'; export { GLTFLoader } from './sdk/examples-city-fps/three.js'", resolveDir: '.', loader: 'ts' }, bundle: true, format: 'esm', outfile: join(work, 'page.js'), logLevel: 'error' })
const type = { '.js': 'text/javascript', '.json': 'application/json' }
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path === '/page.js' ? join(work, path) : path.startsWith('/people/') ? join('packages/people/art', path.slice(8)) : join('packages/vehicles/art', path.replace(/^\/broken/, ''))
  if (path === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end('<link rel="icon" href="data:,"><body style="margin:0"><script type="module">import * as all from "./page.js"; window.all = all</script>')
  if (path.startsWith('/broken') && path.endsWith('.glb') || !existsSync(file)) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': type[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const cache = join(homedir(), '.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(), ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
const browser = await chromium.launch({ executablePath, args: ['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), failed = [], errors = []
const check = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? '  ' + more : ''}`); if (!ok) failed.push(name) }
/** One page of its own for each part, so they run side by side. */
async function part(run, arg) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  page.setDefaultTimeout(50000); page.on('pageerror', e => errors.push(String(e)))
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => window.all)
  await page.evaluate(() => {
    const { THREE, GLTFLoader, rules, view } = window.all, renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), UNIT = 1.2
    renderer.setSize(400, 400); document.body.append(renderer.domElement); scene.background = new THREE.Color('#808080'); scene.add(new THREE.HemisphereLight('#fff', '#999', 3))
    /** From the side, 20 metres wide: x of the map to the right, the ground at the middle of the picture. */
    const side = new THREE.OrthographicCamera(-10 / UNIT, 10 / UNIT, 10 / UNIT, -10 / UNIT, 0.1, 100); side.position.set(0, 0, 40)
    const pixels = camera => { const gl = renderer.getContext(), w = renderer.domElement.width, h = renderer.domElement.height, d = new Uint8Array(w * h * 4); renderer.render(scene, camera); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); return { d, w, h } }
    window.t = { THREE, rules, view, renderer, scene, side, UNIT, load: more => view.loadVehicles({ THREE, GLTFLoader, renderer, art: './', quality: 'low', unit: UNIT, ...more }), pixels,
      /** What is not background: how much, its edges in metres from the middle, and its average colour. */
      seen(camera = side) { const { d, w, h } = pixels(camera), s = [0, 0, 0]; let n = 0, x0 = w, x1 = -1, y0 = h, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (Math.abs(d[i] - 128) + Math.abs(d[i + 1] - 128) + Math.abs(d[i + 2] - 128) <= 24) continue; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let k = 0; k < 3; k++) s[k] += d[i + k] } const m = v => +((v / w - 0.5) * 20).toFixed(2); return { n, left: m(x0), right: m(x1 + 1), low: m(y0), high: m(y1 + 1), rgb: s.map(v => Math.round(v / Math.max(1, n))) } },
      hash(camera = side) { let a = 0; for (const v of pixels(camera).d) a = (a * 31 + v) | 0; return a },
      /** Every moving part of it, tracks and wheels too, as text. */
      pose(v) { v.root.updateMatrixWorld(true); const out = []; v.root.traverse(o => { if (o.name && !/blast/.test(o.name)) out.push(o.name, ...o.matrixWorld.elements.map(n => n.toFixed(5))); if (o.isSkinnedMesh) for (const b of o.skeleton.bones) out.push(...b.matrixWorld.elements.map(n => n.toFixed(5))) }); return out.join() },
      bones(v) { let b; v.root.traverse(o => { if (o.isSkinnedMesh) b = o.skeleton.bones }); return b }, part(v, name) { let p; v.root.traverse(o => { if (o.name === name) p ??= o }); return p } }
  })
  try { return await page.evaluate(run, arg) } finally { await page.close() }
}
const kinds = ['sherman', 'panther', 't72', 'm1a1', 'bradley', 'bmp2', 'humvee'], draws = {}
const planes = ['hind', 'apache', 'spitfire', 'bf109', 'zero', 'b17', 'a10', 'f35', 'mig27', 'p51', 'p38', 'fw190', 'f14', 'f16', 'f18', 'su27', 'su35', 'mig31', 'j20'], others = ['avenger', 'tow', 'jeep', 'halftrack', 'hovertank', 'skimmer']
try {
  await Promise.all([
    ...[kinds.slice(0, 4), kinds.slice(4)].map(some => part(async some => {
      const lib = await t.load(), out = {}, { rules, UNIT } = t
      for (const kind of some) {
        const v = lib.make(kind), k = rules.VEHICLES[kind], r = out[kind] = {}, put = (s, dt) => v.move(s, dt)
        t.scene.add(v.root); let s = rules.makeVehicle(kind, { x: 0, y: 0 }); put(s); const early = v.muzzle(); await v.ready; r.early = early === null
        // Standing still, from the side: the numbers of the rules and the edges of the picture.
        r.seen = t.seen(); r.calls = t.renderer.info.render.calls; r.triangles = t.renderer.info.render.triangles
        r.want = { left: -k.size.back, right: Math.max(k.size.front, k.mount.ahead + k.gun.ahead + k.gun.long) }
        // Anywhere, on a slope, with the turret turned: the end of the barrel is where the shot starts.
        const ground = { groundAt: (x, y) => 0.1 * x - 0.06 * y }, trip = rules.makeVehicle(kind, { x: 3, y: -2, yaw: 0.8 }, ground); r.off = 0
        for (let i = 0; i < 400; i++) { rules.stepVehicle(trip, { drive: 0.5, turn: 0.4, aim: { x: 40, y: -35, z: 6 } }, 1 / 60, ground); if (i % 80 === 79) { /* The springs only move the picture, by up to 15 cm. */ put({ ...trip, speed: 0, dip: 0 }); const m = v.muzzle(), shot = rules.fire({ ...trip, since: 99 }); r.off = Math.max(r.off, Math.hypot(m.x - shot.x, m.y - shot.z, m.z - shot.y) * UNIT) } }
        // The same numbers, after others, after a save, and in a vehicle that has just come.
        trip.since = 0.1; put(trip); const first = t.pose(v), save = JSON.stringify(trip); for (let i = 0; i < 200; i++) rules.stepVehicle(trip, { drive: -1, turn: -1, aim: null }, 1 / 60, ground); put(trip); r.other = t.pose(v) !== first; put(JSON.parse(save)); r.same = t.pose(v) === first
        const twin = lib.make(kind); twin.move(JSON.parse(save)); await twin.ready; r.twin = t.pose(twin) === first; twin.dispose()
        // The links that lie on the ground stay where they are while it drives over them. Two wheels or tracks turn against each other on the spot.
        if (k.steer) {
          const run = rules.makeVehicle(kind, { x: 0, y: 0 }); r.slide = 0; r.links = 0
          const low = () => { v.root.updateMatrixWorld(true); return t.bones(v).slice().map((b, i) => [i, b.matrixWorld.elements[13], (b.matrixWorld.elements[14] / UNIT + run.x) * UNIT]) }
          for (let i = 0; i < 240; i++) rules.stepVehicle(run, { drive: 0.5 }, 1 / 60)
          put(run); let last = low(); const floor = Math.min(...last.map(l => l[1]))
          for (let i = 0; i < 30; i++) { rules.stepVehicle(run, { drive: 0.5 }, 1 / 60); put(run); const now = low(); for (const [b, y, x] of now) { const was = last[b]; if (y < floor + 0.02 && was[1] < floor + 0.02 && Math.abs(x - was[2]) < 0.5) { r.slide = Math.max(r.slide, Math.abs(x - was[2])); r.links++ } } last = now }
          r.pace = run.speed * UNIT / 60
        } else {
          const run = { ...s, left: 0, right: 0 }, turn = () => { put(run); return t.bones(v).map(b => b.matrixWorld.elements.slice(4, 7).map(n => n.toFixed(4)).join()) }; const a = turn(); run.left = run.right = 0.3; const b = turn(); run.wheel = 0.4; const c = turn(); r.wheels = a.filter((x, i) => x !== b[i]).length; r.steered = b.filter((x, i) => x !== c[i]).length
        }
        // Knocked out: the turret comes down where it lies, and the picture is the same whenever it is loaded.
        s = rules.makeVehicle(kind, { x: 0, y: 0 }); s.turret = 1; put(s); rules.destroy(s, 60); put(s); r.wreck = t.seen(); r.wreckCalls = t.renderer.info.render.calls; const cold = t.pose(v)
        s.wreck = 0.4; put(s); r.flies = t.pose(v) !== cold; s.wreck = 61; put(s); r.lies = t.pose(v) === cold; rules.repair(s); put(s); r.whole = t.seen().n
        v.dispose()
      }
      lib.dispose(); return out
    }, some).then(out => { for (const [kind, r] of Object.entries(out)) {
      const n = (...a) => a.map(v => v.toFixed(2)).join('/')
      draws[kind] = [r.calls, r.wreckCalls, r.triangles]
      check(`${kind}: stands on the ground and is as long as the rules say`, r.early && Math.abs(r.seen.low) < 0.08 && Math.abs(r.seen.left - r.want.left) < 0.25 && Math.abs(r.seen.right - r.want.right) < 0.2, `${n(r.seen.low, r.seen.high, r.seen.left, r.seen.right)}, rules ${n(r.want.left, r.want.right)}`)
      check(`${kind}: the barrel ends where the shot starts`, r.off < 0.05, r.off.toFixed(3) + ' m')
      check(`${kind}: the same numbers give the same pose, also after a save and in a new one`, r.other && r.same && r.twin, JSON.stringify([r.other, r.same, r.twin]))
      if (r.pace) check(`${kind}: the links on the ground do not slide`, r.links > 100 && r.slide < r.pace * 0.15, `${(r.slide * 1000).toFixed(1)} mm of ${(r.pace * 1000).toFixed(0)} in a frame, ${r.links} links`)
      else check(`${kind}: four wheels roll and two steer`, r.wheels === 4 && r.steered === 2, `${r.wheels} ${r.steered}`)
      // The turret of the T-72 lies upside down, with its machine gun in the ground.
      check(`${kind}: the wreck lies on the ground, its turret flew there, and it comes back whole`, r.wreck.n > 2000 && r.wreck.low > -0.55 && r.flies && r.lies && Math.abs(r.whole - r.seen.n) < r.seen.n * 0.2, `${n(r.wreck.low, r.wreck.high)} ${r.flies} ${r.lies}`)
      check(`${kind}: few draw calls`, r.calls <= 6 && r.wreckCalls <= 6, `${r.calls} whole, ${r.wreckCalls} wrecked, ${r.triangles} triangles`)
    } }),
    ),
    // The styles, and back again. And what a shot, a hit and a repair leave in the picture.
    part(async () => {
      const lib = await t.load(), { rules } = t, v = lib.make('sherman'), s = rules.makeVehicle('sherman', { x: 0, y: 0 }), out = { looks: {} }
      t.scene.add(v.root); v.move(s); await v.ready; const plain = t.hash(); out.looks.regular = t.seen().rgb
      for (const style of ['comic', 'toon', 'mainstreet']) { lib.restyle(style); out.looks[style] = t.seen().rgb; out[style] = t.hash() }
      for (const noir of ['classic', 'neon', '#22aa44']) { lib.restyle('comic', noir); out.looks[noir] = t.seen().rgb; out[noir] = t.hash() }
      lib.restyle('regular', null); out.back = t.hash() === plain
      const bare = t.seen(), fired = rules.fire(s); v.move(s, 0); const loadedSave = lib.make('sherman'); loadedSave.move(s, 0); await loadedSave.ready; v.root.visible = false; t.scene.add(loadedSave.root); loadedSave.move(s, 0); const quiet = t.seen(); loadedSave.dispose(); v.root.visible = true
      out.quiet = Math.abs(quiet.right - bare.right) < 0.5
      const flash = t.seen(); out.flash = [bare.right, flash.right, fired.x * t.UNIT]; for (let i = 0; i < 300; i++) { rules.stepVehicle(s, {}, 1 / 60); v.move(s, 1 / 60) } out.clear = t.hash() === plain
      rules.destroy(s); for (let i = 0; i < 90; i++) { rules.stepVehicle(s, {}, 1 / 60); v.move(s, 1 / 60) } const burning = t.seen(); out.fire = [bare.high, burning.high]
      for (let i = 0; i < 60 * 34; i++) { rules.stepVehicle(s, {}, 1 / 60); v.move(s, 1 / 60) } out.out = t.seen().high; rules.repair(s); v.move(s, 1 / 60); out.repaired = t.hash() === plain
      const b = lib.blasts(); t.scene.add(b.root); b.boom({ x: 5, y: 0.2, z: 0 }, 1.5); b.update(1 / 60); b.update(0.1); out.boom = t.seen().right; for (let i = 0; i < 400; i++) b.update(1 / 60); out.gone = t.hash() === plain; b.puff({ x: 5, y: 0, z: 0 }); b.update(1 / 60); out.puff = t.hash() !== plain
      return out
    }).then(out => {
      const all = [out.comic, out.toon, out.classic, out.neon, out['#22aa44']], grey = ([r, g, b]) => Math.abs(g - b)
      check('every style is another picture, main street is toon, and regular comes back', new Set(all).size === 5 && out.mainstreet === out.toon && out.back, JSON.stringify(out.looks)); check('noir takes the colour out', grey(out.looks.classic) < 14, String(out.looks.classic))
      check('a shot flashes at the end of the barrel and its smoke goes away', out.flash[1] > out.flash[0] + 0.5 && Math.abs(out.flash[2] - out.flash[0]) < 0.2 && out.clear, out.flash.map(n => n.toFixed(2)).join('/') + ' ' + out.clear); check('loading a save does not fire', out.quiet)
      check('a wreck burns, goes out, and a repair clears the smoke', out.fire[1] > out.fire[0] + 1 && out.out < out.fire[1] && out.repaired, [...out.fire, out.out].map(n => n.toFixed(2)).join('/') + ' ' + out.repaired); check('explosions and dust anywhere', out.boom > 6 && out.gone && out.puff, String(out.boom))
    }),
    // What stays behind: nothing, whatever the styles and levels in between.
    part(async () => {
      const { rules, renderer } = t, count = () => { const { geometries, textures } = renderer.info.memory; return `${geometries}/${textures}` }, out = { counts: [] }
      // Two equal vehicles that load at the same moment can each fetch a picture, so their number may differ by one for each of the six. More is a leak.
      const grew = (a, b) => { const [[g, t], [h, u]] = [a, b].map(n => n.split('/').map(Number)); return g !== h || Math.abs(t - u) > 6 }
      t.scene.add(new t.THREE.Mesh(new t.THREE.PlaneGeometry(1, 1), new t.THREE.MeshStandardMaterial())); t.seen(); out.counts.push(count())
      for (let round = 0; round < 3; round++) {
        const lib = await t.load({ style: round ? 'comic' : 'regular' }), names = ['sherman', 'sherman', 'humvee', 'f35', 'apache', 'hovertank'], all = names.map(k => lib.make(k)), states = names.map((k, i) => rules.VEHICLES[k] ? rules.makeVehicle(k, { x: i * 4 - 4, y: 0 }) : rules.makeAircraft(k, { x: i * 4 - 12, y: 0, z: 5 })), show = dt => { all.forEach((v, i) => v.move(states[i], dt)); return t.seen() }, settle = async () => { for (let same = 0, last = '', i = 0; same < 6 && i < 60; i++) { await new Promise(r => setTimeout(r, 60)); show(0); same = count() === last ? same + 1 : 0; last = count() } } /* pictures arrive when they like */
        const b = lib.blasts(); t.scene.add(...all.map(v => v.root), b.root); await Promise.all(all.map(v => v.ready)); show(0); if (!round) out.low = count()
        rules.fire(states[0]); rules.destroy(states[1]); b.boom({ x: 0, y: 0, z: 0 }); b.update(0.02); show(0.02); lib.restyle('toon', 'steel'); show(0.02); await lib.setQuality('high'); await settle(); show(0.02); if (!round) out.mid = count(); await lib.setQuality('low'); await settle(); show(0.02); if (!round) out.again = count(); await lib.setQuality('high'); await settle(); show(0.02); if (!round && grew(out.mid, count())) out.mid += ' then ' + count(); await lib.setQuality('low'); await settle(); show(0.02); if (!round && grew(out.again, count())) out.again += ' then ' + count()
        const early = lib.make('t72'); early.dispose(); b.dispose(); lib.dispose(); await early.ready; lib.dispose(); await new Promise(r => setTimeout(r, 50)); t.seen(); out.counts.push(count())
      }
      return out
    }).then(out => check('three rounds of styles and levels leave nothing behind', new Set(out.counts).size === 1 && !/then/.test(out.mid + out.again), `${out.counts.join(' ')} geometries/textures, at low ${out.low}, high ${out.mid}, low again ${out.again}`)),
    part(async () => {
      const out = [], no = async f => { try { await f(); out.push('fine') } catch (e) { out.push(e.message) } }, lib = await t.load(), broken = await t.load({ art: './broken' })
      await no(() => t.load({ art: './nowhere/' })); await no(() => lib.make('tiger')); await no(() => broken.make('t72').ready); await no(() => lib.restyle('oil')); await no(() => lib.setQuality('best')); await no(() => t.load({ quality: 'mid' })); await no(() => lib.make('t72', { quality: 'huge' }))
      // Without the wreck only the whole one is fetched, and it stays where it is when it is knocked out.
      const seen = () => performance.getEntriesByType('resource').filter(e => /m1a1/.test(e.name)).map(e => e.name.split('/').pop()), v = lib.make('m1a1', { wreck: false }), s = t.rules.makeVehicle('m1a1', { x: 0, y: 0 }); t.scene.add(v.root); await v.ready; t.rules.destroy(s, 60); v.move(s, 0.1)
      const h = lib.make('humvee'); t.scene.add(h.root); await h.ready; const g = t.rules.makeVehicle('humvee', { x: 2, y: 1, yaw: 0.5 }), box = new t.THREE.Object3D(); h.seat.add(box); g.turret = 0; h.move(g); const a = box.getWorldPosition(new t.THREE.Vector3()), size = box.getWorldScale(new t.THREE.Vector3()).x; g.turret = 1.5; h.move(g); const b = box.getWorldPosition(new t.THREE.Vector3())
      return { out, files: seen(), left: t.seen().n, seat: [a.distanceTo(b) * 1.2, size, v.seat] }
    }).then(({ out, files, left, seat }) => { check('mistakes are told in words', /Missing file: .*vehicles\.json/.test(out[0]) && /no tiger in the art folder. It has sherman/.test(out[1]) && /Missing file: .*t72/.test(out[2]) && /style is one of/.test(out[3]) && [4, 5, 6].every(i => /quality is one of low/.test(out[i])), out.join(' | ').slice(0, 400)); check('without the wreck there is one download, and it stays', files.length === 1 && left > 2000, files.join()); check('the seat turns with the gun, and who sits in it keeps their size', seat[0] > 0.3 && Math.abs(seat[1] - 1) < 1e-6 && seat[2] === null, seat.join()) }),
    // The aircraft: each one in regular and in comic style, in the air and as a wreck. And a picture of each for people to look at.
    part(async planes => {
      const { THREE, rules, renderer, scene, UNIT } = t, lib = await t.load({ quality: 'medium' }), cam = new THREE.PerspectiveCamera(30, 4 / 3, 0.5, 600), sun = new THREE.DirectionalLight('#fff4e0', 3), out = { kinds: {}, shots: {} }
      renderer.setSize(400, 300); sun.position.set(-12, 22, 14); scene.add(sun); scene.background.set('#808080')
      const sheets = {}, sheet = name => sheets[name] ??= Object.assign(document.createElement('canvas'), { width: 1600, height: 1500 }).getContext('2d')
      for (const [n, kind] of planes.entries()) {
        const k = rules.AIRCRAFT[kind], v = lib.make(kind), s = rules.makeAircraft(kind, { x: 0, y: 0, z: 20 }), r = out.kinds[kind] = {}; scene.add(v.root); v.move(s); await v.ready
        // From a quarter ahead and above, as far off as it is big.
        const far = kind === 'b17' ? 68 : k.air === 'rotor' ? 42 : 34
        const look = high => { cam.position.set(far * 0.72, high + far * 0.34, far * 0.6); cam.lookAt(0, high + 1.5, 0) }
        const take = (name, high) => { look(high); const seen = t.seen(cam); sheet(name).drawImage(renderer.domElement, (n % 4) * 400, Math.floor(n / 4) * 300); sheet(name).fillStyle = '#000'; sheet(name).font = '20px sans-serif'; sheet(name).fillText(kind, (n % 4) * 400 + 8, Math.floor(n / 4) * 300 + 24); return seen.n }
        for (let i = 0; i < 20; i++) { rules.stepAircraft(s, { height: 20 / UNIT * UNIT }, 1 / 60); v.move(s, 1 / 60) }
        s.x = 0; s.y = 0; v.move(s, 0)
        const y = s.z
        r.flies = take('flying', y)
        const part = name => t.part(v, name), turned = () => ['rotor-000', 'prop-000'].map(part).filter(Boolean).map(o => o.rotation.toArray().join()).join()
        const was = turned(); v.move(s, 0.013); r.spins = !k.stall || was ? was !== turned() || !was : true
        lib.restyle('comic'); r.comic = take('comic', y); lib.restyle('regular')
        // Parked, on its wheels.
        const parked = rules.makeAircraft(kind, { x: 0, y: 0 }); v.move(parked); v.root.updateMatrixWorld(true); look(0); r.parked = take('parked', 0); r.low = new THREE.Box3().setFromObject(part('hull')).min.y * UNIT; r.low = t.seen().low
        rules.downed(s); v.move(s, 0); for (let i = 0; i < 20; i++) { rules.stepAircraft(s, {}, 1 / 60); v.move(s, 1 / 60) }
        look(s.z); r.falls = !!s.falling
        for (let i = 0; i < 900 && s.wreck === null; i++) { rules.stepAircraft(s, {}, 1 / 60); v.move(s, 1 / 60) }
        for (let i = 0; i < 90; i++) { rules.stepAircraft(s, {}, 1 / 60); v.move(s, 1 / 60) }
        s.x = 0; s.y = 0; v.move({ ...s, wreck: 60 }, 0); for (let i = 0; i < 400; i++) v.move({ ...s, wreck: 60 }, 1 / 60)
        r.wreck = take('wrecks', 0); lib.restyle('comic'); r.comicWreck = take('comic-wrecks', 0); lib.restyle('regular')
        // Numbers alone, for a game that moves them by its own rules, and back from a wreck.
        v.move({ x: 0, y: 0, z: 20, yaw: 1, pitch: 0.2, bank: 0.4, rev: 1, wreck: null }, 1 / 60); look(20); r.pose = t.seen(cam).n
        v.dispose()
      }
      for (const [name, c] of Object.entries(sheets)) out.shots[name] = c.canvas.toDataURL('image/jpeg', 0.9)
      lib.dispose(); return out
    }, planes).then(out => {
      for (const [name, url] of Object.entries(out.shots)) writeFileSync(`${shots}/aircraft-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'))
      for (const [kind, r] of Object.entries(out.kinds)) check(`${kind}: drawn flying, parked and as a wreck, regular and comic, and from plain numbers`, [r.flies, r.comic, r.parked, r.wreck, r.comicWreck, r.pose].every(n => n > 500) && r.spins && r.falls, JSON.stringify(r))
    }),
    // One in the air from close by, with its blades turning, its wheels in and its flames lit.
    part(async () => {
      const { THREE, rules, renderer, scene } = t, lib = await t.load({ quality: 'medium' }), cam = new THREE.PerspectiveCamera(30, 1.5, 0.5, 600), sun = new THREE.DirectionalLight('#fff4e0', 3), out = {}
      renderer.setSize(1200, 800); sun.position.set(-12, 22, 14); scene.add(sun); scene.background.set('#8fa6bc')
      for (const kind of ['apache', 'spitfire', 'f16', 'b17', 'mig27', 'hind']) {
        const v = lib.make(kind), s = rules.makeAircraft(kind, { x: 0, y: 0, z: 40, yaw: 1.2 }); scene.add(v.root); v.move(s); await v.ready
        for (let i = 0; i < 90; i++) { rules.stepAircraft(s, { drive: 1, turn: 0.5 }, 1 / 60); if (kind === 'b17') rules.release(s, 'bombs'); v.move(s, 1 / 60) }
        rules.fireAircraft(s); v.move(s, 0)
        const far = kind === 'b17' ? 55 : 30; cam.position.set(s.x + far * 0.7, s.z + far * 0.2, s.y + far * 0.7); cam.lookAt(s.x, s.z + 2, s.y); renderer.render(scene, cam); out[kind] = renderer.domElement.toDataURL('image/jpeg', 0.9); v.dispose()
      }
      return out
    }).then(out => { for (const [name, url] of Object.entries(out)) writeFileSync(`${shots}/aircraft-near-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64')) }),
    // The newer ground vehicles, some of them with no wheels at all.
    part(async others => {
      const { rules, renderer, scene } = t, lib = await t.load({ quality: 'medium' }), out = {}
      for (const kind of others) {
        const v = lib.make(kind), s = rules.makeVehicle(kind, { x: 0, y: 0 }), r = out[kind] = {}; scene.add(v.root); v.move(s); await v.ready; r.whole = t.seen().n
        for (let i = 0; i < 90; i++) { rules.stepVehicle(s, { drive: 1, turn: 0.3 }, 1 / 60); rules.fire(s); v.move(s, 1 / 60) } lib.restyle('comic'); s.x = s.y = 0; v.move(s); r.comic = t.seen().n; lib.restyle('regular')
        rules.destroy(s); for (let i = 0; i < 90; i++) { rules.stepVehicle(s, {}, 1 / 60); v.move(s, 1 / 60) } r.wreck = t.seen().n; v.dispose()
      }
      lib.dispose(); return out
    }, others).then(out => { for (const [kind, r] of Object.entries(out)) check(`${kind}: drawn whole, comic, driven, fired and as a wreck`, r.whole > 400 && r.comic > 400 && r.wreck > 500, JSON.stringify(r)) }),
    // The guns: all of them drawn, fired where the rules say and knocked out, with a sheet to look at.
    part(async () => {
      const { THREE, rules, renderer, scene, UNIT } = t, lib = await t.load({ quality: 'medium' }), cam = new THREE.PerspectiveCamera(30, 4 / 3, 0.5, 300), sun = new THREE.DirectionalLight('#fff4e0', 3), out = { kinds: {} }
      const all = Object.keys(rules.VEHICLES), guns = all.slice(all.indexOf('bombard'), all.indexOf('jackdaw')), sheet = Object.assign(document.createElement('canvas'), { width: 2000, height: 1500 }).getContext('2d')
      renderer.setSize(400, 300); sun.position.set(-12, 22, 14); scene.add(sun)
      for (const [n, kind] of guns.entries()) {
        const v = lib.make(kind), s = rules.makeVehicle(kind, { x: 0, y: 0 }), r = out.kinds[kind] = {}, k = rules.VEHICLES[kind]; scene.add(v.root); v.move(s); await v.ready
        for (let i = 0; i < 900; i++) rules.stepVehicle(s, { aim: { x: 60, y: 0, z: 1 } }, 1 / 60)
        v.move(s); const m = v.muzzle(), shot = rules.fire({ ...s, since: 99 }); r.off = Math.hypot(m.x - shot.x, m.y - shot.z, m.z - shot.y) * UNIT
        const far = Math.max(12, (k.size.front + k.size.back + k.gun.long) * 1.5); cam.position.set(far * 0.45, far * 0.35, far * 0.75); cam.lookAt(0, 1, 0)
        const before = t.hash(cam); rules.fire(s); for (let i = 0; i < 8; i++) { rules.stepVehicle(s, {}, 1 / 60); v.move(s, 1 / 60) }; r.shoots = t.hash(cam) !== before
        for (let i = 0; i < 1800; i++) { rules.stepVehicle(s, {}, 1 / 60); v.move(s, 1 / 60) }
        r.seen = t.seen(cam).n; sheet.drawImage(renderer.domElement, (n % 5) * 400, Math.floor(n / 5) * 300); sheet.fillStyle = '#000'; sheet.font = '20px sans-serif'; sheet.fillText(kind, (n % 5) * 400 + 8, Math.floor(n / 5) * 300 + 24)
        rules.destroy(s); for (let i = 0; i < 90; i++) { rules.stepVehicle(s, {}, 1 / 60); v.move(s, 1 / 60) } r.wreck = t.seen(cam).n
        v.dispose()
      }
      out.sheet = sheet.canvas.toDataURL('image/jpeg', 0.9); lib.dispose(); return out
    }).then(out => {
      writeFileSync(`${shots}/guns.jpg`, Buffer.from(out.sheet.split(',')[1], 'base64'))
      for (const [kind, r] of Object.entries(out.kinds)) check(`${kind}: drawn, fires from its muzzle, and is a wreck`, r.off < 0.3 && r.shoots && r.seen > 500 && r.wreck > 500, JSON.stringify({ ...r, off: +r.off.toFixed(3) }))
    }),
    // Steam, on the road and on rails: a sheet of all of them, both guns of the armoured car, and a train in a bend.
    part(async () => {
      const { THREE, rules, renderer, scene, UNIT } = t, before = { ...renderer.info.memory }, lib = await t.load({ quality: 'medium' }), cam = new THREE.PerspectiveCamera(30, 4 / 3, 0.5, 400), sun = new THREE.DirectionalLight('#fff4e0', 3), out = { kinds: {} }
      const all = Object.keys(rules.VEHICLES), steam = all.slice(all.indexOf('jackdaw')), sheet = Object.assign(document.createElement('canvas'), { width: 1600, height: 1200 }).getContext('2d'), line = rules.makeTrack([{ x: 0, y: 0 }, { x: 90, y: 0 }])
      renderer.setSize(400, 300); sun.position.set(-12, 22, 14); scene.add(sun)
      for (const [n, kind] of steam.entries()) {
        const k = rules.VEHICLES[kind], v = lib.make(kind), train = k.rail && rules.makeTrain([kind], line), s = train ? train.cars[0] : rules.makeVehicle(kind, { x: 0, y: 0 }), r = out.kinds[kind] = {}; scene.add(v.root)
        const go = (orders, secs = 1) => { for (let i = 0; i < secs * 60; i++) { if (train) rules.stepTrain(train, line, orders, 1 / 60); else rules.stepVehicle(s, orders, 1 / 60); v.move(s, 1 / 60) } }, look = () => { const far = Math.max(9, k.size.front + k.size.back) * 1.35, m = (k.size.front - k.size.back) / 2.4; cam.position.set(s.x + m + far * 0.5, far * 0.36, s.y + far * 0.72); cam.lookAt(s.x + m, 1.3, s.y) }
        go({}, 0.1); await v.ready; go({}, 0.5); const still = t.pose(v); go({ drive: 1 }, 2); r.moves = k.speed ? t.pose(v) !== still && s.left > 0 : true
        if (!k.unarmed) { const aim = { x: s.x - 2, y: s.y + 40, z: 1 }; go({ aim }, 6); v.root.updateMatrixWorld(true); r.off = []; for (const name of k.twin ? ['muzzle', 'aftMuzzle'] : ['muzzle']) { const m = t.part(v, name).getWorldPosition(new THREE.Vector3()), shot = rules.fire(s); r.off.push(+(Math.hypot(m.x - shot.x, m.y - shot.z, m.z - shot.y) * UNIT).toFixed(3)) } look(); const was = t.hash(cam); go({ aim }, 0.07); r.shoots = t.hash(cam) !== was; go({ aim }, 2) }
        look(); r.seen = t.seen(cam).n; sheet.drawImage(renderer.domElement, (n % 4) * 400, Math.floor(n / 4) * 300); sheet.fillStyle = '#000'; sheet.font = '20px sans-serif'; sheet.fillText(kind, (n % 4) * 400 + 8, Math.floor(n / 4) * 300 + 24)
        lib.restyle('comic'); r.comic = t.seen(cam).n; lib.restyle('regular'); rules.destroy(s); go({}, 1.5); r.wreck = t.seen(cam).n; v.dispose()
      }
      out.sheet = sheet.canvas.toDataURL('image/jpeg', 0.9)
      // Round a bend, on rails, over land that rises.
      const ground = (x, y) => 0.00045 * y * y, track = rules.makeTrack([{ x: 0, y: 0 }, { x: 110, y: 0 }, { x: 110, y: 80 }, { x: 0, y: 80 }], { loop: true, groundAt: ground }), rails = lib.rails(track), train = rules.makeTrain(['pacific', 'coach', 'warcar', 'supply', 'caboose'], track, { at: 90 }), looks = train.cars.map(c => lib.make(c.kind))
      const land = new THREE.Mesh(new THREE.PlaneGeometry(260, 260, 130, 130).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#8f8a68' })), p = land.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)) - 0.05); land.geometry.computeVertexNormals()
      renderer.setSize(1200, 700); cam.aspect = 12 / 7; cam.updateProjectionMatrix(); scene.add(land, rails.root, ...looks.map(l => l.root)); scene.background.set('#b9c4cc'); train.cars.forEach((c, i) => looks[i].move(c)); await Promise.all(looks.map(l => l.ready))
      for (let i = 0; i < 360; i++) { rules.stepTrain(train, track, { drive: 1, aim: { x: 60, y: 40, z: 2 } }, 1 / 60); train.cars.forEach((c, j) => looks[j].move(c, 1 / 60)) }
      const mid = train.cars[1]; cam.position.set(mid.x + 26, mid.z + 20, mid.y + 34); cam.lookAt(mid.x - 2, mid.z, mid.y); renderer.render(scene, cam); out.train = renderer.domElement.toDataURL('image/jpeg', 0.92); out.calls = renderer.info.render.calls
      const first = train.cars[0]; cam.position.set(first.x + 4, first.z + 2.6, first.y + 15); cam.lookAt(first.x - 3, first.z + 1.2, first.y - 4); renderer.render(scene, cam); out.engine = renderer.domElement.toDataURL('image/jpeg', 0.92)
      for (const l of looks) l.dispose(); rails.dispose(); land.geometry.dispose(); land.material.dispose(); scene.remove(land); lib.dispose(); await new Promise(done => setTimeout(done, 200)); out.left = [renderer.info.memory.geometries - before.geometries, renderer.info.memory.textures - before.textures]
      return out
    }).then(out => {
      for (const name of ['sheet', 'train', 'engine']) writeFileSync(`${shots}/steam-${name}.jpg`, Buffer.from(out[name].split(',')[1], 'base64'))
      for (const [kind, r] of Object.entries(out.kinds)) check(`${kind}: drawn, moves, comic, and is a wreck${r.off ? ', and fires from its muzzle' : ''}`, r.moves && r.seen > 900 && r.comic > 900 && r.wreck > 500 && (!r.off || r.shoots && r.off.every(d => d < 0.1)), JSON.stringify(r))
      check('a train leaves nothing behind', out.left[0] <= 0 && out.left[1] <= 1, JSON.stringify({ left: out.left, calls: out.calls }))
    }),
    // Crews: people of the library round a gun, through a whole load and after it blew up.
    part(async () => {
      const { THREE, rules, renderer, scene } = t, { folk, GLTFLoader } = window.all, lib = await t.load({ quality: 'medium' }), people = await folk.loadPeople({ THREE, GLTFLoader, renderer, art: './people/', quality: 'low' }), cam = new THREE.PerspectiveCamera(30, 1.5, 0.3, 200), sun = new THREE.DirectionalLight('#fff4e0', 3), out = { pictures: {}, crews: {} }
      renderer.setSize(900, 600); sun.position.set(-12, 22, 14); scene.add(sun)
      for (const kind of ['m2a1', 'napoleon', 'flak88', 'priest', 'tow']) {
        const v = lib.make(kind), s = rules.makeVehicle(kind, { x: 0, y: 0 }), r = out.crews[kind] = {}; scene.add(v.root); v.move(s); await v.ready
        cam.position.set(6, 4.5, 6); cam.lookAt(0, 1, 0); const bare = t.seen(cam).n
        await v.crew(people); v.move(s, 1 / 60); r.more = t.seen(cam).n - bare
        // A move starts a moment after it is asked for, so each frame lets the page breathe.
        const step = async (seconds, fire) => { for (let i = 0; i < seconds * 30; i++) { rules.stepVehicle(s, { aim: { x: 60, y: 6, z: 1 } }, 1 / 30); if (fire) rules.fire(s); v.move(s, 1 / 30); await 0; await 0 } }
        const snap = name => { renderer.render(scene, cam); out.pictures[`${kind}-${name}`] = renderer.domElement.toDataURL('image/jpeg', 0.9) }
        await step(12); snap('ready'); await step(1 / 30, true); await step(rules.VEHICLES[kind].reload * 0.45); snap('loading')
        const heads = () => { const h = []; v.root.updateMatrixWorld(true); v.root.traverse(o => { if (o.isBone && o.name === 'head') h.push(+o.getWorldPosition(new THREE.Vector3()).y.toFixed(2)) }); return h }
        r.up = heads(); rules.destroy(s); await step(1.5); snap('down'); r.down = heads(); await v.crew(null); v.move(s, 1 / 60)
        v.dispose()
      }
      const no = lib.make('sherman'); try { await no.crew(people) } catch (e) { out.no = e.message } no.dispose()
      people.dispose(); lib.dispose(); return out
    }).then(out => {
      for (const [name, url] of Object.entries(out.pictures)) writeFileSync(`${shots}/crew-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'))
      check('a gun gets its crew, and a tank says it has no posts', Object.values(out.crews).every(r => r.more > 500) && /Nobody stands at the Sherman/.test(out.no), JSON.stringify(out.crews))
    }),
    // Pictures for people.
    part(async kinds => {
      const { THREE, rules, renderer, scene } = t, lib = await t.load({ quality: 'medium' }), cam = new THREE.PerspectiveCamera(30, 1.5, 0.1, 200), sun = new THREE.DirectionalLight('#fff4e0', 3), ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#8f8a78', roughness: 1 })), out = {}
      renderer.setSize(1200, 800); renderer.shadowMap.enabled = true; ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground, sun, sun.target); sun.position.set(-12, 22, 14); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0005; Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 }); scene.background.set('#b9c4cc')
      const all = kinds.map((kind, i) => { const v = lib.make(kind), s = rules.makeVehicle(kind, { x: (i % 4) * 9 - 13.5 + (i > 3 ? 4.5 : 0), y: i > 3 ? 7 : -3, yaw: 1.05 }); scene.add(v.root); Object.assign(s, { turret: -0.45, gun: 0.06, left: 1, right: 1 }); return { v, s } }); await Promise.all(all.map(a => a.v.ready))
      const shot = name => { renderer.render(scene, cam); out[name] = renderer.domElement.toDataURL('image/jpeg', 0.9) }, show = dt => all.forEach(a => a.v.move(a.s, dt))
      show(0); cam.position.set(4, 19, 40); cam.lookAt(1, 0, 2.5); shot('all')
      const near = all[1]; cam.position.set(near.s.x + 8, 3.2, near.s.y + 5); cam.lookAt(near.s.x + 0.6, 1, near.s.y + 0.6); shot('near')
      for (let i = 0; i < 100; i++) { for (const [n, a] of all.entries()) { if (i === 15 && n % 2) rules.destroy(a.s); if (i === 94 && n % 2 === 0) rules.fire(a.s); rules.stepVehicle(a.s, {}, 1 / 60) } show(1 / 60) } cam.position.set(4, 19, 40); cam.lookAt(1, 0, 2.5); shot('fire'); for (const a of all) { rules.destroy(a.s); a.s.wreck = 60 } show(0); for (let i = 0; i < 300; i++) show(1 / 60); shot('wrecks'); cam.position.set(all[2].s.x + 7, 4, all[2].s.y + 7); cam.lookAt(all[2].s.x, 0.5, all[2].s.y); shot('wreck')
      for (const a of all) { a.v.dispose() } const row = []; for (const [i, style] of ['regular', 'comic', 'toon', 'noir'].entries()) { const l = await t.load({ quality: 'medium', style: style === 'noir' ? 'comic' : style, noir: style === 'noir' ? 'classic' : null }), s = rules.makeVehicle('t72', { x: i * 6 - 9, y: 0, yaw: 1.2 }), v = l.make('t72'); s.turret = 0.3; scene.add(v.root); v.move(s); row.push(v.ready) } await Promise.all(row); cam.position.set(0, 9, 30); cam.lookAt(0, 0.6, 0);  shot('styles')
      return out
    }, kinds).then(out => { for (const [name, url] of Object.entries(out)) writeFileSync(`${shots}/vehicles-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64')) }),
  ])
} catch (e) { failed.push(String(e)); console.log(String(e).slice(0, 1200)) }
await browser.close(); server.close(); rmSync(work, { recursive: true, force: true })
if (errors.length) { console.log('page errors:', errors.slice(0, 3)); failed.push('page errors') }
console.log(failed.length ? `${failed.length} failed` : 'All good')
process.exit(failed.length ? 1 : 0)
