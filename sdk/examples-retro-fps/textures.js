// Loads the art and turns it into plain pixel lists the raycaster can read. Every picture has a stand-in drawn in
// code, so the game also works without its art folder.
import { STAFF } from './data.js'

const sheet = (w, h, paint) => {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const g = canvas.getContext('2d', { willReadFrequently: true })
  paint(g, w, h)
  return canvas
}
const load = name => new Promise(done => {
  const image = new Image()
  image.onload = () => done(image)
  image.onerror = () => done(null)
  image.src = './art/' + name + '.webp'
})
/** The same picture at half, quarter and smaller sizes, each a list of 32 bit pixels. Far things use a small one, so
 *  they do not shimmer. `gain` brightens dark art once here, so shading later only has to darken. */
function levels(source, sx, sy, sw, sh, w = sw, h = sh, gain = 1) {
  const list = []
  for (; w >= 8 && h >= 8 && list.length < 5; w >>= 1, h >>= 1) {
    const canvas = sheet(w, h, g => { g.imageSmoothingQuality = 'high'; g.drawImage(source, sx, sy, sw, sh, 0, 0, w, h) })
    const { data } = canvas.getContext('2d').getImageData(0, 0, w, h)
    // Lamp light is warm, so red gains a little more than blue. The list clamps at 255 by itself.
    if (gain !== 1) for (let i = 0; i < data.length; i += 4) { data[i] *= gain * 1.08; data[i + 1] *= gain; data[i + 2] *= gain * 0.9 }
    list.push({ w, h, px: new Uint32Array(data.buffer) })
  }
  return list
}

// ---- Stand-ins ----
const rivets = (g, w, h, color) => { g.fillStyle = color; for (const x of [10, w - 10]) for (const y of [10, h - 10]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill() } }
const WALLS = {
  'wall-brick': (g, w, h) => { g.fillStyle = '#3d2520'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { g.fillStyle = (r * 3 + c) % 2 ? '#8a3b2c' : '#7a3226'; g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28) } },
  'wall-panel': (g, w, h) => { g.fillStyle = '#14494a'; g.fillRect(0, 0, w, h); g.fillStyle = '#0e3536'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 6, h); g.fillRect(0, 120, w, 14); rivets(g, w, h, '#c9a04a') },
  'wall-pipes': (g, w, h) => { g.fillStyle = '#55575c'; g.fillRect(0, 0, w, h); for (const x of [30, 110, 190]) { g.fillStyle = '#8b4a26'; g.fillRect(x, 0, 30, h); g.fillStyle = '#c9793f'; g.fillRect(x + 6, 0, 8, h) } },
  door: (g, w, h) => { g.fillStyle = '#3f434b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b98f3a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = '#b98f3a'; g.fillRect(w / 2 - 8, 0, 16, h) },
  floor: (g, w, h) => { g.fillStyle = '#34322f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f1d1b'; g.lineWidth = 5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.strokeRect(i * 64, j * 64, 64, 64) },
}
const COLORS = { winder: '#c99a3c', teller: '#2c7d6c', kettle: '#b8683a', foreman: '#777a80', clock: '#7a4a22' }
// Four poses in a row: stand, step, attack, broken.
const staffSheet = kind => sheet(1024, 256, g => {
  for (let pose = 0; pose < 4; pose++) {
    const x = pose * 256 + 128, wide = kind === 'foreman' ? 70 : kind === 'teller' ? 34 : 52
    g.fillStyle = COLORS[kind]; g.strokeStyle = '#1a1310'; g.lineWidth = 6
    const box = (a, b, c, d) => { g.fillRect(a, b, c, d); g.strokeRect(a, b, c, d) }
    if (pose === 3) { box(x - 80, 205, 160, 40); g.fillStyle = '#222'; g.fillRect(x - 20, 195, 40, 20); continue }
    box(x - wide / 2 - 14, 180, 22, 66 - (pose === 1 ? 14 : 0)); box(x + wide / 2 - 8, 180, 22, 66)
    if (kind === 'kettle' || kind === 'winder') { g.beginPath(); g.arc(x, 130, wide + 8, 0, 7); g.fill(); g.stroke() } else box(x - wide, 60, wide * 2, 125)
    const arm = pose === 2 ? 20 : 120
    box(x - wide - 30, arm, 22, 80); box(x + wide + 8, arm, 22, 80)
    g.fillStyle = pose === 2 ? '#ffd257' : '#f7e3a0'
    for (const e of [-16, 16]) { g.beginPath(); g.arc(x + e, 112, 9, 0, 7); g.fill() }
  }
})
const itemSheet = () => sheet(512, 128, g => {
  g.lineWidth = 5; g.strokeStyle = '#17110d'
  const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h) }
  box('#c8321f', 34, 50, 60, 70); g.fillStyle = '#fff'; g.fillRect(58, 66, 12, 38); g.fillRect(45, 79, 38, 12)
  box('#7a4a22', 142, 50, 100, 70); box('#d8a53a', 156, 36, 70, 16)
  for (const [i, c] of [[2, '#e0ac3a'], [3, '#4d8fd6']]) { box(c, i * 128 + 58, 56, 14, 64); box(c, i * 128 + 70, 96, 20, 14); g.lineWidth = 14; g.strokeStyle = c; g.beginPath(); g.arc(i * 128 + 65, 36, 22, 0, 7); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#17110d' }
})
const toolSheet = color => sheet(400, 400, g => { g.fillStyle = '#5a3a22'; g.fillRect(60, 260, 100, 140); g.fillRect(240, 260, 100, 140); g.fillStyle = color; g.strokeStyle = '#17110d'; g.lineWidth = 8; g.fillRect(140, 120, 120, 280); g.strokeRect(140, 120, 120, 280); g.fillRect(170, 20, 60, 100); g.strokeRect(170, 20, 60, 100) })
const titleSheet = () => sheet(1152, 768, (g, w, h) => { const sky = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 700); sky.addColorStop(0, '#7a4420'); sky.addColorStop(1, '#140c0a'); g.fillStyle = sky; g.fillRect(0, 0, w, h) })

// ---- Small things the art folder does not hold ----
const ball = (inner, outer) => sheet(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, inner); r.addColorStop(0.5, outer); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) })
const cog = () => sheet(64, 64, g => { g.translate(32, 32); g.fillStyle = '#ffc94d'; g.strokeStyle = '#6a3a10'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 32; i++) { const r = i % 4 < 2 ? 29 : 21, a = i / 32 * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#7a3208'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill() })
const coil = () => sheet(64, 64, g => { g.strokeStyle = '#dfe6ee'; g.lineWidth = 7; g.beginPath(); for (let i = 0; i < 40; i++) g.lineTo(32 + Math.sin(i / 3) * 18, 8 + i * 1.2); g.stroke() })
const puff = () => sheet(128, 128, g => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i * 4.4, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, c = g.createRadialGradient(x, y, 2, x, y, 26); c.addColorStop(0, 'rgba(255,250,238,.95)'); c.addColorStop(1, 'rgba(235,226,210,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128) } })
const post = lit => sheet(192, 384, g => {
  g.scale(3, 3)
  g.fillStyle = '#3a2a1c'; g.fillRect(28, 60, 8, 60); g.fillRect(14, 118, 36, 10)
  if (lit) { const c = g.createRadialGradient(32, 36, 4, 32, 36, 32); c.addColorStop(0, 'rgba(255,214,110,.9)'); c.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = c; g.fillRect(0, 0, 64, 72) }
  g.fillStyle = lit ? '#ffe9a8' : '#4a5560'; g.beginPath(); g.ellipse(32, 38, 12, 18, 0, 0, 7); g.fill()
  if (lit) { g.fillStyle = '#ff9a2e'; g.beginPath(); g.moveTo(32, 26); g.quadraticCurveTo(41, 42, 32, 50); g.quadraticCurveTo(23, 42, 32, 26); g.fill() }
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(25, 28, 3, 14)
  g.strokeStyle = '#c9973a'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#c9973a'; g.fillRect(20, 54, 24, 7); g.fillRect(24, 14, 16, 6)
  g.fillStyle = '#7d5a20'; g.fillRect(20, 59, 24, 2); g.fillRect(24, 18, 16, 2); g.fillRect(28, 61, 3, 57)
})
const hanging = () => sheet(64, 64, g => { g.strokeStyle = '#1b1410'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 20); g.stroke(); const c = g.createRadialGradient(32, 38, 3, 32, 38, 26); c.addColorStop(0, 'rgba(255,220,120,.95)'); c.addColorStop(1, 'rgba(255,150,30,0)'); g.fillStyle = c; g.fillRect(0, 10, 64, 54); g.fillStyle = '#b98634'; g.beginPath(); g.moveTo(16, 32); g.lineTo(32, 18); g.lineTo(48, 32); g.fill(); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(32, 38, 8, 0, 7); g.fill() })
const lift = () => sheet(128, 160, g => {
  g.fillStyle = '#1b1512'; g.fillRect(8, 8, 112, 152); g.fillStyle = '#ffdf8e'; g.fillRect(16, 40, 96, 118)
  g.strokeStyle = '#b98f3a'; g.lineWidth = 5; for (let x = 16; x <= 112; x += 16) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 158); g.stroke() } g.strokeRect(10, 10, 108, 148); g.strokeRect(10, 38, 108, 60)
  g.fillStyle = '#fff4dc'; g.font = '800 24px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('LIFT', 64, 32)
})

/** Where the drawing starts and stops in a cell, so feet always stand on the floor whatever the margins are. */
function rows(level) {
  let top = level.h, bottom = 0
  for (let i = 0; i < level.px.length; i++) if (level.px[i] >>> 24 > 128) { const y = Math.floor(i / level.w); top = Math.min(top, y); bottom = Math.max(bottom, y + 1) }
  return top < bottom ? { top, bottom } : { top: 0, bottom: level.h }
}
const single = (canvas, tall) => ({ levels: levels(canvas, 0, 0, canvas.width, canvas.height), tall, drop: 0 })

export async function loadArt() {
  const names = [...Object.keys(WALLS), ...Object.keys(STAFF), 'items', 'title', 'boot', 'tool-rivet', 'tool-fan', 'tool-spring']
  const got = Object.fromEntries(await Promise.all(names.map(async name => [name, await load(name)])))
  const art = { walls: {}, staff: {}, things: {}, tools: {}, boot: got.boot }
  for (const [name, paint] of Object.entries(WALLS)) art.walls[name.replace('wall-', '')] = levels(got[name] ?? sheet(256, 256, paint), 0, 0, got[name]?.width ?? 256, got[name]?.height ?? 256, 256, 256, name === 'floor' ? 1.9 : 1.75)
  // A locked door says which key it wants, in words as well as color.
  const items = got.items ?? itemSheet(), door = got.door ?? sheet(256, 256, WALLS.door), cell = items.width / 4
  for (const [key, i, color] of [['brass', 2, '#f2c14e'], ['blue', 3, '#74b4ff']]) {
    const locked = sheet(256, 256, g => {
      g.drawImage(door, 0, 0, 256, 256)
      g.fillStyle = '#17110d'; g.strokeStyle = color; g.lineWidth = 7
      for (const x of [22, 134]) { g.fillRect(x, 84, 100, 104); g.strokeRect(x, 84, 100, 104); g.drawImage(items, i * cell, 0, cell, items.height, x + 18, 88, 64, 64) }
      g.fillStyle = '#fff4dc'; g.textAlign = 'center'; g.font = '800 25px system-ui, sans-serif'
      for (const x of [72, 184]) g.fillText(key.toUpperCase(), x, 178)
    })
    art.walls['door-' + key] = levels(locked, 0, 0, 256, 256, 256, 256, 1.6)
  }
  for (const [kind, { tall }] of Object.entries(STAFF)) {
    const from = got[kind] ?? staffSheet(kind), w = from.width / 4, poses = [0, 1, 2, 3].map(i => levels(from, i * w, 0, w, from.height, w, from.height, 1.35))
    const feet = Math.max(...poses.slice(0, 3).map(p => rows(p[0]).bottom)), scale = tall / (feet - rows(poses[0][0]).top)
    // `tall` is for the whole cell and `drop` is the empty part under the feet.
    art.staff[kind] = poses.map((p, i) => ({ levels: p, tall: from.height * scale, drop: (from.height - (i === 3 ? rows(p[0]).bottom : feet)) * scale }))
  }
  ;['oil', 'ammo', 'brass', 'blue'].forEach((name, i) => { art.things[name] = { levels: levels(items, i * cell, 0, cell, items.height), tall: 0.42, drop: 0 } })
  for (const [name, color] of [['rivet', '#c9973a'], ['fan', '#b8623a'], ['spring', '#7d848c']]) {
    const image = got['tool-' + name] ?? toolSheet(color)
    art.tools[name] = image
    // On the floor a tool is shown as a small picture of itself.
    art.things[name] = single(sheet(128, 128, g => { const k = 128 / Math.max(image.width, image.height); g.drawImage(image, 64 - image.width * k / 2, 128 - image.height * k, image.width * k, image.height * k) }), 0.6)
  }
  Object.assign(art.things, {
    cog: single(cog(), 0.24), coil: single(coil(), 0.26), steam: single(puff(), 0.5), ember: single(ball('#fff6d0', '#ff9a2e'), 0.3),
    lamp: single(post(false), 0.85), lit: single(post(true), 0.85), light: single(hanging(), 0.42), exit: single(lift(), 0.98),
  })
  art.title = got.title ?? titleSheet()
  return art
}
