// The picture in 3D. The town builder draws the land and the buildings, `people.army` the soldiers and `vehiclesview` everything with an engine. This file adds the
// camera, the fog, rings, shots and bars. It only reads the state of the rules. One square of the rules is two units of the scene.
import * as THREE from './three.js'
import { people, places, placesview, rts, vehicles, vehiclesview } from './sdk.js'
import { BUILT, PEOPLE, TEAMS, VEHICLES } from './data.js'
import { keepIn, HIGH, LONG, clamp, drawBars, march, mix, picker, shotsOf, turnTo } from './field.js'

const HALF = Math.PI / 2
const { SQUADS, HOUSES } = rts
/** Soldiers are drawn larger than life, or nobody could tell them apart from up here. */
const BIG = 1.4

/** The airfield is our own: a slab with a runway, three circles and a hut. `plain` is for a building the land would not take, so that nothing is ever invisible. */
export function airfield(h, plain = false) {
  const g = new THREE.Group(), box = (w, t, d, x, y, z, colour) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9 })); m.position.set(x, y, z); m.receiveShadow = m.castShadow = true; g.add(m) }
  const w = h.w * 2, d = h.h * 2, team = TEAMS[h.side].colour
  if (plain) { box(w - 0.6, 3, d - 0.6, w / 2, 1.5, d / 2, '#7d8478'); box(w - 0.4, 0.4, d - 0.4, w / 2, 3, d / 2, team) }
  else {
    box(w - 0.2, 0.36, d - 0.2, w / 2, 0, d / 2, '#6f7376'); for (let i = 0; i < 7; i++) box(0.9, 0.02, 0.16, 1.6 + i * 2.05, 0.19, d - 2, '#f3efe2'); box(w - 1, 0.02, 0.12, w / 2, 0.19, d - 3.3, team); box(w - 1, 0.02, 0.12, w / 2, 0.19, d - 0.7, team)
    for (const x of [3, 7, 11]) { const m = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.4, 28).rotateX(-HALF), new THREE.MeshBasicMaterial({ color: '#f3efe2' })); m.position.set(x, 0.2, 4.2); g.add(m) }
    box(2.6, 2.2, 2, w - 1.7, 1.1, 1.6, '#8b9183'); box(2.8, 0.22, 2.2, w - 1.7, 2.3, 1.6, team); box(1.5, 1.3, 1.3, w - 1.7, 3, 1.6, '#28434c'); box(1.8, 0.16, 1.6, w - 1.7, 3.7, 1.6, '#cfd3c4')
    for (const x of [1.2, 2.1, 3]) box(0.62, 1, 0.62, x, 0.6, 0.9, x === 2.1 ? team : '#5e6b52')
  }
  return g
}

export async function createPicture(host, sight, quality) {
  const view = await placesview.createPlaceView(host, { THREE, GLTFLoader: THREE.GLTFLoader, art: './art/', quality })
  const { renderer, camera, actors } = view, pen = sight.getContext('2d')
  const [crowd, motors] = await Promise.all([
    people.loadPeople({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/townspeople/', quality: 'low', unit: 1.2 }),
    vehiclesview.loadVehicles({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/vehicles/', quality: 'low', unit: 1.2 }),
  ])
  const armies = Object.fromEntries(await Promise.all(Object.entries(PEOPLE).map(async ([kind, who]) => [kind, await crowd.army(who, { room: 260 })]))), cloth = TEAMS.map(t => new THREE.Color(...t.cloth))
  for (const a of Object.values(armies)) { a.root.scale.setScalar(BIG); actors.add(a.root) }
  const stand = (kind, side, m, up, pose, at) => armies[kind].add(m.x / BIG, (ground(m.x / 2, m.y / 2) + up) / BIG, m.y / BIG, HALF - m.yaw, pose, at, cloth[side])
  const blasts = motors.blasts(); actors.add(blasts.root)
  camera.fov = 38; camera.far = 260; camera.updateProjectionMatrix()

  // ---- Many of one kind, one draw call each ----
  const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), eyes = new THREE.Vector3(), size = new THREE.Vector3(), spin = new THREE.Quaternion(), angles = new THREE.Euler(0, 0, 0, 'YXZ'), paint = new THREE.Color(), pools = []
  function many(geometry, material, room, order = 0) {
    const mesh = new THREE.InstancedMesh(geometry, material, room); mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = order
    for (let i = 0; i < room; i++) mesh.setColorAt(i, paint.setRGB(1, 1, 1))
    actors.add(mesh); pools.push(mesh); return mesh
  }
  function put(mesh, x, y, z, turn, sx, sy, sz, tint, pitch = 0) {
    const i = mesh.count; if (i >= mesh.instanceMatrix.count) return
    mesh.count++; mesh.setMatrixAt(i, matrix.compose(place.set(x, y, z), spin.setFromEuler(angles.set(pitch, turn, 0)), size.set(sx, sy, sz))); mesh.setColorAt(i, paint.set(tint))
  }
  const flat = opacity => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity, depthWrite: false, fog: false })
  const rings = many(new THREE.RingGeometry(0.86, 1, 28).rotateX(-HALF), flat(0.9), 260, 3), shade = many(new THREE.CircleGeometry(1, 20).rotateX(-HALF), flat(0.3), 80, 1), tiles = many(new THREE.PlaneGeometry(1, 1).rotateX(-HALF), flat(0.42), 140, 4)
  const oil = many(new THREE.CircleGeometry(1, 24).rotateX(-HALF), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0.4 }), 24)
  const tracers = many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), 160), loads = many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 60)

  // ---- The land ----
  let world = null, land = null, W = 0, H = 0, fog = null, veil = null, ghosts = new Map(), shown = new Map(), dug = new Set(), moved = new Map(), pads = new Map(), busy = false, queue = []
  const ground = (x, y) => places.groundAt(world.region.map, clamp(x * 2, 0, W * 2 - 0.01), clamp(y * 2, 0, H * 2 - 0.01))
  async function open(next) {
    clear(); world = next; land = next.land; W = land.width; H = land.height
    await view.show(world.region, world.region.start)
    // Fog lies over the land like a cloth and is drawn last, so it covers trees and houses as well.
    const n = W * H; veil = { now: new Float32Array(n).fill(1), data: new Uint8Array(n * 4) }
    const map = new THREE.DataTexture(veil.data, W, H); map.magFilter = map.minFilter = THREE.LinearFilter; veil.map = map
    const g = new THREE.PlaneGeometry(W * 2, H * 2, W, H).rotateX(-HALF).translate(W, 0, H), p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, ground(x / 2, z / 2) + 0.6); uv.setXY(i, x / (W * 2), z / (H * 2)) }
    fog = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#0a0f16', alphaMap: map, transparent: true, depthTest: false, depthWrite: false, fog: false })); fog.renderOrder = 20; fog.frustumCulled = false; actors.add(fog)
  }
  function clear() {
    if (fog) { actors.remove(fog); fog.geometry.dispose(); fog.material.alphaMap.dispose(); fog.material.dispose(); fog = null }
    for (const p of pads.values()) actors.remove(p); for (const u of units.values()) u.live?.dispose(); for (const w of wrecks) w.live?.dispose()
    units.clear(); wrecks.length = fallen.length = flying.length = bangs.length = 0; ghosts = new Map(); shown = new Map(); dug = new Set(); moved = new Map(); pads = new Map(); queue = []
  }
  const seenAt = (b, x, y) => b.sides[0].seen[Math.floor(y) * W + Math.floor(x)] ?? 0

  /** Brings the land up to date with a battle: what was cut down, moved, built or destroyed. After loading a save that is everything at once. */
  function settle(b) {
    const { region } = world, squares = [], me = b.sides[0]; let falling = false
    const cut = i => { if (dug.has(i)) return; dug.add(i); squares.push(...places.destroyAt(region, i % W * 2, Math.floor(i / W) * 2, 'bulldoze')) }
    for (const i in b.left) if (b.left[i] === 0 && me.seen[i]) cut(+i)
    const corners = []; for (const i in b.moved) if (moved.get(i) !== b.moved[i]) { moved.set(i, b.moved[i]); corners.push([i % (W + 1) * 2, Math.floor(i / (W + 1)) * 2, b.moved[i] / 50]) }
    if (corners.length) squares.push(...places.shapeAt(region, corners))
    const want = new Map(); for (const h of b.houses) if (h.side === 0) want.set(h.id, h); for (const h of me.known) want.set(h.id, h)
    ghosts.clear()
    for (const [id, was] of shown) if (!want.has(id)) {
      shown.delete(id)
      if (was.kind === 'airfield') { const p = pads.get(id); if (p) actors.remove(p); pads.delete(id); squares.push(...pave(was, false)) } else squares.push(...places.destroyAt(region, was.x * 2, was.y * 2, was.sold ? 'bulldoze' : 'blast'))
      falling ||= !was.sold
    }
    for (const h of want.values()) {
      if (h.rough > 0) { ghosts.set(h.id, h); continue }
      const stage = h.done >= 1 ? 1 : Math.max(0.05, Math.floor(h.done * 5) / 5), was = shown.get(h.id)
      if (was) { if (was.stage !== stage) { was.stage = stage; if (h.kind === 'airfield') pads.get(h.id).scale.y = stage; else squares.push(...places.updateAt(region, h.x * 2, h.y * 2, { stage })) } continue }
      for (let y = h.y; y < h.y + h.h; y++) for (let x = h.x; x < h.x + h.w; x++) if (land.ground[y * W + x] !== rts.GROUND.open) cut(y * W + x)
      const was2 = places.builtAt(region, h.x * 2, h.y * 2); if (was2) squares.push(...places.destroyAt(region, h.x * 2, h.y * 2, 'bulldoze'))
      for (let y = h.y; y < h.y + h.h; y++) for (let x = h.x; x < h.x + h.w; x++) { const t = region.map.tiles[y * 2][x * 2]; if (t === places.TILE.RUBBLE || t === places.TILE.CRATER) squares.push(...places.destroyAt(region, x * 2, y * 2, 'bulldoze')) }
      if (h.kind === 'airfield') { squares.push(...pave(h, true)); const p = pad(h); p.scale.y = stage; actors.add(p); pads.set(h.id, p) }
      else { const done = places.buildAt(region, h.x * 2, h.y * 2, BUILT[h.kind], { team: TEAMS[h.side].paint, style: 'modern', seed: h.id % 5, stage }); squares.push(...done); if (!done.length) { const p = pad(h, true); actors.add(p); pads.set(h.id, p) } }
      shown.set(h.id, { kind: h.kind, x: h.x, y: h.y, stage })
    }
    if (squares.length) queue.push([squares, falling])
    if (!busy && queue.length) { busy = true; const all = queue; queue = []; view.redraw(all.flatMap(q => q[0]), all.some(q => q[1])).finally(() => { busy = false }) }
  }
  // Nothing grows through an airfield.
  function pave({ x, y }, on) { const { w, h } = HOUSES.airfield, out = []; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) out.push(...(on ? places.buildAt(world.region, i * 2, j * 2, 'road') : places.destroyAt(world.region, i * 2, j * 2, 'bulldoze'))); return out }
  const sold = id => { const h = shown.get(id); if (h) h.sold = true }

  const pad = (h, plain) => { const g = airfield(h, plain); g.position.set(h.x * 2, ground(h.x + h.w / 2, h.y + h.h / 2) + 0.04, h.y * 2); return g }

  // ---- Who is where ----
  const units = new Map(), wrecks = [], fallen = [], flying = [], bangs = [], tone = new THREE.Color()
  const free = (x, y) => places.walkable(world.region.map, x, y)
  function soldiers(u, q, x, y, dt, b) {
    march(u, q, x, y, dt, b, { free, fallen, stand: (m, pose, at) => stand(q.kind, q.side, m, 0, pose, at) })
    if (q.carries && u.men[0]) { const m = u.men[0], wood = q.carries.kind === 'wood'; put(loads, m.x, ground(m.x / 2, m.y / 2) + 2.1, m.y, -m.yaw, wood ? 1.3 : 0.5, wood ? 0.22 : 0.42, wood ? 0.22 : 0.5, wood ? '#8a5a2f' : '#b5563a') }
  }
  function motor(u, q, x, y, yaw, dt) {
    const kind = VEHICLES[q.side][q.kind]
    if (!u.live) { u.live = motors.make(kind); actors.add(u.live.root); if (SQUADS[q.kind].flies) u.live.root.scale.setScalar(0.72); u.shots = 0; u.state = SQUADS[q.kind].flies ? { x, y, spun: 0 } : vehicles.makeVehicle(kind, { x, y, unit: 1.2 }) }
    const s = u.state, going = Math.hypot(x - s.x, y - s.y) / Math.max(dt, 0.001), since = q.since / rts.RULES.hz; if (q.since < u.since) u.shots++; u.since = q.since
    if (SQUADS[q.kind].flies) {
      const up = ground(x / 2, y / 2) + q.high * HIGH[q.kind], turned = turnTo(s.yaw ?? yaw, yaw) / Math.max(dt, 0.001)
      Object.assign(s, { x, y, z: up + 0.25, above: q.high * HIGH[q.kind], yaw, bank: mix(s.bank ?? 0, clamp(turned * 0.5, -0.6, 0.6), 0.1), pitch: mix(s.pitch ?? 0, q.kind === 'heli' ? clamp(-going * 0.022, -0.2, 0) : 0, 0.08), rev: q.kind === 'heli' ? 1 : q.high > 0 ? 1 : 0, speed: going, gear: q.high > 0.6 ? 0 : 1, shots: u.shots, since })
      put(shade, x, ground(x / 2, y / 2) + 0.08, y, 0, 2.2, 1, 2.2, '#05070a')
    } else {
      const l = LONG[q.kind] / 2, c = Math.cos(yaw), k = Math.sin(yaw), a = ground((x + c * l) / 2, (y + k * l) / 2), b = ground((x - c * l) / 2, (y - k * l) / 2), r = ground((x - k * 1.3) / 2, (y + c * 1.3) / 2), e = ground((x + k * 1.3) / 2, (y - c * 1.3) / 2), far = going * dt * 1.2
      Object.assign(s, { x, y, z: (a + b) / 2, yaw, tilt: Math.atan2(a - b, l * 2), roll: Math.atan2(e - r, 2.6), speed: going, turning: 0, turret: turnTo(yaw, q.aim), gun: 0.02, shots: u.shots, since, left: s.left + far, right: s.right + far })
    }
    u.live.move(s, dt)
  }
  /** One picture. `was` has where everybody was one step ago, and `t` is how far it is from there to now. */
  function frame(b, was, t, dt, marks) {
    const now = performance.now(); for (const p of pools) p.count = 0; for (const a of Object.values(armies)) a.clear()
    const alive = new Set()
    for (const q of b.squads) {
      const visible = q.side === 0 || seenAt(b, q.x, q.y) === 2; if (!visible) { const u = units.get(q.id); if (u?.live) u.live.root.visible = false; if (u) { u.men.length = 0; u.hidden = true } alive.add(q.id); continue }
      alive.add(q.id); const p = was.get(q.id) ?? q, x = mix(p.x, q.x, t) * 2, y = mix(p.y, q.y, t) * 2, yaw = p.yaw + turnTo(p.yaw, q.yaw) * t
      let u = units.get(q.id); if (!u) units.set(q.id, u = { men: [], live: null, since: 1e9 }); u.x = x; u.y = y; if (u.live) u.live.root.visible = true
      if (SQUADS[q.kind].men) soldiers(u, q, x, y, dt, b); else motor(u, q, x, y, yaw, dt)
      const picked = marks.picked.has(q.id), r = SQUADS[q.kind].size * 2 + (SQUADS[q.kind].men ? 0.5 : 0.9); u.z = ground(x / 2, y / 2) + (SQUADS[q.kind].flies ? q.high * HIGH[q.kind] : 0)
      put(rings, x, ground(x / 2, y / 2) + 0.14, y, 0, r, 1, r, picked ? '#ffffff' : TEAMS[q.side].colour); if (picked) put(rings, x, ground(x / 2, y / 2) + 0.13, y, 0, r * 0.86, 1, r * 0.86, TEAMS[q.side].colour)
    }
    for (const [id, u] of units) if (!alive.has(id)) { u.live?.dispose(); units.delete(id) }
    for (let i = fallen.length - 1; i >= 0; i--) { const f = fallen[i]; f.t += dt; if (f.t > 14 || fallen.length - i > 90) { fallen.splice(i, 1); continue } stand(f.kind, f.side, f, -Math.max(0, f.t - 11) * 0.2, 'fall', clamp(f.t / 0.8, 0, 1)) }
    for (let i = wrecks.length - 1; i >= 0; i--) {
      const w = wrecks[i]; w.t += dt; if (w.t > 18) { w.live.dispose(); wrecks.splice(i, 1); continue }
      if (w.drop > 0) { w.drop = Math.max(0, w.drop - dt * 1.4); w.state.z = w.floor + w.drop ** 0.6 * w.high; w.state.yaw += dt * 3; w.state.falling = {}; if (!w.drop) { w.state.falling = null; w.state.z = w.floor; w.state.wreck = 0; blasts.boom({ x: w.state.x, y: w.floor + 0.5, z: w.state.y }, 2.4) } } else w.state.wreck += dt
      w.live.move(w.state, dt)
    }
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i]; f.t += dt; if (f.t < 0) continue
      const k = Math.min(1, f.t / f.long), x = mix(f.x, f.tx, k), y = mix(f.y, f.ty, k), z = mix(f.z, f.tz, k) + (f.look === 'bomb' ? -(k * k - k) * 0 : 0), turn = -Math.atan2(f.ty - f.y, f.tx - f.x), up = Math.atan2(f.tz - f.z, Math.hypot(f.tx - f.x, f.ty - f.y))
      if (f.look === 'bullets') { matrix.compose(place.set(x, z, y), spin.setFromEuler(angles.set(0, turn, up)), size.set(1.5, 0.05, 0.05)); if (tracers.count < 160) { tracers.setMatrixAt(tracers.count, matrix); tracers.setColorAt(tracers.count++, tone.set('#ffe59a')) } }
      else { matrix.compose(place.set(x, z, y), spin.setFromEuler(angles.set(0, turn, up)), size.set(f.look === 'shell' ? 1.6 : 0.7, 0.14, 0.14)); if (tracers.count < 160) { tracers.setMatrixAt(tracers.count, matrix); tracers.setColorAt(tracers.count++, tone.set(f.look === 'shell' ? '#ffd27a' : f.look === 'bomb' ? '#2d3326' : '#e8e4da')) } if (f.look === 'rocket' && now - f.puffed > 45) { f.puffed = now; blasts.puff({ x, y: z, z: y }, 0.55) } }
      if (k >= 1) { flying.splice(i, 1); if (f.look !== 'bullets') blasts.boom({ x: f.tx, y: f.tz, z: f.ty }, f.look === 'bomb' ? 3 : f.look === 'shell' ? 1.1 : 1.2); else if (Math.random() < 0.3) blasts.puff({ x: f.tx, y: f.tz - 0.6, z: f.ty }, 0.35) }
    }
    for (const g of [...ghosts.values()].map(h => ({ ...h, ok: true, site: true })).concat(marks.plan ?? [])) for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (!g.site || !x || !y || x === g.w - 1 || y === g.h - 1) put(tiles, (g.x + x) * 2 + 1, ground(g.x + x + 0.5, g.y + y + 0.5) + 0.16, (g.y + y) * 2 + 1, 0, 1.86, 1, 1.86, g.site ? '#ffd35c' : g.ok ? '#6cf08a' : '#ff5a47')
    for (const [x, y] of land.oil) { const i = y * W + x; if (!b.sides[0].seen[i] || b.houses.some(h => h.kind === 'refinery' && h.x <= x && h.x + h.w > x && h.y <= y && h.y + h.h > y)) continue; for (const [a, c, r] of [[0, 0, 1.5], [1.5, 0.7, 0.8], [-1.2, 1, 0.9], [-0.6, -1.3, 0.7]]) put(oil, x * 2 + 1 + a, ground(x + 0.5 + a / 2, y + 0.5 + c / 2) + 0.06 + r * 0.01, y * 2 + 1 + c, 0, r, 1, r * 0.8, '#14110e') }
    for (const [x, y, k, colour] of marks.pings) { const r = 0.6 + k * 1.6; put(rings, x * 2, ground(x, y) + 0.2, y * 2, 0, r, 1, r, colour) }
    for (const p of pools) { p.instanceMatrix.needsUpdate = true; p.instanceColor.needsUpdate = true }
    for (const a of Object.values(armies)) a.show()
    blasts.update(dt); aimCamera(); view.draw(); drawBars(pen, wide, tall, b, marks, { land, units, seenAt, project, ground })
  }
  /** The fog follows what the player sees, a little later, so that it does not jump. Once for each step of the rules. */
  function mist(b, all = false) {
    const seen = b.sides[0].seen, { now, data, map } = veil
    for (let i = 0; i < now.length; i++) { const x = i % W; let v = 0; for (const j of [i, x ? i - 1 : i, x < W - 1 ? i + 1 : i, i >= W ? i - W : i, i < now.length - W ? i + W : i]) v += seen[j] === 2 ? 0 : seen[j] ? 0.42 : 0.94; now[i] += (v / 5 - now[i]) * (all ? 1 : 0.16); data[i * 4 + 1] = now[i] * 255; data[i * 4 + 3] = 255 }
    map.needsUpdate = true
  }
  /** What happened, once each. */
  function react(events, b) {
    for (const e of events) {
      if (e.is === 'shot') {
        if (!(seenAt(b, e.x, e.y) === 2 || seenAt(b, e.tx, e.ty) === 2)) continue
        flying.push(...shotsOf(e, units.get(e.from), ground))
      } else if (e.is === 'fell') {
        const u = units.get(e.id); if (!u) continue; units.delete(e.id)
        if (SQUADS[e.kind].men) for (const m of u.men) fallen.push({ kind: e.kind, side: e.side, ...m, t: -Math.random() * 0.2 })
        else if (u.live && u.live.root.visible) { const floor = ground(e.x, e.y); if (!SQUADS[e.kind].flies) { u.state.wreck = 0; blasts.boom({ x: u.state.x, y: floor + 0.8, z: u.state.y }, 2) } wrecks.push({ live: u.live, state: u.state, t: 0, floor, high: e.high * HIGH[e.kind] ?? 0, drop: SQUADS[e.kind].flies && e.high > 0.1 ? 1 : 0 }) } else u.live?.dispose()
      } else if (e.is === 'razed' && (e.side === 0 || seenAt(b, e.x, e.y) === 2)) { const { w, h } = HOUSES[e.kind]; for (let i = 0; i < Math.min(6, w * h / 6 + 1); i++) blasts.boom({ x: (e.x + Math.random() * w) * 2, y: ground(e.x, e.y) + 1, z: (e.y + Math.random() * h) * 2 }, 1.6 + w * 0.16) }
    }
  }

  // ---- The eye ----
  const eye = { x: 40, y: 30, far: 44 }
  function aimCamera() {
    const k = eye.far * 0.00066 * (800 / tall); keepIn(eye, W, H, wide / 2 * k, tall / 2 * k * 1.25)
    const { x, y, far } = eye, tilt = mix(0.98, 0.8, clamp((60 - far) / 40, 0, 1)), g = ground(x, y), back = Math.cos(tilt) * far, up = Math.sin(tilt) * far
    view.look({ x: x * 2, y: y * 2 + back, z: g + up, yaw: -HALF, pitch: -tilt }); camera.updateMatrixWorld()
  }
  let wide = 1, tall = 1
  function resize(ratio, bottom = 0, top = 0) { const r = host.getBoundingClientRect(); wide = r.width; tall = r.height; view.resize?.(wide, tall, ratio); renderer.setPixelRatio(ratio); renderer.setSize(wide, tall, false); camera.aspect = wide / tall; camera.setViewOffset(wide, tall, 0, (bottom - top) / 2, wide, tall); const d = Math.min(2, devicePixelRatio); sight.width = wide * d; sight.height = tall * d; pen.setTransform(d, 0, 0, d, 0, 0) }
  // The view keeps everybody in a group with an origin of its own.
  function project(x, y, z) { actors.localToWorld(place.set(x, z, y)).project(camera); return [(place.x + 1) / 2 * wide, (1 - place.y) / 2 * tall, place.z < 1] }
  /** The square under a point of the screen. */
  function squareAt(px, py) {
    actors.worldToLocal(place.set(px / wide * 2 - 1, 1 - py / tall * 2, 0.5).unproject(camera)); const o = actors.worldToLocal(eyes.copy(camera.position)), dx = place.x - o.x, dy = place.y - o.y, dz = place.z - o.z, n = Math.hypot(dx, dy, dz); if (dy > -0.01) return null
    let t = 0; for (let step = 4; step > 0.02; step /= 3) { for (let i = 0; i < 90; i++) { const y = o.y + dy / n * (t + step); if (y < ground((o.x + dx / n * (t + step)) / 2, (o.z + dz / n * (t + step)) / 2)) break; t += step } }
    const x = (o.x + dx / n * t) / 2, y = (o.z + dz / n * t) / 2; return x >= 0 && y >= 0 && x < W && y < H ? [x, y] : null
  }
  const { squadAt, inBox } = picker({ units, seenAt, project, scale: () => 640 / eye.far })
  function pan(dx, dy) { const k = eye.far * 0.00066 * (800 / tall); eye.x = clamp(eye.x - dx * k, 2, W - 2); eye.y = clamp(eye.y - dy * k * 1.25, 2, H - 2) }
  function zoom(times, px, py) { const at = squareAt(px, py); eye.far = clamp(eye.far / times, 22, 92); if (at) { aimCamera(); const now = squareAt(px, py); if (now) { eye.x = clamp(eye.x + at[0] - now[0], 2, W - 2); eye.y = clamp(eye.y + at[1] - now[1], 2, H - 2) } } }
  /** Where a spot of the land is on the screen. */
  const at = (x, y) => project(x * 2, y * 2, ground(x, y))
  return { open, settle, sold, at, frame, mist, react, resize, squareAt, squadAt, inBox, pan, zoom, eye, renderer, get busy() { return busy || queue.length > 0 }, async prepare() { await view.prepare() }, setQuality: q => view.setQuality(q), dispose() { clear(); view.dispose() } }
}
