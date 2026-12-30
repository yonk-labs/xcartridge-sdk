// The picture: a three.js scene that shows the state of the rules. It only reads the state.
// Map x, y and z become scene x, z and y. Everything of one kind is one InstancedMesh, so a level costs few draw calls.
// Every material is made and compiled once in `painter`. Nothing below may add one while a level runs.
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, DynamicDrawUsage, Euler,
  Float32BufferAttribute, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera,
  PlaneGeometry, PointLight, Points, PointsMaterial, Quaternion, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
} from './three.js'
import { fps } from './sdk.js'
import { ITEMS, TOOLS, TOOL_LIST } from './data.js'
import { LEVELS, worldOf } from './rules.js'
import { boot, drones, fittings, pickups, plate, tools } from './models.js'

const DOOR = 1.35, SPOTS = 4, SHEET = 32, MARKS = 12, HALF = Math.PI / 2
const PICTURES = ['wall-station', 'wall-machine', 'wall-ice', 'floor-deck', 'floor-snow', 'door', 'sky']
/** Light of each level: what is always there, and the colour of its lamps. */
const MOOD = [{ base: [0.17, 0.21, 0.31], lamp: [0.95, 0.5, 0.2] }, { base: [0.24, 0.31, 0.42], lamp: [1, 0.6, 0.3] }, { base: [0.19, 0.25, 0.38], lamp: [0.8, 0.4, 0.14] }]
const GLOW = { patch: [1, 0.3, 0.25], supply: [0.3, 0.6, 1], orange: [1, 0.5, 0.1], blue: [0.2, 0.5, 1], arc: [0.3, 0.8, 1], flare: [1, 0.35, 0.2] }
const mix = (a, b, t) => a + (b - a) * t

export async function loadArt() {
  const loader = new TextureLoader()
  return Object.fromEntries(await Promise.all(PICTURES.map(async name => {
    const t = await loader.loadAsync(`./art/${name}.webp`)
    t.colorSpace = SRGBColorSpace
    t.wrapS = t.wrapT = RepeatWrapping
    t.anisotropy = 4
    return [name, t]
  })))
}

export function painter(canvas, sight, rim, art) {
  const renderer = new WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' })
  const scene = new Scene(), stage = new Group(), camera = new PerspectiveCamera(62, 1, 0.03, 120), pen = sight.getContext('2d')
  scene.fog = new Fog('#1a2c52', 9, 46)
  scene.background = new Color('#0b1a3a')
  scene.add(stage, camera, new HemisphereLight('#dfeaff', '#8791a8', 2))
  const moon = new DirectionalLight('#cfe0ff', 1.2)
  moon.position.set(-4, 9, 5)
  // The only two moving lights: a lamp the player wears, and the flash of the last shot or burst.
  const worn = new PointLight('#ffe2bd', 2, 7, 1.4), flash = new PointLight('#ffc27a', 0, 9, 1.5)
  // Behind the shoulder, so the tool in hand is not burnt white.
  worn.position.set(0.2, 0.5, 0.7)
  camera.add(worn)
  scene.add(moon, flash)
  camera.rotation.order = 'YXZ'

  // ---- Materials ----
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = SHEET * SPOTS
  const sheetPen = sheet.getContext('2d'), lit = new CanvasTexture(sheet)
  lit.flipY = false
  const marks = { count: { value: 0 }, line: { value: new Float32Array(MARKS * 4) }, more: { value: new Float32Array(MARKS * 4) } }
  /** Lambert, with three additions: the texture follows the world instead of the mesh, lamps are baked into one small
   *  picture of the level, and floor marks are painted by the floor itself, so they follow every step and ledge. */
  function solid(map, scale) {
    const material = new MeshLambertMaterial({ map })
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { lit: { value: lit }, texScale: { value: scale }, markCount: marks.count, markLine: marks.line, markMore: marks.more })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float texScale; varying vec3 vSpot; varying vec3 vUp;')
        .replace('#include <uv_vertex>', `
          vec3 spot = (instanceMatrix * vec4(position, 1.)).xyz, up = normalize(mat3(instanceMatrix) * normal);
          vMapUv = (abs(up.y) > .5 ? spot.xz : abs(up.x) > .5 ? spot.zy : spot.xy) * texScale;
          vSpot = spot; vUp = up;`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D lit; uniform int markCount; uniform vec4 markLine[${MARKS}]; uniform vec4 markMore[${MARKS}]; varying vec3 vSpot; varying vec3 vUp;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.rgb *= texture2D(lit, (vSpot.xz + vUp.xz * .12) / ${SHEET}.).rgb * 2.;`)
        .replace('#include <emissivemap_fragment>', `
          if (vUp.y > .5) for (int i = 0; i < ${MARKS}; i++) {
            if (i >= markCount) break;
            vec2 a = markLine[i].xy, along = markLine[i].zw - a, off = vSpot.xz - a;
            float r = markMore[i].y, done = markMore[i].z, span = dot(along, along), at = span > 0. ? clamp(dot(off, along) / span, 0., 1.) : 0.;
            float far = length(off - along * at) / r;
            if (far > 1. || abs(vSpot.y - markMore[i].x) > 1.) continue;
            // A bright rim, stripes, and a filling that reaches the rim when it hits.
            float rim = smoothstep(.86, .93, far), stripe = step(.5, fract((vSpot.x + vSpot.z) * 2.5)) * .22;
            float fill = span > 0. ? step(dot(off, along) / sqrt(span), done * sqrt(span) + r) : step(far, done);
            diffuseColor.rgb *= .3;
            totalEmissiveRadiance += vec3(1., .16, .04) * max(rim, stripe + fill * .5);
          }`)
    }
    return material
  }
  const skins = { station: solid(art['wall-station'], 0.55), machine: solid(art['wall-machine'], 0.5), ice: solid(art['wall-ice'], 0.42), deck: solid(art['floor-deck'], 0.75), snow: solid(art['floor-snow'], 0.35) }
  const metal = new MeshLambertMaterial({ vertexColors: true, emissive: '#141a24' }), light = new MeshBasicMaterial({ vertexColors: true, fog: false })
  const panel = new MeshLambertMaterial({ map: art.door, emissive: '#10141c' }), dark = new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.42, depthWrite: false })
  const dot = document.createElement('canvas')
  dot.width = dot.height = 64
  const dotPen = dot.getContext('2d'), blur = dotPen.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [at, a] of [[0, 1], [0.25, 0.6], [0.6, 0.15], [1, 0]]) blur.addColorStop(at, `rgba(255,255,255,${a})`)
  dotPen.fillStyle = blur; dotPen.fillRect(0, 0, 64, 64)
  const soft = new CanvasTexture(dot), haze = new MeshBasicMaterial({ map: soft, blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false })

  // ---- Meshes, made once with room for the largest level ----
  const colour = new Color(1, 1, 1), matrix = new Matrix4(), place = new Vector3(), size = new Vector3(), spin = new Quaternion(), angles = new Euler(0, 0, 0, 'YXZ')
  const many = (geometry, material, room, tinted = true) => {
    const mesh = new InstancedMesh(geometry, material, room)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    if (tinted) for (let i = 0; i < room; i++) mesh.setColorAt(i, colour.setRGB(1, 1, 1))
    stage.add(mesh)
    return mesh
  }
  /** Adds one copy to a mesh. Turns are round y, then x, then z. */
  function put(mesh, x, y, z, turn = 0, sx = 1, sy = 1, sz = 1, tint = null, pitch = 0, roll = 0) {
    const i = mesh.count
    if (i >= mesh.instanceMatrix.count) return
    mesh.count++
    mesh.setMatrixAt(i, matrix.compose(place.set(x, y, z), spin.setFromEuler(angles.set(pitch, turn, roll)), size.set(sx, sy, sz)))
    if (mesh.instanceColor) mesh.setColorAt(i, tint ?? colour.setRGB(1, 1, 1))
  }
  const done = mesh => { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true }
  const quad = new PlaneGeometry(1, 1), parts = fittings(), kinds = drones(), held = tools()
  const still = {
    ...Object.fromEntries(Object.entries(skins).map(([name, skin]) => [name, many(quad, skin, 1500, false)])),
    rim: many(new BoxGeometry(1, 1, 1), skins.snow, 90, false), crate: many(parts.crate, metal, 40), lamp: many(parts.lamp, metal, 40), bulb: many(parts.bulb, light, 60),
    pad: many(parts.pad, metal, 8), beam: many(parts.beam, metal, 30), lip: many(new BoxGeometry(1, 1, 1).setAttribute('color', new Float32BufferAttribute(new Float32Array(72).fill(1), 3)), metal, 260), mast: many(parts.mast, metal, 1),
  }
  const doors = many(new BoxGeometry(1, 1, 0.2), panel, 20), coils = many(parts.coil, light, 4), arrows = many(parts.arrow, light, 4), shells = many(parts.shell, metal, 16)
  const crowd = Object.fromEntries(Object.entries(kinds).map(([name, k]) => [name, { body: many(k.body, metal, name === 'array' ? 1 : 24), glow: many(k.glow, light, name === 'array' ? 1 : 24) }]))
  const plates = many(plate(), metal, 3), items = Object.fromEntries(Object.entries(pickups(held)).map(([name, g]) => [name, many(g, metal, 12)]))
  const shade = many(new CircleGeometry(1, 20), dark, 40, false)
  const halo = many(quad, haze, 420)
  halo.renderOrder = 2

  const sky = new Mesh(new SphereGeometry(100, 48, 20, 0, Math.PI * 2, 0, 1.94), new MeshBasicMaterial({ map: art.sky, side: BackSide, fog: false, depthWrite: false }))
  sky.renderOrder = -1
  const plain = many(quad, skins.snow, 1, false)
  put(plain, 15, -3, 15, 0, 260, 260, 1, null, -HALF)
  const flakes = new BufferGeometry(), FLAKES = 460, WIDE = 15
  const drift = new Float32Array(FLAKES * 3)
  // Only for the eye, so it does not come from the seed.
  for (let i = 0; i < drift.length; i++) drift[i] = Math.random() * WIDE
  flakes.setAttribute('position', new Float32BufferAttribute(drift.slice(), 3).setUsage(DynamicDrawUsage))
  const snow = new Points(flakes, new PointsMaterial({ map: soft, size: 0.075, transparent: true, depthWrite: false, opacity: 0.8 }))
  snow.frustumCulled = false
  stage.add(sky, snow)

  // The tool in hand is small and close, so no wall ever cuts through it.
  const grip = new Group(), glove = metal.clone(), hand = Object.fromEntries(Object.entries(held).map(([name, t]) => { const mesh = new Mesh(t.body, glove); mesh.visible = false; grip.add(mesh); return [name, mesh] }))
  grip.scale.setScalar(0.6)
  camera.add(grip)
  const leg = new Mesh(boot(), glove)
  leg.visible = false; camera.add(leg)

  // ---- One level ----
  let level = null, W = 1, H = 1, ratio = 1
  /** Lamps shine as far as nothing is in the way, ledges included. The result is one small picture, seen from above. */
  function bake(world, lamps, base) {
    const { map } = world, n = SHEET * SPOTS, rough = new Float32Array(n * n * 3), shut = { doors: map.doors.map(() => 0) }, image = sheetPen.createImageData(n, n)
    const floor = (x, y) => { const c = Math.floor(y) * map.width + Math.floor(x); return x < 0 || y < 0 || x >= map.width || y >= map.height || map.walls[c] ? null : map.floors[c] }
    for (let i = 0; i < n * n; i++) {
      const x = (i % n + 0.5) / SPOTS, y = (Math.floor(i / n) + 0.5) / SPOTS, z = floor(x, y)
      if (z === null) continue
      // Corners and the foot of a ledge are darker.
      let open = 1
      for (const [dx, dy] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { const near = floor(x + dx, y + dy); if (near === null || near > z + 0.35) open -= 0.17 }
      const lights = [0, 0, 0]
      for (const l of lamps) {
        const far = Math.hypot(l.x - x, l.y - y)
        if (far > l.far || !fps.clearLine(world, shut, l, { x, y, z: z + 0.12 })) continue
        const k = l.power * (1 - far / l.far) ** 1.7
        for (let c = 0; c < 3; c++) lights[c] += l.rgb[c] * k
      }
      for (let c = 0; c < 3; c++) rough[i * 3 + c] = (base[c] + lights[c]) * open
    }
    // Spots inside walls take the light beside them, so that no dark edge shows. Then all are smoothed a little.
    const read = (src, x, y, c) => src[(Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))) * 3 + c]
    const full = rough.slice()
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 3; c++) if (!rough[(y * n + x) * 3 + c]) {
      let most = 0
      for (let d = 1; d < 3; d++) most = Math.max(most, read(rough, x + d, y, c), read(rough, x - d, y, c), read(rough, x, y + d, c), read(rough, x, y - d, c))
      full[(y * n + x) * 3 + c] = most || base[c]
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      for (let c = 0; c < 3; c++) image.data[(y * n + x) * 4 + c] = 255 * Math.min(1, (read(full, x, y, c) * 2 + read(full, x + 1, y, c) + read(full, x - 1, y, c) + read(full, x, y + 1, c) + read(full, x, y - 1, c)) / 6)
      image.data[(y * n + x) * 4 + 3] = 255
    }
    sheetPen.putImageData(image, 0, 0)
    lit.needsUpdate = true
  }
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  function build(world, number) {
    level = { world, number, doors: [], pads: [] }
    const { map } = world, plan = LEVELS[number], mood = MOOD[number], ground = still[plan.ground], w = map.width
    for (const mesh of Object.values(still)) mesh.count = 0
    const cell = (x, y) => y * w + x, wall = (x, y) => map.walls[cell(x, y)], floor = (x, y) => map.floors[cell(x, y)], crate = (x, y) => plan.map[y]?.[x] === 'c'
    /** An upright square of a wall between two heights, on the side of a cell that `dx, dy` points to, seen from that cell. */
    const upright = (mesh, x, y, dx, dy, from, to, out = 1) => put(mesh, x + 0.5 + dx * 0.5, (from + to) / 2, y + 0.5 + dy * 0.5, Math.atan2(-dx * out, -dy * out), 1, to - from)
    const lamps = []
    for (let y = 0; y < map.height; y++) for (let x = 0; x < w; x++) {
      if (map.walls[cell(x, y)]) continue
      const z = floor(x, y)
      if (crate(x, y)) {
        const foot = Math.min(...sides.filter(([a, b]) => !wall(x + a, y + b) && !crate(x + a, y + b)).map(([a, b]) => floor(x + a, y + b)))
        put(still.crate, x + 0.5, foot, y + 0.5, 0, 1, z - foot)
      } else put(ground, x + 0.5, z, y + 0.5, 0, 1, 1, 1, null, -HALF)
      for (const [dx, dy] of sides) {
        const kind = wall(x + dx, y + dy)
        if (kind === 'rim') put(still.rim, x + dx + 0.5, z - 0.6, y + dy + 0.5, 0, 1, 2 + ((x * 7 + y * 3) % 5) * 0.06, 1)
        else if (kind) upright(still[kind], x, y, dx, dy, z, plan.top)
        else if (floor(x + dx, y + dy) < z && !crate(x, y)) {
          const low = floor(x + dx, y + dy)
          upright(plan.ground === 'snow' ? still.ice : still.machine, x, y, dx, dy, low, z, -1)
          // Yellow means a ledge that cannot be climbed again.
          const drop = z - low > world.player.step + 0.01
          put(still.lip, x + 0.5 + dx * 0.47, z + 0.012, y + 0.5 + dy * 0.47, 0, dx ? 0.07 : 1, 0.03, dx ? 1 : 0.07, drop ? colour.set('#ffb01f') : colour.set('#c4d0dc'))
        }
      }
    }
    map.doors.forEach(d => {
      const x = d.cell % w, y = Math.floor(d.cell / w), z = map.floors[d.cell], across = !!wall(x, y - 1), side = across ? wall(x, y - 1) : wall(x - 1, y)
      for (const s of [-1, 1]) {
        upright(still[side], x, y, across ? s : 0, across ? 0 : s, z + DOOR, plan.top, -1)
        const paint = d.key === 'blue' ? '#3f8cff' : d.key ? '#ff8420' : '#8fe3a8'
        // One lamp for the orange card, two for the blue one.
        for (const at of d.key === 'blue' ? [-0.2, 0.2] : [0]) put(still.bulb, x + 0.5 + (across ? s * 0.48 : at), z + DOOR + 0.2, y + 0.5 + (across ? at : s * 0.48), across ? (s > 0 ? 0 : Math.PI) : -s * HALF, 1, 0.3, d.key ? 1.1 : 1.6, colour.set(paint))
        if (d.key) lamps.push({ x: x + 0.5 + (across ? s * 0.7 : 0), y: y + 0.5 + (across ? 0 : s * 0.7), z: z + 1.2, far: 3, power: 0.7, rgb: d.key === 'blue' ? [0.3, 0.55, 1] : [1, 0.5, 0.15] })
      }
      put(ground, x + 0.5, z + DOOR, y + 0.5, 0, 1, 1, 1, null, HALF)
      level.doors.push({ x: x + 0.5, y: y + 0.5, z, turn: across ? HALF : 0, tint: d.key === 'blue' ? '#8db8ff' : d.key ? '#ffb37a' : '#ffffff' })
    })
    for (const t of map.things) {
      const x = Math.floor(t.x), y = Math.floor(t.y), z = floor(x, y)
      if (t.kind === 'light') {
        // It hangs on the wall beside its cell.
        const [dx, dy] = sides.find(([a, b]) => wall(x + a, y + b)), lx = t.x + dx * 0.5, ly = t.y + dy * 0.5, high = z + 1.75
        put(still.lamp, lx, high, ly, Math.atan2(dy, -dx)); put(still.bulb, lx, high, ly, Math.atan2(dy, -dx), 1, 1, 1, colour.setRGB(1, 0.86, 0.62))
        lamps.push({ x: t.x + dx * 0.3, y: t.y + dy * 0.3, z: high, far: 6.5, power: 1.1, rgb: mood.lamp, bulb: { x: t.x + dx * 0.4, y: t.y + dy * 0.4 } })
      }
      if (t.kind === 'heater' || t.kind === 'exit') {
        put(still.pad, t.x, z, t.y)
        level.pads.push({ ...t, z, index: map.things.indexOf(t) })
        lamps.push({ x: t.x, y: t.y, z: z + 0.8, far: 4, power: 0.6, rgb: t.kind === 'exit' ? [0.35, 1, 0.55] : [1, 0.5, 0.2] })
      }
    }
    if (plan.ground === 'deck') {
      // The storm took the roof. Its beams are still up.
      for (let y = 2.5; y < map.height; y += 4) put(still.beam, w / 2, plan.top - 0.1, y, 0, w)
      for (let x = 4.5; x < w; x += 8) put(still.beam, x, plan.top - 0.24, map.height / 2, HALF, map.height)
    }
    const mast = [[36, -14], [38, -9], [14.5, -3.4]][number]
    put(still.mast, mast[0], number === 2 ? -1 : -2, mast[1])
    level.mast = { x: mast[0], y: mast[1], z: number === 2 ? 14 : 13 }
    level.lamps = lamps.filter(l => l.bulb)
    for (const mesh of Object.values(still)) done(mesh)
    bake(world, lamps, mood.base)
  }

  // ---- What moves ----
  let puffs = [], sparks = [], lines = [], fallen = new Map(), hits = new Map(), hurt = null, shot = -1e9, swapped = -1e9, tool = '', eyeZ = null, rush = 0, blown = -1e9, shake = 0, marked = -1e9
  function clear() { puffs = []; sparks = []; lines = []; fallen = new Map(); hits = new Map(); hurt = null; shot = swapped = blown = marked = -1e9; eyeZ = null; tool = ''; flash.intensity = 0 }
  const burstOf = (x, y, z, count, speed, rgb) => { for (let i = 0; i < count && sparks.length < 160; i++) { const a = Math.random() * 6.283, k = Math.random() * speed; sparks.push({ x, y, z, vx: Math.cos(a) * k, vy: Math.sin(a) * k, vz: 0.8 + Math.random() * speed, life: 0.3 + Math.random() * 0.5, rgb }) } }
  const muzzle = new Vector3()
  /** Takes in what happened in one tick. */
  function react(run, now, calm) {
    const s = run.fps, p = s.player
    for (const e of s.events) {
      if (e.type === 'shot') { shot = now; flash.color.set(e.kind === 'arc' ? '#8fe6ff' : '#ffc27a'); flash.position.copy(camera.position); flash.intensity = 5 }
      if ((e.type === 'spark' || e.type === 'hit') && shot === now && !TOOLS[p.gun].speed && (e.kind === p.gun || e.type === 'hit')) lines.push({ x: e.x, y: e.y, z: e.z, at: now, arc: p.gun === 'arc' })
      if (e.type === 'spark') burstOf(e.x, e.y, e.z, 4, 1.4, e.kind === 'arc' ? [0.4, 0.8, 1] : [1, 0.7, 0.3])
      if (e.type === 'hit') { hits.set(e.foe, now); marked = now; burstOf(e.x, e.y, e.z, 6, 1.8, [1, 0.75, 0.35]) }
      if (e.type === 'break') { fallen.set(e.foe, now); burstOf(e.x, e.y, e.z, 26, 3, [1, 0.55, 0.2]); puffs.push({ x: e.x, y: e.y, z: e.z, r: e.kind === 'array' ? 1.6 : 0.6, at: now }); flash.color.set('#ff9a4a'); flash.position.set(e.x, e.z + 0.3, e.y); flash.intensity = 6 }
      if (e.type === 'burst') { puffs.push({ x: e.x, y: e.y, z: e.z, r: e.amount, at: now }); burstOf(e.x, e.y, e.z + 0.1, 18, 3, [1, 0.5, 0.15]); flash.color.set('#ff8a3a'); flash.position.set(e.x, e.z + 0.6, e.y); flash.intensity = 9; if (Math.hypot(e.x - p.x, e.y - p.y) < 4) shake = calm ? 0 : 0.05 }
      if (e.type === 'phase') { blown = now; burstOf(e.x, e.y, e.z, 40, 4, [1, 0.6, 0.2]); puffs.push({ x: e.x, y: e.y, z: e.z, r: 1.2, at: now }) }
      if (e.type === 'hurt') { hurt = { x: e.x, y: e.y, at: now }; shake = calm ? 0 : 0.04 }
    }
    if (run.events.includes('again') || run.events.includes('level')) clear()
  }
  const glare = new Color()
  /** A soft light that always faces the eye. */
  function shine(x, y, z, r, red, green, blue) {
    const i = halo.count
    if (i >= halo.instanceMatrix.count) return
    halo.count++
    halo.setMatrixAt(i, matrix.compose(place.set(x, z, y), camera.quaternion, size.set(r, r, r)))
    halo.setColorAt(i, colour.setRGB(red, green, blue))
  }
  const live = [doors, coils, arrows, shells, plates, shade, halo, ...Object.values(items), ...Object.values(crowd).flatMap(c => [c.body, c.glow])]

  function scenePass(run, old, a, now, dt, calm) {
    const s = run.fps, p = s.player, q = old?.fps.player ?? p, world = worldOf(run)
    if (level?.number !== run.level) build(world, run.level)
    for (const mesh of live) mesh.count = 0
    // Follow the head. Steps up are smoothed, falls are not.
    const jump = Math.hypot(p.x - q.x, p.y - q.y) > 0.5, ex = jump ? p.x : mix(q.x, p.x, a), ey = jump ? p.y : mix(q.y, p.y, a), ez = (jump ? p.z : mix(q.z, p.z, a)) + fps.stature(world, p).eye
    eyeZ = eyeZ === null || jump || ez < eyeZ ? ez : mix(eyeZ, ez, 1 - Math.exp(-dt * 13))
    const speed = Math.hypot(p.vx, p.vy) / world.player.speed, down = p.hp ? 0 : Math.min(1, (100 - run.wait) / 40)
    shake = Math.max(0, shake - dt * 0.12)
    const step = calm ? 0 : Math.sin(now / 105) * 0.012 * speed
    camera.position.set(ex + (Math.random() - 0.5) * shake, eyeZ + step - down * 0.35, ey + (Math.random() - 0.5) * shake)
    camera.rotation.set(mix(q.pitch, p.pitch, a), -(q.yaw + fps.turnTo(q.yaw, p.yaw) * a) - HALF, down * 0.5)
    camera.updateMatrixWorld()
    sky.position.copy(camera.position)
    flash.intensity = Math.max(0, flash.intensity - dt * 42)

    level.doors.forEach((d, i) => put(doors, d.x, d.z + DOOR / 2 + s.doors[i] * (DOOR - 0.04), d.y, d.turn, 1, DOOR, 1, colour.set(d.tint)))
    for (const t of level.pads) {
      const pulse = calm ? 1 : 0.8 + Math.sin(now / 260) * 0.2, on = run.heater === t.index
      if (t.kind === 'exit') { put(arrows, t.x, t.z + 0.15 + (calm ? 0 : (now / 900) % 0.35), t.y, 0, 0.8, 0.8, 0.8, colour.setRGB(0.25, 1 * pulse, 0.5)); shine(t.x, t.y, t.z + 0.7, 2.4, 0.08, 0.35, 0.16) } else {
        put(coils, t.x, t.z, t.y, 0, 1, 1, 1, on ? colour.setRGB(1, 0.5 * pulse, 0.12) : colour.setRGB(0.22, 0.24, 0.28))
        if (on) shine(t.x, t.y, t.z + 0.4, 1.9, 0.5 * pulse, 0.2 * pulse, 0.04)
      }
    }
    for (const l of level.lamps) shine(l.bulb.x, l.bulb.y, l.z, 1, 0.5, 0.28, 0.1)
    if (calm || now % 1600 < 900) shine(level.mast.x, level.mast.y, level.mast.z + 1, 3.2, 1, 0.08, 0.05)
    for (const item of s.items) {
      const z = world.map.floors[Math.floor(item.y) * world.map.width + Math.floor(item.x)], big = ITEMS[item.kind].heal || ITEMS[item.kind].ammo ? 1 : 1.35, rgb = GLOW[item.kind]
      put(items[item.kind], item.x, z + (calm ? 0 : Math.sin(now / 400 + item.x) * 0.04), item.y, calm ? 0.8 : now / 1100, big, big, big)
      shine(item.x, item.y, z + 0.32, big * 1.1, rgb[0] * 0.4, rgb[1] * 0.4, rgb[2] * 0.4)
    }

    s.foes.forEach((f, i) => {
      const was = old?.fps.foes[i]?.id === f.id ? old.fps.foes[i] : f, kind = crowd[f.kind], { tall, radius } = world.foes[f.kind], boss = f.kind === 'array'
      const x = mix(was.x, f.x, a), y = mix(was.y, f.y, a), z = mix(was.z, f.z, a), far = Math.hypot(x - ex, y - ey)
      const yaw = was.yaw + fps.turnTo(was.yaw, f.yaw) * a, struck = now - (hits.get(f.id) ?? -1e9) < 90
      if (f.mode === 'broken') {
        // It drops, tips over and goes dark. One from an old save lies there already.
        const k = Math.min(1, (now - (fallen.get(f.id) ?? -1e9)) / (boss ? 1100 : 420)), tip = k * k * (boss ? 1.35 : 1.15)
        put(kind.body, x, z + (boss ? 0.1 * k : -tall * 0.1 * k), y, -yaw, 1, 1, 1, colour.setRGB(0.55, 0.55, 0.6), 0, tip)
        put(kind.glow, x, z + (boss ? 0.1 * k : -tall * 0.1 * k), y, -yaw, 1, 1, 1, colour.setRGB(0.07, 0.07, 0.09), 0, tip)
        return
      }
      const asleep = f.mode === 'asleep', ready = f.mode === 'windup' ? Math.min(1, Math.max(0, 1 - (f.until - s.t - a) / fps.foeKind(world, f).windup)) : f.mode === 'charge' ? 1 : 0
      const bob = calm || asleep ? 0 : Math.sin(now / 260 + f.id * 2) * 0.035, jitter = calm ? 0 : ready * 0.03 * Math.sin(now / 14 + f.id), lean = f.mode === 'charge' ? -0.3 : f.kind === 'mite' ? ready * 0.35 : 0
      const tint = struck ? glare.setRGB(2.6, 2.4, 2.2) : glare.setRGB(1 + ready * 0.5, 1, 1)
      put(kind.body, x + jitter, z + bob, y, -yaw, 1, 1, 1, tint, 0, lean)
      const hot = asleep ? 0.45 : 1 + ready * 1.4
      put(kind.glow, x + jitter, z + bob, y, -yaw, 1, 1, 1, colour.setRGB(hot, asleep ? 0.4 : 1 + ready * 5, asleep ? 0.5 : 1 + ready * 2), 0, lean)
      put(shade, x, z + 0.02, y, 0, radius * 1.05, radius * 1.05, 1, null, -HALF)
      // The light of the eye never gets smaller than a few pixels, so a drone is seen in the dark and from afar.
      const eye = tall * (boss ? 0.53 : f.kind === 'hauler' ? 0.7 : 0.62), out = radius * 0.95, r = Math.max((boss ? 1 : 0.42) * (1 + ready * 1.6), far * 0.045), bright = asleep ? 0.35 : 0.85
      shine(x + Math.cos(yaw) * out, y + Math.sin(yaw) * out, z + eye + bob, r, bright, 0.1 * bright + ready * 0.55, 0.06 * bright + ready * 0.25)
      if (!asleep) shine(x, y, z + 0.12 + bob, radius * 1.7, 0.05, 0.16, 0.35)
      if (boss) for (let n = 0; n < 3; n++) {
        const turn = yaw + (n - 1) * 1.15
        if (n >= f.phase) put(plates, x + Math.cos(turn) * 0.05, z + 0.62 + bob, y + Math.sin(turn) * 0.05, -turn, 1, 1, 1, tint)
        // The plate that just broke flies off.
        else if (n === f.phase - 1 && now - blown < 900) { const k = (now - blown) / 900; put(plates, x + Math.cos(turn) * k * 3, z + 0.62 + k * 1.6 - k * k * 2.2, y + Math.sin(turn) * k * 3, -turn, 1, 1, 1, null, k * 5, k * 7) }
      }
    })

    for (const b of s.shots) {
      const x = b.x + b.vx * (a - 1), y = b.y + b.vy * (a - 1), z = b.z + b.vz * (a - 1)
      if (b.mine) { shine(x, y, z, 0.7, 1, 0.3, 0.12); shine(x, y, z, 0.24, 1, 0.95, 0.8); for (let i = 1; i < 5; i++) shine(x - b.vx * i * 1.3, y - b.vy * i * 1.3, z - b.vz * i * 1.3, 0.36 - i * 0.05, 0.5 / i, 0.14 / i, 0.05) } else {
        shine(x, y, z, 0.62, 1, 0.28, 0.05); shine(x, y, z, 0.26, 1, 0.9, 0.55); shine(x - b.vx * 1.6, y - b.vy * 1.6, z, 0.4, 0.5, 0.12, 0.02)
      }
    }
    // A shell on its way to a marked place flies in an arc.
    marks.count.value = Math.min(MARKS, s.marks.length)
    s.marks.slice(0, MARKS).forEach((m, i) => {
      const k = Math.min(1, (s.t + a - m.born) / (m.due - m.born))
      marks.line.value.set([m.x, m.y, m.x2, m.y2], i * 4)
      marks.more.value.set([m.z, m.r, k, 0], i * 4)
      if (m.kind !== 'burst') return
      const x = mix(m.from.x, m.x, k), y = mix(m.from.y, m.y, k), z = mix(m.from.z, m.z, k) + Math.sin(k * Math.PI) * 1.8
      put(shells, x, z, y, now / 200, 1, 1, 1, null, now / 150)
      shine(x, y, z, 0.5, 0.8, 0.35, 0.08)
    })

    // Short-lived light: tracers, sparks and bursts.
    muzzle.set(grip.position.x, grip.position.y + 0.02, -0.3).applyMatrix4(camera.matrixWorld)
    lines = lines.filter(l => now - l.at < (l.arc ? 130 : 80))
    for (const l of lines) {
      const k = 1 - (now - l.at) / (l.arc ? 130 : 80), n = l.arc ? 9 : 7
      for (let i = 1; i <= n; i++) { const t = l.arc ? i / n : 1 - k * 0.8 + i * 0.03, wild = l.arc && !calm ? (Math.random() - 0.5) * 0.16 : 0; if (t <= 1) shine(mix(muzzle.x, l.x, t) + wild, mix(muzzle.z, l.y, t) + wild, mix(muzzle.y, l.z, t) + wild, l.arc ? 0.16 : 0.09, l.arc ? 0.3 * k : 1, l.arc ? 0.8 * k : 0.8, l.arc ? k : 0.4) }
    }
    puffs = puffs.filter(f => now - f.at < 520)
    for (const f of puffs) {
      const k = (now - f.at) / 520, fade = (1 - k) * (calm ? 0.5 : 1)
      if (k < 0.3) shine(f.x, f.y, f.z + 0.35, f.r * 2.6, fade, 0.7 * fade, 0.4 * fade)
      for (let i = 0; i < 9; i++) shine(f.x + Math.cos(i * 0.7) * f.r * k * 0.85, f.y + Math.sin(i * 0.7) * f.r * k * 0.85, f.z + 0.2 + (i % 3) * 0.25 * k, f.r * (0.7 + k * 0.5), 0.6 * fade, 0.24 * fade, 0.07 * fade)
    }
    for (const b of sparks) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 7 * dt; b.z += b.vz * dt; shine(b.x, b.y, b.z, 0.07, b.rgb[0], b.rgb[1], b.rgb[2]) }
    sparks = sparks.filter(b => b.life > 0)

    snow.visible = !calm
    if (!calm) {
      const at = flakes.attributes.position, storm = run.level === 2 ? 1 : 0.55, t = now / 1000
      const box = (v, base) => { const o = base - WIDE / 2; return o + ((v - o) % WIDE + WIDE) % WIDE }
      for (let i = 0; i < FLAKES; i++) at.setXYZ(i, box(drift[i * 3] + t * 2.1 * storm, ex), box(drift[i * 3 + 1] - t * (0.9 + i % 5 * 0.12), eyeZ), box(drift[i * 3 + 2] + t * 0.8 * storm + Math.sin(t + i) * 0.2, ey))
      at.needsUpdate = true
    }

    // The tool in hand: it swings with the step, kicks, dips for a reload and comes up when changed.
    if (tool !== p.gun) { tool = p.gun; swapped = now }
    for (const name of TOOL_LIST) hand[name].visible = name === p.gun && p.hp > 0
    const kick = Math.max(0, 1 - (now - shot) / 170), rise = Math.min(1, (now - swapped) / 170), sway = calm ? 0 : Math.sin(now / 210) * 0.004 * speed, tallView = W < H
    grip.position.set((tallView ? 0.012 : 0.1) + sway, (tallView ? -0.12 : -0.082) - (1 - rise) * 0.12 - (p.reload ? 0.045 : 0) - Math.abs(sway) * 0.6, -0.17 + kick * 0.02)
    // On the run the tool is down and across.
    rush = mix(rush, p.fast ? 1 : 0, Math.min(1, dt * 9))
    grip.position.y -= rush * 0.03
    grip.rotation.set(kick * 0.13 + (p.reload ? -0.35 : 0) - rush * 0.3, (tallView ? 0.06 : 0.13) + rush * 0.5, 0)
    // The boot comes up from below, and is gone in under half a second.
    const kicked = p.boot === undefined || !p.hp ? 1 : (s.t + a - p.boot) / 26, out = kicked < 0.23 ? kicked / 0.23 : Math.max(0, 1 - (kicked - 0.38) / 0.5)
    leg.visible = kicked < 0.88
    leg.position.set(-0.05, -0.62 + Math.min(1, out) * 0.5, -0.24 - Math.min(1, out) * 0.24); leg.rotation.x = (1 - Math.min(1, out)) * -0.7
    if (kick > 0.55 && p.hp) { const at = held[p.gun].tip; muzzle.set(...at); grip.updateWorldMatrix(true, false); muzzle.applyMatrix4(grip.matrixWorld); const [r, g, b] = p.gun === 'arc' ? [0.5, 0.9, 1] : [1, 0.75, 0.35]; shine(muzzle.x, muzzle.z, muzzle.y, 0.11, r, g, b); shine(muzzle.x, muzzle.z, muzzle.y, 0.045, 1, 1, 0.9) }
    for (const mesh of live) done(mesh)
  }

  /** Crosshair, reload ring and the arc that points to where a hit came from. They sit on a small canvas in the middle. */
  function aim(run, now, calm) {
    const p = run.fps.player, n = sight.width, c = n / 2, k = n / 200
    pen.clearRect(0, 0, n, n)
    const since = hurt ? now - hurt.at : 1e9
    rim.style.opacity = !p.hp ? 0.9 : since < 700 ? (calm ? 0.5 : 0.95) * (1 - since / 700) : 0
    if (!p.hp) return
    const gap = (5 + p.kick * 260) * k
    for (const [paint, thick] of [['rgba(0,0,0,.75)', 5], [now - marked < 130 ? '#ff5a3c' : '#ffffff', 2.4]]) {
      pen.strokeStyle = paint; pen.lineWidth = thick * k; pen.beginPath()
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { pen.moveTo(c + x * gap, c + y * gap); pen.lineTo(c + x * (gap + 8 * k), c + y * (gap + 8 * k)) }
      pen.stroke()
    }
    if (p.reload) {
      pen.lineWidth = 5 * k; pen.strokeStyle = 'rgba(0,0,0,.6)'; pen.beginPath(); pen.arc(c, c, 24 * k, 0, 7); pen.stroke()
      pen.strokeStyle = '#ff8b2e'; pen.beginPath(); pen.arc(c, c, 24 * k, -HALF, -HALF + (1 - (p.reload - run.fps.t) / TOOLS[p.gun].reload) * Math.PI * 2); pen.stroke()
    }
    if (since < 700) {
      const way = Math.atan2(hurt.y - p.y, hurt.x - p.x) - p.yaw - HALF
      pen.strokeStyle = `rgba(255,90,60,${1 - since / 700})`; pen.lineWidth = 9 * k; pen.beginPath(); pen.arc(c, c, 82 * k, way - 0.42, way + 0.42); pen.stroke()
    }
  }

  function resize(dpr) {
    W = innerWidth; H = innerHeight; ratio = dpr
    renderer.setPixelRatio(dpr)
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    // A phone held upright sees more up and down, so that it still sees enough to the sides.
    camera.fov = W < H ? 82 : 62
    camera.updateProjectionMatrix()
    sight.width = sight.height = Math.round(200 * Math.min(2, devicePixelRatio))
  }
  /** Compiles every shader and draws each once. After this no fight has to wait for one. */
  function warm(run) {
    build(worldOf(run), run.level)
    for (const mesh of [...live, ...Object.values(still)]) if (!mesh.count) put(mesh, 0, -50, 0)
    marks.count.value = 0
    renderer.compile(scene, camera)
    renderer.render(scene, camera)
    clear()
    level = null
  }
  /** A picture of each tool for its button. */
  function icons() {
    const back = scene.background, out = {}
    renderer.setPixelRatio(1); renderer.setSize(192, 120, false)
    camera.aspect = 1.6; camera.fov = 24; camera.updateProjectionMatrix()
    camera.position.set(0, 60, 0); camera.rotation.set(0, 0, 0)
    stage.visible = false; scene.background = new Color('#dfe8f0')
    grip.position.set(0.026, 0.004, -0.27); grip.rotation.set(0.12, 1.25, 0)
    for (const name of TOOL_LIST) {
      for (const n of TOOL_LIST) hand[n].visible = n === name
      renderer.render(scene, camera)
      out[name] = canvas.toDataURL('image/png')
    }
    stage.visible = true; scene.background = back
    return out
  }

  /** The map so far, drawn over the game or on the pause card. Higher floor is lighter. */
  function automap(target, run) {
    const { map } = worldOf(run), s = run.fps, m = target.getContext('2d'), box = target.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio)
    target.width = box.width * sharp; target.height = box.height * sharp
    m.scale(sharp, sharp)
    const k = Math.min(box.width / map.width, box.height / map.height)
    m.translate((box.width - k * map.width) / 2, (box.height - k * map.height) / 2)
    const seen = (x, y) => s.seen[Math.floor(y) * map.width + Math.floor(x)] === '1'
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
      if (!seen(x, y)) continue
      const c = y * map.width + x, high = map.floors[c] / 2.7
      m.fillStyle = map.walls[c] ? '#8fb4d8' : `rgb(${30 + high * 60},${50 + high * 80},${84 + high * 100})`
      m.fillRect(x * k, y * k, k + 0.5, k + 0.5)
    }
    const sign = (text, x, y, paint, tall = 1.1) => { m.fillStyle = paint; m.font = `800 ${k * tall}px system-ui, sans-serif`; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillText(text, x * k, y * k) }
    map.doors.forEach((d, i) => {
      const x = d.cell % map.width, y = Math.floor(d.cell / map.width)
      if (!seen(x, y) || s.doors[i] >= 1) return
      m.fillStyle = d.key === 'blue' ? '#3f8cff' : d.key ? '#ff8420' : '#e9eef2'
      m.fillRect(x * k + 1, y * k + 1, k - 2, k - 2)
      if (d.key) sign(d.key === 'blue' ? 'B' : 'O', x + 0.5, y + 0.55, '#0b1220', 0.9)
    })
    map.things.forEach((t, i) => {
      if (!seen(t.x, t.y)) return
      if (t.kind === 'exit') sign('▲', t.x, t.y, '#7dffab')
      if (t.kind === 'heater') sign('✦', t.x, t.y, run.heater === i ? '#ffb45a' : '#aab4c0')
    })
    for (const i of s.items) if (seen(i.x, i.y)) sign({ patch: '+', supply: '•', orange: 'O', blue: 'B' }[i.kind] ?? '◆', i.x, i.y, { patch: '#ff8d7d', blue: '#7ab4ff', orange: '#ffa04d' }[i.kind] ?? '#ffffff')
    m.save()
    m.translate(s.player.x * k, s.player.y * k); m.rotate(s.player.yaw)
    m.fillStyle = '#fff'; m.strokeStyle = '#0b1220'; m.lineWidth = 1.5
    m.beginPath(); m.moveTo(k * 0.85, 0); m.lineTo(-k * 0.6, k * 0.6); m.lineTo(-k * 0.3, 0); m.lineTo(-k * 0.6, -k * 0.6); m.closePath(); m.fill(); m.stroke()
    m.restore()
  }
  return {
    resize, react, automap, clear, warm, icons,
    scene(run, old, a, now, dt, calm) { scenePass(run, old, a, now, dt, calm); renderer.render(scene, camera); aim(run, now, calm) },
    get info() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, programs: renderer.info.programs.length, ratio } },
  }
}
/** The share of health the Array has left, or null while it sleeps or is broken. */
export const bossOf = run => { const f = run.fps.foes.find(f => f.kind === 'array' && f.mode !== 'broken'); return f && f.mode !== 'asleep' ? f.hp / worldOf(run).foes.array.hp : null }
