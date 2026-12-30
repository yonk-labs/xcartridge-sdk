// Every number and every word of the game that is not a rule. Distances are in combat pixels, 40 to a square of the map, and
// times in ticks, 60 to a second.
export const S = 40

/** `hurt` and `tough` multiply the damage and health of the gang, `crowd` is how many attack at once. */
export const MODES = {
  easy: { name: 'Easy', note: 'They hit softly and one at a time', hurt: 0.75, tough: 0.85, crowd: 1, rest: 1.3 },
  normal: { name: 'Normal', note: 'Watch their hands, and keep moving', hurt: 1.32, tough: 1.05, crowd: 2, rest: 0.95 },
  hard: { name: 'Hard', note: 'They hit hard. If you fall, you start the alley again', hurt: 1.5, tough: 1.1, crowd: 3, rest: 0.88 },
}

const box = (x, y, w, h) => [{ x, y, w, h }]
/** What Dee can do. `chains` is what a blow that landed can lead to. */
export const BLOWS = {
  jab: { startup: 4, active: 3, recovery: 8, hitboxes: box(4, 32, 34, 20), damage: 6, hitstun: 20, knockback: 1.4, chains: ['cross', 'kick'] },
  cross: { startup: 5, active: 3, recovery: 9, hitboxes: box(4, 32, 38, 20), damage: 7, hitstun: 22, knockback: 1.6, chains: ['upper', 'round'] },
  upper: { startup: 7, active: 5, recovery: 16, hitboxes: box(0, 24, 38, 56), damage: 12, hitstun: 20, knockback: 1.5, launch: 7.2, weight: 'heavy', chains: [] },
  kick: { startup: 8, active: 4, recovery: 13, hitboxes: box(6, 22, 46, 24), damage: 9, hitstun: 22, knockback: 4.5, weight: 'heavy', breaks: true, chains: [] },
  round: { startup: 8, active: 4, recovery: 15, hitboxes: box(4, 24, 50, 28), damage: 13, hitstun: 20, knockback: 8, launch: 3.6, bounce: true, weight: 'heavy', breaks: true, chains: [] },
  flykick: { startup: 3, active: 16, recovery: 4, hitboxes: box(0, -6, 42, 34), damage: 11, hitstun: 20, knockback: 5.5, launch: 3.2, weight: 'heavy', breaks: true, chains: [] },
  barge: { startup: 5, active: 12, recovery: 14, hitboxes: box(0, 14, 44, 34), damage: 14, hitstun: 20, knockback: 7, launch: 4, bounce: true, weight: 'heavy', breaks: true, chains: [], dash: 5 },
  swing: { startup: 9, active: 4, recovery: 13, hitboxes: box(6, 20, 62, 34), damage: 17, hitstun: 26, knockback: 6, launch: 3.8, weight: 'heavy', breaks: true, chains: [] },
  spin: { startup: 3, active: 14, recovery: 10, hitboxes: box(-58, 8, 116, 52), damage: 18, hitstun: 20, knockback: 7, launch: 5, weight: 'heavy', breaks: true, depthTol: 44, chains: [] },
}
for (const [id, blow] of Object.entries(BLOWS)) blow.id = id
/** Things that fly: a thug, a bottle, a lid, a weapon. */
export const FLYING = {
  thug: { id: 'thug', hitboxes: box(-22, -8, 44, 44), damage: 12, knockback: 5, launch: 3.4, weight: 'heavy', breaks: true, hitstun: 20 },
  weapon: { id: 'weapon', hitboxes: box(-14, -14, 28, 30), damage: 16, knockback: 5, launch: 3, weight: 'heavy', breaks: true, hitstun: 24 },
  bottle: { id: 'bottle', hitboxes: box(-24, -6, 48, 26), damage: 9, knockback: 2, hitstun: 20 },
  lid: { id: 'lid', hitboxes: box(-18, -12, 36, 26), damage: 13, knockback: 4, launch: 3, weight: 'heavy', hitstun: 20 },
  bull: { id: 'bull', hitboxes: box(-8, 0, 44, 56), damage: 18, knockback: 8, launch: 4.6, weight: 'heavy', breaks: true, hitstun: 20 },
}

export const DEE = { hp: 100, speed: 2.35, deep: 1.9, jump: 5.9, reach: 40, hitInvuln: 34 }
export const KNEE = { damage: 8, most: 3, hold: 110 }
export const THROW = { vx: 8.4, vz: 4.6, wall: 12 }
export const HEAT = { full: 100, hit: 5, stop: 9, hurt: 6 }

/** `wind` is how long an attack shows before it lands. `range` is where it is used from, `dash` how fast it moves in. */
const blow = (id, wind, range, damage, more = {}) => ({ id, startup: wind, active: 4, recovery: 24, hitboxes: box(2, 24, range + 4, 28), damage, hitstun: 24, knockback: 2.4, range, depthTol: 15, ...more })
/** The gang. `poise` is how many blows it takes before they flinch, `pay` what they drop. */
export const FOES = {
  punk: { name: 'Punk', hp: 30, speed: 1.35, rest: 70, pay: 4, moves: [blow('jab', 32, 34, 6), blow('cross', 40, 38, 9, { knockback: 4 })] },
  blade: { name: 'Blade', hp: 24, speed: 1.9, rest: 105, pay: 6, back: true, moves: [blow('lunge', 38, 92, 11, { dash: 6.5, active: 9, recovery: 34, hitboxes: box(4, 24, 34, 24) })] },
  bottler: { name: 'Bottler', hp: 22, speed: 1.5, rest: 120, pay: 6, lobs: true, moves: [blow('jab', 34, 32, 5)] },
  lid: { name: 'Lid', hp: 38, speed: 1.15, rest: 85, pay: 8, guards: true, moves: [blow('bash', 36, 40, 9, { knockback: 5, dash: 1.5 })] },
  bruiser: { name: 'Bruiser', hp: 78, speed: 0.95, rest: 95, pay: 14, big: 1.18, poise: 5, heavy: true, charges: true, moves: [blow('slam', 46, 48, 16, { launch: 3.6, weight: 'heavy', recovery: 34, hitboxes: box(0, 0, 54, 60) })] },
  // The five Kings. `tired` is how long they catch their breath after `spell` attacks: that is when to hit them.
  knuckles: { name: 'Knuckles', king: true, hp: 185, speed: 1.6, rest: 46, pay: 30, big: 1.06, poise: 4, spell: 3, tired: 105, moves: [blow('jab', 28, 38, 7, { recovery: 12 }), blow('cross', 32, 42, 9, { recovery: 14 }), blow('upper', 40, 40, 13, { launch: 4, weight: 'heavy' })] },
  ace: { name: 'Ace', king: true, hp: 115, speed: 2.05, rest: 88, pay: 18, back: true, poise: 3, moves: [blow('lunge', 34, 112, 12, { dash: 7.2, active: 10, recovery: 32, hitboxes: box(4, 24, 34, 24) })] },
  deuce: { name: 'Deuce', king: true, hp: 105, speed: 1.6, rest: 96, pay: 18, lobs: true, poise: 3, moves: [blow('jab', 32, 34, 7)] },
  moose: { name: 'Moose', king: true, hp: 260, speed: 1.05, rest: 76, pay: 40, big: 1.3, poise: 9, heavy: true, charges: true, dizzy: 150, moves: [blow('slam', 44, 56, 18, { launch: 4, weight: 'heavy', recovery: 32, hitboxes: box(0, 0, 62, 64) })] },
  lady: { name: 'Lady Lid', king: true, hp: 230, speed: 1.55, rest: 74, pay: 40, big: 1.05, guards: true, poise: 5, hurls: true, moves: [blow('bash', 34, 44, 12, { knockback: 6, dash: 2.2 })] },
  king: { name: 'The King', king: true, hp: 340, speed: 1.6, rest: 58, pay: 80, big: 1.14, poise: 7, spell: 4, tired: 100, quakes: true, moves: [blow('swing', 35, 62, 13, { knockback: 5, hitboxes: box(4, 18, 66, 34) }), blow('cross', 30, 42, 10, { recovery: 12 }), blow('kick', 38, 48, 13, { launch: 3.4, weight: 'heavy' })] },
}
for (const kind of Object.values(FOES)) kind.moves.forEach(m => { m.id = 'foe-' + m.id; m.show = m.id.slice(4) })
export const LOB = { wind: 34, fly: 46, near: 120, far: 230 }
export const BULL = { wind: 48, speed: 7.4, most: 80, dizzy: 125 }
/** How long somebody heavy is open once their footing is gone. */
export const REEL = 70
export const HURL = { wind: 30, speed: 7, turn: 34 }
export const QUAKE = { wind: 40, speed: 4.4, far: 190, damage: 14 }

/** What can be picked up. `uses` is how many swings it takes. */
export const WEAPONS = { bottle: { name: 'Bottle', uses: 2, damage: 13 }, spanner: { name: 'Pipe wrench', uses: 6, damage: 17 }, shovel: { name: 'Shovel', uses: 7, damage: 19 }, pan: { name: 'Frying pan', uses: 9, damage: 21 } }
export const FOOD = { pie: { name: 'Pie', heals: 35 }, apple: { name: 'Apple', heals: 15 }, 'whole-ham': { name: 'A whole ham', heals: 70 } }

/** On sale at the diner. `most` is how often, and `worn` is where Dee keeps it. */
export const MENU = {
  breakfast: { name: 'Big breakfast', note: '20 more health, for good', price: 60, most: 2, icon: 'beans' },
  boots: { name: 'Steel toes', note: 'Kicks hurt half as much again', price: 100, most: 1, icon: 'boots', worn: 'Feet' },
  barge: { name: 'Shoulder barge', note: 'Kick while you run', price: 90, most: 1, icon: 'padded-vest', worn: 'Shoulders' },
  arm: { name: 'Bowling arm', note: 'Thrown thugs fly further and hit twice as hard', price: 100, most: 1, icon: 'gloves', worn: 'Hands' },
  coffee: { name: 'Double espresso', note: 'Your Spin fills half as fast again', price: 85, most: 1, icon: 'coffee-pie' },
  wind: { name: 'Second wind', note: 'Once in every alley you get straight back up', price: 150, most: 1, icon: 'first-aid', worn: 'Pocket' },
  pan: { name: 'Your own frying pan', note: 'In your hand at the start of every alley', price: 65, most: 1, icon: 'frying-pan', worn: 'Belt' },
}

/** The five alleys. Each fight is a list of waves. The last one is the King. `seed`, `light` and `era` make the place. */
export const ALLEYS = [
  { name: 'Fishbone Alley', king: 'Knuckles', seed: 7, light: 'day', intro: 'Knuckles runs the toll here. He used to box. He still thinks he does.',
    fights: [[['punk', 'punk']], [['punk', 'punk'], ['punk', 'blade']], [['punk', 'bottler'], ['punk', 'punk', 'blade']], [['knuckles']]] },
  { name: 'Lantern Lane', king: 'Ace and Deuce', seed: 4, era: 'japan', light: 'sunset', intro: 'The old quarter, all tiled roofs and paper lanterns. Two Kings share it, and one crown.',
    fights: [[['punk', 'blade'], ['punk', 'bottler']], [['bruiser', 'punk']], [['blade', 'blade'], ['bottler', 'punk', 'bottler']], [['ace', 'deuce']]] },
  { name: 'Last Drop Row', king: 'Moose', seed: 12, light: 'night', room: { name: 'The Last Drop', place: { kind: 'restaurant', name: 'Cocktail Bar', size: 'medium', seed: 1, clear: ['table', 'chair', 'mat'] } }, intro: 'Moose holds court in the bar at the far end. Mind the furniture.',
    fights: [[['lid', 'punk'], ['punk', 'blade']], [['lid', 'bottler', 'punk']], [['bruiser', 'blade'], ['punk', 'punk', 'lid']], [['moose'], ['punk', 'punk']]] },
  { name: 'Tin Street Back', king: 'Lady Lid', seed: 21, light: 'sunset', intro: 'Every bin in this alley has lost its lid. She has the best one.',
    fights: [[['lid', 'lid'], ['bottler', 'punk', 'blade']], [['bruiser', 'lid']], [['blade', 'blade', 'bottler'], ['bruiser', 'punk']], [['lady'], ['punk', 'blade']]] },
  { name: 'Crown Court', king: 'The King', seed: 16, light: 'night', intro: 'Home is at the other end. So is the King.',
    fights: [[['punk', 'punk', 'blade'], ['lid', 'bottler']], [['bruiser', 'bruiser']], [['lid', 'blade', 'bottler'], ['bruiser', 'punk', 'blade']], [['king'], ['punk', 'blade'], ['lid', 'punk']]] },
]
export const SHIFT_NAMES = ['Dishwater Alley', 'Pigeon Row', 'Bent Pipe Lane', 'Cat Court', 'Skip Street', 'Drain Lane', 'Broken Bulb Row', 'Onion Alley']
/** How the place is drawn, by the name in Settings. The first one is this game's own. A style never changes a map, so a save fits all of them. */
export const STYLES = { cel: ['Cartoon', { art: 'cel', exaggerate: 0.5 }], comic: ['Comic', { art: 'comic', exaggerate: 0.5 }], toon: ['Toon', { art: 'toon', exaggerate: 0.5 }], noir: ['Noir', { art: 'cel', exaggerate: 0.5, noir: 'classic', surfaces: { e_redbrick: { tint: '#70ffff', paint: false } } }] } // red is for the Kings, so the bricks are grey
