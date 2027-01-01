// Turns this 3D game into the art of a flat one. Open bake.html, press the button and save the files. The flat version of this game is made exactly so.
// It is also the example for your own game: `photoBooth` takes the pictures, and `packPictures` puts them on one image.
import * as THREE from './three.js'
import { people, places, placesview, rts, spritemaker, vehicles, vehiclesview } from './sdk.js'
import { BUILT, MAPS, PEOPLE, TEAMS, VEHICLES } from './data.js'
import { airfield } from './draw.js'
import { LONG } from './field.js'
import { forget, worldOf } from './land.js'

/** Pixels for one square of the rules, which is two units of the scene. The ground has no edges, so half as many do for it. */
const SQUARE = 44, GROUND = 24, TILT = 48, HALF = Math.PI / 2, { TILE } = places, { HOUSES } = rts
const LINES = ['wall', 'sandbags', 'gate']

export async function bake(say = () => {}) {
  const view = await placesview.createPlaceView(document.getElementById('view'), { THREE, GLTFLoader: THREE.GLTFLoader, art: './art/', quality: 'high' }), { scene, renderer, actors } = view, files = {}
  const booth = spritemaker.photoBooth({ THREE, renderer, scene, origin: actors, pixels: SQUARE / 2, tilt: TILT }), fine = spritemaker.photoBooth({ THREE, renderer, scene, origin: actors, pixels: GROUND / 2, tilt: TILT, finer: 2 })
  // Smoke would keep the colour of the ground behind it, and a fire has to move. The flat game makes its own.
  const still = () => scene.traverse(o => { if (o.isMesh && (o.material.transparent && o.material.opacity < 0.3 || o.material.emissiveIntensity > 2)) o.visible = false })
  const save = (name, canvas, quality) => new Promise(done => canvas.toBlob(b => { files[name] = b; done() }, 'image/webp', quality)), over = a => view.look({ x: a.x + a.w / 2, y: a.y + a.h / 2 + 14, z: 26, yaw: -HALF, pitch: -1 })
  const fresh = i => { forget(); return worldOf({ map: i, seed: MAPS[i].seed }) }
  const things = {}, lands = [], highest = (map, a) => { let z = 0; for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) z = Math.max(z, places.groundAt(map, x + 0.5, y + 0.5)); return z }

  // ---- The land: the ground with nothing on it, then one tree and one rock at a time ----
  for (const [i, { name, terrain }] of MAPS.entries()) {
    say(`${name}: the ground`)
    const { region, land } = fresh(i), { map } = region, W = map.width, H = map.height, plants = []
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (map.tiles[y][x] === TILE.TREE || map.tiles[y][x] === TILE.RAMPART) plants.push([x, y, map.tiles[y][x]])
    const only = keep => { const one = fresh(i).region; for (const [x, y] of plants) if (!keep || x !== keep[0] || y !== keep[1]) places.destroyAt(one, x, y, 'bulldoze'); return one }
    await view.show(only(), region.start); const whole = { x: 0, y: 0, w: W, h: H, up: 8 }; over(whole)
    const ground = fine.print(fine.shoot(whole, false)); await save(`ground-${i}.webp`, ground.canvas, 0.62)
    const chosen = [[TILE.TREE, 'tree', 5], [TILE.RAMPART, 'rock', 4]].flatMap(([tile, kind, n]) => plants.filter(([x, y, t]) => t === tile && x > 20 && y > 16 && x < W - 14 && y < H - 14).filter((_, k, all) => k % Math.max(1, Math.floor(all.length / n)) === 0).slice(0, n).map((p, k) => [p, `${kind}-${terrain}-${k}`]))
    const areaOf = ([x, y]) => { const a = { x: x - 18, y: y - 12, w: 30, h: 22 }; return { ...a, up: 11 + Math.ceil(highest(map, a)) } }, before = chosen.map(([p]) => { const a = areaOf(p); over(a); return booth.shoot(a) })
    for (const [k, [p, id]] of chosen.entries()) { say(`${name}: ${id}`); await view.show(only(p), region.start); const a = areaOf(p); over(a); things[id] = booth.cut(booth.shoot(a), before[k], [p[0] + 1, p[1] + 1, places.groundAt(map, p[0] + 1, p[1] + 1)]) }
    lands.push({ width: land.width, height: land.height, top: Math.round(ground.top), ground: [...land.ground].join(''), heights: [...land.heights].join(' '), starts: land.starts, oil: land.oil })
  }

  // ---- Buildings, in both colours, on flat ground ----
  {
    const { region } = fresh(0), { map } = region, base = () => { const one = fresh(0).region; for (let y = 0; y < map.height; y += 2) for (let x = 0; x < map.width; x += 2) if (map.tiles[y][x] === TILE.TREE || map.tiles[y][x] === TILE.RAMPART) places.destroyAt(one, x, y, 'bulldoze'); return one }
    // The flattest place there is, with room round it.
    const bare = base(); let at = null, least = Infinity; for (let y = 24; y < map.height - 24; y += 2) for (let x = 18; x < map.width - 26; x += 2) { if (!places.canPlaceAt(bare, x, y, 'command')) continue; let lo = 99, hi = -99; for (let j = -4; j < 14; j += 2) for (let i = -4; i < 16; i += 2) { const z = places.groundAt(map, x + i, y + j); lo = Math.min(lo, z); hi = Math.max(hi, z) } if (hi - lo < least) { least = hi - lo; at = [x, y] } }
    const [x, y] = at, floor = places.groundAt(map, x + 4, y + 4), areaOf = (w, h) => ({ x: x - 16, y: y - 7, w: w + 22, h: h + 11, up: 20 + Math.ceil(floor) }), empty = new Map()
    await view.show(bare, region.start)
    for (const kind of Object.keys(HOUSES)) { const { w, h } = HOUSES[kind], a = areaOf(w * 2, h * 2), key = w + 'x' + h; if (!empty.has(key)) { over(a); empty.set(key, booth.shoot(a)) } }
    const from = [x, y, floor], shot = (w, h) => { const a = areaOf(w * 2, h * 2); over(a); still(); return booth.cut(booth.shoot(a), empty.get(w + 'x' + h), from) }
    for (const side of [0, 1]) for (const kind of Object.keys(HOUSES)) {
      say(`${TEAMS[side].name}: ${HOUSES[kind].name}`); const { w, h } = HOUSES[kind]
      if (kind === 'airfield') { const clear = base(); for (let j = 0; j < h * 2; j += 2) for (let i = 0; i < w * 2; i += 2) places.buildAt(clear, x + i, y + j, 'road'); await view.show(clear, region.start); const pad = airfield({ w, h, side }); pad.position.set(x, floor + 0.04, y); actors.add(pad); things[`${kind}-${side}`] = shot(w, h); actors.remove(pad); continue }
      const one = base(); places.buildAt(one, x, y, BUILT[kind], { team: TEAMS[side].paint, style: 'modern', seed: 1 }); await view.show(one, region.start); things[`${kind}-${side}`] = shot(w, h)
      if (side || LINES.includes(kind)) continue
      // What is left of it, which has no colour.
      await view.redraw(places.destroyAt(one, x, y, 'blast')); things[`${kind}-gone`] = shot(w, h)
    }
  }
  { say('Packing'); const { image, frames } = spritemaker.packPictures(things, 2048); await save('things.webp', image, 0.86); files['things.json'] = new Blob([JSON.stringify(frames)]) }

  // ---- Soldiers and vehicles, on nothing ----
  scene.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) o.visible = false })
  const small = { x: -2.4, y: -2.4, w: 4.8, h: 4.8, up: 3.6, down: 0.6 }, men = {}, rounds = {}, moves = { stand: 1, aim: 1, duck: 1, run: 8, advance: 8, attack: 6, fall: 7 }
  const crowd = await people.loadPeople({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/townspeople/', quality: 'medium', unit: 1.2 })
  for (const [kind, who] of Object.entries(PEOPLE)) {
    const army = await crowd.army(who, { room: 2 }); army.root.scale.setScalar(1.4); actors.add(army.root)
    for (const [side, team] of TEAMS.entries()) for (const [pose, n] of Object.entries(moves)) { say(`${team.name} ${kind}: ${pose}`)
      for (let k = 0; k < n; k++) for (let d = 0; d < 5; d++) { // From straight up to straight down, over the right. The left is the same, turned round.
        const at = pose === 'run' ? k / n * army.rounds.run : pose === 'advance' ? k / n * army.rounds.advance : pose === 'fall' ? k / (n - 1) : k / n
        army.clear(); army.add(0, 0, 0, HALF - (d * 45 - 90) / 180 * Math.PI, pose, at, new THREE.Color(...team.cloth)); army.show(); men[`${kind}-${side}-${pose}-${d}-${k}`] = booth.print(booth.shoot(small, false)) } await new Promise(requestAnimationFrame) }
    actors.remove(army.root); rounds[kind] = [army.rounds.run, army.rounds.advance].map(n => +n.toFixed(3)); army.dispose()
  }
  { const { image, frames } = spritemaker.packPictures(men, 2048); await save('men.webp', image, 0.8); files['men.json'] = new Blob([JSON.stringify({ rounds, moves, frames })]) }

  const motors = await vehiclesview.loadVehicles({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/vehicles/', quality: 'medium', unit: 1.2 }), cars = {}, turrets = {}
  for (const kinds of VEHICLES) for (const [q, kind] of Object.entries(kinds)) {
    say(kind); const live = motors.make(kind); await live.ready; actors.add(live.root); const flies = !LONG[q]; if (flies) live.root.scale.setScalar(0.72)
    const pose = flies ? { x: 0, y: 0, z: 0.25, above: 5, yaw: 0, rev: q === 'heli' ? 1 : 1, gear: 0, speed: 0 } : vehicles.makeVehicle(kind, { x: 0, y: 0, unit: 1.2 }); live.move(pose, 0.016)
    const box = new THREE.Box3().setFromObject(live.root), r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 / actors.matrixWorld.getMaxScaleOnAxis() + 0.6, area = { x: -r, y: -r, w: r * 2, h: r * 2, up: 4.5, down: 0.4 }
    const part = n => live.root.getObjectByName(n), rotor = part('rotor'), turret = flies ? null : part('turret'), turn = i => { live.move({ ...pose, yaw: i * Math.PI / 8 }, 0); live.root.updateMatrixWorld(true) }
    // The flat game turns the big rotor by itself.
    if (rotor) { turn(0); const p = actors.worldToLocal(rotor.getWorldPosition(new THREE.Vector3())); const wide = new THREE.Box3().setFromObject(rotor); turrets[kind] = [p.x, p.y, (wide.max.x - wide.min.x) / 2 / actors.matrixWorld.getMaxScaleOnAxis()].map(n => +n.toFixed(2)); rotor.visible = false }
    for (let i = 0; i < 16; i++) { turn(i); if (rotor) rotor.visible = false; if (turret) turret.visible = false; cars[`${kind}-${i}`] = booth.print(booth.shoot(area, false)); if (turret) turret.visible = true }
    if (turret) { // The turret on its own, counted from where it turns.
      const rest = []; live.root.traverse(o => { if (o.isMesh && o.visible) { let p = o; while (p && p !== turret) p = p.parent; if (!p) rest.push(o) } }); for (const o of rest) o.visible = false
      turn(0); const p = actors.worldToLocal(turret.getWorldPosition(new THREE.Vector3())); turrets[kind] = [p.x, p.y].map(n => +n.toFixed(2))
      for (let i = 0; i < 16; i++) { turn(i); const c = actors.worldToLocal(turret.getWorldPosition(new THREE.Vector3())); cars[`${kind}-top-${i}`] = booth.print(booth.shoot(area, false), [c.x, c.z, c.y]) }
      for (const o of rest) o.visible = true
    }
    live.dispose(); await new Promise(requestAnimationFrame)
  }
  { const { image, frames } = spritemaker.packPictures(cars, 2048); await save('motors.webp', image, 0.8); files['motors.json'] = new Blob([JSON.stringify({ turrets, frames })]) }
  files['lands.js'] = new Blob([`// Made by bake.html of the 3D game: every land as the rules see it. The photos of the ground are in art/.\nexport const SQUARE = ${SQUARE}, GROUND = ${GROUND}, TILT = ${TILT}\nexport const LANDS = ${JSON.stringify(lands, null, 1)}\n`])
  view.dispose(); return files
}

document.getElementById('make').onclick = async e => {
  e.target.disabled = true; const text = document.getElementById('say'), out = document.getElementById('out')
  try {
    window.files = await bake(t => { text.textContent = t }); text.textContent = 'Done. Save these files into the art folder of the flat game, and lands.js next to its rules.'
    for (const [name, blob] of Object.entries(window.files)) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.textContent = `${name}, ${Math.ceil(blob.size / 1024)} KB`; out.append(a); if (name.endsWith('.webp')) { const i = new Image(); i.src = a.href; i.alt = name; out.append(i) } }
  } catch (error) { text.textContent = 'That did not work: ' + error.message; window.failed = error.stack }
}
