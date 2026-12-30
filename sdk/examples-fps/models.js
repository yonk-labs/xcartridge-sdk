// Every machine, tool and pickup, put together from simple shapes. Each model becomes one or two geometries with the
// colours stored per corner, so a whole crowd of one kind is one draw call for its body and one for what glows.
// A model looks along +x and stands on y = 0.
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute, IcosahedronGeometry,
  Matrix4, Quaternion, RingGeometry, SphereGeometry, TorusGeometry, Vector3,
} from './three.js'

const WHITE = '#e9eef2', ORANGE = '#ff7a1c', DARK = '#2c3440', STEEL = '#8794a3', RED = '#ff2415', BLUE = '#4fb8ff', HAZARD = '#ffc531'
const HALF = Math.PI / 2, colour = new Color(), matrix = new Matrix4(), spin = new Quaternion(), angles = new Euler()

/** Joins [shape, colour, [x, y, z], [turn x, y, z], [scale x, y, z]] rows into one geometry. */
function join(parts) {
  const position = [], normal = [], color = []
  for (const [shape, paint, at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1]] of parts) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone()
    g.applyMatrix4(matrix.compose(new Vector3(...at), spin.setFromEuler(angles.set(...turn)), new Vector3(...size)))
    position.push(...g.attributes.position.array)
    normal.push(...g.attributes.normal.array)
    colour.set(paint)
    for (let i = 0; i < g.attributes.position.count; i++) color.push(colour.r, colour.g, colour.b)
  }
  const out = new BufferGeometry()
  for (const [name, list] of Object.entries({ position, normal, color })) out.setAttribute(name, new Float32BufferAttribute(list, 3))
  return out
}
const box = (x, y, z) => new BoxGeometry(x, y, z)
const ball = (r, from = 0, long = Math.PI) => new SphereGeometry(r, 18, 12, 0, Math.PI * 2, from, long)
const tube = (r1, r2, h, n = 14) => new CylinderGeometry(r1, r2, h, n)
const ring = (r, thick) => new TorusGeometry(r, thick, 8, 20)
const cone = (r, h) => new ConeGeometry(r, h, 12)

/** A round shell in two colours with a gap between them, as in the title picture. `y` is the middle. */
const shell = (r, y, top = WHITE, low = ORANGE) => [
  [ball(r * 0.95), DARK, [0, y, 0]],
  [ball(r, 0, 1.28), top, [0, y, 0]],
  [ball(r, 1.86, 1.28), low, [0, y, 0]],
  // Panels on the sides break up the round.
  ...[-1, 1].map(s => [tube(r * 0.42, r * 0.5, r * 0.3), low, [0, y, s * r * 0.92], [s * HALF, 0, 0]]),
  ...[-1, 1].map(s => [tube(r * 0.24, r * 0.24, r * 0.5), DARK, [0, y, s * r * 1.02], [s * HALF, 0, 0]]),
]
/** The socket is body, the eye glows. */
const socket = (r, x, y) => [[tube(r * 1.5, r * 1.7, r * 0.7), DARK, [x - r * 0.1, y, 0], [0, 0, -HALF]], [ring(r * 1.35, r * 0.22), STEEL, [x + r * 0.26, y, 0], [0, HALF, 0]]]
const eye = (r, x, y) => [[ball(r), RED, [x + r * 0.12, y, 0], [0, 0, 0], [0.7, 1, 1]], [ball(r * 0.45), '#ffd0a8', [x + r * 0.62, y, 0]]]
const jet = (r, x, y, z = 0) => [[cone(r, r * 2.6), BLUE, [x, y - r * 1.3, z], [Math.PI, 0, 0]]]
const nozzle = (r, x, y, z = 0) => [[tube(r * 0.9, r * 1.25, r * 0.9), DARK, [x, y, z]]]

/** body and glow of each drone. They fill the size given in data.js, so what is seen is what can be hit. */
export const drones = () => ({
  mite: {
    body: join([...shell(0.21, 0.36), ...socket(0.075, 0.19, 0.37), ...nozzle(0.07, 0, 0.13),
      // Two claws in front and a short fin.
      ...[-1, 1].flatMap(s => [[box(0.2, 0.045, 0.045), STEEL, [0.2, 0.22, s * 0.15], [0, s * 0.35, -0.3]], [cone(0.035, 0.12), DARK, [0.3, 0.19, s * 0.11], [0, 0, -HALF]]]),
      [box(0.16, 0.1, 0.03), ORANGE, [-0.1, 0.57, 0], [0, 0, 0.5]]]),
    glow: join([...eye(0.08, 0.2, 0.37), ...jet(0.055, 0, 0.1)]),
  },
  welder: {
    body: join([...shell(0.25, 0.52), ...socket(0.085, 0.22, 0.56), ...nozzle(0.08, -0.05, 0.26),
      // One long torch and a tank on its back.
      [tube(0.035, 0.05, 0.36), STEEL, [0.27, 0.36, 0.13], [0, 0, -HALF]], [tube(0.055, 0.055, 0.1), DARK, [0.42, 0.36, 0.13], [0, 0, -HALF]],
      [tube(0.09, 0.09, 0.34), HAZARD, [-0.26, 0.5, 0]], [ball(0.09), HAZARD, [-0.26, 0.67, 0]],
      [tube(0.012, 0.012, 0.22), DARK, [-0.05, 0.84, 0.1]]]),
    glow: join([...eye(0.09, 0.23, 0.56), ...jet(0.065, -0.05, 0.23), [ball(0.04), '#ffb45a', [0.48, 0.36, 0.13]], [ball(0.028), RED, [-0.05, 0.96, 0.1]]]),
  },
  mortar: {
    body: join([...shell(0.29, 0.4, ORANGE, WHITE), ...socket(0.075, 0.26, 0.36), ...nozzle(0.08, 0.1, 0.12, 0.16), ...nozzle(0.08, 0.1, 0.12, -0.16), ...nozzle(0.08, -0.18, 0.12),
      // A short wide barrel that points up and ahead.
      [tube(0.15, 0.17, 0.4), DARK, [0.03, 0.7, 0], [0, 0, -0.35]], [ring(0.15, 0.03), HAZARD, [0.1, 0.88, 0], [HALF, 0.35, 0]]]),
    glow: join([...eye(0.08, 0.27, 0.36), ...jet(0.055, 0.1, 0.09, 0.16), ...jet(0.055, 0.1, 0.09, -0.16), ...jet(0.055, -0.18, 0.09), [tube(0.11, 0.11, 0.02), '#ff8b2e', [0.095, 0.885, 0], [0, 0, -0.35]]]),
  },
  hauler: {
    body: join([...shell(0.36, 0.55), ...socket(0.09, 0.33, 0.74),
      // A striped ram in front, held by two thick arms.
      [box(0.09, 0.4, 0.78), DARK, [0.4, 0.38, 0]], ...[-2, -1, 0, 1, 2].map(i => [box(0.1, 0.4, 0.07), HAZARD, [0.402, 0.38, i * 0.155], [0.32, 0, 0]]),
      ...[-1, 1].flatMap(s => [[box(0.4, 0.12, 0.12), STEEL, [0.17, 0.38, s * 0.35]], [tube(0.12, 0.15, 0.34), WHITE, [-0.28, 0.6, s * 0.28], [0, 0, HALF]], ...nozzle(0.1, -0.1, 0.18, s * 0.22)]),
      [box(0.34, 0.1, 0.24), ORANGE, [-0.08, 0.94, 0]]]),
    glow: join([...eye(0.1, 0.34, 0.74), ...jet(0.08, -0.1, 0.16, 0.22), ...jet(0.08, -0.1, 0.16, -0.22), ...[-1, 1].map(s => [cone(0.09, 0.3), BLUE, [-0.55, 0.6, s * 0.28], [0, 0, HALF]]), ...[-1, 1].map(s => [ball(0.04), '#ffb45a', [0.02, 1.02, s * 0.1]])]),
  },
  array: {
    body: join([
      // A column of coils, a big ball with the eye, and a dish on top.
      [tube(0.3, 0.44, 0.24, 20), DARK, [0, 0.3, 0]], [tube(0.17, 0.22, 0.5), STEEL, [0, 0.62, 0]], ...[0.5, 0.62, 0.74].map(y => [ring(0.24, 0.045), ORANGE, [0, y, 0], [HALF, 0, 0]]),
      ...shell(0.4, 1.2), ...socket(0.16, 0.36, 1.22),
      [tube(0.1, 0.16, 0.24), STEEL, [0, 1.66, 0]],
      // The dish is the inside of a ball, tilted ahead.
      [new SphereGeometry(0.52, 24, 8, 0, Math.PI * 2, 2.2, 0.95), WHITE, [0.2, 2.24, 0], [0, 0, -0.7]], [new RingGeometry(0.02, 0.43, 24, 1), '#c3ced9', [0.05, 1.98, 0], [-HALF, 0.0, 0]],
      [tube(0.02, 0.02, 0.5), DARK, [0.26, 2.04, 0], [0, 0, -0.7]],
      ...[0, 1, 2].map(i => i * 2.094 + 1.047).flatMap(a => [[tube(0.03, 0.05, 0.5), STEEL, [Math.cos(a) * 0.4, 0.42, Math.sin(a) * 0.4], [0, -a, 0.5]], ...nozzle(0.09, Math.cos(a) * 0.36, 0.2, Math.sin(a) * 0.36)]),
    ]),
    glow: join([...eye(0.17, 0.38, 1.22), [ball(0.06), RED, [0.44, 2.2, 0]], ...[0.56, 0.68].map(y => [ring(0.2, 0.03), '#ff8b2e', [0, y, 0], [HALF, 0, 0]]),
      ...[0, 1, 2].map(i => i * 2.094 + 1.047).flatMap(a => jet(0.075, Math.cos(a) * 0.36, 0.18, Math.sin(a) * 0.36))]),
  },
})
/** One of the three plates that hang round the Array. It looks along +x and is worn at `radius` 0.5. */
export const plate = () => join([
  [new CylinderGeometry(0.55, 0.5, 0.95, 10, 1, HALF - 0.62, 1.24), ORANGE], [new CylinderGeometry(0.53, 0.48, 0.95, 10, 1, HALF - 0.62, 1.24), DARK, [0, 0, 0], [0, 0, 0], [0.98, 0.99, 0.98]],
  [box(0.04, 0.6, 0.1), WHITE, [0.53, 0, 0], [0, 0, 0.05]], ...[-1, 1].flatMap(s => [-1, 1].map(t => [ball(0.035), STEEL, [0.47, t * 0.36, s * 0.24]])),
])

/** The tools, held at the lower right of the eye. They point along -z, like a camera. `tip` is where shots leave. */
export const tools = () => ({
  bolt: {
    tip: [0, 0.012, -0.21],
    body: join([[box(0.036, 0.04, 0.13), ORANGE, [0, 0.008, -0.05]], [box(0.03, 0.012, 0.09), WHITE, [0, 0.03, -0.06]], [box(0.02, 0.004, 0.07), DARK, [0, 0.036, -0.062]], [box(0.02, 0.012, 0.008), DARK, [0, 0.042, -0.018]], [box(0.006, 0.012, 0.008), HAZARD, [0, 0.042, -0.1]], [box(0.03, 0.03, 0.004), DARK, [0, 0.008, 0.016]],
      ...[0, 1, 2].map(i => [box(0.038, 0.018, 0.006), DARK, [0, 0.008, -0.035 - i * 0.014]]), [tube(0.012, 0.014, 0.09), DARK, [0, 0.012, -0.15], [HALF, 0, 0]], [tube(0.017, 0.017, 0.02), STEEL, [0, 0.012, -0.195], [HALF, 0, 0]],
      [box(0.03, 0.07, 0.034), DARK, [0, -0.04, 0], [0.25, 0, 0]], [box(0.04, 0.034, 0.03), STEEL, [0, -0.02, -0.075]], ...hand(0, -0.045, 0.01)]),
  },
  arc: {
    tip: [0, 0.008, -0.2],
    body: join([[box(0.05, 0.05, 0.11), WHITE, [0, 0, -0.02]], [box(0.053, 0.014, 0.09), ORANGE, [0, 0.012, -0.02]], [tube(0.012, 0.016, 0.12), DARK, [0, 0.008, -0.13], [HALF, 0, 0]],
      ...[0, 1, 2, 3].map(i => [ring(0.024 - i * 0.0025, 0.0055), i % 2 ? '#d98a3a' : '#5ad7ff', [0, 0.008, -0.09 - i * 0.022]]), [ball(0.016), '#bff3ff', [0, 0.008, -0.195]],
      [box(0.03, 0.06, 0.034), DARK, [0, -0.045, 0.01], [0.25, 0, 0]], ...hand(0, -0.05, 0.02), ...hand(-0.012, -0.034, -0.08)]),
  },
  flare: {
    tip: [0, 0.015, -0.2],
    body: join([[tube(0.032, 0.032, 0.2), '#d43a22', [0, 0.012, -0.09], [HALF, 0, 0]], [tube(0.038, 0.036, 0.03), DARK, [0, 0.012, -0.19], [HALF, 0, 0]], [tube(0.026, 0.026, 0.034), '#17120f', [0, 0.012, -0.191], [HALF, 0, 0]], [tube(0.036, 0.036, 0.02), HAZARD, [0, 0.012, -0.11], [HALF, 0, 0]],
      [box(0.026, 0.02, 0.06), STEEL, [0, 0.05, -0.05]], [box(0.03, 0.07, 0.034), DARK, [0, -0.045, 0.01], [0.25, 0, 0]], ...hand(0, -0.05, 0.02), ...hand(-0.01, -0.035, -0.09)]),
  },
})
/** The boot of a kick, in front of the eye like a tool: the sole looks away, the trouser leg goes down and back. */
export const boot = () => join([[box(0.1, 0.13, 0.05), DARK, [0, 0.02, 0]], [tube(0.05, 0.05, 0.05), DARK, [0, 0.085, 0], [HALF, 0, 0]], [box(0.112, 0.14, 0.022), '#1c2128', [0, 0.02, -0.034]], [tube(0.056, 0.056, 0.022), '#1c2128', [0, 0.088, -0.034], [HALF, 0, 0]],
  [ball(0.05), '#3d4756', [0, 0.075, 0.018], [0, 0, 0], [0.86, 0.8, 0.5]], ...[0, 1, 2].map(i => [box(0.07, 0.009, 0.012), HAZARD, [0, 0.03 - i * 0.026, 0.028]]), [ball(0.056), DARK, [0, -0.055, 0.012]],
  [tube(0.052, 0.058, 0.13), DARK, [0, -0.115, 0.035], [-0.42, 0, 0]], [tube(0.068, 0.07, 0.04), WHITE, [0, -0.185, 0.066], [-0.42, 0, 0]], [tube(0.066, 0.1, 0.42), ORANGE, [0, -0.39, 0.158], [-0.42, 0, 0]]])
// A thick winter glove and a sleeve that leads out of the picture.
function hand(x, y, z) {
  return [[ball(0.03), DARK, [x, y, z], [0, 0, 0], [1, 1.05, 1.15]], ...[0, 1, 2].map(i => [ball(0.0125), '#3d4756', [x - 0.02, y + 0.02 - i * 0.017, z - 0.012], [0, 0, 0], [1.1, 0.8, 1.5]]),
    [tube(0.03, 0.036, 0.03), WHITE, [x + 0.004, y - 0.02, z + 0.035], [1.1, 0, 0]], [tube(0.033, 0.05, 0.14), ORANGE, [x + 0.008, y - 0.055, z + 0.1], [1.1, 0, 0]]]
}

const card = paint => join([[box(0.03, 0.2, 0.32), paint, [0, 0.4, 0]], [box(0.034, 0.05, 0.325), WHITE, [0, 0.44, 0]], [box(0.036, 0.06, 0.07), HAZARD, [0, 0.35, -0.08]]])
/** Turns a tool made for the hand into one that lies on its stand. */
function lying(tool) { const g = tool.body.clone(); g.applyMatrix4(matrix.compose(new Vector3(0, 0.42, 0.22), spin.identity(), new Vector3(2.4, 2.4, 2.4))); return g }
export const pickups = tools => ({
  patch: join([[box(0.2, 0.24, 0.32), WHITE, [0, 0.26, 0]], [box(0.21, 0.17, 0.055), '#e23a2a', [0, 0.26, 0]], [box(0.21, 0.055, 0.17), '#e23a2a', [0, 0.26, 0]], [box(0.05, 0.03, 0.14), DARK, [0, 0.4, 0]]]),
  supply: join([[box(0.24, 0.2, 0.36), '#2f6fb5', [0, 0.24, 0]], [box(0.25, 0.05, 0.37), HAZARD, [0, 0.24, 0]], ...[-1, 0, 1].map(i => [tube(0.035, 0.035, 0.16), i ? '#5ad7ff' : '#d43a22', [0, 0.38, i * 0.1]])]),
  orange: card(ORANGE), blue: card('#2f86ff'), arc: lying(tools.arc), flare: lying(tools.flare),
})

/** Things that belong to the station. Pads lie flat, so nobody ever walks through a post. */
export const fittings = () => ({
  crate: join([[box(0.94, 0.94, 0.94), '#c9581a', [0, 0.5, 0]], ...[-1, 1].flatMap(s => [-1, 1].flatMap(t => [[box(1, 0.1, 0.1), DARK, [0, 0.5 + s * 0.45, t * 0.45]], [box(0.1, 0.1, 1), DARK, [t * 0.45, 0.5 + s * 0.45, 0]], [box(0.1, 1, 0.1), DARK, [s * 0.45, 0.5, t * 0.45]]])),
    ...[-1, 1].flatMap(s => [[box(0.6, 0.12, 0.02), HAZARD, [0, 0.5, s * 0.475]], [box(0.02, 0.12, 0.6), HAZARD, [s * 0.475, 0.5, 0]]])]),
  // Hangs on a wall that is behind it, at -x.
  lamp: join([[box(0.05, 0.42, 0.24), DARK, [0.025, 0, 0]], [box(0.1, 0.05, 0.28), ORANGE, [0.05, 0.22, 0]], [box(0.1, 0.05, 0.28), ORANGE, [0.05, -0.22, 0]]]),
  bulb: join([[box(0.07, 0.34, 0.16), '#ffffff', [0.06, 0, 0]]]),
  pad: join([[tube(0.62, 0.7, 0.05, 24), DARK, [0, 0.025, 0]], [ring(0.56, 0.035), STEEL, [0, 0.05, 0], [HALF, 0, 0]], ...[0, 1, 2, 3].map(i => [box(0.2, 0.05, 0.14), HAZARD, [Math.cos(i * HALF) * 0.56, 0.05, Math.sin(i * HALF) * 0.56], [0, -i * HALF, 0]])]),
  coil: join([[ring(0.42, 0.03), '#ffffff', [0, 0.06, 0], [HALF, 0, 0]], [ring(0.27, 0.03), '#ffffff', [0, 0.06, 0], [HALF, 0, 0]], [ring(0.12, 0.03), '#ffffff', [0, 0.06, 0], [HALF, 0, 0]]]),
  arrow: join([[cone(0.26, 0.34), '#ffffff', [0, 0.2, 0]], [cone(0.26, 0.34), '#ffffff', [0, 0.55, 0]], [cone(0.26, 0.34), '#ffffff', [0, 0.9, 0]]]),
  beam: join([[box(1, 0.16, 0.12), '#4a5666'], [box(1, 0.05, 0.22), '#5d6b7d', [0, 0.09, 0]], [box(1, 0.05, 0.22), '#5d6b7d', [0, -0.09, 0]]]),
  shell: join([[new IcosahedronGeometry(0.09, 1), DARK], [ring(0.09, 0.02), '#ff8b2e', [0, 0, 0], [HALF, 0, 0]]]),
  mast: mast(),
})
/** A lattice tower, 14 high, seen from every level. */
function mast() {
  const rows = [], at = (k, i) => { const r = 1.1 - k * 0.075; return [Math.cos(i * HALF + 0.785) * r, k, Math.sin(i * HALF + 0.785) * r] }
  const bar = (a, b, thick, paint) => {
    const from = new Vector3(...a), to = new Vector3(...b), far = from.distanceTo(to), mid = from.clone().add(to).multiplyScalar(0.5), way = to.sub(from).normalize()
    angles.setFromQuaternion(spin.setFromUnitVectors(new Vector3(0, 1, 0), way))
    rows.push([tube(thick, thick, far, 5), paint, mid.toArray(), [angles.x, angles.y, angles.z]])
  }
  for (let k = 0; k < 13; k++) for (let i = 0; i < 4; i++) {
    const paint = k % 4 < 2 ? '#c85a24' : '#aeb9c4'
    bar(at(k, i), at(k + 1, i), 0.06, paint); bar(at(k, i), at(k + 1, i + 1), 0.03, '#5d6b7d'); bar(at(k + 1, i), at(k + 1, i + 1), 0.035, paint)
  }
  rows.push([tube(0.04, 0.06, 2), DARK, [0, 14, 0]])
  for (const [y, a] of [[6, 0.4], [8.5, 2.4], [10.5, 4.2]]) rows.push([ball(0.6, 0, 1.1), WHITE, [Math.cos(a) * 0.9, y, Math.sin(a) * 0.9], [HALF, 0, a - HALF], [1, 0.5, 1]])
  return join(rows)
}
