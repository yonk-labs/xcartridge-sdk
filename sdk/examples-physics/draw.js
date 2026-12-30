// Paints the farm on a canvas. It reads what the rules show and changes nothing in them.
import { GRAVITY, HZ, KINDS, bird, launch } from './rules.js'

const NAMES = ['crate', 'plank', 'post', 'beam', 'stone', 'bale', 'keg', 'crow', 'king', 'fly', 'pumpkin', 'melon', 'slice', 'arm', 'frame', 'scarecrow', 'farm'], art = {}
export const loadArt = () => Promise.all(NAMES.map(async n => { const img = new Image(); img.src = `./art/${n}.svg`; await img.decode(); art[n] = img }))

const DUST = { crate: ['#c98645', '#8a4f22'], plank: ['#d99a57', '#a8652e'], post: ['#c98645', '#8a4f22'], beam: ['#b0703a', '#7c4720'], keg: ['#b3372c', '#ffd34d'], crow: ['#3c4470', '#2b3158'], king: ['#4a3a78', '#ffd34d'], pumpkin: ['#f08a24', '#ffc27a'], melon: ['#5fae4b', '#ef4a52'], slice: ['#ef4a52', '#3f8f3c'] }
const ink = '#33203a'

/** A drag on the screen as an aim, or null while it is too short to mean one. `full` is the length of a full pull.
 *  Pulling back and pushing forward along the same line give the same shot. A drag that is too steep or too flat stays at the nearest end. */
export const aimOf = (dx, dy, full) => {
  const far = Math.sqrt(dx * dx + dy * dy), turn = Math.atan2(dy, dx) * 1800 / Math.PI, within = (n, high) => Math.round(Math.max(0, Math.min(high, n)))
  return far > 24 ? { angle: within((turn + 475 + 3600) % 1800 - 475, 850), power: within((far - 24) / full * 1000, 1000) } : null
}
/** The dots of the aiming line: the true path of the shot, for its first `ticks`. */
export function path(angle, power, ticks, every = 4) {
  const p = launch(angle, power), dots = []
  for (let t = 1; t <= ticks; t++) { p.vy -= GRAVITY / HZ; p.x += p.vx / HZ; p.y += p.vy / HZ; if (t % every === 0) dots.push({ x: p.x, y: p.y }) }
  return dots
}

export function painter(canvas) {
  const pen = canvas.getContext('2d')
  let wide = 1, tall = 1, scale = 1, left = 0, ground = 0, seen = null, bits = [], birds = [], shake = 0, last = 0, fired = -9, trail = [], trailOf = null, landed = false
  const X = x => left + x * scale, Y = y => ground - y * scale
  const put = (img, x, y, w, h, a = 0, flip = 1) => { pen.save(); pen.translate(X(x), Y(y)); pen.rotate(-a); pen.scale(flip, 1); pen.drawImage(img, -w * scale / 2, -h * scale / 2, w * scale, h * scale); pen.restore() }
  const burst = (x, y, colors, n, push, size = 0.16) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = push * (0.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + push * 0.5, a, spin: Math.random() * 12 - 6, life: 0.5 + Math.random() * 0.6, size: size * (0.5 + Math.random()), color: colors[i % colors.length] }) } }
  const happened = {
    fire: () => { fired = last; trail = []; landed = false }, hit: n => { landed = true; if (n.n > 9) shake = Math.max(shake, Math.min(0.3, n.n / 90)); burst(n.x, n.y, ['#e8d2a4'], Math.min(7, n.n / 3), 1.6, 0.12) },
    break: n => burst(n.x, n.y, DUST[n.k] ?? ['#9aa0b5'], 14, 4.5, 0.26), burst: n => burst(n.x, n.y, DUST.melon, 12, 4), puff: n => burst(n.x, n.y, DUST[n.k], 16, 3, 0.2),
    boom: n => { shake = 0.6; burst(n.x, n.y, ['#ffd34d', '#ff8a2e', '#fff3c4'], 34, 9, 0.4); burst(n.x, n.y, ['#5b4a5e', '#8d7b86'], 18, 4, 0.7) },
    shoo: n => { burst(n.x, n.y, DUST[n.k], 9, 3); birds.push({ x: n.x, y: n.y, k: n.k, t: 0, way: n.x > 11 ? 1 : -1 }) },
  }
  return {
    /** Fits the farm to the window. The grass sits higher on a tall screen, so a thumb has room below. */
    resize(ratio) {
      wide = innerWidth; tall = innerHeight; canvas.width = Math.round(wide * ratio); canvas.height = Math.round(tall * ratio); pen.setTransform(ratio, 0, 0, ratio, 0, 0)
      scale = Math.min(wide / 21.4, tall / 10.4); left = (wide - 21.4 * scale) / 2 + 0.7 * scale; ground = tall > wide ? tall * 0.6 : tall - 1.5 * scale
    },
    /** Meters for a distance on the screen. */
    meters: pixels => pixels / scale,
    scene(s, before, alpha, aim, now, still) {
      const dt = Math.min(0.05, now / 1000 - last), t = last = now / 1000
      seen ??= s.told
      for (const n of s.news) if (n.id > seen) { seen = n.id; happened[n.type]?.(n) }
      shake = Math.max(0, shake - dt * 1.4)
      pen.save()
      if (shake && !still) pen.translate(Math.sin(t * 90) * shake * scale * 0.4, Math.cos(t * 77) * shake * scale * 0.3)

      // The farm picture has 100 pixels for a meter and its grass at 800. Beyond its ends it is mirrored, without the outermost pixels, which are half see-through.
      const fw = 22 * scale, fh = 11 * scale, top = ground - 8 * scale
      pen.fillStyle = '#5b6fb5'; pen.fillRect(-20, -20, wide + 40, tall + 40)
      if (top > 0) { const sky = pen.createLinearGradient(0, 0, 0, top); sky.addColorStop(0, '#39437f'); sky.addColorStop(1, '#5b6fb5'); pen.fillStyle = sky; pen.fillRect(-20, -20, wide + 40, top + 21) }
      pen.fillStyle = '#8a5a34'; pen.fillRect(-20, top + fh - 2, wide + 40, tall)
      for (let i = -Math.ceil(left / fw) - 1; i <= Math.ceil(wide / fw); i++) { pen.save(); pen.translate(left + i * fw, top); if (i % 2) { pen.translate(fw, 0); pen.scale(-1, 1) } pen.drawImage(art.farm, 2, 0, 2196, 1100, -1, 0, fw + 2, fh); pen.restore() }

      // The catapult. Its arm bends back while you aim and swings when it fires.
      const swing = Math.min(1, (t - fired) * 7), pull = aim ? 0.5 + aim.power / 1000 * 0.6 : 0.5, lean = s.shot || t - fired < 0.6 ? pull + (2.35 - pull) * swing : pull
      put(art.scarecrow, 0.7, 1.75 + (still ? 0 : Math.sin(t * 2) * 0.03), 2.1, 3.45)
      const load = s.left?.[0], hub = { x: 2.3, y: 1.62 }, tip = { x: hub.x - Math.cos(lean) * 2.1, y: hub.y + Math.sin(lean) * 2.1 }
      pen.save(); pen.translate(X(hub.x), Y(hub.y)); pen.rotate(Math.PI + lean); pen.drawImage(art.arm, -0.75 * scale, -0.26 * scale, 3.1 * scale, 0.52 * scale); pen.restore()
      if (load && !s.shot && !s.end) put(art[load === 'm' ? 'melon' : 'pumpkin'], tip.x, tip.y + 0.35, 0.9, 0.9)
      put(art.frame, hub.x, 0.92, 2.6, 1.9)

      // Where the last shot went, to aim the next one from.
      if (s.shot) {
        const o = s.things.find(o => o.k === 'pumpkin' || o.k === 'melon')
        if (o && !landed && s.shot.t - (trail.at(-1)?.t ?? -9) >= 5) trail.push({ t: s.shot.t, x: o.x, y: o.y })
        trailOf = s.level
      } else if (s.left && !s.end && trailOf === s.level) { pen.globalAlpha = 0.5; pen.fillStyle = '#ffd9a0'; for (const d of trail) { pen.beginPath(); pen.arc(X(d.x), Y(d.y), Math.max(1.5, scale * 0.06), 0, 7); pen.fill() } pen.globalAlpha = 1 }
      if (aim) {
        // The pull itself: from where it started to the finger. The shot goes the other way along this line.
        if (aim.grip) { const { x, y, toX, toY } = aim.grip; pen.lineCap = 'round'; for (const [color, width] of [[ink, 9], ['#ffe9c4', 5]]) { pen.strokeStyle = color; pen.lineWidth = width; pen.beginPath(); pen.arc(x, y, 9, 0, 7); pen.moveTo(x, y); pen.lineTo(toX, toY); pen.stroke() } }
        const dots = path(aim.angle, aim.power, 56)
        dots.forEach((d, i) => { pen.globalAlpha = 1 - i / dots.length * 0.75; pen.fillStyle = '#fff'; pen.strokeStyle = ink; pen.lineWidth = 2; pen.beginPath(); pen.arc(X(d.x), Y(d.y), Math.max(2.5, scale * 0.11), 0, 7); pen.fill(); pen.stroke() })
        pen.globalAlpha = 1
      }

      const same = before?.things.length === s.things?.length && before.level === s.level
      s.things?.forEach((o, i) => {
        const was = same && before.things[i].k === o.k ? before.things[i] : o, x = was.x + (o.x - was.x) * alpha, y = was.y + (o.y - was.y) * alpha, a = was.a + (o.a - was.a) * alpha, { w, h, r, tough } = KINDS[o.k]
        if (bird(o.k)) { // Crows look at what comes, and hop now and then.
          const size = r * 2.75, hop = still || s.shot ? 0 : Math.max(0, Math.sin(t * 2 + i * 2.1) - 0.93) * 2.2
          put(art[o.k], x, y + hop + r * 0.12, size, size, a)
        } else put(art[o.k], x, y, w ?? r * 2.1, h ?? r * 2.1, a)
        if (!bird(o.k) && tough && o.hurt > tough * 0.45) { pen.save(); pen.translate(X(x), Y(y)); pen.rotate(-a); pen.strokeStyle = ink; pen.lineWidth = Math.max(1.5, scale * 0.05); pen.beginPath(); const u = scale * w / 2, v = scale * h / 2; pen.moveTo(-u * 0.2, -v); pen.lineTo(u * 0.1, -v * 0.3); pen.lineTo(-u * 0.15, v * 0.2); pen.lineTo(u * 0.15, v); pen.stroke(); pen.restore() }
      })

      birds = birds.filter(b => b.t < 2.2)
      for (const b of birds) { b.t += dt; b.x += b.way * (2 + b.t * 5) * dt; b.y += (3.4 + Math.sin(b.t * 20)) * dt; const size = b.k === 'king' ? 2 : 1.35; put(art.fly, b.x, b.y, size, size * 0.75 * (0.8 + 0.3 * Math.sin(b.t * 26)), 0, -b.way) }
      bits = bits.filter(b => (b.life -= dt) > 0)
      for (const b of bits) { b.vy -= 12 * dt; b.x += b.vx * dt; b.y = Math.max(0.05, b.y + b.vy * dt); b.a += b.spin * dt; pen.save(); pen.globalAlpha = Math.min(1, b.life * 3); pen.translate(X(b.x), Y(b.y)); pen.rotate(b.a); pen.fillStyle = b.color; const z = b.size * scale; pen.fillRect(-z / 2, -z / 3, z, z * 0.66); pen.restore() }
      pen.restore()
    },
  }
}
