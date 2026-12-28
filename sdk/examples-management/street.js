// Draws the street and the people on it. It only reads the state. How many people walk, and to which stall,
// comes from trade() in town.js, so a busy stall looks busy because it is.
import { rendercanvas } from './sdk.js'
import { RIVALS, TRADES } from './data.js'
import { crowd, HOUSE_AT, passing, PITCHES, reachable, seasonOf, shopAt, skyAt, SPOTS, spotOf, stepsTo, trade, weekOf } from './town.js'

const NAMES = [...Object.keys(TRADES), 'empty', 'rival', 'puppets', 'well', 'linden', 'lamp', 'cart', 'cat', 'gate', 'river', 'house0', 'house1', ...Array.from({ length: 8 }, (_, i) => 'walk' + i)]
const art = Object.fromEntries(NAMES.map(name => { const img = new Image(); img.src = './art/' + name + '.webp'; return [name, img] }))
export const artReady = Promise.all(Object.values(art).map(img => img.decode().catch(() => {})))
const GRASS = [['#8fb36a', '#7ba257'], ['#a3b860', '#8fa64e'], ['#b9a45c', '#a48d49'], ['#e4eaec', '#ccd7dc']]
// The cat picks another place each week. Lamps stand beside the street.
const CATS = [{ x: 5.45, y: 2.72 }, { x: 0.55, y: 3.1 }, { x: 3.5, y: 1.2 }]
const LAMPS = [[{ x: 1.52, y: 1.12 }, { x: 4.52, y: 1.12 }, { x: 3.5, y: 2.86 }, { x: 1.5, y: 2.86 }], [{ x: 1.95, y: 1.48 }, { x: 5, y: 1.48 }, { x: 0.9, y: 2.52 }, { x: 3.9, y: 2.52 }]]
// On a tall screen the squares move to the edge of the street, or the stalls below would hide them.
const SQUARES = [SPOTS, [{ x: 2.1, y: 2.56 }, { x: 4.1, y: 1.44 }, SPOTS[2]]]
const PEOPLE = 3 // one figure for this many customers a day

export function createStreet(canvas) {
  const ctx = canvas.getContext('2d'), ground = document.createElement('canvas')
  let w = 0, h = 0, dpr = 1, tall = false, size = 0, rows = [], painted = '', folk = [], pops = [], still = false, last = 0, clock = 0, born = 0, next = 0

  // ---- Places. The town grid is 7 by 5. On a tall screen the street runs down, on a wide one it runs across. ----
  function layout(width, height) {
    w = width; h = height; dpr = Math.min(2, devicePixelRatio || 1)
    tall = h > w * 0.95
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px'
    size = tall ? Math.min(w / 5 * 1.16, h / 7 * 1.25) : Math.min(w / 7 * 1.16, h * 0.24)
    const top = size * (tall ? 1.22 : 1.12) + 2, end = h - 8
    if (tall) rows = Array.from({ length: 7 }, (_, i) => top + (end - top) * i / 6)
    else {
      const at = f => top + (end - top) * f
      rows = [at(0), at(0.27), 0, at(0.74), at(1)]
      rows[2] = rows[1] + Math.max(size * 0.4, (rows[3] - size * 0.85 - rows[1]) * 0.62)
    }
    painted = ''
    folk = []
  }
  // Pixels for a place in the town. Halves are fine: they are between two tiles.
  function spot(x, y) {
    const along = tall ? x : y, i = Math.max(0, Math.min(rows.length - 2, Math.floor(along)))
    return { x: tall ? (y + 0.5) / 5 * w : (x + 0.5) / 7 * w, y: rows[i] + (rows[i + 1] - rows[i]) * (along - i) }
  }
  // The touch area of a pitch, square or house, for the buttons over the canvas.
  function box(at, scale = 1) {
    const square = SPOTS.indexOf(at), place = square < 0 ? at : SQUARES[+tall][square], p = spot(place.x, place.y), high = Math.max(48, size * 0.86 * scale), wide = Math.max(48, size * 0.8)
    return { left: Math.max(0, Math.min(w - wide, p.x - wide / 2)), top: Math.max(0, Math.min(h - high, p.y - high)), width: wide, height: high }
  }

  // ---- Ground, painted once per season and layout ----
  function paint(s) {
    const season = seasonOf(s), snow = skyAt(s, weekOf(s)) === 'snow' || season === 3
    const key = [season, snow, !!s.built.north, !!s.built.south, !!s.built.stones, w, h].join()
    if (painted === key) return
    painted = key
    ground.width = canvas.width; ground.height = canvas.height
    const g = ground.getContext('2d')
    g.scale(dpr, dpr)
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const [light, dark] = GRASS[snow ? 3 : season]
    g.fillStyle = light; g.fillRect(0, 0, w, h)
    // Felt: short soft fibres in two shades.
    for (let i = 0; i < w * h / 60; i++) {
      const x = rnd() * w, y = rnd() * h, a = rnd() * 6.3
      g.strokeStyle = rnd() < 0.5 ? dark + '70' : '#ffffff28'; g.lineWidth = 1.2
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.stroke()
    }
    const street = (x0, y0, x1, y1, kind) => {
      const r = 14
      g.save()
      g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, r)
      g.fillStyle = '#00000022'; g.fill()
      g.beginPath(); g.roundRect(x0 + 2, y0 + 1, x1 - x0 - 4, y1 - y0 - 5, r); g.clip()
      g.fillStyle = kind === 'mud' ? '#a88961' : s.built.stones && kind === 'main' ? '#c9bda6' : '#b3a183'; g.fillRect(x0, y0, x1 - x0, y1 - y0)
      const step = Math.max(9, size * 0.15)
      if (kind === 'mud') for (let i = 0; i < (x1 - x0) * (y1 - y0) / 90; i++) { g.fillStyle = rnd() < 0.5 ? '#8f7350' : '#bb9d74'; g.beginPath(); g.ellipse(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 3, 1.6, 0, 0, 7); g.fill() }
      else for (let y = y0, line = 0; y < y1 + step; y += step * 0.72, line++) for (let x = x0 - (line % 2) * step / 2; x < x1 + step; x += step) {
        const tone = 60 + rnd() * 16
        g.fillStyle = s.built.stones && kind === 'main' ? `hsl(${36 + rnd() * 8} 34% ${tone + 17}%)` : `hsl(${32 + rnd() * 10} 20% ${tone}%)`
        g.beginPath(); g.ellipse(x + rnd() * 2, y + rnd() * 2, step * 0.44, step * 0.31, rnd() * 0.5 - 0.25, 0, 7); g.fill()
      }
      if (snow) for (let i = 0; i < 30; i++) { g.fillStyle = '#ffffff55'; g.beginPath(); g.ellipse(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 6 + rnd() * 16, 3 + rnd() * 6, 0, 0, 7); g.fill() }
      g.restore()
    }
    const half = tall ? w / 5 * 0.56 : 0
    const lane = (built, x, from, to) => {
      const a = spot(x, from), b = spot(x, to), side = size * 0.34
      if (tall) street(Math.min(a.x, b.x) - side, a.y - size * 0.34, Math.max(a.x, b.x) + side, a.y + size * 0.16, built ? 'lane' : 'mud')
      else street(a.x - side, Math.min(a.y, b.y) - size * 0.2, a.x + side, Math.max(a.y, b.y) + size * 0.1, built ? 'lane' : 'mud')
    }
    lane(s.built.north, 2, 0, 2); lane(s.built.south, 4, 2, 4)
    // The river runs along the far end.
    g.fillStyle = '#4f97ab'
    const edge = tall ? h - size * 0.36 : w - size * 0.5
    g.beginPath()
    if (tall) { g.moveTo(0, h); g.lineTo(0, edge); for (let x = 0; x <= w; x += 12) g.lineTo(x, edge + Math.sin(x / 26) * 4); g.lineTo(w, h) }
    else { g.moveTo(w, 0); g.lineTo(edge, 0); for (let y = 0; y <= h; y += 12) g.lineTo(edge + Math.sin(y / 26) * 4, y); g.lineTo(w, h) }
    g.fill()
    g.strokeStyle = '#ffffff50'; g.lineWidth = 2
    for (let i = 0; i < 26; i++) { const x = tall ? rnd() * w : edge + 10 + rnd() * (w - edge), y = tall ? edge + 8 + rnd() * (h - edge) : rnd() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 3, x + 12, y); g.stroke() }
    const mid = spot(3, 2)
    if (tall) street(mid.x - half, size * 0.7, mid.x + half, h - size * 0.3, 'main')
    else street(-20, rows[1] - size * 0.04, w - size * 0.4, Math.max(rows[2] + size * 0.3, rows[3] - size * 0.5), 'main')
    // Flowers and tufts on the grass.
    for (let i = 0; i < 70; i++) {
      const at = spot(rnd() * 6, rnd() < 0.5 ? rnd() * 1.2 : 2.9 + rnd() * 1.1)
      if (snow) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(at.x, at.y, 5, 2.4, 0, 0, 7); g.fill() } else { g.fillStyle = ['#f3d36b', '#f2a7b5', '#fff6df', dark][i % 4]; g.beginPath(); g.arc(at.x, at.y, 1.8, 0, 7); g.fill() }
    }
  }

  // ---- People ----
  function wanted(s) {
    return trade(s).map(row => ({ pitch: row.pitch, n: row.customers / PEOPLE }))
  }
  function route(s, pitch, gate) {
    const p = PITCHES[pitch], side = (born % 2 ? 1 : -1) * 0.18, walkY = 2 + ((born * 7) % 5 - 2) * 0.09
    const start = gate ? { x: 6.1, y: 2 } : { x: 0, y: 2 }
    if (p.y === 1 || p.y === 3) {
      const near = p.y === 1 ? 1 : 3
      return [start, { x: p.x + side, y: walkY }, tall ? { x: p.x + side + 0.1, y: near === 1 ? 1.55 : 2.45 } : near === 1 ? { x: p.x + side, y: 1.35 } : { x: p.x + 0.5, y: 2.6 }]
    }
    const lane = p.y ? 4 : 2, end = p.y ? 4 : 0
    return [start, { x: lane, y: walkY }, { x: lane, y: p.y ? 3.6 : 0.5 }, { x: lane + (p.x - lane) * 0.45, y: end + (tall ? 0.1 : 0.12) }]
  }
  let list = [], listKey = ''
  function people(s, dt) {
    const key = s.day + '/' + Object.values(s.shops).map(x => [x.id, x.level, x.price]).join(';') + Object.keys(s.built).length + s.boons.length
    if (listKey !== key) { listKey = key; list = wanted(s) }
    const most = Math.round(Math.max(14, Math.min(60, w * h / 9000))), all = list.reduce((n, x) => n + x.n, 0), fit = Math.min(1, most / (all || 1))
    // The stall that is furthest short of its share gets the next visitor.
    const short = list.map(x => ({ pitch: x.pitch, by: x.n * fit - folk.filter(f => f.pitch === x.pitch).length })).sort((a, b) => b.by - a.by)[0]
    if (short?.by >= 0.5 && (still || clock > next)) {
      next = clock + 90 + (born * 53) % 160
      born++
      const [town, river] = stepsTo(s, short.pitch), { gates } = crowd(s)
      const pull = gates[1] * passing(s, river), gate = pull > 0 && (born * 0.37 % 1) < pull / (pull + gates[0] * passing(s, town)) ? 1 : 0
      const path = route(s, short.pitch, gate), stands = folk.filter(f => f.pitch === short.pitch).length
      folk.push({ look: (born * 3) % 8, pitch: short.pitch, path, leg: 0, at: { ...path[0] }, wait: 0, home: false, speed: 0.75 + (born % 5) * 0.08, step: born })
      // With reduced motion people stand at the stalls instead of walking.
      if (still) { const f = folk[folk.length - 1], end = path[path.length - 1]; f.at = { x: end.x + (stands % 3 - 1) * 0.2, y: end.y + Math.floor(stands / 3) * 0.1 } }
    }
    if (still) { folk = folk.filter(f => list.some(x => x.pitch === f.pitch)); return }
    for (const f of folk) {
      if (f.wait > 0) { f.wait -= dt; if (f.wait <= 0) { f.home = true; f.leg = f.path.length - 2 } continue }
      const to = f.path[f.home ? f.leg : f.leg + 1], dx = to.x - f.at.x, dy = to.y - f.at.y, far = Math.hypot(dx, dy), go = f.speed * dt / 1000
      f.step += dt / 90
      const screen = tall ? dy : dx
      if (Math.abs(screen) > 0.02) f.left = screen < 0
      if (far <= go) {
        f.at = { ...to }
        if (f.home) { if (--f.leg < 0) f.gone = true } else if (++f.leg === f.path.length - 1) f.wait = 900 + (f.look * 130)
      } else { f.at.x += dx / far * go; f.at.y += dy / far * go }
    }
    folk = folk.filter(f => !f.gone && (list.some(x => x.pitch === f.pitch) || f.home))
  }

  // ---- One frame ----
  function sprite(name, at, high, { alpha = 1, flip = false, lift = 0, shadow = true } = {}) {
    const img = art[name], p = spot(at.x, at.y), wide = high * (img.naturalWidth || 1) / (img.naturalHeight || 1)
    // Keep every sprite inside the picture.
    const x = Math.max(wide / 2 + 1, Math.min(w - wide / 2 - 1, p.x))
    if (shadow) { ctx.fillStyle = 'rgba(40,28,14,.28)'; ctx.beginPath(); ctx.ellipse(x, p.y - high * 0.05, wide * 0.5, high * 0.085, 0, 0, 7); ctx.fill() }
    if (!img.complete || !img.naturalWidth) return { x, y: p.y, wide }
    ctx.globalAlpha = alpha
    if (flip) { ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(img, -wide / 2, p.y - high - lift, wide, high); ctx.restore() }
    else ctx.drawImage(img, x - wide / 2, p.y - high - lift, wide, high)
    ctx.globalAlpha = 1
    return { x, y: p.y, wide }
  }
  function plate(x, y, lines, { back = '#fff8e8', ink = '#3b2a1e', line = '#8a6a45' } = {}) {
    const px = Math.max(12, Math.min(15, size * 0.13))
    ctx.font = `600 ${px}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const wide = Math.max(...lines.map(t => ctx.measureText(t).width)) + 10, high = lines.length * (px + 2) + 4
    const left = Math.max(1, Math.min(w - wide - 1, x - wide / 2)), top = Math.max(1, Math.min(h - high - 1, y - high + 4))
    ctx.fillStyle = back; ctx.strokeStyle = line; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.roundRect(left, top, wide, high, 5); ctx.fill(); ctx.stroke()
    ctx.fillStyle = ink
    lines.forEach((t, i) => ctx.fillText(t, left + wide / 2, top + 3 + (i + 0.5) * (px + 2)))
  }
  // Grass or stones over the lower edge, so a flat base sits in the ground.
  function foot(x, y, wide, snow) {
    ctx.fillStyle = snow ? '#eef3f4' : '#86a35e'
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(x - wide * 0.44 + wide * 0.88 * i / 6, y - 1 + (i % 2) * 2, wide * 0.07, size * 0.022, 0, 0, 7); ctx.fill() }
  }

  function draw(now, s, view = {}) {
    const dt = Math.min(60, now - last)
    last = now
    if (!still) clock += dt
    paint(s)
    people(s, view.frozen ? 0 : dt)
    if (still) for (let i = 0; i < 40; i++) people(s, 0)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.drawImage(ground, 0, 0, w, h)
    const week = weekOf(s), sky = skyAt(s, week), season = seasonOf(s), snow = sky === 'snow' || season === 3, things = [], plates = []
    const put = (at, fn) => things.push([spot(at.x, at.y).y, fn])
    const ring = (at, color, wide = 0.5) => { const p = spot(at.x, at.y); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.fillStyle = color + '40'; ctx.beginPath(); ctx.ellipse(p.x, p.y - size * 0.1, size * wide, size * 0.2, 0, 0, 7); ctx.fill(); ctx.stroke() }
    HOUSE_AT.forEach((at, i) => put(at, () => {
      const p = sprite('house' + i % 2, at, size * (tall ? 1.02 : at.y ? 0.86 : 1.08), { flip: at.x > 3 })
      foot(p.x, p.y, p.wide, snow)
      if (s.houses[i]) plates.push([p.x, p.y, [s.houses[i] === 'you' ? 'Yours' : RIVALS[s.houses[i]].name], s.houses[i] === 'you' ? {} : { back: '#3a2b33', ink: '#ffe9c4', line: '#c79a4b' }])
      else if (view.house === i) plates.push([p.x, p.y, ['For sale']])
    }))
    put({ x: 0, y: 2 }, () => sprite('gate', { x: 0, y: tall ? 2 : 1.95 }, size * (tall ? 1.2 : 1.3), { flip: !tall }))
    put({ x: 6, y: 2 }, () => {
      const p = sprite('river', { x: 6, y: tall ? 2 : 2.1 }, size * 1.25, { shadow: false, alpha: s.built.gate ? 1 : 0.92 })
      if (!s.built.gate) {
        // Boards across the arch: this way is still shut.
        for (const [a, b] of [[-0.24, 0.02], [0.03, -0.1]]) { ctx.strokeStyle = '#6d4b2a'; ctx.lineWidth = size * 0.09; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x - size * 0.3, p.y - size * (0.42 + a)); ctx.lineTo(p.x + size * 0.3, p.y - size * (0.42 + b)); ctx.stroke(); ctx.strokeStyle = '#a77b4a'; ctx.lineWidth = size * 0.05; ctx.stroke() }
        plates.push([p.x, p.y, ['Shut']])
      }
    })
    for (const [name, at, built] of [['north', { x: 2, y: 0.62 }, s.built.north], ['south', { x: 4, y: 3.55 }, s.built.south]]) if (!built) put(at, () => sprite('cart', at, size * 0.52, { flip: name === 'south' }))
    if (s.built.lamps) for (const at of LAMPS[+tall]) put(at, () => sprite('lamp', at, size * 0.92))
    const cat = CATS[week % 3]
    put(cat, () => sprite('cat', cat, size * 0.25))
    SQUARES[+tall].forEach((at, i) => put(at, () => {
      const kind = spotOf(s, i)
      if (view.spot === i) ring(at, '#ffd45c', 0.42)
      if (kind) { const p = sprite(kind, at, size * (kind === 'linden' ? 0.98 : 0.84) * (tall ? 0.76 : 1)); foot(p.x, p.y, p.wide * 0.8, snow) }
      else {
        const p = spot(at.x, at.y)
        ctx.setLineDash([6, 5]); ctx.strokeStyle = '#fff8e8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(p.x, p.y - size * 0.13, size * 0.32, size * 0.15, 0, 0, 7); ctx.stroke(); ctx.setLineDash([])
        ctx.fillStyle = '#fff8e8'; ctx.font = `700 ${size * 0.24}px Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+', p.x, p.y - size * 0.13)
      }
    }))
    for (const at of PITCHES) put(at, () => {
      const shop = shopAt(s, at.id), open = reachable(s, at.id)
      if (view.near?.includes(at.id)) ring(at, '#8fd6ff')
      if (view.pitch === at.id) ring(at, '#ffd45c')
      if (view.pulse === at.id && !shop) ring(at, '#ffd45c', 0.46 + (still ? 0.06 : Math.sin(clock / 260) * 0.06))
      const p = shop ? sprite(shop.owner === 'you' ? shop.trade : 'rival', at, size * (0.92 + shop.level * 0.05), { lift: shop.owner === 'you' && view.busy && !still ? Math.abs(Math.sin(clock / 200 + at.id)) * 1.5 : 0 }) : sprite(view.ghost && view.pitch === at.id ? view.ghost : 'empty', at, size * (view.ghost && view.pitch === at.id ? 0.92 : 0.6), { alpha: view.ghost && view.pitch === at.id ? 0.7 : open ? 1 : 0.5 })
      foot(p.x, p.y, p.wide * 0.9, snow)
      if (shop) plates.push([p.x, p.y, shop.owner === 'you' ? [TRADES[shop.trade].short + ' ' + (shop.level + 1) + (shop.price > 0 ? '▲' : shop.price < 0 ? '▼' : '')] : [RIVALS[shop.owner].name, TRADES[shop.trade].short.toLowerCase() + ' ' + (shop.level + 1)], shop.owner === 'you' ? (s.deeds.includes(at.id) ? { line: '#c79a1f', back: '#fff0c2' } : {}) : { back: '#3a2b33', ink: '#ffe9c4', line: '#c79a4b' }])
      else if (s.deeds.includes(at.id)) plates.push([p.x, p.y, ['Yours'], { line: '#c79a1f', back: '#fff0c2' }])
    })
    for (const f of folk) put(f.at, () => {
      const hop = still || f.wait > 0 ? 0 : Math.abs(Math.sin(f.step)) * size * 0.03
      sprite('walk' + f.look, f.at, size * (f.look === 2 ? 0.46 : 0.42), { flip: !!f.left, lift: hop })
    })
    things.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn())
    light(s, sky, season, view.hour ?? 0.4)
    for (const [x, y, lines, look] of plates) plate(x, y, lines, look)
    // What rivals announced, on the place they announced it for.
    for (const [who, r] of Object.entries(s.rivals)) if (r.plan) {
      const at = r.plan.kind === 'house' ? HOUSE_AT[r.plan.house] : PITCHES[r.plan.pitch], p = spot(at.x, at.y)
      // A house carries it lower, clear of the name on the house behind.
      plate(p.x, p.y - size * (r.plan.kind === 'house' ? 0.5 : 0.78), ['! ' + RIVALS[who].name], { back: '#b23a2c', ink: '#fff', line: '#ffd9c9' })
    }
    const taken = []
    pops = pops.filter(p => now - p.from < 1100)
    for (const p of pops) {
      const at = spot(PITCHES[p.pitch].x, PITCHES[p.pitch].y), age = (now - p.from) / 1100
      ctx.font = `700 ${Math.max(14, size * 0.17)}px Georgia,serif`; ctx.textAlign = 'center'
      const y = rendercanvas.stackLabel(taken, { x: at.x, y: at.y - size * (0.75 + (still ? 0 : age * 0.3)), width: ctx.measureText(p.text).width }, 18)
      ctx.globalAlpha = Math.min(1, 2 - age * 2); ctx.lineWidth = 4; ctx.strokeStyle = '#3b2a1e'; ctx.strokeText(p.text, at.x, y); ctx.fillStyle = '#ffe07a'; ctx.fillText(p.text, at.x, y); ctx.globalAlpha = 1
    }
  }
  function light(s, sky, season, hour) {
    const dusk = Math.max(0, hour - 0.62) / 0.38 * (season > 1 ? 0.34 : 0.2)
    if (sky === 'rain') { ctx.fillStyle = 'rgba(50,70,100,.17)'; ctx.fillRect(0, 0, w, h) }
    if (sky === 'heat') { ctx.fillStyle = 'rgba(255,190,80,.13)'; ctx.fillRect(0, 0, w, h) }
    if (dusk) { ctx.fillStyle = `rgba(30,30,80,${dusk})`; ctx.fillRect(0, 0, w, h) }
    if (s.built.lamps) for (const at of LAMPS[+tall]) {
      const p = spot(at.x, at.y), glow = ctx.createRadialGradient(p.x, p.y - size * 0.72, 2, p.x, p.y - size * 0.72, size * 0.7)
      glow.addColorStop(0, `rgba(255,214,110,${0.25 + dusk * 1.6})`); glow.addColorStop(1, 'rgba(255,214,110,0)')
      ctx.fillStyle = glow; ctx.fillRect(p.x - size, p.y - size * 1.5, size * 2, size * 1.6)
    }
    if (sky === 'rain' || sky === 'snow') {
      const drops = Math.round(w * h / 5200), t = still ? 0 : clock
      ctx.strokeStyle = '#dcebff90'; ctx.fillStyle = '#ffffffd8'; ctx.lineWidth = 1.3
      ctx.beginPath()
      for (let i = 0; i < drops; i++) {
        const x = (i * 137.5 + (sky === 'snow' ? Math.sin(t / 900 + i) * 12 : -t * 0.05)) % (w + 40), y = (i * 71.3 + t * (sky === 'snow' ? 0.045 : 0.5) * (0.8 + i % 5 * 0.1)) % (h + 20) - 10, at = x < 0 ? x + w + 40 : x
        if (sky === 'snow') { ctx.moveTo(at + 2, y); ctx.arc(at, y, 1.4 + i % 3 * 0.6, 0, 7) } else { ctx.moveTo(at, y); ctx.lineTo(at - 2, y + 9) }
      }
      sky === 'snow' ? ctx.fill() : ctx.stroke()
    }
  }

  return {
    layout, box, draw,
    still(value) { still = value; folk = [] },
    pop(pitch, text) { pops.push({ pitch, text, from: performance.now() }) },
    // What a tap between the buttons hit: the cat, or somebody on the way to a pitch.
    hit(x, y, s) {
      const near = (at, high) => { const p = spot(at.x, at.y); return Math.abs(p.x - x) < 24 && y < p.y + 8 && y > p.y - high }
      if (near(CATS[weekOf(s) % 3], size * 0.35)) return { cat: true }
      const f = folk.find(f => near(f.at, size * 0.5))
      return f && { pitch: f.pitch, home: f.home }
    },
    get folk() { return folk.map(f => f.pitch) },
    clear() { folk = [] },
  }
}
