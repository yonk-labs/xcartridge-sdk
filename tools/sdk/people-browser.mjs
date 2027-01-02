// Tries the people in a real browser: poses, feet, blows, guns, colours, crowds, Main Street, sprite sheets, and what is left when they go.
// And the effects.
//   node tools/sdk/people-browser.mjs
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const work = mkdtempSync(join(tmpdir(), 'people-')), shots = 'dist/xcartridge-sdk/browser'; mkdirSync(shots, { recursive: true })
await build({ stdin: { contents: "export * as people from './sdk/people/index.ts'; export { mainstreet } from './sdk/people-mainstreet/index.ts'; export * as sprites from './sdk/sprites/index.ts'; export * as maker from './sdk/sprite-maker/index.ts'; export { flames } from './sdk/people-fire/index.ts'; export { createEffects } from './sdk/places-view/index.ts'; export * as THREE from './sdk/examples-city-fps/three.js'; export { GLTFLoader } from './sdk/examples-city-fps/three.js'", resolveDir: '.', loader: 'ts' }, bundle: true, format: 'esm', outfile: join(work, 'page.js'), logLevel: 'error' })
const type = { '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' }
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path === '/page.js' ? join(work, path) : join('packages/people/art', path)
  if (path === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end('<link rel="icon" href="data:,"><script type="module">import * as all from "./page.js"; window.all = all</script>')
  if (path.includes('/broken/') && path.endsWith('.glb') || path.includes('/away/beasts') || !existsSync(file.replace(/\/(broken|away)/, ''))) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': type[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file.replace(/\/(broken|away)/, '')))
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const cache = join(homedir(), '.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(), ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
const browser = await chromium.launch({ executablePath, args: ['--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), failed = [], errors = []
const check = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? '  ' + more : ''}`); if (!ok) failed.push(name) }
/** One page of its own for each part, so they run side by side. */
async function part(run, arg) {
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } })
  page.setDefaultTimeout(50000); page.on('pageerror', e => errors.push(String(e)))
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => window.all)
  await page.evaluate(() => {
    const { THREE, GLTFLoader, people } = window.all, renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    renderer.setSize(400, 400); document.body.append(renderer.domElement); scene.background = new THREE.Color('#808080'); scene.add(new THREE.HemisphereLight('#fff', '#999', 3)); camera.position.set(0, 0.8, 7); camera.lookAt(0, 0.7, 0)
    window.t = { THREE, people, renderer, scene, camera, load: more => people.loadPeople({ THREE, GLTFLoader, renderer, art: './', quality: 'low', ...more }), draw: () => renderer.render(scene, camera),
      bones: p => { const b = {}; p.root.updateMatrixWorld(true); p.root.traverse(o => { if (o.isBone) b[{ RightHand: 'hand_r', Head: 'head', LeftToeBase: 'ball_l', RightToeBase: 'ball_r' }[o.name.replace(/^mixamorig:?/, '')] ?? o.name] = o.getWorldPosition(new THREE.Vector3()) }); return b },
      /** The average colour of a part of the picture that is not background. */
      colour(x0, x1) { const gl = renderer.getContext(), w = renderer.domElement.width, h = renderer.domElement.height, d = new Uint8Array(w * h * 4); t.draw(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); const s = [0, 0, 0]; let n = 0; for (let y = 0; y < h; y++) for (let x = x0 * w | 0; x < x1 * w; x++) { const i = (y * w + x) * 4; if (Math.abs(d[i] - 128) + Math.abs(d[i + 1] - 128) + Math.abs(d[i + 2] - 128) > 24) { n++; for (let k = 0; k < 3; k++) s[k] += d[i + k] } } return { n, rgb: s.map(v => Math.round(v / Math.max(1, n))) } } }
  })
  try { return await page.evaluate(run, arg) } finally { await page.close() }
}
try {
  // An army beside a living person in the same pose: the same picture, in every style, for all kinds of people. Lifelike cloth gathers at a bent joint, and in an army it does not. That is up to 5% of the picture.
  // Then shadows, room, mistakes and what stays behind.
  await Promise.all([['regular', null], ['comic', null], ['toon', null], ['regular', 'classic']].map(([style, noir]) => part(async ({ style, noir }) => {
    const { THREE, renderer, scene, camera, load, draw } = window.t, gl = renderer.getContext(), lib = await load({ style, noir, mainstreet: window.all.mainstreet }), out = {}, size = 400 * 400
    const shot = () => { draw(); const d = new Uint8Array(size * 4); gl.readPixels(0, 0, 400, 400, gl.RGBA, gl.UNSIGNED_BYTE, d); return d }
    const bare = shot(), apart = (a, b) => { let n = 0; for (let i = 0; i < size * 4; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n }
    for (const [name, want] of [['soldier', { ready: 'german-rifleman', weapon: 'kar98k' }], ['townsperson', { era: 'west', role: 'civilian', seed: 5 }], ['dog', { animal: 'german-shepherd' }], ['cartoon', { era: 'mainstreet', role: 'civilian', seed: 2 }]]) {
      let army; try { army = await lib.army(want, { room: 3 }) } catch (e) { out[name] = String(e); continue }
      const who = lib.make(want); await who.ready; out[name] = []
      for (const [pose, m, at] of [['stand', { time: 0 }, 0], ['walk', { time: 0, pace: 1, walked: 0 }, 0], ['run', { time: 0, pace: 1.6, walked: 0 }, 0], ['fall', { time: 0, down: 1 }, 1]]) {
        who.root.position.set(0.2, 0, -0.3); who.root.rotation.y = 0.7; who.move(m); scene.add(who.root); const alive = shot(); who.root.removeFromParent()
        army.clear(); army.add(0.2, 0, -0.3, 0.7, pose, at); army.show(); scene.add(army.root); const still = shot(); army.root.removeFromParent()
        out[name].push([apart(alive, bare), apart(alive, still)])
      }
      who.dispose(); army.dispose()
    }
    lib.dispose(); return out
  }, { style, noir }).then(r => { for (const [name, of] of Object.entries(r)) check(`an army of ${name} looks like the living one, ${noir ? 'noir' : style}`, Array.isArray(of) && of.every(([n, d]) => n > 900 && d < n / 15), JSON.stringify(of)) })))
  await part(async () => {
    const { THREE, renderer, scene, load, draw } = window.t, lib = await load(), want = { ready: 'german-rifleman', weapon: 'kar98k' }, counts = [], one = lib.make(want); await one.ready; scene.add(one.root); one.move({ time: 0 }); draw()
    let full, wrong, calls
    for (let i = 0; i < 4; i++) {
      const army = await lib.army(want, { room: 40 }); scene.add(army.root)
      full = Array.from({ length: 41 }, (_, k) => army.add(k % 8 - 4, 0, -k, k, k % 2 ? 'aim' : 'run', k)); try { army.add(0, 0, 0, 0, 'dance') } catch (e) { wrong = String(e) }
      army.show(); draw(); calls = renderer.info.render.calls; army.dispose(); draw(); counts.push(renderer.info.memory.geometries + renderer.info.memory.textures)
    }
    // The shadow on the ground, with and without somebody in the sun.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#fff' })), sun = new THREE.DirectionalLight('#fff', 3), gl = renderer.getContext()
    one.dispose(); renderer.shadowMap.enabled = true; ground.receiveShadow = sun.castShadow = true; sun.position.set(-4, 4, 0); scene.add(ground, sun)
    const dark = () => { draw(); const d = new Uint8Array(400 * 400 * 4); gl.readPixels(0, 0, 400, 400, gl.RGBA, gl.UNSIGNED_BYTE, d); return d }, base = dark()
    const seen = async (thing) => { scene.add(thing); const d = dark(); thing.removeFromParent(); let n = 0; for (let i = 0; i < d.length; i += 4) if (base[i] - d[i] > 25) n++; return n }
    const army = await lib.army(want), who = lib.make(want); await who.ready; who.move({ time: 0 }); army.add(0, 0, 0, 0); army.show()
    const shadows = [await seen(who.root), await seen(army.root)]; army.root.traverse(m => { m.castShadow = false }); shadows.push(await seen(army.root))
    return { full: full.filter(Boolean).length, last: full.at(-1), wrong, calls, counts, shadows }
  }).then(r => { check('an army has as much room as it was given', r.full === 40 && r.last === false && /no pose dance/.test(r.wrong), `${r.full} ${r.wrong}`); check('forty of them take a few draw calls', r.calls <= 40, String(r.calls))
    check('an army leaves nothing behind', new Set(r.counts).size === 1, r.counts.join(' ')); check('an army throws the shadow of a living person', r.shadows[2] < r.shadows[0] * 0.95 && Math.abs(r.shadows[0] - r.shadows[1]) < r.shadows[0] / 40, r.shadows.join(' ')) })
  await Promise.all([
    part(async () => {
      const lib = await t.load(), out = {}
      for (const want of [{ look: 'west-sheriff' }, { look: 'west-saloon-dancer' }, { look: 'castle-knight', weapon: 'sword' }, { ready: 'hazmat-zombie' }]) {
        const p = lib.make(want), at = m => { p.move(m); const b = t.bones(p); const face = new t.THREE.Quaternion(); p.root.traverse(o => { if (o.isBone && /^(mixamorig:?)?head$/i.test(o.name)) o.getWorldQuaternion(face) }); return [...['hand_r', 'head', 'ball_l', 'ball_r'].map(n => b[n]), face].map(v => v.toArray().map(n => n.toFixed(4))).join() }
        await p.ready
        const one = { time: 3.3, walked: 2.2, pace: 1, glance: 0.5 }, first = at(one), again = at(one) === first; at({ time: 9, swing: 0.5, glance: -1 }); at({ time: 4, down: 1 }); const same = again && at(one) === first, slide = {}
        for (const [name, pace, speed] of [['walk', 1, 1.2], ['jog', 1.6, 2.4]]) {
          let last, bad = 0, n = 0, low = 9; const feet = () => { const b = t.bones(p); return [b.ball_l, b.ball_r] }
          for (let i = 0; i < 60; i++) { p.root.position.z = 0; p.move({ time: 0, walked: i / 20, pace }); low = Math.min(low, ...feet().map(f => f.y)) }
          for (let i = 0; i < 200; i++) { const d = i / 60 * speed; p.root.position.z = d; p.move({ time: i / 60, walked: d, pace }); const f = feet(); if (last) for (const s of [0, 1]) if (f[s].y < low + 0.02 && last[s].y < low + 0.02) { bad += Math.abs(f[s].z - last[s].z) * 60; n++ } last = f }
          slide[name] = Math.round(bad / n / speed * 100)
        }
        p.root.position.z = 0; p.move({ time: 0 }); const tall = t.bones(p).head.y; p.move({ time: 0, down: 1 }); out[want.look ?? want.ready] = { same, slide, tall: +tall.toFixed(2), lying: +t.bones(p).head.y.toFixed(2) }; p.dispose()
      }
      return out
    }).then(out => { for (const [who, r] of Object.entries(out)) { check(`${who}: the same numbers give the same pose`, r.same); /* The builder's own bodies are what the moves were made for. */ check(`${who}: feet keep to the ground`, Math.max(r.slide.walk, r.slide.jog) <= (who.includes('zombie') ? 15 : 10), `${r.slide.walk}% walking, ${r.slide.jog}% running`); check(`${who}: stands tall and falls down`, r.tall > 1.2 && r.tall < 1.7 && r.lying < 0.45, `${r.tall}, then ${r.lying}`) } }),
    // Down behind something, flat on the ground and crawling: on the floor and not in it, the gun ahead with both hands on it, and nothing left of it afterwards.
    part(async () => {
      const lib = await t.load(), out = {}, V = t.THREE.Vector3, D = 180 / Math.PI
      for (const want of [{ look: 'west-outlaw', weapon: 'revolver' }, { look: 'west-sheriff', weapon: 'winchester' }, { ready: 'road-warrior', weapon: 'smg' }]) {
        const p = lib.make(want), at = m => { p.move(m); return t.bones(p) }, spot = new V()
        await p.ready
        // The hem of a long coat may hang into the floor, where nobody sees it.
        const lowest = () => { let y = 9; p.root.traverse(o => { if (!o.isSkinnedMesh) return; const { position, skinIndex } = o.geometry.attributes; for (let i = 0; i < position.count; i++) if (![0, 1, 2, 3].some(k => /skirt/.test(o.skeleton.bones[skinIndex.getComponent(i, k)].name))) y = Math.min(y, o.localToWorld(o.getVertexPosition(i, spot)).y) }); return y }
        const tilt = b => { const end = p.muzzle(); return Math.atan2(end.y - b.hand_r.y, end.z - b.hand_r.z) * D }
        const stood = at({ time: 0, aim: 1 }), soles = lowest(), level = tilt(stood), first = JSON.stringify(stood), r = out[want.look ?? want.ready] = {}
        const lying = up => { const b = at({ time: 0, aim: 1, prone: 1, up }), end = p.muzzle(); return { head: b.head.y, floor: lowest(), feet: b.head.z - b.foot_l.z, up: tilt(b) - level, end: end.y, hands: b.hand_l.distanceTo(b.hand_r) } }
        r.lying = [0, 0.15].map(lying); r.apart = stood.hand_l.distanceTo(stood.hand_r)
        const crawl = [0, 0.3, 0.6, 0.9].map(walked => { const b = at({ time: 0, prone: 1, aim: 1, walked, pace: 0.4 }); return [b.calf_l.x - b.head.x, lowest()] }); r.crawl = [Math.max(...crawl.map(c => c[0])) - Math.min(...crawl.map(c => c[0])), Math.min(...crawl.map(c => c[1]))]
        const down = at({ time: 0, duck: 1 }); r.duck = [stood.head.y - down.head.y, lowest(), down.foot_l.distanceTo(at({ time: 0 }).foot_l)]
        r.soles = soles; r.same = JSON.stringify(at({ time: 0, aim: 1 })) === first; p.dispose()
      }
      return out
    }).then(out => { for (const [who, r] of Object.entries(out)) {
      const n = (...a) => a.map(v => v.toFixed(2)).join('/')
      check(`${who}: lies flat, on the floor and not in it`, r.lying.every(l => l.head < 0.55 && l.floor > r.soles - 0.05 && l.floor < r.soles + 0.06 && l.feet > 1), n(...r.lying.flatMap(l => [l.head, l.floor, l.feet])))
      check(`${who}: the gun is ahead, over the floor, and held as before`, Math.abs(r.lying[0].up) < 4 && r.lying[1].up > r.lying[0].up + 4 && r.lying.every(l => l.end > 0.05 && Math.abs(l.hands - r.apart) < 0.04), n(...r.lying.flatMap(l => [l.up, l.end, l.hands]), r.apart))
      check(`${who}: the knees come up in a crawl, over the floor`, r.crawl[0] > 0.1 && r.crawl[1] > r.soles - 0.05, n(...r.crawl))
      check(`${who}: ducks lower than on one knee, on both feet`, r.duck[0] > 0.6 && r.duck[1] > r.soles - 0.05 && r.duck[2] < 0.03, n(...r.duck))
      check(`${who}: stands as before afterwards`, r.same)
    } }),
    part(async () => {
      const lib = await t.load({ weapons: { stick: { hold: 'one', grip: [0, 0.05], v: [-10, 0, 0, 10, 0, 0, 0, 500, 0], f: [['#aa7744', 0, 1, 2]] } } }), out = {}, V = t.THREE.Vector3, D = 180 / Math.PI
      const p = lib.make({ look: 'west-outlaw', weapon: 'revolver' }, { moves: ['punch', 'other-punch', 'knockback'] }), at = m => { p.move(m); return t.bones(p) }
      await p.ready
      const way = up => { at({ time: 0, aim: 1, up }); const end = p.muzzle(), hand = t.bones(p).hand_r; return { up: Math.atan2(end.y - hand.y, end.z - hand.z) * D, far: end.distanceTo(hand) } }
      out.aim = [0, 0.4, -0.4].map(way); at({ time: 0, aim: 1, walked: 0.6, pace: 1 }); out.moving = p.muzzle().z
      const right = at({ time: 0, act: 'punch', at: 0.3 }), left = at({ time: 50, act: 'other-punch', at: 0.3 }); out.punch = [right.hand_r.z - right.head.z, left.hand_l.z - left.head.z, right.hand_r.z, left.hand_l.z]
      out.flat = at({ time: 90, act: 'knockback', at: 1 }).head.y
      // On a chair and a bar stool the hips are over the seat and the feet in front of it. On one knee the feet stay where they were.
      const stood = at({ time: 0 }); out.sit = [0.47, 0.74].map(sit => { const b = at({ time: 0, sit }); return [b.pelvis.y - sit / 1.2, b.foot_l.y - stood.foot_l.y, b.foot_l.z - b.pelvis.z, b.calf_l.y - sit / 1.2] })
      const low = at({ time: 0, kneel: 1 }); out.kneel = [stood.head.y - low.head.y, low.foot_l.distanceTo(stood.foot_l), low.foot_r.distanceTo(stood.foot_r)]; out.up = at({ time: 0 }).head.y - stood.head.y
      const steps = [0, 0.25, 0.5, 0.75].map(k => at({ time: 100 + k * 40, act: 'punch', at: 0.3, upper: true, walked: k * 1.3, pace: 1 })); out.legs = Math.max(...steps.map(b => b.ball_l.z)) - Math.min(...steps.map(b => b.ball_l.z)); out.arm = Math.min(...steps.map(b => b.hand_r.z))
      try { p.move({ time: 0, act: 'kick', at: 0 }); out.unknown = 'accepted' } catch (e) { out.unknown = String(e) }
      await p.arm(null); out.bare = p.muzzle(); await p.arm('stick'); at({ time: 200 }); out.stick = p.muzzle()?.distanceTo(t.bones(p).hand_r); await p.arm('winchester'); at({ time: 220, aim: 1 }); out.long = p.muzzle().distanceTo(t.bones(p).hand_r)
      // A crown goes round the brow of heads of every kind. A body of a game's own is loaded once, and moves like the others.
      out.crowns = []
      for (const who of [{ look: 'west-outlaw' }, { ready: 'old-boss' }, { ready: 'patch-rider' }]) { const q = lib.make(who), ring = new t.THREE.Mesh(new t.THREE.BoxGeometry(2, 0.01, 2)); q.crown(ring); await q.ready; q.move({ time: 0 }); q.root.updateMatrixWorld(true); const s = ring.getWorldScale(new V()), y = ring.getWorldPosition(new V()).y - t.bones(q).head.y; out.crowns.push([s.x, s.z, y]); q.dispose() }
      let asked = 0; const plain = window.fetch; window.fetch = (...a) => { if (String(a[0]).endsWith('road-warrior.low.glb')) asked++; return plain(...a) }; const own = [1, 2].map(() => lib.make({ file: './library/people/road-warrior.low.glb' }, { moves: ['punch'] })); await Promise.all(own.map(q => q.ready)); own[1].move({ time: 0, act: 'punch', at: 0.3 })
      out.own = [asked, t.bones(own[1]).hand_r.z]
      const seen = lib.make({ look: 'west-sheriff', weapon: 'revolver' }, { headless: true }); await seen.ready; seen.move({ time: 0, aim: 1 }); let size = 1; seen.root.traverse(o => { if (o.isBone && o.name === 'head') size = o.scale.x }); out.headless = size
      return out
    }).then(r => {
      check('whoever sits is on the seat, with the feet on the floor in front of it', r.sit.every(([seat, floor, ahead]) => seat > 0 && seat < 0.2 && Math.abs(floor) < 0.35 && ahead > 0.2) && Math.abs(r.sit[0][1]) < 0.03, r.sit.map(s => s.map(n => n.toFixed(2)).join('/')).join(' '))
      check('whoever kneels is lower by a good part, and the feet stay where they were', r.kneel[0] > 0.3 && r.kneel[1] < 0.03 && r.kneel[2] < 0.03 && Math.abs(r.up) < 0.001, r.kneel.map(n => n.toFixed(2)).join('/'))
      check('a gun points where it is aimed', r.aim.every((a, i) => Math.abs(a.up - [0, 23, -23][i]) < 14 && a.far > 0.08 && a.far < 0.4) && r.moving > 0.3, r.aim.map(a => a.up.toFixed(0)).join())
      check('a punch reaches out, with either hand', r.punch[0] > 0.35 && r.punch[1] > 0.35 && Math.abs(r.punch[2] - r.punch[3]) < 0.12, r.punch.map(n => n.toFixed(2)).join())
      check('legs walk on under a blow of the arms', r.legs > 0.3 && r.arm > 0.3, `${r.legs.toFixed(2)}, ${r.arm.toFixed(2)}`)
      check('somebody knocked down lies flat', r.flat < 0.35, r.flat.toFixed(2)); check('a move nobody asked for is named', /Ask for the move kick/.test(r.unknown), r.unknown.slice(0, 60))
      check('what is in the hand can change, to things of a game too', r.bare === null && r.stick > 0.2 && r.stick < 0.5 && r.long > 0.4, `${r.stick?.toFixed(2)}, ${r.long.toFixed(2)}`)
      check('a crown fits every head', r.crowns.every(([x, z, y]) => x > 0.055 && x < 0.2 && z > 0.055 && z < 0.2 && y > 0.02 && y < 0.2), JSON.stringify(r.crowns.map(c => c.map(n => +n.toFixed(3)))))
      check('two of a body of your own load it once', r.own[0] === 1 && r.own[1] > 0.3, r.own.join()); check('a view through their own eyes has no head in it', r.headless < 0.01)
    }),
    part(async () => {
      const { createEffects } = window.all, before = t.renderer.info.memory.textures, fx = createEffects({ THREE: t.THREE, parent: t.scene, drawn: true, unit: 1 }), at = { x: 0, y: 0.7, z: 0 }, way = { x: 1, y: 0, z: 0 }, out = { calls: [] }
      const busy = () => { fx.flash(at, way, 1); fx.blow(at, way); fx.dust(at, 5); fx.pieces(at, ['#ff0000'], 6); fx.burst(at, 1); fx.impact(at, way); fx.tracer(at, { x: 2, y: 1, z: 0 }) }
      const none = t.colour(0, 1).n
      for (const drawn of [true, false]) { fx.restyle(drawn); fx.clear(); busy(); fx.glint(at, 1); fx.step(1 / 60, t.camera); const n = fx.count, shown = t.colour(0, 1).n; const calls = t.renderer.info.render.calls; for (let i = 0; i < 240; i++) fx.step(1 / 60, t.camera); out.calls.push({ n, shown: shown - none, calls, left: fx.count, after: t.colour(0, 1).n - none }) }
      for (let i = 0; i < 300; i++) busy(); fx.step(1 / 60, t.camera); out.full = fx.count; fx.dispose(); t.draw(); out.textures = t.renderer.info.memory.textures - before
      return out
    }).then(r => {
      for (const [i, c] of r.calls.entries()) check(`effects ${i ? 'in light' : 'in ink'} show in one draw call, and end`, c.n > 20 && c.shown > 500 && c.calls === 1 && c.left === 0 && c.after === 0, JSON.stringify(c))
      check('effects never grow past their room, and give it back', r.full <= 220 && r.textures <= 0, `${r.full}, ${r.textures}`)
    }),
    part(async () => {
      // Made-up cartoon faces: only as a toon, the same again from a save, another for every seed, and gone in another style.
      const lib = await t.load({ style: 'toon' }), out = {}, face = async want => { const p = lib.make(want); await p.ready; p.root.position.y = -0.6; t.scene.add(p.root); p.move({ time: 1 }); return p }
      t.camera.position.set(0, 1.1, 1.6); t.camera.lookAt(0, 1.1, 0); const look = () => JSON.stringify(t.colour(0.3, 0.7)), one = async want => { const p = await face(want), c = look(); out.who ??= p.who; p.dispose(); return c }
      out.own = await one({ look: 'west-sheriff', seed: 3 }); out.sitcom = await one({ look: 'west-sheriff', seed: 3, toon: 'sitcom' }); out.wacky = await one({ look: 'west-sheriff', seed: 3, toon: 'wacky' }); out.other = await one({ look: 'west-sheriff', seed: 4, toon: 'sitcom' })
      const p = await face({ look: 'west-sheriff', seed: 3, toon: 'sitcom' }); out.saved = JSON.parse(JSON.stringify(p.who)); lib.restyle('regular'); p.move({ time: 1 }); out.regular = look(); p.dispose(); out.plain = await one({ look: 'west-sheriff', seed: 3 }); lib.restyle('toon'); out.again = await one(out.saved); lib.dispose()
      return out
    }).then(r => {
      check('a made-up face shows in toon, one for each seed', new Set([r.own, r.sitcom, r.wacky, r.other]).size === 4)
      check('it comes back from a save, and other styles keep the usual face', r.again === r.sitcom && r.regular === r.plain && r.saved.toon.face === 'sitcom', JSON.stringify(r.saved.toon))
    }),
    part(async () => {
      // A mix: the hero in the finest, somebody with a level of their own, and the crowd. Then the settings change.
      const lib = await t.load({ quality: { all: 'low', hero: 'high' } }), who = [{ look: 'west-sheriff', quality: 'hero' }, { ready: 'werewolf-alpha', quality: 'ultra' }, { look: 'west-sheriff' }, { animal: 'bulldog', quality: 'nobody' }]
      const all = who.map(w => lib.make(w)), tris = () => all.map(p => { let n = 0; p.root.traverse(m => { if (m.isMesh) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 }); return Math.round(n) }), meshes = () => all.map(p => { const l = []; p.root.traverse(m => { if (m.isMesh) l.push(m.uuid) }); return l.join() })
      await Promise.all(all.map(p => p.ready)); const show = () => { for (const p of all) { t.scene.add(p.root); p.move({ time: 1 }) } t.draw(); return t.renderer.info.memory.textures }; show()
      const out = { mix: tris(), who: all[0].who.quality }, was = meshes(); await lib.setQuality({ all: 'low', hero: 'ultra' }); out.ultra = tris(); const now = meshes(); out.same = now.map((m, i) => m === was[i]); out.held = show()
      await lib.setQuality('low'); await new Promise(r => setTimeout(r, 200)); out.low = tris(); show(); all[1].dispose(); await lib.setQuality('medium'); await lib.setQuality('low'); await new Promise(r => setTimeout(r, 200)); out.left = show(); out.wrong = await lib.setQuality({ all: 'best' }).then(() => '', String); const before = { ...t.renderer.info.memory }, { revolver, hat } = { revolver: (await lib.weapons()).find(w => /revolver/.test(w)), hat: Object.entries(await lib.wears()).find(([, g]) => g.on === 'head')[0] }, armed = [revolver, 'longbow', 'bow'].filter(w => w).map(weapon => lib.make({ era: 'west', seed: 3, weapon, wears: [hat] })); await Promise.all(armed.map(p => p.ready.catch(() => {}))); armed.forEach(p => { t.scene.add(p.root); p.move({ time: 1 }) }); t.draw(); out.armed = { ...t.renderer.info.memory }; await lib.dispose(); t.draw(); await new Promise(r => setTimeout(r, 100))
      // It ends also after a move nobody has, and while a street is on its way.
      const late = await t.load({ quality: 'low' }), odd = await late.make({ era: 'west', seed: 1 }, { moves: ['danse'] }).ready.then(() => '', String), street = Array.from({ length: 12 }, (_, seed) => late.make({ era: 'west', seed })), all2 = Promise.all(street.map(p => p.ready)).then(() => 'fine', String)
      await new Promise(r => setTimeout(r, 40)); out.ends = [/danse/.test(odd), await Promise.race([late.dispose().then(() => 'over'), new Promise(r => setTimeout(r, 15000, 'waits for ever'))]), await all2]; t.draw(); out.end = t.renderer.info.memory.textures; out.shapes = t.renderer.info.memory.geometries; out.before = before
      return out
    }).then(r => {
      check('each group has a level of its own', r.mix[0] > 8000 && r.mix[1] > 25000 && r.mix[2] < 3000 && r.mix[3] < 3000 && r.who === 'hero', r.mix.join())
      check('only those who change are made again', r.ultra[0] > 25000 && r.same.join() === 'false,true,true,true', `${r.ultra.join()} ${r.same.join()}`)
      check('one level for all leaves out those with their own', r.low[0] < 3000 && r.low[1] === r.mix[1], r.low.join())
      check('the full pictures go with the last who shows them', r.left < r.held && r.end <= 1, `${r.held}, ${r.left}, ${r.end}`); check('closing the library ends, whoever is on their way', r.ends.join() === 'true,over,fine', r.ends.join()); check('closing the library gives every shape back', r.shapes <= 1, String(r.shapes) + ' ' + r.end + ' ' + JSON.stringify([r.before, r.armed]))
      check('a level that does not exist is named', /quality is one of low, medium, high, ultra/.test(r.wrong), r.wrong)
    }),
    part(async () => {
      const lib = await t.load(), a = lib.make({ look: 'medieval-farmer' }), b = lib.make({ look: 'medieval-farmer' }), out = {}
      await Promise.all([a.ready, b.ready]); a.root.position.x = -0.8; b.root.position.x = 0.8; t.scene.add(a.root, b.root); a.move({ time: 1 }); b.move({ time: 1 })
      out.before = [t.colour(0, 0.5), t.colour(0.5, 1)]; const built = () => t.renderer.info.programs.length, had = built(); a.tint(2, 0.4, 0.4); out.tinted = [t.colour(0, 0.5), t.colour(0.5, 1)]; out.built = built() - had
      lib.restyle('toon'); a.move({ time: 1 }); b.move({ time: 1 }); out.toon = [t.colour(0, 0.5), t.colour(0.5, 1)]
      await lib.setQuality('high'); out.medium = [t.colour(0, 0.5), t.colour(0.5, 1)]; out.bodies = [a, b].map(p => { let n = 0; p.root.traverse(m => { if (m.isSkinnedMesh) n++ }); return n })
      const things = [0, 1].map(() => new t.THREE.Object3D()); a.hold(things[0]); a.wear(things[1]); a.move({ time: 1 }); a.root.updateMatrixWorld(true); const bones = t.bones(a), where = things.map(o => o.getWorldPosition(new t.THREE.Vector3())); out.held = where[0].distanceTo(bones.hand_r); out.worn = where[1].distanceTo(bones.head)
      return out
    }).then(r => {
      const red = c => c.rgb[0] - c.rgb[2], near = (a, b) => a.rgb.every((v, i) => Math.abs(v - b.rgb[i]) < 3)
      check('a tint reaches one person only', red(r.tinted[0]) > red(r.before[0]) + 40 && near(r.tinted[1], r.before[1]), JSON.stringify([r.before.map(c => c.rgb), r.tinted.map(c => c.rgb)]))
      check('a tint needs no shader of its own', r.built === 0, String(r.built))
      check('the drawing style changes everybody, and a tint stays', !near(r.toon[1], r.before[1]) && red(r.toon[0]) > red(r.toon[1]) + 40)
      check('the quality changes everybody, and nobody is there twice', r.bodies.join() === '1,1' && r.medium.every(c => c.n > 2000), r.bodies.join())
      check('things in hand and on the head go where those go', r.held < 0.2 && r.worn < 0.05, `${r.held.toFixed(2)}, ${r.worn.toFixed(2)}`)
    }),
    part(async () => {
      // How a weapon is kept out of its owner takes a search, so a move is there at once and gets better between frames, for those who stand there too.
      const lib = await t.load(), who = { look: 'west-sheriff', seed: 3, weapon: 'knife' }, body = await lib.figure(who), clip = await body.fitted('overhead'), hand = body.bones.hand_r.name
      const right = new t.THREE.Quaternion().fromArray(clip.tracks.find(k => k.name === hand + '.quaternion').createInterpolant().evaluate(0.4 * clip.duration)), off = p => { p.move({ time: 1, act: 'overhead', at: 0.4 }); let bone; p.root.traverse(o => { if (o.isBone && o.name === hand) bone = o }); return bone.quaternion.angleTo(right) }
      const first = lib.make(who, { moves: ['overhead'] }); await first.ready; const out = [off(first)]
      for (let i = 0; i < 100 && off(first) > 1e-3; i++) await new Promise(go => setTimeout(go, 100))
      const next = lib.make(who, { moves: ['overhead'] }); await next.ready; return [...out, off(first), off(next)]
    }).then(r => check('a weapon clears its owner a moment later, on who stands there and on who comes next', (r[0] > 0.02 || r[0] < 1e-3) && r[1] < 1e-3 && r[2] < 1e-3, r.map(x => x.toFixed(4)).join())), // The first is right already when the search was quicker than they were.
    part(async () => {
      // Hats and extras on somebody, a goose too, what a weapon does, random fighters, and noir.
      const lib = await t.load(), out = {}, size = p => { t.draw(); const b = new t.THREE.Box3(); p.root.traverse(o => { if (o.isMesh) b.expandByObject(o) }); return b.max.y }
      const p = lib.make({ look: 'west-sheriff', seed: 3 }), bird = lib.make({ ready: 'goose', wears: ['hat-magician'] }), bare = lib.make({ ready: 'goose' }); await Promise.all([p, bird, bare].map(q => q.ready)); for (const q of [p, bird, bare]) q.move({ time: 1 })
      out.goose = size(bird) - size(bare); bird.dispose(); bare.dispose(); t.scene.add(p.root); const meshes = () => { let n = 0; p.root.traverse(o => { if (o.isMesh) n++ }); return n }, alone = meshes(); await p.dress(['hat-pirate', 'addon-tesla']); out.on = meshes() - alone; out.save = JSON.parse(JSON.stringify(p.who)).wears; await p.dress([]); out.off = meshes() - alone
      out.wrong = await p.dress(['hat-nobody']).then(() => '', e => e.message); await p.arm('knife'); const reach = m => { p.move(m); return t.bones(p).hand_r }, stab = reach({ time: 90, swing: 0.35 }).clone(); await p.arm('war-hammer'); out.apart = stab.distanceTo(reach({ time: 180, swing: 0.35 })); await p.arm(null)
      out.attacks = [await lib.attacks('knife'), await lib.attacks('war-hammer')].map(l => l[0]); const gang = await lib.fighters({ count: 10, seed: 3 }); out.gang = [JSON.stringify(gang) === JSON.stringify(await lib.fighters({ count: 10, seed: 3 })), new Set(gang.flatMap(w => [w.ready, w.weapon, ...w.wears])).size]
      p.move({ time: 200 }); const inks = () => { const gl = t.renderer.getContext(), d = new Uint8Array(400 * 400 * 4), seen = {}; t.draw(); gl.readPixels(0, 0, 400, 400, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const c of new Uint32Array(d.buffer)) seen[c] = (seen[c] ?? 0) + 1; return Object.values(seen).filter(n => n > 20).length }
      out.inks = [inks()]; lib.restyle('comic', 'steel'); out.inks.push(inks()); lib.restyle('regular', null); out.inks.push(inks()); return out
    }).then(r => {
      check('hats and extras go on and off, and a save keeps them', r.on === 2 && r.off === 0 && r.save.join() === 'hat-pirate,addon-tesla' && /hat-nobody/.test(r.wrong), JSON.stringify([r.on, r.off, r.wrong])); check('a hat sits on top of a goose too', r.goose > 0.05 && r.goose < 0.6, r.goose.toFixed(2))
      check('a knife stabs and a hammer comes down', r.attacks.join() === 'dagger-stab,overhead' && r.apart > 0.15, `${r.attacks}, ${r.apart.toFixed(2)}`); check('ten random fighters share nothing, and are the same every time', r.gang[0] && r.gang[1] === 40, r.gang.join())
      check('noir prints somebody in a few inks, and colour comes back', r.inks[1] < r.inks[0] / 3 && r.inks[2] === r.inks[0], r.inks.join())
    }),
    part(async () => {
      // Fire goes where it is sent, in every style, and burns out by itself.
      const Fire = window.all.flames(t.THREE), out = []
      for (const flat of [false, true]) { const fire = new Fire({ flat }); t.scene.add(fire); const hidden = !fire.visible, dark = t.colour(0, 1).n; for (let i = 0; i < 30; i++) fire.blow({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, 1 / 60, { speed: 3, size: 0.6 }).update(1 / 60)
        const right = t.colour(0.55, 1), left = t.colour(0, 0.45).n; for (let i = 0; i < 90; i++) fire.update(1 / 60); out.push({ hidden, dark, right, left, over: !fire.visible, after: t.colour(0, 1).n }); fire.removeFromParent(); fire.dispose() }
      return { out, again: window.all.flames(t.THREE) === Fire, left: t.renderer.info.memory.geometries }
    }).then(r => check('fire goes where it is sent, plain and drawn, and burns out', r.again && !r.left && r.out.every(f => f.hidden && !f.dark && f.right.n > 1500 && f.left < f.right.n / 8 && f.right.rgb[0] > f.right.rgb[2] + 40 && f.over && !f.after), JSON.stringify(r.out))),
    part(async () => {
      // A slow line, so that files asked for together are seen together.
      const real = window.fetch; let now = 0, most = 0, all = 0
      window.fetch = async (...ask) => { const body = String(ask[0]?.url ?? ask[0]).endsWith('.glb'); if (body) { all++; most = Math.max(most, ++now); await new Promise(done => setTimeout(done, 60)) } try { return await real(...ask) } finally { if (body) now-- } }
      const lib = await t.load({ style: 'comic' }), { memory } = t.renderer.info, cast = [...lib.looks({ era: 'west', role: 'civilian' }).slice(0, 5).map(look => ({ who: { look }, moves: ['punch'] })), { who: { ready: 'hazmat-zombie' } }]
      await lib.prepare(cast); const asked = all, kept = memory.geometries
      const crowd = cast.map(c => lib.make(c.who, { moves: c.moves })); await Promise.all(crowd.map(p => p.ready)); crowd.forEach(p => p.move({ time: 1 }))
      const lost = await lib.prepare([{ who: { ready: 'nobody' } }]).then(() => '', e => e.message)
      return { most, asked, later: all - asked, kept, shown: crowd.every(p => p.root.children[0].children.length === 1), lost }
    }).then(r => { check('a cast behind a loading screen loads together, and is there at once afterwards', r.most >= 4 && r.asked > 5 && r.later === 0 && r.shown && !r.kept, JSON.stringify(r)); check('a cast with somebody missing says who', /nobody/.test(r.lost), r.lost) }),
    part(async () => {
      const lib = await t.load(), out = {}, plain = JSON.stringify
      const crowd = lib.dealt({ era: 'comicmedieval', role: 'civilian', count: 14, seed: 9 }), looks = crowd.map(w => w.look), six = lib.looks({ era: 'medieval', role: 'civilian' }).length
      out.first = new Set(looks.slice(0, Math.min(7, six))).size === Math.min(7, six); out.twins = new Set(crowd.map(w => plain([w.look, w.dye, w.build]))).size; out.dyed = crowd.filter(w => w.dye).length; out.six = six
      out.police = lib.dealt({ era: 'west', role: 'police', count: 8, seed: 2 }).some(w => w.dye)
      const who = JSON.parse(plain(lib.make({ era: 'west', role: 'thug', seed: 12 }).who)); out.again = plain(lib.make(who).who) === plain(who); out.dyedAgain = plain(lib.whoIs(JSON.parse(plain(crowd[13])))) === plain(crowd[13])
      const lost = lib.whoIs({ ...who, look: 'west-gone', head: 'west-gone' }); out.lost = lib.looks({ era: 'west', role: 'thug' }).includes(lost.look)
      const said = async f => { try { await f(); return '' } catch (e) { return String(e.message ?? e) } }
      out.errors = [await said(() => lib.make({ look: 'nobody' }).ready), await said(() => lib.make({ era: 'west', role: 'astronaut' }).ready), await said(() => lib.make({ ready: 'nobody' }).ready), await said(() => lib.make({ era: 'west', weapon: 'spoon' }).ready), await said(async () => (await t.load({ art: './broken/' })).make({ era: 'west', seed: 1 }).ready), await said(() => t.load({ art: './nowhere/' }))]
      return out
    }).then(r => {
      check('a crowd uses every outfit before one comes back, and then in other colours', r.first && r.twins === 14 && r.dyed === 14 - Math.min(7, r.six), JSON.stringify([r.six, r.twins, r.dyed])); check('uniforms keep their colours', !r.police)
      check('a saved person comes back the same', r.again && r.dyedAgain); check('a saved person whose outfit is gone turns into somebody like them', r.lost)
      check('mistakes and missing files are told', r.errors.every(Boolean), r.errors.map(e => e.slice(0, 48)).join(' | '))
    }),
    part(async () => {
      // Main Street: drawn people who move by the same numbers, next to somebody ready-made, in every style.
      const { mainstreet } = window.all, asked = [], plain = window.fetch; window.fetch = (...a) => { asked.push(String(a[0])); return plain(...a) }
      const lib = await t.load({ mainstreet, style: 'mainstreet' }), out = { styles: [] }, crowd = lib.dealt({ era: 'mainstreet', count: 30, seed: 4 }), { memory } = t.renderer.info
      out.roles = [...new Set(crowd.map(w => w.look))].some(l => lib.looks({ era: 'mainstreet', role: 'monster' }).includes(l)); out.monsters = lib.looks({ era: 'mainstreet', role: 'monster' }).length
      const who = lib.whoIs({ era: 'mainstreet', role: 'police', seed: 3 }), a = lib.make(who, { moves: ['punch'] }), b = lib.make({ ready: 'hazmat-zombie' }), c = lib.make({ look: 'fifties-greaser' }); await Promise.all([a.ready, b.ready, c.ready])
      const at = m => { a.move(m); return t.bones(a) }, stand = at({ time: 0 }).head.y; out.fists = at({ time: 50, act: 'punch', at: 0.3 }).hand_r.z; out.falls = [stand, at({ time: 100, down: 1 }).head.y]; at({ time: 150 })
      t.scene.add(a.root)
      for (const style of ['regular', 'comic', 'toon', 'mainstreet']) { lib.restyle(style); at({ time: 151 }); out.styles.push(t.colour(0, 1)) }
      a.tint(2, 0.4, 0.4); out.tint = t.colour(0, 1); out.save = JSON.stringify(lib.whoIs(JSON.parse(JSON.stringify(a.who)))) === JSON.stringify(a.who)
      out.files = asked.filter(f => /mainstreet/.test(f)); for (const p of [a, b, c]) p.dispose(); t.draw()
      const counts = []; for (let i = 0; i < 4; i++) { const all = crowd.slice(0, 8).map(w => lib.make(w)); all.forEach(p => t.scene.add(p.root)); await Promise.all(all.map(p => p.ready)); all.forEach(p => p.move({ time: 1 })); t.draw(); all.forEach(p => p.dispose()); t.draw(); counts.push(`${memory.textures}/${memory.geometries}`) }
      out.counts = counts; lib.dispose()
      try { await (await t.load()).make({ era: 'mainstreet', seed: 1 }).ready; out.without = '' } catch (e) { out.without = String(e.message) }
      return out
    }).then(r => {
      check('monsters stay off Main Street until somebody asks', !r.roles && r.monsters === 24); check('cartoons punch and fall like anybody', r.fists > 0.25 && r.falls[1] < r.falls[0] / 2, [r.fists, ...r.falls].map(n => n.toFixed(2)).join())
      check('cartoons keep their own paint in every style, and take a tint', r.styles.every(s => s.n > 1500 && s.rgb.every((v, i) => Math.abs(v - r.styles[0].rgb[i]) < 3)) && r.tint.rgb[0] - r.tint.rgb[2] > r.styles[0].rgb[0] - r.styles[0].rgb[2] + 30, JSON.stringify([r.styles.map(s => s.rgb), r.tint.rgb]))
      check('cartoons need no files, and a save keeps their face', !r.files.length && r.save); check('four crowds of cartoons leave nothing behind', new Set(r.counts.slice(1)).size === 1, r.counts.join(' ')); check('a game without Main Street is told which module it needs', /mainstreet/.test(r.without), r.without)
    }),
    part(async () => {
      const { mainstreet, sprites: { Sprites, billboards }, maker: { makeSheets, zipSheets } } = window.all, lib = await t.load({ mainstreet }), out = { sheets: {} }, before = t.renderer.getSize(new t.THREE.Vector2()).toArray()
      const bright = (x, w, h) => { const d = x.getImageData(0, 0, w, h).data; let n = 0, l = w, r = -1, low = -1; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 200) { n++; l = Math.min(l, i % w); r = Math.max(r, i % w); low = i / w | 0 } return { n, l, r, low } }
      for (const [name, who, how] of [['regular', { look: 'west-sheriff', seed: 3 }, { directions: 8, height: 96 }], ['cartoon', { look: 'mainstreet-mayor' }, { directions: 4, height: 64, mirror: true }], ['ready', { ready: 'hazmat-zombie' }, { directions: 4, height: 96, style: 'toon', layout: 'grid' }], ['dog', { animal: 'german-shepherd' }, { directions: 4, height: 96 }], ['dragon', { animal: 'ember-dragon' }, { directions: 4, height: 32 }]]) {
        const s = await makeSheets(lib, who, { moves: ['idle', 'walk', 'attack'], ...how }), set = Sprites.of(s), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), seen = []; c.width = c.height = 200
        for (const move of ['idle', 'walk', 'attack']) for (const d of s.data.directions) { const p = set.spawn(move); p.turn({ down: 0, 'down-right': 45, right: 90, 'up-right': 135, up: 180, 'up-left': 225, left: 270, 'down-left': 315 }[d]); p.update(0.2); x.clearRect(0, 0, 200, 200); p.draw(x, 100, 150); seen.push({ d: p.direction === d, ...bright(x, 200, 200) }) }
        if (name === 'regular') for (const flash of [false, true]) { const g = await makeSheets(lib, { look: 'west-sheriff', seed: 3, weapon: 'uzi' }, { moves: ['attack'], directions: 2, height: 96, flash }); if (flash) out.flash = Object.values(g.images)[0].toDataURL(); (out.hot ??= []).push(Object.values(g.images).reduce((n, c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] > 225 && d[i + 2] < 90) n++; return n }, 0)) }
        out.sheets[name] = { cut: s.cut, images: Object.keys(s.images).length, moves: Object.keys(s.data.moves), seen, tall: how.height }
        if (name === 'regular') { const zip = new Uint8Array(await (await zipSheets(lib, s)).arrayBuffer()), text = new TextDecoder('latin1').decode(zip); out.zip = [zip[0] === 80 && zip[1] === 75, ['sprites.json', 'how-to-use.txt', 'sheet-0.png', 'sheet-0.json'].every(f => text.includes(f))]
          const Billboard = billboards(t.THREE), b = new Billboard(set, 'walk'); t.scene.add(b); b.rotation.y = 0.5; b.update(0.1, t.camera); out.board = t.colour(0, 1).n
          // A shot from the sheets, heard at the sprite in the scene.
          out.told = []; for (const type of ['strike', 'finished']) b.addEventListener(type, e => out.told.push(e.type + ' ' + e.move)); b.play('attack'); for (let i = 0; i < 90; i++) b.update(1 / 30, t.camera)
            // A crowd looks like the same people one by one, in a few calls.
            b.visible = false; const look = [], calls = []
            for (const many of [false, true]) { const crowd = many ? window.all.sprites.billboardCrowd(t.THREE) : null, all = Array.from({ length: 60 }, (_, i) => { const o = crowd ? crowd.spawn(set, 'walk') : new Billboard(set, 'walk'); o.position.set((i % 10 - 4.5) * 0.25, 0, Math.floor(i / 10) * -0.4); o.rotation.y = i; if (!crowd) t.scene.add(o); return o }); if (crowd) t.scene.add(crowd); const step = s => crowd ? crowd.update(s, t.camera) : all.forEach(o => o.update(s, t.camera)); step(0.2); step(0.1); look.push(t.colour(0, 1).n); calls.push(t.renderer.info.render.calls); if (crowd) crowd.dispose(); else all.forEach(o => o.dispose()) }
            out.crowd = { look, calls }; b.dispose(); Billboard.free(set) }
      }
      out.size = [before.join(), t.renderer.getSize(new t.THREE.Vector2()).toArray().join()]
      return out
    }).then(r => {
      writeFileSync(`${shots}/sheet-flash.png`, Buffer.from(r.flash.split(',')[1], 'base64'))
      check('the flash of a gun is in the sheet only when it is asked for', r.hot[1] > r.hot[0] + 5, r.hot.join(' '))
      for (const [name, s] of Object.entries(r.sheets)) check(`sprite sheets, ${name}: every side is whole, drawn, and stands on its feet`, !s.cut.length && s.moves.join() === 'idle,walk,attack' && s.seen.every(p => p.d && p.n > s.tall * 6 && p.l > 0 && p.r < 199 && Math.abs(p.low - 150) < s.tall * (name === 'dragon' ? 0.7 : 0.2)), JSON.stringify({ images: s.images, cut: s.cut.length, least: Math.min(...s.seen.map(p => p.n)), feet: [Math.min(...s.seen.map(p => p.low)), Math.max(...s.seen.map(p => p.low))] }))
      check('the zip opens and holds the pictures, the notes and how to use them', r.zip.every(Boolean)); check('a sprite stands in a 3D scene', r.board > 500, String(r.board)); check('a crowd of sprites looks like the same people one by one, in a few calls', r.crowd.look[0] > 2000 && Math.abs(r.crowd.look[0] - r.crowd.look[1]) < r.crowd.look[0] / 50 && r.crowd.calls[1] < 12 && r.crowd.calls[0] >= 120, JSON.stringify(r.crowd)); check('a sprite tells when its shot lands and when the move is over', r.told.join() === 'strike attack,finished attack', r.told.join()); check('the game gets its picture back at the same size', r.size[0] === r.size[1], r.size.join(' '))
    }),
    part(async () => {
      const lib = await t.load({}), who = lib.make({ look: 'west-sheriff', seed: 3 }), sizes = []
      const drawn = async style => {
        const canvas = document.createElement('canvas'); canvas.style.cssText = style; document.body.append(canvas)
        const at = t.people.portrait({ THREE: t.THREE, renderer: t.renderer, canvas, back: '#808080' }); await who.ready
        const look = async () => { for (let i = 0; i < 40; i++) { who.move({ time: i / 30 }); at.draw(who); await new Promise(requestAnimationFrame) }; const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && Math.abs(d[i] - 128) + Math.abs(d[i + 1] - 128) + Math.abs(d[i + 2] - 128) > 60) n++; return [canvas.width, canvas.height, n / (canvas.width * canvas.height) > 0.02] }
        sizes.push(await look()); if (style) { canvas.style.width = '200px'; canvas.style.height = '90px'; sizes.push(await look()) } canvas.remove()
      }
      await drawn('width: 90px; height: 160px'); await drawn('')
      return sizes
    }).then(r => check('a portrait fits its canvas, also after the phone was turned, and one without a size does not grow', JSON.stringify(r) === '[[90,160,true],[200,90,true],[300,150,true]]', JSON.stringify(r))),
  ])
  // By itself, because it counts milliseconds.
  await part(async () => {
    const lib = await t.load(), counts = [], { memory } = t.renderer.info; let worst = 0, last = performance.now(), on = true
    const tick = () => { const now = performance.now(); worst = Math.max(worst, now - last); last = now; if (on) requestAnimationFrame(tick) }
    for (let i = 0; i < 6; i++) {
      const cast = lib.dealt({ era: 'nineties', role: 'civilian', count: 10, seed: 3 }), all = cast.map(lib.make); all.forEach((p, k) => { p.root.position.x = (k - 4.5) * 0.4; p.tint(1.1, 1, 1); t.scene.add(p.root) })
      if (i === 2) { last = performance.now(); requestAnimationFrame(tick); const late = cast.map(lib.make); await Promise.all(late.map(p => p.ready)); on = false; late.forEach(p => p.dispose()) }
      await Promise.all(all.map(p => p.ready)); all.forEach(p => p.move({ time: 1 })); t.draw(); all.forEach(p => p.dispose()); t.draw(); counts.push(`${memory.textures}/${memory.geometries}`)
    }
    const gone = lib.make({ era: 'west', seed: 5 }), late = lib.make({ era: 'west', seed: 6 }); t.scene.add(late.root); gone.dispose(); late.dispose(); await late.ready; const left = late.root.children[0].children.length
    return { counts, worst: Math.round(worst), left, scene: t.scene.children.length }
  }).then(r => { check('six crowds leave nothing behind', new Set(r.counts.slice(1)).size === 1, r.counts.join(' ')); // About 30 ms alone, 100 on a busy machine, and 300 when they do not take turns.
    check('ten people arriving hold no frame for long', r.worst <= 150, r.worst + ' ms'); check('somebody sent away while on the way never shows up', r.left === 0 && r.scene === 1) })
  await part(async () => {
    // Horses, riders, dinosaurs and mechs: everybody is there, moves by numbers, strikes with what they hold, and falls.
    const lib = await t.load(), zoo = await lib.animals(), V = t.THREE.Vector3, { memory } = t.renderer.info, out = {}, kinds = {}, wrong = {}, said = async f => { try { await f(); return '' } catch (e) { return String(e.message ?? e) } }
    for (const [animal, about] of Object.entries(zoo).filter(([, a]) => a.kind !== 'animal')) {
      kinds[about.kind] = (kinds[about.kind] ?? 0) + 1
      const p = lib.make({ animal, seed: 2 }, { moves: Object.keys(about.moves) }); t.scene.add(p.root); await p.ready
      const bones = m => { p.move(m); return t.bones(p) }, pick = (b, test) => Object.keys(b).filter(n => test.test(n)).map(n => b[n].toArray().map(x => x.toFixed(3))).join(), LEGS = /^(hind_|fore_|back_|front_)/, whole = m => pick(bones(m), /./), step = { time: 3, walked: 0.5, pace: 1 }
      const first = whole(step); whole({ time: 30, down: 1 }); whole({ time: 60, swing: 0.5 }); const same = whole(step) === first, goes = whole({ ...step, walked: 0.9 }) !== first
      const legs = pick(bones({ ...step, time: 90 }), LEGS), struck = bones({ ...step, time: 120, swing: 0.45 }), upper = pick(struck, LEGS) === legs, tip = p.muzzle(), mouth = struck.mouth_tip, armed = about.weapon || about.hardpoints
      let trunk; p.root.traverse(o => { if (o.isBone && /^(barrel|body)$/.test(o.name)) trunk = o }); const lean = () => trunk.getWorldQuaternion(new t.THREE.Quaternion()); bones({ time: 150 }); const upright = lean(), strikes = await lib.attacks(animal); bones({ time: 180, down: 1 }); const fell = upright.angleTo(lean())
      let moved = 0; for (const act of Object.keys(about.moves)) { const a = whole({ time: 200, act, at: 0.1 }), b = whole({ time: 230, act, at: 0.55 }); if (a !== b) moved++; whole({ time: 260 }) }
      t.camera.position.set(0, 1.5, 16); t.camera.lookAt(0, 1.2, 0); p.move({ time: 300 }); const { n } = t.colour(0, 1)
      out[animal] = { same, goes, upper: !armed || upper, tip: !armed || tip.distanceTo(mouth) > 0.2, falls: fell > 1, strikes: strikes.length > 0, moved: moved === Object.keys(about.moves).length, seen: n > 300, save: JSON.stringify(lib.whoIs(JSON.parse(JSON.stringify(p.who)))) === JSON.stringify(p.who) }; p.dispose()
    }
    // On the ground the rider stands beside the horse, and nothing in between is shown.
    const r = lib.make({ animal: 'painted-mounted-sheriff' }, { moves: ['mount', 'dismount'] }); await r.ready; r.move({ time: 0 }); const at = () => t.bones(r).chest.clone(), up = at(); r.move({ time: 1, act: 'dismount', at: 1 }); r.move({ time: 1.01, act: 'dismount', at: 1 }); r.move({ time: 2, act: 'dismount', at: 1 }); const down = at(); r.move({ time: 2.016, act: 'mount', at: 0 }); const start = at(); r.move({ time: 5, act: 'mount', at: 1 }); r.move({ time: 5.016 }); const back = at()
    const saddle = { lower: up.y - down.y > 0.3, beside: Math.abs(down.x - up.x) > 0.3, starts: start.distanceTo(down) < 0.35, back: back.distanceTo(up) < 0.15 }
    // Another weapon, none at all, and a hardpoint of its own for a mech.
    const gun = r.muzzle().clone(); await r.arm('cavalry-sabre'); r.move({ time: 6 }); saddle.sabre = r.muzzle().distanceTo(gun) > 0.3; await r.arm(null); r.move({ time: 7, swing: 0.5 }); saddle.empty = r.who.weapon === null && r.muzzle().distanceTo(t.bones(r).mouth_tip) < 0.01; r.dispose()
    const m = lib.make({ animal: 'kestrel' }); await m.ready; m.move({ time: 0 }); const all = [0, 1, 2, 3].map(i => m.muzzle(i).clone()); await m.arm('mech-siege-gun', 2); await m.arm(null, 1); m.move({ time: 1 }); const mech = { four: new Set(all.map(v => v.toArray().map(x => x.toFixed(2)).join())).size === 4, changed: m.muzzle(2).distanceTo(all[2]) > 0.02, empty: m.muzzle(1) === null, kept: m.muzzle(3).distanceTo(all[3]) < 0.02, saved: JSON.stringify(m.who.loadout) === JSON.stringify(['mech-prism', null, 'mech-siege-gun', 'mech-frost']), modules: (await lib.modules()).length, hands: (await lib.weapons()).some(w => w.startsWith('mech-')) }
    wrong.nine = await said(() => m.arm('mech-frost', 9)); wrong.revolver = await said(() => m.arm('revolver')); m.dispose()
    const never = who => said(async () => { const p = lib.make(who); try { await p.ready } finally { p.dispose() } }); wrong.horse = await never({ animal: 'bay-horse', weapon: 'revolver' }); wrong.rider = await never({ animal: 'mounted-knight', weapon: 'mech-frost' }); wrong.list = await never({ animal: 'bastion', loadout: ['mech-frost'] })
    const counts = []; for (let i = 0; i < 4; i++) { const herd = ['union-cavalry', 'union-cavalry', 'red-guard', 'raptor'].map(animal => lib.make({ animal })); herd.forEach(p => t.scene.add(p.root)); await Promise.all(herd.map(p => p.ready)); herd.forEach(p => { p.move({ time: 1 }); p.tint(1.2, 1, 1) }); t.draw(); await lib.setQuality(i % 2 ? 'low' : 'medium'); lib.restyle(i % 2 ? 'regular' : 'comic'); t.draw(); herd.forEach(p => p.dispose()); t.draw(); counts.push(`${memory.textures}/${memory.geometries}`) }
    lib.dispose(); return { out, kinds, saddle, mech, wrong, counts }
  }).then(({ out, kinds, saddle, mech, wrong, counts }) => {
    check('horses, riders, dinosaurs and mechs are all there', JSON.stringify(kinds) === JSON.stringify({ horse: 12, rider: 26, dinosaur: 9, mech: 8 }) || Object.values(kinds).reduce((a, b) => a + b) === 55 && kinds.rider === 26 && kinds.mech === 8, JSON.stringify(kinds))
    for (const what of Object.keys(Object.values(out)[0])) { const bad = Object.keys(out).filter(a => !out[a][what]); check(`all 55: ${{ same: 'the same numbers give the same pose', goes: 'walk by how far they came', upper: 'strike without breaking step', tip: 'shoot from what they hold and not from the mouth of the horse', falls: 'fall', strikes: 'have a blow', moved: 'do every move they name', seen: 'are drawn', save: 'come back from a save' }[what]}`, !bad.length, bad.join(', ')) }
    check('a rider gets off, stands beside the horse, and gets back on', Object.values(saddle).every(Boolean), JSON.stringify(saddle)); check('a mech has a weapon of its own on each hardpoint', mech.four && mech.changed && mech.empty && mech.kept && mech.saved && mech.modules === 24 && !mech.hands, JSON.stringify(mech))
    check('the wrong weapon is refused with a reason', /hardpoints/.test(wrong.nine) && /does not fit a mech/.test(wrong.revolver) && /holds and wears nothing/.test(wrong.horse) && /mech/.test(wrong.rider) && /hardpoint/.test(wrong.list), JSON.stringify(wrong)); check('a herd leaves nothing behind', new Set(counts.slice(1)).size === 1, counts.join(' '))
  })
  await part(async () => {
    // Animals move by the same numbers as people, on four feet, and the new monsters strike in their own way.
    const lib = await t.load(), out = {}, V = t.THREE.Vector3, zoo = await lib.animals(), { memory } = t.renderer.info
    for (const [animal, { moves }] of Object.entries(zoo).filter(([, a]) => a.kind === 'animal')) {
      const p = lib.make({ animal, seed: 2 }, { moves: Object.keys(moves) }), low = p => { let y = 9; p.root.traverse(o => { if (o.isSkinnedMesh) { const v = new V(); for (let i = 0; i < o.geometry.attributes.position.count; i += 3) y = Math.min(y, o.localToWorld(o.getVertexPosition(i, v)).y) } }); return y }
      await p.ready; const bones = m => { p.move(m); return t.bones(p) }, text = m => Object.values(bones(m)).map(v => v.toArray().map(n => n.toFixed(4))).join(), one = { time: 3.3, walked: 0.7, pace: 1, glance: 0.4 }, first = text(one); text({ time: 9, down: 1 }); text({ time: 19, swing: 0.5 })
      const same = text({ ...one, time: 3.3 }) === first, tips = Object.keys(bones({ time: 0 })).filter(n => /^(front|back)_(leg|toes)_tip_[lr]$/.test(n)), slide = {}
      for (const [name, pace] of [['walk', 1], ['run', 1.6]]) {
        // How far one round of steps goes: the way after which the pose comes back. In metres a second, with the 1.2 of `unit`.
        const start = text({ time: 0, walked: 0, pace }), v = b => tips.map(n => b[n]); let round = 0, near = 9, far = false; const zero = v(bones({ time: 0, walked: 0, pace })).map(f => f.clone())
        for (let d = 0.2; d < 8; d += 0.005) { const off = v(bones({ time: 0, walked: d, pace })).reduce((s, f, i) => s + f.distanceTo(zero[i]), 0); far ||= off > 0.1; if (far && off < near) { near = off; round = d } else if (near < 0.02) break }
        let last, bad = 0, n = 0; const ground = tips.map(() => 9); for (let i = 0; i < 60; i++) v(bones({ time: 0, walked: i / 60 * round, pace })).forEach((f, k) => { ground[k] = Math.min(ground[k], f.y) })
        for (let i = 0; i < 240; i++) { const d = i / 120 * round; p.root.position.z = d; const f = v(bones({ time: 0, walked: d, pace })); if (last) f.forEach((g, k) => { if (g.y < ground[k] + 0.02 && last[k].y < ground[k] + 0.02) { bad += Math.abs(g.z - last[k].z); n++ } }); last = f.map(g => g.clone()) }
        slide[name] = Math.round(bad / n / (round / 120) * 100); slide[name + ' speed'] = +(round * 1.2 / (moves[name] ?? moves.walk).seconds).toFixed(2); p.root.position.z = 0
      }
      // The head nods while the legs walk on, and the mouth is where the head is.
      const legs = b => tips.map(n => b[n].toArray().map(x => x.toFixed(3))).join(), blow = await lib.attacks(animal), walking = legs(bones({ time: 40, walked: 0.4, pace: 1 })), over = bones({ time: 80, walked: 0.4, pace: 1, act: blow[0], at: 0.4, upper: true }), upper = legs(over) === walking, mouth = p.muzzle().distanceTo(over.head)
      bones({ time: 120 }); p.root.updateMatrixWorld(true); const stands = low(p), tall = t.bones(p).head.y; bones({ time: 160, down: 1 }); const lies = t.bones(p).head.y, floor = low(p)
      out[animal] = { same, slide, upper, mouth: +mouth.toFixed(2), stands: +stands.toFixed(3), floor: +floor.toFixed(3), falls: lies < tall * 0.7, blow, save: JSON.stringify(lib.whoIs(JSON.parse(JSON.stringify(p.who)))) === JSON.stringify(p.who) }; p.dispose()
    }
    const said = async f => { try { await f(); return '' } catch (e) { return String(e.message ?? e) } }, dog = lib.make({ animal: 'bulldog' }), never = (...a) => said(async () => { const p = lib.make(...a); try { await p.ready } finally { p.dispose() } }); await dog.ready
    const ready = await lib.readyMade(), fought = await lib.fighters({ count: ready.length, seed: 1 }), counts = []
    const wrong = [await never({ animal: 'unicorn' }), await never({ ready: 'bulldog' }), await never({ animal: 'bulldog', weapon: 'knife' }), await never({ animal: 'bulldog' }, { moves: ['punch'] }), await said(() => dog.arm('knife')), await said(() => dog.dress(['hat-pirate'])), await said(() => dog.wear(new t.THREE.Group()))]; await dog.arm(null); await dog.dress([]); dog.dispose()
    for (let i = 0; i < 4; i++) { const all = ['bulldog', 'bulldog', 'tabby-cat', 'ember-dragon'].map(animal => lib.make({ animal })); all.forEach(p => t.scene.add(p.root)); await Promise.all(all.map(p => p.ready)); all.forEach(p => { p.move({ time: 1 }); p.tint(1.2, 1, 1) }); t.draw(); await lib.setQuality(i % 2 ? 'low' : 'medium'); lib.restyle(i % 2 ? 'regular' : 'comic'); t.draw(); all.forEach(p => p.dispose()); t.draw(); counts.push(`${memory.textures}/${memory.geometries}`) }
    // Another folder: moves of their own are found there too, and one without animals says so.
    const away = await t.load({ art: './away/' }), far = async (...a) => { const p = away.make(...a); try { await p.ready } finally { p.dispose() } }, folder = [await said(() => far({ ready: 'goose' }, { moves: ['penguin_walk'] })), await said(() => far({ animal: 'bulldog' })), Object.keys(await away.animals().catch(() => ({}))).length]
    const strikes = {}; for (const id of ['werewolf-brute', 'werewolf-alpha', 'breacher']) { const p = lib.make({ ready: id }), at = m => { p.move(m); return t.bones(p).hand_r }; await p.ready; const down = at({ time: 5 }).y, high = Math.max(...[0.2, 0.3, 0.4].map((swing, i) => at({ time: 50 + i * 50, swing }).y)); strikes[id] = [(await lib.attacks(id))[0], +(high / down).toFixed(1)]; p.dispose() }
    return { out, wrong, counts, strikes, folder, mixed: [ready.length, ready.filter(n => zoo[n]).length, fought.filter(w => zoo[w.ready]).length, (await lib.readyMade('werewolf')).length] }
  }).then(({ out, wrong, counts, strikes, folder, mixed }) => {
    for (const [who, r] of Object.entries(out)) { check(`${who}: the same numbers give the same pose, and a save keeps it`, r.same && r.save); check(`${who}: walks and runs at the speed of such an animal`, r.slide['walk speed'] > 0.2 && r.slide['walk speed'] < 1.5 && (who === 'ember-dragon' || r.slide['run speed'] > r.slide['walk speed'] * 2), JSON.stringify(r.slide)); check(`${who}: strikes with the head while the legs walk, stands on the floor and drops dead on it`, r.upper && r.mouth < 0.8 && r.blow.length && Math.abs(r.stands) < 0.03 && r.floor > -0.1 && r.falls, JSON.stringify([r.blow.join(), r.mouth, r.stands, r.floor])) }
    check('an animal comes only by its own name, and holds and wears nothing', wrong.every(Boolean) && mixed[1] === 0 && mixed[2] === 0 && mixed[3] === 6, wrong.map(e => e.slice(0, 40)).join(' | ') + ' ' + mixed); check('four packs of animals leave nothing behind', new Set(counts.slice(2)).size === 1, counts.join(' '))
    check('moves of their own are found in any art folder, and a folder without animals says so', folder[0] === '' && /no animals in the art folder/.test(folder[1]) && !folder[2], folder.join(' | '))
    check('a werewolf slams or swipes, and a soldier punches', strikes['werewolf-brute'][0] === 'monster-slam' && strikes['werewolf-brute'][1] > 2 && strikes['werewolf-alpha'][0] === 'monster-swipes' && strikes.breacher[0] === 'punch', JSON.stringify(strikes))
  })
} catch (e) { failed.push(String(e)); console.log(String(e).slice(0, 1200)) }
await browser.close(); server.close(); rmSync(work, { recursive: true, force: true })
if (errors.length) { console.log('page errors:', errors.slice(0, 3)); failed.push('page errors') }
console.log(failed.length ? `${failed.length} failed` : 'All good')
process.exit(failed.length ? 1 : 0)
