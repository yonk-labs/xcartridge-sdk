// The numbers of the game: tools, staff, pickups and the three ways to play. Times are ticks, 60 a second.
// Distances are map cells. sdk/fps explains every field.

export const TOOLS = {
  rivet: { name: 'Rivet gun', note: 'Steady. Never runs out, but must reload.', damage: 10, wait: 15, spread: 0.008, kick: 0.022, clip: 12, reload: 88 },
  fan: { name: 'Steam fan', note: 'Strong up close, weak far away.', damage: 7, wait: 44, pellets: 8, spread: 0.17, range: 5, ammo: 'steam' },
  spring: { name: 'Spring launcher', note: 'Bursts. Keep your distance.', damage: 55, wait: 62, speed: 0.17, splash: 1.5, ammo: 'springs' },
}
export const TOOL_LIST = Object.keys(TOOLS)

export const STAFF = {
  winder: { name: 'Winder', role: 'rush', hp: 30, damage: 12, speed: 0.052, radius: 0.27, tall: 0.62, range: 0.95, windup: 23, rest: 38, sight: 11 },
  teller: { name: 'Teller', role: 'shoot', hp: 40, damage: 11, speed: 0.024, radius: 0.28, tall: 0.78, range: 10, keep: 5, windup: 36, rest: 54, shotSpeed: 0.12, sight: 12 },
  kettle: { name: 'Kettle', role: 'lob', hp: 55, damage: 20, speed: 0.018, radius: 0.33, tall: 0.7, range: 9, keep: 5.5, windup: 34, rest: 95, area: 1.05, flight: 62, sight: 12 },
  foreman: { name: 'Foreman', role: 'brute', hp: 150, damage: 24, speed: 0.03, radius: 0.36, tall: 0.92, range: 6, windup: 48, rest: 65, area: 0.55, shotSpeed: 0.15, sight: 12 },
  clock: { name: 'Master Clock', role: 'shoot', hp: 520, damage: 11, speed: 0.02, radius: 0.45, tall: 0.97, range: 14, keep: 4.2, windup: 44, rest: 62, shotSpeed: 0.09, count: 3, sight: 20,
    phases: [
      { below: 0.66, role: 'lob', damage: 18, count: 5, area: 1.1, flight: 66, rest: 80 },
      { below: 0.33, count: 5, windup: 38, rest: 54, speed: 0.03, shotSpeed: 0.1 },
    ] },
}

export const ITEMS = {
  oil: { name: 'Oil can', heal: 20 },
  ammo: { name: 'Parts', ammo: { steam: 5, springs: 2 } },
  brass: { name: 'Brass key', key: 'brass' },
  blue: { name: 'Blue key', key: 'blue' },
  fan: { name: 'Steam fan', gun: 'fan' },
  spring: { name: 'Spring launcher', gun: 'spring' },
}
export const PLAYER = { hp: 100, speed: 0.058, radius: 0.24, tall: 0.75, eye: 0.55, run: 1.5, crouch: { tall: 0.48, eye: 0.34, speed: 0.5 }, dodge: { ticks: 16, safe: 10, speed: 0.12, rest: 42 }, kick: { damage: 12, reach: 0.7, push: 1.1, wait: 38 }, guns: ['rivet'], ammo: { steam: 0, springs: 0 }, most: { steam: 24, springs: 10 } }

/** `alarm` is how many Winders come running when a key is taken, and when the Master Clock changes. */
export const MODES = {
  gentle: { name: 'Gentle', note: 'Slower wear, five spare springs', hurt: 0.6, tough: 0.8, spares: 5, alarm: 1 },
  normal: { name: 'Normal', note: 'As the clockmaker meant it, two spare springs', hurt: 1, tough: 1, spares: 2, alarm: 2 },
  hard: { name: 'Hard', note: 'Tough staff, one spare spring', hurt: 1.2, tough: 1.15, spares: 1, alarm: 3 },
}
/** How far aim help reaches, in radians. */
export const AIM_HELP = [['Off', 0], ['Some', 0.05], ['Strong', 0.12]]
