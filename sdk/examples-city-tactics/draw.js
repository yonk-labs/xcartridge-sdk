// The picture, seen from above. The SDK's `placesview` draws the town and every room. This file adds the camera, the
// people, the marked squares and what floats over heads, and it plays the events of a fight one after the other.
// It only reads the state of the rules.
import * as THREE from './three.js'
import { people as library, places, placesview } from './sdk.js'
import { CLASSES, FOES, SKILLS, STYLES } from './data.js'
import { at, cellOf, shelter } from './fight.js'
import { BOARD, people, placeOf, thingsHere } from './rules.js'
import { doorName, home, mapOf, nameAt, regionOf } from './world.js'

const HALF = Math.PI / 2, mix = (a, b, t) => a + (b - a) * t, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), turnTo = (a, b) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d }
const TALL = 1.5
/** Who each fighter is: somebody of the people library or a character of our own, what is in their hand, and how large they are. */
const BONES = './art/people/skeleton.glb', LOOKS = {
  knight: { who: { look: 'castle-knight', weapon: 'sword', quality: 'lead' }, shield: true }, archer: { who: { look: 'castle-archer', weapon: 'bow', quality: 'lead' } },
  healer: { who: { look: 'medieval-monk', weapon: 'lantern', dye: [0.03, 2.6], quality: 'lead' }, tint: [1.2, 1.05, 0.75] }, scout: { who: { look: 'castle-assassin', weapon: 'dagger', dye: [0.1, 3], quality: 'lead' }, tint: [1.65, 1.2, 2] },
  thug: { who: { look: 'medieval-bandit', weapon: 'arming-sword' }, hood: true }, bowman: { who: { look: 'medieval-bandit', weapon: 'bow', dye: [0.45, 1.2] }, hood: true },
  brute: { who: { look: 'medieval-cutthroat', weapon: 'double-axe' }, hood: true, size: 1.16 }, chief: { who: { look: 'castle-castle-guard', weapon: 'mace' }, shield: true, size: 1.1 },
  bones: { who: { file: BONES, weapon: 'arming-sword' } }, bonebow: { who: { file: BONES, weapon: 'bow' }, tint: [0.8, 1, 0.8] },
  spear: { who: { file: BONES, weapon: 'spear' }, shield: true, tint: [0.8, 0.9, 1.15], size: 1.06 }, captain: { who: { file: BONES, weapon: 'greatsword' }, tint: [1.25, 0.75, 0.6], size: 1.45 },
}
/** How an attack looks: the move, how far through it they are when the warning, the blow and the way back end, and how long
 *  the warning and the way back take, in milliseconds. `attack` is what goes with the weapon in their hand. */
const SLASH = ['attack', 0.36, 0.58, 1, 640, 480], STAB = ['sword-stab', 0.3, 0.46, 0.95, 640, 480], SLAM = ['overhead', 0.3, 0.46, 0.95, 740, 560], SWEEP = ['attack', 0.2, 0.4, 0.95, 780, 560], THRUST = ['attack', 0.3, 0.52, 0.95, 700, 480]
const LOOSE = ['attack', 0.4, 0.712, 0.95, 820, 420], BEAM = ['attack', 0.3, 0.44, 0.9, 700, 480], BASH = ['other-punch', 0.1, 0.32, 0.8, 560, 480], THROW = ['cast', 0.25, 0.38, 0.95, 560, 420], CALL = ['cast-burst', 0.38, 0.56, 0.95, 860, 560]
const BLOWS = { knight: [SLASH, STAB], archer: [LOOSE], healer: [BEAM], scout: [STAB], thug: [SLASH, SLAM], bowman: [LOOSE], brute: [SWEEP], chief: [SLAM], bones: [SLASH, STAB], bonebow: [LOOSE], spear: [THRUST], captain: [SWEEP] }
const SKILLED = { shove: BASH, knife: THROW, flask: THROW, potion: THROW, flare: CALL, prayer: CALL, raise: CALL }
const MOVES = ['attack', 'sword-stab', 'overhead', 'other-punch', 'cast', 'cast-burst', 'guard', 'knockback', 'get-up']
/** How far from the middle of somebody their weapon lands. They step closer by what is missing. */
const REACH = { dagger: 0.7, spear: 1.3, greatsword: 1.15, 'double-axe': 1.05 }
const INK = '#0d1120', CREAM = '#f7ecd2', GOLD = '#ffcf7a', RED = '#ff5a47'
/** How long each event holds up the next, in milliseconds. A blow lasts until it lands: see `begin`. */
const LONG = { swing: 1, hit: 90, miss: 90, fall: 60, cast: 1, heal: 90, wake: 620, mark: 900, charge: 620, rise: 420, round: 620, spawn: 260, end: 500 }
/** What waits until the one before has come to rest. */
const DEEDS = ['swing', 'cast', 'mark', 'charge', 'round', 'end', 'wake', 'move']
// Night over the town, and the morning after.
/** How dark a room is away from the lantern: a colour that everything out there is multiplied with. */
const GLOOM = { deep: [0.2, 0.24, 0.36], deepFight: [0.42, 0.47, 0.6], house: [0.42, 0.42, 0.52], houseFight: [0.62, 0.62, 0.7], shop: [0.66, 0.6, 0.58] }
const NIGHT = { sun: ['#9fb4ff', 1.5], hemi: ['#8c9fe0', '#4a3c48', 2.1], glow: 0.55, lamp: 26 }, DAWN = { sun: ['#ffd9a8', 3], hemi: ['#ffe6cc', '#7a6660', 1.9], glow: 0.7, lamp: 0 }

export async function painter(host, sight, look, quality, on) {
  const [view, goods] = await Promise.all([
    placesview.createPlaceView(host, { THREE, GLTFLoader: THREE.GLTFLoader, quality, light: 'night', style: STYLES[look][1] }), fetch('./art/models/goods.json').then(r => r.json()),
  ])
  const { renderer, camera, scene, actors } = view, pen = sight.getContext('2d')
  const sun = scene.children.find(o => o.isDirectionalLight), hemi = scene.children.find(o => o.isHemisphereLight), lamp = new THREE.PointLight('#ffb25e', 0, 11, 1.4)
  actors.add(lamp)

  // ---- What stands between the eye and the squad is cut away, and rooms nobody has seen stay dark. ----
  // The rim of a hole is soft in the plain look. Drawn looks put a line around it, so there it is sharp.
  // A noir town is dim, or everything outside prints white, and its lantern is white: warm light on stone would print as red as a foe.
  let faint = 1
  const soften = name => { const { art, noir } = STYLES[name][1]; cut.cutSoft.value = art ? 0 : 0.18; faint = noir ? 0.35 : 1; lamp.color.set(noir ? '#ffffff' : '#ffb25e') }
  const HOLES = 16, dark = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  const cut = { cutHoles: { value: Array.from({ length: HOLES }, () => new THREE.Vector3(0, 0, 0.001)) }, cutAbove: { value: 1e9 }, cutSoft: { value: 0.18 }, seenMap: { value: dark }, seenSize: { value: new THREE.Vector2(0, 0) }, lantern: { value: new THREE.Vector3(0, 0, 9) }, gloom: { value: new THREE.Vector3(1, 1, 1) } }
  soften(look)
  /** Adds both to a material of the town or a room. For a point of a wall it asks which bit of ground it hides. */
  const opened = new WeakSet() // Not a flag in userData: a cloned material would copy the flag without the shader.
  function open(material) {
    if (opened.has(material)) return
    opened.add(material)
    const before = material.onBeforeCompile
    material.customProgramCacheKey = () => 'open' + before
    material.onBeforeCompile = (shader, r) => {
      before.call(material, shader, r)
      Object.assign(shader.uniforms, cut)
      shader.vertexShader = 'varying vec3 vWhere;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 where = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          where = instanceMatrix * where;
        #endif
        vWhere = ( modelMatrix * where ).xyz;`)
      shader.fragmentShader = `varying vec3 vWhere; uniform vec3 cutHoles[ ${HOLES} ]; uniform float cutAbove; uniform float cutSoft; uniform sampler2D seenMap; uniform vec2 seenSize; uniform vec3 lantern; uniform vec3 gloom;\n` + shader.fragmentShader
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if ( vWhere.y > cutAbove ) {
            vec2 hides = cameraPosition.xz + ( vWhere.xz - cameraPosition.xz ) * cameraPosition.y / max( cameraPosition.y - vWhere.y, 0.01 );
            float grain = fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) );
            for ( int i = 0; i < ${HOLES}; i ++ ) if ( distance( hides, cutHoles[ i ].xy ) < cutHoles[ i ].z * ( 1.0 - cutSoft * grain ) ) discard;
          }`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          if ( seenSize.x > 0.0 ) {
            float away = distance( vWhere.xz, lantern.xy ) / lantern.z;
            gl_FragColor.rgb *= mix( gloom, vec3( 1.16, 1.0, 0.8 ), exp( - away * away ) );
            gl_FragColor.rgb = mix( vec3( 0.006, 0.008, 0.018 ), gl_FragColor.rgb, texture2D( seenMap, vWhere.xz / seenSize ).r );
          }`)
    }
    material.needsUpdate = true
  }

  // ---- Things made of a few flat shapes ----
  const paint = new THREE.Color()
  function solid(parts) {
    const spots = [], tones = []
    for (const [colour, points] of parts) { paint.set(colour); for (let i = 0; i < points.length; i += 3) { spots.push(points[i], points[i + 1], points[i + 2]); tones.push(paint.r, paint.g, paint.b) } }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
    g.computeVertexNormals()
    return g
  }
  const pointsOf = (geometry, x = 0, y = 0, z = 0) => [...geometry.toNonIndexed().translate(x, y, z).attributes.position.array], box = (w, h, d, x = 0, y = 0, z = 0) => pointsOf(new THREE.BoxGeometry(w, h, d), x, y, z), tube = (top, foot, h, y, n = 6) => pointsOf(new THREE.CylinderGeometry(top, foot, h, n), 0, y, 0)
  /** Cloth round a head, from rows of [height, how wide, how far forward, how much of the front is open]. */
  function cloth(rows, n = 16) {
    const spot = ([y, r, z, gap], i) => { const a = gap + (Math.PI - gap) * 2 * i / n; return [Math.sin(a) * r, y, Math.cos(a) * r + z] }, out = []
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) { const a = spot(rows[j - 1], i), b = spot(rows[j - 1], i + 1), c = spot(rows[j], i), d = spot(rows[j], i + 1); out.push(...a, ...c, ...b, ...b, ...c, ...d) }
    return out
  }
  const own = {
    // The red hood of the gang, round a brow of radius 1.
    hood: [['#98201b', cloth([[0.42, 0.02, -1.95, 0], [0.62, 0.24, -1.5, 0], [0.86, 0.62, -0.72, 0], [0.88, 0.86, -0.3, 0], [0.62, 1.05, -0.06, 0], [0.36, 1.12, 0.04, 0.62], [-0.5, 1.14, 0, 0.85], [-1.2, 1.06, -0.04, 0.62], [-1.45, 1.1, -0.06, 0.2], [-1.95, 1.5, -0.12, 0.12]])]],
    lantern: [['#7a4a22', tube(0.021, 0.021, 1.6, 0.8)], ['#d9a441', tube(0.034, 0.034, 0.06, 1.52)], ['#2c2a30', tube(0.1, 0.075, 0.035, 1.6)], ['#ffd76a', tube(0.075, 0.075, 0.2, 1.71)], ['#2c2a30', tube(0.02, 0.115, 0.1, 1.86)], ...[0, 1, 2, 3, 4, 5].map(i => ['#2c2a30', box(0.016, 0.2, 0.016, Math.sin(i * Math.PI / 3) * 0.078, 1.71, Math.cos(i * Math.PI / 3) * 0.078)])],
    arrow: [['#c9a46a', box(0.03, 0.03, 0.62)], ['#e8eef7', pointsOf(new THREE.ConeGeometry(0.045, 0.13, 4).rotateX(HALF), 0, 0, 0.37)], ...[0, HALF].map(a => ['#f6ecd2', pointsOf(new THREE.BoxGeometry(0.13, 0.008, 0.15).rotateZ(a), 0, 0, -0.25)])],
    board: [['#4a3020', box(2.1, 1.25, 0.08, 0, 1.05, 0)], ['#7c5231', box(1.94, 1.09, 0.08, 0, 1.05, 0.02)], ...[-0.62, 0, 0.62].flatMap((x, i) => [['#f3e4bd', box(0.5, 0.74, 0.03, x, 1.05 + (i % 2) * 0.05, 0.07)], ['#8c2f39', box(0.36, 0.09, 0.03, x, 1.28 + (i % 2) * 0.05, 0.085)], ['#6d5a40', box(0.36, 0.045, 0.03, x, 1.08 + (i % 2) * 0.05, 0.085)], ['#6d5a40', box(0.36, 0.045, 0.03, x, 0.96 + (i % 2) * 0.05, 0.085)]])],
    relic: [['#5b4630', box(0.62, 0.5, 0.62, 0, 0.25, 0)], ['#8c2f39', box(0.68, 0.05, 0.68, 0, 0.52, 0)], ['#ffcf5a', pointsOf(new THREE.CylinderGeometry(0.17, 0.08, 0.2, 10), 0, 0.82, 0)], ['#ffcf5a', pointsOf(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), 0, 0.66, 0)], ['#ffcf5a', pointsOf(new THREE.CylinderGeometry(0.13, 0.15, 0.04, 10), 0, 0.57, 0)]],
    lamp: [['#3c3a40', box(0.5, 0.12, 0.5, 0, 0.06, 0)], ['#4a4650', box(0.1, 1.1, 0.1, 0, 0.6, 0)], ['#3c3a40', box(0.36, 0.06, 0.36, 0, 1.16, 0)], ['#3c3a40', pointsOf(new THREE.ConeGeometry(0.26, 0.2, 4), 0, 1.64, 0)], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ['#3c3a40', box(0.04, 0.4, 0.04, a * 0.15, 1.36, b * 0.15)])],
  }
  const made = new Map()
  /** A thing by name: one of ours, or one of the builder's goods, which come in millimetres and stand upright. */
  function thing(name) {
    if (!made.has(name)) made.set(name, solid(own[name] ?? goods[name].f.map(([colour, ...f]) => [colour.replace('*', '').replace(/^T$/, '#a5855a'), f.flatMap(i => [goods[name].v[i * 3] / 1000, goods[name].v[i * 3 + 1] / 1000, goods[name].v[i * 3 + 2] / 1000])])))
    return made.get(name)
  }
  const matter = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), flat = (color, opacity = 1, more = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false, ...more })

  // ---- Many of one kind, one draw call each ----
  const matrix = new THREE.Matrix4(), spot3 = new THREE.Vector3(), size = new THREE.Vector3(), spin = new THREE.Quaternion(), angles = new THREE.Euler(0, 0, 0, 'YXZ'), crowd = []
  function many(geometry, material, room, order = 0) {
    const mesh = new THREE.InstancedMesh(geometry, material, room)
    mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = order
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    for (let i = 0; i < room; i++) mesh.setColorAt(i, paint.setRGB(1, 1, 1))
    actors.add(mesh); crowd.push(mesh)
    return mesh
  }
  /** Adds one copy. Map x and y are scene x and z. */
  function put(mesh, x, z, y, turn = 0, sx = 1, sy = sx, sz = sx, tint = '#ffffff', pitch = 0) {
    const i = mesh.count
    if (i >= mesh.instanceMatrix.count) return
    mesh.count++
    mesh.setMatrixAt(i, matrix.compose(spot3.set(x, z, y), spin.setFromEuler(angles.set(pitch, turn, 0)), size.set(sx, sy, sz)))
    mesh.setColorAt(i, paint.set(tint))
  }
  const square = new THREE.PlaneGeometry(1, 1).rotateX(-HALF), disc = new THREE.CircleGeometry(1, 28).rotateX(-HALF)
  // A square drawn as a frame: four thin strips.
  const frame = new THREE.BufferGeometry()
  { const o = 0.46, i = 0.39, q = []; for (const [a, b, c, d] of [[-o, -o, o, -i], [-o, i, o, o], [-o, -i, -i, i], [i, -i, o, i]]) q.push(a, 0, b, a, 0, d, c, 0, d, a, 0, b, c, 0, d, c, 0, b); frame.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)) }
  const shade = many(disc, flat('#05060c', 0.42), 40, 1), tiles = many(square, flat('#ffffff', 0.34), 400, 2), hot = many(square, flat('#ffffff', 0.42), 160, 3), edges = many(frame, flat('#ffffff', 0.95), 120, 4), rings = many(new THREE.RingGeometry(0.36, 0.45, 30).rotateX(-HALF), flat('#ffffff', 0.95), 40, 4)
  const dots = many(disc, flat('#ffffff', 0.95), 80, 5), arrows = many(thing('arrow'), matter, 20), knives = many(thing('dagger'), matter, 4), flasks = many(thing('bottle-oil'), matter, 4)
  // Shields on the ground: half a one for 20% cover, a full one for 40%.
  const plate = (left, k) => {
    const p = [[0, 1], [-0.9, 0.65], [-0.9, 0], [-0.6, -0.65], [0, -1.1], ...left ? [] : [[0.6, -0.65], [0.9, 0], [0.9, 0.65]]], at = i => [p[i][0] * k, 0, -p[i][1] * k]
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p.slice(2).flatMap((_, i) => [...at(0), ...at(i + 1), ...at(i + 2)]), 3))
  }
  const shields = [many(plate(false, 0.2), flat(INK, 0.75), 400, 4), many(plate(true, 0.155), flat('#9fe6a8', 0.95), 400, 5), many(plate(false, 0.155), flat('#9fe6a8', 0.95), 400, 5)]
  const fx = placesview.createEffects({ THREE, parent: actors, drawn: !!STYLES[look][1].art })
  const fixed = Object.fromEntries(['board', 'relic', 'lamp'].map(name => [name, new THREE.Mesh(thing(name), matter)])), flame = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), flat('#ffd98a'))
  actors.add(...Object.values(fixed), flame)
  // The marker is drawn over walls, so the way is never lost.
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.56, 4).rotateX(Math.PI), flat(GOLD, 0.95, { depthTest: false }))
  marker.renderOrder = 9
  actors.add(marker)

  function parcel(name) {
    const o = new THREE.Group(), m = new THREE.Mesh(thing(name), matter)
    m.rotation.x = -HALF * 0.8; m.position.set(0.02, -0.06, 0.02)
    o.add(m)
    return o
  }

  // ---- People, all of them from the SDK's people library and drawn the way the town is ----
  const drawn = look => library.styleOf('medieval', STYLES[look][1].art), detail = quality => ({ all: quality === 'high' ? 'medium' : quality, lead: { low: 'medium', medium: 'high', high: 'ultra' }[quality] })
  const folk = await library.loadPeople({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/townspeople/', style: drawn(look), quality: detail(quality), weapons: { lantern: held(own.lantern, 'mage', [0, 0.75]) } })
  /** Those without a name, for the street, the shops and the houses. The habit is the healer's. */
  const townsfolk = folk.dealt({ era: 'medieval', role: 'civilian', count: 18, seed: 12 }).filter(who => who.look !== LOOKS.healer.who.look)
  // Every outfit is made ready before anybody needs it, so nobody comes late to a shop or a fight. The town loads at the same time: `show` waits for both.
  const warm = () => folk.prepare([...folk.looks().map(look => ({ look })), ...Object.values(LOOKS).map(l => l.who)].map(who => ({ who, moves: who.weapon ? MOVES : [] })))
  let everybody = warm()
  everybody.catch(() => {})

  let crew = new Map(), shown = '', busy = null, seenAt = -1, floats = [], talking = null, seenNow = null, ping = null, skilled = null
  // Fights have a clock of their own, in milliseconds. It runs faster when the player wants to see them faster.
  let clock = 1e5, rest = 0
  const queue = [], waiting = new Set(), shots = [], soon = []
  const keyOf = run => run ? `${regionOf(run).town.seed}/${run.at.door ?? 'street'}/${run.at.level}` : `${home.town.seed}/street/0`
  const lookOf = u => LOOKS[u.kind]
  function clear() {
    for (const c of crew.values()) drop(c)
    crew = new Map(); shown = ''; floats = []; queue.length = shots.length = soon.length = 0; waiting.clear(); ping = null; seenAt = -1; rest = 0; skilled = null; fx.clear()
  }
  function drop(c) { c.person.dispose(); for (const m of c.kit) m.material.dispose() }
  /** Somebody with their hood and shield on. */
  function dressed(look) {
    const person = folk.make(look.who, { moves: look.who.weapon ? MOVES : [] }), piece = name => new THREE.Mesh(thing(name), matter.clone()), hood = look.hood && piece('hood'), shield = look.shield && piece('shield')
    if (hood) person.crown(hood)
    person.root.scale.setScalar(look.size ?? 1)
    return { person, shield, kit: [hood, shield].filter(Boolean) }
  }
  function member(id, look, x, y, yaw = HALF) {
    let c = crew.get(id)
    if (c) return c
    crew.set(id, c = { ...dressed(look), id, look, x, y, yaw, walked: Math.random(), pace: 0, hit: -1e9, fell: 0, seed: Math.random() * 9, hp: null, big: look.size ?? 1, blows: 0 })
    actors.add(c.person.root)
    return c
  }
  /** The library's own figure inside a person, or nothing while they are on their way. A change of quality makes a new one. */
  const bodyOf = person => person.root.children[0].children[0]
  /** Straps a shield to the outer side of the left forearm. The library puts nothing in the second hand. */
  function strap(c, body) {
    const { lowerarm_l: arm, hand_l: hand } = body.root.userData.at, a = new THREE.Vector3().setFromMatrixPosition(arm), b = new THREE.Vector3().setFromMatrixPosition(hand), up = a.clone().sub(b).normalize(), out = new THREE.Vector3(up.y, -up.x, 0).normalize(), box = new THREE.Group()
    box.matrixAutoUpdate = false; box.add(c.shield); c.shield.position.set(0, -0.28, 0.05)
    box.matrix.copy(arm).invert().multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, out), up, out).setPosition(a.lerp(b, 0.6).addScaledVector(out, 0.05)))
    body.bones.lowerarm_l.add(box)
    c.strapped = body
  }
  /** Everyone to talk to here, and the prisoner. */
  const around = (run, things) => { const captive = things.find(t => t.kind === 'captive'); return captive ? [...people(run), { id: 'captive', look: 'castle-stable-hand', x: captive.x, y: captive.y, name: '', calls: true }] : people(run) }
  /** A townsperson. Somebody without a name wears what nobody else in the room does, or at least has it in other colours. */
  function resident(who, all) {
    const id = 'p' + who.id, there = [...crew.values()].filter(c => c.id[0] === 'p'), worn = [...all, ...there.map(c => c.look.who)].map(o => o.look), find = fits => townsfolk.map((_, i) => townsfolk[(who.n + i) % townsfolk.length]).find(fits)
    return crew.get(id) ?? member(id, { who: who.look ? { look: who.look, seed: 7 } : find(o => !worn.includes(o.look)) ?? find(o => !there.some(c => c.look.who === o)) }, who.x, who.y, who.yaw)
  }
  /** Everybody here stands in place when the curtain lifts. */
  async function gather(run) {
    const here = around(run, thingsHere(run)), map = mapOf(run), spot = u => middle(map, u.cell)
    if (run.fight) for (const u of run.fight.units) member(u.id, lookOf(u), spot(u).x, spot(u).y)
    else run.heroes.forEach((h, i) => { const p = placeOf(run, i); member(h.id, lookOf(h), p.x, p.y, p.yaw) })
    for (const f of run.foes) member(f.id, LOOKS[f.kind], spot(f).x, spot(f).y, f.cell % 6.28)
    for (const who of here) resident(who, here)
    await Promise.all([...crew.values()].map(c => c.person.ready))
  }

  const ease = k => k * k * (3 - 2 * k), local = v => actors.worldToLocal(v), v3of = (x, y, z) => ({ x, y: z, z: y })
  /** From the warning over the blow to the way back: how far through the move somebody is, and how much of their step they have taken. */
  function deedOf(c) {
    const d = c.deed, t = d ? clock - d.from : 0
    if (!d || t > d.land + d.after) { c.deed = null; return null }
    const [act, warned, lands, ends] = d.move, k = t / d.land, back = (t - d.land) / d.after
    return { act, upper: d.upper, warn: k < 1 ? k : 0, at: k < 0.7 ? mix(0.03, warned, ease(k / 0.7)) : k < 1 ? mix(warned, lands, (k - 0.7) / 0.3) : mix(lands, ends, back), step: k < 1 ? ease(clamp((k - 0.45) / 0.5, 0, 1)) : 1 - ease(clamp((back - 0.3) / 0.7, 0, 1)) }
  }
  /** Where the light before a blow shows: on the end of the weapon, or on the point of the arrow. */
  function tip(c) {
    const { weapon } = c.look.who, end = weapon !== 'bow' && c.person.muzzle()
    // A spear is held in the middle, and the library takes its foot for the end.
    if (end && weapon === 'spear') end.subVectors(bodyOf(c.person).bones.grip_r.getWorldPosition(new THREE.Vector3()).multiplyScalar(2), end)
    return end ? local(end) : v3of(c.x + Math.cos(c.yaw) * 0.55 * c.big, c.y + Math.sin(c.yaw) * 0.55 * c.big, 1.16 * c.big)
  }
  /** Draws a person where the rules or the queue say, and works out the walk from how far that is. */
  function pose(c, x, y, yaw, now, dt, { guard = false, ...more } = {}) {
    const far = Math.hypot(x - c.x, y - c.y), { person, look } = c, body = bodyOf(person), deed = c.fell ? null : deedOf(c), hurt = (clock - c.hit) / 420, up = (clock - (c.rose ?? -1e9)) / 1100, bow = look.who.weapon === 'bow'
    if (!c.slides) c.walked += far < 1 ? far : 0
    c.pace = mix(c.pace, dt && !c.slides ? Math.min(1.9, far / dt / 2.6) : 0, Math.min(1, dt * 11))
    c.x = x; c.y = y
    c.yaw += turnTo(c.yaw, yaw) * Math.min(1, dt * 13)
    // A step towards the one they strike, a jolt from the blow, and a step aside from one that misses.
    const jolt = hurt >= 0 && hurt < 1 && c.blow ? 0.16 * Math.sin(Math.sqrt(hurt) * Math.PI) : 0, dodge = clamp((clock - (c.dodged ?? -1e9)) / 440, 0, 1), aside = Math.sin(dodge * Math.PI) * 0.3, on = deed ? deed.step * c.deed.close : 0
    if (on) { x += on * Math.cos(c.face); y += on * Math.sin(c.face) }
    x += jolt * (c.blow?.x ?? 0) - aside * Math.sin(c.yaw); y += jolt * (c.blow?.y ?? 0) + aside * Math.cos(c.yaw)
    person.root.position.set(x, 0, y)
    person.root.rotation.y = HALF - c.yaw
    const long = clock - c.fell
    const act = c.fell ? c.flat ? { act: 'knockback', at: Math.min(1, long / 850) } : { down: 0.1 + 0.9 * Math.min(1, long / 1250) }
      : deed ? { act: deed.act, at: deed.at, upper: deed.upper } : up < 1 ? { act: 'get-up', at: up } : hurt < 1 || c.pace > 0.15 || !guard ? {} : bow ? { act: 'attack', at: 0.45 } : { act: 'guard', at: (now / 3080 + c.seed) % 1 }
    // The library bends a bow only for its own player of moves, so it is told here how far the bow is.
    if (body && bow) { body.move = 'bow'; body.now = act.act === 'attack' ? { time: act.at * 3.23 } : null }
    if (body && c.shield && c.strapped !== body) strap(c, body)
    person.move({ time: now / 1000 + c.seed, walked: c.walked, pace: c.pace, ...more, ...act, hurt: hurt >= 0 && hurt < 1 ? 1 - hurt : 0 })
    if (deed?.warn > 0.15) fx.glint(tip(c), ease(deed.warn) * 0.8, look === LOOKS.healer ? '#fff0b0' : c.id[0] === 'h' ? '#cfe6ff' : '#ff8a5a')
    const healed = (clock - (c.healed ?? -1e9)) / 700
    if (healed < 1) for (let i = 0; i < 4; i++) { const a = i * 1.57 + healed * 2.4; fx.glint(v3of(x + Math.cos(a) * 0.34, y + Math.sin(a) * 0.34, 0.2 + healed * 1.3 + i * 0.1), Math.sin(healed * Math.PI) * 0.6, '#8dff9a') }
    const light = view.lightAt(x, y), t = look.tint ?? [1, 1, 1], flash = (clock - c.hit < 90 ? 1.7 : 1) * 1.2
    const glow = cut.seenSize.value.x ? Math.exp(-(((x - cut.lantern.value.x) ** 2 + (y - cut.lantern.value.y) ** 2) / cut.lantern.value.z ** 2)) : 1, gloom = cut.gloom.value.toArray()
    // Away from the lantern the street is dark, and people still have to be seen.
    const tone = light.map((l, i) => Math.max(0.5, l) * flash * (cut.seenSize.value.x ? 1 : 1.7) * mix(Math.max(0.55, gloom[i]), 1, glow))
    person.tint(...view.inked(tone.map((v, i) => v * t[i]), !'hp'.includes(c.id[0]) && clock - c.hit >= 90))
    for (const m of c.kit) m.material.color.setRGB(...tone)
    if (!c.fell) put(shade, x, 0.03, y, 0, 0.36 * c.big)
  }
  const float = (c, text, colour, big = 1) => floats.push({ x: c.x, y: c.y, z: 1.7 * c.big, text, colour, big, at: performance.now(), row: floats.filter(f => performance.now() - f.at < 240 && Math.hypot(f.x - c.x, f.y - c.y) < 0.6).length })

  // ---- The queue: what happened, shown one after the other ----
  const CHIPS = ['#f3e4bd', '#c9b48a'], DUST = '#8f8797', unitOf = (run, id) => run.fight?.units.find(u => u.id === id)
  const middle = (map, c) => { const p = at(map, c); return { x: p.x + 0.5, y: p.y + 0.5 } }, later = (ms, what) => { soon.push({ at: clock + ms, what }) }, still = ms => { rest = Math.max(rest, clock + ms) }
  /** Takes in the events of one step. Positions and health on the screen follow the queue, not the rules. */
  function react(run) {
    const map = mapOf(run)
    for (const e of run.events) {
      if (!Object.hasOwn(LONG, e.type) && e.type !== 'move' && e.type !== 'note') continue
      if (e.type === 'spawn') waiting.add(e.id)
      const step = { ...e, map, run, long: LONG[e.type] ?? 1 }
      if (e.path) step.spots = e.path.map(c => middle(map, c))
      if (e.type === 'move' && !e.undone) step.long = (e.path.length - 1) * (e.pushed ? 110 : 165)
      queue.push(step)
    }
  }
  const faceTo = (c, to, long) => { if (to.x !== c.x || to.y !== c.y) { c.face = Math.atan2(to.y - c.y, to.x - c.x); c.faceUntil = clock + long } }
  /** Starts an attack or a spell and says how long it takes to land. */
  function deal(c, move, to, { reach = 0, quick = false } = {}) {
    const far = Math.hypot(to.x - c.x, to.y - c.y), land = quick ? move[4] * 0.55 : move[4]
    c.deed = { move, from: clock, land, after: move[5], close: reach ? clamp(far - reach * c.big, 0.1, 1.1) : 0 }
    faceTo(c, to, land + move[5])
    rest = clock + land + move[5]
    return land
  }
  const shoot = (c, kind, to, wait, long) => { shots.push({ c, kind, to, at: clock + wait, long }); return wait + long }
  function begin(e) {
    const c = e.id && crew.get(e.id), { run, map } = e
    if (e.type === 'round') on.turn()
    if (e.type === 'wake') for (const id of e.ids) { const w = crew.get(id); if (w) float(w, '!', GOLD, 1.5) }
    if (!c) return
    if (e.type === 'swing') {
      const to = middle(map, e.to), far = Math.hypot(to.x - c.x, to.y - c.y), light = !!unitOf(run, e.id)?.light, missed = queue[1]?.type === 'miss', t = [...crew.values()].find(o => o.hp > 0 && o !== c && Math.hypot(o.x - to.x, o.y - to.y) < 0.6), kinds = BLOWS[c.unit?.kind] ?? [SLASH]
      const move = SKILLED[e.skill] ?? kinds[c.blows++ % kinds.length], shot = move === LOOSE ? 'arrow' : move === BEAM ? 'light' : e.skill === 'knife' ? 'knife' : null
      // The Bone Captain goes on turning from one to the next.
      const land = deal(c, move, to, { reach: shot ? 0 : e.skill === 'shove' ? 0.75 : REACH[c.look.who.weapon] ?? 0.95, quick: !!c.deed })
      const past = missed ? 1 + 1.4 / Math.max(1, far) : 1, side = missed ? 0.3 : 0, way = Math.atan2(to.y - c.y, to.x - c.x)
      e.long = shot ? shoot(c, shot, { x: c.x + (to.x - c.x) * past - Math.sin(way) * side, y: c.y + (to.y - c.y) * past + Math.cos(way) * side, z: missed ? 0.1 : 1 }, land, (90 + far * 30) * past) : land
      later(shot ? land : land * 0.72, () => on.sound(light ? 'light' : shot === 'knife' ? 'knife' : shot ? 'bow' : 'swing'))
      if (t) { faceTo(t, c, e.long + 500); if (missed) later(e.long - 150, () => { t.dodged = clock }) }
    }
    if (e.type === 'hit') {
      const by = crew.get(e.by), away = by && by !== c ? Math.atan2(c.y - by.y, c.x - by.x) : c.yaw + Math.PI, bones = c.look.who.file, from = v3of(c.x - Math.cos(away) * 0.16, c.y - Math.sin(away) * 0.16, 1.02 * c.big)
      c.hit = clock; c.hp = e.left; c.blow = { x: Math.cos(away), y: Math.sin(away) }; still(460)
      float(c, '-' + e.damage, c.id[0] === 'h' ? RED : '#ffffff', 1.25)
      fx.blow(from, v3of(c.blow.x, c.blow.y, 0.5), { big: 1.1 + e.damage * 0.06, colour: c.id[0] === 'h' ? '#ff8a5a' : '#ffd84a', bits: 7 })
      if (bones) fx.pieces(from, CHIPS, 7, 1, 2.2)
      on.sound(bones ? 'bone' : 'hit')
    }
    if (e.type === 'miss') { float(c, 'Miss', '#c9d4f2'); on.sound('miss'); still(300) }
    // Those who may get up again fall on their back. Of the rest some go down on their knees first.
    if (e.type === 'fall') { c.fell = clock; c.deed = null; c.flat = c.id[0] === 'h' || !!c.look.who.file || c.seed > 4.5; still(1000); on.sound('fall'); later(c.flat ? 330 : 760, () => fx.dust(v3of(c.x, c.y, 0.1), 8, 1.4 * c.big, DUST)) }
    if (e.type === 'heal') { c.hp = e.left; c.healed = clock; still(420); float(c, '+' + e.amount, '#8dff9a', 1.25); on.sound('heal') }
    if (e.type === 'note') float(c, e.text, GOLD, 0.9)
    if (e.type === 'rise') { c.fell = 0; c.rose = clock; still(1100); c.hp = unitOf(run, e.id)?.hp ?? 1; float(c, 'Rises', '#b9a6ff'); on.sound('rise'); fx.dust(v3of(c.x, c.y, 0.1), 6, 1.2, '#8a7ab8') }
    if (e.type === 'move' && e.pushed) c.hit = clock
    if (e.type === 'mark') {
      const land = deal(c, SLAM, middle(map, e.cells.at(-1)))
      on.sound('mark'); float(c, 'He takes aim', RED); still(1600); c.faceUntil = clock + 2000
      later(land, () => { c.lane = e.cells; fx.dust({ ...tip(c), y: 0.1 }, 8, 1.6, DUST) })
    }
    if (e.type === 'charge') { e.long = Math.max(620, Math.hypot(e.spots[1].x - e.spots[0].x, e.spots[1].y - e.spots[0].y) * 90); c.lane = null; deal(c, [...SLAM.slice(0, 4), e.long, 620], middle(map, e.path.at(-1))); c.deed.upper = true; on.sound('charge') }
    if (e.type === 'spawn') { waiting.delete(e.id); on.sound('wake'); fx.dust(v3of(c.x, c.y, 0.1), 8, 1.4, DUST) }
    if (e.type === 'cast') {
      const sound = { guard: 'guard', wall: 'guard', flare: 'light', prayer: 'light', smoke: 'dash', rain: 'bow', flask: 'fire', dash: 'dash', raise: 'rise' }[e.skill] ?? 'swing', to = middle(map, e.to), far = Math.hypot(to.x - c.x, to.y - c.y)
      float(c, SKILLS[e.skill]?.name ?? 'Up with you!', SKILLS[e.skill] ? GOLD : '#b9a6ff', 0.9)
      // An attack is shown by the blow that follows.
      if (SKILLS[e.skill]?.attack && !SKILLS[e.skill].sure) return
      if (e.skill === 'smoke') { on.sound(sound); e.long = 420; for (let i = 0; i < 14; i++) { const a = i * 2.4, far = 0.3 + i / 14 * 1.9; fx.dust(v3of(c.x + Math.cos(a) * far, c.y + Math.sin(a) * far, 0.5), 1, 6, '#c9c4dc') } return }
      if (['guard', 'wall', 'dash'].includes(e.skill)) { on.sound(sound); e.long = 300; if (e.skill === 'wall') { skilled = c.id; later(700, () => { skilled = null }); fx.blow(tip(c), v3of(0, 0, 1), { big: 0.7, colour: '#bfe0ff', bits: 0 }) } return }
      const land = deal(c, SKILLED[e.skill] ?? BLOWS[c.unit?.kind][0], to)
      e.long = land
      if (e.skill === 'flask') { e.long = shoot(c, 'flask', { ...to, z: 0.1 }, land, 200 + far * 45); later(e.long, () => fx.burst(v3of(to.x, to.y, 0.3), 1.5)) }
      if (e.skill === 'rain') { shoot(c, 'up', { x: c.x + (to.x - c.x) * 0.3, y: c.y + (to.y - c.y) * 0.3, z: 7 }, land, 260); for (let i = 0; i < 9; i++) shoot(c, 'fall', { x: to.x - 1 + i % 3, y: to.y - 1 + Math.floor(i / 3), z: 0.1 }, land + 330 + i * 22, 230); e.long = land + 560 }
      if (e.skill === 'flare') later(land, () => { fx.blow(v3of(c.x, c.y, 1.5), v3of(0, 0, 1), { big: 3, colour: '#ffd76a', bits: 12, speed: 6 }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; fx.blow(v3of(c.x + Math.cos(a) * 1.6, c.y + Math.sin(a) * 1.6, 0.9), v3of(Math.cos(a), Math.sin(a), 0.1), { big: 0.6, colour: '#ffe9a8', bits: 2 }) } })
      if (e.skill === 'prayer') later(land, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; fx.blow(v3of(c.x + Math.cos(a) * 1.8, c.y + Math.sin(a) * 1.8, 0.7), v3of(0, 0, 1), { big: 0.6, colour: '#8dff9a', bits: 2 }) } })
      if (e.skill === 'mend' || e.skill === 'raise') later(land, () => fx.flash(tip(c), v3of(to.x - c.x, to.y - c.y, 0.3), 0.8, { smoke: 0, colour: e.skill === 'mend' ? '#8dff9a' : '#b9a6ff' }))
      later(e.skill === 'raise' ? 0 : e.skill === 'flask' ? e.long : land, () => on.sound(sound))
    }
  }
  function during(e, k) {
    const c = e.spots && crew.get(e.id)
    if (!c) return
    c.slides = !!e.pushed && k < 1
    const f = k * (e.spots.length - 1), i = Math.min(e.spots.length - 2, Math.floor(f)), a = e.spots[i], b = e.spots[i + 1]
    if (!b) return
    c.to = { x: mix(a.x, b.x, f - i), y: mix(a.y, b.y, f - i) }
    if (!e.pushed && !e.undone && (a.x !== b.x || a.y !== b.y)) { c.face = Math.atan2(b.y - a.y, b.x - a.x); c.faceUntil = clock + 250 }
  }
  /** Plays the queue. A blow, its number and the flinch run into each other. The next deed waits until all that has settled. */
  function advance(ms) {
    let done = clock
    clock += ms
    while (queue.length) {
      const e = queue[0]
      if (e.from === undefined) {
        const goesOn = e.type === 'swing' && FOES[unitOf(e.run, e.id)?.kind]?.boss && crew.get(e.id)?.deed
        const waits = DEEDS.includes(e.type) && !e.pushed && !e.undone && !goesOn
        if (waits && clock < rest) break
        e.from = waits ? Math.max(done, rest) : done
        begin(e)
      }
      during(e, clamp((clock - e.from) / e.long, 0, 1))
      if (clock < e.from + e.long) break
      done = e.from + e.long
      queue.shift()
      if (!queue.length) on.idle()
    }
    for (const s of soon.filter(s => s.at <= clock)) { soon.splice(soon.indexOf(s), 1); s.what() }
  }
  /** Arrows, knives, flasks and light in the air. */
  function fly() {
    for (let i = shots.length - 1; i >= 0; i--) {
      const f = shots[i], k = (clock - f.at) / f.long
      if (k < 0) continue
      f.from ??= f.kind === 'fall' ? v3of(f.to.x - 0.5, f.to.y, 5) : tip(f.c)
      const to = v3of(f.to.x, f.to.y, f.to.z), arc = f.kind === 'flask' ? 1.6 : f.kind === 'arrow' ? 0.25 : 0, at = v => ({ x: mix(f.from.x, to.x, v), y: mix(f.from.y, to.y, v) + Math.sin(v * Math.PI) * arc, z: mix(f.from.z, to.z, v) })
      if (k >= 1) { shots.splice(i, 1); if (f.to.z < 0.5 && f.kind !== 'flask') fx.dust(to, 2, 0.7, DUST); continue }
      const p = at(k), q = at(k + 0.02), way = { x: q.x - p.x, y: q.y - p.y, z: q.z - p.z }, turn = Math.atan2(way.x, way.z), pitch = -Math.atan2(way.y, Math.hypot(way.x, way.z))
      if (f.kind === 'light') fx.bullet(p, way, 1.9, '#ffc93c')
      else if (f.kind === 'knife') put(knives, p.x, p.y, p.z, turn, 1.3, 1.3, 1.3, '#ffffff', clock / 45)
      else if (f.kind === 'flask') put(flasks, p.x, p.y, p.z, turn, 1.3, 1.3, 1.3, '#ffb27a', clock / 90)
      else put(arrows, p.x, p.y, p.z, turn, 1.35, 1.35, 1.35, '#ffffff', pitch)
    }
  }
  const sitters = Object.fromEntries(Object.entries({ ...Object.fromEntries(Object.keys(CLASSES).map(kind => [kind, LOOKS[kind]])), merchant: { who: { look: 'medieval-merchant', seed: 7 } } }).map(([kind, look]) => [kind, dressed(look)]))
  await Promise.all(Object.values(sitters).map(c => c.person.ready))

  // ---- The camera ----
  // On the street the view is lower and further back, to show the houses. Both change only behind the curtain.
  const cam = { x: home.start.x, y: home.start.y, dist: 17, yaw: -HALF, pitch: -0.98, wide: 1 }, want = { x: cam.x, y: cam.y, dist: 17, yaw: -HALF }
  const eye = () => { const far = cam.dist * cam.wide; return { x: cam.x - Math.cos(cam.yaw) * Math.cos(cam.pitch) * far, y: cam.y - Math.sin(cam.yaw) * Math.cos(cam.pitch) * far, z: -Math.sin(cam.pitch) * far, yaw: cam.yaw, pitch: cam.pitch } }
  const v3 = new THREE.Vector3()
  /** A point of the map on the screen, in CSS pixels. */
  function project(x, y, z = 0) { const s = actors.scale.x; v3.set(x * s, z * s, y * s).project(camera); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight } }
  /** The ground under a point of the screen. */
  function ground(px, py) {
    const s = actors.scale.x, c = camera.position
    v3.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0.5).unproject(camera).sub(c)
    const k = -c.y / Math.min(-1e-4, v3.y)
    return { x: (c.x + v3.x * k) / s, y: (c.z + v3.z * k) / s }
  }

  // ---- One frame ----
  function draw(run, old, a, now, dt, calm, ui) {
    const map = mapOf(run), street = run.at.door === null, { fight } = run
    if (old && (old.moves !== run.moves || !!old.fight !== !!fight)) old = null
    for (const mesh of crowd) mesh.count = 0
    advance(dt * 1000 * ui.haste)
    for (const k of ['x', 'y', 'dist']) cam[k] = calm || !dt ? want[k] : mix(cam[k], want[k], 1 - Math.exp(-dt * 9))
    cam.yaw += turnTo(cam.yaw, want.yaw) * (calm || !dt ? 1 : 1 - Math.exp(-dt * 9))
    view.look(eye())

    // The squad and those they fight, or the squad on foot.
    const alive = new Set(), heroes = []
    if (fight) for (const u of fight.units) {
      const m = middle(map, u.cell), h = u.side === 'hero' ? run.heroes.findIndex(h => h.id === u.id) : -1, from = h < 0 ? m : placeOf(run, h), c = member(u.id, lookOf(u), from.x, from.y, from.yaw)
      c.unit = u; alive.add(u.id)
      c.person.root.visible = !waiting.has(u.id)
      if (waiting.has(u.id)) continue
      if (!queue.length) { c.to = m; c.hp = u.hp; if (clock > rest) c.lane = u.lane?.cells ?? null; if (u.hp > 0) c.fell = 0; else c.fell ||= clock - 5000 }
      c.hp ??= u.hp
      const to = c.to ?? m, gap = Math.hypot(to.x - c.x, to.y - c.y), step = queue.length || gap < 0.02 ? 1 : Math.min(1, dt * 6 / gap)
      const near = fight.units.filter(o => o.side !== u.side && o.hp > 0).map(o => middle(map, o.cell)).sort((p, q) => Math.hypot(p.x - to.x, p.y - to.y) - Math.hypot(q.x - to.x, q.y - to.y))[0]
      const yaw = clock < (c.faceUntil ?? 0) ? c.face : gap > 0.05 && step < 1 ? Math.atan2(to.y - c.y, to.x - c.x) : near ? Math.atan2(near.y - to.y, near.x - to.x) : c.yaw
      // Whoever is covered by something low kneels behind it.
      c.low = mix(c.low ?? 0, step === 1 && !c.deed && shelter(run, u.cell, u.side).cover === 20 ? 1 : 0, Math.min(1, dt * 9))
      pose(c, mix(c.x, to.x, step), mix(c.y, to.y, step), yaw, now, dt, { guard: u.guard === 2 || skilled === u.id, kneel: c.low })
      if (c.hp > 0) put(rings, c.x, 0.06, c.y, 0, c.big * (u.side === 'hero' ? 1 : 0.94), undefined, undefined, u.side === 'hero' ? CLASSES[u.kind].colour : '#e2483a')
      if (u.side === 'hero') heroes.push(c)
    } else run.heroes.forEach((h, i) => {
      const p = placeOf(run, i), q = old?.heroes[i]?.id === h.id ? placeOf(old, i) : p, c = member(h.id, lookOf(h), p.x, p.y, p.yaw)
      const x = mix(q.x, p.x, a), y = mix(q.y, p.y, a)
      alive.add(h.id); c.unit = null; c.hp = h.hp; if (c.fell) { c.fell = 0; c.rose = clock } c.to = null; c.lane = null
      if (Math.hypot(x - c.x, y - c.y) > 2.5) { c.x = x; c.y = y }
      // Those who still wait behind the captain in a doorway are not drawn on top of each other.
      const packed = heroes.some(o => Math.hypot(o.x - x, o.y - y) < 0.34)
      heroes.push(c)
      pose(c, x, y, p.yaw, now, dt)
      c.person.root.visible = !packed
      if (!packed) put(rings, x, 0.05, y, 0, 0.94, undefined, undefined, CLASSES[h.kind].colour)
    })
    // Foes who have not noticed anybody yet.
    for (const f of run.foes) if (street || run.seen[f.cell] === '1') {
      const m = middle(map, f.cell), c = member(f.id, LOOKS[f.kind], m.x, m.y, f.cell % 6.28)
      alive.add(f.id); c.unit = null; c.hp = null; pose(c, m.x, m.y, c.yaw, now, dt, { glance: Math.sin(now / 1700 + c.seed) * 0.6 })
      put(rings, c.x, 0.05, c.y, 0, 0.9 * c.big, undefined, undefined, '#b06a60')
    }
    const things = thingsHere(run), [lead] = heroes, folk = around(run, things)
    folk.forEach((who, i) => {
      const c = resident(who, folk), dist = Math.hypot(lead.x - who.x, lead.y - who.y), to = Math.atan2(lead.y - who.y, lead.x - who.x)
      alive.add(c.id); c.unit = null
      if (who.holds !== undefined && c.holds !== who.holds) { c.holds = who.holds; c.person.hold(who.holds ? parcel(who.holds) : null) }
      const buying = folk.some(b => b.pays)
      pose(c, who.x, who.y, who.seat ? places.TURN_YAW[who.seat.turn] : talking === who.id ? to : who.yaw ?? (dist < 7 ? to : c.yaw), now, dt, { talk: talking === who.id || who.pays || who.calls || who.shop && buying ? 1 : 0, glance: who.seat && dist < 7 ? clamp(-turnTo(c.yaw, to), -1.1, 1.1) : dist < 7 ? 0 : Math.sin(now / 1900 + i * 2) * 0.5, sit: who.seat?.high })
    })
    for (const [id, c] of crew) if (!alive.has(id)) {
      c.gone ??= now
      const k = (now - c.gone) / 700
      if (k > 1 || id[0] === 'p') { drop(c); crew.delete(id); continue }
      pose(c, c.x, c.y, c.yaw, now, dt)
      c.person.root.scale.setScalar(c.big * (1 - k))
    }

    // Walls and roofs open round the squad, and wider round a fight.
    // Indoors only a door, a wall or a shelf right in front of somebody opens.
    const s = actors.scale.x, back = 0.35, list = [...crew.values()].filter(c => c.id[0] !== 'p' && (c.hp ?? 1) > 0).map(c => street ? [c.x, c.y, 2.6] : [c.x + Math.cos(cam.yaw) * back, c.y + Math.sin(cam.yaw) * back, 0.85 * c.big])
    if (!street) { /* the ceiling is off already */ } else if (fight) list.unshift([heroes.reduce((n, c) => n + c.x, 0) / heroes.length, heroes.reduce((n, c) => n + c.y, 0) / heroes.length, 6.5], [cam.x, cam.y, 6])
    else list.unshift([lead.x, lead.y, 4], [cam.x, cam.y, 3])
    cut.cutHoles.value.forEach((h, i) => { const [x, y, r] = list[i] ?? [0, 0, 0.001]; h.set(x * s, y * s, r * s) })
    cut.cutAbove.value = street ? 0.85 * s : 0.14
    const holder = heroes.find(c => c.look === LOOKS.healer && !c.fell) ?? lead
    dim(run, map, street, dt, calm, holder)
    marks(run, map, now, calm, ui)

    lamp.position.set(holder.x, 2.1, holder.y)
    lamp.intensity = (street ? run.step >= 5 && !run.away ? DAWN.lamp : NIGHT.lamp : 9) * faint * s * s * (calm ? 1 : 1 + Math.sin(now / 90) * 0.03 + Math.sin(now / 37) * 0.02)

    // What stands still and belongs to the quest.
    const lantern = things.find(t => t.kind === 'lamp') ?? (fight?.hold ? ui.lantern : null), relic = things.find(t => t.kind === 'relic')
    fixed.board.visible = nameAt(run) === 'guild'
    fixed.board.position.set(BOARD.x, 0, Math.floor(BOARD.y) + 0.12)
    fixed.relic.visible = !!relic; if (relic) fixed.relic.position.set(relic.x, 0, relic.y)
    fixed.lamp.visible = !!lantern; if (lantern) fixed.lamp.position.set(lantern.x, 0, lantern.y)
    flame.visible = !!lantern && !!fight?.hold
    if (flame.visible) flame.position.set(lantern.x, 1.38, lantern.y)
    marker.visible = !!ui.spot && !fight
    if (marker.visible) { marker.position.set(ui.spot.x, 2.5 + (calm ? 0 : Math.sin(now / 300) * 0.12), ui.spot.y); marker.rotation.y = calm ? 0 : now / 700 }

    fly()
    fx.step(dt, camera)
    for (const mesh of crowd) { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true }
    view.draw()
    signs(run, map, now, ui, street, things)
  }

  /** Rooms nobody has looked into stay dark, and clear quickly when somebody does. */
  function dim(run, map, street, dt, calm, holder) {
    if (street) { cut.seenSize.value.set(0, 0); return }
    const name = nameAt(run), dark = GLOOM[name && !['hideout', 'watch', 'crypt'].includes(name) ? 'shop' : (map.underground ? 'deep' : 'house') + (run.fight ? 'Fight' : '')]
    dark.forEach((v, i) => cut.gloom.value.setComponent(i, seenAt !== run.moves || calm ? v : mix(cut.gloom.value.getComponent(i), v, Math.min(1, dt * 3))))
    cut.lantern.value.set(holder.x, holder.y, map.underground ? run.fight ? 6.5 : 5 : 7)
    if (seenAt !== run.moves) {
      seenAt = run.moves
      cut.seenMap.value.dispose()
      cut.seenMap.value = new THREE.DataTexture(new Uint8Array(map.width * map.height * 4), map.width, map.height)
      cut.seenMap.value.magFilter = cut.seenMap.value.minFilter = THREE.LinearFilter
      seenNow = new Float32Array(map.width * map.height)
    }
    cut.seenSize.value.set(map.width, map.height)
    const { data } = cut.seenMap.value.image
    let changed = false
    for (let i = 0; i < seenNow.length; i++) if (run.seen[i] === '1' && seenNow[i] < 1) { seenNow[i] = calm || !dt ? 1 : Math.min(1, seenNow[i] + dt * 4); data[i * 4] = seenNow[i] * 255; changed = true }
    if (changed) cut.seenMap.value.needsUpdate = true
  }

  /** The squares of a fight: where to go, whom to reach, what is coming. */
  function marks(run, map, now, calm, ui) {
    const tile = (mesh, c, colour, z = 0.05, big = 0.92) => { const m = middle(map, c); put(mesh, m.x, z, m.y, 0, big, 1, big, colour) }, beat = calm ? 1 : 0.94 + Math.sin(now / 220) * 0.05
    if (run.fight) {
      for (const c of crew.values()) if (c.lane && c.hp > 0) for (const cell of c.lane) tile(hot, cell, '#ff3b2a', 0.055)
      if (!queue.length) {
        for (const c of ui.stops ?? []) tile(tiles, c, '#4d8dff')
        for (const [c, n] of ui.shelter ?? []) { const m = middle(map, c); for (const mesh of [shields[0], shields[n > 20 ? 2 : 1]]) put(mesh, m.x, 0.065, m.y, -HALF - cam.yaw) }
        for (const c of ui.range ?? []) tile(tiles, c, '#ffb45a')
        for (const c of ui.targets ?? []) tile(edges, c, ui.good ? '#8dff9a' : '#ff7a5a', 0.07, beat)
        for (const c of ui.covers ?? []) tile(hot, c, ui.good ? '#5fd87a' : '#ff8a2a', 0.06)
        for (const c of (ui.path ?? []).slice(1, -1)) { const m = middle(map, c); put(dots, m.x, 0.075, m.y, 0, 0.09, undefined, undefined, CREAM) }
        if (ui.to !== null) tile(edges, ui.to, CREAM, 0.08, beat)
        const c = crew.get(ui.who)
        if (c?.hp > 0) put(rings, c.x, 0.08, c.y, 0, 1.22 * beat, undefined, undefined, '#ffffff')
      }
    } else if (ping && now - ping.at < 700) { const k = (now - ping.at) / 700; put(rings, ping.x, 0.07, ping.y, 0, 1.3 - k, undefined, undefined, GOLD) }
    if (ui.cursor) tile(edges, cellOf(map, ui.cursor.x, ui.cursor.y), GOLD, 0.085)
  }

  // ---- Names, health and numbers over the picture ----
  const FONT = getComputedStyle(document.documentElement).fontFamily
  function signs(run, map, now, ui, street, things) {
    const k = Math.min(2, devicePixelRatio), w = innerWidth, h = innerHeight
    if (sight.width !== Math.round(w * k) || sight.height !== Math.round(h * k)) { sight.width = Math.round(w * k); sight.height = Math.round(h * k) }
    pen.setTransform(k, 0, 0, k, 0, 0)
    pen.clearRect(0, 0, w, h)
    pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.lineJoin = 'round'
    const text = (words, x, y, colour, tall, weight = 700) => { pen.font = `${weight} ${tall}px ${FONT}`; pen.lineWidth = tall / 3.4; pen.strokeStyle = INK; pen.strokeText(words, x, y); pen.fillStyle = colour; pen.fillText(words, x, y) }
    // A label stays on the screen and moves up until it covers no other. A minor one is left out when there is no room.
    const placed = [], major = [], minor = []
    const pill = (words, x, y, back, colour, tall, must = true) => {
      pen.font = `700 ${tall}px ${FONT}`
      const wide = pen.measureText(words).width + tall * 0.9, high = tall * 1.44
      x = clamp(x, wide / 2 + 3, w - wide / 2 - 3)
      const taken = () => placed.some(q => Math.abs(q.x - x) < (q.wide + wide) / 2 && Math.abs(q.y - y) < high)
      for (let i = 0; i < 6 && must && taken(); i++) y -= high * 0.55
      if (!must && taken()) return
      placed.push({ x, y, wide })
      pen.fillStyle = back; pen.beginPath(); pen.roundRect(x - wide / 2, y - tall * 0.72, wide, tall * 1.44, 4); pen.fill(); pen.fillStyle = colour; pen.fillText(words, x, y + 0.5)
    }
    if (run.fight) {
      const plans = queue.length ? [] : ui.plans ?? [], wide = clamp(w / 24, 34, 46)
      // Whoever aims at the chosen hero is joined to them by a line.
      for (const plan of plans) if (plan.does === 'attack' && plan.target === ui.who) { const f = crew.get(plan.id), t = crew.get(plan.target); if (f && t) line(project(f.x, f.y, 0.9), project(t.x, t.y, 0.9)) }
      for (const u of run.fight.units) {
        const c = crew.get(u.id)
        if (!c || waiting.has(u.id) || !(c.hp > 0)) continue
        const p = project(c.x, c.y, (TALL + 0.32) * c.big), mine = u.side === 'hero', f = ui.free
        // Somebody off the screen: an arrow at the edge points to them.
        if (f && (p.x < f.l - 20 || p.x > (p.y > f.lens ? w - 6 : f.r + 20) || p.y < f.t - 60 || p.y > f.b + 60)) {
          const x = clamp(p.x, f.l + 16, f.r - 16), y = clamp(p.y, f.t + 16, f.b - 16)
          pen.save(); pen.translate(x, y); pen.rotate(Math.atan2(p.y - y, p.x - x)); pen.beginPath(); pen.moveTo(15, 0); pen.lineTo(-9, 11); pen.lineTo(-4, 0); pen.lineTo(-9, -11); pen.closePath()
          pen.lineWidth = 4; pen.strokeStyle = INK; pen.stroke(); pen.fillStyle = mine ? CLASSES[u.kind].colour : RED; pen.fill(); pen.restore()
          continue
        }
        const mark = ui.odds?.find(o => o.id === u.id)
        pen.fillStyle = INK; pen.fillRect(p.x - wide / 2 - 2, p.y - 5, wide + 4, 10)
        pen.fillStyle = '#4b4152'; pen.fillRect(p.x - wide / 2, p.y - 3, wide, 6)
        pen.fillStyle = mine ? '#6fd07a' : '#f0503c'; pen.fillRect(p.x - wide / 2, p.y - 3, wide * c.hp / u.max, 6)
        // What the chosen attack would take.
        if (mark) { pen.fillStyle = '#fff1b8'; const left = Math.max(0, c.hp - mark.damage); pen.fillRect(p.x - wide / 2 + wide * left / u.max, p.y - 3, wide * (c.hp - left) / u.max, 6) }
        if (mark) major.unshift(() => pill(mark.chance === 100 ? `${mark.damage}` : `${mark.chance}% · ${mark.damage}`, p.x, p.y - 17, '#fff1b8', INK, 15))
        else if (!mine && !queue.length) {
          const plan = plans.find(q => q.id === u.id), words = u.fresh ? 'Not yet' : !plan ? '' : { attack: `${plan.damage} to ${run.heroes.find(h => h.id === plan.target)?.name}`, move: 'Comes closer', guard: 'Lies in wait', wait: 'Waits', raise: 'Calls the fallen', mark: 'Will mark a lane', charge: `Charges: ${plan.damage}` }[plan.does]
          const act = ['attack', 'charge', 'mark', 'raise'].includes(plan?.does), show = () => pill(words, p.x, p.y - 15, plan?.does === 'attack' && plan.target === ui.who || plan?.does === 'charge' ? '#b3261b' : 'rgb(13 17 32 / .86)', CREAM, 11.5, act)
          if (words) (act ? major : minor).push(show)
        }
        const state = [u.guard ? 'On guard' : '', u.wall ? 'Shielded' : '', u.block ? 'Shield up' : '', u.pin ? 'Pinned' : '', u.dazed ? 'Dazzled' : ''].filter(Boolean)
        if (state.length) minor.push(() => pill(state.join(' · '), p.x, p.y + 13, 'rgb(13 17 32 / .7)', mine ? '#bfe0ff' : '#ffd2a0', 10.5, false))
      }
      // Over all the bars, and what matters most first.
      for (const show of [...major, ...minor]) show()
    } else {
      const lead = crew.get(run.heroes[0].id), region = regionOf(run), show = (x, y, z, words, colour = CREAM, tall = 13) => { const p = project(x, y, z); if (p.x > -40 && p.x < w + 40 && p.y > 0 && p.y < h) text(words, p.x, p.y, colour, tall) }
      if (street) for (const d of region.doors) { const name = doorName(run, d.id), near = Math.hypot(d.spot.x - lead.x, d.spot.y - lead.y); if (near < (name === 'A home' || !d.place ? 3 : 26)) show(d.spot.x, d.spot.y, d.hatch ? 1.7 : 2.3, d.place ? name : name + ' (locked)', CREAM, near < 5 ? 15 : 13) }
      for (const t of things) if (street || run.seen[Math.floor(t.y) * map.width + Math.floor(t.x)] === '1') {
        const words = { stairs: t.to > run.at.level === !!map.underground ? '▼ Down' : '▲ Up', out: 'Way out', board: 'Guild board', ride: run.away ? 'Road home' : 'Road to the quest', captive: 'Prisoner', relic: 'It is here', lamp: 'Old lantern' }[t.kind]
        if (words) show(t.x, t.y, t.kind === 'board' ? 2.1 : 1.9, words, GOLD)
      }
      for (const who of people(run)) { const c = crew.get('p' + who.id); if (c && who.pays) show(c.x, c.y, 1.95, who.pays[0], '#dfe6f5', 12); else if (c && (who.shop || !/Townsfolk|customer|guest/i.test(who.name))) show(c.x, c.y, 1.95, who.name) }
    }
    for (const f of floats) { const age = (now - f.at) / 1000; if (age >= 0) { const p = project(f.x, f.y, f.z); pen.globalAlpha = clamp((1.1 - age) * 3, 0, 1); text(f.text, p.x, p.y - 26 - age * 26 - f.row * 18, f.colour, 17 * f.big, 800); pen.globalAlpha = 1 } }
    floats = floats.filter(f => now - f.at < 1100)
  }
  function line(a, b) { pen.strokeStyle = 'rgb(255 90 71 / .75)'; pen.lineWidth = 2; pen.setLineDash([7, 6]); pen.beginPath(); pen.moveTo(a.x, a.y); pen.lineTo(b.x, b.y); pen.stroke(); pen.setLineDash([]) }

  /** The map: the whole town on the street, and inside only what has been seen. */
  function chart(target, run, spot) {
    const region = regionOf(run), street = run.at.door === null, map = mapOf(run), m = target.getContext('2d'), room = target.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio), T = places.TILE
    target.width = room.width * sharp; target.height = room.height * sharp
    m.scale(sharp, sharp)
    const k = Math.min(room.width / map.width, room.height / map.height) * 0.96
    m.translate((room.width - k * map.width) / 2, (room.height - k * map.height) / 2)
    const seen = (x, y) => street || run.seen[Math.floor(y) * map.width + Math.floor(x)] === '1'
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
      const t = map.tiles[y][x]
      if (!seen(x, y)) continue
      m.fillStyle = street ? t === T.WALL ? '#6a4a4e' : t === T.ROAD || t === T.PATH || t === T.PLAZA ? '#8f8494' : t === T.WATER ? '#3f6a9a' : t === T.TREE ? '#2f5a4a' : t === T.RAMPART ? '#b8a890' : '#3e4c5e' : t === T.WALL ? '#c9b08a' : places.walkable(map, x, y) ? '#46405a' : '#6e6276'
      m.fillRect(x * k, y * k, k + 0.5, k + 0.5)
    }
    m.textAlign = 'center'; m.textBaseline = 'middle'; m.lineJoin = 'round'
    // Names that would cover each other move up or down a line.
    const letters = Math.max(10, Math.min(15, room.width / 42)), names = []
    const sign = (words, x, y, colour, tall) => {
      m.font = `700 ${tall}px ${FONT}`
      const half = m.measureText(words).width / 2 + 2, px = clamp(x * k, half, map.width * k - half), py = words.length < 2 ? y * k : [0, 1, -1, 2, -2].map(i => y * k + i * tall).find(at => !names.some(n => Math.abs(n.px - px) < n.half + half && Math.abs(n.py - at) < tall)) ?? y * k
      if (words.length > 1) names.push({ px, py, half })
      m.lineWidth = 4; m.strokeStyle = INK; m.strokeText(words, px, py); m.fillStyle = colour; m.fillText(words, px, py)
    }
    if (street) for (const d of region.doors) if (doorName(run, d.id) !== 'A home' && d.place) sign(doorName(run, d.id), d.hatch ? d.spot.x : d.tile[0] * 2 + 1, d.hatch ? d.spot.y + 2 : d.tile[1] * 2 + 1, CREAM, letters)
    if (!street) for (const t of thingsHere(run)) if (seen(t.x, t.y)) { if (t.kind === 'stairs') sign(t.to > run.at.level === !!map.underground ? '▼' : '▲', t.x, t.y, GOLD, letters * 1.3); if (t.kind === 'out') sign('Out', t.x, t.y, CREAM, letters) }
    if (spot && seen(spot.x, spot.y)) sign('◆', spot.x, spot.y, GOLD, letters * 1.6)
    m.fillStyle = '#fff'; m.strokeStyle = INK; m.lineWidth = 2; m.beginPath(); m.arc(run.lead.x * k, run.lead.y * k, Math.max(k * 0.8, 5), 0, 7); m.fill(); m.stroke()
  }

  /** A picture of each class for its card, and of the grocer for the counter. */
  function faces() {
    const stage = new THREE.Scene(), lens = new THREE.PerspectiveCamera(15, 1, 0.1, 10), out = {}, was = renderer.getPixelRatio(), { x, y } = renderer.getSize(new THREE.Vector2()), key = new THREE.DirectionalLight('#ffd9a0', 2.6)
    key.position.set(1, 1.5, 2)
    stage.add(new THREE.HemisphereLight('#dfe6ff', '#3a3450', 2.2), key)
    renderer.setPixelRatio(1); renderer.setSize(120, 120, false); renderer.setClearColor('#000', 0)
    for (const kind of Object.keys(sitters)) {
      const { person: p } = sitters[kind], { head } = bodyOf(p).bones
      p.tint(...LOOKS[kind]?.tint ?? [1, 1, 1]); p.move({ time: 0 })
      p.root.rotation.y = 0.35
      stage.add(p.root)
      p.root.updateMatrixWorld(true); const { y: eyes } = head.getWorldPosition(v3)
      lens.position.set(0, eyes + 0.06, 1.95); lens.lookAt(0, eyes + 0.03, 0)
      renderer.render(stage, lens)
      out[kind] = renderer.domElement.toDataURL('image/png')
      drop(sitters[kind])
    }
    renderer.setPixelRatio(was); renderer.setSize(x, y)
    return out
  }

  /** The light over the streets, night or the morning after the story, and rooms opened from above. */
  function mood(run, saved = run?.step >= 5 && !run.away) {
    const roots = scene.children.filter(o => o !== actors && o !== camera)
    for (const g of roots) g.traverse(o => { for (const m of o.material ? [o.material].flat() : []) open(m) })
    renderer.toneMappingExposure = 1.15
    if (!run || run.at.door === null) {
      const m = saved ? DAWN : NIGHT
      sun.color.set(m.sun[0]); sun.intensity = m.sun[1] * faint; hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2] * faint; scene.environmentIntensity = m.glow
      return
    }
    // The ceiling goes, and cut walls get a dark top.
    for (const root of roots) for (const g of root.children) if (g.name === 'upper') g.visible = false; else if (g.name === 'cap') g.visible = true
    scene.fog.near = 400; scene.fog.far = 900
    camera.far = 2000
  }
  return {
    react, chart, faces, clear, project, ground, cam, want, mood,
    get busy() { return queue.length > 0 },
    /** Where the one who acts now stands, while events play. */
    get acting() { const c = queue[0]?.id && crew.get(queue[0].id); return c ? { x: c.x, y: c.y } : null },
    figure: id => crew.get(id),
    /** True when the map the squad is on is the one being shown. */
    ready: run => !busy && shown === keyOf(run),
    /** The same place in another look or quality. Both at once are one piece of work. */
    async dress(run, look, quality) {
      busy = look; shown = ''; soften(look)
      try { folk.restyle(drawn(look)); fx.restyle(!!STYLES[look][1].art); await Promise.all([view.restyle(STYLES[look][1]), view.setQuality(quality), folk.setQuality(detail(quality))]); await (everybody = warm()) } finally { busy = null }
      await this.show(run)
    },
    async show(run) {
      const key = keyOf(run)
      busy = key
      clear()
      try { await Promise.all([view.show(run ? regionOf(run) : home, run?.at ?? home.start), everybody]); if (run) await gather(run); mood(run); await view.prepare(); shown = key; const street = !run || run.at.door === null; cam.pitch = street ? -0.86 : -0.98; cam.wide = street ? 1.3 : 1 } finally { busy = null }
    },
    /** How many squares fit across and up the screen for each step the camera is away. */
    span() { const high = 2 * Math.tan(camera.fov * Math.PI / 360) * cam.wide; return { wide: high * camera.aspect, deep: high / -Math.sin(cam.pitch) } },
    /** Puts the camera over a square at once, as after a door. */
    jump(x, y) { cam.x = want.x = x; cam.y = want.y = y },
    /** The starting distance and turn for this screen. */
    reset() { want.dist = innerHeight > innerWidth * 1.2 ? 27 : innerHeight < 480 ? 15 : 18; want.yaw = -HALF },
    talk(id) { talking = id }, ping(x, y) { ping = { x, y, at: performance.now() } },
    /** A slow look over the town behind the title. */
    stroll(now, calm) {
      for (const mesh of crowd) mesh.visible = false
      for (const o of [...Object.values(fixed), marker, flame]) o.visible = false
      for (const c of crew.values()) c.person.root.visible = false
      cut.cutAbove.value = 1e9; cut.seenSize.value.set(0, 0)
      const yaw = -1.1 + (calm ? 0 : now / 42000), dist = innerWidth < innerHeight ? 62 : 46, pitch = -0.52
      view.look({ x: 46 - Math.cos(yaw) * Math.cos(pitch) * dist, y: 40 - Math.sin(yaw) * Math.cos(pitch) * dist, z: -Math.sin(pitch) * dist, yaw, pitch })
      lamp.intensity = 0
      view.draw()
      pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, sight.width, sight.height)
    },
    frame: draw,
    resize(dpr) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(innerWidth, innerHeight)
      camera.aspect = innerWidth / innerHeight
      camera.fov = innerWidth < innerHeight ? 42 : 34
      camera.updateProjectionMatrix()
    },
    /** Somebody of a class on a canvas of the item screens, slowly turning. They are people of their own, as a person stands in one place. */
    mirror(canvas) {
      const at = library.portrait({ THREE, renderer, canvas, back: '#3b2c20' }), all = new Map()
      return {
        draw(kind, now) {
          if (!canvas.clientWidth) return
          if (!all.has(kind)) all.set(kind, dressed(LOOKS[kind]))
          const c = all.get(kind)
          c.person.tint(...(LOOKS[kind].tint ?? [1, 1, 1]).map(v => v * 1.1))
          c.person.move({ time: now / 1000, glance: Math.sin(now / 1900) * 0.3 })
          const body = bodyOf(c.person)
          if (body && c.shield && c.strapped !== body) strap(c, body)
          at.draw(c.person, 0.4 + Math.sin(now / 2600) * 0.16)
        },
        dispose() { for (const c of all.values()) drop(c) },
      }
    },
    get canvas() { return renderer.domElement },
    get info() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, people: crew.size } },
  }
}
/** A thing made of a few flat shapes in the form the people library holds: corners in millimetres, then faces by colour. */
function held(parts, hold, grip) {
  const v = [], f = parts.map(([colour, points]) => { const face = [colour]; for (let i = 0; i < points.length; i += 3) { face.push(v.length / 3); v.push(points[i] * 1000, points[i + 1] * 1000, points[i + 2] * 1000) } return face })
  return { hold, grip, v, f }
}
