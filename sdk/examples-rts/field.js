// What both pictures of this game share, in 3D and flat: where every soldier of a squad stands and what they do, the shots, who is under a finger, and
// the bars on top. One square of the rules is two units here.
import { rts } from './sdk.js'

const { SQUADS, HOUSES } = rts
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), mix = (a, b, t) => a + (b - a) * t, turnTo = (a, b) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d }
/** Where the soldiers of a squad walk, ahead and to the side of its middle. */
const RANKS = { rifles: [[0.7, 0], [0.7, -1.25], [0.7, 1.25], [-0.75, -0.6], [-0.75, 0.65], [-0.85, 1.9]], rockets: [[0.55, 0], [-0.6, -0.8], [-0.6, 0.8]], engineers: [[0.3, -0.5], [-0.3, 0.55]] }
export const LONG = { car: 4, tank: 5.4, heavy: 6.6 }
/** How high over the ground things fly. */
export const HIGH = { heli: 6, plane: 10 }

/** Moves the soldiers of a squad after its middle, and says for each what they do: `stand(who, pose, how far through it)`. `free` tells whether somebody can be somewhere. */
export function march(u, q, x, y, dt, b, { free, fallen, stand }) {
  const ranks = RANKS[q.kind], n = rts.menOf(q), c = Math.cos(q.yaw), s = Math.sin(q.yaw), top = SQUADS[q.kind].speed * 2 * 1.5
  while (u.men.length > n) { const m = u.men.splice(Math.floor(u.men.length * 0.6), 1)[0]; fallen.push({ kind: q.kind, side: q.side, ...m, t: 0 }) }
  while (u.men.length < n) { const [a, r] = ranks[u.men.length]; u.men.push({ x: x + c * a - s * r, y: y + s * a + c * r, yaw: q.yaw, far: Math.random() * 3 }) }
  const working = q.order.do === 'gather' && q.order.phase === 'work' || (q.order.do === 'build' && !q.moving), shot = q.since / rts.RULES.hz, low = b.houses.some(h => h.kind === 'sandbags' && h.side === q.side && Math.abs(h.x + 0.5 - q.x) < 1.8 && Math.abs(h.y + 0.5 - q.y) < 1.8)
  u.men.forEach((m, i) => {
    const [a, r] = ranks[i], tx = x + c * a - s * r, ty = y + s * a + c * r, dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), go = Math.min(d, Math.max(0, Math.min(top, d * 5)) * dt)
    // Nobody walks through a wall to keep his place.
    if (d > 7) { m.x = tx; m.y = ty } else if (d > 0.06) { const nx = m.x + dx / d * go, ny = m.y + dy / d * go; if (free(nx, ny) || !free(m.x, m.y)) { m.x = nx; m.y = ny } }
    const walks = d > 0.25 && q.moving || d > 0.6, face = walks ? Math.atan2(dy, dx) : working || q.target ? q.aim : q.yaw
    m.yaw += turnTo(m.yaw, face) * Math.min(1, dt * 9); if (walks) m.far += go
    let pose = 'stand', at = 0; const mine = shot - i * 0.07
    if (walks) { pose = q.target || q.hurt < 60 ? 'advance' : 'run'; at = m.far } else if (working) { pose = 'attack'; at = (performance.now() / 900 + i * 0.4) % 1 } else if (q.target) { if (mine >= 0 && mine < 0.4) { pose = 'attack'; at = mine / 0.4 } else pose = low || i > 2 ? 'duck' : 'aim' } else if (low) pose = 'duck'
    stand(m, pose, at)
  })
}
/** The shots of one event, as things that fly from one place to another. */
export function shotsOf(e, u, ground) {
  const list = [], z = ground(e.x, e.y) + e.high * HIGH[e.look === 'bomb' ? 'plane' : 'heli'] + 1.25, tz = ground(e.tx, e.ty) + e.thigh * HIGH.heli + 0.9, far = Math.hypot(e.tx - e.x, e.ty - e.y) * 2
  const from = i => { const m = u?.men[i % (u.men.length || 1)]; return m ? { x: m.x, y: m.y } : { x: e.x * 2, y: e.y * 2 } }
  const shots = e.look === 'bullets' ? 3 : e.look === 'bomb' ? 4 : 1
  for (let i = 0; i < shots; i++) { const loose = e.look === 'bullets' ? 0.9 : e.look === 'bomb' ? 3 : 0.3, r = () => (Math.random() - 0.5) * loose; list.push({ look: e.look, ...from(i), z, tx: e.tx * 2 + r(), ty: e.ty * 2 + r(), tz: tz + r() * 0.3, t: -i * (e.look === 'bomb' ? 0.13 : 0.06), long: e.look === 'bomb' ? 0.55 : Math.max(0.06, far / (e.look === 'rocket' ? 34 : e.look === 'shell' ? 90 : 110)), puffed: 0 }) }
  return list
}
/** Who is under a finger, and who is in a box on the screen. */
export function picker({ units, seenAt, project, scale }) {
  return {
    /** The squad at a point of the screen, the nearest one within a finger's width. With `busy` somebody waits for an order, so a finger has to be right on
     *  another squad of yours: beside it, you mean the ground. */
    squadAt(b, px, py, touch, busy) {
      let best = null, least = Infinity
      for (const q of b.squads) { const u = units.get(q.id); if (!u || u.x === undefined || (q.side && seenAt(b, q.x, q.y) !== 2)) continue; const [x, y] = project(u.x, u.y, u.z + 0.9), near = Math.max(0, Math.hypot(x - px, y - py) - SQUADS[q.kind].size * scale() * 0.5); if (near < least && near < (!touch ? 22 : busy && q.side === 0 ? 18 : 34)) { least = near; best = q } }
      return best
    },
    inBox: (b, r) => b.squads.filter(q => { if (q.side) return false; const u = units.get(q.id); if (!u) return false; const [x, y] = project(u.x, u.y, u.z + 0.6); return x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h }),
  }
}
// Bars over whoever is hurt or picked, the box that is being drawn, and how far a building is.
export function drawBars(pen, wide, tall, b, marks, { land, units, seenAt, project, ground }) {
  pen.clearRect(0, 0, wide, tall)
  const bar = (x, y, w, part, colour) => { pen.fillStyle = '#0a0f16c8'; pen.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); pen.fillStyle = colour; pen.fillRect(x - w / 2, y, w * clamp(part, 0, 1), 4) }, health = p => p > 0.6 ? '#7be07b' : p > 0.3 ? '#ffd35c' : '#ff6a55'
  for (const q of b.squads) { const u = units.get(q.id), p = q.hp / SQUADS[q.kind].hp; if (!u || u.x === undefined || (q.side && seenAt(b, q.x, q.y) !== 2) || (p > 0.995 && !marks.picked.has(q.id))) continue; const [x, y, ok] = project(u.x, u.y, u.z + (SQUADS[q.kind].men ? 2.4 : 3.6)); if (ok) bar(x, y, 30, p, health(p)) }
  for (const h of b.houses) {
    const seen = h.side === 0 || rts.inSight(b, land, 0, h), p = h.hp / HOUSES[h.kind].hp; if (!seen || (h.done >= 1 && p > 0.995 && marks.house !== h.id)) continue
    const [x, y, ok] = project((h.x + h.w / 2) * 2, (h.y + h.h / 2) * 2, ground(h.x + h.w / 2, h.y + h.h / 2) + (HOUSES[h.kind].line ? 1.6 : 5)); if (!ok) continue
    if (h.done < 1) { bar(x, y, 46, h.done, '#ffd35c'); if (h.rough > 0) { pen.font = '600 13px system-ui'; pen.textAlign = 'center'; pen.fillStyle = '#ffe9a0'; pen.strokeStyle = '#0a0f16'; pen.lineWidth = 3; pen.strokeText('Clearing the ground', x, y - 6); pen.fillText('Clearing the ground', x, y - 6) } } else bar(x, y, HOUSES[h.kind].line ? 18 : 46, p, health(p))
  }
  if (marks.box) { pen.strokeStyle = '#ffffff'; pen.lineWidth = 1.5; pen.fillStyle = '#4aa3ff30'; pen.fillRect(marks.box.x, marks.box.y, marks.box.w, marks.box.h); pen.strokeRect(marks.box.x, marks.box.y, marks.box.w, marks.box.h) }
}
/** Keeps two thirds of the screen on the land, and lets a base in a corner still come near the middle. `across` and `up`: squares from the middle of the view to
 *  its side and to its top. At the lower edge the panel covers what lies outside. */
export function keepIn(eye, W, H, across, up) {
  const mx = Math.min(W / 2, Math.max(2, across * 0.35)), my = Math.min(H / 2, Math.max(2, up * 0.4))
  eye.x = clamp(eye.x, mx, W - mx); eye.y = clamp(eye.y, my, H - 2)
}

/** Every corner a refinery can have on one oil field, nearest to a wish first. */
const onOil = ([a, c], x, y) => { const { w, h } = HOUSES.refinery; return Array.from({ length: w * h }, (_, k) => [a - k % w, c - Math.floor(k / w)]).sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y)) }
/** The corner for a refinery that is wished for here, or undefined when none is free. */
export const refineryOn = (b, land, oil, x, y) => onOil(oil, x, y).find(([i, j]) => !rts.unfit(b, land, 0, 'refinery', i, j))
/** The oil to offer somebody who looks at a place: the nearest field with room for a refinery. When all are blocked, the nearest one, so that the game can say what is in the way. */
export function oilNear(b, land, x, y) {
  const free = land.oil.filter(([i, j]) => b.sides[0].seen[j * land.width + i] && !b.houses.some(h => h.kind === 'refinery' && rts.away(h, i, j) === 0)).sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y))
  return free.find(o => refineryOn(b, land, o, ...o)) ?? free[0]
}
