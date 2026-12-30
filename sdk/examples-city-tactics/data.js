// Every number and every word of Lantern Company. One square is 1.2 metres, on the street and inside.
/** The town. Another seed is another town, but the story needs these buildings by name. */
export const TOWN = { seed: 5, era: 'medieval', setting: 'town', type: 'walled', size: 'small', vehicles: 0.5, under: ['dungeon'] }
/** Buildings of the story, by their door. */
export const DOORS = { guild: 'b4', inn: 'b0', smithy: 'b2', market: 'b3', hideout: 'b8', watch: 'b5', sexton: 'b12', crypt: 'u0' }

export const MODES = {
  easy: { name: 'Easy', note: 'Foes miss more and hit softer', aim: -10, dmg: -1, hp: -1 },
  normal: { name: 'Normal', note: 'A fair fight. The fallen get up afterwards, badly hurt', aim: 0, dmg: 0, hp: 0 },
  hard: { name: 'Hard', note: 'More and tougher foes. A hired hero who falls is gone', aim: 0, dmg: 0, hp: 0, more: true, forever: true },
}

/** cd: rounds until it is ready again. at: what you point it at. attack: the one attack a hero has each turn.
 *  sure: it never misses. free: it costs no action. uses: something from the satchel. */
export const SKILLS = {
  strike: { name: 'Attack', at: 'foe', attack: true, text: 'A plain attack.' },
  guard: { name: 'Guard', at: 'self', text: 'Until your next turn: 20% harder to hit, and strikes the first foe that comes into reach.' },
  shove: { name: 'Shove', cd: 2, at: 'foe', range: 1, attack: true, damage: 2, push: 2, text: 'Pushes a foe 2 squares. Hitting something hurts 2 more.' },
  wall: { name: 'Shield Wall', cd: 3, at: 'self', area: 1, text: 'This hero and heroes next to them take 2 less from every hit until your next turn.' },
  pin: { name: 'Pin', cd: 2, at: 'foe', attack: true, damage: 2, text: 'The foe cannot move on its next turn.' },
  rain: { name: 'Arrow Rain', cd: 3, at: 'spot', range: 8, area: 1, attack: true, damage: 2, sure: true, text: 'Hits every foe on 9 squares. Never misses.' },
  mend: { name: 'Mend', cd: 2, at: 'ally', range: 5, self: true, heal: 6, text: 'Heals 6.' },
  flare: { name: 'Lantern Flare', cd: 3, at: 'self', area: 3, attack: true, damage: 2, sure: true, dazes: true, text: 'Hurts every foe within 3 squares, bones twice as much. They hit 30% less on their next turn.' },
  dash: { name: 'Dash', cd: 3, at: 'self', free: true, text: 'One more action this turn. Costs nothing.' },
  knife: { name: 'Throw Knife', cd: 2, at: 'foe', range: 5, attack: true, damage: 3, text: 'An attack from up to 5 squares away.' },
  // These have to be learned.
  cleave: { name: 'Cleave', cd: 3, at: 'self', area: 1, attack: true, damage: 3, text: 'Attacks every foe next to the knight.' },
  twin: { name: 'Twin Shot', cd: 3, at: 'foe', attack: true, damage: 2, times: 2, text: 'Two shots at one foe.' },
  prayer: { name: 'Prayer', cd: 4, at: 'self', area: 3, heal: 4, text: 'Heals every hero within 3 squares by 4.' },
  smoke: { name: 'Smoke', cd: 3, at: 'self', area: 2, free: true, dazes: true, text: 'Foes within 2 squares hit 30% less on their next turn. Costs no action.' },
  potion: { name: 'Potion', at: 'ally', range: 1, self: true, heal: 7, uses: 'potion', text: 'Heals 7, for the drinker or the hero next to them.' },
  flask: { name: 'Fire Flask', at: 'spot', range: 5, area: 1, damage: 4, sure: true, harms: true, uses: 'flask', text: 'Burns everyone on 9 squares, friends too. Never misses.' },
}

export const CLASSES = {
  knight: { name: 'Knight', hp: 13, move: 4, reach: 1, damage: 4, aim: 90, skills: ['shove', 'wall'], colour: '#6fb1ff', text: 'Takes hits, pushes foes around.' },
  archer: { name: 'Archer', hp: 9, move: 5, reach: 8, damage: 3, aim: 82, skills: ['pin', 'rain'], colour: '#7fe08a', text: 'Shoots far. Better against foes in the open.' },
  healer: { name: 'Healer', hp: 10, move: 4, reach: 5, damage: 2, aim: 90, light: true, skills: ['mend', 'flare'], colour: '#ffd76a', text: 'Mends wounds. Light goes past cover and burns bones.' },
  scout: { name: 'Scout', hp: 11, move: 6, reach: 1, damage: 3, aim: 95, skills: ['dash', 'knife'], colour: '#d79bff', text: 'Fast. Hits 2 harder when a friend stands next to the foe.' },
}
/** Who can be hired. They take the first name that is free. */
export const NAMES = { knight: ['Maud', 'Hugh', 'Berta', 'Osric'], archer: ['Robin', 'Fenn', 'Wat', 'Alder'], healer: ['Ambrose', 'Celia', 'Piers', 'Hilde'], scout: ['Wren', 'Sparrow', 'Ivy', 'Nix'] }

/** Every hero of a won fight gets the xp of all foes who fell in it. These totals make level 2, 3, 4 and 5. Each level gives one point. */
export const LEVELS = [6, 28, 50, 76]
/** What a point buys, for one class and from one level on (1 is the first level up). `skills` adds to the numbers of a skill, and a text there
 *  replaces its text. `learns` is a new skill. The rest adds to the hero, or is read by its name in fight.js. */
export const TALENTS = {
  hardshove: { owner: 'knight', minLevel: 1, name: 'Hard Shove', icon: 'gloves', skills: { shove: { push: 1, damage: 1, text: 'Pushes a foe 3 squares. Hitting something hurts 2 more.' } }, text: 'Shove pushes 3 squares and does 1 more damage.' },
  stout: { owner: 'knight', minLevel: 1, name: 'Stout', icon: 'breastplate', hp: 3, text: '3 more health.' },
  cleave: { owner: 'knight', minLevel: 2, name: 'Cleave', icon: 'sword', learns: 'cleave', text: 'New skill. Attacks every foe next to the knight.' },
  widewall: { owner: 'knight', minLevel: 2, name: 'Wide Wall', icon: 'shield', skills: { wall: { area: 1, cd: -1, text: 'This hero and heroes within 2 squares take 2 less from every hit until your next turn.' } }, text: 'Shield Wall reaches 2 squares and is ready a turn sooner.' },
  heavyhand: { owner: 'knight', minLevel: 3, name: 'Heavy Hand', icon: 'mace', damage: 1, text: 'The plain attack does 1 more damage.' },
  longstride: { owner: 'knight', minLevel: 3, name: 'Long Stride', icon: 'boots', move: 1, text: 'Moves 1 square further.' },
  ironskin: { owner: 'knight', minLevel: 4, name: 'Iron Skin', icon: 'chainmail', armour: 1, text: 'Every hit does 1 less.' },
  readyblade: { owner: 'knight', minLevel: 4, name: 'Ready Blade', icon: 'spear', skills: { guard: { text: 'Until your next turn: 20% harder to hit, and strikes every foe that comes into reach.' } }, text: 'Guard strikes every foe that comes into reach, not only the first.' },

  quickpin: { owner: 'archer', minLevel: 1, name: 'Quick Pin', icon: 'nails', skills: { pin: { cd: -1 } }, text: 'Pin is ready every turn.' },
  steadyeye: { owner: 'archer', minLevel: 1, name: 'Steady Eye', icon: 'sunglasses', aim: 8, text: 'Hits 8% more often.' },
  twinshot: { owner: 'archer', minLevel: 2, name: 'Twin Shot', icon: 'arrows', learns: 'twin', text: 'New skill. Two shots at one foe.' },
  widerain: { owner: 'archer', minLevel: 2, name: 'Wide Rain', icon: 'bow', skills: { rain: { area: 1, text: 'Hits every foe within 2 squares. Never misses.' } }, text: 'Arrow Rain reaches 2 squares around where it falls.' },
  broadheads: { owner: 'archer', minLevel: 3, name: 'Broadheads', icon: 'iron', damage: 1, text: 'The plain attack does 1 more damage.' },
  lightfeet: { owner: 'archer', minLevel: 3, name: 'Light Feet', icon: 'boots', move: 1, text: 'Moves 1 square further.' },
  bodkins: { owner: 'archer', minLevel: 4, name: 'Bodkins', icon: 'dagger', text: 'Arrows do full damage to bones, and low cover does not stop them.' },
  hardrain: { owner: 'archer', minLevel: 4, name: 'Hard Rain', icon: 'stone', skills: { rain: { damage: 1 } }, text: 'Arrow Rain does 1 more damage.' },

  kindhands: { owner: 'healer', minLevel: 1, name: 'Kind Hands', icon: 'bandage', skills: { mend: { heal: 3, text: 'Heals 9.' } }, text: 'Mend heals 3 more.' },
  brightwick: { owner: 'healer', minLevel: 1, name: 'Bright Wick', icon: 'torch', skills: { flare: { damage: 1 } }, text: 'Lantern Flare does 1 more damage, 2 more to bones.' },
  prayer: { owner: 'healer', minLevel: 2, name: 'Prayer', icon: 'spell-book', learns: 'prayer', text: 'New skill. Heals every hero within 3 squares by 4.' },
  farlight: { owner: 'healer', minLevel: 2, name: 'Far Light', icon: 'lantern', skills: { mend: { range: 3, cd: -1 } }, text: 'Mend reaches 8 squares and is ready a turn sooner.' },
  burninglight: { owner: 'healer', minLevel: 3, name: 'Burning Light', icon: 'ember', damage: 1, text: 'The plain attack does 1 more damage, 2 more to bones.' },
  warmsoup: { owner: 'healer', minLevel: 3, name: 'Warm Soup', icon: 'bread', hp: 3, text: '3 more health.' },
  shelter: { owner: 'healer', minLevel: 4, name: 'Shelter', icon: 'buckler', text: 'Whoever is mended also takes 2 less from every hit until your next turn.' },
  secondlamp: { owner: 'healer', minLevel: 4, name: 'Second Lamp', icon: 'lantern-staff', skills: { flare: { cd: -1 } }, text: 'Lantern Flare is ready a turn sooner.' },

  longthrow: { owner: 'scout', minLevel: 1, name: 'Long Throw', icon: 'dagger', skills: { knife: { range: 2, damage: 1, text: 'An attack from up to 7 squares away.' } }, text: 'Throw Knife reaches 7 squares and does 1 more damage.' },
  slippery: { owner: 'scout', minLevel: 1, name: 'Slippery', icon: 'feather', hard: 10, text: 'Foes hit the scout 10% less.' },
  smoke: { owner: 'scout', minLevel: 2, name: 'Smoke', icon: 'bomb', learns: 'smoke', text: 'New skill. Foes within 2 squares hit 30% less on their next turn. Costs no action.' },
  backstab: { owner: 'scout', minLevel: 2, name: 'Backstab', icon: 'glass-shard', text: 'Two on one: 4 more damage and not 2.' },
  quickfeet: { owner: 'scout', minLevel: 3, name: 'Quick Feet', icon: 'boots', move: 1, text: 'Moves 1 square further.' },
  sharpedge: { owner: 'scout', minLevel: 3, name: 'Sharp Edge', icon: 'sword', damage: 1, text: 'The plain attack does 1 more damage.' },
  lastcut: { owner: 'scout', minLevel: 4, name: 'Last Cut', icon: 'axe', text: 'When an attack fells a foe, the scout may attack once more this turn.' },
  secondwind: { owner: 'scout', minLevel: 4, name: 'Second Wind', icon: 'herbs', skills: { dash: { cd: -1 } }, text: 'Dash is ready a turn sooner.' },
}

/** `text` is what the player reads about a foe, so keep it true. bones: burned twice by light, arrows do 1 less. */
export const FOES = {
  thug: { name: 'Red Hood', xp: 2, hp: 8, move: 5, reach: 1, damage: 3, aim: 80, coin: 2, text: 'Runs at whoever is easiest to hurt.' },
  bowman: { name: 'Red Bowman', xp: 2, hp: 7, move: 4, reach: 7, damage: 3, aim: 74, coin: 2, text: 'Shoots from behind cover. With nobody in sight he guards, and shoots whoever comes out.' },
  brute: { name: 'Red Brute', xp: 4, hp: 15, move: 4, reach: 1, damage: 5, aim: 74, coin: 5, text: 'Slow and strong. Keep away, or push him.' },
  chief: { name: 'Red Captain', xp: 6, hp: 20, move: 4, reach: 1, damage: 5, aim: 84, coin: 10, block: true, text: 'His shield halves the first hit each round. Hit him twice.' },
  bones: { name: 'Bones', xp: 2, hp: 7, move: 4, reach: 1, damage: 3, aim: 80, coin: 2, bones: true, text: 'Arrows do 1 less. Light burns it twice as much.' },
  bonebow: { name: 'Bone Bow', xp: 2, hp: 6, move: 4, reach: 7, damage: 3, aim: 74, coin: 2, bones: true, text: 'Shoots from behind cover. With nobody in sight it guards.' },
  spear: { name: 'Bone Guard', xp: 3, hp: 12, move: 3, reach: 2, damage: 4, aim: 82, coin: 4, block: true, bones: true, text: 'Its spear reaches 2 squares. Its shield halves the first hit each round.' },
  captain: { name: 'The Bone Captain', xp: 12, hp: 72, move: 5, reach: 1, damage: 6, aim: 90, coin: 40, bones: true, boss: true, text: 'Cuts everyone next to him. Then he marks a lane and charges down it on his next turn, so step out of it. Twice he calls his guard back up.' },
}

/** Hp is on the hero and stays as it is after a fight. */
export const BILL = 8, BED = 6, HIRE = 18, FREE = 3, SQUAD = 4, START = { coins: 10, potion: 1, flask: 0 }
export const SHOPS = {
  inn: { title: 'The inn', stock: {
    ...Object.fromEntries(Object.entries(CLASSES).map(([id, c]) => [id, { name: c.name, note: c.text, hire: id, price: HIRE }])),
    bed: { name: 'Soup and beds', note: 'Everyone is healed. If you are short, pay what you have', price: BED },
  } },
  smithy: { title: 'The smithy', stock: {
    arms: { name: 'Sharper blades and arrows', note: 'Every attack does 1 more damage, for good', price: 35, dearer: 25, most: 2 },
    mail: { name: 'Mail shirts', note: 'Every hero has 2 more health, for good', price: 25, dearer: 20, most: 2 },
  } },
  market: { title: 'The market', stock: {
    potion: { name: 'Potion', note: `Heals ${SKILLS.potion.heal}. Drink it in a fight or after`, price: 7, most: 5 },
    flask: { name: 'Fire flask', note: `${SKILLS.flask.damage} damage to everyone on 9 squares`, price: 12, most: 3 },
    boots: { name: 'Soft boots', note: 'Every hero moves 1 square further, for good', price: 40, most: 1 },
  } },
}

/** Who waits where in the story. at: how far along the way in they stand, 0 to 1. A list per floor. */
export const GANGS = {
  hideout: [[{ at: 0.95, kinds: ['thug', 'bowman', 'thug'], more: ['thug'] }], [{ at: 0.9, kinds: ['thug', 'bowman', 'brute', 'bowman'], more: ['thug'] }]],
  street: [[{ at: 0, kinds: ['thug', 'thug', 'bowman', 'bowman', 'chief', 'thug'], more: [] }]],
  watch: [[{ at: 0.9, kinds: ['thug', 'bowman', 'brute', 'thug', 'bowman', 'brute'], more: ['thug'] }]],
  crypt: [
    [{ at: 0.35, kinds: ['bones', 'spear', 'bonebow', 'bones'], more: ['bonebow'] }, { at: 0.85, kinds: ['bones', 'spear', 'bonebow', 'bones', 'bonebow', 'spear'], more: ['bones'] }],
    [{ at: 0.4, kinds: ['bones', 'bonebow', 'spear', 'bones', 'bonebow', 'spear'], more: ['bones'] }, { at: 1, kinds: ['captain', 'spear', 'bonebow', 'bones', 'spear'], more: [] }],
  ],
}
export const PAY = { hideout: 25, street: 20, watch: 40, crypt: 30 }

/** The story, step by step. `at` is the door the marker points to. */
export const STEPS = [
  { goal: 'See Odo the lantern keeper in the guild hall', at: 'guild' },
  { goal: 'Hire help at the inn', at: 'inn' },
  { goal: 'Clear the Red Hoods out of the big house', at: 'hideout' },
  { goal: 'Ask the sexton for the crypt key', at: 'sexton' },
  { goal: 'Find the Bone Captain at the bottom of the crypt', at: 'crypt' },
  { goal: 'Tell Odo the lamps can stay lit', at: 'guild' },
  { goal: 'Pick a quest from the guild board', at: 'guild' },
]
export const ODO = [
  ['You are the Lantern Company? I had hoped for more than one of you.', 'By night the Red Hoods own this town. They put out the lamps, and something under the crypt pays them for it.', 'Take these 25 coins. The inn is full of people who need work. I pay for the first two.'],
  ['Hire two or three at the inn, Captain. Nobody holds a street alone.'],
  ['The Red Hoods sleep in the big house in the north-east. Wake them up.', 'Stand behind something solid when they have bows. The smith and the market are open all night.'],
  ['You cleared the house and held the street. The town saw it.', 'Now the crypt. The sexton has the key. He lives by the west wall and does not open for anybody. He may open for you.'],
  ['The crypt is in the far north-west corner. Two floors down, they say.', 'Bones do not mind arrows much. They do mind light.'],
  ['Is it done? Truly?', 'Look outside, Captain. Every lamp in the street. I have not seen that in a year.'],
  ['The board has work, if you want it. Other places have dark streets too.'],
]
export const SEXTON = {
  early: ['Who is there? The crypt is shut. Go away, please.'],
  key: ['You held the street? You? Then take the key, and take it far away from me.', 'I buried a captain there forty years ago. He did not like it. When he marks the floor with his sword, do not be standing there.'],
  after: ['I heard bones, and then I did not hear bones. Thank you.'],
}
export const KEEPERS = { inn: 'Swords, bows, prayers and quick feet. Everybody at my tables needs work. Beds are upstairs.', smithy: 'You dent it, I mend it. Better: buy the good one first.', market: 'Red is for healing, orange is for burning. Do not mix them up. People have.' }
/** Customers look along the shelves, ask at the counter, hear an answer and carry something out. */
export const CUSTOMERS = {
  smithy: [['Is my pot mended?', 'It has more mend than pot now.', 'pot'], ['A horseshoe, please. Just one.', 'Which leg?', 'horseshoe'], ['My sword is blunt.', 'So was the pig you hit with it.', 'hammer']],
  market: [['A loaf that is not yesterday\'s?', 'It is from tomorrow. Trust me.', 'loaf'], ['Lamp oil. A lot of it.', 'Good. Light the whole lane.', 'bottle-oil'], ['Does this cheese walk?', 'Only at night.', 'cheese'], ['Turnips for six, please.', 'You poor six.', 'sack']],
}
export const CHAT = ['Is it safe to walk home yet?', 'I run from lamp to lamp.', 'You carry a lantern in the open? Brave.', 'They put out the lamp by my door. Twice.']
export const GUESTS = ['I sing for soup. It is quiet work these days.', 'We only came for one night. The gate shut behind us.', 'If you need a hand that is not mine, ask the innkeeper.']
export const STROLL = ['Good evening! And it is one.', 'I walked past nine lamps. All lit.', 'My children wave at your lantern now.', 'Is the board still full? Of course it is.', 'I do not even run any more.', 'Mind the cobbles, Captain.']
export const FOLKS = {
  scared: ['Shut the door, the light shows!', 'Doorways are the best place in a fight. My uncle said so. He had one arm.', 'They came down from the big house and took our lamp.', 'If it marks the floor, get off the floor.', 'The old bones shrug at arrows. Light is another matter.', 'My wife hired a scout once. The scout was gone before the money was.'],
  calm: ['We leave the shutters open now.', 'I slept until the cock crowed. I had forgotten that he does.', 'You are always welcome here, Captain.', 'My boy walks around with a lamp and shouts orders at the hens.', 'I have heard the guild pays for cellars in other towns too.'],
}
/** How the place is drawn, by the name in Settings. The first one is this game's own. A style never changes a map, so a save fits all of them. */
export const STYLES = { story: ['Storybook', { art: 'toon', exaggerate: 0.5 }], natural: ['Natural', {}], cel: ['Cartoon', { art: 'cel' }], comic: ['Comic', { art: 'comic' }], noir: ['Noir', { art: 'toon', exaggerate: 0.5, noir: 'steel' }] }
