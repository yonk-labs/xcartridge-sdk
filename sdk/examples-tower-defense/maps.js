// The five maps. Each picture is 12 tiles by 8. On an upright phone the same map is drawn turned on its side.
//   o build spot   . ground   anything else is a plant or a thing, see PROPS
// Lanes are lists of [column, row] corners. Foes walk from the first to the last.
import { towerdefense } from './sdk.js'

export const W = 12, H = 8
export const PROPS = { r: 'reeds', c: 'cattails', w: 'willow', b: 'boulder', l: 'lily', s: 'stump', t: 'boat', k: 'rack', f: 'fireflies', d: 'deadtree' }

// A wave is a list of groups: [kind, how many, seconds between them, seconds before the first, lane].
// Without a lane, foes take turns on all lanes when the map says `split`, else they use lane 0.
export const MAPS = [
  {
    name: 'Reed Bend', twist: 'One long track. A good place to learn.', ground: 'grass', tint: '#ffb35a14', coins: 190, pay: 22, tough: 1.15,
    picture: [
      'cr..o....w..',
      '............',
      '..o..o.o.o.r',
      '.b..o..o.of.',
      '..o........s',
      'l...o.o.o...',
      '............',
      'lr.o..o..k..',
    ],
    lanes: [[[0.3, 1], [8, 1], [8, 4], [3, 4], [3, 6], [10.4, 6]]],
    waves: [
      [['beetle', 6, 1.6]],
      [['beetle', 10, 1.1]],
      [['strider', 7, 1.1], ['beetle', 6, 1, 6]],
      [['beetle', 16, 0.6]],
      [['moth', 7, 1.2], ['strider', 6, 0.8, 5]],
      [['snail', 4, 2.4], ['beetle', 12, 0.8, 4]],
      [['strider', 10, 0.6], ['moth', 8, 1, 5], ['snail', 4, 2, 3]],
      [['beetle', 20, 0.5], ['snail', 6, 1.8, 3], ['moth', 8, 0.9, 10]],
    ],
  },
  {
    name: 'Split Ford', twist: 'The track splits around an island and joins again.', ground: 'water', tint: '#3a5fa81c', coins: 210, pay: 26, tough: 1.4, split: true,
    picture: [
      'l...o..k...r',
      '.o.........w',
      '...o.o.o.o..',
      '....o.......',
      '.l...o.o.o.c',
      'r..o...o....',
      '............',
      'bt..o.o.f...',
    ],
    lanes: [[[0.3, 3], [2, 3], [2, 1], [6, 1], [6, 3], [8, 3], [8, 1], [10, 1], [10, 5.6]], [[0.3, 3], [2, 3], [2, 6], [6, 6], [6, 3], [8, 3], [8, 1], [10, 1], [10, 5.6]]],
    waves: [
      [['beetle', 10, 1.1]],
      [['strider', 8, 0.9], ['beetle', 8, 0.9, 4]],
      [['snail', 5, 2], ['beetle', 8, 0.8, 3]],
      [['moth', 12, 0.9]],
      [['toad', 4, 3], ['strider', 8, 0.8, 4]],
      [['snail', 8, 1.5], ['moth', 8, 1, 4]],
      [['toad', 6, 2], ['beetle', 18, 0.5, 2]],
      [['strider', 20, 0.4], ['snail', 6, 1.8, 2]],
      [['toad', 7, 1.7], ['moth', 14, 0.7, 5], ['snail', 6, 1.6, 8]],
    ],
  },
  {
    name: 'Two Burrows', twist: 'Two burrows, two tracks. They only meet at the gate.', ground: 'bog', tint: '#2b3f7a14', coins: 265, pay: 31, tough: 1.02, split: true,
    picture: [
      '..o...f...s.',
      '......o.....',
      '..o..o..o.o.',
      '.d......o..r',
      '....o..o....',
      '...o........',
      '.o..o..o.o..',
      'r......b..cw',
    ],
    lanes: [[[0.3, 1], [4, 1], [4, 3], [7, 3], [7, 1], [9, 1], [9, 4], [10.4, 4]], [[0.3, 5], [2, 5], [2, 7], [5.5, 7], [5.5, 5], [9, 5], [9, 4], [10.4, 4]]],
    waves: [
      [['beetle', 14, 0.9]],
      [['strider', 8, 0.8, 0, 0], ['beetle', 10, 0.8, 2, 1]],
      [['moth', 6, 1.2, 0, 1], ['snail', 6, 1.6, 0, 0]],
      [['shaman', 2, 3, 3], ['beetle', 18, 0.6]],
      [['toad', 8, 1.6], ['moth', 5, 1.2, 5, 0]],
      [['strider', 20, 0.4], ['snail', 10, 1.1, 2]],
      [['shaman', 4, 2.5, 2], ['toad', 6, 2]],
      [['moth', 8, 1], ['snail', 16, 0.7, 3]],
      [['shaman', 4, 2, 3], ['beetle', 14, 0.6], ['snail', 14, 0.8, 3]],
      [['toad', 14, 0.9], ['strider', 16, 0.5, 6], ['moth', 8, 0.9, 8], ['shaman', 4, 2, 3]],
    ],
  },
  {
    name: 'The Knot', twist: 'The track crosses itself. The middle is worth fighting for.', ground: 'grass', tint: '#c0402a1e', coins: 270, pay: 32, tough: 1.4,
    picture: [
      '..s....o....',
      '.w..........',
      '...o.o.o.o..',
      '...........r',
      '.b.o.o.o.o..',
      'f....o......',
      '..to........',
      'c....o.o..kr',
    ],
    lanes: [[[0.3, 3], [8, 3], [8, 6], [4, 6], [4, 1], [10, 1], [10, 5.4]]],
    waves: [
      [['beetle', 16, 0.7]],
      [['snail', 7, 1.5], ['strider', 8, 0.7, 5]],
      [['moth', 14, 0.7]],
      [['toad', 7, 1.7], ['beetle', 12, 0.6, 4]],
      [['shaman', 4, 2, 2], ['snail', 9, 1.2]],
      [['strider', 28, 0.32], ['moth', 8, 0.8, 5]],
      [['toad', 10, 1.2], ['shaman', 3, 2.5, 3]],
      [['snail', 16, 0.8], ['moth', 12, 0.7, 5]],
      [['beetle', 40, 0.25], ['shaman', 5, 1.8, 2], ['strider', 14, 0.5, 8]],
      [['toad', 14, 0.9], ['snail', 12, 1, 4], ['moth', 18, 0.5, 8], ['shaman', 4, 2, 5]],
    ],
  },
  {
    name: "King's Mire", twist: 'A back burrow opens at wave 6. The Eel King comes last.', ground: 'bog', tint: '#8a1f4a20', coins: 300, pay: 34, tough: 1.2, opens: [0, 6],
    picture: [
      '..d..o...f..',
      '...........s',
      '..o.o.o.o.o.',
      '............',
      '...o.o.o.o..',
      'r...........',
      '...o...o..b.',
      '.......l.rcw',
    ],
    lanes: [[[0.3, 1], [9, 1], [9, 3], [2, 3], [2, 5], [10.4, 5]], [[0.3, 7], [5, 7], [5, 5], [10.4, 5]]],
    waves: [
      [['beetle', 18, 0.6]],
      [['strider', 12, 0.6], ['snail', 5, 1.5, 3]],
      [['moth', 14, 0.7], ['beetle', 10, 0.6, 4]],
      [['toad', 8, 1.6], ['shaman', 2, 3, 3]],
      [['snail', 15, 0.9], ['moth', 6, 1, 5]],
      [['beetle', 14, 0.7, 0, 1], ['toad', 6, 1.6]],
      [['strider', 14, 0.6, 2, 1], ['snail', 10, 1.1], ['shaman', 3, 2, 2]],
      [['moth', 24, 0.45], ['beetle', 14, 0.6, 4, 1]],
      [['toad', 10, 1.2], ['shaman', 4, 2, 2], ['snail', 6, 1.6, 4, 1]],
      [['strider', 24, 0.35], ['moth', 12, 0.6, 3, 1], ['toad', 6, 1.6, 4]],
      [['snail', 22, 0.6], ['shaman', 5, 1.6, 2], ['beetle', 20, 0.45, 5, 1]],
      [['king', 1, 1], ['beetle', 16, 1, 6], ['moth', 8, 1.4, 14, 1]],
    ],
  },
]
// Last Stand plays on The Knot with waves that never end.
export const STAND = 3

// Corners become short curves, so nothing turns on the spot.
function curve(corners) {
  const at = corners.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })), points = [at[0]]
  for (let i = 1; i < at.length - 1; i++) {
    const [a, b, c] = [at[i - 1], at[i], at[i + 1]]
    const back = Math.min(0.45, Math.hypot(b.x - a.x, b.y - a.y) / 2) / Math.hypot(b.x - a.x, b.y - a.y)
    const on = Math.min(0.45, Math.hypot(c.x - b.x, c.y - b.y) / 2) / Math.hypot(c.x - b.x, c.y - b.y)
    const from = { x: b.x + (a.x - b.x) * back, y: b.y + (a.y - b.y) * back }, to = { x: b.x + (c.x - b.x) * on, y: b.y + (c.y - b.y) * on }
    for (let k = 0; k <= 4; k++) {
      const t = k / 4, u = 1 - t
      points.push({ x: u * u * from.x + 2 * u * t * b.x + t * t * to.x, y: u * u * from.y + 2 * u * t * b.y + t * t * to.y })
    }
  }
  return [...points, at.at(-1)].filter((p, i, all) => !i || Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y) > 1e-6)
}
for (const map of MAPS) {
  map.paths = map.lanes.map(curve)
  map.tracks = map.paths.map(towerdefense.makeLane)
  map.pads = []
  map.props = []
  map.picture.forEach((row, y) => [...row].forEach((sign, x) => {
    if (sign === 'o') map.pads.push({ x: x + 0.5, y: y + 0.5 })
    else if (sign !== '.') map.props.push({ x: x + 0.5, y: y + 0.5, art: PROPS[sign] })
  }))
}
