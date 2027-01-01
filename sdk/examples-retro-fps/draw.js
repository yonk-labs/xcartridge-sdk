// The picture: a raycaster. For every column of a small picture it walks a line through the map until it meets a wall,
// and draws that wall as tall as it looks from there. Floors and foes are drawn between, and the browser scales it up.
// It only reads the state. Tool, crosshair, hurt marks and the map go on a second, sharp canvas on top.
import { fps } from './sdk.js'
import { TOOLS } from './data.js'
import { worldOf } from './rules.js'

const LIGHT = 16 // light spots per cell
const mix = (a, b, t) => a + (b - a) * t
const SMALL = matchMedia('(pointer: coarse)')

/** How bright every spot of a floor is: lamps shine as far as nothing is in the way. Worked out once per floor. */
function lightMap(world) {
  const { map } = world, n = 4, w = map.width * n, h = map.height * n, rough = new Float32Array(w * h).fill(0.44)
  const open = { doors: map.doors.map(() => 0) }
  for (const t of map.things) {
    const power = { light: 0.75, lamp: 0.6, exit: 0.8 }[t.kind]
    if (!power) continue
    for (let y = Math.max(0, Math.floor((t.y - 5) * n)); y < Math.min(h, (t.y + 5) * n); y++) for (let x = Math.max(0, Math.floor((t.x - 5) * n)); x < Math.min(w, (t.x + 5) * n); x++) {
      const px = (x + 0.5) / n, py = (y + 0.5) / n, far = Math.hypot(px - t.x, py - t.y)
      if (far < 5 && !map.walls[Math.floor(py) * map.width + Math.floor(px)] && fps.clearLine(world, open, { x: t.x, y: t.y, z: 0.9 }, { x: px, y: py, z: 0.9 })) rough[y * w + x] += power * (1 - far / 5) ** 1.5
    }
  }
  // Walls take the brightest light beside them. Then everything is smoothed.
  const wide = map.width * LIGHT, out = new Uint8Array(wide * map.height * LIGHT), k = LIGHT / n
  const at = (x, y) => rough[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))]
  for (let y = 0; y < map.height * LIGHT; y++) for (let x = 0; x < wide; x++) {
    const gx = (x + 0.5) / k - 0.5, gy = (y + 0.5) / k - 0.5, x0 = Math.floor(gx), y0 = Math.floor(gy)
    out[y * wide + x] = Math.min(255, 255 * mix(mix(at(x0, y0), at(x0 + 1, y0), gx - x0), mix(at(x0, y0 + 1), at(x0 + 1, y0 + 1), gx - x0), gy - y0))
  }
  return out
}

export function painter(view, front, art) {
  const g = view.getContext('2d', { alpha: false }), o = front.getContext('2d')
  let W = 0, H = 0, F = 0, base = 0, image, px, depths, tops, ends, cw = 0, ch = 0, light = null, lit = null, doorAt = null
  let sprites = [], sparks = [], flashes = {}, puffs = [], shot = -1e9, hurt = null, swapped = -1e9, tool = null, rush = 0
  let fx = 1, fy = 0, ex = 0, ey = 0, ez = 0.55, horizon = 0

  /** `ratio` 1 to 2 is how sharp to draw. The picture never has more pixels than a slow phone can fill in time. */
  function resize(ratio) {
    cw = innerWidth; ch = innerHeight
    const scale = Math.min(devicePixelRatio, Math.sqrt((SMALL.matches ? 46000 : 80000) * ratio * ratio / (cw * ch)))
    W = view.width = Math.max(120, Math.round(cw * scale)); H = view.height = Math.max(120, Math.round(ch * scale))
    F = W * (ch > cw ? 0.8 : 0.62)
    base = H * (ch > cw ? 0.42 : 0.47)
    image = g.createImageData(W, H)
    px = new Uint32Array(image.data.buffer)
    depths = new Float32Array(W); tops = new Int32Array(W); ends = new Int32Array(W)
    // The top canvas covers every pixel of the screen, so on a slow phone it costs more than the walls do.
    const sharp = Math.min(ratio, devicePixelRatio)
    front.width = Math.round(cw * sharp); front.height = Math.round(ch * sharp)
    o.setTransform(sharp, 0, 0, sharp, 0, 0)
  }
  function clear() { sparks = []; flashes = {}; puffs = []; hurt = null; shot = -1e9; tool = null }

  /** Reads what happened in one tick and keeps the short effects it needs. */
  function react(run, now, calm) {
    for (const e of run.fps.events) {
      if (e.type === 'shot') shot = now
      if (e.type === 'hit') flashes[e.foe] = now
      if (e.type === 'hurt') hurt = { x: e.x, y: e.y, at: now, amount: e.amount }
      if (e.type === 'burst') puffs.push({ x: e.x, y: e.y, z: e.z, r: e.amount, at: now })
      if (e.type === 'spark' || e.type === 'hit' || e.type === 'break') for (let i = 0; i < (e.type === 'break' ? 26 : e.type === 'hit' ? 6 : 3) && sparks.length < (calm ? 40 : 160); i++) {
        const a = Math.random() * 6.3, v = Math.random() * (e.type === 'break' ? 2.4 : 1.4)
        sparks.push({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: Math.random() * 2.2, life: 0.25 + Math.random() * 0.4, color: [0xff4dc9ff, 0xffa0f0ff, 0xff2e7ae0][i % 3] })
      }
    }
    if (run.events.includes('again')) clear()
  }

  // ---- Floor and ceiling, row by row, where no wall is ----
  function ground(world) {
    const { map } = world, wide = map.width * LIGHT, long = map.height * LIGHT, half = W / 2
    for (let y = 0; y < H; y++) {
      const below = y + 0.5 - horizon, up = below < 0, dist = (up ? 1 - ez : ez) * F / Math.max(0.6, Math.abs(below)), row = y * W
      const level = art.walls.floor[Math.min(art.walls.floor.length - 1, Math.max(0, Math.floor(Math.log2(dist * 256 / F * 1.4))))], size = level.w, tex = level.px, mask = size - 1
      const fade = Math.floor((up ? 120 : 256) / (1 + dist * dist * 0.022)), sx = -fy * dist / F, sy = fx * dist / F
      let wx = ex + fx * dist - sx * half, wy = ey + fy * dist - sy * half
      for (let x = 0; x < W; x++, wx += sx, wy += sy) {
        if (y >= tops[x] && y < ends[x]) continue
        const lx = (wx * LIGHT) | 0, ly = (wy * LIGHT) | 0
        if (wx < 0 || wy < 0 || lx >= wide || ly >= long) { px[row + x] = 0xff0a0706; continue }
        const l = (light[ly * wide + lx] * fade) >> 8, c = tex[(((wy * size) & mask) * size) + ((wx * size) & mask)]
        px[row + x] = 0xff000000 | (Math.imul(c & 0xff00ff, l) >>> 8 & 0xff00ff) | (((c & 0xff00) * l) >>> 8 & 0xff00)
      }
    }
  }
  // Marked floor: a ring or a lane, striped, that fills up until it hits.
  function mark(m, t, calm) {
    const near = Math.max(0.12, Math.min(depth(m.x, m.y), depth(m.x2, m.y2)) - m.r), far = Math.max(depth(m.x, m.y), depth(m.x2, m.y2)) + m.r
    if (far < 0.15) return
    const from = Math.max(0, Math.floor(horizon + ez * F / far)), to = Math.min(H - 1, Math.ceil(horizon + ez * F / near))
    const ddx = m.x2 - m.x, ddy = m.y2 - m.y, span = ddx * ddx + ddy * ddy, done = Math.min(1, (t - m.born) / Math.max(1, m.due - m.born))
    for (let y = from; y <= to; y++) {
      const dist = ez * F / (y + 0.5 - horizon), sx = -fy * dist / F, sy = fx * dist / F
      if (!(dist > 0)) continue
      let wx = ex + fx * dist - sx * W / 2, wy = ey + fy * dist - sy * W / 2
      for (let x = 0; x < W; x++, wx += sx, wy += sy) {
        if (y < ends[x]) continue
        const at = span ? Math.max(0, Math.min(1, ((wx - m.x) * ddx + (wy - m.y) * ddy) / span)) : 0, ox = wx - m.x - ddx * at, oy = wy - m.y - ddy * at, off = Math.sqrt(ox * ox + oy * oy) / m.r
        if (off > 1) continue
        const stripe = ((wx + wy) * 3 - (calm ? 0 : t / 14)) % 1, a = off > 0.86 ? 0.95 : (span ? at < done : off < done) ? 0.62 : (stripe < 0 ? stripe + 1 : stripe) < 0.5 ? 0.4 : 0.16
        const c = px[y * W + x]
        px[y * W + x] = 0xff000000 | mix(c >> 16 & 255, 40, a) << 16 | mix(c >> 8 & 255, 130, a) << 8 | mix(c & 255, 255, a)
      }
    }
  }
  const depth = (x, y) => (x - ex) * fx + (y - ey) * fy

  // ---- Walls, column by column ----
  function walls(world, s) {
    const { map } = world, wide = map.width * LIGHT
    for (let col = 0; col < W; col++) {
      const cx = (col + 0.5 - W / 2) / F, dx = fx - fy * cx, dy = fy + fx * cx, stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1
      let mx = Math.floor(ex), my = Math.floor(ey), at = 0, side = 0, tex = null, u = 0
      const jumpX = dx ? Math.abs(1 / dx) : 1e30, jumpY = dy ? Math.abs(1 / dy) : 1e30
      let nextX = dx ? (dx > 0 ? mx + 1 - ex : ex - mx) * jumpX : 1e30, nextY = dy ? (dy > 0 ? my + 1 - ey : ey - my) * jumpY : 1e30
      for (let i = 0; i < 64; i++) {
        if (nextX < nextY) { at = nextX; nextX += jumpX; mx += stepX; side = 0 } else { at = nextY; nextY += jumpY; my += stepY; side = 1 }
        const cell = my * map.width + mx, wall = map.walls[cell]
        if (wall) {
          u = side ? ex + dx * at : ey + dy * at
          u -= Math.floor(u)
          if (side ? dy > 0 : dx < 0) u = 1 - u
          tex = art.walls[wall]
          break
        }
        const door = doorAt.get(cell)
        if (door === undefined || s.doors[door] >= 1) continue
        // Two leaves in the middle of the cell slide into the walls on both sides.
        const across = !!map.walls[cell - 1], mid = across ? (my + 0.5 - ey) / dy : (mx + 0.5 - ex) / dx
        if (mid < at || mid > Math.min(nextX, nextY)) continue
        const v = across ? ex + dx * mid - mx : ey + dy * mid - my, gap = s.doors[door] / 2
        if (Math.abs(v - 0.5) < gap) continue
        const kind = map.doors[door]
        u = v < 0.5 ? v + gap : v - gap
        at = mid; side = across ? 1 : 0
        tex = art.walls[kind.kind + (kind.key ? '-' + kind.key : '')]
        break
      }
      depths[col] = at || 1e9
      tops[col] = ends[col] = Math.max(0, Math.min(H, Math.ceil(horizon)))
      if (!tex) continue
      const tall = F / at, top = horizon - (1 - ez) * tall, first = Math.max(0, Math.ceil(top - 0.5)), last = Math.min(H - 1, Math.floor(top + tall - 0.5))
      tops[col] = first; ends[col] = last + 1
      let n = 0
      while (n < tex.length - 1 && tex[n + 1].h >= tall) n++
      const { w, h, px: pixels } = tex[n], tx = Math.min(w - 1, Math.floor(u * w)), grow = h / tall
      // Take the light just in front of the wall. Walls facing one way are a little darker, so corners show.
      const lx = Math.floor((ex + dx * (at - 0.06)) * LIGHT), ly = Math.floor((ey + dy * (at - 0.06)) * LIGHT)
      const l = Math.floor(light[ly * wide + lx] * (side ? 0.8 : 1) / (1 + at * at * 0.022))
      let ty = (first + 0.5 - top) * grow
      for (let y = first, i = first * W + col; y <= last; y++, i += W, ty += grow) {
        const c = pixels[Math.min(h - 1, ty | 0) * w + tx]
        px[i] = 0xff000000 | (Math.imul(c & 0xff00ff, l) >>> 8 & 0xff00ff) | (((c & 0xff00) * l) >>> 8 & 0xff00)
      }
    }
  }

  // ---- Everything that stands or flies: flat pictures, far ones first, hidden by nearer walls ----
  const stand = (pic, x, y, z, { glow = 0, flash = 0, size = 1, wide = 1, alpha = 1 } = {}) => {
    const d = depth(x, y)
    if (d > 0.15 && d < 26) sprites.push({ pic, d, side: (x - ex) * -fy + (y - ey) * fx, x, y, z: z - pic.drop * size, tall: pic.tall * size, wide, glow, flash, alpha })
  }
  // Sprites never go darker than about half, so a foe across a dark hall can still be seen.
  function paintSprites(world) {
    const wide = world.map.width * LIGHT
    sprites.sort((a, b) => b.d - a.d)
    for (const s of sprites) {
      const tall = s.tall * F / s.d, list = s.pic.levels
      let n = 0
      while (n < list.length - 1 && list[n + 1].h >= tall) n++
      const { w, h, px: pixels } = list[n], across = tall * w / h * s.wide, left = W / 2 + s.side / s.d * F - across / 2, top = horizon + (ez - s.z) * F / s.d - tall
      const near = light[Math.floor(s.y * LIGHT) * wide + Math.floor(s.x * LIGHT)] ?? 90
      const l = Math.min(255, Math.floor(mix(Math.max(125, Math.min(255, near * 1.4 + 55) / (1 + s.d * s.d * 0.012)), 255, s.glow))), add = Math.floor(s.flash * 150)
      const y0 = Math.max(0, Math.ceil(top - 0.5)), y1 = Math.min(H - 1, Math.floor(top + tall - 0.5)), grow = h / tall
      for (let x = Math.max(0, Math.ceil(left - 0.5)); x < Math.min(W, left + across - 0.5); x++) {
        if (depths[x] < s.d) continue
        const tx = Math.min(w - 1, ((x + 0.5 - left) / across * w) | 0)
        let ty = (y0 + 0.5 - top) * grow
        for (let y = y0, i = y0 * W + x; y <= y1; y++, i += W, ty += grow) {
          const c = pixels[Math.min(h - 1, ty | 0) * w + tx]
          let a = c >>> 24
          if (a < 12) continue
          let r = ((c & 255) * l >> 8) + add, gr = ((c >> 8 & 255) * l >> 8) + add, b = ((c >> 16 & 255) * l >> 8) + add
          a = a * s.alpha / 255
          if (a < 0.97) { const old = px[i]; r = mix(old & 255, r, a); gr = mix(old >> 8 & 255, gr, a); b = mix(old >> 16 & 255, b, a) }
          px[i] = 0xff000000 | (b > 255 ? 255 : b) << 16 | (gr > 255 ? 255 : gr) << 8 | (r > 255 ? 255 : r)
        }
      }
    }
  }
  function dot(p, size) {
    const d = depth(p.x, p.y)
    if (d < 0.15) return
    const x = Math.floor(W / 2 + ((p.x - ex) * -fy + (p.y - ey) * fx) / d * F), y = Math.floor(horizon + (ez - p.z) * F / d), r = Math.max(1, Math.round(size * F / d))
    for (let i = Math.max(0, x); i < Math.min(W, x + r); i++) if (depths[i] > d) for (let j = Math.max(0, y); j < Math.min(H, y + r); j++) px[j * W + i] = p.color
  }

  /** Draws one moment. `a` from 0 to 1 is how far it is between the last tick and this one. */
  function scene(run, old, a, now, dt, calm) {
    const world = worldOf(run), s = run.fps, p = s.player, q = old && old.fps.t <= s.t && s.t - old.fps.t < 5 ? old.fps.player : p, { map } = world
    if (lit !== map) { lit = map; light = lightMap(world); doorAt = new Map(map.doors.map((d, i) => [d.cell, i])) }
    ex = mix(q.x, p.x, a); ey = mix(q.y, p.y, a)
    const yaw = q.yaw + fps.turnTo(q.yaw, p.yaw) * a, pitch = mix(q.pitch, p.pitch, a), speed = Math.hypot(p.vx, p.vy) / 0.058, sway = calm ? 0 : Math.sin(now / 105) * speed
    fx = Math.cos(yaw); fy = Math.sin(yaw)
    // Breaking down sinks to the floor.
    ez = fps.stature(world, p).eye + sway * 0.012 - (p.hp ? 0 : Math.min(0.4, (100 - run.wait) / 60 * 0.4))
    horizon = base + Math.tan(pitch) * F
    walls(world, s)
    ground(world)
    for (const m of s.marks) mark(m, s.t + a, calm)

    sprites = []
    map.things.forEach((t, i) => {
      if (t.kind === 'light') stand(art.things.light, t.x, t.y, 1 - 0.42, { glow: 0.9 })
      if (t.kind === 'exit') stand(art.things.exit, t.x, t.y, 0, { glow: 0.35 })
      // It fades when you stand in it, so it never hides the room.
      if (t.kind === 'lamp') stand(art.things[run.lamp === i ? 'lit' : 'lamp'], t.x, t.y, 0, { glow: run.lamp === i ? 0.8 : 0.3, alpha: Math.max(0.15, Math.min(1, Math.hypot(t.x - ex, t.y - ey) - 0.4)) })
    })
    for (const i of s.items) stand(art.things[i.kind], i.x, i.y, calm ? 0.06 : 0.06 + Math.sin(now / 300 + i.x) * 0.03, { glow: 0.45 })
    const before = new Map((old?.fps.foes ?? []).map(f => [f.id, f]))
    for (const f of s.foes) {
      const b = before.get(f.id) ?? f, x = mix(b.x, f.x, a), y = mix(b.y, f.y, a), moving = Math.hypot(f.x - b.x, f.y - b.y) > 0.002
      const pose = f.mode === 'broken' ? 3 : f.mode === 'windup' || f.mode === 'charge' ? 2 : f.mode === 'walk' && moving && Math.floor(s.t / 11 + f.id) % 2 ? 1 : 0
      // A windup shakes and brightens, so the warning is seen from the corner of an eye.
      const shake = f.mode === 'windup' && !calm ? Math.sin(now / 22) * 0.02 : 0, hit = now - (flashes[f.id] ?? -1e9)
      stand(art.staff[f.kind][pose], x - fy * shake, y + fx * shake, f.z, { flash: hit < 90 ? 1 - hit / 90 : f.mode === 'windup' ? 0.18 : 0, glow: f.mode === 'windup' ? 0.4 : 0.12 })
    }
    for (const b of s.shots) stand(art.things[b.mine ? 'coil' : 'cog'], b.x + b.vx * (a - 1), b.y + b.vy * (a - 1), b.z - 0.12, { glow: 1 })
    // Steam on its way to a marked place flies in an arc.
    for (const m of s.marks) if (m.kind === 'burst') {
      const k = Math.min(1, (s.t + a - m.born) / (m.due - m.born))
      stand(art.things.steam, mix(m.from.x, m.x, k), mix(m.from.y, m.y, k), mix(m.from.z, m.z, k) + Math.sin(k * Math.PI) * 0.35, { glow: 0.7, size: 0.6 })
    }
    puffs = puffs.filter(f => now - f.at < 480)
    for (const f of puffs) { const k = (now - f.at) / 480; for (let i = 0; i < 5; i++) stand(art.things.steam, f.x + Math.cos(i * 1.26) * f.r * k * 0.7, f.y + Math.sin(i * 1.26) * f.r * k * 0.7, f.z, { glow: 0.8, size: 1.2 + k * 1.4, alpha: 0.85 * (1 - k) }) }
    paintSprites(world)
    for (const b of sparks) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 7 * dt; b.z = Math.max(0.01, b.z + b.vz * dt); dot(b, 0.022) }
    sparks = sparks.filter(b => b.life > 0)
    g.putImageData(image, 0, 0)
    overlay(run, yaw, now, dt, calm, speed, p.boot === undefined || !p.hp ? 1 : (s.t + a - p.boot) / 26)
  }

  function overlay(run, yaw, now, dt, calm, speed, kicked) {
    const p = run.fps.player, x = cw / 2, y = base / H * ch
    o.clearRect(0, 0, cw, ch)
    if (p.hp) {
      if (tool !== p.gun) { tool = p.gun; swapped = now }
      const pic = art.tools[p.gun], tall = Math.min(ch * (ch > cw ? 0.31 : 0.5), 400), wide = pic.width / pic.height * tall
      const kick = Math.max(0, 1 - (now - shot) / 160), rise = Math.min(1, (now - swapped) / 160)
      // On the run the tool is down.
      rush = mix(rush, p.fast ? 1 : 0, Math.min(1, dt * 9))
      const away = p.reload ? 0.35 : rush * 0.3
      // The boot comes up from below, and is gone in under half a second.
      if (kicked < 0.88 && art.boot) {
        const out = Math.min(1, kicked < 0.23 ? kicked / 0.23 : 1 - (kicked - 0.38) / 0.5), high = Math.min(ch * (ch > cw ? 0.5 : 0.72), 620), broad = art.boot.width / art.boot.height * high
        o.drawImage(art.boot, x - broad * 0.62, ch - high * out, broad, high)
      }
      const bob = calm ? 0 : Math.sin(now / 210) * 7 * speed
      const top = ch - tall * 0.92 + (1 - rise) * tall + away * tall + kick * 16 + Math.abs(bob) * 0.6
      if (kick > 0.45 && !calm) {
        const r = wide * 0.42, c = o.createRadialGradient(x, top + 8, 2, x, top + 8, r)
        c.addColorStop(0, p.gun === 'fan' ? 'rgba(255,255,255,.85)' : 'rgba(255,236,170,.95)'); c.addColorStop(1, 'rgba(255,170,60,0)')
        o.fillStyle = c; o.fillRect(x - r, top - r, r * 2, r * 2)
      }
      o.drawImage(pic, x - wide / 2 + bob, top, wide, tall)
      const gap = 5 + p.kick * 260
      for (const [color, thick] of [['rgba(0,0,0,.75)', 5], ['#fff4dc', 2.4]]) {
        o.strokeStyle = color; o.lineWidth = thick; o.beginPath()
        for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { o.moveTo(x + sx * gap, y + sy * gap); o.lineTo(x + sx * (gap + 8), y + sy * (gap + 8)) }
        o.stroke()
      }
      if (p.reload) {
        const all = TOOLS[p.gun].reload, done = 1 - (p.reload - run.fps.t) / all
        o.lineWidth = 5; o.strokeStyle = 'rgba(0,0,0,.6)'; o.beginPath(); o.arc(x, y, 22, 0, 7); o.stroke()
        o.strokeStyle = '#f3b53c'; o.beginPath(); o.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + done * Math.PI * 2); o.stroke()
      }
    }
    const since = hurt ? now - hurt.at : 1e9
    if (since < 700) {
      // Red at the rim, and an arc that points to where it came from.
      const k = 1 - since / 700, c = o.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.hypot(cw, ch) * 0.55)
      c.addColorStop(0, 'rgba(190,20,10,0)'); c.addColorStop(1, `rgba(190,20,10,${(calm ? 0.35 : 0.6) * k})`)
      o.fillStyle = c; o.fillRect(0, 0, cw, ch)
      const way = Math.atan2(hurt.y - ey, hurt.x - ex) - yaw - Math.PI / 2
      o.strokeStyle = `rgba(255,90,60,${k})`; o.lineWidth = 9; o.beginPath(); o.arc(x, y, 74, way - 0.42, way + 0.42); o.stroke()
    }
    if (!p.hp) { o.fillStyle = `rgba(20,8,6,${Math.min(0.75, (100 - run.wait) / 70)})`; o.fillRect(0, 0, cw, ch) }
  }

  /** The map so far, drawn over the game or on the pause card. */
  function automap(target, run) {
    const { map } = worldOf(run), s = run.fps, m = target.getContext('2d'), box = target.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio)
    target.width = box.width * sharp; target.height = box.height * sharp
    m.scale(sharp, sharp)
    const k = Math.min(box.width / map.width, box.height / map.height), left = (box.width - k * map.width) / 2, top = (box.height - k * map.height) / 2
    m.translate(left, top)
    const seen = (x, y) => s.seen[Math.floor(y) * map.width + Math.floor(x)] === '1'
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
      if (!seen(x, y)) continue
      m.fillStyle = map.walls[y * map.width + x] ? '#c9973a' : 'rgba(104,74,48,.9)'
      m.fillRect(x * k, y * k, k + 0.5, k + 0.5)
    }
    const sign = (text, x, y, color, size = 1.1) => { m.fillStyle = color; m.font = `800 ${k * size}px system-ui, sans-serif`; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillText(text, x * k, y * k) }
    map.doors.forEach((d, i) => {
      const x = d.cell % map.width, y = Math.floor(d.cell / map.width)
      if (!seen(x, y) || s.doors[i] >= 1) return
      m.fillStyle = d.key === 'blue' ? '#4d8fd6' : d.key ? '#ffd257' : '#8d6a4a'
      m.fillRect(x * k + 1, y * k + 1, k - 2, k - 2)
      if (d.key) sign(d.key === 'blue' ? 'B' : 'K', x + 0.5, y + 0.55, '#17110d', 0.9)
    })
    map.things.forEach((t, i) => {
      if (!seen(t.x, t.y)) return
      if (t.kind === 'exit') sign('▲', t.x, t.y, '#9be08a')
      if (t.kind === 'lamp') sign('✦', t.x, t.y, run.lamp === i ? '#ffd257' : '#8c8272')
    })
    for (const i of s.items) if (seen(i.x, i.y)) sign({ oil: '+', ammo: '•', brass: '⚷', blue: '⚷' }[i.kind] ?? '◆', i.x, i.y, { oil: '#ff7d66', blue: '#74b4ff', brass: '#ffd257' }[i.kind] ?? '#fff4dc')
    m.save()
    m.translate(s.player.x * k, s.player.y * k); m.rotate(s.player.yaw)
    m.fillStyle = '#fff'; m.strokeStyle = '#17110d'; m.lineWidth = 1.5
    m.beginPath(); m.moveTo(k * 0.75, 0); m.lineTo(-k * 0.5, k * 0.5); m.lineTo(-k * 0.25, 0); m.lineTo(-k * 0.5, -k * 0.5); m.closePath(); m.fill(); m.stroke()
    m.restore()
  }
  function cover() {
    const k = Math.max(W / art.title.width, H / art.title.height), w = art.title.width * k, h = art.title.height * k
    g.imageSmoothingQuality = 'high'
    g.drawImage(art.title, (W - w) / 2, (H - h) / 2, w, h)
    o.clearRect(0, 0, cw, ch)
  }
  return { resize, react, scene, automap, cover, clear, get size() { return [W, H] } }
}
export const bossOf = run => { const f = run.fps.foes.find(f => f.kind === 'clock' && f.mode !== 'broken'); return f && f.mode !== 'asleep' ? f.hp / worldOf(run).foes.clock.hp : null }
