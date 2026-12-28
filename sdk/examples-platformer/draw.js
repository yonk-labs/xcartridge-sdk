// Paints one frame. It reads the run and never changes it.
import { MAPS, LEVELS, TILE, DECK, tileAt, foeAt, balloonAt } from './rules.js'

const NAMES = ['idle', 'run1', 'run2', 'jump', 'fall', 'cheer', 'crow1', 'crow2', 'cloud', 'hedgehog', 'balloon', 'thorns',
  'mailbox', 'post', 'postlit', 'stamp', 'mushroom', 'morning', 'dusk', 'night']
export const art = {}
export const loadArt = () => Promise.all(NAMES.map(name => new Promise((done, fail) => {
  const image = art[name] = new Image()
  image.onload = done
  image.onerror = () => fail(Error('Missing picture ' + name))
  image.src = './art/' + name + '.webp'
}))).then(() => {
  // Dark thorns vanish at night, so they get a red glow of the same shape.
  const glow = art.glow = document.createElement('canvas'), c = glow.getContext('2d')
  glow.width = art.thorns.width; glow.height = art.thorns.height
  c.drawImage(art.thorns, 0, 0)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = '#ff6a55'
  c.fillRect(0, 0, glow.width, glow.height)
})

const LOOKS = {
  morning: { grass: '#63b36b', tip: '#a5dc7f', soil: '#8b6a58', deep: '#6d5150', line: '#22364f' },
  dusk: { grass: '#c98a3f', tip: '#f4c566', soil: '#7d4b52', deep: '#5e3850', line: '#33233f' },
  night: { grass: '#3f6d7c', tip: '#7fb2ae', soil: '#3a3f63', deep: '#2a2c4c', line: '#11152c' },
}
const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }

export function painter(canvas) {
  const ctx = canvas.getContext('2d')
  let bits = [], squash = 0, step = 0
  const view = { w: 0, h: 0, scale: 1, x: 0, y: 0 }

  /** `below` is screen height kept for the thumb buttons. */
  function resize(ratio, below) {
    const w = innerWidth, h = innerHeight
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio)
    // A tile is a whole number of device pixels, or thin seams show between tiles.
    const scale = Math.floor(Math.max(1.05, Math.min(w / 270, (h - below) / 290)) * ratio * TILE) / TILE / ratio
    Object.assign(view, { w: w / scale, h: h / scale, scale, ratio, below: below / scale })
  }

  // Fit a picture by height with its bottom middle at x, y.
  function sprite(image, x, y, height, { flip = false, sx = 1, sy = 1, turn = 0, alpha = 1 } = {}) {
    const width = height * image.width / image.height
    ctx.save()
    ctx.translate(x, y)
    if (turn) ctx.rotate(turn)
    ctx.scale((flip ? -1 : 1) * sx, sy)
    ctx.globalAlpha = alpha
    ctx.drawImage(image, -width / 2, -height, width, height)
    ctx.restore()
  }

  function backdrop(sky, along) {
    const image = art[sky], size = Math.max(view.h / image.height, view.w * 1.25 / image.width)
    ctx.drawImage(image, -(image.width * size - view.w) * along, (view.h - image.height * size) / 2, image.width * size, image.height * size)
  }

  function ground(run, look) {
    const map = MAPS[run.level], x0 = Math.floor(view.x / TILE) - 1, x1 = x0 + Math.ceil(view.w / TILE) + 2
    const y0 = Math.max(0, Math.floor(view.y / TILE)), solid = (c, r) => c >= 0 && c < map.width && map.at(c, r) === '#'
    for (let r = y0; r < map.height; r++) for (let c = Math.max(0, x0); c <= Math.min(map.width - 1, x1); c++) {
      const mark = map.at(c, r), x = c * TILE, y = r * TILE
      if (mark === '#') {
        const tall = r === map.height - 1 ? Math.max(TILE, view.y + view.h - y) : TILE
        ctx.fillStyle = look.soil
        ctx.fillRect(x, y, TILE + 0.5, tall + 0.5)
        ctx.fillStyle = look.deep
        const n = noise(c, r)
        ctx.beginPath(); ctx.ellipse(x + 4 + n * 12, y + 6 + noise(r, c) * 9, 2 + n * 3, 1.6 + n * 1.6, n, 0, 7); ctx.fill()
        ctx.fillStyle = look.line
        if (!solid(c - 1, r) && c) ctx.fillRect(x, y, 2, tall)
        if (!solid(c + 1, r) && c < map.width - 1) ctx.fillRect(x + TILE - 2, y, 2, tall)
        if (r < map.height - 1 && !solid(c, r + 1)) ctx.fillRect(x, y + TILE - 2, TILE + 0.5, 2)
        if (r && !solid(c, r - 1)) {
          const left = solid(c - 1, r) ? 0 : 2, right = solid(c + 1, r) ? 0 : 2
          ctx.fillStyle = look.line; ctx.fillRect(x - left, y - 1.5, TILE + left + right + 0.5, 9)
          ctx.fillStyle = look.grass; ctx.fillRect(x - left + (left && 1.5), y, TILE + 0.5 + (left || right ? 0.5 : 0), 6)
          ctx.fillStyle = look.tip; ctx.fillRect(x, y, TILE + 0.5, 2)
          ctx.fillStyle = look.grass
          for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 3.5 + i * 6.6, y + 6, 2.6 + noise(c + i, r) * 1.6, 0, Math.PI); ctx.fill() }
        }
      } else if (mark === '=') {
        ctx.fillStyle = look.line; ctx.fillRect(x - 0.5, y - 1, TILE + 1, 8)
        ctx.fillStyle = '#c98b52'; ctx.fillRect(x + 1, y, TILE - 2, 5.5)
        ctx.fillStyle = '#e7b877'; ctx.fillRect(x + 1, y, TILE - 2, 1.8)
      } else if (mark === '~') {
        const since = run.t - (run.puffs[r * map.width + c] ?? -999), gone = tileAt(run, c, r) === 'empty'
        ctx.globalAlpha = gone ? 0.13 : since < 30 ? 1 - since / 45 : 1
        const shake = !gone && since < 30 ? Math.sin(run.t * 1.4) : 0
        ctx.fillStyle = look.line; blob(x + shake, y, 1.4)
        ctx.fillStyle = '#fffaf0'; blob(x + shake, y, 0)
        ctx.globalAlpha = 1
      } else if (mark === '^') {
        for (const [dx, dy] of [[-1.2, 0], [1.2, 0], [0, -1.4]]) sprite(art.glow, x + 10 + dx, y + TILE + 2 + dy, 14)
        sprite(art.thorns, x + 10, y + TILE + 2, 14)
      } else if (mark === 'w') {
        ctx.strokeStyle = 'rgb(255 255 255 / .55)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'
        for (let i = 0; i < 2; i++) {
          const rise = (run.t * 2.4 + noise(c, i) * 60 + i * 20) % 40, sx = x + 4 + noise(c, i + 5) * 12, sy = y + TILE - rise / 2
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + 3, sy - 5, sx, sy - 10); ctx.stroke()
        }
      }
    }
  }
  function blob(x, y, grow) {
    ctx.beginPath()
    for (const [bx, by, r] of [[4, 5, 5], [11, 4, 5.5], [17, 5, 4.5], [10, 8, 5]]) { ctx.moveTo(x + bx + r + grow, y + by); ctx.arc(x + bx, y + by, r + grow, 0, 7) }
    ctx.fill()
  }

  function puffOf(x, y, count, color, speed = 1, size = 2.4) {
    for (let i = 0; i < count; i++) {
      const a = i / count * 6.28 + 0.4
      bits.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed * 0.7 - 0.4, life: 1, color, size })
    }
  }

  return {
    view, resize,
    /** Cosmetic only: dust, sparkles and squash for things that just happened. */
    react(run, calm) {
      const b = run.me.body, x = b.x + 6, y = b.y + 18
      for (const e of run.events) {
        if (e === 'land') squash = 1
        if (e === 'jump' || e === 'spring') squash = -1
        if (calm) continue
        if (e === 'land' || e === 'jump') puffOf(x, y, 5, 'rgb(255 250 235 / .8)', 0.8)
        if (e === 'pickup' || e === 'light') puffOf(x, y - 12, 10, '#ffd257', 1.8, 2)
        if (e === 'stomp') puffOf(x, y, 9, '#31476b', 1.6)
        if (e === 'die') puffOf(x, y - 9, 14, '#fff4dc', 2, 3)
      }
    },
    clear() { bits = []; squash = 0 },
    /** Point the camera at the player. `snap` skips the glide. */
    follow(run, x, y, dt, snap) {
      const map = MAPS[run.level], glide = snap ? 1 : 1 - Math.exp(-dt * 5)
      const high = view.h - view.below, side = Math.max(0, map.width * TILE - view.w), deep = map.height * TILE - high
      const tx = side ? Math.min(side, Math.max(0, x + 6 - view.w * 0.42 + run.me.body.face * view.w * 0.06)) : (map.width * TILE - view.w) / 2
      const ty = deep > 0 ? Math.min(deep, Math.max(0, y - high * 0.55)) : deep
      view.x += (tx - view.x) * glide
      view.y += (ty - view.y) * glide
    },
    /** `t` is the run's tick with the fraction of the next one, x and y the player in between. */
    scene(run, t, x, y, now, calm) {
      const map = MAPS[run.level], level = LEVELS[run.level], look = LOOKS[level.sky]
      const px = view.scale * view.ratio
      ctx.setTransform(px, 0, 0, px, 0, 0)
      backdrop(level.sky, Math.min(1, Math.max(0, view.x / Math.max(1, map.width * TILE - view.w))))
      // Whole device pixels, so tiles never show seams.
      ctx.translate(-Math.round(view.x * px) / px, -Math.round(view.y * px) / px)
      ground(run, look)

      const exit = map.exit
      sprite(art.mailbox, exit.col * TILE + 12, (exit.row + 1) * TILE + 1, 38)
      map.posts.forEach((p, i) => sprite(i <= run.post ? art.postlit : art.post, p.col * TILE + 10, (p.row + 1) * TILE + 1, 40))
      for (const s of map.springs) sprite(art.mushroom, s.col * TILE + 10, (s.row + 1) * TILE + 1, 22)
      map.stamps.forEach((s, i) => {
        if (!run.me.collected.includes(i)) sprite(art.stamp, s.col * TILE + 10, s.row * TILE + 19 + (calm ? 0 : Math.sin(now / 300 + i) * 1.5), 18)
      })
      for (const b of level.balloons ?? []) {
        const at = balloonAt(b, t), height = DECK * art.balloon.height / art.balloon.width
        ctx.drawImage(art.balloon, at.x - 1, at.y - 2, DECK + 2, height)
      }
      map.foes.forEach((foe, i) => {
        if (run.gone.includes(i)) return
        const f = foeAt(foe, t), mid = f.x + f.w / 2, foot = f.y + f.h
        if (foe.kind === 'hedgehog') return sprite(art.hedgehog, mid, foot + 1, 19 + (Math.floor(t / 10) % 2), { flip: f.face > 0 })
        if (foe.kind === 'crow') return sprite(art[Math.floor(t / 9) % 2 ? 'crow1' : 'crow2'], mid, foot + 3, 21, { flip: f.face > 0 })
        const tremble = f.state === 'warn' && !calm ? Math.sin(t) * 1.4 : 0
        if (f.state === 'strike') {
          ctx.strokeStyle = '#fff6b0'; ctx.lineWidth = 5; ctx.lineJoin = 'miter'
          ctx.beginPath(); ctx.moveTo(mid, foot - 4)
          for (let py = foot + 10, n = 0; py < foe.floor * TILE; py += 14, n++) ctx.lineTo(mid + (n % 2 ? -5 : 5), py)
          ctx.lineTo(mid, foe.floor * TILE); ctx.stroke()
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke()
        } else if (f.state === 'warn') {
          // Shows where it will land before it does.
          ctx.fillStyle = 'rgb(255 236 130 / ' + (Math.floor(t / 6) % 2 ? 0.3 : 0.16) + ')'
          ctx.fillRect(foe.col * TILE + 3, foot - 6, 14, foe.floor * TILE - foot + 6)
        }
        sprite(art.cloud, mid + tremble, foot + 2, 34)
      })

      const b = run.me.body
      if (!run.wait) {
        squash *= 0.86
        const moving = Math.abs(b.vx) > 0.3
        if (moving && b.grounded) step += Math.abs(b.vx)
        const pose = run.done ? 'cheer' : !b.grounded ? (b.vy < 0.5 ? 'jump' : 'fall') : moving ? (Math.floor(step / 13) % 2 ? 'run1' : 'run2') : 'idle'
        const breathe = pose === 'idle' && !calm ? Math.sin(now / 420) * 0.015 : 0
        sprite(art[pose], x + 6 - b.face * 2, y + 19, 31, { flip: b.face < 0, sx: 1 + squash * 0.16, sy: 1 - squash * 0.16 + breathe })
      }
      bits = bits.filter(p => (p.life -= 0.035) > 0)
      for (const p of bits) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.05
        ctx.globalAlpha = p.life; ctx.fillStyle = p.color
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life + 0.4, 0, 7); ctx.fill()
      }
      ctx.globalAlpha = 1
    },
    /** The title picture: the postie on a balloon in front of the morning islands. */
    cover(now, calm) {
      const px = view.scale * view.ratio, bob = calm ? 0 : Math.sin(now / 900) * 5
      ctx.setTransform(px, 0, 0, px, 0, 0)
      backdrop('morning', calm ? 0.4 : 0.4 + Math.sin(now / 9000) * 0.3)
      const tall = view.h > view.w, x = view.w * (tall ? 0.5 : 0.17), y = view.h * (tall ? 0.8 : 0.62) + bob, width = 92
      ctx.drawImage(art.balloon, x - width / 2, y, width, width * art.balloon.height / art.balloon.width)
      sprite(art.cheer, x, y + 5, 58)
    },
  }
}
