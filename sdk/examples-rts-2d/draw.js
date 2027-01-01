// The picture in flat 2D, on a plain canvas. Everything in it is a photo of the 3D version, made by its bake.html: the ground, every tree and building,
// the soldiers in eight directions and the vehicles in sixteen, with turrets of their own. It answers the same calls as the 3D picture, so the rest of the
// game is the same file. One square of the rules is two units here, as in field.js, and SQUARE pixels of the photos.
import { rts } from './sdk.js'
import { TEAMS, VEHICLES } from './data.js'
import { keepIn, HIGH, LONG, clamp, drawBars, march, mix, picker, shotsOf, turnTo } from './field.js'
import { GROUND, SQUARE, TILT, LANDS } from './lands.js'
import { askOf } from './land.js'

const { SQUADS, HOUSES } = rts, U = SQUARE / 2, SIN = Math.sin(TILT * Math.PI / 180), COS = Math.cos(TILT * Math.PI / 180), ROUND = Math.PI * 2, TERRAINS = ['desert', 'woodland', 'alien']
/** A squad in a photo is seen from five sides. The other three are the same ones turned round. */
const facing = yaw => { let a = Math.round(yaw / Math.PI * 4) * 45 % 360; if (a > 180) a -= 360; if (a <= -180) a += 360; const flip = a > 90 || a < -90; if (flip) a = a > 0 ? 180 - a : -180 - a; return [(a + 90) / 45, flip] }

async function picture(name) { const i = new Image(); i.src = './art/' + name; await i.decode(); return i }
const list = async name => { const r = await fetch('./art/' + name); if (!r.ok) throw Error(`${name}: ${r.status}`); return r.json() }

export async function createPicture(host, sight) {
  const [things, spots, men, walks, motors, cars] = await Promise.all([picture('things.webp'), list('things.json'), picture('men.webp'), list('men.json'), picture('motors.webp'), list('motors.json')])
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; host.append(canvas); const ink = canvas.getContext('2d', { alpha: false }), pen = sight.getContext('2d'), grounds = []
  /** Draws one photo with its spot at x, y. */
  const stamp = (sheet, f, x, y) => { if (f) ink.drawImage(sheet, f[0], f[1], f[2], f[3], x + f[4], y + f[5], f[2], f[3]) }
  const kinds = Object.fromEntries(TERRAINS.flatMap(t => ['tree', 'rock'].map(k => [k + t, Object.keys(spots).filter(n => n.startsWith(`${k}-${t}-`))])))
  // Fire and smoke, painted once. A blast is a handful of these.
  const ball = (...stops) => { const c = document.createElement('canvas'); c.width = c.height = 64; const p = c.getContext('2d'), g = p.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([at, colour]) => g.addColorStop(at, colour)); p.fillStyle = g; p.fillRect(0, 0, 64, 64); return c }
  const FIRE = ball([0, '#fff6d0'], [0.3, '#ffc048e0'], [0.65, '#f0641e90'], [1, '#a0280000']), SMOKE = ball([0, '#5a544ca8'], [0.6, '#4a454060'], [1, '#3a363000']), PALE = ball([0, '#d8d4caa0'], [0.6, '#c8c4ba50'], [1, '#b8b4aa00']), GLOW = ball([0, '#ffffffe8'], [0.4, '#ffe08a90'], [1, '#ffb03000'])

  // ---- The land ----
  let world = null, land = null, W = 0, H = 0, high = null, plants = [], fog = null, ghosts = [], shown = new Map(), ruins = [], dug = new Set(), moved = {}
  /** How high the ground is at a place in squares, in units. */
  const ground = (x, y) => { x = clamp(x, 0, W - 0.001); y = clamp(y, 0, H - 0.001); const i = Math.floor(x), j = Math.floor(y), a = x - i, c = y - j, k = j * (W + 1) + i; return mix(mix(high[k], high[k + 1], a), mix(high[k + W + 1], high[k + W + 2], a), c) / 50 }
  /** From units to pixels of the photos: right, and down. */
  const px = x => x * U, py = (y, z) => y * U * SIN - z * U * COS
  // Seeded 3D maps have no baked photograph. Project the same height grid once on load.
  function landscape(terrain) {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')
    canvas.width = W * GROUND; canvas.height = Math.ceil(H * GROUND * SIN) + 256
    const base = { desert: '#c9ae78', woodland: '#7f9358', jungle: '#5f8f4e', alien: '#8a6fa8' }[terrain]
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const kind = land.ground[y * W + x]
      ctx.beginPath()
      for (const [i, j] of [[x,y],[x+1,y],[x+1,y+1],[x,y+1]]) ctx.lineTo(i * GROUND, 128 + (j * SIN - ground(i, j) / 2 * COS) * GROUND)
      ctx.closePath()
      ctx.fillStyle = ctx.strokeStyle = kind === rts.GROUND.wet ? '#4f86a3' : kind === rts.GROUND.shut ? '#655745' : base
      ctx.stroke(); ctx.fill()
      ctx.fillStyle = 'rgba(0,0,0,' + clamp(0.09 + (ground(x, y) - ground(x + 1, y + 1)) * 0.1, 0, 0.32) + ')'
      ctx.fill()
    }
    return canvas
  }
  async function open(next) {
    clear(); world = next; land = next.land; W = land.width; H = land.height; high = Float32Array.from(land.heights)
    if (next.index === null) grounds[null] = landscape(next.terrain)
    else grounds[next.index] ??= await picture(`ground-${next.index}.webp`)
    const biome = next.terrain ?? askOf({ map: next.index }).terrain
    const terrain = biome === 'jungle' ? 'woodland' : biome
    plants = Array.from({ length: H }, () => [])
    for (let i = 0; i < W * H; i++) { const kind = land.ground[i] === rts.GROUND.tree ? 'tree' : land.ground[i] === rts.GROUND.rock ? 'rock' : ''; if (!kind) continue; const x = i % W, y = Math.floor(i / W), own = kinds[kind + terrain]; plants[y].push([i, x, spots[own[(x * 7 + y * 13 + x * y) % own.length]], kind === 'tree']) }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const p = c.getContext('2d'); fog = { canvas: c, pen: p, data: p.createImageData(W, H), now: new Float32Array(W * H).fill(1) }
  }
  function clear() { units.clear(); wrecks.length = fallen.length = flying.length = bits.length = 0; ghosts = []; shown = new Map(); ruins = []; dug = new Set(); moved = {} }
  const seenAt = (b, x, y) => b.sides[0].seen[Math.floor(y) * W + Math.floor(x)] ?? 0

  /** Brings the land up to date with a battle: what was cut down, levelled, built or destroyed. */
  function settle(b) {
    const me = b.sides[0]; for (const i in b.left) if (b.left[i] === 0 && me.seen[i]) dug.add(+i)
    for (const i in b.moved) if (moved[i] !== b.moved[i]) moved[i] = high[i] = b.moved[i]
    const want = new Map(); for (const h of b.houses) if (h.side === 0) want.set(h.id, h); for (const h of me.known) want.set(h.id, h)
    for (const [id, was] of shown) if (!want.has(id)) { shown.delete(id); if (!was.sold && spots[was.kind + '-gone']) ruins.push({ ...was, t: 0 }) }
    ghosts = []
    for (const h of want.values()) {
      if (h.rough > 0) { ghosts.push(h); continue }
      if (!shown.has(h.id)) { for (let y = h.y; y < h.y + h.h; y++) for (let x = h.x; x < h.x + h.w; x++) dug.add(y * W + x); ruins = ruins.filter(r => r.x >= h.x + h.w || r.x + HOUSES[r.kind].w <= h.x || r.y >= h.y + h.h || r.y + HOUSES[r.kind].h <= h.y) }
      shown.set(h.id, { kind: h.kind, side: h.side, x: h.x, y: h.y, w: h.w, h: h.h, done: h.done, sold: shown.get(h.id)?.sold })
    }
  }
  const sold = id => { const h = shown.get(id); if (h) h.sold = true }

  // ---- Who is where ----
  const units = new Map(), wrecks = [], fallen = [], flying = [], bits = []
  const bit = (look, x, y, z, r, long, up = 0, grow = 1, t = 0) => { if (bits.length < 500) bits.push({ look, x, y, z, r, long, up, grow, t }) }
  function boom(x, y, z, size) {
    const r = () => (Math.random() - 0.5) * size; bit(GLOW, x, y, z, size * 1.5, 0.14)
    for (let i = 0; i < 6; i++) bit(FIRE, x + r(), y + r() * 0.6, z + Math.random() * size * 0.6, size * (0.5 + Math.random() * 0.4), 0.3 + Math.random() * 0.35, 1.2, 0.8, -i * 0.03)
    for (let i = 0; i < 6; i++) bit(SMOKE, x + r() * 1.3, y + r() * 0.8, z + Math.random() * size, size * (0.6 + Math.random() * 0.6), 1.1 + Math.random() * 1.2, 1.5, 1.2, -0.12 - i * 0.05)
  }
  const poseAt = (kind, pose, at) => { const n = walks.moves[pose], r = pose === 'run' ? walks.rounds[kind][0] : pose === 'advance' ? walks.rounds[kind][1] : 0; return r ? Math.floor((at / r - Math.floor(at / r)) * n) % n : pose === 'fall' ? Math.round(at * (n - 1)) : Math.min(n - 1, Math.floor(at * n)) }

  /** One picture. `was` has where everybody was one step ago, and `t` is how far it is from there to now. */
  function frame(b, was, t, dt, marks) {
    const k = lens(), [cx, cy] = middle(); ink.setTransform(1, 0, 0, 1, 0, 0); ink.fillStyle = '#080c10'; ink.fillRect(0, 0, canvas.width, canvas.height)
    ink.setTransform(ratio * k, 0, 0, ratio * k, ratio * (wide / 2 - cx * k), ratio * (mid() - cy * k)); ink.imageSmoothingQuality = 'medium'
    const x0 = cx - wide / 2 / k, x1 = cx + wide / 2 / k, y0 = cy - mid() / k, y1 = cy + (tall - mid()) / k, big = SQUARE / GROUND, photo = grounds[world.index]
    ink.drawImage(photo, 0, (land.top ?? LANDS[world.index]?.top ?? -128) * big, photo.width * big, photo.height * big)
    const inView = (x, y, r) => { const X = px(x), Y = py(y, 0); return X > x0 - r && X < x1 + r && Y > y0 - r && Y < y1 + r * 1.4 }, oval = (x, y, z, r, colour, line = 0, squash = 1) => { ink.beginPath(); ink.ellipse(px(x), py(y, z), r * U, r * U * SIN * squash, 0, 0, ROUND); if (line) { ink.strokeStyle = colour; ink.lineWidth = line; ink.stroke() } else { ink.fillStyle = colour; ink.fill() } }
    const tile = (x, y, colour, inset = 0) => { ink.fillStyle = colour; ink.beginPath(); for (const [a, c] of [[inset, inset], [1 - inset, inset], [1 - inset, 1 - inset], [inset, 1 - inset]]) ink.lineTo(px((x + a) * 2), py((y + c) * 2, ground(x + a, y + c))); ink.fill() }
    // On the ground: oil.
    for (const [x, y] of land.oil) { if (!b.sides[0].seen[y * W + x] || b.houses.some(h => h.kind === 'refinery' && h.x <= x && h.x + h.w > x && h.y <= y && h.y + h.h > y)) continue; for (const [a, c, r] of [[0, 0, 1.5], [1.5, 0.7, 0.8], [-1.2, 1, 0.9], [-0.6, -1.3, 0.7]]) { oval(x * 2 + 1 + a, y * 2 + 1 + c, ground(x + 0.5, y + 0.5), r, '#14110eea', 0, 0.85); oval(x * 2 + 0.7 + a, y * 2 + 0.7 + c, ground(x + 0.5, y + 0.5), r * 0.4, '#5a606830', 0, 0.8) } }
    // Everything that stands is drawn from the back to the front.
    const items = [], add = (key, draw) => items.push({ key, draw }), alive = new Set()
    const row0 = Math.max(0, Math.floor(y0 / SQUARE / SIN) - 1), row1 = Math.min(H - 1, Math.ceil(y1 / SQUARE / SIN) + 5)
    for (let y = row0; y <= row1; y++) for (const [i, x, f] of plants[y]) if (!dug.has(i) && x * SQUARE > x0 - SQUARE * 3 && x * SQUARE < x1 + SQUARE * 3) add(y * 2 + 1, () => stamp(things, f, px(x * 2 + 1), py(y * 2 + 1, ground(x + 0.5, y + 0.5))))
    for (const r of ruins) { r.t += dt; const { w, h } = HOUSES[r.kind]; add(r.y * 2, () => stamp(things, spots[r.kind + '-gone'], px(r.x * 2), py(r.y * 2, ground(r.x + w / 2, r.y + h / 2)))); if (r.t < 14 && Math.random() < dt * 9) { const x = (r.x + Math.random() * w) * 2, y = (r.y + Math.random() * h) * 2; bit(FIRE, x, y, ground(x / 2, y / 2) + 0.4, 0.9, 0.7, 1.4, 0.3); bit(SMOKE, x, y, ground(x / 2, y / 2) + 1.4, 1.3, 2, 2, 1.4) } }
    for (const h of shown.values()) add(h.kind === 'airfield' ? h.y * 2 + 2 : h.kind === 'gate' ? h.y * 2 + 1 : (h.y + h.h) * 2 - 0.4, () => {
      const f = spots[`${h.kind}-${h.side}`], x = px(h.x * 2), y = py(h.y * 2, ground(h.x + h.w / 2, h.y + h.h / 2)); if (h.done >= 1) return stamp(things, f, x, y)
      // It grows out of its floor.
      ink.fillStyle = '#8b8d86'; ink.fillRect(x, y, h.w * SQUARE, h.h * SQUARE * SIN); const part = Math.round(f[3] * Math.max(0.08, h.done)); ink.drawImage(things, f[0], f[1] + f[3] - part, f[2], part, x + f[4], y + f[5] + f[3] - part, f[2], part)
    })
    for (const q of b.squads) {
      alive.add(q.id); if (q.side && seenAt(b, q.x, q.y) !== 2) { const u = units.get(q.id); if (u) u.men.length = 0; continue }
      const p = was.get(q.id) ?? q, x = mix(p.x, q.x, t) * 2, y = mix(p.y, q.y, t) * 2, yaw = p.yaw + turnTo(p.yaw, q.yaw) * t, flies = SQUADS[q.kind].flies
      let u = units.get(q.id); if (!u) units.set(q.id, u = { men: [], turn: q.aim }); u.x = x; u.y = y; u.z = ground(x / 2, y / 2) + (flies ? q.high * HIGH[q.kind] : 0)
      const r = SQUADS[q.kind].size * 2 + (SQUADS[q.kind].men ? 0.5 : 0.9), floor = ground(x / 2, y / 2), near = inView(x, y, 260)
      if (near) { if (marks.picked.has(q.id)) { oval(x, y, floor, r, '#ffffff', 2.5); oval(x, y, floor, r * 0.86, TEAMS[q.side].colour, 2) } else oval(x, y, floor, r, TEAMS[q.side].colour + 'd0', 2) }
      if (SQUADS[q.kind].men) { march(u, q, x, y, dt, b, { free, fallen, stand: (m, pose, at) => near && soldier(q.kind, q.side, m, pose, at, add) }); if (q.carries && u.men[0] && near) { const m = u.men[0], wood = q.carries.kind === 'wood'; add(m.y + 0.05, () => { ink.fillStyle = wood ? '#8a5a2f' : '#b5563a'; ink.fillRect(px(m.x) - (wood ? 13 : 6), py(m.y, ground(m.x / 2, m.y / 2) + 2.3), wood ? 26 : 12, wood ? 5 : 9) }) } } else if (near) motor(u, q, x, y, yaw, dt, add)
    }
    for (const id of units.keys()) if (!alive.has(id)) units.delete(id)
    for (let i = fallen.length - 1; i >= 0; i--) { const f = fallen[i]; f.t += dt; if (f.t > 14 || fallen.length - i > 90) { fallen.splice(i, 1); continue } if (inView(f.x, f.y, 80)) soldier(f.kind, f.side, f, 'fall', clamp(f.t / 0.8, 0, 1), add, clamp(14 - f.t, 0, 1)) }
    for (let i = wrecks.length - 1; i >= 0; i--) {
      const w = wrecks[i]; w.t += dt; if (w.t > 18) { wrecks.splice(i, 1); continue }
      if (w.drop > 0) { w.drop = Math.max(0, w.drop - dt * 1.4); w.yaw += dt * 3; if (!w.drop) boom(w.x, w.y, w.floor + 0.5, 2.4) }
      const z = w.floor + w.drop ** 0.6 * w.high; if (Math.random() < dt * 14) { bit(SMOKE, w.x + Math.random() - 0.5, w.y, z + 1, 1, 1.6, 2.2, 1.4); if (w.t < 9) bit(FIRE, w.x + Math.random() - 0.5, w.y + 0.1, z + 0.7, 0.7, 0.45, 1.4, 0.3) }
      add(w.y, () => { ink.save(); ink.globalAlpha = clamp((18 - w.t) / 2, 0, 1); ink.filter = 'brightness(.28) saturate(.5)'; hull(w.kind, w.x, w.y, z, w.yaw); if (!w.flies) top(w.kind, w.x, w.y, z, w.yaw, w.turn); ink.restore() })
    }
    items.sort((a, c) => a.key - c.key); for (const i of items) i.draw()
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i]; f.t += dt; if (f.t < 0) continue; const n = Math.min(1, f.t / f.long), at = n => [px(mix(f.x, f.tx, n)), py(mix(f.y, f.ty, n), mix(f.z, f.tz, n))], [x, y] = at(n), [a, c] = at(Math.max(0, n - (f.look === 'bullets' ? 0.16 : 0.09)))
      ink.strokeStyle = f.look === 'bullets' ? '#ffe59a' : f.look === 'shell' ? '#ffd27a' : f.look === 'bomb' ? '#2d3326' : '#f4efe2'; ink.lineWidth = f.look === 'bullets' ? 1.6 : 3.5; ink.beginPath(); ink.moveTo(a, c); ink.lineTo(x, y); ink.stroke()
      if (f.look === 'rocket' && Math.random() < dt * 30) bit(PALE, mix(f.x, f.tx, n), mix(f.y, f.ty, n), mix(f.z, f.tz, n), 0.45, 0.8, 0.4, 1)
      if (!f.lit) { f.lit = true; bit(GLOW, f.x, f.y, f.z, f.look === 'bullets' ? 0.5 : 1.1, 0.08) }
      if (n >= 1) { flying.splice(i, 1); if (f.look !== 'bullets') boom(f.tx, f.ty, f.tz, f.look === 'bomb' ? 3 : f.look === 'shell' ? 1.1 : 1.2); else if (Math.random() < 0.3) bit(PALE, f.tx, f.ty, f.tz - 0.6, 0.35, 0.5, 0.5) }
    }
    for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; p.t += dt; if (p.t < 0) continue; const n = p.t / p.long; if (n >= 1) { bits.splice(i, 1); continue } const r = p.r * (1 + p.grow * n) * U; ink.globalAlpha = n < 0.15 ? n / 0.15 : 1 - (n - 0.15) / 0.85; ink.drawImage(p.look, px(p.x) - r, py(p.y, p.z + p.up * p.t) - r, r * 2, r * 2) } ink.globalAlpha = 1
    ink.imageSmoothingQuality = 'high'; ink.drawImage(fog.canvas, 0, 0, W * SQUARE, H * SQUARE * SIN)
    for (const g of [...ghosts.map(h => ({ ...h, site: true })), ...marks.plan ?? []]) for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (!g.site || !x || !y || x === g.w - 1 || y === g.h - 1) tile(g.x + x, g.y + y, g.site ? '#ffd35c80' : g.ok ? '#6cf08a80' : '#ff5a4780', 0.04)
    for (const [x, y, n, colour] of marks.pings) oval(x * 2, y * 2, ground(x, y), 0.6 + n * 1.6, colour, 2.5)
    drawBars(pen, wide, tall, b, marks, { land, units, seenAt, project, ground })
  }
  const free = (x, y) => { const i = Math.floor(y / 2) * W + Math.floor(x / 2), g = land.ground[i]; return (g === rts.GROUND.open || g === rts.GROUND.wet || dug.has(i)) && ![...shown.values()].some(h => h.kind !== 'airfield' && h.kind !== 'gate' && x > h.x * 2 && x < (h.x + h.w) * 2 && y > h.y * 2 && y < (h.y + h.h) * 2) }
  function soldier(kind, side, m, pose, at, add, fade = 1) {
    const [d, flip] = facing(m.yaw), f = walks.frames[`${kind}-${side}-${pose}-${d}-${poseAt(kind, pose, at)}`], x = px(m.x), y = py(m.y, ground(m.x / 2, m.y / 2))
    add(pose === 'fall' ? m.y - 1 : m.y, () => {
      ink.globalAlpha = 0.28 * fade; ink.fillStyle = '#000'; ink.beginPath(); ink.ellipse(x - 2, y, 9, 5, 0, 0, ROUND); ink.fill(); ink.globalAlpha = fade
      if (flip) { ink.save(); ink.translate(x, y); ink.scale(-1, 1); stamp(men, f, 0, 0); ink.restore() } else stamp(men, f, x, y); ink.globalAlpha = 1
    })
  }
  const sixteenth = yaw => (Math.round(yaw / Math.PI * 8) % 16 + 16) % 16
  const hull = (kind, x, y, z, yaw) => stamp(motors, cars.frames[`${kind}-${sixteenth(yaw)}`], px(x), py(y, z))
  // The turret turns by itself, on the spot of the hull it sits on.
  const top = (kind, x, y, z, yaw, turn) => { const [out, up] = cars.turrets[kind], a = sixteenth(yaw) * Math.PI / 8; stamp(motors, cars.frames[`${kind}-top-${sixteenth(turn)}`], px(x + Math.cos(a) * out), py(y + Math.sin(a) * out, z + up)) }
  function motor(u, q, x, y, yaw, dt, add) {
    const kind = VEHICLES[q.side][q.kind], floor = ground(x / 2, y / 2), flies = SQUADS[q.kind].flies; Object.assign(u, { kind, yaw, floor }); u.turn += turnTo(u.turn, q.aim) * Math.min(1, dt * 7)
    if (!flies) return add(y + 0.6, () => { ink.fillStyle = '#0000004d'; ink.beginPath(); ink.ellipse(px(x) - 4, py(y, floor) + 3, LONG[q.kind] * U * 0.5, LONG[q.kind] * U * 0.34, 0, 0, ROUND); ink.fill(); hull(kind, x, y, floor, yaw); top(kind, x, y, floor, yaw, u.turn) })
    // In the air: over everything on the ground, with its shadow far below.
    add(y - 1, () => { ink.fillStyle = '#00000048'; ink.beginPath(); ink.ellipse(px(x), py(y, floor), U * 2.2, U * 1.5, 0, 0, ROUND); ink.fill() })
    add(q.high > 0.1 ? 1e5 + y : y + 1, () => {
      hull(kind, x, y, u.z, yaw); const rotor = cars.turrets[kind]; if (!rotor) return
      const [out, up, r] = rotor, a = sixteenth(yaw) * Math.PI / 8, X = px(x + Math.cos(a) * out), Y = py(y + Math.sin(a) * out, u.z + up), spin = performance.now() / 45
      ink.fillStyle = '#10141830'; ink.beginPath(); ink.ellipse(X, Y, r * U, r * U * SIN, 0, 0, ROUND); ink.fill(); ink.strokeStyle = '#15181ab0'; ink.lineWidth = 2.4; ink.beginPath(); for (let i = 0; i < 4; i++) { const w = spin + i * Math.PI / 2; ink.moveTo(X, Y); ink.lineTo(X + Math.cos(w) * r * U, Y + Math.sin(w) * r * U * SIN) } ink.stroke()
    })
  }
  /** The fog follows what the player sees, a little later, so that it does not jump. Once for each step of the rules. */
  function mist(b, all = false) {
    const seen = b.sides[0].seen, { now, data, pen: p } = fog
    for (let i = 0; i < now.length; i++) { const x = i % W; let v = 0; for (const j of [i, x ? i - 1 : i, x < W - 1 ? i + 1 : i, i >= W ? i - W : i, i < now.length - W ? i + W : i]) v += seen[j] === 2 ? 0 : seen[j] ? 0.42 : 0.96; now[i] += (v / 5 - now[i]) * (all ? 1 : 0.16); data.data[i * 4] = 10; data.data[i * 4 + 1] = 15; data.data[i * 4 + 2] = 22; data.data[i * 4 + 3] = now[i] * 255 }
    p.putImageData(data, 0, 0)
  }
  /** What happened, once each. */
  function react(events, b) {
    for (const e of events) {
      if (e.is === 'shot') { if (seenAt(b, e.x, e.y) === 2 || seenAt(b, e.tx, e.ty) === 2) flying.push(...shotsOf(e, units.get(e.from), ground)) }
      else if (e.is === 'fell') {
        const u = units.get(e.id); if (!u) continue; units.delete(e.id)
        if (SQUADS[e.kind].men) for (const m of u.men) fallen.push({ kind: e.kind, side: e.side, ...m, t: -Math.random() * 0.2 })
        else if (u.kind) { const flies = !!SQUADS[e.kind].flies; wrecks.push({ kind: u.kind, x: u.x, y: u.y, yaw: u.yaw, turn: u.turn, floor: u.floor, flies, t: 0, high: (e.high ?? 0) * (HIGH[e.kind] ?? 0), drop: flies && e.high > 0.1 ? 1 : 0 }); if (!flies) boom(u.x, u.y, u.floor + 0.8, 2) }
      } else if (e.is === 'razed' && (e.side === 0 || seenAt(b, e.x, e.y) === 2)) { const { w, h } = HOUSES[e.kind]; for (let i = 0; i < Math.min(6, w * h / 6 + 1); i++) boom((e.x + Math.random() * w) * 2, (e.y + Math.random() * h) * 2, ground(e.x, e.y) + 1, 1.6 + w * 0.16) }
    }
  }

  // ---- The eye ----
  const eye = { x: 40, y: 30, far: 44 }; let wide = 1, tall = 1, ratio = 1, above = 0, below = 0
  /** Pixels on the screen for one of a photo, and the middle of what the bars leave free. */
  const lens = () => tall / (0.344 * eye.far) / SQUARE, mid = () => (tall - below + above) / 2, middle = () => { const k = lens() * SQUARE; keepIn(eye, W, H, wide / 2 / k, mid() / k / SIN); return [px(eye.x * 2), py(eye.y * 2, ground(eye.x, eye.y))] }
  function resize(r, bottom = 0, top = 0) { const box = host.getBoundingClientRect(); wide = box.width; tall = box.height; ratio = r; above = top; below = bottom; canvas.width = Math.round(wide * r); canvas.height = Math.round(tall * r); const d = Math.min(2, devicePixelRatio); sight.width = wide * d; sight.height = tall * d; pen.setTransform(d, 0, 0, d, 0, 0) }
  function project(x, y, z) { const k = lens(), [cx, cy] = middle(); return [(px(x) - cx) * k + wide / 2, (py(y, z) - cy) * k + mid(), true] }
  /** The square under a point of the screen. */
  function squareAt(sx, sy) { const k = lens(), [cx, cy] = middle(), x = ((sx - wide / 2) / k + cx) / SQUARE, down = (sy - mid()) / k + cy; let y = down / SQUARE / SIN; for (let i = 0; i < 6; i++) y = (down + ground(x, y) * U * COS) / SQUARE / SIN; return x >= 0 && y >= 0 && x < W && y < H ? [x, y] : null }
  const { squadAt, inBox } = picker({ units, seenAt, project, scale: () => lens() * SQUARE / 2 })
  function pan(dx, dy) { const k = lens() * SQUARE; eye.x = clamp(eye.x - dx / k, 2, W - 2); eye.y = clamp(eye.y - dy / k / SIN, 2, H - 2) }
  function zoom(times, sx, sy) { const at = squareAt(sx, sy); eye.far = clamp(eye.far / times, 22, 92); const now = at && squareAt(sx, sy); if (now) { eye.x = clamp(eye.x + at[0] - now[0], 2, W - 2); eye.y = clamp(eye.y + at[1] - now[1], 2, H - 2) } }
  /** Where a spot of the land is on the screen. */
  const at = (x, y) => project(x * 2, y * 2, ground(x, y))
  return { open, settle, sold, at, frame, mist, react, resize, squareAt, squadAt, inBox, pan, zoom, eye, busy: false, async prepare() {}, setQuality() {}, dispose() { clear(); canvas.remove() } }
}
