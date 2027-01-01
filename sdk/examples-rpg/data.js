// Every number a designer would want to change: classes, skills, items, recipes and foes.
// quests.js holds the story, places.js the maps, rules.js what the player can do.

// ---- Damage kinds and statuses ----
export const KINDS = { blunt: 'blunt', pierce: 'piercing', fire: 'fire', frost: 'frost', venom: 'venom', light: 'light' }
// tick: health lost per stack when the turn starts. decay: when one stack goes away.
export const STATUSES = [
  { id: 'burn', name: 'Burning', stack: { cap: 9 }, decay: 'turnStart', harm: true, tick: 4, mods: [], text: 'Loses 4 health per stack at the start of its turn. One stack fades each turn.' },
  { id: 'venom', name: 'Poisoned', stack: { cap: 9 }, decay: 'turnStart', harm: true, tick: 5, mods: [], text: 'Loses 5 health per stack at the start of its turn. One stack fades each turn.' },
  { id: 'chill', name: 'Chilled', stack: 'refresh', decay: 'turnEnd', harm: true, mods: [{ stat: 'speed', op: 'add', value: -5 }, { stat: 'attack', op: 'mul', value: 0.75 }], text: 'Hits a quarter softer and acts later.' },
  { id: 'mark', name: 'Marked', stack: 'refresh', decay: 'turnEnd', harm: true, mods: [{ stat: 'defense', op: 'mul', value: 0.4 }], text: 'Has less than half its defense.' },
  { id: 'stun', name: 'Stunned', stack: 'refresh', decay: 'turnStart', harm: true, skip: true, mods: [], text: 'Loses its next turn.' },
  { id: 'guard', name: 'Guarding', stack: 'refresh', decay: 'turnEnd', taunt: true, mods: [{ stat: 'defense', op: 'mul', value: 1.6 }], text: 'Single attacks must aim here. Takes less from them.' },
  { id: 'bold', name: 'Bold', stack: 'refresh', decay: 'turnEnd', mods: [{ stat: 'attack', op: 'mul', value: 1.3 }, { stat: 'power', op: 'mul', value: 1.3 }], text: 'Hits and heals 30% harder.' },
  { id: 'haste', name: 'Quick', stack: 'refresh', decay: 'turnEnd', mods: [{ stat: 'speed', op: 'add', value: 8 }], text: 'Acts much earlier.' },
  { id: 'mend', name: 'Mending', stack: { cap: 6 }, decay: 'turnStart', tick: -6, mods: [], text: 'Gets 6 health per stack at the start of its turn.' },
]

// ---- Skills ----
// The fields are those of `party.BattleSkill`, plus a name and an icon cell from items.webp.
const mul = (stat, value) => ({ stat, op: 'mul', value }), add = (stat, value) => ({ stat, op: 'add', value })
export const SKILLS = {
  // Warden
  shieldUp: { name: 'Shield Up', target: 'self', ward: 1.1, cost: 2, cooldown: 2, status: [{ id: 'guard' }] },
  shove: { name: 'Shove', target: 'foe', damage: 1, kind: 'blunt', stagger: 1, cost: 2, cooldown: 2 },
  wall: { name: 'Shield Wall', target: 'allies', ward: 1.2, cost: 4, cooldown: 3 },
  bastion: { name: 'Bastion', target: 'allies', ward: 2.2, cleanse: true, cost: 6, cooldown: 4 },
  vigil: { name: 'Long Vigil', target: 'self', ward: 1.6, cost: 5, cooldown: 3, status: [{ id: 'guard', stacks: 2 }, { id: 'mend', stacks: 3 }] },
  crack: { name: 'Crack Armor', target: 'foe', damage: 1.2, kind: 'blunt', cost: 3, cooldown: 2, status: [{ id: 'mark', stacks: 2 }] },
  sweep: { name: 'Sweep', target: 'foes', damage: 0.85, kind: 'blunt', cost: 4, cooldown: 2 },
  bellBlow: { name: 'Bell Blow', target: 'foe', damage: 2.3, kind: 'blunt', stagger: 2, cost: 6, cooldown: 3 },
  quake: { name: 'Quake', target: 'foes', damage: 1.1, kind: 'blunt', stagger: 1, cost: 6, cooldown: 3 },
  // Strider
  spot: { name: 'Mark Prey', target: 'foe', damage: 0.8, kind: 'pierce', cost: 2, cooldown: 2, status: [{ id: 'mark', stacks: 2 }] },
  twin: { name: 'Twin Shot', target: 'foe', damage: 0.8, hits: 2, kind: 'pierce', cost: 3 },
  pin: { name: 'Pinning Shot', target: 'foe', damage: 1, kind: 'pierce', stagger: 1, cost: 3, cooldown: 2, status: [{ id: 'chill', stacks: 2 }] },
  heartshot: { name: 'Heartshot', target: 'foe', damage: 2.7, kind: 'pierce', cost: 6, cooldown: 3 },
  rain: { name: 'Arrow Rain', target: 'foes', damage: 0.55, hits: 2, kind: 'pierce', cost: 6, cooldown: 2 },
  adder: { name: 'Adder Tip', target: 'foe', damage: 0.7, kind: 'venom', cost: 3, cooldown: 2, status: [{ id: 'venom', stacks: 4 }] },
  smoke: { name: 'Smoke Pot', target: 'allies', ward: 1.3, cost: 4, cooldown: 3, status: [{ id: 'haste' }] },
  wind: { name: 'Second Wind', target: 'self', heal: 2.4, gain: 4, cooldown: 4, status: [{ id: 'haste', stacks: 2 }] },
  packHunt: { name: 'Pack Hunt', target: 'allies', cost: 5, cooldown: 4, status: [{ id: 'bold', stacks: 2 }] },
  // Kindler
  flare: { name: 'Flare', target: 'foe', damage: 1.3, stat: 'power', kind: 'fire', cost: 3, status: [{ id: 'burn', stacks: 2 }] },
  rime: { name: 'Rime', target: 'foe', damage: 1.1, stat: 'power', kind: 'frost', cost: 3, status: [{ id: 'chill' }] },
  wildfire: { name: 'Wildfire', target: 'foes', damage: 0.75, stat: 'power', kind: 'fire', cost: 5, cooldown: 2, status: [{ id: 'burn' }] },
  sunfall: { name: 'Sunfall', target: 'foe', damage: 2.6, stat: 'power', kind: 'fire', cost: 7, cooldown: 3 },
  embers: { name: 'Sea of Embers', target: 'foes', damage: 0.6, stat: 'power', kind: 'fire', cost: 7, cooldown: 3, status: [{ id: 'burn', stacks: 4 }] },
  iceSkin: { name: 'Ice Skin', target: 'ally', ward: 1.5, cost: 3, cooldown: 2 },
  sleet: { name: 'Sleet', target: 'foes', damage: 0.7, stat: 'power', kind: 'frost', cost: 5, cooldown: 3, status: [{ id: 'chill', stacks: 2 }] },
  freeze: { name: 'Deep Freeze', target: 'foe', damage: 1.2, stat: 'power', kind: 'frost', cost: 6, cooldown: 4, status: [{ id: 'stun' }] },
  mirror: { name: 'Mirror Ice', target: 'allies', ward: 1.4, cleanse: true, cost: 6, cooldown: 3 },
  // Mender
  mend: { name: 'Mend', target: 'ally', heal: 1.8, cost: 3 },
  nettle: { name: 'Nettle', target: 'foe', damage: 0.8, stat: 'power', kind: 'venom', cost: 2, cooldown: 2, status: [{ id: 'venom', stacks: 3 }] },
  balm: { name: 'Balm', target: 'allies', heal: 1.2, cost: 5, cooldown: 2 },
  raise: { name: 'On Your Feet', target: 'fallen', raise: 0.6, cost: 5, cooldown: 3 },
  evergreen: { name: 'Evergreen', target: 'allies', cost: 6, cooldown: 4, status: [{ id: 'mend', stacks: 4 }] },
  safeLight: { name: 'Safe Light', target: 'ally', ward: 2.6, cleanse: true, cost: 4, cooldown: 2 },
  bramble: { name: 'Bramble', target: 'foes', damage: 0.5, stat: 'power', kind: 'venom', cost: 4, cooldown: 3, status: [{ id: 'venom', stacks: 2 }] },
  wither: { name: 'Wither', target: 'foe', damage: 1.3, stat: 'power', kind: 'venom', cost: 6, cooldown: 3, status: [{ id: 'venom', stacks: 5 }, { id: 'mark', stacks: 2 }] },
  lamplight: { name: 'Lamplight', target: 'foes', damage: 1.1, stat: 'power', kind: 'light', cost: 6, cooldown: 2 },
  // Corin and Sedge have two of their own
  behindMe: { name: 'Behind Me', target: 'allies', ward: 0.7, cost: 3, cooldown: 2, status: [{ id: 'guard', self: true }] },
  tallStory: { name: 'Tall Story', target: 'allies', cost: 3, cooldown: 4, status: [{ id: 'bold' }] },
  bitterTea: { name: 'Bitter Tea', target: 'ally', heal: 1.6, cleanse: true, cost: 3 },
  itch: { name: 'Itching Powder', target: 'foes', cost: 3, cooldown: 3, status: [{ id: 'mark' }] },
  // Things from the bag. Using one takes the turn.
  'item:red': { name: 'Red potion', target: 'ally', heal: 3 },
  'item:blue': { name: 'Blue potion', target: 'self', gain: 8 },
  'item:bandage': { name: 'Bandage', target: 'fallen', raise: 0.4 },
  'item:bomb': { name: 'Tallow bomb', target: 'foes', damage: 1.3, kind: 'fire', status: [{ id: 'burn', stacks: 2 }] },
  // Foes
  bite: { name: 'Bite', target: 'foe', damage: 1 },
  lunge: { name: 'Lunge', target: 'foe', damage: 1.5, cooldown: 2 },
  howl: { name: 'Howl', target: 'allies', cooldown: 4, status: [{ id: 'bold' }] },
  gnaw: { name: 'Gnaw', target: 'foe', damage: 0.6, hits: 2 },
  hotWax: { name: 'Hot Wax', target: 'foe', damage: 0.6, kind: 'fire', cooldown: 2, status: [{ id: 'burn', stacks: 2 }] },
  scorch: { name: 'Scorch', target: 'foe', damage: 1, kind: 'fire', status: [{ id: 'burn' }] },
  slam: { name: 'Slam', target: 'foe', damage: 1.7, cooldown: 2 },
  waxFist: { name: 'Wax Fist', target: 'foe', damage: 1 },
  drip: { name: 'Wax Rain', target: 'foes', damage: 0.5, kind: 'fire', cooldown: 3, status: [{ id: 'burn', stacks: 2 }] },
  reform: { name: 'Set Hard', target: 'self', ward: 1.5, cooldown: 4 },
  pinch: { name: 'Pinch', target: 'foe', damage: 1.1 },
  shell: { name: 'Shell Up', target: 'self', ward: 1.4, cooldown: 3 },
  hew: { name: 'Hew', target: 'foe', damage: 1.2 },
  cold: { name: 'Cold Hands', target: 'foe', damage: 0.8, kind: 'frost', cooldown: 3, status: [{ id: 'chill', stacks: 2 }] },
  dart: { name: 'Dart', target: 'foe', damage: 0.6, hits: 2 },
  splash: { name: 'Splash', target: 'foes', damage: 0.6, cooldown: 2 },
  tail: { name: 'Tail Lash', target: 'foes', damage: 0.75, cooldown: 2 },
  coil: { name: 'Coil', target: 'foe', damage: 2.1, cooldown: 3 },
  toll: { name: 'Drowned Toll', target: 'foes', damage: 1.15, cooldown: 3, status: [{ id: 'chill' }] },
  ram: { name: 'Ram', target: 'foe', damage: 1.4, cooldown: 2 },
  glint: { name: 'Glint', target: 'foe', damage: 0.7, status: [{ id: 'mark' }] },
  dust: { name: 'Ember Dust', target: 'foes', damage: 0.5, kind: 'fire', cooldown: 2, status: [{ id: 'burn', stacks: 2 }] },
  cleave: { name: 'Cleave', target: 'foes', damage: 0.8, cooldown: 2 },
  stand: { name: 'Stand Guard', target: 'self', ward: 1.2, cooldown: 3, status: [{ id: 'guard' }] },
  snuff: { name: 'Snuff Out', target: 'foe', damage: 1.2, kind: 'frost', cooldown: 2, status: [{ id: 'chill', stacks: 2 }] },
  staffBlow: { name: 'Lantern Blow', target: 'foe', damage: 1.2 },
  longNight: { name: 'The Long Night', target: 'foes', damage: 1.25, kind: 'frost', cooldown: 3 },
  oldRoad: { name: 'Old Road', target: 'self', heal: 2, ward: 1.4, cleanse: true, cooldown: 4 },
  claw: { name: 'Claw', target: 'foe', damage: 1.3 },
  breath: { name: 'Fire Breath', target: 'foes', damage: 1.3, kind: 'fire', cooldown: 3, status: [{ id: 'burn', stacks: 2 }] },
  crush: { name: 'Crush', target: 'foe', damage: 2.2, cooldown: 3 },
  roar: { name: 'Roar', target: 'foes', damage: 0.4, cooldown: 4, status: [{ id: 'mark' }] },
}
// Everybody's plain attack gives focus back. Its kind comes from the weapon, or from the stone in it.
for (const kind of Object.keys(KINDS)) {
  SKILLS['hit:' + kind] = { name: 'Strike', target: 'foe', damage: 1, kind, gain: 2 }
  SKILLS['cast:' + kind] = { name: 'Strike', target: 'foe', damage: 1, stat: 'power', kind, gain: 2 }
}

// ---- Classes and their two branches ----
// base + grow for each level after the first. weapon: which weapons they can hold.
export const CLASSES = {
  warden: { name: 'Warden', weapon: 'mace', art: 0, hit: 'hit', kind: 'blunt', skills: ['shieldUp', 'shove'], text: 'Shield and mace. Draws the blows, and is still there afterwards.', style: 'Steady',
    base: { maxHp: 64, attack: 13, power: 10, defense: 9, speed: 8, maxFocus: 9, regen: 1 }, grow: { maxHp: 9, attack: 1.7, power: 1.3, defense: 1.1, speed: 0.4 } },
  strider: { name: 'Strider', weapon: 'bow', art: 1, hit: 'hit', kind: 'pierce', skills: ['spot', 'twin'], text: 'Bow and quick feet. Marks one foe, then empties the quiver into it.', style: 'Fast',
    base: { maxHp: 50, attack: 13, power: 10, defense: 6, speed: 13, maxFocus: 9, regen: 1 }, grow: { maxHp: 7.5, attack: 1.8, power: 1.3, defense: 0.8, speed: 0.6 } },
  kindler: { name: 'Kindler', weapon: 'lamp', art: 2, hit: 'cast', kind: 'fire', skills: ['flare', 'rime'], text: 'Fire in one hand, frost in the other. Hits hardest. Falls first.', style: 'Fragile',
    base: { maxHp: 45, attack: 6, power: 14, defense: 5, speed: 10, maxFocus: 11, regen: 2 }, grow: { maxHp: 6.5, attack: 0.6, power: 1.9, defense: 0.7, speed: 0.5 } },
  mender: { name: 'Mender', weapon: 'staff', art: 3, hit: 'cast', kind: 'light', skills: ['mend', 'nettle'], text: 'Heals, wards, and knows which herbs should not be eaten.', style: 'Patient',
    base: { maxHp: 53, attack: 7, power: 13, defense: 6, speed: 9, maxFocus: 11, regen: 2 }, grow: { maxHp: 7.5, attack: 0.7, power: 1.7, defense: 0.9, speed: 0.4 } },
}
// The two who join, when, and what they wear. Same tree as their class, two skills nobody else has.
export const FRIENDS = {
  corin: { name: 'Corin', class: 'warden', art: 4, skills: ['behindMe', 'tallStory'], joins: 'quest:forge', brings: ['mace-cold', 'mail-1'] },
  sedge: { name: 'Sedge', class: 'mender', art: 5, skills: ['bitterTea', 'itch'], joins: 'quest:bell', brings: ['staff-rime', 'robe-2'] },
}

// A branch is a line of three, then one of two. `skill` teaches a skill, `mods` change numbers for good.
const branch = (owner, name, nodes) => nodes.map((n, i) => ({ owner, branch: name, cost: i > 2 ? 2 : 1, minLevel: [1, 2, 4, 7, 7][i],
  requires: i ? [nodes[Math.min(i, 3) - 1].id] : [], mods: [], ...n, ...(i > 2 && { excludes: [nodes[7 - i].id] }) }))
export const TREE = [
  ...branch('warden', 'Wall', [
    { id: 'thick', name: 'Thick Skin', mods: [mul('maxHp', 1.15), add('defense', 2)] }, { id: 'wall', skill: 'wall' },
    { id: 'rooted', name: 'Rooted', mods: [mul('maxHp', 1.1), add('regen', 1)] }, { id: 'bastion', skill: 'bastion' }, { id: 'vigil', skill: 'vigil' }]),
  ...branch('warden', 'Hammer', [
    { id: 'crack', skill: 'crack' }, { id: 'heavy', name: 'Heavy Hand', mods: [mul('attack', 1.15)] },
    { id: 'sweep', skill: 'sweep' }, { id: 'bellBlow', skill: 'bellBlow' }, { id: 'quake', skill: 'quake' }]),
  ...branch('strider', 'Eye', [
    { id: 'steady', name: 'Steady Aim', mods: [mul('attack', 1.12)] }, { id: 'pin', skill: 'pin' },
    { id: 'keen', name: 'Keen Eye', mods: [mul('attack', 1.1), add('maxFocus', 2)] }, { id: 'heartshot', skill: 'heartshot' }, { id: 'rain', skill: 'rain' }]),
  ...branch('strider', 'Trail', [
    { id: 'light', name: 'Light Feet', mods: [add('speed', 3), add('defense', 2), mul('maxHp', 1.1)] }, { id: 'adder', skill: 'adder' },
    { id: 'smoke', skill: 'smoke' }, { id: 'wind', skill: 'wind' }, { id: 'packHunt', skill: 'packHunt' }]),
  ...branch('kindler', 'Fire', [
    { id: 'stoke', name: 'Stoke', mods: [mul('power', 1.12)] }, { id: 'wildfire', skill: 'wildfire' },
    { id: 'bellows', name: 'Bellows', mods: [add('maxFocus', 3), add('regen', 1)] }, { id: 'sunfall', skill: 'sunfall' }, { id: 'embers', skill: 'embers' }]),
  ...branch('kindler', 'Frost', [
    { id: 'iceSkin', skill: 'iceSkin' }, { id: 'coldBlood', name: 'Cold Blood', mods: [mul('maxHp', 1.2), add('defense', 2)] },
    { id: 'sleet', skill: 'sleet' }, { id: 'freeze', skill: 'freeze' }, { id: 'mirror', skill: 'mirror' }]),
  ...branch('mender', 'Care', [
    { id: 'gentle', name: 'Gentle Hands', mods: [mul('power', 1.12)] }, { id: 'balm', skill: 'balm' },
    { id: 'raise', skill: 'raise' }, { id: 'evergreen', skill: 'evergreen' }, { id: 'safeLight', skill: 'safeLight' }]),
  ...branch('mender', 'Thorn', [
    { id: 'bramble', skill: 'bramble' }, { id: 'bitter', name: 'Bitter Root', mods: [mul('power', 1.1), mul('maxHp', 1.1)] },
    { id: 'hardy', name: 'Hardy', mods: [mul('maxHp', 1.12), add('defense', 3), add('regen', 1)] }, { id: 'wither', skill: 'wither' }, { id: 'lamplight', skill: 'lamplight' }]),
]
// Experience for level 2, 3 and so on. A level gives one skill point.
export const XP = [40, 110, 210, 340, 510, 720, 980, 1290, 1650, 2060, 2520]
export const CAP = XP.length + 1

// ---- Items ----
// art: cell in items.webp. gives: numbers while worn. found: where the bag says it comes from.
const mats = {
  ore: { name: 'Ore', art: 8, buy: 9, sell: 3, found: 'Chests in the cellars, and the seam by Grette\'s camp later. Stone crabs too.' },
  hide: { name: 'Hide', art: 9, buy: 8, sell: 3, found: 'Ash hounds and tallow rats in the cellars.' },
  herb: { name: 'Herb', art: 10, buy: 7, sell: 2, found: 'Green bushes in the village and the works.' },
  tallow: { name: 'Tallow', art: 12, buy: 5, sell: 2, found: 'Tallow rats and wisps in the cellars.' },
  glass: { name: 'Glass', art: 11, sell: 6, found: 'Purple crystals. One stands in the works, many in the deep.' },
  ember: { name: 'Ember', art: 13, sell: 9, found: 'Ember moths and stone wardens in the deep.' },
}
const goods = {
  bread: { name: 'Bread', art: 29, buy: 6, sell: 2, use: 0.35, text: 'Everybody gets 35% of their health back. Not in a fight.' },
  red: { name: 'Red potion', art: 14, buy: 22, sell: 6, recipe: { herb: 2, tallow: 1 }, make: 'pot', text: 'Heals one friend in a fight. Works best in a healer\'s hands.' },
  blue: { name: 'Blue potion', art: 15, buy: 20, sell: 6, recipe: { herb: 2, ore: 1 }, make: 'pot', text: 'Gives 8 focus in a fight.' },
  bandage: { name: 'Bandage', art: 30, buy: 14, sell: 4, recipe: { hide: 1, herb: 1 }, make: 'any', text: 'Gets a fallen friend up with 40% health, in a fight.' },
  bomb: { name: 'Tallow bomb', art: 28, buy: 24, sell: 7, recipe: { tallow: 3, ore: 1 }, make: 'any', text: 'Burns every foe.' },
}
for (const d of Object.values(mats)) Object.assign(d, { stack: 40, type: 'material' })
for (const d of Object.values(goods)) Object.assign(d, { stack: 9, type: 'goods' })

const stones = {}
for (const [kind, art, name, recipe] of [['fire', 24, 'Fire stone', { tallow: 4, ore: 2 }], ['frost', 25, 'Frost stone', { glass: 1, herb: 3 }], ['venom', 26, 'Venom stone', { glass: 1, hide: 3 }], ['light', 27, 'Light stone', { glass: 2, ember: 1 }]])
  stones['stone-' + kind] = { name, art, type: 'stone', part: 'stone', kind, sell: 14, recipe, make: 'forge', needs: { flag: 'quest:forge' }, text: `Fitted in a weapon, it turns Strike into ${KINDS[kind]} damage.` }

// Four kinds of weapon in four steps. The last two steps are a choice: another kind of damage, or a plain stronger one.
const WEAPONS = { mace: ['Mace', 0, 'attack', 'light'], bow: ['Bow', 1, 'attack', 'light'], lamp: ['Lantern Staff', 2, 'power', 'light'], staff: ['Healing Staff', 3, 'power', 'fire'] }
const weapons = {}
for (const [type, [noun, art, stat, late]] of Object.entries(WEAPONS)) {
  const make = (id, name, n, more) => { weapons[type + '-' + id] = { name: name + ' ' + noun, art, type: 'weapon', weapon: type, slot: 'weapon', sockets: ['stone'], make: 'forge', gives: { [stat]: n, ...more.gives }, upgrades: more.tier < 3 ? [25, 45] : [45, 80], ...more } }
  make('worn', 'Worn', 2, { tier: 0, sell: 3, upgrades: [], sockets: [] })
  make('cold', 'Cold-Beaten', 5, { tier: 1, sell: 10, recipe: { ore: 2, hide: 1, tallow: 1 }, make: 'any', salvage: { ore: 1 } })
  make('rime', 'Rime', 9, { tier: 2, sell: 24, kind: 'frost', recipe: { ore: 4, herb: 3, glass: 1 }, needs: { flag: 'quest:forge' }, salvage: { ore: 2, glass: 1 } })
  make('heavy', 'Heavy', 12, { tier: 2, sell: 24, gives: { [stat]: 12, speed: -2 }, recipe: { ore: 6, hide: 3 }, needs: { flag: 'quest:forge' }, salvage: { ore: 3 } })
  make('lit', type === 'staff' ? 'Hearthfire' : 'Lamplit', 16, { tier: 3, sell: 50, kind: late, recipe: { ore: 5, glass: 3, ember: 2 }, needs: { flag: 'quest:bell' }, salvage: { glass: 2, ember: 1 } })
  make('deep', 'Deepsteel', 19, { tier: 3, sell: 50, recipe: { ore: 8, ember: 3 }, needs: { flag: 'quest:bell' }, salvage: { ore: 4, ember: 1 } })
}
const gear = {
  'coat-1': { name: 'Patched Coat', art: 5, slot: 'body', tier: 1, gives: { defense: 2, speed: 1 }, sell: 6, recipe: { hide: 3 }, make: 'any', salvage: { hide: 1 } },
  'mail-1': { name: 'Ring Mail', art: 4, slot: 'body', tier: 1, gives: { defense: 4, speed: -1 }, sell: 8, recipe: { ore: 4 }, make: 'any', salvage: { ore: 1 } },
  'robe-1': { name: 'Wool Robe', art: 6, slot: 'body', tier: 1, gives: { defense: 1, power: 2, maxFocus: 1 }, sell: 6, recipe: { hide: 2, tallow: 2 }, make: 'any', salvage: { hide: 1 } },
  'coat-2': { name: 'Marsh Coat', art: 5, slot: 'body', tier: 2, gives: { defense: 5, speed: 3, maxHp: 10 }, sell: 18, recipe: { hide: 5, herb: 3 }, needs: { flag: 'quest:forge' }, make: 'forge', salvage: { hide: 2 } },
  'mail-2': { name: 'Forged Mail', art: 4, slot: 'body', tier: 2, gives: { defense: 9, speed: -1, maxHp: 15 }, sell: 20, recipe: { ore: 7, hide: 2 }, needs: { flag: 'quest:forge' }, make: 'forge', salvage: { ore: 3 } },
  'robe-2': { name: 'Tidewoven Robe', art: 6, slot: 'body', tier: 2, gives: { defense: 3, power: 5, maxFocus: 2, maxHp: 5 }, sell: 18, recipe: { hide: 3, herb: 5 }, needs: { flag: 'quest:forge' }, make: 'forge', salvage: { herb: 2 } },
  'coat-3': { name: 'Mothwing Coat', art: 5, slot: 'body', tier: 3, gives: { defense: 9, speed: 5, maxHp: 25 }, sell: 40, recipe: { hide: 6, ember: 2 }, needs: { flag: 'quest:bell' }, make: 'forge', salvage: { ember: 1 } },
  'mail-3': { name: 'Warden Mail', art: 4, slot: 'body', tier: 3, gives: { defense: 15, speed: -1, maxHp: 35 }, sell: 44, recipe: { ore: 9, ember: 2 }, needs: { flag: 'quest:bell' }, make: 'forge', salvage: { ore: 4 } },
  'robe-3': { name: 'Glass Robe', art: 6, slot: 'body', tier: 3, gives: { defense: 6, power: 9, maxFocus: 3, maxHp: 15 }, sell: 40, recipe: { hide: 4, glass: 4 }, needs: { flag: 'quest:bell' }, make: 'forge', salvage: { glass: 2 } },
  boots: { name: 'Road Boots', art: 22, slot: 'limbs', tier: 1, gives: { speed: 4, defense: 1 }, sell: 9, recipe: { hide: 4 }, make: 'any', salvage: { hide: 2 } },
  gloves: { name: 'Smith Gloves', art: 23, slot: 'limbs', tier: 2, gives: { attack: 3, power: 3 }, sell: 12, recipe: { hide: 3, ore: 3 }, needs: { flag: 'quest:forge' }, make: 'forge', salvage: { hide: 2 } },
  'miner-gloves': { name: 'Lucky Gloves', art: 23, slot: 'limbs', tier: 3, gives: { attack: 6, power: 6, speed: 2 }, sell: 30, recipe: { hide: 5, glass: 2 }, needs: { flag: 'recipe:gloves' }, from: 'Won from Grette', make: 'forge', salvage: { glass: 1 } },
  shield: { name: 'Round Shield', art: 7, slot: 'charm', tier: 2, gives: { defense: 5, maxHp: 10 }, sell: 14, recipe: { ore: 5, hide: 2 }, needs: { flag: 'learned:shield' }, from: 'Take one apart to learn it', make: 'forge', salvage: { ore: 2 } },
  ring: { name: 'Plain Ring', art: 20, slot: 'charm', tier: 1, gives: { maxFocus: 2, regen: 1 }, sell: 14, recipe: { ore: 3, tallow: 3 }, needs: { flag: 'learned:ring' }, from: 'Take one apart to learn it', make: 'forge', salvage: { ore: 1 } },
  amulet: { name: 'Hearth Amulet', art: 21, slot: 'charm', tier: 2, gives: { maxHp: 30 }, sell: 22, recipe: { ore: 2, tallow: 4, herb: 2 }, needs: { flag: 'recipe:amulet' }, from: 'Hesk knows how, if you help her', make: 'forge', salvage: { tallow: 2 } },
  'old-ring': { name: 'Aldous\'s Ring', art: 20, slot: 'charm', tier: 3, gives: { maxFocus: 3, regen: 2, maxHp: 25 }, sell: 60, recipe: { glass: 3, ember: 3 }, needs: { flag: 'recipe:ring' }, from: 'Drawn in one of the letters', make: 'forge', salvage: { ember: 1 } },
}
for (const d of Object.values(gear)) Object.assign(d, { type: 'gear', upgrades: d.slot === 'body' ? [[20, 35], [40, 60], [60, 90]][d.tier - 1] : [] })
export const ITEMS = {
  ...mats, ...goods, ...stones, ...weapons, ...gear,
  lantern: { name: 'Pim\'s lantern', art: 19, type: 'keepsake', protected: true, recipe: { glass: 1, tallow: 2 }, make: 'forge', needs: { flag: 'pim-asked' }, text: 'Paper, glass and one good candle. It belongs to Pim.' },
}
export const SLOTS = { weapon: 'Weapon', body: 'Body', limbs: 'Boots or gloves', charm: 'Charm' }
const people = ['hero', 'corin', 'sedge']
// The rules object that the inventory module asks for. Every person has their own slots.
export const BAG = { capacity: 40, vaultCapacity: 200, catalog: Object.fromEntries(Object.entries(ITEMS).map(([k, { slot, ...d }]) => [k, slot ? { ...d, slots: people.map(p => p + ':' + slot) } : d])) }
// What one step of an upgrade adds.
export const RANK = { weapon: 2, body: 2 }
export const SHOPS = {
  hesk: ['bread', 'red', 'blue', 'bandage', 'herb'], maren: ['ore', 'hide', 'tallow', 'bomb', 'bandage'], dov: ['red', 'blue', 'bomb', 'herb', 'ore'],
}

// ---- Foes ----
// art: [sheet, cell]. size: how tall on screen, 1 is a person.
const foe = (name, art, size, stats, more) => ({ name, art, size, stats: { maxFocus: 0, power: stats.attack, ...stats }, stagger: 3, weak: [], resist: [], drops: {}, ...more })
export const FOES = {
  hound: foe('Ash Hound', ['foes', 0], 0.85, { maxHp: 27, attack: 10, defense: 4, speed: 11 }, { weak: ['frost'], resist: ['fire'], xp: 9, coin: 4, drops: { hide: 0.8 }, moves: [{ skill: 'bite', weight: 3 }, { skill: 'lunge', weight: 2, aim: 'weakest' }, { skill: 'howl' }] }),
  rat: foe('Tallow Rat', ['foes', 1], 0.7, { maxHp: 22, attack: 9, defense: 3, speed: 9 }, { weak: ['fire'], xp: 7, coin: 3, drops: { tallow: 0.9, hide: 0.4 }, moves: [{ skill: 'gnaw', weight: 3 }, { skill: 'hotWax', weight: 2 }] }),
  wisp: foe('Lost Wisp', ['foes', 2], 0.8, { maxHp: 24, attack: 11, defense: 2, speed: 14 }, { weak: ['frost'], resist: ['fire', 'venom'], xp: 9, coin: 3, drops: { tallow: 0.9 }, moves: [{ skill: 'scorch', weight: 3 }, { skill: 'hotWax' }] }),
  golem: foe('Tallow Golem', ['bosses', 0], 1.7, { maxHp: 135, attack: 14, defense: 6, speed: 5 }, { boss: true, stagger: 5, weak: ['fire', 'light'], resist: ['venom'], xp: 60, coin: 30, drops: { tallow: 4 }, moves: [{ skill: 'waxFist', weight: 3 }, { skill: 'slam', weight: 3 }, { skill: 'drip', weight: 2 }],
    phases: [{ below: 0.5, say: 'The wax runs. It is faster now.', moves: [{ skill: 'slam', weight: 3 }, { skill: 'drip', weight: 2 }, { skill: 'reform', weight: 2 }, { skill: 'waxFist', weight: 2 }] }] }),
  crab: foe('Stone Crab', ['foes', 3], 0.75, { maxHp: 66, attack: 25, defense: 17, speed: 5 }, { weak: ['blunt', 'fire'], resist: ['pierce'], xp: 20, coin: 7, drops: { ore: 1.4 }, moves: [{ skill: 'pinch', weight: 3 }, { skill: 'shell' }] }),
  guard: foe('Drowned Guard', ['foes', 4], 1.1, { maxHp: 98, attack: 32, defense: 11, speed: 8 }, { weak: ['light', 'blunt'], resist: ['venom'], xp: 25, coin: 10, drops: { ore: 0.8, herb: 0.6 }, moves: [{ skill: 'hew', weight: 3 }, { skill: 'cold', weight: 2 }, { skill: 'stand' }] }),
  pike: foe('Pike Spirit', ['foes', 5], 0.95, { maxHp: 66, attack: 32, defense: 7, speed: 16 }, { weak: ['pierce', 'frost'], xp: 23, coin: 8, drops: { herb: 1.2, hide: 0.6 }, moves: [{ skill: 'dart', weight: 3, aim: 'weakest' }, { skill: 'splash', weight: 2 }] }),
  eel: foe('The Bell Eel', ['bosses', 1], 1.6, { maxHp: 545, attack: 38, defense: 14, speed: 12 }, { boss: true, stagger: 6, weak: ['frost'], xp: 150, coin: 70, drops: { herb: 4, glass: 2 }, moves: [{ skill: 'bite', weight: 3 }, { skill: 'tail', weight: 3 }, { skill: 'coil', weight: 2, aim: 'weakest' }],
    phases: [{ below: 0.55, say: 'The bell on its neck begins to swing.', moves: [{ skill: 'toll', weight: 4 }, { skill: 'coil', weight: 3, aim: 'weakest' }, { skill: 'tail', weight: 2 }, { skill: 'bite', weight: 2 }] }] }),
  beetle: foe('Glass Beetle', ['foes', 6], 0.75, { maxHp: 140, attack: 54, defense: 26, speed: 9 }, { weak: ['blunt', 'light'], resist: ['fire', 'pierce'], xp: 42, coin: 12, drops: { glass: 1.1 }, moves: [{ skill: 'ram', weight: 3 }, { skill: 'glint', weight: 2 }, { skill: 'shell' }] }),
  moth: foe('Ember Moth', ['foes', 7], 0.85, { maxHp: 110, attack: 53, defense: 10, speed: 19 }, { weak: ['frost', 'pierce'], resist: ['fire'], xp: 40, coin: 10, drops: { ember: 0.7, tallow: 1 }, moves: [{ skill: 'dust', weight: 3 }, { skill: 'dart', weight: 2, aim: 'weakest' }] }),
  stone: foe('Stone Warden', ['foes', 8], 1.2, { maxHp: 190, attack: 58, defense: 20, speed: 7 }, { weak: ['light', 'venom'], resist: ['frost'], stagger: 4, xp: 52, coin: 16, drops: { ore: 1.5, ember: 0.6 }, moves: [{ skill: 'hew', weight: 3 }, { skill: 'cleave', weight: 2 }, { skill: 'stand' }] }),
  aldous: foe('Aldous', ['folk', 5], 1.1, { maxHp: 1800, attack: 90, defense: 28, speed: 15 }, { boss: true, stagger: 7, weak: ['fire', 'blunt'], resist: ['frost'], xp: 260, coin: 0, drops: { ember: 3 }, moves: [{ skill: 'staffBlow', weight: 3 }, { skill: 'snuff', weight: 3, aim: 'strongest' }, { skill: 'longNight', weight: 2 }],
    phases: [{ below: 0.6, say: 'Aldous: "I have done this in the dark for eleven years."', moves: [{ skill: 'longNight', weight: 4 }, { skill: 'snuff', weight: 2, aim: 'weakest' }, { skill: 'staffBlow', weight: 2 }, { skill: 'oldRoad', weight: 2 }] }] }),
  drake: foe('The Sleeper', ['drake', 0], 2.1, { maxHp: 2580, attack: 101, defense: 31, speed: 11 }, { boss: true, stagger: 8, weak: ['frost', 'pierce'], resist: ['fire'], xp: 400, coin: 0, moves: [{ skill: 'claw', weight: 3 }, { skill: 'breath', weight: 3 }, { skill: 'crush', weight: 2, aim: 'strongest' }],
    phases: [{ below: 0.6, say: 'Its eyes open all the way.', moves: [{ skill: 'breath', weight: 3 }, { skill: 'crush', weight: 3, aim: 'weakest' }, { skill: 'roar', weight: 2 }, { skill: 'claw', weight: 2 }] }] }),
}

// Where feet stand in a fight, in percent of the stage, for one to three heroes and one to four foes. Foes count from the right.
export const SPOTS = {
  hero: [[[27, 91]], [[35, 80], [14, 93]], [[35, 77], [11, 82], [25, 97]]],
  foe: [[[27, 91]], [[33, 74], [14, 94]], [[45, 66], [14, 81], [34, 98]], [[46, 58], [14, 70], [43, 84], [14, 98]]],
}
