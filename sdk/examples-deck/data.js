// Everything that is content and not logic: cards, relics, foes, fights, sea events, difficulty.
// A card is a list of effects. words.js turns the same list into text, so the text cannot be wrong.

export const RULES = { energy: 3, hand: 5, limit: 10, hull: 80, powder: 3, cracked: 1.5, soaked: 0.75, squall: 15, coins: 50 }

// Words a player may not know yet. Shown on tap wherever they appear.
export const WORDS = {
  guard: ['Guard', 'Stops damage. What is left is gone when your next turn starts.'],
  powder: ['Powder', 'Your next Cannon card uses all of it. Each Powder adds 3 damage to every hit.'],
  cannon: ['Cannon', 'Uses up all your Powder for 3 more damage each.'],
  charge: ['Charge', 'When you end your turn, lightning hits every foe for your Charge. Foe guard does not stop it. Then you lose 1 Charge.'],
  barbs: ['Barbs', 'Whoever hits takes this much damage back, for every hit. Lasts the whole fight.'],
  fury: ['Fury', 'Added to the damage of every hit. Lasts the whole fight.'],
  crack: ['Cracked', 'Takes half as much damage again from hits. Goes down by 1 each round.'],
  soak: ['Soaked', 'Hits for a quarter less. Goes down by 1 each round.'],
  once: ['Once', 'Leaves your deck for the rest of this fight when played. It is back for the next one.'],
  power: ['Lasting', 'Works until the end of the fight. Then it is back in your deck.'],
  hazard: ['Hazard', 'A card that only gets in your way.'],
}

// kind: attack, guard, skill, power or hazard. rare: 0 starter, 1 common, 2 uncommon, 3 rare.
// plan: the way of winning it belongs to. up: what changes when the card is upgraded.
export const PLANS = { powder: 'cannons that save up Powder', storm: 'lightning that grows with Charge', guard: 'Guard that hits back', quick: 'small cards that work together' }
export const CARDS = {
  cutlass: { name: 'Cutlass', art: 'slash', kind: 'attack', cost: 1, rare: 0, do: [{ hit: 6 }], up: { do: [{ hit: 9 }] } },
  brace: { name: 'Brace', art: 'hull', kind: 'guard', cost: 1, rare: 0, do: [{ guard: 5 }], up: { do: [{ guard: 8 }] } },
  deckgun: { name: 'Deck Gun', art: 'cannon', kind: 'attack', cost: 2, rare: 0, cannon: true, plan: 'powder', do: [{ hit: 11 }], up: { do: [{ hit: 15 }] } },
  lookout: { name: 'Lookout', art: 'spyglass', kind: 'skill', cost: 0, rare: 0, once: true, do: [{ draw: 2 }], up: { do: [{ draw: 3 }] } },

  // Cannons: gather Powder, then fire it all at once.
  barrel: { name: 'Powder Barrel', art: 'barrel', kind: 'skill', cost: 1, rare: 1, plan: 'powder', do: [{ powder: 3 }, { draw: 1 }], up: { do: [{ powder: 4 }, { draw: 1 }] } },
  arrow: { name: 'Fire Arrow', art: 'arrow', kind: 'attack', cost: 1, rare: 1, plan: 'powder', do: [{ hit: 5 }, { powder: 2 }], up: { do: [{ hit: 7 }, { powder: 3 }] } },
  chain: { name: 'Chain Shot', art: 'chain', kind: 'attack', cost: 1, rare: 1, cannon: true, plan: 'powder', do: [{ hit: 7 }, { soak: 1 }], up: { do: [{ hit: 9 }, { soak: 2 }] } },
  broadside: { name: 'Broadside', art: 'broadside', kind: 'attack', cost: 2, rare: 2, cannon: true, plan: 'powder', do: [{ hit: 9, all: true }], up: { do: [{ hit: 13, all: true }] } },
  gunner: { name: 'Master Gunner', art: 'hat', kind: 'power', cost: 1, rare: 2, plan: 'powder', do: [{ powder: 1 }, { power: 'gunner', n: 1 }], up: { do: [{ powder: 2 }, { power: 'gunner', n: 2 }] } },

  // Storm: build Charge and stay afloat while the lightning works.
  clouds: { name: 'Dark Clouds', art: 'cloud', kind: 'skill', cost: 1, rare: 1, plan: 'storm', do: [{ charge: 5 }], up: { do: [{ charge: 7 }] } },
  lantern: { name: 'Storm Lantern', art: 'lantern', kind: 'guard', cost: 1, rare: 1, plan: 'storm', do: [{ guard: 6 }, { charge: 1 }], up: { do: [{ guard: 8 }, { charge: 2 }] } },
  bolt: { name: 'Thunderbolt', art: 'bolt', kind: 'attack', cost: 1, rare: 1, plan: 'storm', do: [{ hit: 6 }, { charge: 2 }], up: { do: [{ hit: 8 }, { charge: 3 }] } },
  orb: { name: 'Ball Lightning', art: 'orb', kind: 'attack', cost: 2, rare: 2, plan: 'storm', do: [{ hit: 3, per: 'charge' }], up: { do: [{ hit: 4, per: 'charge' }] } },
  harp: { name: 'Storm Song', art: 'harp', kind: 'power', cost: 2, rare: 2, plan: 'storm', do: [{ power: 'harp', n: 2 }], up: { do: [{ power: 'harp', n: 3 }] } },
  eye: { name: 'Eye of the Storm', art: 'whirlpool', kind: 'power', cost: 2, rare: 3, plan: 'storm', do: [{ power: 'eye', n: 1 }], up: { cost: 1 } },

  // Iron hull: let them hit you, and make them sorry.
  knot: { name: 'Barbed Knot', art: 'knot', kind: 'guard', cost: 1, rare: 1, plan: 'guard', do: [{ guard: 5 }, { barbs: 1 }], up: { do: [{ guard: 6 }, { barbs: 2 }] } },
  anchor: { name: 'Swing the Anchor', art: 'anchor', kind: 'attack', cost: 2, rare: 1, plan: 'guard', do: [{ hit: 9 }, { guard: 9 }], up: { do: [{ hit: 12 }, { guard: 12 }] } },
  ram: { name: 'Ram', art: 'ram', kind: 'attack', cost: 1, rare: 1, plan: 'guard', do: [{ hit: 1, per: 'guard' }], up: { cost: 0 } },
  shell: { name: 'Crab Shell', art: 'claws', kind: 'power', cost: 1, rare: 2, plan: 'guard', do: [{ barbs: 3 }], up: { do: [{ barbs: 5 }] } },
  watch: { name: 'Night Watch', art: 'watch', kind: 'power', cost: 1, rare: 2, plan: 'guard', do: [{ power: 'watch', n: 4 }], up: { do: [{ power: 'watch', n: 6 }] } },
  plates: { name: 'Iron Plates', art: 'plate', kind: 'power', cost: 3, rare: 3, plan: 'guard', do: [{ power: 'keep', n: 1 }], up: { cost: 2 } },

  // Quick hands: many small cards in one turn.
  gull: { name: 'Gull Dive', art: 'gull', kind: 'attack', cost: 0, rare: 1, plan: 'quick', do: [{ hit: 5 }], up: { do: [{ hit: 8 }] } },
  sails: { name: 'Trim Sails', art: 'sail', kind: 'guard', cost: 0, rare: 1, plan: 'quick', do: [{ guard: 4 }], up: { do: [{ guard: 6 }] } },
  hook: { name: 'Boarding Hook', art: 'hook', kind: 'attack', cost: 1, rare: 1, plan: 'quick', do: [{ hit: 8 }, { draw: 1 }], up: { do: [{ hit: 11 }, { draw: 1 }] } },
  knives: { name: 'Three Knives', art: 'daggers', kind: 'attack', cost: 1, rare: 1, plan: 'quick', do: [{ hit: 3, times: 3 }], up: { do: [{ hit: 4, times: 3 }] } },
  wheel: { name: 'Hard to Port', art: 'wheel', kind: 'guard', cost: 1, rare: 2, plan: 'quick', do: [{ guard: 3, per: 'played' }], up: { do: [{ guard: 4, per: 'played' }] } },
  dice: { name: 'Loaded Dice', art: 'dice', kind: 'skill', cost: 0, rare: 2, once: true, plan: 'quick', do: [{ redraw: 1 }], up: { do: [{ redraw: 2 }] } },
  hands: { name: 'Many Hands', art: 'fist', kind: 'power', cost: 1, rare: 2, plan: 'quick', do: [{ power: 'hands', n: 5 }], up: { do: [{ power: 'hands', n: 8 }] } },

  // Good in any deck.
  harpoon: { name: 'Harpoon', art: 'harpoon', kind: 'attack', cost: 1, rare: 1, do: [{ hit: 6 }, { crack: 1 }], up: { do: [{ hit: 7 }, { crack: 2 }] } },
  breaker: { name: 'Breaker', art: 'wave', kind: 'attack', cost: 1, rare: 1, do: [{ hit: 7, all: true }], up: { do: [{ hit: 10, all: true }] } },
  rope: { name: 'Coil of Rope', art: 'rope', kind: 'guard', cost: 1, rare: 1, do: [{ guard: 6 }, { draw: 1 }], up: { do: [{ guard: 9 }, { draw: 1 }] } },
  net: { name: 'Cast Net', art: 'net', kind: 'skill', cost: 1, rare: 1, do: [{ guard: 4 }, { soak: 2 }], up: { do: [{ guard: 6 }, { soak: 3 }] } },
  pump: { name: 'Bilge Pump', art: 'pump', kind: 'guard', cost: 1, rare: 1, do: [{ guard: 8 }, { clear: true }], up: { do: [{ guard: 11 }, { clear: true }] } },
  beam: { name: 'Lighthouse', art: 'beam', kind: 'skill', cost: 1, rare: 2, do: [{ crack: 2, all: true }, { draw: 1 }], up: { do: [{ crack: 3, all: true }, { draw: 1 }] } },
  patch: { name: 'Mend the Hull', art: 'patch', kind: 'skill', cost: 1, rare: 2, once: true, do: [{ heal: 6 }], up: { do: [{ heal: 9 }] } },
  chart: { name: 'Sea Chart', art: 'chart', kind: 'skill', cost: 1, rare: 2, do: [{ draw: 2 }, { next: 'draw', n: 2 }], up: { do: [{ draw: 3 }, { next: 'draw', n: 2 }] } },
  compass: { name: 'True North', art: 'compass', kind: 'skill', cost: 0, rare: 2, once: true, do: [{ energy: 2 }], up: { do: [{ energy: 2 }, { draw: 1 }] } },
  glass: { name: 'Borrowed Time', art: 'hourglass', kind: 'guard', cost: 1, rare: 2, do: [{ guard: 6 }, { next: 'energy', n: 1 }], up: { do: [{ guard: 9 }, { next: 'energy', n: 1 }] } },
  rum: { name: 'Ration of Rum', art: 'rum', kind: 'power', cost: 1, rare: 2, do: [{ fury: 2 }], up: { do: [{ fury: 3 }] } },
  cache: { name: 'Secret Cache', art: 'chest', kind: 'guard', cost: 1, rare: 2, once: true, do: [{ guard: 8 }, { coins: 9 }], up: { do: [{ guard: 11 }, { coins: 14 }] } },
  tidal: { name: 'Tidal Wave', art: 'tidal', kind: 'attack', cost: 3, rare: 3, do: [{ hit: 22, all: true }], up: { do: [{ hit: 30, all: true }] } },
  cat: { name: "Ship's Cat", art: 'cat', kind: 'power', cost: 1, rare: 3, do: [{ power: 'cat', n: 1 }], up: { cost: 0 } },
  bell: { name: 'All Hands', art: 'bell', kind: 'power', cost: 3, rare: 3, do: [{ power: 'bell', n: 1 }], up: { cost: 2 } },

  leak: { name: 'Leak', art: 'leak', kind: 'hazard', cost: 1, once: true, sting: 2, do: [] },
  weed: { name: 'Tangled Weed', art: 'weed', kind: 'hazard', cost: 1, once: true, do: [] },
  grip: { name: 'Grip', art: 'grip', kind: 'hazard', cost: 1, once: true, squeeze: 2, do: [] },
  mast: { name: 'Cracked Mast', art: 'mast', kind: 'hazard', cost: null, do: [] },
}
export const STARTER = ['cutlass', 'cutlass', 'cutlass', 'cutlass', 'brace', 'brace', 'brace', 'brace', 'deckgun', 'lookout']

export const RELICS = {
  anchor: { name: 'Old Anchor', text: 'Up to 8 Guard stays with you when your next turn starts.' },
  boot: { name: 'Left Boot', text: 'End a turn without playing an attack: 1 more energy next turn.' },
  bottle: { name: 'Ship in a Bottle', text: 'The first time you would sink, you stay afloat with 18 hull. Works once in a voyage.' },
  coins: { name: 'Fat Purse', text: 'Ports charge a quarter less, and every fight pays 8 more coins.' },
  coral: { name: 'Coral Crown', text: 'Start every fight with 2 Barbs.' },
  drum: { name: 'War Drum', text: 'Every fifth attack card you play does double damage.' },
  feather: { name: 'Gull Feather', text: 'The third card you play each turn draws a card.' },
  figurehead: { name: 'Figurehead', text: 'In hard fights and against bosses, foes start with 3 Cracked.' },
  flag: { name: 'Signal Flag', text: 'The first card each turn that costs 2 or more costs 1 less.' },
  glass: { name: 'Storm Glass', text: 'Start every fight with 4 Charge.' },
  lamp: { name: "Gunner's Lamp", text: 'Start every fight with 2 Powder. A Cannon card uses only half of your Powder.' },
  map: { name: 'Secret Chart', text: 'You may sail to any stop in the next row, not only along the lines.' },
  nail: { name: 'Bent Nail', text: 'While your hull is at half or less, you have 3 more Fury.' },
  pearl: { name: 'Black Pearl', text: 'Repair 5 hull after every fight.' },
  sextant: { name: 'Sextant', text: 'Card rewards show 4 cards, and the first is upgraded.' },
  tooth: { name: "Shark's Tooth", text: 'When you sink a foe, gain 1 energy and draw a card.' },
}

// A move can hit, guard, add fury, crack or soak you, put hazards in your discard pile, heal or steal.
// A foe walks through its cycle in order, so what it does can be learned.
export const FOES = {
  raider: { name: 'Raiders', art: 'raider', hp: 34, sea: 0, text: 'Shout, then hit harder.',
    moves: { row: { name: 'Oar swing', hit: 8 }, grab: { name: 'Grab', hit: 6, steal: 6 }, shout: { name: 'War shout', fury: 2, guard: 4 } }, cycle: ['row', 'grab', 'shout'] },
  crab: { name: 'Reef Crab', art: 'crab', hp: 36, sea: 0, text: 'Hides in its shell every other turn.',
    moves: { shell: { name: 'Into the shell', guard: 9 }, pinch: { name: 'Big claw', hit: 12 } }, cycle: ['pinch', 'shell'] },
  gulls: { name: 'Gulls', art: 'gulls', hp: 15, sea: 0, text: 'Weak alone. They seldom come alone.',
    moves: { peck: { name: 'Peck', hit: 2, times: 2 }, dive: { name: 'Dive', hit: 6 }, mess: { name: 'Mess on deck', soak: 1 } }, cycle: ['peck', 'dive', 'mess'] },
  jelly: { name: 'Lantern Jelly', art: 'jelly', hp: 29, sea: 0, barbs: 2, text: 'Every hit on it stings you for 2. A few big hits hurt less than many small ones.',
    moves: { sting: { name: 'Sting', hit: 7 }, lash: { name: 'Long arms', hit: 4, crack: 2 } }, cycle: ['sting', 'lash'] },
  shark: { name: 'Shark', art: 'shark', hp: 52, sea: 1, blood: 2, text: 'Gains 2 Fury each time it hurts your hull. Guard keeps it calm.',
    moves: { bite: { name: 'Bite', hit: 10 }, thrash: { name: 'Thrash', hit: 5, times: 2 }, circle: { name: 'Circle', guard: 9 } }, cycle: ['bite', 'thrash', 'circle'] },
  turtle: { name: 'Stone Turtle', art: 'turtle', hp: 50, sea: 1, keeps: true, text: 'Its Guard never goes away, so do not wait too long.',
    moves: { shell: { name: 'Thick shell', guard: 11 }, snap: { name: 'Snap', hit: 9, guard: 5 }, slam: { name: 'Slam', hit: 17 } }, cycle: ['shell', 'snap', 'slam'] },
  ghost: { name: 'Drowned Captain', art: 'ghost', hp: 44, sea: 1, fades: true, text: 'Fades every other turn. While faded, cards do half damage to it. Lightning does not care.',
    moves: { wail: { name: 'Wail', hit: 7, soak: 1 }, weeds: { name: 'Weeds on deck', hazard: 'weed', count: 2, guard: 6 }, lamp: { name: 'Cold lamp', hit: 14 } }, cycle: ['wail', 'weeds', 'lamp'] },
  sloop: { name: 'Black Sloop', art: 'sloop', hp: 58, sea: 1, text: 'Loads its guns, then fires three times.',
    moves: { load: { name: 'Load the guns', guard: 10, fury: 1 }, fire: { name: 'Three guns', hit: 5, times: 3 }, hole: { name: 'Hole below', hit: 7, hazard: 'leak', count: 1 } }, cycle: ['hole', 'load', 'fire'] },

  // Hard fights. Each keeps its trick and adds one.
  chief: { name: 'Raider Chief', art: 'raider', hp: 60, sea: 0, hard: true, text: 'Shouts, then hits twice. Every shout makes both hits harder.',
    moves: { shout: { name: 'War shout', fury: 2, guard: 6 }, twin: { name: 'Two oars', hit: 5, times: 2 }, row: { name: 'Heavy oar', hit: 13 } }, cycle: ['twin', 'shout', 'row', 'twin'] },
  king: { name: 'King Crab', art: 'crab', hp: 58, sea: 0, hard: true, barbs: 2, text: 'Its spikes sting you for 2 on every hit.',
    moves: { shell: { name: 'Into the shell', guard: 10, fury: 1 }, pinch: { name: 'Huge claw', hit: 13 }, snap: { name: 'Two claws', hit: 5, times: 2 } }, cycle: ['snap', 'shell', 'pinch'] },
  red: { name: 'Red Shark', art: 'shark', hp: 72, sea: 1, hard: true, blood: 2, text: 'Gains 2 Fury each time it hurts your hull.',
    moves: { bite: { name: 'Bite', hit: 12 }, thrash: { name: 'Thrash', hit: 4, times: 3 }, circle: { name: 'Circle', guard: 14, heal: 6 } }, cycle: ['bite', 'circle', 'thrash'] },
  old: { name: 'Island Turtle', art: 'turtle', hp: 66, sea: 1, hard: true, keeps: true, text: 'Its Guard never goes away. The slam comes every third turn.',
    moves: { shell: { name: 'Stone shell', guard: 12, crack: 1 }, snap: { name: 'Snap', hit: 10, guard: 6 }, slam: { name: 'Island slam', hit: 19 } }, cycle: ['snap', 'shell', 'slam'] },
  admiral: { name: 'Drowned Admiral', art: 'ghost', hp: 92, sea: 2, hard: true, fades: true, text: 'Fades every other turn. While faded, cards do half damage to it. Lightning does not care.',
    moves: { wail: { name: 'Wail', hit: 13, soak: 2 }, weeds: { name: 'Weeds on deck', hazard: 'weed', count: 3, fury: 2 }, lamp: { name: 'Cold lamp', hit: 24 } }, cycle: ['wail', 'weeds', 'lamp'] },
  flagship: { name: 'Black Flagship', art: 'sloop', hp: 98, sea: 2, hard: true, text: 'Loads its guns, then fires four times.',
    moves: { load: { name: 'Load the guns', guard: 14, fury: 2 }, fire: { name: 'Four guns', hit: 5, times: 4 }, hole: { name: 'Hole below', hit: 14, hazard: 'leak', count: 2 } }, cycle: ['hole', 'load', 'fire'] },

  // Bosses. Below half health they change their cycle.
  warship: { name: 'The Bone Warship', art: 'warship', hp: 104, sea: 0, boss: true, text: 'Loads, fires, then rams. Below half health it stops loading.',
    moves: { load: { name: 'Run out the guns', guard: 10, fury: 1 }, fire: { name: 'Broadside', hit: 4, times: 3 }, ram: { name: 'Bone ram', hit: 14 }, hole: { name: 'Hole below', hit: 6, hazard: 'leak', count: 1 } }, cycle: ['hole', 'load', 'fire', 'ram'], rage: ['fire', 'hole', 'ram'] },
  siren: { name: 'The Reef Siren', art: 'siren', hp: 122, sea: 1, boss: true, text: 'Her song weakens you. Below half health she calls a jelly out of the deep.',
    moves: { song: { name: 'Slow song', soak: 2, crack: 2, guard: 12 }, strings: { name: 'Sharp strings', hit: 4, times: 4 }, weeds: { name: 'Tangle', hit: 9, hazard: 'weed', count: 2 }, note: { name: 'High note', hit: 17 }, call: { name: 'Call the deep', call: 'jelly', count: 1, fury: 1 } }, cycle: ['weeds', 'song', 'strings', 'note'], rage: ['call', 'strings', 'weeds', 'note'] },
  kraken: { name: 'The Kraken', art: 'kraken', hp: 155, sea: 2, boss: true, held: true, text: 'Takes half damage while an arm is up. Lost arms grow back after 4 turns.',
    moves: { ink: { name: 'Ink', soak: 2, guard: 12 }, crush: { name: 'Crush', hit: 20 }, roar: { name: 'Roar', fury: 1, hit: 9 }, whirl: { name: 'Drag down', hit: 6, times: 3 } }, cycle: ['ink', 'crush', 'roar', 'whirl'], rage: ['crush', 'roar', 'whirl'] },
  arm: { name: 'Kraken Arm', art: 'arm', hp: 26, sea: 2, text: 'Sink it to get at the head.',
    moves: { slap: { name: 'Slap', hit: 7 }, grip: { name: 'Grip', hit: 4, hazard: 'grip', count: 1 }, rest: { name: 'Coil up', guard: 8 } }, cycle: ['slap', 'grip', 'rest'] },
}

export const SEAS = [
  { name: 'The Grey Coast', art: 'coast', boss: ['warship'], easy: [['raider'], ['crab'], ['gulls', 'gulls'], ['jelly']], fights: [['raider', 'gulls'], ['crab', 'gulls'], ['gulls', 'gulls', 'gulls'], ['jelly', 'gulls']], hard: [['chief'], ['king']] },
  { name: 'The Broken Reefs', art: 'reefs', boss: ['siren'], easy: [['shark'], ['turtle'], ['jelly', 'gulls'], ['crab', 'gulls'], ['raider', 'gulls']], fights: [['ghost'], ['sloop'], ['shark', 'gulls'], ['turtle', 'gulls'], ['ghost', 'gulls'], ['raider', 'raider'], ['jelly', 'jelly']], hard: [['red'], ['old']] },
  { name: 'The Black Storm', art: 'storm', boss: ['arm', 'kraken', 'arm'], easy: [['ghost', 'gulls'], ['sloop'], ['shark', 'gulls'], ['raider', 'crab'], ['jelly', 'jelly', 'gulls']], fights: [['sloop', 'gulls'], ['ghost', 'shark'], ['turtle', 'sloop'], ['ghost', 'jelly'], ['shark', 'jelly'], ['sloop', 'raider']], hard: [['admiral'], ['flagship']] },
]
// A foe met in a later sea than its own is bigger there.
export const GROWTH = { hp: 1.2, hit: 1.15 }

export const STOPS = {
  fight: { name: 'Fight', text: 'Coins and a new card.' },
  hard: { name: 'Hard fight', text: 'A tougher foe. Pays a relic, more coins and a better card.' },
  camp: { name: 'Camp', text: 'Repair the ship or upgrade a card.' },
  port: { name: 'Port', text: 'Buy cards, relics and repairs. Remove a card.' },
  event: { name: 'Unknown', text: 'Something out there. You will have a choice.' },
  chest: { name: 'Treasure', text: 'Pick one of two relics.' },
  boss: { name: 'Boss', text: 'The ruler of this sea.' },
}

// What a choice costs and gives. pick: the player also picks a card from the deck.
// luck: a second outcome with that chance in percent, always printed on the button.
export const EVENTS = {
  crates: { name: 'Drifting crates', art: 'cbarrel', text: 'Crates knock against the hull. One of them ticks.', choices: [
    { label: 'Take the quiet ones', gain: { coins: 35 } }, { label: 'Open the ticking one', cost: { hull: 9 }, gain: { relic: 1 } }] },
  tower: { name: 'The dark lighthouse', art: 'cbeam', text: 'The lamp is out and the stairs are half gone.', choices: [
    { label: 'Climb and light it', cost: { hull: 6 }, pick: 'upgrade' }, { label: 'Take the lamp oil', gain: { coins: 25 } }] },
  pier: { name: 'A cat on the pier', art: 'ccat', text: 'It looks at your ship as if it owns it.', choices: [
    { label: 'Buy it a fish', cost: { coins: 35 }, gain: { card: 'cat' } }, { label: 'Let it nap on deck tonight', gain: { hull: 8 } }] },
  trader: { name: 'The night trader', art: 'clantern', text: 'A boat without a flag. The man in it asks no questions.', choices: [
    { label: 'Buy what is under the cloth', cost: { coins: 70 }, gain: { relic: 1 } }, { label: 'Sell him a card', pick: 'remove', gain: { coins: 20 } }, { label: 'Sail on' }] },
  wreck: { name: 'A wreck on the rocks', art: 'cchest', text: 'The hold is under water. Something shines in it.', choices: [
    { label: 'Dive for it', luck: 60, gain: { relic: 1 }, worse: { hull: 12 } }, { label: 'Take the planks', gain: { hull: 14 } }] },
  song: { name: 'A song in the fog', art: 'charp', text: 'The crew wants to steer towards it. All of them.', choices: [
    { label: 'Follow the song', gain: { max: 10, card: 'mast' } }, { label: 'Tie them to the mast', cost: { hull: 5 }, pick: 'remove' }] },
  game: { name: 'Dice on a barrel', art: 'cdice', text: 'An old sailor shakes a cup and grins.', choices: [
    { label: 'Play', cost: { coins: 30 }, luck: 50, gain: { coins: 80 } }, { label: 'Swap stories', gain: { coins: 8 } }] },
  teachers: { name: 'Three old sailors', art: 'cwheel', text: 'Each has one thing to teach, and time for one lesson.', choices: [
    { label: 'The gunner', offer: 'powder' }, { label: 'The storm caller', offer: 'storm' }, { label: 'The shipwright', offer: 'guard' }, { label: 'The deckhand', offer: 'quick' }] },
  calm: { name: 'Dead calm', art: 'csail', text: 'No wind. The sea is flat as a plate.', choices: [
    { label: 'Mend sails and wait', gain: { hull: 16 } }, { label: 'Drill the crew', pick: 'upgrade' }] },
  tax: { name: 'The toll boat', art: 'ccompass', text: 'Two officers and a very small cannon.', choices: [
    { label: 'Pay the toll', cost: { coins: 25 }, gain: { hull: 10 } }, { label: 'Outrun them', cost: { hull: 7 }, gain: { coins: 30 } }, { label: 'Talk until they get bored' }] },
}

// Each level keeps the rules of the ones before it. Winning one opens the next.
export const LEVELS = [
  { name: 'Fair wind', text: 'The voyage as it was meant.', hp: 1, hit: 1 },
  { name: 'Rough water', text: 'Foes have a tenth more health.', hp: 1.1, hit: 1 },
  { name: 'Gale', text: 'Foes also hit a tenth harder.', hp: 1.1, hit: 1.1 },
  { name: 'Black night', text: 'You also start with a Cracked Mast in your deck, and camps repair less.', hp: 1.1, hit: 1.1, mast: true, camp: 0.2 },
]
export const PRICES = { card: [0, 45, 70, 110], relic: 140, remove: 60, removeStep: 25, repair: 30, repairHull: 12 }
