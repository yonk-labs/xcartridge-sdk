// The numbers of the game: tools, drones, pickups and the three ways to play. Times are ticks, 60 a second.
// Distances are map cells. sdk/fps explains every field.

export const TOOLS = {
  bolt: { name: 'Bolt pistol', note: 'Steady. Never runs out, but must reload.', damage: 10, wait: 15, spread: 0.008, kick: 0.022, clip: 12, reload: 88 },
  arc: { name: 'Arc coil', note: 'Strong up close, weak far away.', damage: 7, wait: 44, pellets: 8, spread: 0.17, range: 5, ammo: 'cells' },
  flare: { name: 'Flare launcher', note: 'It bursts, and the burst hurts you too.', damage: 55, wait: 62, speed: 0.17, splash: 1.5, ammo: 'flares' },
}
export const TOOL_LIST = Object.keys(TOOLS)

export const DRONES = {
  mite: { name: 'Mite', role: 'rush', hp: 30, damage: 12, speed: 0.052, radius: 0.27, tall: 0.62, range: 0.95, windup: 23, rest: 38, sight: 11 },
  welder: { name: 'Welder', role: 'shoot', hp: 40, damage: 11, speed: 0.024, radius: 0.29, tall: 0.85, range: 10, keep: 5, windup: 36, rest: 54, shotSpeed: 0.12, sight: 12 },
  mortar: { name: 'Mortar', role: 'lob', hp: 55, damage: 20, speed: 0.018, radius: 0.34, tall: 0.85, range: 9, keep: 5.5, windup: 34, rest: 95, area: 1.05, flight: 62, sight: 12 },
  hauler: { name: 'Hauler', role: 'brute', hp: 150, damage: 34, speed: 0.03, radius: 0.42, tall: 1.05, range: 6, windup: 48, rest: 65, area: 0.6, shotSpeed: 0.15, sight: 12 },
  // One attack per plate: bolts, then marked floor, then a marked charge.
  array: { name: 'The Array', role: 'shoot', hp: 760, damage: 11, speed: 0.02, radius: 0.49, tall: 2.3, range: 15, keep: 4.2, windup: 44, rest: 62, shotSpeed: 0.09, count: 3, sight: 20,
    phases: [
      { below: 0.667, role: 'lob', damage: 18, count: 5, area: 1.1, flight: 66, rest: 80 },
      { below: 0.334, role: 'brute', damage: 30, range: 9, windup: 54, rest: 50, speed: 0.034, shotSpeed: 0.17, area: 0.75 },
    ] },
}

export const ITEMS = {
  patch: { name: 'Patch kit', heal: 20 },
  supply: { name: 'Supplies', ammo: { cells: 5, flares: 2 } },
  orange: { name: 'Orange card', key: 'orange' },
  blue: { name: 'Blue card', key: 'blue' },
  arc: { name: 'Arc coil', gun: 'arc' },
  flare: { name: 'Flare launcher', gun: 'flare' },
}
export const PLAYER = { hp: 100, speed: 0.058, radius: 0.24, tall: 0.75, eye: 0.55, run: 1.5, crouch: { tall: 0.48, eye: 0.34, speed: 0.5 }, dodge: { ticks: 16, safe: 10, speed: 0.12, rest: 42 }, kick: { damage: 12, reach: 0.7, push: 1.1, wait: 38 }, guns: ['bolt'], ammo: { cells: 0, flares: 0 }, most: { cells: 24, flares: 10 } }

/** `alarm` is how many Mites come when a card is taken, and when the Array loses a plate. */
export const MODES = {
  gentle: { name: 'Gentle', note: 'Drones hit softer, five heat packs', hurt: 0.6, tough: 0.8, packs: 5, alarm: 1 },
  normal: { name: 'Normal', note: 'A cold night, two heat packs', hurt: 1, tough: 1, packs: 2, alarm: 2 },
  hard: { name: 'Hard', note: 'Tough drones, one heat pack', hurt: 1.2, tough: 1.15, packs: 1, alarm: 3 },
}
/** How far aim help reaches, in radians. */
export const AIM_HELP = [['Off', 0], ['Some', 0.05], ['Strong', 0.12]]
