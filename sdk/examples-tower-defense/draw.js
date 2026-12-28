// Painting. The ground is painted once per size on its own canvas. The moving things are painted every frame on top.
import { FOES, TOWERS } from './data.js'
import { H, MAPS, W } from './maps.js'
import { levelOf, nextLevels } from './rules.js'

const NAMES = ['beetle', 'strider', 'snail', 'moth', 'toad', 'tadpole', 'shaman', 'king', 'bow1', 'bow2', 'bow3', 'pot1', 'pot2', 'pot3', 'heron1', 'heron2', 'heron3', 'lamp1', 'lamp2', 'lamp3',
  'cave', 'village', 'reeds', 'cattails', 'willow', 'boulder', 'lily', 'stump', 'boat', 'rack', 'fireflies', 'deadtree', 'grass', 'water', 'bog']
const art = {}, cold = {}, flash = {}
const TAU = Math.PI * 2
// How wide each prop stands, in tiles.
const WIDE = { reeds: 0.85, cattails: 0.75, willow: 1.7, boulder: 0.95, lily: 1, stump: 0.85, boat: 1.2, rack: 1.05, fireflies: 0.95, deadtree: 1.2 }
const TOWER = { bow: 1.45, pot: 1.05, heron: 1.4, lamp: 1.4 }
const SHOT = { bow: 1.05, pot: 0.8, heron: 1.15, lamp: 1.05 }
export const spriteOf = (kind, level) => kind + Math.max(1, level)

function tinted(image, color) {
  const canvas = document.createElement('canvas')
  canvas.width = image.width; canvas.height = image.height
  const c = canvas.getContext('2d')
  c.drawImage(image, 0, 0)
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = color
  c.fillRect(0, 0, canvas.width, canvas.height)
  return canvas
}
export async function loadArt() {
  await Promise.all(NAMES.map(async name => {
    const image = art[name] = new Image()
    image.src = './art/' + name + '.webp'
    await image.decode()
  }))
  for (const kind of Object.keys(FOES)) { cold[kind] = tinted(art[kind], '#7fd4ff8c'); flash[kind] = tinted(art[kind], '#fff4dcb0') }
}

const MUD = { grass: ['#2c2a1c', '#5d472d', '#775c3a', '#4a3823'], water: ['#1f4250', '#6d5a3f', '#8d7650', '#5a4a34'], bog: ['#17162a', '#443647', '#594759', '#352a3c'] }
// The same small dots every time, so nothing shimmers when the ground is painted again.
const speck = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v) }

// Paints ground, tracks and build spots for one map. `at` turns tiles into pixels.
export function paintGround(c, map, width, height, cell, at) {
  const pattern = c.createPattern(art[map.ground], 'repeat')
  pattern.setTransform(new DOMMatrix().scale(cell * 3.6 / 384))
  c.fillStyle = pattern
  c.fillRect(0, 0, width, height)
  c.fillStyle = map.tint
  c.fillRect(0, 0, width, height)
  c.lineJoin = c.lineCap = 'round'
  const colors = MUD[map.ground], trace = path => { c.beginPath(); for (const p of path) c.lineTo(...at(p)) }
  for (const [wide, color] of [[0.96, colors[0]], [0.82, colors[1]], [0.56, colors[2]]]) {
    c.lineWidth = wide * cell
    c.strokeStyle = color
    for (const path of map.paths) { trace(path); c.stroke() }
  }
  // Cart ruts, then stones along the way.
  c.lineWidth = 0.05 * cell
  c.strokeStyle = colors[3] + 'a0'
  c.setLineDash([0.5 * cell, 0.16 * cell])
  for (const track of map.tracks) for (const side of [-0.15, 0.15]) {
    c.beginPath()
    for (let d = 0; d < track.length; d += 0.1) {
      const [x, y] = at(track.at(d)), [ax, ay] = at(track.at(Math.min(track.length, d + 0.1))), long = Math.hypot(ax - x, ay - y) || 1
      c.lineTo(x + (y - ay) / long * side * cell, y + (ax - x) / long * side * cell)
    }
    c.stroke()
  }
  c.setLineDash([])
  map.tracks.forEach((track, k) => {
    for (let i = 0, d = 0.2; d < track.length; i++, d += 0.11) {
      const [x, y] = at(track.at(d)), r = speck(i + k * 900), side = (speck(i * 3 + 7) - 0.5) * 0.66
      const [ax, ay] = at(track.at(Math.min(track.length, d + 0.1))), long = Math.hypot(ax - x, ay - y) || 1, nx = (y - ay) / long, ny = (ax - x) / long
      c.fillStyle = r < 0.6 ? colors[3] + '90' : colors[2]
      c.beginPath()
      c.ellipse(x + nx * side * cell, y + ny * side * cell, (0.025 + r * 0.035) * cell, (0.018 + r * 0.02) * cell, 0, 0, TAU)
      c.fill()
    }
  })
  for (const pad of map.pads) {
    const [x, y] = at(pad)
    c.fillStyle = '#0d141a66'
    c.beginPath(); c.ellipse(x, y + 0.07 * cell, 0.47 * cell, 0.42 * cell, 0, 0, TAU); c.fill()
    c.fillStyle = '#8b7449'
    c.beginPath(); c.ellipse(x, y, 0.43 * cell, 0.38 * cell, 0, 0, TAU); c.fill()
    c.save(); c.clip()
    c.strokeStyle = '#5b4a2e'; c.lineWidth = Math.max(1, 0.03 * cell)
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + (i * 0.17 + 0.05) * cell, y - cell / 2); c.lineTo(x + (i * 0.17 + 0.05) * cell, y + cell / 2); c.stroke() }
    c.restore()
    c.strokeStyle = '#d9c08a'; c.lineWidth = Math.max(1, 0.035 * cell)
    c.beginPath(); c.ellipse(x, y, 0.43 * cell, 0.38 * cell, 0, 0, TAU); c.stroke()
  }
}
const starts = map => map.paths.map((path, lane) => ({ ...path[0], lane })).filter((p, i, all) => all.findIndex(q => q.x === p.x && q.y === p.y) === i)

// A small picture of a map for the list.
export function thumbnail(canvas, map) {
  const c = canvas.getContext('2d'), cell = canvas.width / W, at = p => [p.x * cell, p.y * cell]
  paintGround(c, map, canvas.width, canvas.height, cell, at)
  const put = (name, p, wide) => { const image = art[name], w = wide * cell, h = w * image.height / image.width; c.drawImage(image, p.x * cell - w / 2, (p.y + 0.45) * cell - h, w, h) }
  for (const p of map.props) put(p.art, p, WIDE[p.art])
  for (const p of starts(map)) put('cave', p, 1.7)
  put('village', map.paths[0].at(-1), 2.4)
}

export function createField(ground, canvas) {
  const back = ground.getContext('2d'), c = canvas.getContext('2d')
  let map = null, width = 0, height = 0, cell = 1, left = 0, top = 0, turned = false, faces = []
  let effects = []
  const at = p => turned ? [left + p.y * cell, top + p.x * cell] : [left + p.x * cell, top + p.y * cell]
  function layout(next, w, h, ratio, full = ratio) {
    map = next
    turned = h > w
    cell = Math.min(w / (turned ? H : W), h / (turned ? W : H))
    width = w; height = h
    left = (w - cell * (turned ? H : W)) / 2
    top = (h - cell * (turned ? W : H)) / 2
    for (const [el, r] of [[ground, full], [canvas, ratio]]) {
      el.width = Math.round(w * r); el.height = Math.round(h * r)
      el.style.width = w + 'px'; el.style.height = h + 'px'
      el.getContext('2d').setTransform(r, 0, 0, r, 0, 0)
    }
    paintGround(back, map, w, h, cell, at)
    // Plants outside the map, so a wide window is not a bare field.
    const kinds = ['reeds', 'cattails', 'lily', 'boulder', 'fireflies', 'reeds']
    for (let i = 0; i < 90; i++) {
      const x = speck(i + 11) * w, y = speck(i * 5 + 3) * h, inside = x > left - cell * 0.5 && x < w - left + cell * 0.5 && y > top - cell * 0.4 && y < h - top + cell * 0.9
      if (!inside) sprite(back, kinds[i % kinds.length], x, y, WIDE[kinds[i % kinds.length]] * cell)
    }
    // Evening closes in from the edges.
    const shade = back.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.hypot(w, h) * 0.6)
    shade.addColorStop(0, '#0c142600'); shade.addColorStop(1, '#0c1426a8')
    back.fillStyle = shade
    back.fillRect(0, 0, w, h)
    // Sprites look right. Going straight up or down, a foe keeps the side it last looked to.
    faces = map.tracks.map(track => {
      const out = []
      for (let d = 0, side = 1; d <= track.length; d += 0.25) {
        const [x] = at(track.at(d)), [ax] = at(track.at(Math.min(track.length, d + 0.1)))
        if (Math.abs(ax - x) > cell * 0.05) side = Math.sign(ax - x)
        out.push(side)
      }
      return out
    })
  }
  function sprite(to, name, x, y, wide, { image = art[name], flip = 1, tilt = 0, squash = 1, alpha = 1 } = {}) {
    const h = wide * image.height / image.width
    to.save()
    to.translate(x, y)
    to.scale(flip, squash)
    if (tilt) to.rotate(tilt)
    to.globalAlpha = alpha
    to.drawImage(image, -wide / 2, -h, wide, h)
    to.restore()
    return h
  }
  const shadow = (x, y, wide) => { c.fillStyle = '#0a101855'; c.beginPath(); c.ellipse(x, y, wide / 2, wide / 5, 0, 0, TAU); c.fill() }
  const glow = (x, y, r, color) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill() }
  const label = (text, x, y, size, color, alpha = 1) => { c.globalAlpha = Math.max(0, Math.min(1, alpha)); c.font = `700 ${size}px system-ui,sans-serif`; c.textAlign = 'center'; c.lineWidth = size / 4; c.strokeStyle = '#101820d0'; c.lineJoin = 'round'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y); c.globalAlpha = 1 }

  function drawFoe(foe, alpha, now, calm) {
    const def = FOES[foe.kind], d = Math.max(0, foe.distance - foe.moved * (1 - alpha)), [x, y] = at(map.tracks[foe.lane].at(d))
    const wide = def.size * cell * 1.4, flip = faces[foe.lane][Math.floor(d / 0.25)] ?? 1
    // Each foe walks a little to one side, so a crowd does not look like one foe.
    const beside = ((foe.id * 37) % 7 - 3) * 0.035 * cell, step = calm ? 0 : Math.sin(d * 9 + foe.id)
    const px = x + beside, foot = y + 0.24 * cell + beside
    const lift = def.flies ? (0.42 + (calm ? 0 : Math.sin(now / 260 + foe.id) * 0.05)) * cell : Math.abs(step) * 0.05 * cell
    shadow(px, foot, wide * 0.8)
    const image = foe.hit > 2 ? flash[foe.kind] : foe.freeze || foe.slow ? cold[foe.kind] : art[foe.kind]
    const h = sprite(c, foe.kind, px, foot - lift, wide, { image, flip, tilt: def.flies || foe.freeze ? 0 : step * 0.05, squash: def.flies && !calm ? 0.86 + Math.abs(Math.sin(now / 70 + foe.id)) * 0.14 : 1 })
    if (foe.freeze) {
      c.fillStyle = '#bfeaff70'; c.strokeStyle = '#e9faffc0'; c.lineWidth = 1.5
      c.beginPath(); c.roundRect(px - wide * 0.55, foot - lift - h * 1.05, wide * 1.1, h * 1.1, wide * 0.14); c.fill(); c.stroke()
    }
    if (foe.hp < foe.max) {
      const w = foe.kind === 'king' ? cell * 1.5 : Math.max(20, wide * 0.8), top = foot - lift - h - 7
      c.fillStyle = '#0d1218d0'; c.fillRect(px - w / 2 - 1, top - 1, w + 2, 6)
      c.fillStyle = foe.hp > foe.max / 2 ? '#8fdc6a' : foe.hp > foe.max / 4 ? '#f0c04f' : '#f0704f'; c.fillRect(px - w / 2, top, w * foe.hp / foe.max, 4)
    }
    return [px, foot - lift - h / 2]
  }

  function drawTower(tower, run, view, now, calm) {
    const [x, y] = at(tower), level = levelOf(tower), foot = y + 0.3 * cell, high = TOWER[tower.kind] * cell, image = art[spriteOf(tower.kind, tower.level)]
    const wide = high * image.width / image.height
    shadow(x, foot - 0.04 * cell, cell * 0.8)
    if (level.fire) glow(x, y - 0.2 * cell, level.beam ? cell * 0.8 : level.range * cell, '#ffb347' + (calm ? '38' : Math.round(52 + Math.sin(now / 240) * 10).toString(16)))
    if (level.boost) { c.strokeStyle = '#ffd98a70'; c.lineWidth = 2; c.setLineDash([4, 7]); c.beginPath(); c.arc(x, y, level.range * cell, 0, TAU); c.stroke(); c.setLineDash([]) }
    if (level.slow && level.all) {
      c.lineWidth = 2
      for (let i = 0; i < 2; i++) { const k = calm ? 0.5 + i * 0.5 : (now / 2400 + i / 2) % 1; c.strokeStyle = '#8fdcff' + Math.round((1 - k) * 130 + 15).toString(16).padStart(2, '0'); c.beginPath(); c.arc(x, y, level.range * cell * k, 0, TAU); c.stroke() }
    }
    // A tower dips a little when it shoots.
    const kick = calm || level.all ? 1 : 1 - Math.max(0, tower.wait / (level.every * 30) - 0.8) * 0.3
    sprite(c, '', x, foot, wide, { image, squash: kick })
    if (tower.level === 1) for (const i of [-1, 1]) { c.fillStyle = '#ffd35c'; c.strokeStyle = '#4b3410'; c.lineWidth = 1; c.beginPath(); c.arc(x + i * 0.09 * cell, foot + 0.05 * cell, 0.055 * cell, 0, TAU); c.fill(); c.stroke() }
    if (!run.done && view.pad !== tower.pad && nextLevels(tower).some(l => TOWERS[tower.kind].levels[l].cost <= run.coins)) {
      const ty = foot - high - 0.08 * cell
      c.fillStyle = '#ffd35c'; c.strokeStyle = '#33240c'; c.lineWidth = 1.5
      c.beginPath(); c.moveTo(x, ty - 0.12 * cell); c.lineTo(x + 0.13 * cell, ty + 0.02 * cell); c.lineTo(x - 0.13 * cell, ty + 0.02 * cell); c.closePath(); c.stroke(); c.fill()
    }
  }

  function drawShot(shot, alpha) {
    const k = Math.min(1, (shot.t + alpha) / shot.time), [x, y] = at(shot), [tx, ty] = at({ x: shot.tx, y: shot.ty })
    const sy = y + 0.3 * cell - SHOT[shot.kind] * cell, ey = ty
    const px = x + (tx - x) * k, py = sy + (ey - sy) * k
    if (shot.kind === 'bow') {
      const big = shot.level === 2, long = (big ? 0.5 : 0.28) * cell, a = Math.atan2(ey - sy, tx - x)
      c.save(); c.translate(px, py); c.rotate(a)
      c.strokeStyle = '#f4e3b4'; c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(-long, 0); c.lineTo(0, 0); c.stroke()
      c.fillStyle = '#e8eef2'; c.beginPath(); c.moveTo(big ? 9 : 6, 0); c.lineTo(-2, big ? 5 : 3); c.lineTo(-2, big ? -5 : -3); c.fill()
      c.restore()
    } else if (shot.kind === 'pot') {
      const r = (shot.level === 2 ? 0.2 : 0.13) * cell, up = Math.sin(k * Math.PI) * 1.1 * cell
      shadow(tx, ty, cell * 0.5 * k)
      c.fillStyle = '#7b4a34'; c.strokeStyle = '#2f1a12'; c.lineWidth = 2; c.beginPath(); c.arc(px, py - up, r, 0, TAU); c.fill(); c.stroke()
      c.fillStyle = '#9adb5c'; c.beginPath(); c.arc(px, py - up - r * 0.35, r * 0.55, 0, TAU); c.fill()
    } else for (let i = 0; i < 5; i++) {
      const q = Math.min(1, k * (0.5 + i * 0.13))
      c.fillStyle = '#d3f3ff' + Math.round((1 - k) * 120 + 20).toString(16).padStart(2, '0')
      c.beginPath(); c.arc(x + (tx - x) * q, sy + (ey - sy) * q + Math.sin(i * 9) * 4, (0.07 + q * 0.14) * cell, 0, TAU); c.fill()
    }
  }

  const ring = (p, range, color, dash = []) => { const [x, y] = at(p); c.setLineDash(dash); c.lineWidth = 2; c.strokeStyle = color; c.beginPath(); c.arc(x, y, range * cell, 0, TAU); c.stroke(); c.setLineDash([]) }

  return {
    layout, spot: p => at(p), get cell() { return cell }, get turned() { return turned },
    // The nearest foe to a tap, or nothing.
    foeAt(run, x, y) {
      let best = null, reach = Math.max(26, cell * 0.55)
      for (const foe of run.foes) { const [fx, fy] = at(foe), d = Math.hypot(fx - x, fy - (FOES[foe.kind].flies ? cell * 0.4 : 0) - y); if (d < reach) { reach = d; best = foe } }
      return best
    },
    // Events become short effects. They never touch the rules.
    react(events, now) {
      for (const e of events) if (['fall', 'splash', 'leak', 'heal', 'rage'].includes(e.type)) effects.push({ ...e, born: now })
    },
    clear() { effects = [] },
    // view: { pad, ring, next, pulse, held }
    draw(run, view, alpha, now, calm) {
      c.clearRect(0, 0, width, height)
      if (view.pad !== null) {
        const pad = map.pads[view.pad], [x, y] = at(pad)
        if (view.ring) { c.fillStyle = '#ffe9a81f'; c.beginPath(); c.arc(x, y, view.ring * cell, 0, TAU); c.fill(); ring(pad, view.ring, '#ffe9a8d0') }
        if (view.next) ring(pad, view.next, '#9fe8a0', [7, 6])
        c.strokeStyle = '#ffd35c'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 0.47 * cell, 0.42 * cell, 0, 0, TAU); c.stroke()
      }
      const list = []
      const taken = new Set(run.towers.map(t => t.pad))
      map.pads.forEach((pad, i) => {
        if (taken.has(i)) return
        const [x, y] = at(pad), beat = view.pulse.includes(i) ? (calm ? 0.5 : 0.5 + Math.sin(now / 220) * 0.5) : 0
        c.strokeStyle = beat ? '#fff0b0' : '#2c2313b0'; c.lineWidth = 0.07 * cell
        c.beginPath(); c.moveTo(x - 0.11 * cell, y); c.lineTo(x + 0.11 * cell, y); c.moveTo(x, y - 0.11 * cell); c.lineTo(x, y + 0.11 * cell); c.stroke()
        if (beat) { c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, (0.48 + beat * 0.12) * cell, 0, TAU); c.stroke() }
      })
      for (const p of map.props) { const [x, y] = at(p); list.push([y + 0.4 * cell, () => { if (p.art !== 'lily') shadow(x, y + 0.36 * cell, WIDE[p.art] * cell * 0.7); sprite(c, p.art, x, y + 0.42 * cell, WIDE[p.art] * cell, { squash: calm || !['reeds', 'cattails', 'willow'].includes(p.art) ? 1 : 1 + Math.sin(now / 900 + x) * 0.012 }) }]) }
      for (const p of starts(map)) {
        const [x, y] = at(p), closed = map.opens && run.wave < map.opens[p.lane]
        list.push([y + 0.3 * cell, () => {
          sprite(c, 'cave', x, y + 0.5 * cell, 1.7 * cell)
          if (!closed) return
          c.lineCap = 'round'
          for (const [color, wide] of [['#2b1c10', 0.17], ['#8a6236', 0.12]]) { c.strokeStyle = color; c.lineWidth = wide * cell; c.beginPath(); c.moveTo(x - 0.35 * cell, y - 0.35 * cell); c.lineTo(x + 0.4 * cell, y + 0.3 * cell); c.moveTo(x + 0.4 * cell, y - 0.35 * cell); c.lineTo(x - 0.35 * cell, y + 0.3 * cell); c.stroke() }
          const size = Math.max(13, cell * 0.2)
          // Seven letters wide on each side, kept inside the picture.
          label('Opens at wave ' + map.opens[p.lane], Math.min(width - size * 4.2, Math.max(size * 4.2, x)), y + 0.85 * cell, size, '#ffe9c0')
        }])
      }
      const end = at(map.paths[0].at(-1))
      list.push([end[1] + 0.2 * cell, () => { glow(end[0], end[1] - 0.2 * cell, cell * 1.3, '#ffbe5c30'); sprite(c, 'village', end[0], end[1] + 0.75 * cell, 2.1 * cell) }])
      for (const tower of run.towers) list.push([at(tower)[1] + 0.3 * cell, () => drawTower(tower, run, view, now, calm)])
      const middle = new Map()
      for (const foe of run.foes) list.push([at(foe)[1] + 0.24 * cell + (FOES[foe.kind].flies ? cell : 0), () => middle.set(foe.id, drawFoe(foe, alpha, now, calm))])
      list.sort((a, b) => a[0] - b[0])
      for (const [, paint] of list) paint()
      for (const tower of run.towers) if (tower.held && middle.has(tower.held)) {
        const [x, y] = at(tower), [tx, ty] = middle.get(tower.held), sy = y + 0.3 * cell - SHOT.lamp * cell
        for (const [wide, color] of [[8 + tower.heat * 10, '#ffd98a50'], [2 + tower.heat * 5, '#fffbe6']]) { c.strokeStyle = color; c.lineWidth = wide; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, sy); c.lineTo(tx, ty); c.stroke() }
      }
      for (const shot of run.shots) drawShot(shot, alpha)
      effects = effects.filter(e => now - e.born < (e.type === 'rage' ? 2200 : 900))
      for (const e of effects) {
        const [x, y] = at(e), k = (now - e.born) / (e.type === 'rage' ? 2200 : 900), solid = v => Math.round(Math.max(0, v) * 255).toString(16).padStart(2, '0')
        if (e.type === 'splash' && k < 0.4) { c.strokeStyle = '#d8f0a0' + solid(1 - k * 2.5); c.lineWidth = 4; c.fillStyle = '#8fc85a' + solid(0.45 - k * 1.1); c.beginPath(); c.arc(x, y, e.blast * cell * Math.min(1, 0.4 + k * 3), 0, TAU); c.fill(); c.stroke() }
        if (e.type === 'fall') {
          if (k < 0.35) for (let i = 0; i < 6; i++) { c.fillStyle = '#b98ab8' + solid(0.8 - k * 2.2); c.beginPath(); c.arc(x + Math.cos(i * 1.05) * k * 1.6 * cell, y + Math.sin(i * 1.05) * k * 1.6 * cell, (0.1 - k * 0.15) * cell, 0, TAU); c.fill() }
          if (e.coins > 1) label('+' + e.coins, x, y - (0.35 + (calm ? 0.3 : k * 0.7)) * cell, Math.max(13, cell * 0.24), '#ffd35c', 1.8 - k * 1.8)
        }
        if (e.type === 'leak') label('-' + e.cost, end[0], end[1] - (0.9 + (calm ? 0.3 : k * 0.6)) * cell, Math.max(18, cell * 0.4), '#ff9a80')
        if (e.type === 'heal') { c.strokeStyle = '#8df06a' + solid(0.7 - k); c.lineWidth = 3; c.beginPath(); c.arc(x, y, (0.3 + k * 1.4) * cell, 0, TAU); c.stroke() }
        if (e.type === 'rage') label(e.phase === 1 ? 'The king calls his brood!' : 'The king is furious!', width / 2, height * 0.3, Math.max(18, Math.min(34, width / 21)), '#ffd0a0', 2.4 - k * 2.4)
      }
    },
  }
}
