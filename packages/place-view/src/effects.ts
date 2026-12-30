// Shots, smoke, sparks and blows for a 3D scene: one draw call for all of it, and no pictures to load.
// In a drawn place they are flat shapes with an ink line round them, elsewhere they are soft light and smoke.
// three.js is handed in, never imported.

const hash = (key: string, a: number, b: number) => { const v = Math.sin(key.charCodeAt(0) * 12.9898 + a * 78.233 + b * 37.719) * 43758.5453; return v - Math.floor(v) }
type V3 = { x: number; y: number; z: number }
export type EffectOptions = {
  THREE: any
  /** What they are added to. Everything below is in its units. */
  parent: any
  /** True where the place is drawn with ink. */
  drawn?: boolean
  /** How many small pictures may be there at once. The oldest make room. */
  room?: number
  /** How large one metre is. A square of `places` is 1.2 metres. */
  unit?: number
}
export type Effects = ReturnType<typeof createEffects>

const SHEET = 4, CELL = 128
/** Where each picture is on the sheet. */
const PICTURE = { flash: 0, flash2: 1, gleam: 2, side: 3, puff: 4, puff2: 5, puff3: 6, dot: 7, spark: 8, star: 9, star2: 10, ring: 11, streak: 12, chip: 13, shard: 14, glow: 15 } as const
type Picture = keyof typeof PICTURE
type Bit = { at: V3; go: V3; pull: number; drag: number; age: number; life: number; from: number; to: number; turn: number; spin: number; picture: Picture; tone: [number, number, number]; light: number; fade: number; along: V3 | null; long: number }

/** Draws the sheet. White is what gets the colour, black is the ink, and how solid it is comes from the alpha. */
function sheetOf(drawn: boolean) {
  const c = Object.assign(document.createElement('canvas'), { width: SHEET * CELL, height: SHEET * CELL }), pen = c.getContext('2d')!, M = CELL / 2
  const cell = (name: Picture, draw: () => void) => { const i = PICTURE[name]; pen.save(); pen.beginPath(); pen.rect(i % SHEET * CELL, Math.floor(i / SHEET) * CELL, CELL, CELL); pen.clip(); pen.translate(i % SHEET * CELL + M, Math.floor(i / SHEET) * CELL + M); draw(); pen.restore() }
  const soft = (x: number, y: number, r: number, a: number, hard = 0) => { const g = pen.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(hard, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); pen.fillStyle = g; pen.fillRect(-M, -M, CELL, CELL) }
  const path = (points: [number, number][]) => { pen.beginPath(); points.forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y)); pen.closePath() }
  /** A star whose points are not alike. */
  const spiky = (n: number, inner: number, outer: number, seed: number, uneven = 0.35): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const a = (i + hash('a', seed, i) * 0.5) / n * Math.PI, r = i % 2 ? inner : outer * (1 - uneven * hash('r', seed, i)); return [Math.sin(a) * r, -Math.cos(a) * r] })
  const inked = (points: [number, number][], line: number) => { path(points); pen.lineJoin = 'round'; pen.lineWidth = line * 2; pen.strokeStyle = '#000'; pen.stroke(); pen.fillStyle = '#fff'; pen.fill() }
  const cloud = (seed: number, fill: boolean) => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + hash('c', seed, i), d = i ? 22 : 0, r = 17 + hash('d', seed, i) * 9; pen.beginPath(); pen.arc(Math.cos(a) * d, Math.sin(a) * d * 0.85, r + (fill ? 0 : 5), 0, 7); pen.fillStyle = fill ? '#fff' : '#000'; pen.fill() } }
  /** Four thin points, for light on steel. */
  const gleam = () => { soft(0, 0, 26, 0.55); for (const [w, h] of [[5, 60], [42, 4]]) { path([[-w, 0], [0, -h], [w, 0], [0, h]]); pen.fillStyle = '#fff'; pen.fill() } soft(0, 0, 11, 1, 0.5) }
  if (drawn) {
    cell('gleam', gleam)
    for (const [i, name] of (['flash', 'flash2'] as const).entries()) cell(name, () => { inked(spiky(8 + i, 22, 58, 3 + i), 3.5); pen.scale(0.55, 0.55); path(spiky(8 + i, 20, 48, 9 + i)); pen.fillStyle = '#fff'; pen.fill() })
    // From the side a flash is a tongue with teeth, and it starts at the left edge.
    cell('side', () => inked([[-58, -7], [-30, -17], [-18, -34], [-6, -17], [14, -25], [16, -12], [57, 0], [16, 12], [14, 25], [-6, 17], [-18, 34], [-30, 17], [-58, 7]], 3.5))
    for (const [i, name] of (['puff', 'puff2', 'puff3'] as const).entries()) cell(name, () => { cloud(i + 1, false); cloud(i + 1, true); pen.globalAlpha = 0.16; pen.fillStyle = '#000'; pen.globalCompositeOperation = 'source-atop'; pen.beginPath(); pen.ellipse(6, 24, 46, 24, 0, 0, 7); pen.fill() })
    cell('dot', () => { pen.beginPath(); pen.arc(0, 0, 40, 0, 7); pen.fillStyle = '#fff'; pen.fill() })
    cell('spark', () => inked([[-50, 0], [0, -9], [54, 0], [0, 9]], 3))
    cell('star', () => inked(spiky(8, 26, 58, 21, 0.25), 4)); cell('star2', () => inked(spiky(11, 32, 58, 34, 0.3), 4))
    cell('ring', () => { pen.lineWidth = 15; pen.strokeStyle = '#000'; pen.beginPath(); pen.arc(0, 0, 50, 0, 7); pen.stroke(); pen.lineWidth = 8; pen.strokeStyle = '#fff'; pen.stroke() })
    cell('streak', () => { path([[-62, -3], [40, -10], [62, 0], [40, 10], [-62, 3]]); pen.fillStyle = '#fff'; pen.fill() })
    cell('chip', () => inked([[-34, -18], [12, -34], [38, 4], [2, 32], [-30, 20]], 5)); cell('shard', () => inked([[-48, 10], [6, -20], [50, -4], [0, 18]], 4))
    cell('glow', () => { soft(0, 0, 62, 0.16); soft(0, 0, 44, 0.2); soft(0, 0, 24, 0.24) })
  } else {
    cell('gleam', gleam)
    for (const [i, name] of (['flash', 'flash2'] as const).entries()) cell(name, () => { soft(0, 0, 60, 0.45); pen.filter = 'blur(3px)'; path(spiky(7 + i, 13, 56, 3 + i, 0.5)); pen.fillStyle = 'rgba(255,255,255,.85)'; pen.fill(); pen.filter = 'none'; soft(0, 0, 26, 1, 0.3) })
    cell('side', () => { pen.filter = 'blur(4px)'; path([[-58, -5], [-24, -20], [58, 0], [-24, 20], [-58, 5]]); pen.fillStyle = 'rgba(255,255,255,.8)'; pen.fill(); pen.filter = 'blur(2px)'; path([[-58, -3], [-20, -9], [30, 0], [-20, 9], [-58, 3]]); pen.fillStyle = '#fff'; pen.fill(); pen.filter = 'none' })
    for (const [i, name] of (['puff', 'puff2', 'puff3'] as const).entries()) cell(name, () => { for (let n = 0; n < 46; n++) { const a = hash('p', i, n) * 6.283, d = Math.sqrt(hash('q', i, n)) * 34; soft(Math.cos(a) * d, Math.sin(a) * d, 12 + hash('s', i, n) * 14, 0.13) } })
    cell('dot', () => soft(0, 0, 40, 1, 0.5)); cell('spark', () => { pen.scale(1, 0.16); soft(0, 0, 60, 1, 0.2) })
    cell('star', () => { soft(0, 0, 40, 0.8); pen.filter = 'blur(1.5px)'; path(spiky(8, 9, 58, 21, 0.4)); pen.fillStyle = '#fff'; pen.fill(); pen.filter = 'none' }); cell('star2', () => { soft(0, 0, 46, 0.8); pen.filter = 'blur(1.5px)'; path(spiky(11, 12, 58, 34, 0.4)); pen.fillStyle = '#fff'; pen.fill(); pen.filter = 'none' })
    cell('ring', () => { pen.filter = 'blur(4px)'; pen.lineWidth = 9; pen.strokeStyle = 'rgba(255,255,255,.8)'; pen.beginPath(); pen.arc(0, 0, 47, 0, 7); pen.stroke(); pen.filter = 'none' })
    cell('streak', () => { pen.scale(1, 0.12); soft(8, 0, 56, 1, 0.3) }); cell('chip', () => { path([[-34, -18], [12, -34], [38, 4], [2, 32], [-30, 20]]); pen.fillStyle = '#fff'; pen.fill() }); cell('shard', () => { path([[-48, 10], [6, -20], [50, -4], [0, 18]]); pen.fillStyle = '#fff'; pen.fill() })
    cell('glow', () => { soft(0, 0, 62, 0.2); soft(0, 0, 44, 0.26); soft(0, 0, 24, 0.34) })
  }
  return c
}

/** Shots, sparks, smoke, dust and blood in one draw call, from pictures it paints itself. Call `step` once a frame. */
export function createEffects({ THREE, parent, drawn = false, room = 220, unit = 1.2 }: EffectOptions) {
  const K = 1 / unit, bits: Bit[] = [], tone = new THREE.Color(), rgb = (c: string): [number, number, number] => { tone.set(c); return [tone.r, tone.g, tone.b] }
  const sheets = new Map<boolean, any>(), sheet = (d: boolean) => { if (!sheets.has(d)) { const t = new THREE.CanvasTexture(sheetOf(d)); t.anisotropy = 2; sheets.set(d, t) } return sheets.get(d) }
  const g = new THREE.InstancedBufferGeometry(), slot = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(room * n), n); a.setUsage(THREE.DynamicDrawUsage); return a }
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3])
  const A = { iAt: slot(4), iAlong: slot(4), iTone: slot(4), iWhat: slot(2) }
  for (const [name, a] of Object.entries(A)) g.setAttribute(name, a)
  const material = new THREE.ShaderMaterial({
    uniforms: { sheet: { value: sheet(drawn) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor,
    // iAt: middle and size. iAlong: the way a streak lies and how long it is, or a turn in x when the length is 0. iTone: colour and how solid. iWhat: which picture, how much it is light.
    vertexShader: `attribute vec4 iAt, iAlong, iTone; attribute vec2 iWhat; varying vec2 at; varying vec4 tone; varying float light;
      #include <clipping_planes_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(iAt.xyz, 1.0); float big = length((modelMatrix * vec4(iAt.w, 0.0, 0.0, 0.0)).xyz);
        vec2 p = position.xy;
        if (iAlong.w > 0.0) {
          vec3 way = (modelViewMatrix * vec4(iAlong.xyz, 0.0)).xyz; float seen = length(way.xy) / max(length(way), 1e-5); vec2 to = seen > 0.02 ? normalize(way.xy) : vec2(1.0, 0.0);
          // Seen from the front a streak is as long as it is wide.
          vec3 side = normalize(cross(way, mvPosition.xyz) + vec3(0.0, 1e-5, 0.0));
          mvPosition.xyz += seen > 0.02 ? normalize(way) * p.x * iAlong.w * big + side * p.y * big : vec3(p * big, 0.0);
        } else { float c = cos(iAlong.x), s = sin(iAlong.x); mvPosition.xy += mat2(c, s, -s, c) * p * big; }
        float n = floor(iWhat.x + 0.5); at = (vec2(mod(n, ${SHEET}.0), ${SHEET - 1}.0 - floor(n / ${SHEET}.0)) + 0.5 + position.xy * 0.98) / ${SHEET}.0;
        tone = iTone; light = iWhat.y; gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `uniform sampler2D sheet; varying vec2 at; varying vec4 tone; varying float light;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        vec4 t = texture2D(sheet, at); float a = t.a * tone.a; if (a < 0.004) discard;
        // The middle of what is bright is nearly white, so a flash looks hot and not like coloured paper.
        gl_FragColor = vec4(tone.rgb * t.r, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - light));
      }`,
  })
  const mesh = new THREE.Mesh(g, material)
  mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.name = 'effects'
  parent.add(mesh)

  const still = { x: 0, y: 0, z: 0 }, R = (n = 1) => (Math.random() * 2 - 1) * n
  const add = (picture: Picture, at: V3, from: number, to: number, life: number, colour: string, more: Partial<Bit> = {}) => {
    if (bits.length >= room) bits.shift()
    bits.push({ picture, at: { x: at.x, y: at.y, z: at.z }, go: still, pull: 0, drag: 0, age: 0, life, from: from * K, to: to * K, turn: Math.random() * 6.283, spin: 0, tone: rgb(colour), light: 0, fade: 1, along: null, long: 0, ...more })
  }
  const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)], some = (way: V3, wide: number, fast: number): V3 => ({ x: (way.x + R(wide)) * fast * K, y: (way.y + R(wide)) * fast * K, z: (way.z + R(wide)) * fast * K })
  const unitOf = (v: V3): V3 => { const n = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / n, y: v.y / n, z: v.z / n } }
  const PUFFS = ['puff', 'puff2', 'puff3'] as const, FLASHES = ['flash', 'flash2'] as const

  const me = {
    mesh,
    /** Fire at the end of a barrel, and the smoke after it. `way` is where the barrel points. */
    flash(at: V3, way: V3, big = 1, { smoke = 1, colour = '#ffb52e' } = {}) {
      const w = unitOf(way), on = (d: number) => ({ x: at.x + w.x * d * K, y: at.y + w.y * d * K, z: at.z + w.z * d * K }), light = drawn ? 0 : 1
      add('glow', on(0.08), 1.1 * big, 0.7 * big, 0.07, colour, { light: 1, fade: 1 })
      add('side', on(0.21 * big), 0.3 * big, 0.26 * big, 0.06, colour, { along: w, long: 1.75, light })
      add(pick(FLASHES), on(0.05), 0.34 * big, 0.25 * big, 0.05, colour, { light }); add(pick(FLASHES), on(0.05), 0.17 * big, 0.12 * big, 0.05, '#fff6d8', { light })
      for (let i = 0; i < 3 * big; i++) add('spark', on(0.1), 0.035, 0.012, 0.12 + Math.random() * 0.1, '#ffd98a', { along: w, long: 4, go: some(w, 0.35, 7), light: 1 })
      for (let i = 0; i < Math.round(3 * smoke); i++) add(pick(PUFFS), on(0.1 + i * 0.1), 0.07 * big, (0.26 + Math.random() * 0.14) * big, 0.5 + Math.random() * 0.4, drawn ? '#d9d2c4' : '#b9b4aa', { go: some({ x: w.x, y: w.y + 0.35, z: w.z }, 0.2, 0.9), drag: 2.6, spin: R(0.8), fade: drawn ? 0.85 : 0.4 })
    },
    /** A shot too fast to see: a line of light that goes from the barrel to where it hits. */
    tracer(from: V3, to: V3, colour = '#ffe9b0', wide = 0.03) {
      const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z }, far = Math.hypot(d.x, d.y, d.z)
      if (far < 0.4) return
      const w = unitOf(d), long = Math.min(far * 0.7, 4 * K), life = Math.min(0.09, 0.03 + far * K / 160), run = (far - long) / life
      add('streak', { x: from.x + w.x * long / 2, y: from.y + w.y * long / 2, z: from.z + w.z * long / 2 }, wide, wide * 0.7, life, colour, { along: w, long: long / (wide * K), go: { x: w.x * run, y: w.y * run, z: w.z * run }, light: 1 })
    },
    /** A slow bullet in the air, for this frame only: a hot head and a tail behind it. */
    bullet(at: V3, way: V3, big = 1, colour = '#ff8a2a') {
      const w = unitOf(way), back = (d: number) => ({ x: at.x - w.x * d * K, y: at.y - w.y * d * K, z: at.z - w.z * d * K })
      add('streak', back(0.2 * big), 0.1 * big, 0.1 * big, 0, colour, { along: w, long: 5, light: 1, fade: 0.8 }); add('glow', at, 0.34 * big, 0.34 * big, 0, colour, { light: 1, fade: 0.8 }); add('dot', at, 0.075 * big, 0.075 * big, 0, '#fff3cf', { light: drawn ? 0 : 1 })
    },
    /** A bullet in wood, stone or metal: chips and dust off the wall. `out` points away from it. */
    impact(at: V3, out: V3 = { x: 0, y: 1, z: 0 }, colour = '#cbb08a', big = 1) {
      const w = unitOf(out)
      add(pick(['star', 'star2'] as const), at, 0.13 * big, 0.2 * big, 0.07, '#fff0c4', { light: drawn ? 0 : 1 })
      for (let i = 0; i < 2; i++) add(pick(PUFFS), at, 0.06 * big, (0.2 + Math.random() * 0.12) * big, 0.32 + Math.random() * 0.25, colour, { go: some(w, 0.4, 0.8), drag: 3, spin: R(1), fade: drawn ? 0.9 : 0.5 })
      for (let i = 0; i < 4; i++) add(pick(['chip', 'shard'] as const), at, 0.035 * big, 0.02 * big, 0.3 + Math.random() * 0.25, colour, { go: some({ x: w.x, y: w.y + 0.5, z: w.z }, 0.7, 2.2), pull: 9, spin: R(14) })
      for (let i = 0; i < 2; i++) add('spark', at, 0.03, 0.01, 0.1 + Math.random() * 0.1, '#ffd98a', { along: w, long: 3.5, go: some(w, 0.8, 4), light: 1 })
    },
    /** Somebody was hit: a star, and bits that fly the way of the blow. No blood, whatever the colour. */
    blow(at: V3, way: V3 = { x: 0, y: 0.4, z: 0 }, { big = 1, colour = '#ffe23d', bits: n = 5, speed = 3.4 } = {}) {
      const w = unitOf(way)
      add('star2', at, 0.3 * big, 0.62 * big, 0.12, colour, { light: drawn ? 0 : 1 }); add('star', at, 0.18 * big, 0.34 * big, 0.1, '#fffdf0', { light: drawn ? 0 : 1 })
      if (big > 1.05) add('ring', at, 0.3 * big, 1.05 * big, 0.17, '#fff6d8', { fade: 0.9, light: drawn ? 0 : 1 })
      for (let i = 0; i < n * big; i++) add(i % 3 ? 'shard' : 'spark', at, 0.075 * big, 0.02, 0.2 + Math.random() * 0.2, i % 2 ? colour : '#ffffff', { along: w, long: 2.4, go: some(w, 0.75, speed), drag: 2, pull: 4 })
    },
    /** A foot, a fall or a wheel in the dust. */
    dust(at: V3, count = 4, big = 1, colour = '#d9c49c') { for (let i = 0; i < count; i++) add(pick(PUFFS), { x: at.x + R(0.12 * big), y: at.y, z: at.z + R(0.12 * big) }, 0.08 * big, (0.24 + Math.random() * 0.16) * big, 0.35 + Math.random() * 0.3, colour, { go: { x: R(0.9 * big) * K, y: (0.25 + Math.random() * 0.5) * K, z: R(0.9 * big) * K }, drag: 2.5, spin: R(1.4), fade: drawn ? 0.9 : 0.45 }) },
    /** Pieces of something that broke. */
    pieces(at: V3, colours: readonly string[], count = 12, big = 1, speed = 2.6) { for (let i = 0; i < count; i++) add(i % 2 ? 'chip' : 'shard', at, (0.06 + Math.random() * 0.05) * big, 0.03 * big, 0.45 + Math.random() * 0.4, pick(colours), { go: { x: R(speed) * K, y: (0.8 + Math.random() * speed) * K, z: R(speed) * K }, pull: 9.8, spin: R(12) }) },
    /** An explosion that reaches `far` units. */
    burst(at: V3, far = 1.5) {
      const big = far * unit
      add('glow', at, big * 2.4, big * 1.8, 0.22, '#ffb347', { light: 1 }); add('flash2', at, big * 1.3, big * 1.9, 0.11, '#ffcf4a', { light: drawn ? 0 : 1 }); add('flash', at, big * 0.7, big * 1.1, 0.1, '#fffbe6', { light: drawn ? 0 : 1 }); add('ring', at, big * 0.5, big * 2.1, 0.26, '#ffe6b0', { light: drawn ? 0 : 1, fade: 0.8 })
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + R(0.3), w = { x: Math.cos(a), y: 0.35 + Math.random() * 0.7, z: Math.sin(a) }; add(pick(PUFFS), at, big * 0.28, big * (0.55 + Math.random() * 0.25), 0.28 + Math.random() * 0.16, pick(['#ff8a24', '#ffb52e', '#e8481a']), { go: some(w, 0.2, big * 2.6), drag: 4.5, spin: R(2), light: drawn ? 0 : 0.7 }) }
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + R(0.4); add(pick(PUFFS), at, big * 0.25, big * (0.7 + Math.random() * 0.4), 0.8 + Math.random() * 0.7, pick(['#5a4a40', '#8b7a6a', '#6f6258']), { go: some({ x: Math.cos(a) * 0.7, y: 0.9, z: Math.sin(a) * 0.7 }, 0.2, big * 1.1), drag: 2.4, spin: R(0.9), age: -0.07, fade: drawn ? 0.9 : 0.55 }) }
      for (let i = 0; i < 12; i++) add('spark', at, 0.06, 0.015, 0.3 + Math.random() * 0.3, '#ffd98a', { along: { x: 0, y: 1, z: 0 }, long: 3.5, go: some({ x: 0, y: 0.6, z: 0 }, 1, big * 4.4), pull: 7, light: 1 })
    },
    /** A glint that says an attack is coming. For this frame only: call it every frame, with `k` from 0 to 1. */
    glint(at: V3, k: number, colour = '#ffd35a') { const big = 0.12 + k * 0.26; add('glow', at, big * 1.5, big * 1.5, 0, colour, { light: 1, fade: 0.35 + k * 0.45 }); add('gleam', at, big, big, 0, k > 0.7 ? '#ffffff' : colour, { turn: k * 1.6, light: 1 }) },
    /** Moves everything on and hands it to the graphics chip. Call it once a frame, last, with the camera. */
    step(dt: number, camera?: any) {
      let n = 0
      const eye = camera ? mesh.worldToLocal(camera.getWorldPosition(new THREE.Vector3())) : null
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]
        if (b.life === 0 ? b.age > 0 : (b.age += dt) >= b.life) { bits.splice(i, 1); continue }
        if (b.life === 0) { b.age = 1; continue }
        const slow = Math.exp(-b.drag * dt); b.go = { x: b.go.x * slow, y: b.go.y * slow - b.pull * K * dt, z: b.go.z * slow }
        b.at.x += b.go.x * dt; b.at.y += b.go.y * dt; b.at.z += b.go.z * dt; b.turn += b.spin * dt
        if (b.at.y < 0.01 && b.pull) { b.at.y = 0.01; b.go = { x: b.go.x * 0.4, y: -b.go.y * 0.3, z: b.go.z * 0.4 }; b.spin *= 0.4 }
      }
      // The far ones first, or a puff in front loses its edge to one behind it.
      const seen = eye ? bits.map(b => [b, (b.at.x - eye.x) ** 2 + (b.at.y - eye.y) ** 2 + (b.at.z - eye.z) ** 2] as const).sort((a, b) => b[1] - a[1]).map(x => x[0]) : bits
      for (const b of seen) {
        if (b.age < 0) continue
        const t = b.life ? b.age / b.life : 0, size = b.from + (b.to - b.from) * (1 - (1 - t) ** 2), late = Math.min(1, (1 - t) / 0.45), way = b.along && b.life && (b.pull || b.drag) && (b.go.x || b.go.y || b.go.z) ? unitOf(b.go) : b.along
        // Ink goes away by getting smaller, because a drawing has no half-seen lines. Soft smoke thins out.
        const shrink = drawn && !b.light ? 0.25 + 0.75 * late : 1
        A.iAt.setXYZW(n, b.at.x, b.at.y, b.at.z, size * shrink); if (way) A.iAlong.setXYZW(n, way.x, way.y, way.z, b.long); else A.iAlong.setXYZW(n, b.turn, 0, 0, 0)
        A.iTone.setXYZW(n, ...b.tone, b.fade * (drawn && !b.light ? 1 : late)); A.iWhat.setXY(n, PICTURE[b.picture], b.light); n++
      }
      g.instanceCount = n; mesh.visible = n > 0
      for (const a of Object.values(A)) a.needsUpdate = true
    },
    restyle(next: boolean) { drawn = next; material.uniforms.sheet.value = sheet(drawn); me.clear() },
    clear() { bits.length = 0; g.instanceCount = 0; mesh.visible = false },
    get count() { return bits.length },
    dispose() { me.clear(); mesh.removeFromParent(); g.dispose(); material.dispose(); for (const t of sheets.values()) t.dispose() },
  }
  return me
}
