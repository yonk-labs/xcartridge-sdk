// What there is to build, train and find out, in numbers. Lengths are in squares of 2.4 metres, times in seconds.

export type Goods = { wood?: number; ore?: number; fuel?: number }
/** What a shot can meet. Every weapon says what it does to each. */
export type Skin = 'soft' | 'light' | 'armour' | 'house' | 'air'
export type Gun = {
  damage: number
  /** Seconds between two shots. */
  reload: number
  range: number
  /** Damage times this. Left out, it cannot hit that at all. */
  against: Partial<Record<Skin, number>>
  /** Hurts everybody this near to where it lands. */
  splash?: number
  look: 'bullets' | 'rocket' | 'shell' | 'bomb'
}
export type SquadKind = 'engineers' | 'rifles' | 'rockets' | 'car' | 'tank' | 'heavy' | 'heli' | 'plane'
export type HouseKind = 'command' | 'tent' | 'power' | 'refinery' | 'barracks' | 'motorpool' | 'lab' | 'factory' | 'airfield' | 'tower' | 'turret' | 'sandbags' | 'wall' | 'gate'
export type TechId = 'tools' | 'quick' | 'wells' | 'medics' | 'vests' | 'aim' | 'plates' | 'heavy' | 'mend' | 'optics' | 'walls' | 'guns'

export type SquadSpec = {
  name: string; cost: Goods; time: number
  /** How many people walk in it. A vehicle has none. */
  men: number
  hp: number; skin: Skin; speed: number; sight: number; gun: Gun
  /** How much of the army limit it takes. */
  room: number
  /** Half its width, for keeping apart. */
  size: number
  from: HouseKind; needs?: TechId; flies?: true
  says: string
}
/** Training costs, combat stats and movement settings by squad kind. */
export const SQUADS: Record<SquadKind, SquadSpec> = {
  engineers: { name: 'Engineers', cost: { wood: 50 }, time: 9, men: 2, hp: 60, skin: 'soft', speed: 1.35, sight: 7, room: 2, size: 0.45, from: 'command', says: 'Gather, build and repair',
    gun: { damage: 5, reload: 1.2, range: 4, against: { soft: 1, light: 0.2, house: 0.1 }, look: 'bullets' } },
  rifles: { name: 'Rifles', cost: { wood: 90 }, time: 13, men: 6, hp: 156, skin: 'soft', speed: 1.25, sight: 8, room: 6, size: 0.85, from: 'barracks', says: 'Good against rockets and engineers',
    gun: { damage: 13, reload: 1, range: 6, against: { soft: 1, light: 0.4, armour: 0.06, house: 0.07, air: 0.3 }, look: 'bullets' } },
  rockets: { name: 'Rockets', cost: { wood: 80, ore: 40 }, time: 16, men: 3, hp: 96, skin: 'soft', speed: 1.2, sight: 8, room: 3, size: 0.6, from: 'barracks', says: 'Good against vehicles, aircraft and buildings',
    gun: { damage: 112, reload: 3.6, range: 8, against: { soft: 0.14, light: 0.9, armour: 1, house: 0.3, air: 0.9 }, look: 'rocket' } },
  car: { name: 'Scout car', cost: { ore: 80, fuel: 20 }, time: 14, men: 0, hp: 230, skin: 'light', speed: 3.1, sight: 12, room: 3, size: 0.8, from: 'motorpool', says: 'Fast, sees far. Good against rockets and engineers',
    gun: { damage: 9, reload: 0.5, range: 6, against: { soft: 1, light: 0.6, armour: 0.06, house: 0.15, air: 0.5 }, look: 'bullets' } },
  tank: { name: 'Tank', cost: { ore: 160, fuel: 60 }, time: 24, men: 0, hp: 540, skin: 'armour', speed: 1.9, sight: 8, room: 6, size: 1.15, from: 'motorpool', says: 'Good against rifles, cars and buildings',
    gun: { damage: 78, reload: 3.4, range: 7.5, against: { soft: 0.5, light: 1.1, armour: 0.8, house: 0.8 }, splash: 1.1, look: 'shell' } },
  heavy: { name: 'Heavy tank', cost: { ore: 280, fuel: 130 }, time: 36, men: 0, hp: 1050, skin: 'armour', speed: 1.5, sight: 8, room: 10, size: 1.25, from: 'factory', needs: 'heavy', says: 'Good against all but rockets and aircraft. Slow',
    gun: { damage: 125, reload: 3.6, range: 8.5, against: { soft: 0.6, light: 1.1, armour: 1, house: 0.9 }, splash: 1.2, look: 'shell' } },
  heli: { name: 'Helicopter', cost: { ore: 190, fuel: 120 }, time: 30, men: 0, hp: 310, skin: 'air', speed: 4.2, sight: 11, room: 6, size: 1.2, from: 'airfield', flies: true, says: 'Flies over everything. Good against tanks. Fears rockets and turrets',
    gun: { damage: 26, reload: 0.9, range: 7, against: { soft: 0.6, light: 1.1, armour: 1, house: 0.5, air: 0.7 }, look: 'rocket' } },
  plane: { name: 'Bomber', cost: { ore: 210, fuel: 150 }, time: 34, men: 0, hp: 280, skin: 'air', speed: 8, sight: 9, room: 6, size: 1.4, from: 'airfield', flies: true, says: 'Bombs one place, flies home and loads again',
    gun: { damage: 330, reload: 22, range: 0.8, against: { soft: 0.6, light: 1, armour: 1, house: 1.1 }, splash: 2.6, look: 'bomb' } },
}

export type HouseSpec = {
  name: string; cost: Goods; time: number; w: number; h: number; hp: number; sight: number
  needs?: HouseKind[]; tech?: TechId
  /** Power it makes, or uses when below zero. */
  power?: number
  /** How much it raises the army limit. */
  room?: number
  gun?: Gun
  /** Can be drawn as a line. */
  line?: true
  group: 'base' | 'army' | 'defence'
  says: string
}
/** Building footprints, construction costs and capabilities by building kind. */
export const HOUSES: Record<HouseKind, HouseSpec> = {
  command: { name: 'Command post', cost: {}, time: 1, w: 6, h: 5, hp: 4200, sight: 11, room: 40, group: 'base', says: 'Trains engineers and defends itself. Lose it and you lose the battle',
    gun: { damage: 26, reload: 1.1, range: 9, against: { soft: 1, light: 0.8, armour: 0.35, air: 0.6 }, look: 'bullets' } },
  tent: { name: 'Supply tent', cost: { wood: 80 }, time: 14, w: 3, h: 4, hp: 300, sight: 6, room: 10, group: 'base', says: 'Room for 10 more soldiers. Engineers can bring wood and ore here' },
  power: { name: 'Power plant', cost: { wood: 80, ore: 30 }, time: 16, w: 7, h: 6, hp: 560, sight: 6, power: 10, group: 'base', says: 'Gives 10 power' },
  refinery: { name: 'Refinery', cost: { wood: 110, ore: 70 }, time: 22, w: 9, h: 7, hp: 850, sight: 7, group: 'base', says: 'Pumps fuel. It has to stand on an oil field' },
  barracks: { name: 'Barracks', cost: { wood: 140 }, time: 20, w: 7, h: 4, hp: 900, sight: 7, needs: ['power'], power: -2, group: 'army', says: 'Trains rifles and rockets. Soldiers heal beside it' },
  motorpool: { name: 'Motor pool', cost: { wood: 110, ore: 150 }, time: 28, w: 8, h: 8, hp: 1000, sight: 7, needs: ['barracks', 'refinery'], power: -3, group: 'army', says: 'Builds scout cars and tanks. Vehicles are repaired beside it' },
  lab: { name: 'Laboratory', cost: { wood: 120, ore: 120 }, time: 26, w: 6, h: 6, hp: 700, sight: 7, needs: ['barracks'], power: -3, group: 'army', says: 'For research' },
  airfield: { name: 'Airfield', cost: { wood: 120, ore: 220 }, time: 32, w: 8, h: 6, hp: 800, sight: 8, needs: ['motorpool', 'lab'], power: -3, group: 'army', says: 'Builds helicopters and bombers, and loads the bombers' },
  factory: { name: 'Factory', cost: { wood: 140, ore: 300 }, time: 38, w: 8, h: 6, hp: 1300, sight: 7, needs: ['motorpool'], tech: 'heavy', power: -4, group: 'army', says: 'Builds heavy tanks' },
  tower: { name: 'Watchtower', cost: { wood: 60 }, time: 12, w: 3, h: 3, hp: 260, sight: 16, group: 'defence', says: 'Sees far' },
  turret: { name: 'Turret', cost: { wood: 40, ore: 130 }, time: 20, w: 2, h: 2, hp: 760, sight: 10, needs: ['barracks'], power: -1, group: 'defence', says: 'Shoots at everything near, aircraft too. Needs power',
    gun: { damage: 50, reload: 1.6, range: 9, against: { soft: 0.8, light: 1, armour: 0.85, air: 0.8 }, look: 'shell' } },
  sandbags: { name: 'Sandbags', cost: { wood: 8 }, time: 3, w: 1, h: 1, hp: 140, sight: 1, line: true, group: 'defence', says: 'Soldiers right behind them take 40% less damage' },
  wall: { name: 'Wall', cost: { ore: 10 }, time: 4, w: 1, h: 1, hp: 420, sight: 1, line: true, group: 'defence', says: 'Keeps soldiers and vehicles out until they shoot it down' },
  gate: { name: 'Gate', cost: { ore: 40 }, time: 8, w: 4, h: 1, hp: 520, sight: 2, group: 'defence', says: 'Opens for your own side only' },
}

export type TechSpec = { name: string; line: 'Supplies' | 'Soldiers' | 'Vehicles' | 'Defence'; step: 1 | 2 | 3; cost: Goods; time: number; says: string }
/** Four lines of three steps. A step needs the one before it. */
export const TECHS: Record<TechId, TechSpec> = {
  tools: { name: 'Better tools', line: 'Supplies', step: 1, cost: { wood: 80, ore: 40 }, time: 35, says: 'Engineers gather 25% faster' },
  quick: { name: 'Quick building', line: 'Supplies', step: 2, cost: { wood: 120, ore: 60 }, time: 45, says: 'Buildings go up 40% faster' },
  wells: { name: 'Deep wells', line: 'Supplies', step: 3, cost: { ore: 160, fuel: 60 }, time: 60, says: 'Refineries pump 50% more' },
  medics: { name: 'Field medics', line: 'Soldiers', step: 1, cost: { wood: 80, ore: 50 }, time: 40, says: 'Soldiers heal anywhere, away from a fight' },
  vests: { name: 'Body armour', line: 'Soldiers', step: 2, cost: { wood: 100, ore: 120 }, time: 55, says: 'Soldiers take 20% less damage' },
  aim: { name: 'Long rifles', line: 'Soldiers', step: 3, cost: { ore: 160, fuel: 50 }, time: 65, says: 'Soldiers shoot 1 square farther' },
  plates: { name: 'Tougher plates', line: 'Vehicles', step: 1, cost: { ore: 130, fuel: 40 }, time: 45, says: 'Vehicles and aircraft take 15% less damage' },
  heavy: { name: 'Heavy tanks', line: 'Vehicles', step: 2, cost: { ore: 180, fuel: 90 }, time: 65, says: 'You can build the factory and its heavy tanks' },
  mend: { name: 'Field repair', line: 'Vehicles', step: 3, cost: { ore: 180, fuel: 90 }, time: 65, says: 'Vehicles mend themselves, away from a fight' },
  optics: { name: 'Better optics', line: 'Defence', step: 1, cost: { wood: 60, ore: 60 }, time: 35, says: 'Everybody sees 2 squares farther' },
  walls: { name: 'Strong walls', line: 'Defence', step: 2, cost: { ore: 130 }, time: 45, says: 'Buildings take 25% less damage' },
  guns: { name: 'Long guns', line: 'Defence', step: 3, cost: { ore: 170, fuel: 50 }, time: 60, says: 'Turrets shoot 2 squares farther' },
}
/** The step that has to come first, if any. */
export const before = (id: TechId): TechId | null => (Object.keys(TECHS) as TechId[]).find(t => TECHS[t].line === TECHS[id].line && TECHS[t].step === TECHS[id].step - 1) ?? null

/** Shared battle settings including tick rate, starting forces, resource yields and army limits. */
export const RULES = {
  /** Steps of the rules in a second. */
  hz: 20,
  start: { wood: 300, ore: 200, fuel: 0 }, startSquads: ['engineers', 'engineers', 'engineers', 'rifles'] as SquadKind[],
  /** Wood in a tree, and ore in a rock. */
  tree: 90, rock: 700,
  /** What engineers carry at a time, and how many seconds they need to fill up. */
  load: 36, gather: 6.5,
  /** Fuel in a second from one refinery. */
  pump: 1.5,
  maxRoom: 100, queue: 5,
  /** Health in a second, beside the right building or with the right research. */
  heal: 5, mendVehicle: 14, calm: 6,
  /** Buildings in a second of work by one squad of engineers, as a part of their health. */
  repair: 0.02,
  cover: 0.6,
  /** Before a building goes up on rough ground, engineers clear and level it: seconds of work for a tree and for each square of earth, ore for each square of
   *  earth, the steepest they can manage in hundredths of a square, and how uneven it may stay. */
  grade: { tree: 1.2, earth: 1.4, ore: 3, steepest: 180, even: 40 },
}
