// Ten hand-made battlefields. The top of a map is the far end of the pass.
// `land` is the ground:  . open   , rough (2 steps)   ^ high ground   ! fire   = road   E exit
// `on` is what stands there:  1-5 heroes
//   b boulder  c crates  w low wall  p pine  a stone arch
//   R raider  X crossbow  B brute  S shaman  W wolf  D shieldman  G golem  L warlord
//   F signal fire  M war wagon  O fortress gate  K our cart  T our shrine
// `hold` lists foes that keep their post until a hero is within their reach or hurts them.
// `waves` bring more foes: [round, kind, x, y]. `extra` ones come only on Hard.
// The goal must be met by the end of round `limit`. Winning by round `par` earns a medal.

export const LEGEND = {
  b: 'boulder', c: 'crates', w: 'wall', p: 'pine', a: 'arch',
  R: 'raider', X: 'crossbow', B: 'brute', S: 'shaman', W: 'wolf', D: 'shield', G: 'golem', L: 'warlord',
  F: 'fire', M: 'wagon', O: 'door', K: 'cart', T: 'shrine',
}

export const MAPS = {
  'low-road': {
    name: 'The Low Road', ground: 'grass', goal: 'rout', limit: 14, par: 6, squad: 3, joins: ['healer'],
    story: 'The Warlord holds Stone Pass, and the valley goes hungry behind him. Aldric has three swords and one road up.',
    after: 'A healer hiding at the roadside asks to come along. Her name is Mira.',
    hold: 'X',
    land: ['.......', '..^....', '.......', '....,..', '....,,.', '.......', '.......', '.......'],
    on: ['p..X..p', '....c..', '.......', 'bR...R.', '..c..b.', '.b.....', '...c.b.', '.1.2.3.'],
    extra: [[2, 'raider', 3, 0]],
  },
  'supply-cart': {
    name: 'The Supply Cart', ground: 'grass', goal: 'escort', limit: 12, par: 7, squad: 4, joins: ['mage'],
    story: 'One cart of food made it out of the farms. It will not make it up the hill alone.',
    after: 'An old man climbs down from the cart. Orrin was a court mage once, and he still remembers how.',
    hold: 'X',
    land: ['....E..', '....=..', '.^..=..', '..===..', '..=....', '..=..^.', '..===..', '....=..', '....=..', '....=..'],
    on: ['p.....p', '.X.c...', '......b', '.b...R.', 'c...b..', '...w...', '.b....c', '..1..2.', 'b..3...', '...4K.p'],
    waves: [[2, 'raider', 0, 3], [3, 'wolf', 6, 4], [4, 'wolf', 0, 5], [5, 'raider', 6, 1]],
    extra: [[4, 'raider', 6, 5]],
  },
  'pine-wood': {
    name: 'Wolf Wood', ground: 'snow', goal: 'rout', limit: 14, par: 6, squad: 4, joins: ['scout'],
    hint: 'Wolves and a shaman. Little cover. Finn the scout is lost in there.',
    story: 'The short way goes through the wood. Something in there has learned to hunt in packs.',
    after: 'Finn drops out of a tree. He has been up there for two days and would like to leave.',
    hold: 'S',
    land: ['.......', '.....^.', '.......', '..,,...', '..,,...', '.......', '.^.....', '.......', '.......'],
    on: ['p..S..p', '.W...W.', 'p..p..R', '.......', 'b....p.', '..p....', '.....b.', 'p.1.2.p', '..3.4..'],
    waves: [[3, 'wolf', 0, 5], [3, 'wolf', 6, 5]],
    extra: [[2, 'wolf', 3, 0], [4, 'raider', 3, 0]],
  },
  'old-watch': {
    name: 'The Old Watch', ground: 'stone', goal: 'break', limit: 8, par: 6, squad: 4, joins: ['engineer'],
    hint: 'Crossbows behind walls, and little time. Dorrik the engineer is held there.',
    story: 'Two signal fires burn on the old watch. If they still burn after round 8, the whole pass will know.',
    after: 'Dorrik walks out of the cellar with his tools on his back. He asks who is in charge of the walls.',
    hold: 'XD',
    land: ['.......', '.^...^.', '.......', '.......', '...,...', '..,,...', '.......', '.......', '.......'],
    on: ['F..a..F', 'X.....X', 'w.ww..w', '...D...', '.R...c.', 'c.....b', '...b...', 'b.1.2.c', '..3.4..'],
    waves: [[4, 'raider', 3, 1]],
    extra: [[2, 'shield', 3, 1], [5, 'raider', 0, 4]],
  },
  shrine: {
    name: 'The Cold Shrine', ground: 'snow', goal: 'hold', limit: 7, par: 7, squad: 4, joins: ['scout', 'engineer'],
    story: 'The shrine keeps the pass from freezing shut. The Warlord wants it broken. Hold until the storm turns them back.',
    after: 'The storm closes behind them. A stranger who watched the fight comes down to the fire and stays.',
    land: ['........', '..,,....', '........', '.^....^.', '........', '........', '........', '....,,..'],
    on: ['p..R...p', '.....R..', '........', '..b..w..', '.w.T..b.', '..1..2..', 'b..3...p', 'p...4..b'],
    waves: [[2, 'wolf', 0, 2], [2, 'wolf', 7, 2], [3, 'brute', 3, 0], [4, 'crossbow', 7, 3], [4, 'raider', 0, 5], [5, 'wolf', 7, 5], [5, 'raider', 4, 0], [6, 'raider', 0, 3], [6, 'shaman', 4, 0]],
    extra: [[4, 'raider', 7, 1]],
  },
  'snow-stair': {
    name: 'The Snow Stair', ground: 'snow', goal: 'reach', need: 3, limit: 13, par: 9, squad: 5, joins: ['spear'],
    story: 'Horns behind, stairs ahead. There is no time to win this one. Get three heroes to the top.',
    after: 'Tamsin held the stair alone for a night. She lowers her spear when she sees the blue cloaks.',
    hold: 'XDB',
    land: ['.EEEEE.', '.......', '.^...^.', '.......', '..,.,..', '..,.,..', '.......', '.......', '.......', '.......'],
    on: ['p.....p', '..D..R.', '.X...X.', 'pwbww.p', '...D...', 'p..B..p', 'p.wwbwp', '...c...', '.1.2.3.', 'p.4.5.p'],
    waves: [[2, 'wolf', 3, 9], [4, 'wolf', 1, 9], [4, 'raider', 5, 9], [6, 'raider', 1, 9], [6, 'wolf', 5, 9], [8, 'raider', 3, 9]],
    extra: [[3, 'raider', 3, 9]],
  },
  quarry: {
    name: 'The Quarry', ground: 'stone', goal: 'break', limit: 11, par: 8, squad: 5, joins: [],
    hint: 'A golem and three war wagons. Slow foes that hit very hard.',
    story: 'The Warlord builds his war wagons in the old quarry. Wreck all three. Mind the thing that carries the stone.',
    after: 'The wagons burn for a long time. Nobody will roll them into the valley now.',
    hold: 'XDB',
    land: ['........', '.^....^.', '........', '...,,...', '........', '..,.....', '........', '........', '........'],
    on: ['M..aa..M', '...X....', 'w......w', '.b.G..c.', '....D...', 'c..b....', 'M...B.b.', 'b.1.2.3w', '..4..5..'],
    waves: [[3, 'raider', 7, 3], [5, 'raider', 0, 3], [6, 'crossbow', 4, 2]],
    extra: [[2, 'raider', 0, 4], [4, 'shield', 7, 4]],
  },
  'ash-field': {
    name: 'The Ash Field', ground: 'lava', goal: 'rout', limit: 14, par: 7, squad: 5, joins: [],
    hint: 'Shamans among burning cracks. Good ground for a shove.',
    story: 'The mountain is awake here, and the shamans like it that way. Keep out of the fire. They may not be so lucky.',
    after: 'The ash settles. From here you can see the lights of the fortress.',
    hold: 'SD',
    land: ['........', '..!...^.', '..!.....', '.....!..', '^....!..', '...!....', '........', '........', '........'],
    on: ['b..S..Sb', '....D...', '........', '.R.b..R.', '......b.', '.b......', '....c..b', 'b.1.2.3.', '..4..5..'],
    waves: [[3, 'brute', 4, 0], [4, 'raider', 0, 2], [4, 'raider', 7, 2]],
    extra: [[2, 'shield', 4, 0], [5, 'raider', 4, 0]],
  },
  'outer-gate': {
    name: 'The Outer Gate', ground: 'stone', goal: 'break', limit: 12, par: 8, squad: 5, joins: [],
    story: 'One gate left. They will keep coming out of the side doors until it falls, so do not wait for them to stop.',
    after: 'The gate comes down in one piece. Behind it the yard is empty, except for him.',
    hold: 'XD',
    land: ['.......', '^.....^', '.......', '.......', '...,...', '.......', '..,.,..', '.......', '.......', '.......'],
    on: ['a..O..a', 'X.....X', '.wD.Dw.', '.......', '.b...b.', '...c...', 'w.....w', '.c...b.', '.1.2.3.', '..4.5..'],
    waves: [[2, 'raider', 1, 0], [3, 'raider', 5, 0], [5, 'brute', 1, 0], [7, 'shaman', 5, 0], [9, 'raider', 1, 0]],
    extra: [[3, 'crossbow', 1, 0], [4, 'raider', 5, 0]],
  },
  warlord: {
    name: 'The Warlord', ground: 'lava', goal: 'slay', limit: 16, par: 10, squad: 5, joins: [],
    story: 'He waits at the heart of the fortress with his sword in the ground. Two fires burn beside him, and he draws his strength from them.',
    after: 'The Warlord falls, and the fires go out one by one. In the morning the first carts come up the pass.',
    hold: 'XG',
    land: ['........', '..^..^..', '........', '!......!', '!......!', '........', '...!!...', '........', '........', '........'],
    on: ['a..L...a', 'F......F', '.Xw..wX.', '...D....', '...b..S.', '.c....c.', '........', 'w..bw..w', '.1.2.3..', '..4..5..'],
    waves: [[4, 'raider', 7, 2], [7, 'shield', 0, 2], [10, 'raider', 7, 2]],
    extra: [[3, 'raider', 0, 2]],
  },
}

// Eight battles. Where a stage has two maps, the player picks the way.
export const STAGES = [['low-road'], ['supply-cart'], ['pine-wood', 'old-watch'], ['shrine'], ['snow-stair'], ['quarry', 'ash-field'], ['outer-gate'], ['warlord']]

export const goalText = map => ({
  rout: 'Beat every foe.',
  escort: 'Bring the cart to the end of the road.',
  hold: 'Keep the shrine standing for ' + map.limit + ' rounds.',
  reach: 'Get ' + map.need + ' heroes to the arrows.',
  break: map.on.join('').includes('O') ? 'Break down the fortress gate.' : map.on.join('').includes('F') ? 'Put out both signal fires.' : 'Wreck all three war wagons.',
  slay: 'Defeat the Warlord.',
})[map.goal]
