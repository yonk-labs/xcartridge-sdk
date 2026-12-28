// Draws one trip of the live game: ten faces, a ball and the court from above.
import { CLUBS } from './data.js'

const load = src => { const image = new Image(); image.src = src; return image }
const floor = load('./art/court.webp')
const faces = Array.from({ length: 20 }, (_, i) => load('./art/face' + i + '.webp'))

export const W = 1200, H = 638
const RIM = { x: 1124, y: 313 }
// Where five attackers stand, for a side that attacks to the right.
const SPOTS = [[760, 313], [880, 120], [880, 510], [985, 215], [1000, 430]]
const DEEP = [[755, 313], [815, 130], [815, 500], [1010, 28], [1010, 600]]
const CLOSE = [[1050, 270], [1060, 370], [1030, 313], [1080, 250]]
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)
const part = (t, from, to) => ease((t - from) / (to - from))
const luck = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }

// Push faces apart until none hides another, and keep them on the floor.
function spread(men, gap = 88) {
  for (let turn = 0; turn < 24; turn++) for (let i = 0; i < men.length; i++) for (let j = 0; j < i; j++) {
    const a = men[i], b = men[j], far = Math.hypot(a.x - b.x, a.y - b.y)
    if (far >= gap) continue
    const push = (gap - far) / 2, dx = far ? (a.x - b.x) / far : 0, dy = far ? (a.y - b.y) / far : 1
    for (const [m, by] of [[a, push], [b, -push]]) { m.x = Math.max(50, Math.min(W - 50, m.x + dx * by)); m.y = Math.max(50, Math.min(H - 50, m.y + dy * by)) }
  }
}

// Everyone's place at the end of a trip, by player id.
function shape(m, e) {
  const at = {}, team = e?.team ?? 0, flip = p => team ? { x: W - p.x, y: H - p.y } : p
  const attack = m.sides[team], defend = m.sides[1 - team], n = e?.n ?? 0
  const men = attack.floor.map(i => attack.squad[i]), guards = defend.floor.map(i => defend.squad[i])
  // Bigs stand near the rim and guards far from it.
  const order = [...men].sort((a, b) => 'GWB'.indexOf(a.position) - 'GWB'.indexOf(b.position))
  const pull = { man: 0.3, paint: 0.48, chase: 0.2, press: 0.16 }[defend.defense] ?? 0.3
  order.forEach((p, i) => {
    let [x, y] = SPOTS[i]
    x += (luck(n * 5 + i) - 0.5) * 70; y += (luck(n * 7 + i) - 0.5) * 70
    if (e && p.id === e.who && e.kind !== 'lost') [x, y] = e.kind === 'out' ? DEEP[Math.floor(luck(n) * DEEP.length)] : CLOSE[Math.floor(luck(n) * CLOSE.length)]
    if (e && p.id === e.again) [x, y] = [1062, 340]
    at[p.id] = { x, y }
  })
  const line = [...guards].sort((a, b) => 'GWB'.indexOf(a.position) - 'GWB'.indexOf(b.position))
  line.forEach((p, i) => {
    const man = at[order[i].id], spot = mix(man, RIM, pull)
    // Keep a face apart from the man it guards.
    const gap = Math.hypot(spot.x - man.x, spot.y - man.y)
    at[p.id] = gap < 74 ? { x: man.x + (man.x > 1000 ? -66 : 62), y: man.y + (i % 2 ? 44 : -44) } : spot
  })
  spread(Object.values(at))
  for (const p of Object.values(at)) { p.x = Math.max(50, Math.min(W - 50, p.x)); p.y = Math.max(50, Math.min(H - 50, p.y)) }
  for (const id in at) at[id] = flip(at[id])
  return { at, rim: flip(RIM), handler: order[0].id }
}

function token(ctx, p, at, color, mine, size, hot) {
  const image = faces[p.face]
  ctx.save()
  ctx.beginPath(); ctx.arc(at.x, at.y, size + 6, 0, 7)
  ctx.fillStyle = hot ? '#fff' : mine ? '#fff' : '#0b1a26'; ctx.fill()
  ctx.beginPath(); ctx.arc(at.x, at.y, size + 3.5, 0, 7)
  ctx.fillStyle = color; ctx.fill()
  ctx.beginPath(); ctx.arc(at.x, at.y, size - 2, 0, 7); ctx.clip()
  ctx.fillStyle = '#c9c9cb'; ctx.fill()
  if (image.complete && image.naturalWidth) ctx.drawImage(image, 24, 4, 112, 112, at.x - size, at.y - size, size * 2, size * 2)
  ctx.restore()
}
function label(ctx, text, x, y, size, color = '#fff', back = '#071a2bdd') {
  ctx.font = '700 ' + size + 'px "Avenir Next Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif'
  const w = ctx.measureText(text).width + size * 0.8
  x = Math.max(w / 2 + 28, Math.min(W - w / 2 - 28, x))
  y = Math.max(size, Math.min(H - size, y))
  ctx.fillStyle = back
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.72, w, size * 1.4, size * 0.4); ctx.fill()
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y + size * 0.05)
}
function ballAt(ctx, { x, y }, lift = 0) {
  ctx.fillStyle = '#0005'; ctx.beginPath(); ctx.ellipse(x + 4, y + 8 + lift * 0.4, 14, 8, 0, 0, 7); ctx.fill()
  const r = 15 + lift * 0.09
  ctx.fillStyle = '#e8762c'; ctx.beginPath(); ctx.arc(x, y - lift, r, 0, 7); ctx.fill()
  ctx.strokeStyle = '#5b2708'; ctx.lineWidth = 2.5; ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x - r, y - lift); ctx.lineTo(x + r, y - lift); ctx.moveTo(x, y - lift - r); ctx.lineTo(x, y - lift + r); ctx.stroke()
}

/** The moment in a trip when the result is known. The score must not change before it. */
export const reveal = e => e.kind === 'lost' ? 0.66 : e.again !== undefined ? 0.92 : 0.84

/** t runs from 0 to 1 through the trip `e`. `last` is the trip before it. */
export function drawCourt(ctx, m, e, last, t, mine, still = false) {
  ctx.drawImage(floor, 0, 0, W, H)
  const small = ctx.canvas.clientWidth < 460, size = small ? 41 : 34
  const now = shape(m, e), from = shape(m, last ?? e)
  const run = still ? 1 : part(t, 0, 0.42), place = {}
  for (const id in now.at) place[id] = from.at[id] ? mix(from.at[id], now.at[id], run) : now.at[id]
  for (const team of [0, 1]) {
    const side = m.sides[team]
    for (const i of side.floor) {
      const p = side.squad[i]
      if (place[p.id]) token(ctx, p, place[p.id], CLUBS[side.club].color, side.club === mine, size, false)
    }
  }
  if (!e || !place[now.handler]) return
  const who = place[e.who] ?? place[now.handler], by = place[e.from] ?? place[now.handler], hold = p => ({ x: p.x + size * 0.8, y: p.y + size * 0.5 })
  const name = id => m.sides.flatMap(s => s.squad).find(p => p.id === id)?.name.split(' ').at(-1) ?? ''
  const text = small ? 40 : 30, known = still || t >= reveal(e)
  if (e.kind === 'lost') {
    const thief = place[e.steal]
    ballAt(ctx, thief ? mix(hold(who), hold(thief), still ? 1 : part(t, 0.5, 0.66)) : mix(hold(who), { x: who.x, y: who.y < H / 2 ? -40 : H + 40 }, still ? 0.4 : part(t, 0.5, 0.8)))
    if (known) label(ctx, thief ? name(e.steal) + ' steals' : 'Lost ball', who.x, who.y - size - text, text, '#ffd9a0')
    return
  }
  const first = e.again === undefined ? 0.84 : 0.72
  if (still) ballAt(ctx, now.rim)
  else if (t < 0.46) ballAt(ctx, hold(by), Math.abs(Math.sin(t * 34)) * -10)
  else if (t < 0.58) ballAt(ctx, mix(hold(by), hold(who), part(t, 0.46, 0.58)), 10)
  else if (t < first) { const k = part(t, 0.6, first); ballAt(ctx, mix(hold(who), now.rim, k), Math.sin(k * Math.PI) * (e.kind === 'out' ? 120 : 46)) }
  else if (e.again !== undefined && t < 0.92) { const k = part(t, 0.78, 0.92); ballAt(ctx, mix(hold(place[e.again] ?? who), now.rim, k), Math.sin(k * Math.PI) * 40) }
  else ballAt(ctx, e.made ? { x: now.rim.x, y: now.rim.y + 18 } : hold(place[e.board] ?? who))
  if (t > 0.46 || still) label(ctx, name(e.again !== undefined && t > 0.72 ? e.again : e.who), who.x, who.y + (who.y > H - 130 ? -1 : 1) * (size + text * 0.9), text)
  if (known) label(ctx, e.pts ? '+' + e.pts : 'Miss', now.rim.x, now.rim.y - 96, text * 1.6, e.pts ? '#071a2b' : '#fff', e.pts ? '#f7b23b' : '#071a2bcc')
}
