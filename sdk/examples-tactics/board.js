// Draws the battlefield and plays events. It never changes the rules' state.
// On a tall screen the pass runs up the page. On a wide screen the same map is turned, so the pass runs to the right.
import { input, ui } from './sdk.js'
import { FOES, PROPS } from './data.js'
import { near } from './battle.js'

const names = ['guard', 'archer', 'mage', 'scout', 'healer', 'engineer', 'spear', 'captain', 'raider', 'crossbow', 'brute', 'shaman', 'wolf', 'shield', 'golem', 'warlord',
  'boulder', 'pine', 'wall', 'crates', 'brazier', 'gate', 'cart', 'shrine', 'grass', 'stone', 'snow', 'lava']
const art = Object.fromEntries(names.map(name => [name, Object.assign(new Image(), { src: './art/' + name + '.webp' })]))
export const artReady = Promise.all(Object.values(art).map(image => image.decode().catch(() => {})))
export const artOf = kind => FOES[kind]?.art ?? kind

// Height in tiles. Everything else is 1.02, so a head never hides under the health bar of the tile above.
const tall = { wolf: 0.8, brute: 1.14, golem: 1.22, warlord: 1.26, boulder: 0.72, crates: 0.8, wall: 0.78, pine: 1.2, gate: 1.2, brazier: 0.95, cart: 0.95, shrine: 1.2 }
const BLUE = '#4f9be0', RUST = '#cf5a3c', GOLD = '#f0c04f'
const FOOT = 0.84, HEAD = 0.42
const SHIELD = new Path2D('M12 1.5 21 5v6.5c0 5.2-3.7 9-9 11-5.3-2-9-5.8-9-11V5z')

export function createBoard(canvas, cells, onTap) {
  // One tab stop for the whole board. A pad's cross only reaches tab stops, so with one every tile is a stop.
  const rest = () => input.connectedPad() ? 0 : -1
  addEventListener('gamepadconnected', () => { for (const button of cells.children) button.tabIndex = 0 })
  const ctx = canvas.getContext('2d'), stage = ui.playback()
  let b = null, size = 40, pad = 12, wide = false, ground = null, shown = [], props = [], marks = [], overlay = {}, floats = [], tweens = [], banner = null
  let still = false, fast = false, stale = true
  const buttons = []

  // Tile to column and row on the screen, and back.
  const at = c => wide ? { x: b.h - 1 - Math.floor(c / b.w), y: c % b.w } : { x: c % b.w, y: Math.floor(c / b.w) }
  const cellAt = (x, y) => wide ? (b.h - 1 - x) * b.w + y : y * b.w + x
  const cols = () => wide ? b.h : b.w, rows = () => wide ? b.w : b.h
  const copy = u => ({ ...u, ...at(u.cell), alpha: 1, flash: 0 })

  // The tile size depends only on the map and the space, never on what is selected.
  function layout(next, width, height, turned) {
    b = next
    wide = turned
    // The extra strip at the top is room for the heads of the first row.
    size = Math.floor(Math.min(width / cols(), height / (rows() + HEAD)) * 4) / 4
    pad = Math.round(size * HEAD)
    const w = size * cols(), h = size * rows() + pad, dpr = Math.min(devicePixelRatio || 1, 2)
    Object.assign(canvas, { width: Math.round(w * dpr), height: Math.round(h * dpr) })
    canvas.style.width = cells.parentElement.style.width = w + 'px'
    canvas.style.height = cells.parentElement.style.height = h + 'px'
    ctx.setTransform(dpr, 0, 0, dpr, 0, pad * dpr)
    ground = null
    cells.setAttribute('aria-label', 'Battlefield, ' + b.w + ' by ' + b.h + ' tiles. Use the arrow keys to look around.')
    while (buttons.length > b.w * b.h) buttons.pop().remove()
    while (buttons.length < b.w * b.h) {
      const button = document.createElement('button'), i = buttons.length
      button.type = 'button'
      button.dataset.cell = i
      button.tabIndex = rest()
      button.onclick = () => { focusCell(i, false); onTap(i) }
      cells.append(button)
      buttons.push(button)
    }
    buttons.forEach((button, c) => {
      const p = at(c)
      Object.assign(button.style, { left: p.x * size + 'px', top: p.y * size + pad + 'px', width: size + 'px', height: size + 'px' })
    })
    if (!buttons.some(x => x.tabIndex === 0)) buttons[0].tabIndex = 0
    sync()
  }
  function focusCell(c, focus = true) {
    for (const button of buttons) button.tabIndex = rest()
    buttons[c].tabIndex = 0
    if (focus) buttons[c].focus({ preventScroll: true })
  }
  cells.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], c = buttons.indexOf(document.activeElement)
    if (!d || c < 0) return
    e.preventDefault()
    const p = at(c), x = p.x + d[0], y = p.y + d[1]
    if (x >= 0 && y >= 0 && x < cols() && y < rows()) focusCell(cellAt(x, y))
  })

  function sync(next = b) {
    b = next
    shown = b.units.filter(u => u.hp > 0).map(copy)
    props = b.props
    marks = b.marks
    tweens = []
    banner = null
    stale = true
  }

  // ---- Drawing ----
  const box = c => { const p = at(c); return [p.x * size, p.y * size] }
  const random = n => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x) }
  function drawGround(texture) {
    const dpr = canvas.width / (size * cols()), sheet = document.createElement('canvas')
    sheet.width = canvas.width
    sheet.height = canvas.height
    const g = sheet.getContext('2d')
    g.scale(dpr, dpr)
    g.fillStyle = '#1d2229'
    g.fillRect(0, 0, size * cols(), size * rows() + pad)
    g.translate(0, pad)
    const image = art[texture], span = size * 4, road = b.land.includes('=')
    for (let y = -4; y < rows(); y += 4) for (let x = 0; x < cols(); x += 4) if (image.naturalWidth) g.drawImage(image, x * size, y * size, span, span)
    // Calm the bright snow and lift the dark ash, so units stand out on both.
    const wash = { snow: 'rgba(70,88,112,.34)', lava: 'rgba(150,140,140,.16)' }[texture]
    if (wash) { g.fillStyle = wash; g.fillRect(0, -pad, size * cols(), size * rows() + pad) }
    g.fillStyle = 'rgba(16,20,26,.55)'
    g.fillRect(0, -pad, size * cols(), pad)
    b.land.forEach((land, c) => {
      const [x, y] = box(c), p = at(c), s = size
      if ((p.x + p.y) % 2) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(x, y, s, s) }
      if (land === ',') {
        for (let i = 0; i < 9; i++) {
          const px = x + s * (0.12 + random(c * 11 + i) * 0.76), py = y + s * (0.14 + random(c * 17 + i) * 0.74), r = s * (0.06 + random(c + i) * 0.07)
          g.fillStyle = 'rgba(0,0,0,.25)'
          g.beginPath(); g.ellipse(px, py + r * 0.5, r * 1.6, r, 0, 0, 7); g.fill()
          const soft = g.createRadialGradient(px, py - r * 0.4, 0, px, py, r * 1.6), color = { snow: '240,246,255', grass: '104,118,52' }[texture] ?? '138,134,128'
          soft.addColorStop(0, `rgba(${color},.95)`); soft.addColorStop(1, `rgba(${color},.35)`)
          g.fillStyle = soft
          g.beginPath(); g.ellipse(px, py, r * 1.5, r, 0, 0, 7); g.fill()
        }
      }
      if (land === '=' || land === 'E') {
        g.fillStyle = !road ? 'rgba(79,155,224,.3)' : 'rgba(150,112,66,.6)'
        g.fillRect(x, y, s, s)
        if (road) for (const [ox, oy] of [[0.3, 0.2], [0.68, 0.45], [0.32, 0.7]]) { g.fillStyle = 'rgba(60,40,20,.4)'; g.fillRect(x + ox * s, y + oy * s, s * 0.09, s * 0.16) }
      }
      if (land === '^') {
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 1, y + s - 5, s - 2, 7)
        g.fillStyle = texture === 'snow' ? 'rgba(255,255,255,.5)' : 'rgba(255,240,200,.26)'; g.fillRect(x + 1, y + 1, s - 2, s - 6)
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.strokeRect(x + 2, y + 2, s - 4, s - 8)
        // Two small chevrons, so height never depends on color alone.
        g.strokeStyle = 'rgba(30,34,40,.75)'; g.lineWidth = 2
        for (const oy of [9, 14]) { g.beginPath(); g.moveTo(x + 7, y + oy + 4); g.lineTo(x + 11, y + oy); g.lineTo(x + 15, y + oy + 4); g.stroke() }
      }
      if (land === '!') {
        // Glowing cracks: a wide dark red line under a thin yellow one.
        g.fillStyle = 'rgba(60,12,4,.72)'; g.fillRect(x, y, s, s)
        const spot = i => [x + s * (0.1 + random(c * 7 + i) * 0.8), y + s * (0.1 + random(c * 13 + i) * 0.8)]
        const middle = [x + s * (0.4 + random(c) * 0.2), y + s * (0.4 + random(c + 5) * 0.2)]
        g.beginPath()
        for (const [i, [ex, ey]] of [[0, 0.3], [0.7, 0], [1, 0.75], [0.25, 1], [0, 0.8], [1, 0.2]].entries()) { const [mx, my] = spot(i); g.moveTo(...middle); g.lineTo((mx + middle[0]) / 2, (my + middle[1]) / 2); g.lineTo(x + ex * s, y + ey * s) }
        g.lineJoin = 'round'
        for (const [color, width] of [['rgba(214,60,14,.55)', 11], ['#ef6a1c', 5.5], ['#ffd873', 2]]) { g.strokeStyle = color; g.lineWidth = width; g.save(); g.clip(new Path2D(`M${x} ${y}h${s}v${s}h${-s}z`)); g.stroke(); g.restore() }
      }
      if (land === 'E') {
        g.strokeStyle = '#fff'; g.lineWidth = 3
        g.beginPath()
        if (wide) { g.moveTo(x + s * 0.4, y + s * 0.28); g.lineTo(x + s * 0.62, y + s * 0.5); g.lineTo(x + s * 0.4, y + s * 0.72) }
        else { g.moveTo(x + s * 0.28, y + s * 0.6); g.lineTo(x + s * 0.5, y + s * 0.38); g.lineTo(x + s * 0.72, y + s * 0.6) }
        g.stroke()
      }
      g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, s, s)
    })
    return sheet
  }

  function sprite(name, x, y, { flip = false, alpha = 1, lift = 0 } = {}) {
    const image = art[name]
    if (!image.naturalWidth) return
    let h = (tall[name] ?? 1.02) * size, w = h * image.naturalWidth / image.naturalHeight
    if (w > size * 1.2) { h *= size * 1.2 / w; w = size * 1.2 }
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate((x + 0.5) * size, (y + FOOT) * size - lift)
    if (flip) ctx.scale(-1, 1)
    ctx.drawImage(image, -w / 2, -h, w, h)
    ctx.restore()
  }
  function badge(text, x, y, fill, color = '#fff', px = 12) {
    ctx.font = '700 ' + px + 'px system-ui,sans-serif'
    const w = ctx.measureText(text).width + 8, left = Math.max(1, Math.min(size * cols() - w - 1, x - w / 2)), top = Math.max(-pad + 1, y)
    ctx.fillStyle = fill
    ctx.beginPath(); ctx.roundRect(left, top, w, px + 5, 4); ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 1; ctx.stroke()
    ctx.fillStyle = color
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(text, left + w / 2, top + px / 2 + 3)
  }
  function line(from, to, color, dash = [5, 4]) {
    const [ax, ay] = box(from), [bx, by] = box(to), half = size / 2
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.setLineDash(dash)
    ctx.beginPath(); ctx.moveTo(ax + half, ay + half); ctx.lineTo(bx + half, by + half); ctx.stroke()
    ctx.setLineDash([])
  }
  function tint(c, fill, edge) {
    const [x, y] = box(c)
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x + 1.5, y + 1.5, size - 3, size - 3) }
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 2.5; ctx.strokeRect(x + 2.5, y + 2.5, size - 5, size - 5) }
  }
  const status = u => u.numb ? 'Frozen' : u.pinned ? 'Pinned' : u.watch ? 'Watch' : u.ward ? 'Ward' : u.boost ? '+' + u.boost : u.bulwark ? 'Shield' : u.brace ? 'Brace' : null

  function health(u) {
    const x = u.x * size, y = (u.y + FOOT + 0.01) * size, h = 13, w = size - 6, chip = u.max > 9 ? 19 : 14
    ctx.globalAlpha = u.alpha
    ctx.fillStyle = 'rgba(12,14,18,.9)'
    ctx.beginPath(); ctx.roundRect(x + 3, y - 4, w, h, 4); ctx.fill()
    ctx.fillStyle = u.side === 'hero' ? '#2f78bd' : '#b34427'
    ctx.beginPath(); ctx.roundRect(x + 3, y - 4, chip, h, 4); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(u.hp, x + 3 + chip / 2, y + 3)
    const room = w - chip - 5
    ctx.fillStyle = '#4a4f58'; ctx.fillRect(x + chip + 5, y, room, 5)
    ctx.fillStyle = u.hp / u.max > 0.5 ? '#79d07a' : u.hp / u.max > 0.25 ? GOLD : '#ff7a5c'
    ctx.fillRect(x + chip + 5, y, room * u.hp / u.max, 5)
    // One gold dot for each action a hero has left.
    if (u.side === 'hero' && u.actions !== undefined && !stage.playing) for (let i = 0; i < u.actions; i++) {
      ctx.fillStyle = GOLD; ctx.strokeStyle = '#1b1e24'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(x + size - 8 - i * 11, y - 9, 4.2, 0, 7); ctx.fill(); ctx.stroke()
    }
    ctx.globalAlpha = 1
    const word = status(u)
    if (word) badge(word, x + (u.actions && !stage.playing ? size * 0.32 : size / 2), y - 20, u.side === 'hero' ? '#1f5f9c' : '#8a2f1a', '#fff', 11)
  }

  function draw(now) {
    if (!b) return
    tweens = tweens.filter(t => { const p = Math.min(1, (now - t.start) / t.ms); t.apply(Math.max(0, p)); return p < 1 })
    floats = floats.filter(f => now - f.start < f.ms)
    if (!stale && !tweens.length && !floats.length && !banner && (still || !overlay.pulse)) return
    stale = false
    if (!ground) ground = drawGround(overlay.ground)
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(ground, 0, 0)
    ctx.restore()
    const o = overlay, pulse = still ? 0.5 : 0.5 + Math.sin(now / 260) / 2
    for (const c of o.red ?? []) tint(c, 'rgba(207,70,45,.36)')
    for (const m of marks) for (const c of m.cells) {
      const [x, y] = box(c)
      tint(c, 'rgba(255,120,20,.42)', '#ff9b3d')
      ctx.strokeStyle = 'rgba(255,225,150,.8)'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(x + 5, y + size - 5); ctx.lineTo(x + size - 5, y + 5); ctx.moveTo(x + 5, y + 5); ctx.lineTo(x + size - 5, y + size - 5); ctx.stroke()
    }
    for (const c of o.blue ?? []) tint(c, 'rgba(70,150,235,.34)', 'rgba(150,205,255,.75)')
    for (const c of o.aim ?? []) tint(c, 'rgba(240,192,79,.2)', GOLD)
    // Tiles that cover whoever stands there: half a shield for 20%, a full one for 40%.
    for (const [c, n] of o.cover ?? []) {
      const [x, y] = box(c), s = Math.max(12, size * 0.3)
      ctx.save(); ctx.translate(x + size - s - 5, y + 5); ctx.scale(s / 24, s / 24)
      ctx.fillStyle = 'rgba(12,20,32,.8)'; ctx.fill(SHIELD)
      ctx.save(); ctx.clip(SHIELD); ctx.fillStyle = '#9fe6a8'; ctx.fillRect(0, 0, n > 20 ? 24 : 12, 24); ctx.restore()
      ctx.strokeStyle = '#eafff0'; ctx.lineWidth = 2.4; ctx.stroke(SHIELD); ctx.restore()
    }
    for (const c of o.area ?? []) tint(c, 'rgba(255,90,50,.42)', '#ffd0a0')
    for (const c of b.traps) { const [x, y] = box(c); ctx.fillStyle = '#d7dde4'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + size * (0.22 + i * 0.2), y + size * 0.72); ctx.lineTo(x + size * (0.3 + i * 0.2), y + size * 0.36); ctx.lineTo(x + size * (0.38 + i * 0.2), y + size * 0.72); ctx.fill() } }
    if (o.path?.length > 1) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineJoin = 'round'
      ctx.beginPath()
      o.path.forEach((c, i) => { const [x, y] = box(c); i ? ctx.lineTo(x + size / 2, y + size / 2) : ctx.moveTo(x + size / 2, y + size / 2) })
      ctx.stroke()
    }
    // Props and units from back to front.
    const things = props.flatMap((p, c) => p ? [{ ...at(c), prop: PROPS[p].art ?? p }] : []).concat(shown)
    if (o.ghost) things.push({ ...at(o.ghost.cell), ghost: o.ghost.kind })
    things.sort((p, q) => p.y - q.y || !!q.prop - !!p.prop)
    for (const t of things) {
      const cx = (t.x + 0.5) * size, cy = (t.y + FOOT - 0.03) * size
      if (t.prop || t.ghost) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(cx, cy, size * 0.4, size * 0.13, 0, 0, 7); ctx.fill(); sprite(t.prop ?? t.ghost, t.x, t.y, { alpha: t.ghost ? 0.7 : 1 }); continue }
      const chosen = t.id === o.selected
      ctx.globalAlpha = t.alpha
      ctx.fillStyle = t.side === 'hero' ? 'rgba(47,120,189,.75)' : 'rgba(179,68,39,.75)'
      ctx.beginPath(); ctx.ellipse(cx, cy, size * 0.43, size * 0.17, 0, 0, 7); ctx.fill()
      ctx.strokeStyle = chosen ? GOLD : t.side === 'hero' ? '#bfe0ff' : '#ffc3ae'; ctx.lineWidth = chosen ? 3.5 : 1.5; ctx.stroke()
      if (o.pulse === t.id) { ctx.strokeStyle = 'rgba(240,192,79,' + (0.4 + pulse * 0.6) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, size * (0.46 + pulse * 0.08), size * (0.2 + pulse * 0.05), 0, 0, 7); ctx.stroke() }
      ctx.globalAlpha = 1
      sprite(artOf(t.kind), t.x, t.y, { flip: t.side === 'foe' && t.kind !== 'door', alpha: t.alpha * (t.flash ? 0.45 : 1) })
    }
    for (const l of o.lines ?? []) line(l[0], l[1], '#ff8a6b')
    if (o.reachLine) line(o.reachLine[0], o.reachLine[1], '#fff', [])
    for (const u of shown) health(u)
    for (const [c, n] of o.counts ?? []) { const [x, y] = box(c); badge(String(n), x + size - 11, y + 3, '#a93a20', '#fff', 11) }
    for (const w of o.coming ?? []) { const [x, y] = box(w.cell); tint(w.cell, 'rgba(207,70,45,.25)', '#ff9b80'); badge('!', x + size / 2, y + size / 2 - 11, '#cf4a28', '#fff', 17) }
    for (const m of marks) for (const c of m.cells) { const [x, y] = box(c); badge(String(m.damage), x + 11, y + 3, '#c25a10', '#fff', 12) }
    for (const [c, text] of o.chances ?? []) { const [x, y] = box(c); badge(text, x + size / 2, y + size * 0.38, '#fff3cf', '#5a1d0b', 13) }
    for (const f of floats) {
      const p = (now - f.start) / f.ms
      ctx.globalAlpha = Math.min(1, (1 - p) * 3)
      ctx.font = '800 ' + f.px + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,12,16,.9)'; ctx.lineJoin = 'round'
      const half = ctx.measureText(f.text).width / 2 + 3, x = Math.max(half, Math.min(size * cols() - half, (f.x + 0.5) * size)), y = Math.max(8, (f.y + 0.3) * size - (still ? 0 : p * size * 0.45))
      ctx.strokeText(f.text, x, y); ctx.fillStyle = f.color; ctx.fillText(f.text, x, y)
      ctx.globalAlpha = 1
    }
    if (banner) {
      const y = size * rows() / 2
      ctx.fillStyle = 'rgba(18,21,26,.86)'; ctx.fillRect(0, y - 26, size * cols(), 52)
      ctx.fillStyle = banner.foe ? RUST : BLUE; ctx.fillRect(0, y - 28, size * cols(), 3); ctx.fillRect(0, y + 25, size * cols(), 3)
      ctx.fillStyle = '#fff'; ctx.font = '700 24px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(banner.text, size * cols() / 2, y)
    }
  }

  // ---- Playing events. Waiting uses timers, so a hidden page cannot stop it, and a cut ends it at once. ----
  function wait(ms, signal, apply) {
    ms *= fast ? 0.5 : 1
    if (apply && still) { apply(1); stale = true; ms *= 0.6 }
    else if (apply) tweens.push({ start: performance.now(), ms, apply })
    return new Promise(done => {
      const timer = setTimeout(end, ms)
      function end() { clearTimeout(timer); signal.removeEventListener('abort', end); if (!signal.aborted) apply?.(1); stale = true; done() }
      signal.addEventListener('abort', end)
    })
  }
  const float = (u, text, color, px = 20) => { floats.push({ x: u.x, y: u.y - floats.filter(f => f.x === u.x && f.y === u.y).length * 0.35, text, color, px, start: performance.now(), ms: fast ? 600 : 950 }) }

  function play(events, sound, foesTurn) {
    return stage.play(async signal => {
      const find = id => shown.find(u => u.id === id)
      let announced = !foesTurn
      for (const e of events) {
        if (signal.aborted) return
        const u = find(e.id)
        if (!announced && u?.side === 'foe' && ['move', 'swing', 'cast'].includes(e.type)) {
          announced = true
          banner = { text: 'Foes move', foe: true }; await wait(450, signal); banner = null
        }
        if (e.type === 'move' && u) for (let i = 1; i < e.path.length && !signal.aborted; i++) {
          const from = at(e.path[i - 1]), to = at(e.path[i])
          sound('step')
          await wait(e.pushed ? 70 : 95, signal, p => { u.x = from.x + (to.x - from.x) * p; u.y = from.y + (to.y - from.y) * p })
        }
        else if (e.type === 'swing' && u) {
          const from = { x: u.x, y: u.y }, to = at(e.at), far = Math.hypot(to.x - from.x, to.y - from.y) || 1
          sound(u.range > 2 ? (u.magic ? 'magic' : 'shot') : 'swing')
          if (u.range > 2) { overlay = { ...overlay, reachLine: [u.cell, e.at] }; await wait(170, signal); overlay = { ...overlay, reachLine: null } }
          else await wait(150, signal, p => { const k = Math.sin(p * Math.PI) * 0.3 / far; u.x = from.x + (to.x - from.x) * k; u.y = from.y + (to.y - from.y) * k })
          Object.assign(u, from)
        }
        else if (e.type === 'hit' && u) {
          u.hp = e.left
          sound('hit')
          float(u, e.damage ? '-' + e.damage : 'Blocked', e.damage ? (u.side === 'hero' ? '#ff9c80' : '#fff') : '#a8d5ff', e.damage ? 22 : 16)
          u.flash = 1; await wait(still ? 260 : 130, signal); u.flash = 0; await wait(150, signal)
        }
        else if (e.type === 'miss' && u) { sound('miss'); float(u, 'Miss', '#cfd6de', 18); await wait(320, signal) }
        else if (e.type === 'heal' && u) { u.hp = e.left; sound('heal'); float(u, '+' + e.amount, '#8fe38f', 22); await wait(260, signal) }
        else if (e.type === 'fall' && u) { sound('fall'); await wait(260, signal, p => { u.alpha = 1 - p }); shown = shown.filter(x => x !== u) }
        else if (e.type === 'note' && u) { float(u, e.text, '#ffe08a', 15); await wait(240, signal) }
        else if (e.type === 'prop') { props = props.map((p, i) => i === e.cell ? e.prop : p); sound('step'); await wait(140, signal) }
        else if (e.type === 'cast' && u) {
          if (['blast', 'frost', 'fire', 'chant', 'ward', 'rally', 'cry'].includes(e.skill)) sound('magic')
          if (['watch', 'brace', 'dash', 'ward', 'rally'].includes(e.skill)) float(['ward', 'rally'].includes(e.skill) ? { ...at(e.at) } : u, { watch: 'Watch', brace: 'Brace', dash: '+1 action', ward: 'Ward', rally: '+1 action' }[e.skill], '#a8d5ff', 15)
          if (e.skill === 'blast') { sound('blast'); overlay = { ...overlay, area: [e.at, ...near(b, e.at)] } }
          await wait(200, signal)
          if (e.skill === 'blast') overlay = { ...overlay, area: null }
        }
        else if (e.type === 'mark') { marks = [...marks, { cells: e.cells, damage: '!' }]; sound('round'); await wait(300, signal) }
        else if (e.type === 'slam') { sound('blast'); marks = []; overlay = { ...overlay, area: e.cells }; await wait(300, signal); overlay = { ...overlay, area: null } }
        else if (e.type === 'spawn') { shown = [...shown, copy(e.unit)]; float(at(e.unit.cell), 'New foe', '#ffb199', 15); await wait(260, signal) }
        else if (e.type === 'round') { sound('round'); banner = { text: 'Round ' + e.round }; await wait(500, signal); banner = null }
        else if (e.type === 'end') { sound(e.result); banner = { text: e.result === 'won' ? 'Victory' : 'Defeat', foe: e.result !== 'won' }; await wait(1000, signal); banner = null }
        stale = true
      }
    })
  }

  return {
    layout, sync, draw, play, focusCell, buttons,
    get busy() { return stage.busy },
    cut() { stage.cut(); floats = []; banner = null },
    show(next) { if (next.ground !== overlay.ground) ground = null; overlay = next; stale = true },
    style(options) { still = options.still; fast = options.fast; stale = true },
    refresh() { ground = null; stale = true },
  }
}
