// Every number a player can meet. Distances are in tiles, times in seconds, health and damage in points.

// Each tower has four levels: 0, then 1, then a choice between 2 and 3.
//   damage: per hit    every: seconds between hits    range: how far it reaches
//   air: hits flyers   fire: armour does not help     blast: size of the splash
export const TOWERS = {
  bow: {
    name: 'Bow', job: 'Quick arrows at one foe. Hits flyers.', weak: 'Weak on armour',
    levels: [
      { name: 'Bow', cost: 60, damage: 11, every: 0.6, range: 2.4, air: true },
      { name: 'Bow, level 2', cost: 50, damage: 17, every: 0.55, range: 2.6, air: true },
      { name: 'Great Bow', cost: 130, damage: 85, every: 1.9, range: 4.4, air: true, text: 'One huge bolt from very far. Breaks armour.' },
      { name: 'Twin Bows', cost: 120, damage: 17, every: 0.45, range: 2.7, air: true, arrows: 2, text: 'Two archers, two foes at a time.' },
    ],
  },
  pot: {
    name: 'Pot', job: 'Slow throws that splash a whole group.', weak: 'Cannot hit flyers',
    levels: [
      { name: 'Pot', cost: 80, damage: 24, every: 1.8, range: 2.3, blast: 0.8 },
      { name: 'Pot, level 2', cost: 70, damage: 40, every: 1.7, range: 2.4, blast: 0.9 },
      { name: 'Giant Pot', cost: 150, damage: 115, every: 2.4, range: 2.7, blast: 1.25, text: 'One enormous splash. Cracks shells and clears packs.' },
      { name: 'Three Pots', cost: 140, damage: 42, every: 1.6, range: 2.8, blast: 0.85, arrows: 3, text: 'Throws at three foes at once, along a whole line.' },
    ],
  },
  heron: {
    name: 'Heron', job: 'Cold breath slows a group.', weak: 'Hardly any damage',
    levels: [
      { name: 'Heron', cost: 70, damage: 3, every: 0.9, range: 2.3, air: true, breath: 0.8, slow: 0.4, lasts: 1.7 },
      { name: 'Heron, level 2', cost: 55, damage: 5, every: 0.8, range: 2.5, air: true, breath: 0.9, slow: 0.48, lasts: 2 },
      { name: 'Ice Heron', cost: 120, damage: 14, every: 1.1, range: 2.7, air: true, breath: 0.4, slow: 0.48, lasts: 2, freeze: 1.2, text: 'Freezes one foe solid. Frozen foes lose their armour.' },
      { name: 'Water Ring', cost: 120, damage: 3, every: 0.5, range: 2.6, air: true, slow: 0.6, lasts: 0.8, all: true, text: 'Slows every foe in the ring, all the time.' },
    ],
  },
  lamp: {
    name: 'Lamp', job: 'Burns all foes close by, armour or not.', weak: 'Very short reach',
    levels: [
      { name: 'Lamp', cost: 85, damage: 4, every: 0.5, range: 1.45, air: true, fire: true, all: true },
      { name: 'Lamp, level 2', cost: 75, damage: 7, every: 0.5, range: 1.6, air: true, fire: true, all: true },
      { name: 'White Beam', cost: 150, damage: 2.8, every: 0.1, range: 2.5, air: true, fire: true, beam: 5, text: 'Holds one foe and gets hotter, up to five times.' },
      { name: 'Many Lamps', cost: 130, damage: 9, every: 0.5, range: 1.7, air: true, fire: true, all: true, boost: 0.3, text: 'Other guards in its ring do 30% more damage.' },
    ],
  },
}
export const AIMS = { first: 'First', strongest: 'Strongest', nearest: 'Nearest' }
export const REFUND = 0.7

// armour is taken off every hit, but at least 1 damage gets through.
export const FOES = {
  beetle: { name: 'Beetle', many: 'Beetles', health: 44, speed: 0.85, coins: 5, size: 0.62, about: 'A plain pest that comes in packs.', beat: 'Any guard will do. Two are better.' },
  strider: { name: 'Strider', many: 'Striders', health: 34, speed: 1.6, coins: 5, size: 0.72, about: 'Thin and very fast.', beat: 'A heron slows it. Bows are quick enough.' },
  snail: { name: 'Snail', many: 'Snails', health: 120, speed: 0.55, coins: 11, armour: 12, cost: 2, size: 0.72, about: 'Its shell takes 12 damage off every hit.', beat: 'Lamps burn through the shell. So do big hits.' },
  moth: { name: 'Moth', many: 'Moths', health: 58, speed: 1, coins: 7, flies: true, size: 0.7, about: 'It flies, so pots miss it.', beat: 'Bows, herons and lamps reach it.' },
  toad: { name: 'Toad', many: 'Toads', health: 190, speed: 0.65, coins: 10, cost: 2, armour: 4, size: 0.85, bursts: 4, about: 'Thick skin takes 4 off every hit. It bursts into 4 tadpoles.', beat: 'Keep a pot or a lamp for what comes out.' },
  tadpole: { name: 'Tadpole', many: 'Tadpoles', health: 26, speed: 1.15, coins: 1, size: 0.44, about: 'Small and quick, never alone.', beat: 'Splash from pots, or a lamp.' },
  shaman: { name: 'Shaman', many: 'Shamans', health: 130, speed: 0.75, coins: 14, cost: 2, size: 0.82, heals: 0.12, about: 'Heals every pest around it.', beat: 'Set a tower to Strongest, or use a Great Bow.' },
  king: { name: 'The Eel King', many: 'The Eel King', health: 4200, speed: 0.42, coins: 100, armour: 8, cost: 20, size: 1.7, about: 'Calls helpers when hurt, then swims faster. If he gets in, the village is lost.', beat: 'Bring a White Beam, Great Bows and cold.' },
}
export const LIVES = 20
export const MODES = {
  normal: { name: 'Normal', health: 1 },
  hard: { name: 'Hard', health: 1.15 },
  stand: { name: 'Last Stand', health: 1.1 },
}
// Seconds between the last pest of a wave coming out and the next wave.
export const BREAK = 30
