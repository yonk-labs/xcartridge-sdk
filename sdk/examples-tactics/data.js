// Every number a designer would want to change: heroes, skills, perks, foes, difficulty and the camp shop.

// cd: rounds until it can be used again. at: what you point it at.
// attack: counts as the one attack a hero gets each turn. free: costs no action.
export const SKILLS = {
  strike: { name: 'Attack', cd: 0, at: 'foe', attack: true, text: 'A plain attack.' },
  brace: { name: 'Brace', cd: 0, at: 'self', text: 'Foes have 20% less chance to hit this hero until your next turn.' },
  rally: { name: 'Rally', cd: 3, at: 'ally', range: 4, text: 'Another hero gets one more action and may attack again.' },
  cry: { name: 'War Cry', cd: 3, at: 'self', area: 2, text: 'Heroes within 2 tiles get +15% to hit and +1 damage this turn.' },
  shove: { name: 'Shove', cd: 2, at: 'foe', range: 1, attack: true, damage: 2, push: 2, text: '2 damage and push 2 tiles. Hitting something hurts 2 more. Fire hurts 4.' },
  bulwark: { name: 'Bulwark', cd: 3, at: 'self', area: 1, text: 'This hero and heroes next to it take 2 less damage per hit until your next turn.' },
  watch: { name: 'Watch', cd: 2, at: 'self', text: 'Shoot the first foe that moves in range and in sight on their turn. You can attack and then watch.' },
  pin: { name: 'Pin Shot', cd: 2, at: 'foe', attack: true, damage: 2, text: '2 damage. The foe cannot move on its next turn.' },
  blast: { name: 'Blast', cd: 4, at: 'cell', range: 5, attack: true, damage: 4, area: 1, text: '4 damage to a tile and the 4 next to it. Never misses. Hurts heroes too.' },
  frost: { name: 'Frost', cd: 3, at: 'foe', range: 5, attack: true, damage: 2, text: '2 damage. The foe cannot attack on its next turn.' },
  dash: { name: 'Dash', cd: 3, at: 'self', free: true, text: 'Get one more action this turn. Costs no action.' },
  heal: { name: 'Heal', cd: 2, at: 'ally', range: 3, self: true, text: 'Restore 5 health to a hero within 3 tiles.' },
  ward: { name: 'Ward', cd: 3, at: 'ally', range: 3, self: true, text: 'The next hit on that hero does nothing.' },
  build: { name: 'Build', cd: 2, at: 'empty', range: 1, text: 'Put crates on a tile next to you. They stop movement and give cover.' },
  trap: { name: 'Trap', cd: 2, at: 'empty', range: 2, text: 'Hide a trap within 2 tiles. A foe that steps there takes 4 and stops.' },
  skewer: { name: 'Skewer', cd: 2, at: 'line', range: 2, attack: true, damage: 5, text: '5 damage to every foe in a line of 2 tiles.' },
}

// Two perks to choose from at each of two promotions. add: plain number changes. skill: a new skill.
export const PERKS = {
  cry: { name: 'War Cry', skill: 'cry' },
  inspire: { name: 'Inspire', text: 'Rally also gives +20% to hit and +1 damage.' },
  veteran: { name: 'Old Soldier', add: { hp: 5 }, text: '+5 health.' },
  finish: { name: 'Finish It', text: '+2 damage against a foe that is already hurt.' },
  bulwark: { name: 'Bulwark', skill: 'bulwark' },
  plate: { name: 'Iron Plate', add: { hp: 5 }, text: '+5 health.' },
  heavy: { name: 'Heavy Shove', text: 'Shove does 3 more damage.' },
  riposte: { name: 'Riposte', text: 'Hits back when a foe attacks from the next tile.' },
  pin: { name: 'Pin Shot', skill: 'pin' },
  longbow: { name: 'Long Bow', add: { range: 1, aim: 10 }, text: '+1 range and +10% to hit.' },
  twin: { name: 'Two Arrows', text: 'Watch shoots twice.' },
  broadhead: { name: 'Broadheads', add: { damage: 1 }, text: '+1 damage.' },
  frost: { name: 'Frost', skill: 'frost' },
  focus: { name: 'Focus', text: 'Blast is ready one round sooner.' },
  bigblast: { name: 'Bigger Blast', text: 'Blast does 1 more damage.' },
  safe: { name: 'Safe Hands', text: 'Blast no longer hurts heroes.' },
  backstab: { name: 'Backstab', text: '+2 damage when another hero stands next to the foe.' },
  knives: { name: 'Throwing Knives', add: { range: 2 }, text: 'Attack from up to 3 tiles away.' },
  slippery: { name: 'Slippery', text: 'Foes have 15% less chance to hit.' },
  fleet: { name: 'Fleet', add: { move: 1, hp: 2 }, text: '+1 move and +2 health.' },
  lantern: { name: 'Bright Lantern', text: 'Heal restores 2 more and reaches 2 tiles further.' },
  ward: { name: 'Ward', skill: 'ward' },
  circle: { name: 'Healing Circle', text: 'Heal also restores 3 to heroes next to the target.' },
  glare: { name: 'Glare', add: { damage: 2 }, text: '+2 damage.' },
  trap: { name: 'Trap', skill: 'trap' },
  quick: { name: 'Quick Hands', text: 'Build costs no action.' },
  bolt: { name: 'Heavy Bolts', add: { damage: 1, aim: 10 }, text: '+1 damage and +10% to hit.' },
  apron: { name: 'Thick Apron', add: { hp: 5 }, text: '+5 health.' },
  set: { name: 'Set Spear', text: 'Strikes the first foe that steps within reach on their turn.' },
  haft: { name: 'Long Haft', text: 'Skewer reaches 3 tiles.' },
  drive: { name: 'Drive Back', text: 'Attacks push the foe 1 tile.' },
  point: { name: 'Sharp Point', add: { damage: 1 }, text: '+1 damage.' },
}

export const CLASSES = {
  captain: { name: 'Aldric', job: 'Captain', hp: 12, move: 4, range: 1, damage: 4, aim: 90, skill: 'rally', perks: [['cry', 'inspire'], ['veteran', 'finish']], text: 'Fights up close and lets another hero act again.' },
  guard: { name: 'Brann', job: 'Guard', hp: 15, move: 3, range: 1, damage: 3, aim: 90, skill: 'shove', perks: [['bulwark', 'plate'], ['heavy', 'riposte']], text: 'Takes hits for the rest and pushes foes where you want them.' },
  archer: { name: 'Sella', job: 'Archer', hp: 9, move: 4, range: 6, damage: 3, aim: 80, skill: 'watch', perks: [['pin', 'longbow'], ['twin', 'broadhead']], text: 'Shoots far and can keep watch on the foes\' turn.' },
  healer: { name: 'Mira', job: 'Healer', hp: 9, move: 4, range: 4, damage: 2, aim: 85, magic: true, skill: 'heal', perks: [['lantern', 'ward'], ['circle', 'glare']], text: 'Restores health. Her light ignores cover.' },
  mage: { name: 'Orrin', job: 'Mage', hp: 8, move: 3, range: 5, damage: 3, aim: 85, magic: true, skill: 'blast', perks: [['frost', 'focus'], ['bigblast', 'safe']], text: 'Magic ignores cover. His blast hits groups.' },
  scout: { name: 'Finn', job: 'Scout', hp: 10, move: 5, range: 1, damage: 4, aim: 95, skill: 'dash', perks: [['backstab', 'knives'], ['slippery', 'fleet']], text: 'Fast. Gets behind cover and out again.' },
  engineer: { name: 'Dorrik', job: 'Engineer', hp: 11, move: 3, range: 5, damage: 3, aim: 75, skill: 'build', perks: [['trap', 'quick'], ['bolt', 'apron']], text: 'Makes cover where there is none.' },
  spear: { name: 'Tamsin', job: 'Spear', hp: 12, move: 4, range: 2, damage: 4, aim: 90, reach: true, skill: 'skewer', perks: [['set', 'haft'], ['drive', 'point']], text: 'Strikes 2 tiles away, past cover and past friends.' },
}
export const RANKS = ['Recruit', 'Veteran', 'Champion']
export const XP = { battle: 30, kill: 10, bench: 15, ranks: [40, 130] }

// text is what the player reads when they tap a foe, so keep it true.
export const FOES = {
  raider: { name: 'Raider', hp: 7, move: 4, range: 1, damage: 3, aim: 80, text: 'Runs at the nearest hero.' },
  crossbow: { name: 'Crossbow', hp: 6, move: 3, range: 5, damage: 3, aim: 75, text: 'Stays behind cover. With nobody to shoot, it keeps watch and shoots the first hero that moves in sight.' },
  brute: { name: 'Brute', hp: 13, move: 3, range: 1, damage: 5, aim: 70, text: 'Slow and strong. Smashes crates and low walls next to it.' },
  shaman: { name: 'Shaman', hp: 7, move: 3, range: 4, damage: 2, aim: 80, magic: true, text: 'Acts first and gives another foe +2 damage. Its magic ignores cover.' },
  wolf: { name: 'Wolf', hp: 5, move: 6, range: 1, damage: 2, aim: 80, text: 'Hunts the hero with the least health. +1 damage when another wolf is next to its prey.' },
  shield: { name: 'Shieldman', hp: 10, move: 3, range: 1, damage: 3, aim: 80, text: 'The first hit on it each round does half damage. Hit it twice.' },
  golem: { name: 'Golem', hp: 18, move: 2, range: 2, damage: 6, aim: 100, text: 'Marks the ground, then smashes it a turn later. Step off the marked tiles.' },
  warlord: { name: 'The Warlord', hp: 36, move: 4, range: 1, damage: 5, aim: 85, text: 'Strikes one turn and calls fire on marked tiles the next. At half health he does both and calls for help. While a signal fire burns he takes half damage. Frost and Pin Shot cannot stop him.' },
  // Things do not act. They are targets, or something to protect.
  fire: { name: 'Signal fire', hp: 8, thing: true, art: 'brazier', text: 'Put it out.' },
  wagon: { name: 'War wagon', hp: 10, thing: true, art: 'cart', text: 'Wreck it.' },
  door: { name: 'Fortress gate', hp: 24, thing: true, art: 'gate', text: 'Break it down. Attacks on it never miss.' },
  cart: { name: 'Supply cart', hp: 22, thing: true, ours: true, art: 'cart', text: 'Rolls 2 tiles along the road when you end a turn with a hero within 2 tiles. Foes in the way stop it.' },
  shrine: { name: 'Shrine', hp: 32, thing: true, ours: true, art: 'shrine', text: 'Keep it standing.' },
}

export const LEVELS = {
  easy: { name: 'Easy', aim: -10, damage: -1, hp: -1, banners: 3, text: 'Foes hit softer and miss more. Three second chances.' },
  normal: { name: 'Normal', aim: 0, damage: 0, hp: 0, banners: 2, text: 'Heroes who fall come back hurt. Two second chances.' },
  hard: { name: 'Hard', aim: 5, damage: 0, hp: 0, banners: 1, extra: true, forever: true, text: 'More foes. A hero who falls is gone for good. One second chance.' },
}

// Added to every foe, by battle number.
export const TOUGHER = { hp: [0, 0, 1, 1, 1, 2, 2, 3], damage: [0, 0, 0, 0, 0, 0, 1, 1] }

export const SHOP = {
  bandage: { name: 'Bandage', cost: 1, who: true, text: 'Heal one hero fully.' },
  drill: { name: 'Drill', cost: 2, who: true, text: 'One hero gets 40 experience.' },
  meal: { name: 'Hot meal', cost: 2, text: 'Every hero has +2 health in the next battle.' },
  whet: { name: 'Whetstones', cost: 2, text: 'Each hero\'s first hit in the next battle does +2 damage.' },
  banner: { name: 'Second chance', cost: 5, text: 'Lose a battle and you can try it again.' },
}
export const PAY = { win: 3, clean: 1, quick: 1 }

// Props. Tall ones block sight. Low ones only give cover. Brutes can smash some.
export const PROPS = {
  boulder: { cover: 20 }, crates: { cover: 20, weak: true }, wall: { cover: 20, weak: true },
  pine: { cover: 40, tall: true }, arch: { cover: 40, tall: true, art: 'gate' },
}
