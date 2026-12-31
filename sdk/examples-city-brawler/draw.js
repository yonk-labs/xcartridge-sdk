// The picture: an alley from the side, with the houses on the near side left out. It reads the rules and never changes them.
// The place and the sparks come from `places-view`, the fighters and their moves from `people`. Crowns, lids and words are built here.
import { people as library, places, placesview } from './sdk.js'
import { STYLES } from './data.js'
import * as THREE from './three.js'
import { ALLEYS, FOES, S, WEAPONS, alleyOf, groundOf, kings, placeOf } from './rules.js'

const HALF = Math.PI / 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
/** Who everybody is: somebody of the people library, what is in their hand, and what they wear on their head. */
const CAST = {
  dee: { who: { ready: 'scout', quality: 'lead' } },
  punk: { some: ['nineties-street-thug', 'nineties-grunge-kid', 'fifties-greaser', 'modern-hooded-thug'] },
  blade: { who: { ready: 'crimson-renegade', weapon: 'knife' } },
  bottler: { who: { look: 'nineties-skater', weapon: 'bottle' } },
  lid: { who: { look: 'modern-builder', weapon: 'lid' } },
  bruiser: { who: { ready: 'dockyard-bruiser' } },
  knuckles: { who: { ready: 'patch-rider' }, crown: 1 },
  ace: { who: { ready: 'viper', weapon: 'knife' }, crown: 1 },
  deuce: { who: { ready: 'leather-guardian', weapon: 'bottle' }, crown: 1 },
  moose: { who: { look: 'seventies-biker' }, crown: 1, antlers: true },
  lady: { who: { ready: 'roxy', weapon: 'gold-lid' }, crown: 1 },
  king: { who: { ready: 'old-boss', weapon: 'cane', quality: 'lead' }, crown: 1.4 },
}
/** The move of each blow and how far through it the blow lands. What shows before that is the warning. */
const ACTS = {
  jab: ['other-punch', 0.3], cross: ['punch', 0.3], upper: ['cast-burst', 0.19], kick: ['kick', 0.3], round: ['kick-round', 0.33], flykick: ['kick-spin', 0.33], spin: ['kick-spin', 0.33],
  swing: ['sword-swing', 0.55], slam: ['overhead', 0.45], lunge: ['dagger-stab', 0.35], bash: ['punch', 0.3], barge: ['punch', 0.05],
}
const MOVES = [...new Set(Object.values(ACTS).map(a => a[0])), 'other-hit', 'knockback', 'get-up', 'jump', 'jump-running', 'cast-hold', 'cast-blast', 'zombie-idle', 'guard', 'axe-swing']
const LIGHT = { day: 1, sunset: 1.1, night: 3.3 }
const WORDS = ['POW', 'BAM', 'KRAK', 'WHAM', 'THUD', 'BONK']

export async function painter(host, look, quality) {
  // The near side: every house in front of the way. Without them the camera can stand in the next street.
  const belts = new Map(), beltFor = region => { const key = region.town; if (!belts.has(key)) { belts.clear(); belts.set(key, places.beltOf(region)) } return belts.get(key) }
  const near = (house, region) => { const belt = beltFor(region), c = belt[clamp(Math.round(house.x + house.w / 2), 0, belt.length - 1)]; return house.y + house.h / 2 > (c.top + c.end) / 2 }
  const [view, goods] = await Promise.all([
    placesview.createPlaceView(host, { THREE, GLTFLoader: THREE.GLTFLoader, quality, light: 'day', style: STYLES[look][1], open: near }),
    fetch('./art/models/goods.json').then(r => r.json()),
  ])
  const { renderer, camera, actors, scene } = view

  // ---- Things made of a few flat shapes ----
  const paint = new THREE.Color()
  function solid(parts) {
    const at = [], tones = []
    for (const [colour, points] of parts) { paint.set(colour); for (let i = 0; i < points.length; i += 3) { at.push(points[i], points[i + 1], points[i + 2]); tones.push(paint.r, paint.g, paint.b) } }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
    g.computeVertexNormals()
    return g
  }
  const pointsOf = g => [...(g.index ? g.toNonIndexed() : g).attributes.position.array]
  const box = (w, h, d, x = 0, y = 0, z = 0, turn = 0) => pointsOf(new THREE.BoxGeometry(w, h, d).rotateZ(turn).translate(x, y, z)), rod = (r, long, x = 0, y = 0, z = 0, top = r, sides = 14) => pointsOf(new THREE.CylinderGeometry(top, r, long, sides).translate(x, y, z)), ball = (r, x = 0, y = 0, z = 0) => pointsOf(new THREE.SphereGeometry(r, 12, 9).translate(x, y, z))
  // Crowns keep their colour in the dark, so that a King can be told from anybody.
  const paper = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })
  /** A paper crown for a head of radius 1: a band with points, open at the top. */
  const crownOf = (size, antlers) => {
    const out = [], n = 7
    for (let i = 0; i < n; i++) for (const side of [1, 0.97]) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2, p = (t, y, k = 1) => [Math.sin(t) * side * k, y + 0.14, Math.cos(t) * side * k]; out.push(['#ffc914', [...p(a, 0), ...p(b, 0), ...p(b, 0.6 * size, 1.08), ...p(a, 0), ...p(b, 0.6 * size, 1.08), ...p(a, 0.6 * size, 1.08), ...p(a, 0.6 * size, 1.08), ...p(b, 0.6 * size, 1.08), ...p(m, 1.25 * size, 1.14)]]) }
    if (antlers) for (const k of [1, -1]) for (const [w, h, x, y, turn] of [[0.2, 1.9, 1.5, 0.9, -0.7], [0.18, 1.2, 2.15, 1.95, 0.2], [0.17, 0.9, 1.5, 1.55, 0.25], [0.17, 0.95, 2.75, 1.7, -0.9]]) out.push(['#e9d7ae', box(w, h, w, k * x, y, 0, k * turn)])
    return out
  }
  const lidOf = tone => [[tone, rod(0.27, 0.035)], ['#5d6872', rod(0.275, 0.018, 0, -0.018)], [tone, rod(0.17, 0.03, 0, 0.03)], ['#3c454d', box(0.15, 0.03, 0.035, 0, 0.065, 0)]]
  const own = {
    cash: [['#58b368', box(0.24, 0.05, 0.13, 0, 0.03, 0)], ['#dff5d8', box(0.08, 0.055, 0.135, 0, 0.03, 0)], ['#3f8f50', box(0.24, 0.05, 0.13, 0.03, 0.08, 0.02)], ['#dff5d8', box(0.08, 0.055, 0.135, 0.03, 0.08, 0.02)]],
    // A fruit crate, unlike anything that only stands around: light slats, dark gaps and an apple on the front.
    box: [['#5b3a1e', box(0.66, 0.56, 0.5, 0, 0.3, 0)], ...[0.1, 0.3, 0.5].map(y => ['#f0c27a', box(0.74, 0.14, 0.58, 0, y, 0)]), ...[-0.34, 0.34].map(x => ['#c98d45', box(0.07, 0.62, 0.62, x, 0.31, 0)]), ['#e0362c', box(0.2, 0.2, 0.02, 0, 0.3, 0.3)], ['#3f8f50', box(0.06, 0.07, 0.022, 0.03, 0.43, 0.3)]],
    'whole-ham': [['#e8776a', pointsOf(new THREE.SphereGeometry(0.13, 14, 10).scale(1.25, 0.95, 1).translate(-0.04, 0.1, 0))], ['#a8483c', pointsOf(new THREE.SphereGeometry(0.134, 14, 10, 0, 6.2832, 0, 1.25).scale(1.25, 0.95, 1).translate(-0.04, 0.1, 0))], ['#fff3da', rod(0.022, 0.14, 0, 0, 0, 0.022, 8).map((v, i, all) => i % 3 === 0 ? 0.17 + all[i + 1] : i % 3 === 1 ? 0.12 - all[i - 1] : v)], ['#fff3da', ball(0.035, 0.24, 0.14, 0)], ['#fff3da', ball(0.035, 0.24, 0.1, 0)]],
    cane: [['#2a1b2e', rod(0.022, 0.95, 0, 0.45, 0)], ['#ffc914', ball(0.055, 0, 0.95, 0)]],
    lid: lidOf('#9aa7b2'), 'gold-lid': lidOf('#f2c53d'),
  }
  const goodsOf = { shovel: 'tool-shovel' }, made = new Map()
  /** A thing by name: one of ours, or one of the builder's goods, which come in millimetres. */
  function thing(name) {
    if (!made.has(name)) { const g = goods[goodsOf[name] ?? name]; made.set(name, solid(own[name] ?? g.f.map(([colour, ...f]) => [colour.replace('*', '').replace(/^T$/, '#a5855a'), f.flatMap(i => [g.v[i * 3] / 1000, g.v[i * 3 + 1] / 1000, g.v[i * 3 + 2] / 1000])]))) }
    return made.get(name)
  }
  const matter = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), flat = (color, opacity = 1, more = {}) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, fog: false, toneMapped: false, ...more })
  // ---- What a hand can hold, upright with the grip at the bottom, in millimetres, as the people library wants it ----
  const upright = (parts, turn = (x, y, z) => [x, y, z]) => { const v = [], f = parts.map(([colour, points]) => { const face = [colour]; for (let i = 0; i < points.length; i += 3) { face.push(v.length / 3); v.push(...turn(points[i], points[i + 1], points[i + 2]).map(n => n * 1000)) } return face }); return { hold: 'one', v, f } }
  const partsOf = name => { const g = goods[name]; return g.f.map(([colour, ...f]) => [colour.replace('*', '').replace(/^T$/, '#a5855a'), f.flatMap(i => [g.v[i * 3] / 1000, g.v[i * 3 + 1] / 1000, g.v[i * 3 + 2] / 1000])]) }
  const strapped = tone => ({ ...upright(lidOf(tone), (x, y, z) => [0.06 + y, x + 0.2, z]), grip: [0, 0.2] })
  const weapons = {
    bottle: { ...upright(partsOf('bottle'), (x, y, z) => [x, 0.29 - y, z]), grip: [0, 0.05] }, spanner: { ...upright(partsOf('spanner')), grip: [0, 0.07] },
    shovel: { ...upright(partsOf('tool-shovel')), grip: [0, 0.14] }, pan: { ...upright(partsOf('pan'), (x, y, z) => [y, z + 0.185, x]), grip: [0, 0.05] },
    cane: { ...upright(own.cane, (x, y, z) => [x, 0.95 - y, z]), grip: [0, 0.12] }, lid: strapped('#9aa7b2'), 'gold-lid': strapped('#f2c53d'),
  }
  const drawn = look => library.styleOf('modern', STYLES[look][1].art), detail = quality => ({ all: quality === 'high' ? 'medium' : quality, lead: { low: 'medium', medium: 'high', high: 'ultra' }[quality] })
  const folk = await library.loadPeople({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/townspeople/', style: drawn(look), quality: detail(quality), weapons })
  // Everybody is made ready before the first fight, so nobody comes late to one. The town loads at the same time: `show` waits for both.
  const gather = () => folk.prepare(Object.values(CAST).flatMap(c => c.some?.map(look => ({ look })) ?? [c.who]).map(who => ({ who, moves: MOVES })))
  let everybody = gather()
  everybody.catch(() => {})
  const fx = placesview.createEffects({ THREE, parent: actors, drawn: true })

  // ---- Many of one kind, one draw call each ----
  const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), size = new THREE.Vector3(), spin = new THREE.Quaternion(), angles = new THREE.Euler(0, 0, 0, 'YXZ'), crowd = []
  function many(geometry, material, room, tinted = false) {
    const mesh = new THREE.InstancedMesh(geometry, material, room)
    mesh.count = 0; mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    if (tinted) for (let i = 0; i < room; i++) mesh.setColorAt(i, paint.setRGB(1, 1, 1))
    actors.add(mesh); crowd.push(mesh)
    return mesh
  }
  /** Adds one copy. Map x and y are scene x and z. */
  function put(mesh, x, y, z, { turn = 0, pitch = 0, roll = 0, sx = 1, sy = sx, sz = sx, tint = null } = {}) {
    const i = mesh.count
    if (i >= mesh.instanceMatrix.count) return
    mesh.count++
    mesh.setMatrixAt(i, matrix.compose(place.set(x, z, y), spin.setFromEuler(angles.set(pitch, turn, roll)), size.set(sx, sy, sz)))
    if (mesh.instanceColor && tint) mesh.setColorAt(i, tint)
  }
  const disc = new THREE.CircleGeometry(1, 28).rotateX(-HALF), over = { depthTest: false }
  const loot = Object.fromEntries(['cash', 'box', 'lid', ...Object.keys(WEAPONS), 'pie', 'apple', 'whole-ham'].map(kind => [kind, many(thing(kind), matter, 24)])), goldLid = many(thing('gold-lid'), matter, 2)
  const shade = many(disc, flat('#0b0a18', 0.4), 40), glow = many(new THREE.RingGeometry(0.24, 0.32, 24).rotateX(-HALF), flat('#fff27a', 0.95), 30)
  // Every place on the ground that is about to hurt is this one colour, and nothing else is.
  const zone = many(disc, flat('#ff1230', 0.38), 10), edge = many(new THREE.RingGeometry(0.88, 1, 36).rotateX(-HALF), flat('#ff2a1a'), 12), lane = many(new THREE.PlaneGeometry(1, 1).rotateX(-HALF), flat('#ff1230', 0.36), 4)
  // A mark over a head for a blow that is coming, and a short bar for who was hit last.
  const marks = many(solid([['#ffffff', box(0.09, 0.26, 0.02, 0, 0.17, 0)], ['#ffffff', box(0.09, 0.08, 0.02, 0, -0.05, 0)]]), flat('#ffffff', 0.99, over), 12, true)
  const bars = many(new THREE.PlaneGeometry(1, 1), flat('#ffffff', 0.99, over), 40, true)
  for (const mesh of [marks, bars]) mesh.renderOrder = 8
  const words = WORDS.map((word, i) => {
    const c = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), pen = c.getContext('2d')
    pen.font = 'italic 900 84px Impact, "Arial Black", sans-serif'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.lineJoin = 'round'
    pen.lineWidth = 22; pen.strokeStyle = '#1a1020'; pen.strokeText(word, 128, 66); pen.fillStyle = ['#ffe23d', '#ff5a36', '#5ff5ff'][i % 3]; pen.fillText(word, 128, 66)
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace }), transparent: true, depthTest: false, fog: false, toneMapped: false }))
    sprite.renderOrder = 9; sprite.visible = false
    actors.add(sprite)
    return { sprite, at: -1e9, x: 0, y: 0, z: 0, lean: 0 }
  })

  // ---- The near side: the wall the camera looks over, cut off dark, as in a drawing of a cut-open house ----
  const front = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide }))
  front.frustumCulled = false
  actors.add(front)
  function curtainWall(belt) {
    const at = [], tones = [], quad = (tone, ...p) => { paint.set(tone); for (const i of [0, 1, 2, 0, 2, 3]) { at.push(...p[i]); tones.push(paint.r, paint.g, paint.b) } }
    for (let x = -12; x < belt.length + 12; x++) {
      const c = belt[clamp(x, 0, belt.length - 1)], y = c.end + 0.12, next = belt[clamp(x + 1, 0, belt.length - 1)].end + 0.12
      quad('#e9d9a8', [x, 0.34, y], [x + 1, 0.34, y], [x + 1, 0.34, y + 0.16], [x, 0.34, y + 0.16]); quad('#2a1d33', [x, 0.34, y + 0.16], [x + 1, 0.34, y + 0.16], [x + 1, 0.34, y + 40], [x, 0.34, y + 40])
      if (next !== y) quad('#e9d9a8', [x + 0.92, 0.35, Math.min(y, next)], [x + 1.08, 0.35, Math.min(y, next)], [x + 1.08, 0.35, Math.max(y, next) + 0.16], [x + 0.92, 0.35, Math.max(y, next) + 0.16])
    }
    front.geometry.dispose(); front.geometry = new THREE.BufferGeometry()
    front.geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); front.geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
  }

  // ---- People, kept while one alley is on ----
  let crew = new Map(), shake = 0, shown = '', busy = null, next = 0
  function clear() { for (const c of crew.values()) c.person.dispose(); crew = new Map(); fx.clear(); shake = 0 }
  function member(id, kind, x, y, now) {
    let c = crew.get(id)
    if (c) return c
    const look = CAST[kind], n = Number(id.replace(/\D/g, '')) || 0, person = folk.make(look.who ?? { look: look.some[n % look.some.length], seed: n }, { moves: MOVES })
    if (look.crown) person.crown(new THREE.Mesh(solid(crownOf(look.crown, look.antlers)), paper))
    person.root.rotation.order = 'YXZ'
    actors.add(person.root)
    crew.set(id, c = { person, kind, x, y, z: 0, yaw: null, walked: Math.random(), pace: 0, lean: 0, hit: -1e9, hits: 0, low: null, after: null, seen: now, seed: Math.random() * 9, size: FOES[kind]?.big ?? 1, weapon: look.who?.weapon ?? null })
    return c
  }
  const slide = (k, ...points) => { const i = Math.min(points.length - 2, Math.floor(clamp(k, 0, 1) * (points.length - 1))); return mix(points[i], points[i + 1], clamp(k, 0, 1) * (points.length - 1) - i) }
  /** Draws the arm back slowly, holds it there so that it can be seen coming, and lets go in the last moments. */
  const wind = (k, land) => k < 0.8 ? slide(1 - (1 - k / 0.8) ** 2, 0.01, land * 0.55) : slide((k - 0.8) / 0.2, land * 0.55, land)
  /** What somebody does, from what the rules say: a move, how far through it they are, and how far they lean. */
  function doing(run, f, c, now) {
    const k = FOES[f.kind], time = now / 1000 + c.seed, low = f.state === 'down' || f.state === 'dead'
    c.low = low ? c.low ?? now : null
    if (f.state === 'air') return { act: 'knockback', at: clamp(0.4 - f.vz / 26, 0.16, 0.62) }
    if (low) return { act: 'knockback', at: slide((now - c.low) / 260, 0.6, 1) }
    if (f.state === 'getup') return { act: 'get-up', at: slide(f.stateT / 14, 0.25, 1) }
    if (f.held) return { act: 'zombie-idle', at: 0.2 + Math.sin(now / 90) * 0.02 }
    if (f.state === 'hitstun') return { act: c.hits % 2 ? 'other-hit' : 'hit', at: slide(f.stateT / 20, 0.17, 0.3, 0.6), lean: -0.12 }
    if (f.attack) {
      const { move, frame } = f.attack, id = f.id === 'dee' ? move.id : move.show, [act, land] = ACTS[id] ?? ACTS.jab, over = frame - move.startup - move.active
      if (id === 'barge') return { act, at: land, upper: true, run: 1.7, lean: 0.42 }
      return { act, at: over >= 0 ? slide(over / move.recovery, land + 0.04, land + 0.34) : frame >= move.startup ? slide((frame - move.startup) / move.active, land, land + 0.04) : wind(frame / move.startup, land), lean: id === 'flykick' ? 0.3 : id === 'lunge' && frame >= move.startup ? 0.3 : 0 }
    }
    if (f.bull) return f.bull.t < 48 ? { act: 'guard', at: 0.3, lean: 0.3 } : { act: 'guard', at: 0.3, upper: true, run: 1.8, lean: 0.5 }
    if (f.lob) { const long = { bottle: 34, lid: 30, quake: 40 }[f.lob.what], act = f.lob.what === 'lid' ? 'axe-swing' : 'overhead', land = f.lob.what === 'lid' ? 0.35 : 0.42; c.after = { act, land, at: now }; return { act, at: wind(1 - f.lob.t / long, land) } }
    if (c.after && now - c.after.at < 420) return { act: c.after.act, at: slide((now - c.after.at) / 420, c.after.land, c.after.land + 0.3) }
    if (f.tired) return { act: 'zombie-idle', at: time * 0.35 % 1 }
    if (f.id === 'dee') {
      if (run.hold) return run.hold.knee ? { act: 'kick', at: slide(1 - run.hold.knee / 20, 0.12, 0.22, 0.12) } : { act: 'cast-hold', at: 0.3 }
      if (f.hop) return Math.abs(f.drift) > 0.5 ? { act: 'jump-running', at: slide(0.5 - f.vz / 12, 0.2, 0.7) } : { act: 'jump', at: slide(0.5 - f.vz / 12, 0.2, 0.75) }
      if (f.toss) return { act: 'cast-blast', at: slide(1 - f.toss / 22, 0.4, 0.6, 0.8) }
      if (run.done && run.done < 110) return { act: 'cast-burst', at: 0.19 + Math.sin(now / 110) * 0.02 }
      if (!run.lock) return {}
    }
    // Ready for it: fists up, and the legs go on walking.
    if (c.pace > 1.2) return {}
    return { act: k?.guards && !f.bare ? 'guard' : 'punch', at: (k?.guards && !f.bare ? 0.3 : 0.02) + Math.sin(time * 5) * 0.012, upper: c.pace > 0.15 }
  }
  function pose(run, f, x, y, z, now, dt, tick) {
    const kind = f.kind ?? 'dee', c = member(f.id, kind, x, y, now), { person } = c, { run: rush = 0, lean = 0, ...act } = doing(run, f, c, now), far = Math.hypot(x - c.x, y - c.y), low = f.state === 'down' || f.state === 'dead'
    c.seen = now
    c.walked += far < 0.6 && f.state === 'idle' ? far : 0
    c.lean = mix(c.lean, lean, Math.min(1, dt * 16))
    c.pace = mix(c.pace, dt && f.state === 'idle' && f.pace ? Math.min(1.9, far / dt / 1.9) : 0, Math.min(1, dt * 12))
    c.x = x; c.y = y; c.z = z
    // A little towards the camera, so that one sees who it is.
    let yaw = f.facing > 0 ? 0.42 : Math.PI - 0.42
    if (f.state === 'air' || low || f.state === 'getup') yaw = f.facing > 0 ? 0.12 : Math.PI - 0.12
    c.yaw = c.yaw === null ? yaw : c.yaw + (yaw - c.yaw) * Math.min(1, dt * 18)
    const m = f.attack?.move.id, turned = m === 'spin' ? f.attack.frame / 27 * 12.6 : m === 'round' ? Math.max(0, f.attack.frame - 3) / 24 * 6.28 : 0
    person.root.position.set(x, z, y); person.root.scale.setScalar(c.size)
    person.root.rotation.y = HALF - c.yaw + turned * f.facing
    person.root.rotation.x = c.lean
    const held = f.id === 'dee' ? run.weapon?.kind ?? null : f.bare ? null : CAST[kind].who?.weapon ?? null
    if (c.weapon !== held) { c.weapon = held; person.arm(held) }
    const shaky = f.bull && f.bull.t < 48 || f.lob?.what === 'quake' ? Math.sin(now / 14) * 0.02 : 0
    person.root.position.x += shaky
    person.move({ time: now / 1000 + c.seed, walked: c.walked, pace: Math.max(c.pace, rush), ...act })
    const [r, g, b] = view.lightAt(x, y), flash = now - c.hit < 70 ? 2.6 : 1, up = run.inside ? 1.05 : LIGHT[alleyOf(run).light], blink = f.invuln > 0 && f.id === 'dee' && !low && Math.sin(now / 24) > 0.3 ? 1.6 : 1, tired = f.tired ? 0.8 : 1, red = f.angry ? 1.25 : 1
    person.tint(...view.inked([Math.max(0.8, r) * up * flash * blink * tired * red, Math.max(0.8, g) * up * flash * blink * tired, Math.max(0.8, b) * up * flash * blink * tired], f.id !== 'dee' && flash === 1))
    put(shade, x, y, 0.03, { sx: 0.4 * c.size * (1 - Math.min(0.5, z * 0.2)) * (low ? 1.7 : 1), sz: 0.26 * c.size })
    return c
  }
  const v3 = (x, y, z) => ({ x, y: z, z: y }), GLASS = ['#8fe3b0', '#d8ffe8', '#4aa877'], WOOD = ['#c08a4e', '#e4c083', '#8a5c2e']
  function shout(x, y, z, now) { if (words.some(w => now - w.at < 260)) return; const w = words[next++ % words.length]; Object.assign(w, { x, y, z, at: now, lean: (Math.random() - 0.5) * 0.4 }) }

  /** Takes in what happened in one tick. */
  function react(run, now, calm) {
    for (const e of run.events) {
      const x = e.x / S, y = e.y / S, z = (e.z ?? 0) / S
      if (e.type === 'hit') {
        const c = crew.get(e.who), dee = e.who === 'dee'
        if (c) { c.hit = now; c.hits++ }
        if (e.who[0] !== 'b') fx.blow(v3(x, y + 0.25, z + 0.1), { x: Math.sign(x - (crew.get(e.by ?? 'dee')?.x ?? x - 1)) || 1, y: 0.5, z: 0 }, { big: e.heavy ? 1.05 : 0.65, colour: dee ? '#ff4a2a' : e.heavy ? '#ffd21f' : '#fff3c0', bits: e.heavy ? 9 : 5 })
        if (e.heavy && !dee && e.who[0] !== 'b' && (e.result !== 'hitstun' || e.damage > 11)) shout(x, y, z + 0.8, now)
        if (!calm) shake = Math.max(shake, e.heavy ? 0.5 : 0.18)
      }
      if (e.type === 'block') fx.blow(v3(x, y + 0.25, z), { x: 0, y: 1, z: 0 }, { big: 0.7, colour: '#9fd8ff', bits: 4 })
      if (e.type === 'broken' || e.type === 'stagger') { fx.blow(v3(x, y + 0.25, z + 0.3), { x: 0, y: 1, z: 0 }, { big: 1.1, colour: '#5ff5ff', bits: 8 }); shout(x, y, z + 1, now) }
      if (e.type === 'crash') { fx.dust(v3(x, y, 0.6), 12, 1.7); fx.blow(v3(x, y + 0.25, 0.9), { x: 0, y: 1, z: 0 }, { big: 1.3, colour: '#ffffff', bits: 8 }); if (!calm) shake = Math.max(shake, 1) }
      if (e.type === 'thud') fx.dust(v3(x, y + 0.1, 0.06), 6, 1.2)
      if (e.type === 'land' || e.type === 'jump') fx.dust(v3(x, y + 0.1, 0.05), 3, 0.7)
      if (e.type === 'crate') { fx.pieces(v3(x, y, 0.4), WOOD, 14, 1.5, 3); fx.dust(v3(x, y, 0.2), 4, 1) }
      if (e.type === 'glass') fx.pieces(v3(x, y, 0.25), GLASS, 12, 1, 3)
      if (e.type === 'clang') fx.impact(v3(x, y, 0.6), { x: 0, y: 1, z: 0 })
      if (e.type === 'door') fx.dust(v3(x, y - 0.3, 0.7), 5, 1.2)
      if (e.type === 'quake') { fx.dust(v3(x, y, 0.1), 16, 2); if (!calm) shake = Math.max(shake, 1.2) }
      if (e.type === 'cash') fx.pieces(v3(x, y, 0.5), ['#7dffb0', '#dff5d8'], 5, 0.8, 2)
      if (e.type === 'eat' || e.type === 'wind') fx.pieces(v3(x, y, 0.8), ['#7dffb0', '#ffffff'], 10, 0.8, 2)
    }
  }

  // ---- The camera: beside the alley, always looking across it ----
  const eye = { x: 0, y: 0, set: false }
  const tall = () => innerWidth < innerHeight
  /** How much of the alley fits, and where the camera is. On an upright phone it is closer. */
  const frameOf = inside => { const half = tall() ? 3.1 : clamp(3.5 * innerWidth / innerHeight, 5.2, 6.8), back = inside ? 15 : 17; return { half, back, pitch: inside ? -0.5 : tall() ? -0.36 : -0.33, fov: 2 * Math.atan(half / back / camera.aspect) * 180 / Math.PI } }
  function aim(run, x, y, dt, calm) {
    const { half, back, pitch, fov } = frameOf(run.inside), wide = groundOf(run).map.width
    let to = x, deep
    if (run.inside) deep = mix(y, groundOf(run).map.height / 2, 0.5)
    else {
      if (run.lock) to = half >= (run.lock.r - run.lock.l) / 2 + 1.3 ? (run.lock.l + run.lock.r) / 2 : clamp(x, run.lock.l + half - 1.7, run.lock.r - half + 1.7)
      const belt = beltFor(placeOf(run).region); let sum = 0, n = 0
      for (let c = Math.floor(to) - 5; c <= to + 5; c++) if (belt[c]) { sum += (belt[c].top + belt[c].end) / 2; n++ }
      deep = mix(sum / n, y, 0.25)
    }
    to = clamp(to, Math.min(half, wide / 2), Math.max(wide - half, wide / 2))
    const k = eye.set && dt ? 1 - Math.exp(-dt * 6) : 1
    eye.x = mix(eye.x, to, k); eye.y = mix(eye.y, deep, k); eye.set = true
    camera.fov = fov
    const now = performance.now(), jolt = calm ? 0 : shake * 0.07
    const rise = 0.55
    view.look({ x: eye.x + Math.sin(now / 13) * jolt, y: eye.y + back * Math.cos(pitch), z: rise - back * Math.sin(pitch) + Math.cos(now / 11) * jolt, yaw: -HALF, pitch })
  }

  /** The light over the streets, and rooms with the front wall and the ceiling gone. */
  function mood(run) {
    front.visible = !run.inside
    if (!run.inside) curtainWall(beltFor(placeOf(run).region))
    if (!run.inside) return
    for (const root of scene.children) if (root !== actors && root !== camera) for (const g of root.children) if (g.name === 'upper') g.visible = false; else if (g.name === 'cap') g.visible = true
    scene.fog.near = 400; scene.fog.far = 900; camera.far = 2000
  }
  const keyOf = run => `${alleyOf(run).seed}/${alleyOf(run).era}/${run.inside ? 'room' : 'street'}`

  // ---- One frame ----
  function draw(run, old, a, now, dt, calm) {
    if (old && (old.t > run.t || old.alley !== run.alley || old.inside !== run.inside || old.stop > run.stop)) old = null
    for (const mesh of crowd) mesh.count = 0
    shake = Math.max(0, shake - dt * 4)
    const was = new Map(old ? [old.hero, ...old.foes].map(f => [f.id, f]) : []), at = f => { const o = was.get(f.id) ?? f, jump = Math.abs(o.x - f.x) > 60; return jump ? [f.x / S, f.y / S, Math.max(0, f.z) / S] : [mix(o.x, f.x, a) / S, mix(o.y, f.y, a) / S, Math.max(0, mix(o.z, f.z, a)) / S] }
    const [hx, hy, hz] = at(run.hero)
    aim(run, hx, hy, dt, calm)
    pose(run, run.hero, hx, hy, hz, now, dt)
    for (const f of run.foes) {
      const [x, y, z] = at(f), c = pose(run, f, x, y, z, now, dt), top = z + 1.72 * c.size, k = FOES[f.kind]
      // The beaten blink out.
      c.person.root.visible = !(f.gone > 55 && Math.sin(now / 28) > 0)
      const warn = f.attack && f.attack.frame < f.attack.move.startup ? f.attack.frame / f.attack.move.startup : f.lob ? 0.6 : f.bull && f.bull.t < 48 ? f.bull.t / 48 : 0
      if (warn) put(marks, x, y, top + 0.16, { sx: 0.9 + warn * 0.5, tint: paint.set(warn > 0.66 ? '#ff2a1a' : '#ffe23d') })
      if (f.tired && !f.held && f.hp > 0) for (let i = 0; i < 3; i++) { const t = now / 260 + i * 2.09; fx.glint(v3(x + Math.cos(t) * 0.3, y + 0.2 + Math.sin(t) * 0.15, top - 0.08), 0.35, '#ffe23d') }
      if (f.hp > 0 && f.hp < f.full && !k.king) { const part = f.hp / f.full, w = 0.7; put(bars, x, y + 0.02, top, { sx: w + 0.06, sy: 0.13, tint: paint.set('#1a1020') }); put(bars, x - w * (1 - part) / 2, y + 0.04, top, { sx: w * part, sy: 0.075, tint: paint.set('#ff5a36') }) }
      if (f.bull && f.bull.t < 48) put(lane, x + f.bull.dir * 4, y, 0.05, { sx: 8, sz: 0.9 })
      if (f.lob?.what === 'quake') put(edge, x, y, 0.06, { sx: 4.75 })
    }
    for (const [id, c] of crew) if (c.seen !== now) { c.person.dispose(); crew.delete(id) }
    for (const b of run.boxes) put(loot.box, b.x / S, b.y / S, 0)
    for (const i of run.items) {
      const x = i.x / S, y = i.y / S, hop = i.t < 18 ? Math.sin(i.t / 18 * Math.PI) * 0.5 : 0, weapon = WEAPONS[i.kind]
      put(loot[i.kind], x, y, 0.05 + hop + (weapon ? 0.12 : Math.sin(now / 300 + x) * 0.04 + 0.06), weapon ? { pitch: -HALF * 0.9, turn: 0.6, sx: i.kind === 'shovel' ? 1.3 : 2.1 } : { turn: now / 900, sx: i.kind === 'cash' ? 1.2 : 1.7 })
      put(glow, x, y, 0.05, { sx: 1 + Math.sin(now / 220) * 0.1 })
    }
    for (const s of run.shots) {
      const x = s.x / S, y = s.y / S, z = s.z / S
      if (s.kind === 'bottle') { put(loot.bottle, x, y, z, { roll: now / 70, sx: 1.5 }); const tx = s.to.x / S, ty = s.to.y / S, k = clamp(s.t / 46, 0, 1); put(zone, tx, ty, 0.05, { sx: 0.62 * k, sz: 0.5 * k }); put(edge, tx, ty, 0.06, { sx: 0.62, sz: 0.5 }) }
      if (s.kind === 'weapon') put(loot[s.what], x, y, z, { roll: -now / 60 * Math.sign(s.vx), sx: 1.2 })
      if (s.kind === 'lid') { put(goldLid, x, y, z, { turn: now / 60, pitch: 0.25 }); put(shade, x, y, 0.03, { sx: 0.3, sz: 0.2 }) }
      if (s.kind === 'quake') { put(edge, x, y, 0.06, { sx: s.far / S }); put(edge, x, y, 0.06, { sx: s.far / S * 0.88 }) }
    }
    fx.step(dt, camera)
    for (const w of words) { const t = (now - w.at) / 480; w.sprite.visible = t >= 0 && t < 1; if (w.sprite.visible) { const k = t < 0.2 ? 0.6 + t * 3.4 : 1.28 - Math.min(0.28, (t - 0.2) * 1.2); w.sprite.position.set(w.x, w.z + t * 0.35, w.y); w.sprite.scale.set(1.5 * k, 0.75 * k, 1); w.sprite.material.rotation = w.lean; w.sprite.material.opacity = t > 0.75 ? (1 - t) * 4 : 1 } }
    for (const mesh of crowd) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; mesh.visible = mesh.count > 0 }
    view.draw()
  }
  return {
    draw, react, clear, view,
    ready: run => !busy && shown === keyOf(run),
    /** Dee on a canvas, for the diner. */
    /** Where a spot of the alley is on the page. */
    project(x, y, z = 0) { const k = actors.scale.x; place.set(x / S * k, z * k, y / S * k).project(camera); return { x: (place.x + 1) / 2 * innerWidth, y: (1 - place.y) / 2 * innerHeight } },
    mirror(canvas) {
      const at = library.portrait({ THREE, renderer: view.renderer, canvas, back: '#fff8e6' }), all = [null, null]
      return {
        draw(pan, now) {
          const me = all[+pan] ??= folk.make({ ...CAST.dee.who, ...pan && { weapon: 'pan' } }, { moves: ['guard'] })
          me.move({ time: now / 1000, glance: Math.sin(now / 1700) * 0.4 })
          at.draw(me, 0.3 + Math.sin(now / 2300) * 0.2)
        },
      }
    },
    /** The same place in another look or quality. Both at once are one piece of work. */
    async dress(run, look, quality) {
      busy = look; shown = ''
      try { folk.restyle(drawn(look)); await Promise.all([view.restyle(STYLES[look][1]), view.setQuality(quality), folk.setQuality(detail(quality))]); await (everybody = gather()) } finally { busy = null }
      await this.show(run)
    },
    async show(run) {
      busy = keyOf(run)
      try {
        clear(); eye.set = false
        const { region } = placeOf(run)
        await view.setLight(alleyOf(run).light)
        await Promise.all([view.show(region, run.inside ? { door: 'room', level: 0 } : region.start), everybody])
        // The graphics chip gets ready behind the curtain too, or the first steps in a new place stand still.
        mood(run)
        await view.prepare()
        shown = keyOf(run)
      } finally { busy = null }
    },
    /** A slow walk past the first alley, behind the title. */
idle(run, now) {
      const x = 27, c = beltFor(placeOf(run).region)[x], y = (c.top + c.end) / 2, up = tall(), { back, pitch, fov } = frameOf(false), still = { state: 'idle', z: 0, vz: 0, hp: 1, full: 1, invuln: 0, pace: 0 }
      for (const mesh of crowd) mesh.count = 0
      camera.fov = fov * 0.86
      view.look({ x: x + Math.sin(now / 5200) * 0.35, y: y + back * Math.cos(pitch), z: (up ? 0.1 : 0.7) - back * Math.sin(pitch), yaw: -HALF, pitch })
      const fake = { ...run, lock: {}, hold: null, done: 0, weapon: null }, dt = 0.016
      pose(fake, { ...still, id: 'dee', facing: 1 }, x - (up ? 1.6 : -0.7), y + 0.9, 0, now, dt)
      for (const [i, [kind, dx, dy]] of [['punk', 1.5, 0.3], ['knuckles', 2.5, -0.5], ['blade', 3.3, 0.6], ['lid', 4.3, -0.6]].entries()) if (!up || i < 3) pose(fake, { ...still, id: 'f' + (i + 1), kind, facing: -1 }, x + dx - (up ? 1 : -0.9), y + dy, 0, now, dt)
      for (const mesh of crowd) { mesh.instanceMatrix.needsUpdate = true; mesh.visible = mesh.count > 0 }
      view.draw()
    },
    resize(ratio) { camera.aspect = innerWidth / innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight); camera.updateProjectionMatrix() },
  }
}
