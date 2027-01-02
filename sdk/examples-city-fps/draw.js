// The picture. The SDK's `placesview` draws the town and every room. This file adds who and what moves in them:
// people, bullets, pickups, the gun in hand, the marker and the map. It only reads the state of the rules.
import * as THREE from './three.js'
import { fps, people as library, places, placesview } from './sdk.js'
import { GUN_LIST, STYLES } from './data.js'
import { BOARD, FOES, hiding, home, horseOf, KNOCKED, nameAt, onJob, people, regionOf, SAFE, thingsHere, worldOf } from './rules.js'

const HALF = Math.PI / 2, mix = (a, b, t) => a + (b - a) * t
/** Who each kind of outlaw is: somebody of the people library, what is in their hand, and how large they are. */
const LOOKS = {
  knife: { who: { look: 'west-bandit', weapon: 'knife' } }, gunman: { who: { look: 'west-outlaw', weapon: 'revolver' } },
  bomber: { who: { look: 'west-prospector', weapon: 'dynamite', dye: [0.55, 0.7] } }, bruiser: { who: { look: 'victorian-bruiser', weapon: 'wood-axe' }, size: 1.14 },
  leader: { who: { look: 'victorian-inspector', weapon: 'winchester' }, size: 1.04 }, harrow: { who: { ready: 'ringmaster', weapon: 'magnum-revolver', quality: 'lead' }, size: 1.1 },
}
/** Those on horseback: one body with the horse. When he falls he is somebody on foot, and the horse runs off without him. */
const RIDERS = [
  { who: { animal: 'painted-mounted-outlaw' }, gun: 'winchester', horse: 'painted-horse-coal', off: 'painted-outlaw' }, { who: { animal: 'painted-mounted-cowboy' }, gun: 'revolver', horse: 'painted-horse-bay', off: 'painted-cowboy' },
].map(r => ({ ...r, shade: 0.8, gait: 3.4 }))
const MINE = { who: { animal: 'painted-horse-buckskin' }, shade: 0.8, gait: 3.4 }
/** How far the middle of a horse is ahead of the saddle, in squares. */
const AHEAD = 0.42
const MOVES = ['dagger-stab', 'overhead', 'knockback'], NAMED = { 'west-deputy': 'nineties-office-woman' }
const HELD = { revolver: 'revolver', shotgun: 'shotgun', rifle: 'winchester', dynamite: 'dynamite' }
/** The model of each pickup and how big it lies there. */
const LOOT = { coins: ['coins', 1], wallet: ['sack', 0.8], purse: ['sack', 1.3], tonic: ['bottle-oil', 1.2], shells: ['ammo', 1.8], rounds: ['ammocan', 1] }

export async function painter(host, sight, rim, look, quality) {
  const [view, goods] = await Promise.all([
    placesview.createPlaceView(host, { THREE, GLTFLoader: THREE.GLTFLoader, quality, style: STYLES[look][1] }), fetch('./art/models/goods.json').then(r => r.json()),
  ])
  const { renderer, camera, actors } = view, pen = sight.getContext('2d')
  // Everybody comes from the SDK's people library, drawn the way the town is. The crowd has a lighter High, and `lead`, which is your own hands
  // and Harrow, is a step finer than the crowd in every setting.
  const STICK = [['#c0341d', new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8)], ['#e8dcc0', new THREE.CylinderGeometry(0.031, 0.031, 0.05, 8)], ['#3a3028', new THREE.BoxGeometry(0.01, 0.09, 0.01).translate(0, 0.16, 0)]]
  const drawn = look => library.styleOf('west', STYLES[look][1].art), detail = quality => ({ all: quality === 'high' ? 'medium' : quality, lead: { low: 'medium', medium: 'high', high: 'ultra' }[quality] })
  const folk = await library.loadPeople({ THREE, GLTFLoader: THREE.GLTFLoader, renderer: view.renderer, art: './art/townspeople/', style: drawn(look), quality: detail(quality), weapons: { dynamite: held(STICK, 'one', [0, -0.05]) } })
  /** Those without a name, for the street, the shops and the houses. */
  const townsfolk = folk.dealt({ era: 'west', role: 'civilian', count: 18, seed: 12 })
  // Every outfit is made ready before anybody needs it, so nobody comes late to a shop or a fight. The town loads at the same time: `show` waits for both.
  const warm = () => folk.prepare([...folk.looks({ era: 'west' }).map(look => ({ look })), ...Object.values(LOOKS).map(l => l.who)].map(who => ({ who, moves: who.weapon ? MOVES : [] })))
  let everybody = warm(), saddled = false
  // Horses come later than people in every game, so they load when the first place is there.
  const stable = () => { if (!saddled) { saddled = true; folk.prepare([MINE, ...RIDERS, ...RIDERS.flatMap(r => [{ who: { animal: r.horse } }, { who: { ready: r.off }, moves: ['knockback'] }])].map(({ who, moves = [] }) => ({ who, moves }))).catch(() => { saddled = false }) } }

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
  const own = {
    dynamite: [['#c0341d', pointsOf(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8), 0, 0.08, 0)], ['#e8dcc0', pointsOf(new THREE.CylinderGeometry(0.031, 0.031, 0.05, 8), 0, 0.08, 0)], ['#3a3028', box(0.01, 0.09, 0.01, 0, 0.24, 0)]],
    coins: [0, 1, 2, 3].map(i => ['#ffc93c', pointsOf(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 12), Math.sin(i * 2) * 0.02 + (i > 2 ? 0.12 : 0), i > 2 ? 0.02 : 0.02 + i * 0.026, Math.cos(i * 3) * 0.02)]),
    board: [['#5b3a22', box(1.5, 0.95, 0.05, 0, 1.15, 0)], ['#7c5231', box(1.38, 0.83, 0.05, 0, 1.15, 0.01)], ...[-0.44, 0, 0.44].flatMap((x, i) => [['#f3e4bd', box(0.35, 0.5, 0.02, x, 1.15 + (i % 2) * 0.05, 0.04)], ['#7a2a18', box(0.25, 0.06, 0.02, x, 1.31 + (i % 2) * 0.05, 0.05)], ['#6d5a40', box(0.25, 0.03, 0.02, x, 1.16 + (i % 2) * 0.05, 0.05)], ['#6d5a40', box(0.25, 0.03, 0.02, x, 1.08 + (i % 2) * 0.05, 0.05)]])],
    locker: [['#3f5a4a', box(0.72, 1.5, 0.42, 0, 0.75, 0)], ['#2f4538', box(0.3, 1.32, 0.02, -0.17, 0.77, 0.215)], ['#2f4538', box(0.3, 1.32, 0.02, 0.17, 0.77, 0.215)], ['#d8a233', box(0.04, 0.16, 0.04, -0.05, 0.8, 0.23)], ['#d8a233', box(0.04, 0.16, 0.04, 0.05, 0.8, 0.23)], ['#2b3f34', box(0.78, 0.06, 0.48, 0, 1.51, 0)]],
    strongbox: [['#4a4f57', box(0.7, 0.42, 0.44, 0, 0.21, 0)], ['#d8a233', box(0.72, 0.05, 0.46, 0, 0.36, 0)], ['#d8a233', box(0.08, 0.44, 0.46, -0.22, 0.22, 0)], ['#d8a233', box(0.08, 0.44, 0.46, 0.22, 0.22, 0)], ['#22252a', box(0.12, 0.14, 0.03, 0, 0.26, 0.23)]],
  }
  const made = new Map()
  /** A thing by name: one of ours, or one of the builder's goods, which come in millimetres. */
  function thing(name) {
    if (!made.has(name)) made.set(name, solid(own[name] ?? goods[name].f.map(([colour, ...f]) => [colour.replace('*', '').replace(/^T$/, '#a5855a'), f.flatMap(i => [goods[name].v[i * 3] / 1000, goods[name].v[i * 3 + 1] / 1000, goods[name].v[i * 3 + 2] / 1000])])))
    return made.get(name)
  }
  const plain = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })
  const matter = plain(), flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, fog: false, toneMapped: false })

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
  const shade = many(disc, flat('#1a0f08', 0.36), 40), glow = many(new THREE.RingGeometry(0.2, 0.27, 20).rotateX(-HALF), flat('#ffd76a', 0.85), 60)
  // A shield over whoever is down behind something.
  const crest = document.createElement('canvas'); crest.width = crest.height = 72
  { const c = crest.getContext('2d'); c.scale(3, 3); c.lineWidth = 2; c.strokeStyle = '#101822'; c.fillStyle = '#f4f7ff'; const p = new Path2D(fps.SHIELD); c.fill(p); c.stroke(p) }
  const shields = many(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(crest), transparent: true, depthWrite: false, fog: false, toneMapped: false }), 14)
  let cover = null
  const zone = many(disc, flat('#d42410', 0.3), 14), fill = many(disc, flat('#ff3a14', 0.42), 14), edge = many(new THREE.RingGeometry(0.93, 1, 36).rotateX(-HALF), flat('#ff2a08'), 14)
  const lane = many(square, flat('#d42410', 0.32), 8), laneFill = many(square, flat('#ff3a14', 0.45), 8)
  const fx = placesview.createEffects({ THREE, parent: actors, drawn: !!STYLES[look][1].art })
  const sticks = many(thing('dynamite'), matter, 12), fixed = { board: new THREE.Mesh(thing('board'), matter), strongbox: new THREE.Mesh(thing('strongbox'), matter), locker: new THREE.Mesh(thing('locker'), matter) }
  actors.add(...Object.values(fixed))
  // The marker is drawn over walls, so the way is never lost.
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0.88, depthTest: false, fog: false, toneMapped: false }))
  marker.renderOrder = 9
  actors.add(marker)

  // ---- The gun in hand: somebody without a head who hangs on the camera, so the hands close on the gun as they do for everybody. ----
  // They are half as large and half as far away. That looks the same, and does not reach into walls.
  const grip = new THREE.Group(), hand = {}, spot3 = new THREE.Vector3(), way3 = new THREE.Vector3(), turned = new THREE.Quaternion()
  camera.add(grip)
  /** Where the end of the barrel is, seen from the eye: to the right, up, ahead. */
  const SIGHTS = { revolver: [0.1, -0.15, 0.56], shotgun: [0.1, -0.14, 0.8], rifle: [0.1, -0.13, 0.86], dynamite: [0.2, -1.33, 0.12] }
  for (const id of GUN_LIST) {
    const g = hand[id] = new THREE.Group(), me = folk.make({ look: 'west-sheriff', weapon: HELD[id], quality: 'lead' }, { headless: true, moves: id === 'dynamite' ? ['overhead'] : [] })
    me.root.rotation.y = Math.PI; g.add(me.root); g.visible = false; g.me = me
    grip.add(g)
  }
  /** The sheriff's own legs, for a kick. */
  const leg = folk.make({ look: 'west-sheriff', quality: 'lead' }, { headless: 'legs', moves: ['kick'] })
  leg.root.visible = false; actors.add(leg.root)
  const settle = () => Promise.all([leg.ready, ...GUN_LIST.map(async id => {
    const { me } = hand[id], [x, y, z] = SIGHTS[id]
    await me.ready
    me.root.position.set(0, 0, 0); me.move({ time: 0, aim: 1 })
    const end = me.muzzle()
    if (end) { grip.updateWorldMatrix(true, false); grip.worldToLocal(end); me.root.position.set(x - end.x, y - end.y, -z - end.z) } else me.root.position.set(x, y, -z)
  })])
  everybody = everybody.then(settle)
  everybody.catch(() => {})

  /** Something carried home: upright, in front of the hand. */
  function parcel(name) {
    const o = new THREE.Group(), m = new THREE.Mesh(thing(name), matter)
    m.rotation.x = -HALF * 0.8; m.position.set(0.02, -0.06, 0.02)
    o.add(m)
    return o
  }

  // ---- People, kept while the player is on one map ----
  let crew = new Map(), scene = null, shown = '', busy = null
  let hurt = null, shot = -1e9, swapped = -1e9, marked = -1e9, tool = '', eyeZ = null, rush = 0, thrown = -1e9, shake = 0, talking = null, saddle = null, slip = null, seenAt = null, side = 0
  const keyOf = run => run ? `${regionOf(run).town.seed}/${run.at.door ?? 'street'}/${run.at.level}` : `${home.town.seed}/street/0`
  function clear() {
    for (const c of crew.values()) c.person.dispose()
    crew = new Map(); scene = null; fx.clear(); hurt = null; shot = swapped = marked = -1e9; tool = ''; eyeZ = null; shake = 0; saddle = slip = seenAt = null
  }
  function member(id, look, x, y, now) {
    let c = crew.get(id)
    if (!c) {
      const person = folk.make(look.who, { moves: look.moves ?? (look.who.weapon ? MOVES : []) })
      person.root.scale.setScalar(look.size ?? 1)
      if (id[0] === 'f') person.tint(1, 1, 0.999) // A coat of paint of their own from the start, or the first hit has to wait for one.
      actors.add(person.root)
      crew.set(id, c = { person, look, x, y, foe: id[0] === 'f', walked: Math.random(), pace: 0, aim: 0, hit: -1e9, struck: -1e9, shot: -1e9, fell: 0, born: now, seed: Math.random() * 9 })
    }
    return c
  }
  /** A townsperson. Somebody without a name never wears what a named one in the room wears. */
  function resident(who, all, now) {
    let i = who.n
    if (!who.look) while (all.some(o => o.look === townsfolk[i % townsfolk.length].look)) i++
    return member('p' + who.id, { who: who.look ? { look: who.look, seed: 7, ...NAMED[who.look] && { head: NAMED[who.look] } } : townsfolk[i % townsfolk.length] }, who.x, who.y, now)
  }
  /** Moves a person to where the rules say, and works out the walk from how far that is. */
  function pose(c, x, y, z, yaw, now, dt, more) {
    const far = Math.hypot(x - c.x, y - c.y), { look, person } = c
    c.walked += far < 1 ? far : 0
    c.pace = mix(c.pace, dt ? Math.min(1.9, far / dt / (look.gait ?? 2.1)) : 0, Math.min(1, dt * 9))
    c.x = x; c.y = y; c.z = z; c.yaw = yaw
    c.aim = mix(c.aim, more.aim ?? 0, Math.min(1, dt * 13))
    const since = (now - c.hit) / 260
    person.root.position.set(x, z, y)
    person.root.rotation.y = HALF - yaw
    person.move({ time: now / 1000 + c.seed, walked: c.walked, pace: c.pace, ...more, aim: c.aim, hurt: since < 1 ? 1 - since : 0 })
    const [r, g, b] = view.lightAt(x, y), lit = now - c.hit < 90 || now - c.shot < 55 ? 1.8 : 1
    person.tint(...view.inked([r * lit, g * lit, b * lit], c.foe && lit === 1))
    if (!c.fell) put(shade, x, z + 0.03, y, HALF - yaw, (look.shade ? 0.45 : 0.36) * (look.size ?? 1), 1, look.shade ?? 0.36 * (look.size ?? 1))
  }
  /** A horse without a rider gallops off, along the street and round the houses, and is gone a few seconds later. */
  function bolt(c, walls, wide, dt) {
    const open = yaw => [0.9, 1.8, 2.7].every(d => !walls[Math.floor(c.y + Math.sin(yaw) * d) * wide + Math.floor(c.x + Math.cos(yaw) * d)])
    const turn = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2].find(by => open(c.yaw + by)) ?? 3
    const yaw = c.yaw + Math.max(-4 * dt, Math.min(4 * dt, turn)), go = dt * 8.5
    return [c.x + Math.cos(yaw) * go, c.y + Math.sin(yaw) * go, yaw]
  }
  /** From the map to the scene: the third number of the map is the height. */
  const v3 = (x, y, z) => ({ x, y: z, z: y })
  const local = v => actors.worldToLocal(v)
  /** Takes in what happened in one tick. */
  function react(run, now, calm) {
    const s = run.fps, p = s.player
    for (const e of s.events) {
      const at = v3(e.x, e.y, e.z), back = v3(p.x - e.x, p.y - e.y, p.z + 1.1 - e.z)
      if (e.type === 'shot') {
        shot = now; if (!calm) shake = Math.max(shake, e.kind === 'shotgun' ? 0.5 : 0.25)
        const end = p.gun !== 'dynamite' && hand[p.gun].me.muzzle()
        if (end) fx.flash(local(end), way3.set(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(turned)), p.gun === 'shotgun' ? 0.62 : 0.42, { smoke: p.gun === 'shotgun' ? 0.7 : 0.35 })
      }
      if ((e.type === 'spark' || e.type === 'hit') && shot === now && p.gun !== 'dynamite') { const end = hand[p.gun].me.muzzle(); if (end) fx.tracer(local(end), at, '#fff0c8', 0.018) }
      if (e.type === 'spark') fx.impact(at, back)
      if (e.type === 'hit') { marked = now; const c = crew.get('f' + e.foe); if (c) c.hit = now; fx.blow(at, { x: -back.x, y: 1, z: -back.z }, { big: 0.55, colour: '#ffb347', bits: 6 }); fx.dust(at, 2, 0.6, '#e9d8b4') }
      if (e.type === 'break') { const c = crew.get('f' + e.foe); if (c) c.fell = now; fx.dust(v3(e.x, e.y, 0.1), 7, 1.3) }
      if (e.type === 'attack') { const c = crew.get('f' + e.foe); if (c) { c.struck = now; const arm = c.look.gun ?? c.look.who.weapon, gun = /revolver|winchester/.test(arm) && c.person.muzzle(); if (gun) { c.shot = now; fx.flash(local(gun), { x: Math.cos(c.yaw), y: 0, z: Math.sin(c.yaw) }, arm === 'winchester' ? 1.15 : 0.95) } } }
      if (e.type === 'burst') { fx.burst(v3(e.x, e.y, e.z + 0.25), 1.5); if (!calm) shake = Math.max(shake, Math.max(0, 1.6 - Math.hypot(e.x - p.x, e.y - p.y) / 7)) }
      if (e.type === 'hurt') hurt = { x: e.x, y: e.y, at: now }
    }
  }

  // ---- One frame ----
  /** With `only` everybody takes their place and nothing is drawn. */
  function draw(run, old, a, now, dt, calm, spot, only = false) {
    const s = run.fps, p = s.player, world = worldOf(run)
    if (scene !== run.moves) { clear(); scene = run.moves; old = null }
    if (old && (old.moves !== run.moves || !old.fps)) old = null
    const o = old?.fps.player ?? p, from = !o.ride === !p.ride ? o : p, atX = mix(from.x, p.x, a), atY = mix(from.y, p.y, a), yaw = o.yaw + fps.turnTo(o.yaw, p.yaw) * a, pitch = mix(o.pitch, p.pitch, a), speed = Math.hypot(p.vx, p.vy) / 0.06
    // Getting on and off is a short swing and not a jump.
    if (saddle !== !!p.ride) { if (saddle !== null && seenAt && !calm) slip = { x: seenAt.x - atX, y: seenAt.y - atY, at: now }; saddle = !!p.ride }
    const swing = slip ? Math.max(0, 1 - (now - slip.at) / 320) ** 2 : 0, x = atX + (slip?.x ?? 0) * swing, y = atY + (slip?.y ?? 0) * swing
    seenAt = { x, y }
    for (const mesh of crowd) mesh.count = 0
    const down = p.hp <= 0 ? Math.min(1, (KNOCKED - run.wait) / 34) : 0, high = fps.stature(world, p).eye * (1 - down * 0.72) + mix(o.z, p.z, a)
    eyeZ = eyeZ === null || calm ? high : mix(eyeZ, high, Math.min(1, dt * 14))
    shake = Math.max(0, shake - dt * 2.6)
    side = mix(side, p.ride ? 1 : 0, Math.min(1, dt * 7))
    rush = mix(rush, p.fast && !p.ride ? 1 : 0, Math.min(1, dt * 9))
    const bob = calm ? 0 : p.ride ? Math.sin(now / (p.fast ? 64 : 82)) * Math.min(0.045, speed * 0.02) : Math.sin(now / (95 - rush * 22)) * (0.014 + rush * 0.014) * Math.min(1, speed)
    view.look({ x, y, z: eyeZ + bob, yaw: yaw + (shake ? Math.sin(now / 17) * shake * 0.012 : 0), pitch: pitch + (shake ? Math.cos(now / 13) * shake * 0.01 : 0) })
    if (down) camera.rotateZ(down * 0.5)

    // Foes. Those who disappear while standing have had enough, and run.
    const alive = new Set()
    s.foes.forEach(f => {
      const rider = f.kind === 'rider' && RIDERS[f.id % RIDERS.length], off = rider && f.mode === 'broken', id = 'f' + f.id + (off ? 'off' : ''), was = old?.fps.foes.find(b => b.id === f.id) ?? f
      const fresh = off && !crew.has(id) && crew.get('f' + f.id), c = member(id, off ? { who: { ready: rider.off }, moves: ['knockback'] } : rider || LOOKS[f.kind], f.x, f.y, now), kind = fps.foeKind(world, f)
      // The rider comes off, and his horse goes on.
      if (fresh) { c.fell = now; const h = member('h' + f.id, { who: { animal: rider.horse }, shade: 0.8, gait: 3.4 }, fresh.x, fresh.y, now); Object.assign(h, { yaw: f.yaw, z: f.z, walked: fresh.walked, pace: fresh.pace, loose: true }) }
      alive.add(id)
      const gx = mix(was.x, f.x, a), gy = mix(was.y, f.y, a), gz = mix(was.z, f.z, a), turn = was.yaw + fps.turnTo(was.yaw, f.yaw) * a
      if (off) { const k = c.fell ? Math.min(1, (now - c.fell) / 420) : 1; return pose(c, gx, gy, gz + 0.8 * (1 - k * k), turn, now, dt, { act: 'knockback', at: c.fell ? Math.min(1, (now - c.fell) / 800) : 1 }) }
      if (f.mode === 'broken') return pose(c, gx, gy, gz, turn, now, dt, f.id % 3 ? { act: 'knockback', at: c.fell ? (now - c.fell) / 800 : 1 } : { down: c.fell ? 0.12 + Math.min(0.88, (now - c.fell) / 1300) : 1 })
      const windup = f.mode === 'windup', shoots = kind.role === 'shoot', k = windup ? 1 - Math.max(0, f.until - s.t - a) / kind.windup : 0, since = (now - c.struck) / 1000
      if (f.mode === 'charge') c.charged = true; else if (c.charged) { c.charged = false; c.struck = now }
      const after = (from, to, long) => since < long ? from + (to - from) * since / long : null
      let act = {}
      if (rider) { const at = windup ? k * 0.3 : after(0.32, 0.95, 0.55); if (at !== null) act = { swing: at } }
      // A blow starts with the warning and lands when the rules say so.
      if (kind.role === 'rush') { const at = windup ? 0.06 + k * 0.26 : after(0.34, 0.85, 0.5); if (at !== null) act = { act: 'dagger-stab', at, upper: c.pace > 0.3 } }
      if (kind.role === 'lob') { const at = windup ? 0.04 + k * 0.34 : after(0.42, 0.85, 0.5); if (at !== null) act = { act: 'overhead', at } }
      if (kind.role === 'brute') { const at = windup ? 0.04 + k * 0.32 : f.mode === 'charge' ? 0.36 : after(0.4, 0.9, 0.55); if (at !== null) act = { act: 'overhead', at, upper: f.mode === 'charge' } }
      const down = mix(was.low ?? 0, f.low ?? 0, a)
      if (f.low && fps.foeInCover(world, s, f)) put(shields, gx, gz + 1.22, gy, Math.atan2(x - gx, y - gy))
      const level = Math.atan2(p.z - f.z, Math.hypot(p.x - f.x, p.y - f.y)), kick = shoots ? Math.exp(-since * 9) * 0.42 : 0
      pose(c, gx, gy, gz, turn, now, dt, { ...act, kneel: down, duck: down, aim: shoots && (windup || f.mode === 'walk' && (f.sees || f.low)) ? 1 : 0, up: level + kick + down * 0.5 })
      // A lit fuse, a glint on the gun: every attack can be seen coming.
      if (windup) { const end = c.person.muzzle(); if (end) fx.glint(local(end), calm ? k * 0.7 : k) }
    })
    // The sheriff's own horse: where it stands, or right under the eye.
    const horse = run.at.door !== null ? null : p.ride ? { x: atX, y: atY, yaw: (from.ride ?? p.ride).yaw + fps.turnTo((from.ride ?? p.ride).yaw, p.ride.yaw) * a } : horseOf(run)
    if (horse) {
      const hx = horse.x + Math.cos(horse.yaw) * AHEAD, hy = horse.y + Math.sin(horse.yaw) * AHEAD, c = member('h0', MINE, hx, hy, now), z = p.ride ? mix(o.z, p.z, a) - 0.05 : fps.floorAt(world.map, horse.x, horse.y)
      alive.add('h0')
      pose(c, hx, hy, z, horse.yaw, now, dt, { glance: p.ride || calm ? 0 : Math.sin(now / 2300) * 0.5 })
    }
    const ducked = hiding(run), around = [...people(run), ...ducked]
    around.forEach((who, i) => {
      const id = 'p' + who.id, c = resident(who, around, now), far = Math.hypot(x - who.x, y - who.y), to = Math.atan2(y - who.y, x - who.x)
      alive.add(id)
      // A keeper gets up from behind the counter when the shooting stops.
      c.down = mix(c.down ?? +ducked.includes(who), +ducked.includes(who), Math.min(1, dt * 3))
      // Whoever sits stays that way, and only turns the head.
      const face = who.seat ? places.TURN_YAW[who.seat.turn] : who.yaw ?? (far < 6 ? to : c.face ?? to)
      c.face ??= face
      c.face += fps.turnTo(c.face, talking === who.id && !who.seat ? to : face) * Math.min(1, dt * 6)
      // What was bought is in the hands on the way out.
      if (who.holds !== undefined && c.holds !== who.holds) { c.holds = who.holds; c.person.hold(who.holds ? parcel(who.holds) : null) }
      const buying = around.some(b => b.pays)
      pose(c, who.x, who.y, 0, c.face, now, dt, { talk: talking === who.id || who.pays || who.shop && buying ? 1 : 0, glance: who.seat && far < 6 ? Math.max(-1.1, Math.min(1.1, -fps.turnTo(c.face, to))) : far < 6 ? 0 : Math.sin(now / 1900 + i * 2) * 0.5, sit: who.seat?.high, kneel: c.down, duck: c.down })
    })
    for (const [id, c] of crew) if (!alive.has(id)) {
      c.gone ??= now
      const rides = c.loose || c.look.horse, k = (now - c.gone) / (rides ? 5000 : 1300)
      if (k > 1 || id[0] === 'p' || c.fell) { c.person.dispose(); crew.delete(id); continue }
      if (rides) { const [bx, by, turned] = bolt(c, world.map.walls, world.map.width, dt); pose(c, bx, by, c.z, turned, now, dt, {}) }
      else { const away = Math.atan2(c.y - y, c.x - x); pose(c, c.x + Math.cos(away) * dt * 3.4, c.y + Math.sin(away) * dt * 3.4, c.z, away, now, dt, {}) }
      c.person.root.scale.setScalar((c.look.size ?? 1) * (1 - Math.max(0, k - (rides ? 0.9 : 0.7)) / (rides ? 0.1 : 0.3)))
    }

    // A ring under whoever has not been searched yet.
    for (const b of run.bodies) put(glow, b.x, world.map.floors[Math.floor(b.y) * world.map.width + Math.floor(b.x)] + 0.04, b.y, 0, 1.5)
    for (const i of s.items) {
      const z = world.map.floors[Math.floor(i.y) * world.map.width + Math.floor(i.x)], lift = calm ? 0.1 : 0.12 + Math.sin(now / 320 + i.x * 3) * 0.05, big = LOOT[i.kind][1] * 1.5
      put(loot[i.kind], i.x, z + lift, i.y, calm ? 0.6 : now / 900 + i.x, big)
      put(glow, i.x, z + 0.04, i.y)
    }
    for (const b of s.shots) {
      const bx = b.x + b.vx * (a - 1), by = b.y + b.vy * (a - 1), bz = b.z + b.vz * (a - 1)
      if (b.mine) put(sticks, bx, bz, by, now / 90, 1.3, 1.3, 1.3, null, now / 70)
      else fx.bullet(v3(bx, by, bz), v3(b.vx, b.vy, b.vz), 1.15)
    }
    for (const m of s.marks) {
      const k = Math.min(1, (s.t + a - m.born) / (m.due - m.born))
      if (m.kind === 'burst') {
        put(zone, m.x, m.z + 0.05, m.y, 0, m.r); put(fill, m.x, m.z + 0.06, m.y, 0, m.r * k); put(edge, m.x, m.z + 0.07, m.y, 0, m.r)
        const sx = mix(m.from.x, m.x, k), sy = mix(m.from.y, m.y, k), sz = mix(m.from.z, m.z, k) + Math.sin(k * Math.PI) * 1.9
        put(sticks, sx, sz, sy, now / 110, 1.6, 1.6, 1.6, null, now / 80)
        fx.glint(v3(sx, sy, sz + 0.2), 0.3 + 0.2 * Math.sin(now / 25), '#ffb52e')
      } else {
        const long = Math.hypot(m.x2 - m.x, m.y2 - m.y), way = Math.atan2(m.x2 - m.x, m.y2 - m.y)
        put(lane, (m.x + m.x2) / 2, m.z + 0.05, (m.y + m.y2) / 2, way, m.r * 2, 1, long)
        put(laneFill, m.x + (m.x2 - m.x) * k / 2, m.z + 0.06, m.y + (m.y2 - m.y) * k / 2, way, m.r * 2, 1, long * k)
      }
    }

    // What stands still and belongs to the job.
    const things = thingsHere(run), safe = things.find(t => t.kind === 'strongbox')
    fixed.board.visible = nameAt(run) === 'Sheriff' && !run.away
    fixed.board.position.set(BOARD.x, 0, Math.floor(BOARD.y) + 0.08)
    fixed.locker.visible = fixed.board.visible
    fixed.locker.position.set(SAFE.x, 0, Math.floor(SAFE.y) - 0.12) // Set into the wall, or a player who leans on it has their head inside.
    fixed.strongbox.visible = !!safe
    if (safe) fixed.strongbox.position.set(safe.x, 0, safe.y)
    marker.visible = !!spot && p.hp > 0 && Math.hypot(spot.x - x, spot.y - y) > 2.2
    if (marker.visible) {
      const far = Math.hypot(spot.x - x, spot.y - y), big = Math.max(0.26, far * 0.026)
      marker.position.set(spot.x, (run.at.door === null ? 2.6 : 1.72) + big * 0.6 + (calm ? 0 : Math.sin(now / 300) * 0.07), spot.y)
      marker.scale.set(big * 0.8, big, big * 0.8); marker.rotation.y = calm ? 0 : now / 700
    }

    // The gun: it swings with the step, kicks, dips for a reload and comes up when changed.
    const scale = actors.scale.x
    if (tool !== p.gun) { tool = p.gun; swapped = now }
    for (const id of GUN_LIST) hand[id].visible = id === p.gun && p.hp > 0 && !(id === 'dynamite' && !(p.ammo.dynamite > 0))
    const kick = Math.max(0, 1 - (now - shot) / (p.gun === 'shotgun' ? 260 : 170)), rise = Math.min(1, (now - swapped) / 190), tall = innerWidth < innerHeight, sway = calm ? 0 : Math.sin(now / 190) * 0.007 * Math.min(1, speed)
    grip.scale.setScalar(scale * 0.5)
    grip.position.set((tall ? -0.06 : 0) + sway, -(1 - rise) * 0.3 - (p.reload ? 0.12 : 0) - Math.abs(sway) * 0.6, kick * 0.07).multiplyScalar(scale * 0.5)
    // On the run the gun is down and across.
    grip.position.y -= rush * 0.05 * scale; grip.position.x -= rush * 0.03 * scale
    // In the saddle it is held to the side, clear of the horse's neck.
    grip.position.x += side * (tall ? 0.028 : 0.066)
    grip.rotation.set(kick * 0.16 + (p.reload ? -0.42 : 0) - rush * 0.3, (tall ? 0.02 : 0.05) + rush * 0.55, 0)
    // The boot comes up from below, and is gone in under half a second.
    const boot = p.boot === undefined || p.hp <= 0 || p.ride ? 1 : (s.t + a - p.boot) / 26
    leg.root.visible = boot < 1
    if (boot < 1) {
      leg.root.position.set(x + Math.cos(yaw) * 0.16, eyeZ - 1.08, y + Math.sin(yaw) * 0.16); leg.root.rotation.y = HALF - yaw
      leg.move({ time: now / 1000, act: 'kick', at: boot < 0.23 ? 0.12 + boot / 0.23 * 0.26 : 0.38 + (boot - 0.23) / 0.77 * 0.5 })
      const [r, g, b] = view.lightAt(x, y); leg.tint(...view.inked([Math.max(0.3, r), Math.max(0.3, g), Math.max(0.3, b)]))
    }
    const [r, g, b] = view.lightAt(x, y), lit = now - shot < 55 ? 1.7 : 1, mine = hand[p.gun].me
    // Nobody can see what is in the hand in a dark room, so it keeps a little light of its own.
    mine.tint(...view.inked([Math.max(0.3, r) * lit, Math.max(0.3, g) * lit, Math.max(0.3, b) * lit]))
    const since = (now - shot) / 420
    mine.move({ time: now / 1000, aim: 1, up: 0, ...p.gun === 'dynamite' && { act: 'overhead', at: since < 1 ? 0.36 + since * 0.4 : 0.1 } })
    if (only) return
    fx.step(dt, camera)
    for (const mesh of crowd) { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true }
    view.draw()
    aim(run, now, calm)
  }

  /** Crosshair, reload ring and the arc that points to where a hit came from. */
  function aim(run, now, calm) {
    const p = run.fps.player, n = sight.width, c = n / 2, k = n / 200, gun = worldOf(run).guns[p.gun], since = hurt ? now - hurt.at : 1e9
    pen.clearRect(0, 0, n, n)
    rim.style.opacity = !p.hp ? 0.9 : since < 700 ? (calm ? 0.5 : 0.95) * (1 - since / 700) : 0
    if (!p.hp) return
    const gap = (p.gun === 'shotgun' ? 15 : 5) + p.kick * 260
    for (const [colour, thick] of [['rgba(0,0,0,.75)', 5], [now - marked < 130 ? '#ff5a3c' : '#ffffff', 2.4]]) {
      pen.strokeStyle = colour; pen.lineWidth = thick * k; pen.beginPath()
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { pen.moveTo(c + x * gap * k, c + y * gap * k); pen.lineTo(c + x * (gap + 8) * k, c + y * (gap + 8) * k) }
      pen.stroke()
    }
    // A bow under the sight while something low hides the player.
    if (cover === 'low' && p.duck) for (const [colour, thick] of [['rgba(0,0,0,.7)', 7], ['#8dffb0', 3.6]]) { pen.strokeStyle = colour; pen.lineWidth = thick * k; pen.beginPath(); pen.arc(c, c, 40 * k, 0.8, Math.PI - 0.8); pen.stroke() }
    if (p.reload) {
      pen.lineWidth = 5 * k; pen.strokeStyle = 'rgba(0,0,0,.6)'; pen.beginPath(); pen.arc(c, c, 24 * k, 0, 7); pen.stroke()
      pen.strokeStyle = '#ffb52e'; pen.beginPath(); pen.arc(c, c, 24 * k, -HALF, -HALF + (1 - (p.reload - run.fps.t) / gun.reload) * Math.PI * 2); pen.stroke()
    }
    if (since < 900) {
      const way = Math.atan2(hurt.y - p.y, hurt.x - p.x) - p.yaw - HALF
      pen.strokeStyle = `rgba(255,70,40,${1 - since / 900})`; pen.lineWidth = 9 * k; pen.beginPath(); pen.arc(c, c, 82 * k, way - 0.42, way + 0.42); pen.stroke()
    }
  }

  /** The map: the whole town on the street, and inside only what has been seen. */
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
      m.fillStyle = street ? t === T.WALL ? '#7a4d2c' : t === T.ROAD || t === T.PATH || t === T.PLAZA ? '#c99c68' : t === T.WATER ? '#5d8fb0' : t === T.TREE ? '#6f8a4a' : '#e2c48f' : t === T.WALL ? '#c9a676' : places.walkable(map, x, y) ? '#5b4230' : '#7d5d43'
      m.fillRect(x * k, y * k, k + 0.5, k + 0.5)
    }
    m.textAlign = 'center'; m.textBaseline = 'middle'; m.lineJoin = 'round'
    const sign = (text, x, y, colour, tall) => { m.font = `800 ${tall}px system-ui, sans-serif`; m.lineWidth = 4; m.strokeStyle = '#2b180e'; m.strokeText(text, x * k, y * k); m.fillStyle = colour; m.fillText(text, x * k, y * k) }
    const letters = Math.max(9, Math.min(15, frame.width / 42))
    if (street) for (const d of region.doors) if (d.name !== 'House' && d.id !== run.job?.id) sign(d.name, d.hatch ? d.spot.x : d.tile[0] * 2 + 1, d.hatch ? d.spot.y + 2 : d.tile[1] * 2 + 1, '#f6e8c8', letters)
    if (!street) for (const t of thingsHere(run)) if (seen(t.x, t.y)) { if (t.kind === 'stairs') sign(t.to > run.at.level ? '▼' : '▲', t.x, t.y, '#ffd76a', letters * 1.3); if (t.kind === 'out') sign('Out', t.x, t.y, '#f6e8c8', letters) }
    const horse = s.player.ride ? null : horseOf(run)
    if (horse) sign('Horse', horse.x, horse.y, '#ffdf9a', letters)
    if (spot && seen(spot.x, spot.y)) sign('◆', spot.x, spot.y, '#ffb52e', letters * 1.6)
    m.save()
    m.translate(s.player.x * k, s.player.y * k); m.rotate(s.player.yaw)
    const big = Math.max(k * 0.8, 6)
    m.fillStyle = '#fff'; m.strokeStyle = '#2b180e'; m.lineWidth = 2
    m.beginPath(); m.moveTo(big * 1.2, 0); m.lineTo(-big * 0.8, big * 0.8); m.lineTo(-big * 0.4, 0); m.lineTo(-big * 0.8, -big * 0.8); m.closePath(); m.fill(); m.stroke()
    m.restore()
  }

  /** A picture of each gun for its button. */
  function icons() {
    const stage = new THREE.Scene(), eye = new THREE.PerspectiveCamera(20, 1.7, 0.01, 10), out = {}, was = renderer.getPixelRatio(), { x, y } = renderer.getSize(new THREE.Vector2())
    stage.add(new THREE.HemisphereLight('#ffffff', '#8a7a6a', 3))
    renderer.setPixelRatio(1); renderer.setSize(170, 100, false); renderer.setClearColor('#000', 0)
    for (const id of GUN_LIST) {
      const gun = new THREE.Mesh(thing(HELD[id]), matter), long = { revolver: 1, shotgun: 2.7, rifle: 2.95, dynamite: 1.25 }[id]
      if (id === 'dynamite') gun.rotation.z = 0.9
      stage.add(gun)
      eye.position.set(-0.15 * long, 0.08 + 0.12 * long, 0.62 * long); eye.lookAt(0, id === 'dynamite' ? 0.06 : 0.07, 0)
      renderer.render(stage, eye)
      out[id] = renderer.domElement.toDataURL('image/png')
      stage.remove(gun)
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
      busy = look; shown = ''; saddled = false
      try { folk.restyle(drawn(look)); fx.restyle(!!STYLES[look][1].art); await Promise.all([view.restyle(STYLES[look][1]), view.setQuality(quality), folk.setQuality(detail(quality))]); await (everybody = warm().then(settle)) } finally { busy = null }
      await this.show(run)
    },
    /** Builds the map the player is on. The town is kept while inside, so stepping out is quick. */
    async show(run) {
      const key = keyOf(run)
      busy = key
      try {
        await Promise.all([view.show(run ? regionOf(run) : home, run?.at ?? home.start), everybody])
        if (run) {
          // Everybody here stands in place when the curtain lifts.
          if (scene !== run.moves) { clear(); scene = run.moves }
          grip.visible = true
          draw(run, null, 1, performance.now(), 0, true, null, true)
          await Promise.all([...crew.values()].map(c => c.person.ready))
        }
        // The graphics chip gets ready behind the curtain too, or the first steps in a new place stand still.
        await view.prepare()
        shown = key
        stable()
      } finally { busy = null }
    },
    talk(id) { talking = id },
    /** What `coverNow` says, for the sight. */
    covered(now) { cover = now },
    /** A slow look around for the title: from where the player stands, or down the main street. */
    stroll(now, calm, run) {
      const at = run?.fps.player ?? home.start, turn = run ? run.fps.player.yaw : STROLL
      for (const mesh of crowd) mesh.visible = false
      for (const o of [...Object.values(fixed), marker, grip]) o.visible = false
      view.look({ x: at.x, y: at.y, z: run ? 1.42 : 1.7, yaw: turn + (calm ? 0 : Math.sin(now / 11000) * 0.32), pitch: 0.06 })
      view.draw()
    },
    frame(...args) { grip.visible = true; draw(...args) },
    resize(dpr) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(innerWidth, innerHeight)
      camera.aspect = innerWidth / innerHeight
      // A phone held upright sees more up and down, so that it still sees enough to the sides.
      camera.fov = innerWidth < innerHeight ? 84 : 64
      camera.updateProjectionMatrix()
      sight.width = sight.height = Math.round(200 * Math.min(2, devicePixelRatio))
    },
    /** The sheriff on a canvas, for the pack and the shops. `draw` takes the gun to hold. */
    mirror(canvas) {
      const at = library.portrait({ THREE, renderer, canvas, back: '#3b2c20' }), all = new Map()
      return {
        draw(gun, now) {
          if (!all.has(gun)) all.set(gun, folk.make({ look: 'west-sheriff', seed: 7, weapon: HELD[gun], quality: 'lead' }, { moves: [] }))
          const me = all.get(gun)
          me.move({ time: now / 1000, aim: gun === 'shotgun' || gun === 'rifle' ? 0.34 : 0, glance: Math.sin(now / 1900) * 0.3 })
          at.draw(me, 0.45 + Math.sin(now / 2600) * 0.16)
        },
        dispose() { for (const me of all.values()) me.dispose() },
      }
    },
    get canvas() { return renderer.domElement },
    get info() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, people: crew.size } },
  }
}
const STROLL = 0
/** The one who matters in this fight, while awake: a name and the share of health left. */
export function bossOf(run) {
  const f = run.fps.foes.find(f => (f.kind === 'harrow' || f.kind === 'leader') && f.mode !== 'broken' && f.mode !== 'asleep')
  return f ? { name: f.kind === 'harrow' || !onJob(run) ? FOES[f.kind].name : null, part: f.hp / worldOf(run).foes[f.kind].hp } : null
}
/** A thing made of a few flat shapes in the form the people library holds: corners in millimetres, then faces by colour. */
function held(parts, hold, grip) {
  const v = [], f = parts.map(([colour, geometry]) => { const p = (geometry.index ? geometry.toNonIndexed() : geometry).attributes.position, face = [colour]; for (let i = 0; i < p.count; i++) { face.push(v.length / 3); v.push(p.getX(i) * 1000, p.getY(i) * 1000, p.getZ(i) * 1000) } return face })
  return { hold, grip, v, f }
}
