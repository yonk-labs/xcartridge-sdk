// Every number and every word of Sublevel. One square is 1.2 metres, one tick is a 60th of a second.
/** The city. Another seed is another city, but the story needs these buildings by name. */
export const TOWN = { seed: 29, era: 'nineties', setting: 'city', size: 'small', civic: ['police'], under: ['dungeon', 'sewer'], vehicles: 0.7 }

export const MODES = {
  gentle: { name: 'Gentle', note: 'They hit softer and go down faster', hurt: 0.55, tough: 0.8 },
  normal: { name: 'Normal', note: 'A fair fight. Keep moving and roll', hurt: 1.25, tough: 1 },
  hard: { name: 'Hard', note: 'They hit harder, take more, and get back up when you do', hurt: 1.35, tough: 1.2 },
}
/** Name, and how far off a shot may be and still be turned to a foe, in radians. */
export const AIM_HELP = [['Off', 0], ['Some', 0.045], ['Strong', 0.09]]

export const GUNS = {
  nailer: { name: 'Nail gun', damage: 15, wait: 15, spread: 0.012, kick: 0.01, range: 32, clip: 9, reload: 62 },
  pump: { name: 'Shotgun', damage: 9, pellets: 8, wait: 42, spread: 0.085, range: 13, ammo: 'shell', clip: 4, reload: 78 },
  smg: { name: 'Submachine gun', damage: 13, wait: 7, spread: 0.022, kick: 0.006, range: 34, ammo: 'round', clip: 30, reload: 76 },
  canister: { name: 'Gas can', damage: 95, wait: 55, speed: 0.19, splash: 2.3, range: 9, ammo: 'canister' },
}
export const GUN_LIST = Object.keys(GUNS)

/** The dodge roll. It is fast, and for the first ticks of it nothing hurts. `rest` is the wait before the next one. */
export const ROLL = { ticks: 24, safe: 17, speed: 0.13, rest: 48, quick: 20 }

// Made for the roll. Mutants run faster than Ray walks. What is lobbed lands before a player who stood still can walk out
// of it. Guards fire an odd number of shots: with an even number, both would pass a player who does not move.
const body = { radius: 0.3, tall: 1.5, sight: 15 }
export const FOES = {
  // These two run at you, or make the floor you stand on a bad place to be.
  mutant: { ...body, name: 'Mutant', role: 'rush', hp: 32, damage: 15, speed: 0.082, range: 1.5, windup: 23, rest: 27, spread: 14 },
  spitter: { ...body, name: 'Spitter', role: 'lob', hp: 38, damage: 24, speed: 0.032, range: 11, keep: 6, windup: 34, rest: 69, spread: 30, area: 1.75, flight: 42, over: true },
  hulk: { ...body, name: 'Hulk', role: 'brute', hp: 150, damage: 28, speed: 0.036, radius: 0.4, tall: 1.8, range: 8, windup: 52, rest: 66, shotSpeed: 0.21, area: 0.6 },
  trooper: { ...body, name: 'Lab guard', role: 'shoot', hp: 44, damage: 12, speed: 0.036, range: 14, keep: 6.5, windup: 46, rest: 50, spread: 44, shotSpeed: 0.22, count: 3, sway: 0.06, cover: { tall: 0.9, stay: 420 } },
  grenadier: { ...body, name: 'Grenadier', role: 'lob', hp: 46, damage: 26, speed: 0.03, range: 12, keep: 7, windup: 40, rest: 77, spread: 30, area: 1.85, flight: 46, over: true, cover: { tall: 0.9, stay: 600 } },
  captain: { ...body, name: 'The guard captain', role: 'shoot', hp: 180, damage: 12, speed: 0.042, tall: 1.6, range: 15, keep: 6, windup: 34, rest: 43, spread: 26, shotSpeed: 0.22, count: 3, sway: 0.05, cover: { tall: 0.9, stay: 240 },
    phases: [{ below: 0.5, count: 5, rest: 31 }] },
  // First it charges, then it rains crystal, then it does not stop.
  subject: { ...body, name: 'The Subject', role: 'brute', hp: 520, damage: 28, speed: 0.046, radius: 0.44, tall: 1.95, range: 9, windup: 46, rest: 46, shotSpeed: 0.24, area: 0.7, sight: 20,
    phases: [{ below: 0.66, role: 'lob', damage: 22, range: 16, keep: 6, windup: 36, rest: 72, area: 1.7, flight: 48, count: 4 }, { below: 0.33, role: 'shoot', damage: 12, range: 16, keep: 5, windup: 30, rest: 42, count: 5, shotSpeed: 0.2 }] },
}
/** Two of these come out of the dark each time the Subject changes. */
export const HELPERS = ['mutant', 'mutant']
/** Money is a store like any other, so picking it up needs no code of its own. */
export const ITEMS = { coins: { ammo: { cash: 3 } }, wallet: { ammo: { cash: 8 } }, roll: { ammo: { cash: 20 } }, medkit: { ammo: { medkit: 1 } }, shells: { ammo: { shell: 6 } }, rounds: { ammo: { round: 24 } } }
export const DROPS = { mutant: 'coins', trooper: 'coins', spitter: 'wallet', grenadier: 'wallet', hulk: 'roll', captain: 'roll', subject: 'roll' }

export const PLAYER = { hp: 100, speed: 0.07, radius: 0.27, tall: 1.5, eye: 1.36, step: 0.3, run: 1.5, crouch: { tall: 0.95, eye: 0.82, speed: 0.5, peek: 40 }, prone: { tall: 0.36, eye: 0.3, speed: 0.2, rise: 30, long: 1.1 }, kick: { damage: 12, reach: 1.1, push: 1.6, wait: 38 }, guns: ['nailer'], ammo: { cash: 0, medkit: 0 }, most: { cash: 9999, medkit: 3, shell: 40, round: 180, canister: 6 } }
export const VEST = 40, MEDKIT = 55, BILL = 5
/** What fits in the locker at the video rental. It holds more than anybody can carry. */
export const LOCKER = { medkit: 9, shell: 120, round: 540, canister: 18 }

/** What each counter sells. `once` is a thing you own from then on. */
export const SHOPS = {
  Mall: { title: 'Mall', stock: {
    medkit: { name: 'First aid kit', note: `Use it any time: ${MEDKIT} health`, price: 9, store: 'medkit', gives: 1 },
    pump: { name: 'Shotgun', note: 'Four in the tube. Best up close. 12 shells with it', price: 40, gun: 'pump', store: 'shell', gives: 12, once: true },
    shells: { name: 'Shells', note: '8 for the shotgun', price: 8, store: 'shell', gives: 8, needs: 'pump' },
    rounds: { name: 'Rounds', note: '45 for the submachine gun', price: 10, store: 'round', gives: 45, needs: 'smg' },
    shoes: { name: 'High-tops', note: 'You can roll again much sooner', price: 45, once: true },
    vest: { name: 'Work vest', note: `${VEST} more health, for good`, price: 55, once: true },
    canister: { name: 'Gas cans', note: '2 of them. Throw one, then get back', price: 14, store: 'canister', gives: 2, gun: 'canister' },
  } },
  Arcade: { title: 'Arcade', stock: {
    quick: { name: 'Quick hands', note: 'Every gun reloads twice as fast', price: 45, once: true },
    // Bought again and again, for a little more each time.
    work: { name: 'Tune-up', note: 'Every gun hits 8% harder', price: 60, dearer: 45, most: 6 },
  } },
  'Coffee Shop': { title: 'Coffee shop', stock: { meal: { name: 'Coffee and pie', note: 'Cherry today. Full health', price: 4 } } },
}

/** Who waits where. The first of a list stands nearest to the door. A list per floor. */
export const GANGS = {
  'City Hall': [['trooper', 'trooper', 'grenadier', 'trooper', 'trooper'], ['trooper', 'trooper', 'trooper', 'grenadier', 'captain']],
  // The street, on the way out of City Hall and again on the way out of the sewer.
  street2: [['trooper', 'trooper', 'grenadier', 'trooper', 'trooper']],
  Sewer: [['mutant', 'mutant', 'spitter', 'mutant', 'mutant', 'spitter', 'mutant', 'mutant', 'spitter', 'hulk']],
  street3: [['mutant', 'mutant', 'mutant', 'spitter', 'mutant', 'mutant']],
  'Sealed Laboratory': [['trooper', 'mutant', 'trooper', 'mutant', 'grenadier', 'trooper', 'mutant', 'spitter', 'trooper', 'mutant', 'spitter', 'hulk'], ['mutant', 'spitter', 'mutant', 'mutant', 'spitter', 'mutant', 'hulk', 'mutant', 'spitter', 'subject']],
  Arcade: [['mutant', 'mutant', 'spitter', 'mutant', 'mutant']],
  Police: [['mutant', 'spitter', 'mutant', 'mutant', 'hulk']],
}
/** Pay for clearing a place. */
export const PAY = { 'City Hall': 35, street2: 15, Sewer: 35, street3: 20, Arcade: 45, Police: 55 }

/** The story, step by step. `at` is where the marker points. */
export const STEPS = [
  { goal: 'See Dana at the video rental', at: 'Video Rental' },
  { goal: 'Get the lab key card from City Hall', at: 'City Hall' },
  { goal: 'Go down the manhole and turn on the lab power', at: 'Sewer' },
  { goal: 'Go into the sealed lab and stop the Subject', at: 'Sealed Laboratory' },
  { goal: 'Tell Dana it is over', at: 'Video Rental' },
  { goal: 'Take a job from the pay phone', at: 'phone' },
]
/** Places nobody has to clear. They open with step 1. */
export const EXTRAS = { Arcade: `Something is loose in the arcade. Pays $${PAY.Arcade}`, Police: `Nobody picks up at the police station. Pays $${PAY.Police}` }

export const DANA = [
  ['Ray! You keep the pipes running, right? Good. Something climbed out of the manhole tonight. It had a lab coat on.', 'Then guards in black came and asked for my security tape. I said it was broken. It is not broken.', 'The tape shows a door under this city, and a key card that opens it. They took the card to City Hall. Here is $30. The mall is still open.'],
  ['City Hall, across the street. The captain keeps the card on the top floor.', 'They shoot at where you stand. So do not stand there. Roll!'],
  ['You have the card! But the lab door has no power. The switch for it is down in the sewer.', 'You know the way. The manhole is right outside my shop.', 'I rent out a lot of horror movies, Ray. Buy a first aid kit.'],
  ['The lights came on in the park, by the old hatch. That is the lab.', 'Whatever is at the bottom, it was a person once. Now it is only angry.'],
  ['You are back. You smell like a sewer, and I have never been so happy.', 'I am sending the tape to every TV station in the country. Pick a movie, Ray. Any movie. It is free.'],
  ['The pay phone outside keeps ringing. People heard there is somebody who goes down there.'],
]
export const KEEPERS = {
  Mall: 'We are open late. We are always open late. Tools, shoes, no questions.',
  Arcade: 'You saved my high scores! Put your tools on the bench. I can make anything faster.',
  'Coffee Shop': 'Sit anywhere. The pie is from today. Mostly.',
}
/** Customers. They look along the shelves, ask for something at the counter, hear an answer and carry it out.
 *  Each line: what they ask, what the keeper says, and what is in their hands afterwards. */
export const CUSTOMERS = {
  'Video Rental': [
    ['Do you have the one with the shark?', 'All four of them. Be kind, rewind.', 'packet'], ['Is this one scary?', 'Not after the week I had.', 'packet'], ['I am bringing this back late.', 'Everybody is late. It is one dollar.', null],
    ['Something funny. Please.', 'Bottom shelf, next to the snacks.', 'packet'], ['And the popcorn.', 'Butter or extra butter?', 'carton'],
  ],
  Mall: [
    ['A flashlight. The biggest one.', 'That was the biggest one. Everybody wants light.', 'canister'], ['These boots, in a nine.', 'They are an eight. They stretch.', 'boot'], ['A hammer. For the windows.', 'Take nails too. Trust me.', 'hammer'],
    ['Do you sell batteries?', 'Not since Tuesday. Take a candle.', 'jar'], ['A can of red paint.', 'Writing a warning? Good.', 'paint'],
  ],
  Arcade: [['Change for a ten?', 'All quarters. Mind your pockets.', null], ['Who has the top score now?', 'R A Y. Look at that.', null], ['A soda, please.', 'The machine ate the last dollar too.', 'soda-can']],
}
/** What customers say when you stop them. */
export const CHAT = ['Is it safe out there? You look like it is not.', 'I only came out for snacks.', 'My pager will not stop. It is my mother.', 'You first. I am only looking.', 'Did the ground just hum? It does that now.', 'Nice jacket. I can see you from space.']
/** People on the street, once it is safe to walk there. */
export const STROLL = ['No guards, no sirens. I forgot what quiet is.', 'Hey, it is the orange jacket!', 'I walked past the manhole. On purpose!', 'They say you can take the van to other parts of the city.', 'You did right by us, Ray.', 'Do not mind me. I am walking off some pie.']
/** People at home. Who says what depends on the house, and on whether it is over. */
export const FOLKS = {
  scared: ['Lock the door behind you! Please.', 'The spitters aim at the floor. Watch where it glows, and be somewhere else.', 'The big one runs in a straight line. It cannot turn. You can.', 'They hear a shot from a long way off. A shut door keeps it in.', 'My sister worked at that lab. She said they moved the door in 1989.'],
  calm: ['We slept with the lights off. All of us!', 'I called the lab. The number does not exist. Good.', 'You are welcome here any time, Ray.', 'Is the sewer safe now? No? Then I will wait.'],
}
export const WORKERS = ['We are the night shift too, you know.', 'Two guards sat at my desk. They ate my lunch.', 'I need a form for the hole in the wall. Do you have a form?']
/** How the night looks: a style for the 3D view. The library's own night is darker, for a game with a lamp. This one has neon. */
export const NIGHT = {
  sky: ['#0a0520', '#5a1f74'], sun: { color: '#bda9ff', power: 2.1 }, shade: { sky: '#938cf0', ground: '#63365e', power: 2.45 },
}
/** How the place is drawn, by the name in Settings. The first one is this game's own. A style never changes a map, so a save fits all of them. */
export const STYLES = { toon: ['Toon', { ...NIGHT, art: 'toon' }], natural: ['Natural', NIGHT], cel: ['Cartoon', { ...NIGHT, art: 'cel' }], comic: ['Comic', { ...NIGHT, art: 'comic' }], noir: ['Noir', { sun: { color: '#d0ffe8', power: 1.5 }, shade: { sky: '#d8ffec', ground: '#90a098', power: 1.6 }, art: 'toon', noir: 'neon' }] }
