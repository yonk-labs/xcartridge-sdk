// The picture. The SDK's `placesview` draws the city and every room. This file adds who and what moves in them: Ray, foes,
// people, bullets, pickups, neon, the marker, the crosshair and the map. It only reads the state of the rules.
import * as THREE from './three.js'
import { fps, people as library, places, placesview } from './sdk.js'
import { GUN_LIST, STYLES } from './data.js'
import { FOES, hiding, home, KNOCKED, nameAt, onJob, people, PHONE, regionOf, ROLL, SAFE, SWITCH, thingsHere, worldOf } from './rules.js'

const HALF = Math.PI / 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const SLIME = ['#b8ff3d', '#7ddc1f', '#e4ffa0', '#4b7a1c'], ICE = ['#5ff5ff', '#19c8e6', '#d8ffff', '#2a7fa0'], DUST = '#b9b3c9'
/** Who each kind is: a body of ours or somebody of the people library, what is in their hand, and how large they are. `does` has
 *  the move for each attack, by its role. `idle` is how the arms hang when they do nothing. `made` is what flies when they are hit. */
const LOOKS = {
  ray: { who: { file: './art/people/hero.glb', weapon: 'nailer' }, does: { throw: 'overhead', roll: 'zombie-crouch', kick: 'kick', hip: 'rifle-hip-fire', run: 'rifle-run' } },
  mutant: { who: { file: './art/people/mutant.glb' }, idle: 'zombie-idle', does: { rush: 'zombie-scratch' }, made: SLIME },
  spitter: { who: { ready: 'toxic-zombie' }, idle: 'zombie-idle', does: { lob: 'zombie-yell' }, made: SLIME },
  hulk: { who: { ready: 'brute-zombie' }, size: 1.06, idle: 'zombie-idle', does: { brute: 'overhead' }, made: SLIME },
  trooper: { who: { ready: 'swat-officer', weapon: 'smg' } }, grenadier: { who: { ready: 'special-forces', weapon: 'grenade' }, does: { lob: 'overhead' } },
  captain: { who: { ready: 'armoured-trooper', weapon: 'm4', quality: 'lead' }, size: 1.05 },
  subject: { who: { file: './art/people/subject.glb' }, size: 1.3, does: { brute: 'overhead', lob: 'cast-burst', shoot: 'cast-blast' }, made: ICE },
}
/** How far through a move an attack is when the warning starts, just before it lands, when it lands, and at its end. */
const BLOWS = { 'zombie-scratch': [0.04, 0.3, 0.36, 0.85], 'zombie-yell': [0.05, 0.42, 0.5, 0.95], overhead: [0.04, 0.3, 0.42, 0.88], 'cast-burst': [0.08, 0.42, 0.52, 0.9], 'cast-blast': [0.1, 0.42, 0.52, 0.9] }
const HELD = { nailer: 'nailer', pump: 'pump', smg: 'smg', canister: 'tank' }
/** What a shot does to the picture: how far the gun kicks up, how large the fire is, and how much smoke it leaves. */
const FIRE = { nailer: [0.13, 0.42, 0.3], pump: [0.5, 1.05, 1], smg: [0.09, 0.66, 0.2] }
/** The model of each pickup and how big it lies there. */
const LOOT = { coins: ['coins', 1], wallet: ['packet', 0.7], roll: ['sack', 1.1], medkit: ['kit', 1.1], shells: ['ammo', 1.8], rounds: ['ammocan', 1] }
const NEON = ['#ff2fa8', '#19e6ff', '#ffd21f', '#9b5bff']
/** Where Ray stands on the title screen: in the street, with the shops behind. */
const STAGE = { door: null, level: 0, x: 49.4, y: 38.4, turn: 0 }

export async function painter(host, sight, rim, look, quality) {
  const [view, goods] = await Promise.all([
    placesview.createPlaceView(host, { THREE, GLTFLoader: THREE.GLTFLoader, quality, light: 'night', style: STYLES[look][1] }), fetch('./art/models/goods.json').then(r => r.json()),
  ])
  const { renderer, camera, actors, scene: stage } = view, pen = sight.getContext('2d')

  // ---- Things made of a few flat shapes ----
  const paint = new THREE.Color()
  /** One geometry with its colours in it, from a list of [colour, x, y, z triangles in squares]. */
  function solid(parts) {
    const at = [], tones = []
    for (const [colour, points] of parts) { paint.set(colour); for (let i = 0; i < points.length; i += 3) { at.push(points[i], points[i + 1], points[i + 2]); tones.push(paint.r, paint.g, paint.b) } }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
    g.computeVertexNormals()
    return g
  }
  const pointsOf = (geometry, x = 0, y = 0, z = 0) => [...geometry.toNonIndexed().translate(x, y, z).attributes.position.array]
  const box = (w, h, d, x = 0, y = 0, z = 0) => pointsOf(new THREE.BoxGeometry(w, h, d), x, y, z)
  const rod = (r, long, x = 0, y = 0, z = 0, sides = 10) => pointsOf(new THREE.CylinderGeometry(r, r, long, sides), x, y, z)
  const own = {
    // The nail gun lies as guns of the library do: upright, the nose towards -x. The end of its air hose rests on the hip.
    nailer: [['#ffc51f', box(0.2, 0.09, 0.07, -0.02, 0.215, 0)], ['#22262e', box(0.05, 0.1, 0.078, 0.07, 0.215, 0)], ['#22262e', box(0.09, 0.04, 0.036, -0.16, 0.205, 0)], ['#d5dbe2', box(0.03, 0.022, 0.022, -0.215, 0.205, 0)], ['#22262e', box(0.045, 0.14, 0.04, 0.045, 0.11, 0)], ['#ffc51f', box(0.11, 0.05, 0.062, 0.045, 0.025, 0)], ['#5a6068', box(0.15, 0.02, 0.02, 0.17, 0.03, 0)], ['#aeb6c0', pointsOf(new THREE.BoxGeometry(0.22, 0.036, 0.028).rotateZ(-0.78), -0.065, 0.105, 0)]],
    tank: [['#e0453a', rod(0.075, 0.24, 0, 0.1, 0)], ['#f3f0e6', rod(0.077, 0.06, 0, 0.1, 0)], ['#8d949c', rod(0.03, 0.06, 0, 0.25, 0)], ['#22262e', box(0.13, 0.022, 0.022, 0, 0.32, 0)], ['#22262e', box(0.02, 0.11, 0.02, -0.055, 0.27, 0)], ['#22262e', box(0.02, 0.11, 0.02, 0.055, 0.27, 0)]],
    kit: [['#f4f4f0', box(0.34, 0.22, 0.14, 0, 0.11, 0)], ['#e8203c', box(0.05, 0.14, 0.15, 0, 0.11, 0)], ['#e8203c', box(0.14, 0.05, 0.15, 0, 0.11, 0)], ['#5a6068', box(0.12, 0.03, 0.04, 0, 0.24, 0)]],
    coins: [0, 1, 2, 3].map(i => ['#ffd21f', pointsOf(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 12), Math.sin(i * 2) * 0.02 + (i > 2 ? 0.12 : 0), i > 2 ? 0.02 : 0.02 + i * 0.026, Math.cos(i * 3) * 0.02)]),
    phone: [['#1b1f3a', box(0.62, 1.05, 0.1, 0, 1.2, 0.05)], ['#2b62ff', box(0.72, 0.2, 0.42, 0, 1.76, 0.2)], ['#2b62ff', box(0.05, 0.62, 0.3, -0.34, 1.4, 0.15)], ['#2b62ff', box(0.05, 0.62, 0.3, 0.34, 1.4, 0.15)], ['#c9d2dc', box(0.32, 0.52, 0.12, 0.06, 1.3, 0.14)], ['#20242c', box(0.2, 0.2, 0.02, 0.09, 1.2, 0.21)], ['#0d0f16', box(0.07, 0.36, 0.09, -0.2, 1.32, 0.19)], ['#0d0f16', box(0.09, 0.09, 0.13, -0.2, 1.48, 0.2)], ['#0d0f16', box(0.09, 0.09, 0.13, -0.2, 1.16, 0.2)], ['#8d949c', rod(0.045, 0.7, 0, 0.35, 0.06)]],
    locker: [['#3a2a7a', box(0.72, 1.5, 0.42, 0, 0.75, 0)], ['#261a55', box(0.3, 1.32, 0.02, -0.17, 0.77, 0.215)], ['#261a55', box(0.3, 1.32, 0.02, 0.17, 0.77, 0.215)], ['#19e6ff', box(0.04, 0.16, 0.04, -0.05, 0.8, 0.23)], ['#19e6ff', box(0.04, 0.16, 0.04, 0.05, 0.8, 0.23)], ['#ff2fa8', box(0.78, 0.06, 0.48, 0, 1.51, 0)]],
    switch: [['#5b636e', box(0.7, 0.95, 0.16, 0, 1.2, 0.08)], ['#ffd21f', box(0.7, 0.09, 0.17, 0, 1.63, 0.085)], ['#ffd21f', box(0.7, 0.09, 0.17, 0, 0.77, 0.085)], ['#22262e', box(0.24, 0.6, 0.03, 0, 1.2, 0.17)], ['#8d949c', rod(0.05, 1, 0.22, 2.1, 0.08)]],
    case: [['#e9f6ff', box(0.72, 0.46, 0.26, 0, 0.25, 0)], ['#22262e', box(0.74, 0.04, 0.28, 0, 0.27, 0)], ['#22262e', box(0.26, 0.05, 0.06, 0, 0.51, 0)], ['#19e6ff', box(0.2, 0.2, 0.28, 0, 0.27, 0)]],
  }
  const made = new Map()
  /** A thing by name: one of ours, or one of the builder's goods, which come in millimetres. */
  function thing(name) {
    if (!made.has(name)) made.set(name, solid(own[name] ?? goods[name].f.map(([colour, ...f]) => [colour.replace('*', '').replace(/^T$/, '#a5855a'), f.flatMap(i => [goods[name].v[i * 3] / 1000, goods[name].v[i * 3 + 1] / 1000, goods[name].v[i * 3 + 2] / 1000])])))
    return made.get(name)
  }
  const plain = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })
  const matter = plain(), flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, fog: false, toneMapped: false })

  // ---- People of the library, and what they hold ----
  // The gas can hangs from its handle, below the fist.
  const can = own.tank.map(([tone, p]) => [tone, p.map((v, i) => 1.25 * (i % 3 === 0 ? 0.32 - p[i + 1] : i % 3 === 1 ? p[i - 1] : v))])
  const folk = await library.loadPeople({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/townspeople/', style: inked(look), quality: detail(quality), weapons: { nailer: held(own.nailer, 'long', [0.045, 0.125], [-0.09, 0.165]), tank: held(can, 'one', [0, 0]) } })
  /** Those without a name, for the street, the shops and the houses. The skater has bare arms and legs, which only his own head has the skin for. */
  const neighbours = folk.dealt({ era: 'nineties', role: 'civilian', count: 18, seed: 12 }).map(who => who.look === 'nineties-skater' ? { ...who, head: who.look } : who)
  const movesOf = look => [...new Set([...Object.values(look.does ?? {}), ...look.idle ? [look.idle] : [], 'knockback'])]
  // Ray stays for the whole game and tries every gun once, so that changing guns is quick later.
  const ray = { person: folk.make(LOOKS.ray.who, { moves: movesOf(LOOKS.ray) }), look: LOOKS.ray, x: 0, y: 0, ...still() }
  let tool = ''
  const take = id => { if (tool !== id) { tool = id; return ray.person.arm(HELD[id] ?? null) } }
  // Every outfit is made ready before anybody needs it, so nobody comes late to a shop or a fight. The town loads at the same time: `show` waits for both.
  const warm = async () => {
    await folk.prepare([...folk.looks({ era: 'nineties', role: 'civilian' }), 'fifties-soda-jerk'].map(look => ({ who: { look } })).concat(Object.values(LOOKS)).map(look => ({ who: look.who, moves: look.does ? movesOf(look) : [] })))
    // The last one is the one he had: a paused game draws only one picture after this.
    const last = tool || 'nailer'
    tool = ''
    for (const id of [...GUN_LIST, last]) await take(id)
  }
  let everybody = warm()
  everybody.catch(() => {})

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
  function put(mesh, x, z, y, turn = 0, sx = 1, sy = sx, sz = sx, tint = null, pitch = 0) {
    const i = mesh.count
    if (i >= mesh.instanceMatrix.count) return
    mesh.count++
    mesh.setMatrixAt(i, matrix.compose(place.set(x, z, y), spin.setFromEuler(angles.set(pitch, turn, 0)), size.set(sx, sy, sz)))
    if (mesh.instanceColor) mesh.setColorAt(i, tint)
  }
  const disc = new THREE.CircleGeometry(1, 28).rotateX(-HALF), square = new THREE.PlaneGeometry(1, 1).rotateX(-HALF)
  const loot = Object.fromEntries(Object.entries(LOOT).map(([kind, [name]]) => [kind, many(thing(name), matter, 24)]))
  const shade = many(disc, flat('#07040f', 0.42), 40), glow = many(new THREE.RingGeometry(0.2, 0.27, 20).rotateX(-HALF), flat('#19e6ff', 0.9), 60)
  // Every place on the floor that is about to hurt is this one colour, and nothing else is.
  // A shield over whoever is down behind something.
  const crest = document.createElement('canvas'); crest.width = crest.height = 72
  { const c = crest.getContext('2d'); c.scale(3, 3); c.lineWidth = 2; c.strokeStyle = '#101822'; c.fillStyle = '#f4f7ff'; const p = new Path2D(fps.SHIELD); c.fill(p); c.stroke(p) }
  const shields = many(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(crest), transparent: true, depthWrite: false, fog: false, toneMapped: false }), 14)
  let cover = null
  const zone = many(disc, flat('#ff1238', 0.3), 14), fill = many(disc, flat('#ff1238', 0.45), 14), edge = many(new THREE.RingGeometry(0.93, 1, 36).rotateX(-HALF), flat('#ff4a2a'), 14)
  const lane = many(square, flat('#ff1238', 0.32), 8), laneFill = many(square, flat('#ff1238', 0.48), 8)
  const fx = placesview.createEffects({ THREE, parent: actors, drawn: !!STYLES[look][1].art })
  const cans = many(thing('tank'), matter, 12), eggs = many(thing('grenade'), matter, 12), fixed = Object.fromEntries(['phone', 'switch', 'case', 'locker'].map(name => [name, new THREE.Mesh(thing(name), matter)]))
  // The lever and the lamp of the power switch.
  const lever = new THREE.Mesh(solid([['#e8203c', box(0.08, 0.34, 0.08, 0, 0.17, 0)]]), matter), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), flat('#ffffff')), sign = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.02), flat('#19e6ff'))
  lever.position.set(0, 1.2, 0.2); lamp.position.set(0.24, 1.46, 0.18); sign.position.set(0, 1.76, 0.42)
  fixed.switch.add(lever, lamp); fixed.phone.add(sign)
  actors.add(...Object.values(fixed))
  // The marker is drawn over walls, so the way is never lost.
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffe23d', transparent: true, opacity: 0.88, depthTest: false, fog: false, toneMapped: false }))
  marker.renderOrder = 9
  actors.add(marker)

  // ---- Neon. The colours of the night itself are a style, in data.js. ----
  const drawn = (w, h, paint) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); paint(c.getContext('2d')); return Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace }) }
  const halo = drawn(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#666'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) })
  // Light on the ground is painted, not computed, so a phone can have as much of it as it likes.
  const pools = many(square, new THREE.MeshBasicMaterial({ map: halo, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }), 24, true), tubes = many(new THREE.BoxGeometry(1, 1, 1), flat('#ffffff'), 90, true)
  /** A neon frame round each door that has a name, and its light on the ground. */
  function neon(region, now, calm) {
    region.doors.forEach((d, i) => {
      if (d.name === 'House') return
      const tone = paint.set(NEON[i % 4]), turn = [0, HALF, Math.PI, -HALF][d.spot.turn], [ox, oy] = [[0, 1], [1, 0], [0, -1], [-1, 0]][d.spot.turn]
      put(pools, d.spot.x + ox * 0.4, 0.13, d.spot.y + oy * 0.4, 0, 6.5, 1, 6.5, tone)
      if (d.hatch) return
      const fx = d.spot.x - ox * 0.52, fy = d.spot.y - oy * 0.52, c = Math.cos(turn), s = Math.sin(turn), on = !calm && Math.sin(now / 90 + i * 9) > 0.985 ? 0.35 : 1
      tone.multiplyScalar(on)
      for (const [x, y, w, h] of [[-0.78, 1.25, 0.07, 2.3], [0.78, 1.25, 0.07, 2.3], [0, 2.4, 1.63, 0.07]]) put(tubes, fx + x * c, y, fy - x * s, turn, w, h, 0.07, tone)
    })
  }

  /** Something carried home: upright, in front of the hand. */
  function parcel(name) {
    const o = new THREE.Group(), m = new THREE.Mesh(thing(name), matter)
    m.rotation.x = -HALF * 0.8; m.position.set(0.02, -0.06, 0.02)
    o.add(m)
    return o
  }

  // ---- People, kept while the player is on one map ----
  let crew = new Map(), scene = null, shown = '', busy = null
  let hurt = null, shot = -1e9, marked = -1e9, slipped = -1e9, shake = 0, talking = null, fired = null, turned = 0, lowered = 0
  const keyFor = (region, at) => `${region.town.seed}/${at.door ?? 'street'}/${at.level}`, keyOf = run => run ? keyFor(regionOf(run), run.at) : keyFor(home, home.start)
  function clear() {
    for (const c of crew.values()) c.person.dispose()
    crew = new Map(); scene = null; fx.clear(); hurt = fired = null; shot = marked = slipped = -1e9; shake = 0
  }
  /** A new map: nobody of the old one stays, and Ray stands where the rules say. */
  function enter(run) {
    if (scene === run.moves) return false
    const { x, y, yaw } = run.fps.player
    clear(); scene = run.moves; turned = yaw
    Object.assign(ray, still(), { x, y })
    return true
  }
  // Ray hangs in a frame of their own, so that a roll can turn the whole body over.
  const tumble = new THREE.Group()
  actors.add(tumble); tumble.add(ray.person.root)
  function member(id, look, x, y) {
    let c = crew.get(id)
    if (!c) {
      const person = folk.make(look.who, { moves: look.does || look.who.weapon ? movesOf(look) : [] })
      person.root.scale.setScalar(look.size ?? 1)
      person.tint(1, 1, 0.999) // A coat of paint of their own from the start, or the first picture has to wait for one.
      actors.add(person.root)
      crew.set(id, c = { person, look, x, y, foe: id[0] === 'f', ...still() })
    }
    return c
  }
  /** A neighbour, or somebody with a name. The first never wears what the second in the same room wears. */
  function resident(who, all) {
    let i = who.n
    if (!who.look) while (all.some(o => o.look === neighbours[i % neighbours.length].look)) i++
    return member('p' + who.id, { who: who.look ? { look: who.look, seed: 5 } : neighbours[i % neighbours.length] }, who.x, who.y)
  }
  /** Moves a person to where the rules say, and works out the walk from how far that is. The legs go along that way or backwards,
   *  and the back turns, so that they face `yaw` whichever way they step. */
  function pose(c, x, y, z, yaw, now, dt, more) {
    const far = Math.hypot(x - c.x, y - c.y), { look, person } = c, off = far > dt * 0.3 && far < 1 ? fps.turnTo(yaw, Math.atan2(y - c.y, x - c.x)) : 0
    c.back = Math.abs(off) > (c.back ? 1.75 : 2)
    c.legs = mix(c.legs, more.prone ? more.swing : more.down || more.act && !more.upper ? 0 : clamp(c.back ? off - Math.sign(off) * Math.PI : off, -1, 1), Math.min(1, dt * 10))
    c.walked += far < 1 ? c.back ? -far : far : 0
    c.pace = mix(c.pace, dt ? Math.min(1.9, far / dt / 2.1) : 0, Math.min(1, dt * 9))
    c.x = x; c.y = y; c.z = z; c.yaw = yaw
    c.aim = mix(c.aim, more.aim ?? 0, Math.min(1, dt * 13))
    // Who is hit flinches from the waist up, whatever the arms were doing, but no attack, roll or fall stops for it.
    const since = (now - c.hit) / 340
    person.root.visible = true
    person.root.position.set(x, z, y)
    person.root.rotation.y = HALF - yaw - c.legs
    if (c.bent) c.bent[0].quaternion.copy(c.bent[1])
    person.move({ time: now / 1000 + c.seed, walked: c.walked, pace: c.pace, ...look.idle && { act: look.idle, at: (now / 4200 + c.seed) % 1, upper: c.pace > 0.15 }, ...more, aim: c.aim, ...since >= 0 && since < 1 && !more.firm && { act: 'hit', at: since, upper: true, aim: 0 } })
    twist(c)
    // A little brighter than the room, so that people stand out from it.
    const lit = now - c.hit < 90 || now - c.shot < 55 ? 1.9 : 1
    person.tint(...view.inked(view.lightAt(x, y).map(v => (actors.scale.x < 1 ? 1.5 : Math.max(0.8, v) * 1.3) * lit), c.foe && lit === 1))
    if (!c.fell && !more.down) put(shade, x, z + 0.03, y, 0, 0.36 * (look.size ?? 1))
  }
  /** Turns everything over the hips back to where they look. The gun stays on its mark, as the library aims it straight ahead. */
  function twist(c) {
    const bone = Math.abs(c.legs) > 0.02 && (c.person.root.getObjectByName('spine_01') ?? c.person.root.getObjectByName('mixamorigSpine'))
    c.bent = bone ? [bone, bone.quaternion.clone()] : null
    if (bone) bone.quaternion.premultiply(spin.setFromAxisAngle(place.set(0, 1, 0).applyQuaternion(bone.parent.getWorldQuaternion(spin).invert()), c.legs))
  }
  /** From the map to the scene: the third number of the map is the height. */
  const v3 = (x, y, z) => ({ x, y: z, z: y }), local = v => actors.worldToLocal(v), UP = { x: 0, y: 1, z: 0 }

  /** Takes in what happened in one tick. */
  function react(run, now, calm) {
    const s = run.fps, p = s.player
    for (const e of s.events) {
      const at = v3(e.x, e.y, e.z), back = v3(p.x - e.x, p.y - e.y, p.z + 1.1 - e.z), c = crew.get('f' + e.foe), made = LOOKS[e.kind]?.made
      if (e.type === 'shot') { shot = now; fired = { gun: e.kind, hits: [] }; if (!calm) shake = Math.max(shake, e.kind === 'pump' ? 0.5 : 0.18) }
      if (fired && (e.type === 'hit' || e.type === 'spark' && !FOES[e.kind])) fired.hits.push(at)
      if (e.type === 'spark') fx.impact(at, back, DUST)
      if (e.type === 'hit') { marked = now; if (c) c.hit = now; fx.blow(at, { x: -back.x, y: 1, z: -back.z }, { big: 0.6, colour: made?.[0] ?? '#ffb347', bits: 6 }); if (made) fx.pieces(at, made, 3, 0.8, 1.6) }
      if (e.type === 'break') { if (c) c.fell = now; fx.dust(v3(e.x, e.y, 0.1), 7, 1.3, DUST); if (made) fx.pieces(at, made, 8) }
      if (e.type === 'attack' && c) {
        c.struck = now
        const gun = /smg|m4/.test(c.look.who.weapon) && c.person.muzzle()
        if (gun) { c.shot = now; fx.flash(local(gun), { x: Math.cos(c.yaw), y: 0, z: Math.sin(c.yaw) }, 1) }
      }
      if (e.type === 'phase') { fx.blow(v3(e.x, e.y, 1), UP, { big: 2.4, colour: ICE[0], bits: 8 }); fx.pieces(v3(e.x, e.y, 1), ICE, 20, 1.6, 3); if (!calm) shake = Math.max(shake, 0.9) }
      if (e.type === 'burst') {
        const mid = v3(e.x, e.y, e.z + 0.25)
        if (made) { fx.blow(mid, UP, { big: 2.3, colour: made[0], bits: 7, speed: 5 }); fx.dust(mid, 6, 2.4, made[1]); fx.pieces(mid, made, 14, 1.6, 3) } else fx.burst(mid, 1.6)
        if (!calm) shake = Math.max(shake, Math.max(0, 1.6 - Math.hypot(e.x - p.x, e.y - p.y) / 7))
      }
      if (e.type === 'hurt') { hurt = { x: e.x, y: e.y, at: now }; ray.hit = now }
      if (e.type === 'dodge') fx.dust(v3(p.x, p.y, 0.06), 6, 1.1, DUST)
      if (e.type === 'dodged') { slipped = now; fx.blow(v3(p.x, p.y, 0.7), UP, { big: 1.1, colour: ICE[0], bits: 7 }) }
    }
    for (const e of run.events) {
      if (e.type === 'heal') fx.blow(v3(p.x, p.y, 1), UP, { big: 0.9, colour: '#7dffb0', bits: 9, speed: 2 })
    }
  }

  // ---- The camera ----
  // `view.follow` of the SDK picks the shoulder, minds walls and door frames, and never loses Ray. The shake is ours.
  let back = 3
  function trail(who, yaw, pitch, seconds, distance, more) {
    const eye = view.follow(who, yaw, { pitch, distance, seconds, lens, ...more })
    back = eye.back
    if (shake) view.look({ ...eye, yaw: yaw + Math.sin(performance.now() / 17) * shake * 0.012, pitch: eye.pitch + Math.cos(performance.now() / 13) * shake * 0.01 })
  }
  let lens = 62, away = 2.9
  /** Moves the whole picture by a part of the screen, so that a card does not cover who is in it. */
  function lean(x, y) {
    if (x || y) camera.setViewOffset(innerWidth, innerHeight, -x * innerWidth, -y * innerHeight, innerWidth, innerHeight)
    else if (camera.view?.enabled) camera.clearViewOffset()
  }
  const upright = () => innerWidth < innerHeight && innerWidth <= 700

  /** Where a shot fired now would land: from Ray's eyes, not from the camera. `foe` is set when it would hit. */
  function landing(world, run, x, y, z, yaw, pitch) {
    const s = run.fps, eye = { x, y, z: z + fps.stature(world, s.player).eye }, reach = Math.min(30, world.guns[s.player.gun].range ?? 30), on = fps.aimHelp(world, s, 0).foe, foe = on && s.foes.find(f => f.id === on)
    if (foe) { const far = Math.hypot(foe.x - x, foe.y - y); if (far < reach) return { x: x + Math.cos(yaw) * far, y: y + Math.sin(yaw) * far, z: eye.z + Math.tan(pitch) * far, foe } }
    const hit = fps.trace(world, s, eye, { x: x + Math.cos(yaw) * reach, y: y + Math.sin(yaw) * reach, z: eye.z + Math.tan(pitch) * reach })
    return { x: hit.x, y: hit.y, z: hit.z, foe: null }
  }

  let swing = 0
  /** Which way the legs of somebody who lies here go, how far the body keeps back from what is ahead, and how far the lower legs are up. */
  function roomToLie(world, s, x, y, z, yaw) {
    const { turn, far } = fps.lieRoom(world, s, yaw, { x, y, z }), front = fps.trace(world, s, { x, y, z: z + 0.2 }, { x: x + Math.cos(yaw) * 0.85, y: y + Math.sin(yaw) * 0.85, z: z + 0.2 })
    const shy = clamp(0.85 - Math.hypot(front.x - x, front.y - y), 0, Math.max(0, far - 0.95))
    return { swing: turn, shy, shins: clamp((1.55 + shy - far) * 3, 0, 1) }
  }

  // ---- One frame ----
  let aimAt = null
  function draw(run, old, a, now, dt, calm, spot) {
    const s = run.fps, p = s.player, world = worldOf(run), region = regionOf(run), street = run.at.door === null
    if (enter(run)) old = null
    if (old && (old.moves !== run.moves || !old.fps)) old = null
    const o = old?.fps.player ?? p, x = mix(o.x, p.x, a), y = mix(o.y, p.y, a), z = mix(o.z, p.z, a), yaw = o.yaw + fps.turnTo(o.yaw, p.yaw) * a, pitch = mix(o.pitch, p.pitch, a)
    for (const mesh of crowd) mesh.count = 0
    shake = Math.max(0, shake - dt * 2.6)
    if (street) neon(region, now, calm)
    // A door inside is as open as the rules say, for whoever opened it.
    view.doors(street ? null : (cx, cy) => { const i = world.map.doors.findIndex(d => d.cell === cy * world.map.width + cx); return i < 0 ? 0 : s.doors[i] })

    // Ray. With a foe about they face where they aim and step sideways; else they face where they walk.
    const speed = Math.hypot(p.vx, p.vy), heading = Math.atan2(p.vy, p.vx), down = p.hp <= 0 ? Math.min(1, 0.1 + (KNOCKED - run.wait) / 62) : 0
    const dash = p.dash?.left ? p.dash : null, boot = p.boot === undefined || !p.hp ? 1 : (s.t + a - p.boot) / 26, kicking = boot < 1
    const fights = !dash && (kicking || now - shot < 1400 || p.reload > 0 || s.foes.some(f => f.mode !== 'broken' && f.mode !== 'asleep')), other = talking && people(run).find(w => w.id === talking)
    const face = other ? Math.atan2(other.y - y, other.x - x) : dash ? Math.atan2(dash.y, dash.x) : fights ? yaw : speed > 0.012 ? heading : turned
    turned += fps.turnTo(turned, face) * Math.min(1, dt * (dash || kicking ? 40 : 13))
    // The first shot does not wait for the arms: the gun is up at once.
    if (fired && ray.aim < 0.5) { turned = yaw; ray.aim = 1; ray.seed += 1 }
    const rolling = !!dash, turn = rolling ? 1 - (dash.left - 1 + (1 - a)) / ROLL.ticks : 0, since = (now - shot) / 1000, throws = fights && p.gun === 'canister'
    // A can that flies is no longer in the hand.
    take(throws && since < 0.4 ? null : p.gun)
    // Lying down they keep back from what is right in front of the gun. The legs lie where there is room for them, and up if there is little.
    const low = mix(o.low ?? 0, p.low ?? 0, a), flat = Math.max(0, low - 1), lies = flat ? roomToLie(world, s, x, y, z, turned) : null
    swing = lies ? mix(swing, lies.swing, Math.min(1, dt * 7)) : 0
    lowered = mix(lowered, p.reload ? 0.7 : 0, Math.min(1, dt * 11))
    pose(ray, x - Math.cos(turned + swing) * flat * (lies?.shy ?? 0), y - Math.sin(turned + swing) * flat * (lies?.shy ?? 0), z, turned, now, dt, {
      aim: fights ? 1 : 0, up: pitch - lowered + Math.exp(-since * 11) * (FIRE[p.gun]?.[0] ?? 0), down, talk: other ? 0.5 : 0,
      // From the hip, so that the gun can be seen past Ray's back. A run keeps both hands on a long gun. A gas can is held ready
      // over the shoulder, and is on its way the moment the rules say so.
      kneel: Math.min(low, 2 - low), prone: flat, shins: lies?.shins, swing,
      ...rolling ? { act: 'zombie-crouch', at: 0.5, pace: 0, firm: true, kneel: 0 } : kicking ? { act: 'kick', at: boot < 0.23 ? 0.12 + boot / 0.23 * 0.26 : 0.38 + (boot - 0.23) / 0.77 * 0.5, aim: 0, firm: true } : throws ? { act: 'overhead', at: since < 0.45 ? 0.34 + since * 0.8 : 0.22, upper: true } : flat ? { aim: 1 } : fights && FIRE[p.gun] ? { act: 'rifle-hip-fire', at: 0, upper: true }
        : ray.pace > 1.1 && /pump|smg/.test(p.gun) ? { act: 'rifle-run', at: (ray.walked / 2.2 % 1 + 1) % 1, upper: true } : {},
    })
    if (fired) {
      const [, big, smoke] = FIRE[fired.gun] ?? [], end = big && ray.person.muzzle()
      if (end) { local(end); fx.flash(end, { x: Math.cos(yaw), y: Math.tan(pitch), z: Math.sin(yaw) }, big, { smoke }); for (const hit of fired.hits) fx.tracer(end, hit, '#fff3a0', 0.022) }
      fired = null
    }
    if (rolling) {
      // Head over heels, round the middle of a crouched body.
      const high = 0.52, over = turn * turn * (3 - 2 * turn) * Math.PI * 2
      put(shade, x, z + 0.03, y, 0, 0.42)
      // Curled up they are less deep than tall, so on the back they lie lower.
      tumble.position.set(x, z + high - Math.max(0, -Math.sin(over)) * 0.24, y); tumble.rotation.set(over, HALF - turned, 0, 'YXZ')
      ray.person.root.position.set(0, -high - 0.05, 0); ray.person.root.rotation.y = 0
    } else { tumble.position.set(0, 0, 0); tumble.rotation.set(0, 0, 0) }
    // The view goes down with Ray's eyes.
    const dip = world.player.eye - fps.stature(world, { ...p, low }).eye
    if (other) trail({ x, y, z }, Math.atan2(other.y - y, other.x - x), 0, dt, away * 0.8)
    else trail({ x, y, z }, yaw, pitch, dt, away, { low: dip * 0.75, nearest: mix(1.45, 0.5, flat) })
    lean(other && !upright() ? -0.17 : 0, other && upright() ? -0.2 : 0)

    // Foes. Those who disappear while standing have had enough, and run.
    const alive = new Set()
    s.foes.forEach(f => {
      const id = 'f' + f.id, was = old?.fps.foes.find(b => b.id === f.id) ?? f, c = member(id, LOOKS[f.kind], f.x, f.y), kind = fps.foeKind(world, f)
      alive.add(id)
      const gx = mix(was.x, f.x, a), fy = mix(was.y, f.y, a), fz = mix(was.z, f.z, a), way = was.yaw + fps.turnTo(was.yaw, f.yaw) * a
      if (f.mode === 'broken') return pose(c, gx, fy, fz, way, now, dt, f.id % 3 && !c.look.size ? { act: 'knockback', at: c.fell ? (now - c.fell) / 800 : 1, upper: false, firm: true } : { down: c.fell ? 0.12 + Math.min(0.88, (now - c.fell) / 1300) : 1 })
      const ready = f.mode === 'windup', shoots = kind.role === 'shoot' && !!c.look.who.weapon, k = ready ? 1 - Math.max(0, f.until - s.t - a) / kind.windup : 0, since = (now - c.struck) / 1000
      const charging = f.mode === 'charge' && Math.hypot(p.x - f.x, p.y - f.y) > 1.5
      if (charging) c.charged = true; else if (c.charged) { c.charged = false; c.struck = now }
      // An attack starts with the warning and lands when the rules say so. Who charges keeps the arms up until Ray is in reach, or the run ends.
      const move = c.look.does?.[kind.role], [first, before, lands, last] = BLOWS[move] ?? [], at = !move ? null : ready ? first + k * (before - first) : charging ? before : since < 0.5 ? lands + (last - lands) * since * 2 : null
      const down = mix(was.low ?? 0, f.low ?? 0, a)
      if (f.low && fps.foeInCover(world, s, f)) put(shields, gx, fz + 1.22, fy, Math.atan2(x - gx, y - fy))
      pose(c, gx, fy, fz, way, now, dt, {
        kneel: down, duck: down, ...at !== null && { act: move, at, upper: f.mode === 'charge' || c.pace > 0.3, firm: true }, aim: shoots && (ready || f.mode === 'walk' && (f.sees || f.low)) ? 1 : 0,
        up: shoots ? Math.atan2(p.z - f.z, Math.hypot(p.x - f.x, p.y - f.y)) + Math.exp(-since * 9) * 0.15 + down * 0.5 : 0,
      })
      // Every attack can be seen coming: a light on the gun, or over the head of who has none, that grows and turns white just before.
      if (ready) { const gun = shoots && c.person.muzzle(); fx.glint(gun ? local(gun) : v3(gx, fy, fz + kind.tall + 0.24), calm ? k * 0.7 : k, '#ff3a5a') }
    })
    const ducked = hiding(run), around = [...people(run), ...ducked], buying = around.some(b => b.pays)
    around.forEach((who, i) => {
      const id = 'p' + who.id, c = resident(who, around), far = Math.hypot(x - who.x, y - who.y), to = Math.atan2(y - who.y, x - who.x)
      alive.add(id)
      // A keeper gets up from behind the counter when the shooting stops.
      c.down = mix(c.down ?? +ducked.includes(who), +ducked.includes(who), Math.min(1, dt * 3))
      // Whoever sits stays that way, and only turns the head.
      const face = who.seat ? places.TURN_YAW[who.seat.turn] : who.yaw ?? (far < 6 ? to : c.face ?? to)
      c.face ??= face
      c.face += fps.turnTo(c.face, talking === who.id && !who.seat ? to : face) * Math.min(1, dt * 6)
      // What was bought is in the hands on the way out.
      if (who.holds !== undefined && c.holds !== who.holds) { c.holds = who.holds; c.person.hold(who.holds ? parcel(who.holds) : null) }
      pose(c, who.x, who.y, 0, c.face, now, dt, { talk: talking === who.id || who.pays || who.shop && buying ? 1 : 0, glance: who.seat && far < 6 ? clamp(-fps.turnTo(c.face, to), -1.1, 1.1) : far < 6 ? 0 : Math.sin(now / 1900 + i * 2) * 0.5, sit: who.seat?.high, kneel: c.down, duck: c.down })
    })
    for (const [id, c] of crew) if (!alive.has(id)) {
      c.gone ??= now
      const k = (now - c.gone) / 1300
      if (k > 1 || id[0] === 'p' || c.fell) { c.person.dispose(); crew.delete(id); continue }
      const off = Math.atan2(c.y - y, c.x - x)
      pose(c, c.x + Math.cos(off) * dt * 3.4, c.y + Math.sin(off) * dt * 3.4, c.z, off, now, dt, {})
      c.person.root.scale.setScalar((c.look.size ?? 1) * (1 - Math.max(0, k - 0.7) / 0.3))
    }

    // A ring under whoever has not been searched yet.
    for (const b of run.bodies) put(glow, b.x, world.map.floors[Math.floor(b.y) * world.map.width + Math.floor(b.x)] + 0.04, b.y, 0, 1.5)
    for (const i of s.items) {
      const high = world.map.floors[Math.floor(i.y) * world.map.width + Math.floor(i.x)], lift = calm ? 0.1 : 0.12 + Math.sin(now / 320 + i.x * 3) * 0.05
      put(loot[i.kind], i.x, high + lift, i.y, calm ? 0.6 : now / 900 + i.x, LOOT[i.kind][1] * 1.5)
      put(glow, i.x, high + 0.04, i.y)
    }
    for (const b of s.shots) {
      const bx = b.x + b.vx * (a - 1), by = b.y + b.vy * (a - 1), bz = b.z + b.vz * (a - 1)
      if (b.mine) put(cans, bx, bz, by, now / 90, 1.3, 1.3, 1.3, null, now / 70)
      else {
        // The rules let a bullet go from the middle of a body. Here it leaves the gun, and is on its true way after a few steps.
        const speed = Math.hypot(b.vx, b.vy), gone = (Math.ceil(16 / speed) - b.life + a - 1) * speed, high = FOES[b.by].tall * 0.24 * Math.max(0, 1 - gone / 3)
        if (gone > 0.7) fx.bullet(v3(bx, by, bz + high), v3(b.vx, b.vy, b.vz), b.by === 'subject' ? 1.9 : 1.2, b.by === 'subject' ? ICE[0] : '#ff3a2a')
      }
    }
    for (const m of s.marks) {
      const k = Math.min(1, (s.t + a - m.born) / (m.due - m.born))
      if (m.kind === 'burst') {
        put(zone, m.x, m.z + 0.05, m.y, 0, m.r); put(fill, m.x, m.z + 0.06, m.y, 0, m.r * k); put(edge, m.x, m.z + 0.07, m.y, 0, m.r)
        const by = s.foes.find(f => f.id === m.foe)?.kind, bx = mix(m.from.x, m.x, k), byy = mix(m.from.y, m.y, k), bz = mix(m.from.z, m.z, k) + Math.sin(k * Math.PI) * 1.9
        if (by === 'grenadier') { put(eggs, bx, bz, byy, now / 110, 1.6, 1.6, 1.6, null, now / 80); fx.glint(v3(bx, byy, bz), 0.3 + 0.2 * Math.sin(now / 25), '#ff3a5a') }
        else fx.bullet(v3(bx, byy, bz), v3(m.x - m.from.x, m.y - m.from.y, (0.5 - k) * 6), 2.4, by === 'subject' ? ICE[0] : SLIME[0])
      } else {
        const long = Math.hypot(m.x2 - m.x, m.y2 - m.y), way = Math.atan2(m.x2 - m.x, m.y2 - m.y)
        put(lane, (m.x + m.x2) / 2, m.z + 0.05, (m.y + m.y2) / 2, way, m.r * 2, 1, long)
        put(laneFill, m.x + (m.x2 - m.x) * k / 2, m.z + 0.06, m.y + (m.y2 - m.y) * k / 2, way, m.r * 2, 1, long * k)
      }
    }

    // What stands still and belongs to the story.
    const things = thingsHere(run), box = things.find(t => t.kind === 'case'), plugged = nameAt(run) === 'Sewer' && !run.away
    fixed.phone.visible = street && !run.away
    fixed.phone.position.set(PHONE.x, 0, Math.floor(PHONE.y) + 0.02)
    fixed.switch.visible = plugged
    fixed.switch.position.set(SWITCH.x, 0, Math.floor(SWITCH.y) + 0.02)
    lever.rotation.x = run.step > 2 ? 0.5 : 2.6
    lamp.material.color.set(run.step > 2 ? '#5dff7a' : '#ff1238')
    fixed.locker.visible = nameAt(run) === 'Video Rental' && !run.away
    fixed.locker.position.set(SAFE.x, 0, Math.floor(SAFE.y) - 0.12) // Set into the wall, or a player who leans on it has their head inside.
    fixed.case.visible = !!box
    if (box) fixed.case.position.set(box.x, 0, box.y)
    if (fixed.phone.visible) put(pools, PHONE.x, 0.14, PHONE.y + 0.4, 0, 3, 1, 3, paint.set('#19e6ff'))
    marker.visible = !!spot && p.hp > 0 && !other && Math.hypot(spot.x - x, spot.y - y) > 2.2
    if (marker.visible) {
      const far = Math.hypot(spot.x - x, spot.y - y), big = Math.max(0.24, far * 0.024)
      marker.position.set(spot.x, (street ? 2.7 : 1.72) + big * 0.6 + (calm ? 0 : Math.sin(now / 300) * 0.07), spot.y)
      marker.scale.set(big * 0.8, big, big * 0.8); marker.rotation.y = calm ? 0 : now / 700
    }

    fx.step(dt, camera)
    flush()
    aim(run, landing(world, run, x, y, z, yaw, pitch), now, dt, calm)
  }
  function flush() {
    for (const mesh of crowd) { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true }
    view.draw()
  }

  /** The crosshair sits where the shot lands, which is not the middle of the screen. Round it: reload, the roll coming back,
   *  and an arc that points to where a hit came from. */
  function aim(run, at, now, dt, calm) {
    const p = run.fps.player, n = sight.width, c = n / 2, k = n / 200, gun = worldOf(run).guns[p.gun], since = hurt ? now - hurt.at : 1e9, scale = actors.scale.x
    pen.clearRect(0, 0, n, n)
    rim.style.opacity = !p.hp ? 0.9 : since < 700 ? (calm ? 0.5 : 0.95) * (1 - since / 700) : 0
    if (!p.hp) return
    place.set(at.x * scale, at.z * scale, at.y * scale).project(camera)
    const to = { x: clamp(place.x, -0.9, 0.9) * innerWidth / 2, y: -clamp(place.y, -0.9, 0.9) * innerHeight / 2 }
    // It glides from near to far, quickly enough to be right by the time a finger reacts.
    aimAt = aimAt && Math.hypot(aimAt.x - to.x, aimAt.y - to.y) < 400 ? { x: mix(aimAt.x, to.x, Math.min(1, dt * 24)), y: mix(aimAt.y, to.y, Math.min(1, dt * 24)) } : to
    sight.style.transform = `translate(${aimAt.x.toFixed(1)}px, ${aimAt.y.toFixed(1)}px)`
    if (p.dash?.left) return
    const gap = (p.gun === 'pump' ? 15 : 6) + p.kick * 260
    for (const [colour, thick] of [['rgba(8,2,26,.85)', 7], [now - marked < 130 ? '#ffffff' : at.foe ? '#ff2f5a' : '#5ff5ff', 3.4]]) {
      pen.strokeStyle = colour; pen.lineWidth = thick * k; pen.beginPath()
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { pen.moveTo(c + x * gap * k, c + y * gap * k); pen.lineTo(c + x * (gap + 10) * k, c + y * (gap + 10) * k) }
      pen.moveTo(c - k, c); pen.lineTo(c + k, c); pen.stroke()
    }
    // A bow under the sight while something low hides the player.
    if (cover === 'low' && p.duck) for (const [colour, thick] of [['rgba(0,0,0,.7)', 7], ['#8dffb0', 3.6]]) { pen.strokeStyle = colour; pen.lineWidth = thick * k; pen.beginPath(); pen.arc(c, c, 40 * k, 0.8, Math.PI - 0.8); pen.stroke() }
    if (p.reload) {
      pen.lineWidth = 5 * k; pen.strokeStyle = 'rgba(0,0,0,.6)'; pen.beginPath(); pen.arc(c, c, 24 * k, 0, 7); pen.stroke()
      pen.strokeStyle = '#ffe23d'; pen.beginPath(); pen.arc(c, c, 24 * k, -HALF, -HALF + (1 - (p.reload - run.fps.t) / gun.reload) * Math.PI * 2); pen.stroke()
    }
    if (now - slipped < 500) { pen.globalAlpha = 1 - (now - slipped) / 500; pen.lineWidth = 4 * k; pen.strokeStyle = '#5ff5ff'; pen.beginPath(); pen.arc(c, c, (30 + (now - slipped) / 9) * k, 0, 7); pen.stroke(); pen.globalAlpha = 1 }
    if (since < 900) {
      const way = Math.atan2(hurt.y - p.y, hurt.x - p.x) - p.yaw - HALF
      pen.strokeStyle = `rgba(255,40,80,${1 - since / 900})`; pen.lineWidth = 9 * k; pen.beginPath(); pen.arc(c, c, 82 * k, way - 0.42, way + 0.42); pen.stroke()
    }
  }

  /** The map: the whole city on the street, and inside only what has been seen. */
  function chart(target, run, spot) {
    const s = run.fps, region = regionOf(run), street = run.at.door === null, map = places.mapAt(region, run.at), m = target.getContext('2d'), frame = target.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio), T = places.TILE
    target.width = frame.width * sharp; target.height = frame.height * sharp
    m.scale(sharp, sharp)
    const k = Math.min(frame.width / map.width, frame.height / map.height) * 0.96
    m.translate((frame.width - k * map.width) / 2, (frame.height - k * map.height) / 2)
    const seen = (x, y) => street || s.seen[Math.floor(y) * map.width + Math.floor(x)] === '1'
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
      const t = map.tiles[y][x]
      if (!seen(x, y)) continue
      m.fillStyle = street ? t === T.WALL ? '#5a2f8f' : t === T.ROAD || t === T.PATH || t === T.PLAZA ? '#34305c' : t === T.WATER ? '#1f5f8a' : t === T.TREE ? '#245a4a' : t === T.COVER ? '#6a6690' : '#1d2b3f' : t === T.WALL ? '#19a9c4' : places.walkable(map, x, y) ? '#262450' : '#4b3f78'
      m.fillRect(x * k, y * k, k + 0.5, k + 0.5)
    }
    m.textAlign = 'center'; m.textBaseline = 'middle'; m.lineJoin = 'round'
    const label = (text, x, y, colour, tall) => { m.font = `700 ${tall}px Verdana, sans-serif`; m.lineWidth = 4; m.strokeStyle = '#0b0620'; m.strokeText(text, x * k, y * k); m.fillStyle = colour; m.fillText(text, x * k, y * k) }
    const letters = Math.max(9, Math.min(14, frame.width / 46))
    if (street) region.doors.forEach((d, i) => { if (d.name !== 'House' && d.id !== run.job?.id) label(d.name === 'Sealed Laboratory' ? 'Lab' : d.name, d.hatch ? d.spot.x : d.tile[0] * 2 + 1, (d.hatch ? d.spot.y + 2 : d.tile[1] * 2 + 1) + (d.hatch ? 0 : i % 2 ? 2 : -2), NEON[i % 4], letters) })
    if (street && !run.away) label('☎', PHONE.x, PHONE.y, '#fff', letters * 1.3)
    if (!street) for (const t of thingsHere(run)) if (seen(t.x, t.y)) { if (t.kind === 'stairs') label(t.to > run.at.level ? '▼' : '▲', t.x, t.y, '#ffe23d', letters * 1.3); if (t.kind === 'out') label('Out', t.x, t.y, '#fff', letters) }
    if (spot && seen(spot.x, spot.y)) label('◆', spot.x, spot.y, '#ffe23d', letters * 1.6)
    m.save()
    m.translate(s.player.x * k, s.player.y * k); m.rotate(s.player.yaw)
    const big = Math.max(k * 0.8, 6)
    m.fillStyle = '#ff8a1f'; m.strokeStyle = '#fff'; m.lineWidth = 2
    m.beginPath(); m.moveTo(big * 1.2, 0); m.lineTo(-big * 0.8, big * 0.8); m.lineTo(-big * 0.4, 0); m.lineTo(-big * 0.8, -big * 0.8); m.closePath(); m.fill(); m.stroke()
    m.restore()
  }

  /** A picture of each gun for its button. */
  function icons() {
    const booth = new THREE.Scene(), eye = new THREE.PerspectiveCamera(20, 1.7, 0.01, 10), out = {}, was = renderer.getPixelRatio(), { x, y } = renderer.getSize(new THREE.Vector2())
    booth.add(new THREE.HemisphereLight('#ffffff', '#c9c4ee', 6))
    renderer.toneMappingExposure = 1; renderer.setPixelRatio(1); renderer.setSize(170, 100, false); renderer.setClearColor('#000', 0)
    for (const id of GUN_LIST) {
      const m = new THREE.Mesh(thing(HELD[id]), matter), geometry = m.geometry
      geometry.computeBoundingSphere()
      const { center, radius } = geometry.boundingSphere
      booth.add(m)
      eye.position.set(center.x - radius * 0.7, center.y + radius * 0.5, center.z + radius * 4.6); eye.lookAt(center)
      renderer.render(booth, eye)
      out[id] = renderer.domElement.toDataURL('image/png')
      booth.remove(m)
    }
    renderer.setPixelRatio(was); renderer.setSize(x, y)
    return out
  }
  return {
    react, chart, icons, clear,
    /** True when the map the player is on is the one being shown. */
    ready: run => !busy && shown === keyOf(run),
    /** The same place in another look or quality. Both at once are one piece of work. */
    async dress(run, look, quality) {
      busy = look; shown = ''
      try { folk.restyle(inked(look)); fx.restyle(!!STYLES[look][1].art); await Promise.all([view.restyle(STYLES[look][1]), view.setQuality(quality), folk.setQuality(detail(quality))]); await (everybody = warm()) } finally { busy = null }
      await this.show(run)
    },
    /** Builds the map the player is on. The city is kept while inside, so stepping out is quick. */
    async show(run) {
      const key = keyOf(run), region = run ? regionOf(run) : home, at = run?.at ?? home.start
      busy = key
      try {
        await Promise.all([view.show(region, at), everybody])
        // It is night. Rooms are lit, but not like an operating table.
        renderer.toneMappingExposure = at.door === null ? 1 : 0.62
        if (run) {
          // Everybody here stands in place when the curtain lifts.
          enter(run)
          const here = [...people(run), ...hiding(run)]
          await Promise.all([...here.map(who => resident(who, here)), ...run.fps.foes.map(f => member('f' + f.id, LOOKS[f.kind], f.x, f.y))].map(c => c.person.ready))
        }
        // The graphics chip gets ready behind the curtain too, or the first steps in a new place stand still.
        await view.prepare()
        shown = key
      } finally { busy = null }
    },
    talk(id) { talking = id },
    /** What `coverNow` says, for the sight. */
    covered(now) { cover = now },
    /** The title: Ray in the street, or wherever the game stands, seen from the front. */
    stroll(now, calm, run) {
      const at = run?.at ?? STAGE, region = run ? regionOf(run) : home, who = run ? run.fps.player : STAGE, face = run ? run.fps.player.yaw : HALF
      for (const mesh of crowd) mesh.count = 0
      for (const o of [...Object.values(fixed), marker]) o.visible = false
      for (const c of crew.values()) c.person.root.visible = false
      fx.clear()
      if (at.door === null) neon(region, now, calm)
      take(run?.fps.player.gun ?? 'nailer')
      tumble.position.set(0, 0, 0); tumble.rotation.set(0, 0, 0)
      pose(ray, who.x, who.y, who.z ?? 0, face, now, 0.016, { glance: calm ? 0 : Math.sin(now / 2300) * 0.45 })
      trail(who, face + Math.PI + (calm ? 0.35 : 0.35 + Math.sin(now / 5200) * 0.3), 0.02, 0.016, 2.5)
      lean(upright() ? 0 : 0.2, upright() ? -0.08 : 0)
      flush()
    },
    frame: draw,
    resize(dpr) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(innerWidth, innerHeight)
      camera.aspect = innerWidth / innerHeight
      // A phone held upright sees more up and down, so that it still sees enough to the sides.
      const tall = innerWidth < innerHeight
      lens = tall ? 76 : 60; away = tall ? 3.3 : 2.9
      sight.width = sight.height = Math.round(200 * Math.min(2, devicePixelRatio))
    },
    /** Ray on a canvas, for the pack and the shops. `draw` takes the gun to hold. */
    mirror(canvas) {
      const at = library.portrait({ THREE, renderer, canvas, back: '#1d1140' }), all = new Map()
      return {
        draw(gun, now) {
          if (!all.has(gun)) all.set(gun, folk.make({ ...LOOKS.ray.who, weapon: HELD[gun] }, { moves: [] }))
          const me = all.get(gun)
          me.move({ time: now / 1000, aim: gun === 'canister' ? 0 : 0.34, glance: Math.sin(now / 1900) * 0.3 })
          at.draw(me, 0.45 + Math.sin(now / 2600) * 0.16)
        },
        dispose() { for (const me of all.values()) me.dispose() },
      }
    },
    get canvas() { return renderer.domElement },
    get info() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, people: crew.size + 1, back, aim: aimAt } },
  }
}
/** The one who matters in this fight, while awake: a name and the share of health left. */
export function bossOf(run) {
  const f = run.fps.foes.find(f => (f.kind === 'subject' || f.kind === 'captain' || f.kind === 'hulk' && onJob(run)) && f.mode !== 'broken' && f.mode !== 'asleep')
  return f ? { name: FOES[f.kind].name, part: f.hp / worldOf(run).foes[f.kind].hp } : null
}
/** How people are drawn in each look, and how finely. They are never many or close enough to need the finest. */
const inked = look => library.styleOf('nineties', STYLES[look][1].art), detail = quality => ({ all: quality === 'high' ? 'medium' : quality, lead: { low: 'medium', medium: 'high', high: 'ultra' }[quality] })
/** Somebody who has not done anything yet. */
const still = () => ({ walked: Math.random(), pace: 0, aim: 0, legs: 0, back: false, bent: null, hit: -1e9, struck: -1e9, shot: -1e9, fell: 0, seed: Math.random() * 9 })
/** A thing of our own in the form the people library holds: corners in millimetres, then faces by colour. */
function held(parts, hold, grip, fore) {
  const v = [], f = parts.map(([colour, points]) => { const from = v.length / 3; for (const n of points) v.push(n * 1000); return [colour, ...Array.from({ length: points.length / 3 }, (_, i) => from + i)] })
  return { hold, grip, fore, v, f }
}
