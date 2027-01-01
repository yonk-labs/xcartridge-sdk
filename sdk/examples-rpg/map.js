// Draws the place the player is in and turns a tap into a tile. It reads the state and never changes it.
// The camera follows the player and the tile size depends only on the window, so opening a panel moves nothing.
import { CLASSES, FOES, FRIENDS } from './data.js'
import { PEOPLE } from './quests.js'
import { placeOf, rowsNow, thingOf } from './places.js'
import { facts, goal, here, holds, isEmpty, isOpen, jobsNow, news, openNow } from './rules.js'
import { sprite, tiles } from './art.js'

const PROP = { chest: 0, hearth: 4, door: 6, stairs: 7, seam: 8, bush: 9, board: 10, bell: 11, camp: 12, tent: 12, wheel: 13, seal: 14, boat: 15, crystal: 16, lamp: 17, cauldron: 3 }
const TALL = { bell: 1.7, lamp: 1.7, hearth: 1.5, camp: 1.6, tent: 1.8, door: 1.5, stairs: 1.25, seal: 1.4, boat: 1.6, wheel: 1.5 }
const STEP = 135 // milliseconds for one tile

export function createMap(canvas) {
  const g = canvas.getContext('2d'), dark = document.createElement('canvas'), d = dark.getContext('2d')
  let T = 48, W = 0, H = 0, s = null, place, rows, things, marks, known, still = false
  let at = { x: 0, y: 0 }, trail = [], walk = null, left = false, ground = null

  const layout = () => {
    const ratio = Math.min(2, devicePixelRatio || 1)
    W = canvas.clientWidth; H = canvas.clientHeight
    T = Math.min(W, H) < 600 ? 48 : 64
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio)
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    dark.width = Math.ceil(W / 4); dark.height = Math.ceil(H / 4)
    ground = null
  }
  let groundKey = ''
  // What stands where. Worked out once after each command, not on every frame.
  const read = next => {
    s = next
    const moved = place?.id !== s.map
    place = placeOf(s.map); known = facts(s); rows = rowsNow(place, known); things = here(s)
    const nextKey = `${place.id}:${T}:${rows.join('')}`
    if (nextKey !== groundKey) { ground = null; groundKey = nextKey }
    const fresh = news(s), steps = openNow(s), main = goal(s), jobs = jobsNow(s)
    marks = new Map(things.map(t => {
      const path = place.id + '/' + t.id
      return [t.id, main?.step.at === path ? 'goal' : steps.some(o => o.step.at === path) ? 'step' : jobs.some(q => q.by === path) ? 'job' : fresh.includes(path) ? 'new' : null]
    }))
    if (moved) { at = { x: s.x, y: s.y }; trail = []; walk = null }
    // Friends stand beside the player until there is a trail to follow: after a stair, a load, or when one has just joined.
    if (!walk && trail.length < s.party.length - 1) trail = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ x: s.x + x, y: s.y + y }))
      .filter(p => !place.walls.includes(cell(p.x, p.y)) && !things.some(t => t.x === p.x && t.y === p.y)).slice(0, 2)
    if (!walk) at = { x: s.x, y: s.y }
  }
  // On the player, but it stops near the edge of the place, with room for the buttons. A small place sits in the middle.
  const hold = (want, size, view, before, behind) => size + before + behind <= view ? (view - size + before - behind) / 2 : Math.max(view - size - behind, Math.min(before, want))
  const origin = () => ({
    x: Math.round(hold(W / 2 - (at.x + 0.5) * T, rows[0].length * T, W, T, T)),
    y: Math.round(hold(H / 2 - (at.y + 0.2) * T, rows.length * T, H, 80, W < 600 ? 150 : 80)),
  })
  const cell = (x, y) => rows[y]?.[x] ?? '#'

  // The floor, walls and water of the whole place, drawn once and then copied. Three tiles of the grid share one picture.
  const PAD = 12
  const paint = () => {
    const w = rows[0].length + PAD * 2, h = rows.length + PAD * 2, size = Math.min(T * 1.5, 72), c = document.createElement('canvas'), p = c.getContext('2d')
    c.width = w * size; c.height = h * size
    const outside = place.id === 'village'
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = i - PAD, y = j - PAD, here = cell(x, y), X = i * size, Y = j * size
      const name = here === '#' ? (outside ? 'grass' : 'wall') : here === '~' ? 'water' : here === '=' ? 'road' : here === ',' || here === 'H' ? 'grass' : place.floor
      p.drawImage(tiles[name], i % 3 * 128, j % 3 * 128, 128, 128, X, Y, size, size)
      if (here === '#') {
        // The side of a wall that faces the player is lighter than its top.
        const facing = !outside && cell(x, y + 1) !== '#'
        // Outside the village the night gets thicker, step by step.
        const far = Math.max(-x, x - rows[0].length + 1, -y, y - rows.length + 1, 0)
        p.fillStyle = outside ? `rgba(8,12,20,${Math.min(0.94, 0.3 + far * 0.16)})` : facing ? 'rgba(10,12,24,.12)' : 'rgba(8,9,18,.72)'
        p.fillRect(X, Y, size, size)
      } else if (cell(x, y - 1) === '#') {
        const shade = p.createLinearGradient(0, Y, 0, Y + size * 0.5)
        shade.addColorStop(0, 'rgba(0,0,0,.5)'); shade.addColorStop(1, 'rgba(0,0,0,0)')
        p.fillStyle = shade; p.fillRect(X, Y, size, size * 0.5)
      }
      if (here === '~') {
        p.fillStyle = 'rgba(6,20,40,.35)'; p.fillRect(X, Y, size, size)
        p.fillStyle = 'rgba(190,220,235,.35)'
        for (const [dx, dy, a, b, e, f] of [[0, -1, 0, 0, 1, 0.05], [0, 1, 0, 0.95, 1, 0.05], [-1, 0, 0, 0, 0.05, 1], [1, 0, 0.95, 0, 0.05, 1]]) if (!'~#'.includes(cell(x + dx, y + dy))) p.fillRect(X + a * size, Y + b * size, e * size, f * size)
      }
    }
    ground = c
  }

  const people = () => {
    const list = [{ x: at.x, y: at.y, art: ['cast', CLASSES[s.cls].art], hero: true, flip: left }]
    s.party.slice(1).forEach(({ id }, i) => { const p = trail[i]; if (p) list.push({ x: p.x, y: p.y, art: ['cast', FRIENDS[id].art], flip: p.left }) })
    return list
  }
  function drawThing(t, x, y, now) {
    if (t.hidden) return
    const path = place.id + '/' + t.id
    if (t.kind === 'person') return sprite(g, PEOPLE[t.who].art, x, y, T * 1.45)
    if (t.kind === 'foe') {
      // One picture for each foe, the last ones a little behind.
      return t.foes.forEach((_, i) => { const n = t.foes.length - 1 - i, kind = FOES[t.foes[n]], bob = still ? 0 : Math.sin(now / 420 + n * 2) * T * 0.02; sprite(g, kind.art, x + (n - (t.foes.length - 1) / 2) * T * 0.42, y - n * T * 0.12 + bob, T * 1.3 * kind.size) })
    }
    if (t.kind === 'drake') return sprite(g, ['drake', 0], x, y + T * 0.4, T * 2.7)
    if (t.kind === 'nest') { g.fillStyle = '#c9b48a'; g.beginPath(); g.ellipse(x, y - T * 0.14, T * 0.36, T * 0.17, 0, 0, 7); g.fill(); return sprite(g, ['items', 17], x, y - T * 0.02, T * 0.55) }
    const lit = t.lit && holds(s, t.lit, known), n = t.craft === true ? 2 : t.kind === 'chest' && isOpen(s, path) ? 1 : t.kind === 'hearth' && lit ? 5 : PROP[t.kind]
    if (lit) glow(x, y - T * 0.4, T * 1.6, now)
    sprite(g, ['props', n], x, y + (t.kind === 'stairs' ? T * 0.1 : 0), T * (TALL[t.kind] ?? 1.05), { alpha: t.gather && isEmpty(s, path) ? 0.4 : 1, lit: t.id !== 'gate' })
  }
  function glow(x, y, r, now) {
    const f = r * (still ? 1 : 1 + Math.sin(now / 170) * 0.03), k = g.createRadialGradient(x, y, 0, x, y, f)
    k.addColorStop(0, 'rgba(255,190,90,.45)'); k.addColorStop(1, 'rgba(255,150,40,0)')
    g.fillStyle = k; g.fillRect(x - f, y - f, f * 2, f * 2)
  }
  const COLOR = { goal: ['#ffd04f', '!'], step: ['#ffe9b0', '!'], job: ['#8fd0ff', '?'], new: ['#9bea8c', 'new'] }
  function mark(kind, x, y, now) {
    const [color, text] = COLOR[kind], up = still ? 0 : Math.abs(Math.sin(now / 380)) * 4, wide = text.length > 1 ? 34 : 22
    g.fillStyle = '#16181f'; g.strokeStyle = color; g.lineWidth = 2
    g.beginPath(); g.roundRect(x - wide / 2, y - up - 22, wide, 22, 7); g.fill(); g.stroke()
    g.fillStyle = color; g.font = `bold ${text.length > 1 ? 13 : 16}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillText(text, x, y - up - 6)
  }

  // Where the player is between two tiles.
  function move(now) {
    if (!walk) return
    const n = Math.min(walk.path.length, (now - walk.start) / walk.step), i = Math.floor(n), k = n - i
    while (walk.done < i) { trail.unshift({ ...walk.from, left }); trail.length = Math.min(trail.length, 2); walk.from = walk.path[walk.done++] }
    const to = walk.path[i]
    if (!to) { at = { ...walk.from }; const { end } = walk; walk = null; return end(true) }
    if (to.x !== walk.from.x) left = to.x < walk.from.x
    at = { x: walk.from.x + (to.x - walk.from.x) * k, y: walk.from.y + (to.y - walk.from.y) * k }
  }

  function draw(now) {
    if (!s || s.phase === 'new' || !W) return
    move(now)
    if (!s) return
    if (!ground) paint()
    const o = origin(), px = x => o.x + (x + 0.5) * T, py = y => o.y + (y + 0.95) * T, size = ground.width / (rows[0].length + PAD * 2)
    g.fillStyle = '#0b0d14'; g.fillRect(0, 0, W, H)
    g.drawImage(ground, 0, 0, ground.width, ground.height, o.x - PAD * T, o.y - PAD * T, ground.width / size * T, ground.height / size * T)
    const list = [
      ...(place.houses ?? []).map(h => ({ y: h.y, draw: () => { const lit = h.lit && holds(s, h.lit, known); if (lit) glow(px(h.x + 1), py(h.y) - T, T * 2.4, now); sprite(g, ['houses', h.art], px(h.x + 1), py(h.y) + T * 0.05, T * 3.1, { lit: !h.lit || lit }) } })),
      ...(place.lamps ?? []).map(l => ({ y: l.y, draw: () => { const lit = holds(s, l.lit, known); if (lit) glow(px(l.x), py(l.y) - T * 1.2, T * 1.5, now); sprite(g, ['props', 17], px(l.x), py(l.y), T * 1.7, { lit }) } })),
      ...things.map(t => ({ y: t.y - (t.kind === 'stairs' ? 0.9 : 0), draw: () => drawThing(t, px(t.x), py(t.y), now) })),
      ...people().map(p => ({ y: p.y + 0.01, draw: () => {
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(px(p.x), py(p.y), T * 0.3, T * 0.1, 0, 0, 7); g.fill()
        sprite(g, p.art, px(p.x), py(p.y) - (walk && !still ? Math.abs(Math.sin(now / 75 + p.x)) * T * 0.06 : 0), T * 1.45, { flip: p.flip })
      } })),
    ].sort((a, b) => a.y - b.y)
    for (const x of list) x.draw()
    // Darkness, with holes where there is light. The village is only a little dim until its hearths burn.
    const warm = place.warm ? holds(s, place.warm, known) : holds(s, { flag: 'quest:forge' }, known), light = Math.min(1, place.light + (warm ? 0.3 : 0))
    d.globalCompositeOperation = 'source-over'
    d.clearRect(0, 0, dark.width, dark.height)
    d.fillStyle = `rgba(7,9,22,${1 - light})`; d.fillRect(0, 0, dark.width, dark.height)
    d.globalCompositeOperation = 'destination-out'
    const hole = (x, y, r) => { const k = d.createRadialGradient(x / 4, y / 4, 0, x / 4, y / 4, r / 4); k.addColorStop(0, 'rgba(0,0,0,1)'); k.addColorStop(0.45, 'rgba(0,0,0,.8)'); k.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = k; d.fillRect(0, 0, dark.width, dark.height) }
    hole(px(at.x), py(at.y) - T * 0.5, T * 4.6)
    for (const t of things) if ((t.lit && holds(s, t.lit, known)) || t.kind === 'camp') hole(px(t.x), py(t.y) - T * 0.4, T * 4)
    g.imageSmoothingEnabled = true
    g.drawImage(dark, 0, 0, W, H)
    if (warm) { g.fillStyle = 'rgba(255,150,50,.07)'; g.fillRect(0, 0, W, H) }
    for (const t of things) if (marks.get(t.id)) mark(marks.get(t.id), px(t.x), py(t.y) - T * (t.kind === 'person' ? 1.5 : t.kind === 'foe' ? 1.35 * Math.max(...t.foes.map(k => FOES[k].size)) : t.kind === 'drake' ? 2.7 : TALL[t.kind] ?? 1.05), now)
  }

  return {
    layout, draw, read,
    still(value) { still = value },
    get busy() { return !!walk },
    /** Walks along a path that the rules already took. The promise says whether it got to the end. */
    go(path, from) {
      walk?.end(false)
      const startAt = from ? { x: from.x, y: from.y } : { ...at, x: Math.round(at.x), y: Math.round(at.y) }
      at = { ...startAt }
      return new Promise(end => { walk = { path, from: startAt, start: performance.now(), step: STEP * Math.min(1, 14 / path.length), done: 0, end } })
    },
    cut() { if (walk) { const { end } = walk; walk = null; at = { x: s.x, y: s.y }; end(false) } },
    /** The tile under a point, and the thing whose picture is there. */
    pick(x, y) {
      const o = origin(), c = { x: Math.floor((x - o.x) / T), y: Math.floor((y - o.y) / T) }
      const on = t => t.x === c.x && t.y === c.y, above = t => t.x === c.x && t.y === c.y + 1 && t.kind !== 'stairs'
      return { ...c, thing: things.find(on) ?? things.find(above) ?? null }
    },
    /** Where a thing is on the screen. */
    where(id) { const t = thingOf(s.map + '/' + id), o = origin(); return { x: o.x + (t.x + 0.5) * T, y: o.y + (t.y + 0.6) * T } },
  }
}
