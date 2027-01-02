// What the game adds to the rules of the `rts` module: its maps, and who and what the two sides look like.

/** The maps on the list. The same seed is the same land, so these are also in the flat version of this game. */
export const MAPS = [
  { name: 'Red Flats', seed: 18, terrain: 'desert', about: 'Open ground and few trees. Good for vehicles.' },
  { name: 'Green Valley', seed: 5, terrain: 'woodland', about: 'Thick woods between the bases, and only a few ways through.' },
  { name: 'Glow Hollow', seed: 8, terrain: 'alien', about: 'A strange planet. The oil is in the middle, for whoever is first.' },
]
export const TERRAINS = ['desert', 'woodland', 'jungle', 'alien']
export const LEVELS = {
  easy: { name: 'Easy', about: 'Slow to build and slow to attack.' },
  normal: { name: 'Normal', about: 'Answers what you build, and pulls back from a lost fight.' },
  hard: { name: 'Hard', about: 'Fast, raids your refineries and does not forget research.' },
}
/** Seven colours that read on every ground, by the number the buildings of the town builder use. */
export const TEAMS = [{ name: 'Blue', colour: '#4aa3ff', paint: 1, cloth: [0.75, 1.5, 3.1] }, { name: 'Red', colour: '#ff5c4a', paint: 5, cloth: [2.5, 0.62, 0.5] }]
/** Both sides send the same people, in cloth of their own colour, so a shape always means the same kind of squad. */
export const PEOPLE = { engineers: { ready: 'us-paratrooper', weapon: 'pump' }, rifles: { ready: 'us-marine', weapon: 'm4' }, rockets: { ready: 'desert-soldier', weapon: 'bazooka' } }
export const VEHICLES = [{ car: 'humvee', tank: 'bradley', heavy: 'm1a1', heli: 'apache', plane: 'a10' }, { car: 'jeep', tank: 'bmp2', heavy: 't72', heli: 'hind', plane: 'mig27' }]
/** What a building of the rules is in the picture. The airfield is our own. */
export const BUILT = { command: 'command', tent: 'tent', power: 'power', refinery: 'refinery', barracks: 'barracks', motorpool: 'motorpool', lab: 'lab', factory: 'factory', tower: 'tower', turret: 'turret', sandbags: 'sandbags', wall: 'wall', gate: 'gate' }

export const STYLES = ['Balanced', 'Armour', 'Infantry']
export const MISSIONS = [
  { name: 'Lost patrol', map: 1, level: 'easy', seed: 5, about: 'Send rifles to the gold ring. Lead the stranded engineers back to your command post alive.' },
  { name: 'Hold the oil', map: 2, level: 'normal', seed: 8, about: 'Build a refinery on oil and hold it for three minutes against three raids. Have a barracks and rifles ready first.' },
]
