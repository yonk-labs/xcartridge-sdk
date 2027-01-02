// Every number and every word of Dry Creek. One square is 1.2 metres, one tick is a 60th of a second.
/** The town. Another seed is another town, but the jobs below need these buildings by name. */
export const TOWN = { seed: 22, era: 'west', setting: 'town', size: 'small' }

export const MODES = {
  gentle: { name: 'Gentle', note: 'Foes hit softer and go down faster', hurt: 0.55, tough: 0.8 },
  normal: { name: 'Normal', note: 'A fair fight. Buy gear before you go in', hurt: 1.3, tough: 1 },
  hard: { name: 'Hard', note: 'They hit harder, take more, and get back up when you do', hurt: 1.45, tough: 1.2 },
}
/** Name, and how far off a shot may be and still be turned to a foe, in radians. */
export const AIM_HELP = [['Off', 0], ['Some', 0.045], ['Strong', 0.09]]

export const GUNS = {
  revolver: { name: 'Revolver', damage: 17, wait: 17, spread: 0.012, kick: 0.012, range: 32, clip: 6, reload: 66 },
  shotgun: { name: 'Shotgun', damage: 9, pellets: 8, wait: 40, spread: 0.085, range: 13, ammo: 'shell', clip: 2, reload: 58 },
  rifle: { name: 'Rifle', damage: 44, wait: 38, spread: 0.002, range: 55, ammo: 'round', clip: 5, reload: 84 },
  dynamite: { name: 'Dynamite', damage: 95, wait: 55, speed: 0.19, splash: 2.3, range: 9, ammo: 'dynamite' },
}
export const GUN_LIST = Object.keys(GUNS)

const man = { radius: 0.3, tall: 1.5, sight: 15 }
export const FOES = {
  knife: { ...man, name: 'Knife hand', role: 'rush', hp: 34, damage: 16, speed: 0.053, range: 1.2, windup: 24, rest: 38, spread: 14 },
  gunman: { ...man, name: 'Gunman', role: 'shoot', hp: 42, damage: 13, speed: 0.034, range: 14, keep: 6.5, windup: 48, rest: 78, spread: 44, shotSpeed: 0.21, sway: 0.06, cover: { tall: 0.9, stay: 480 } },
  bomber: { ...man, name: 'Powder man', role: 'lob', hp: 44, damage: 28, speed: 0.03, range: 12, keep: 7, windup: 44, rest: 88, spread: 30, area: 1.5, flight: 60, over: true },
  bruiser: { ...man, name: 'Big Amos', role: 'brute', hp: 150, damage: 30, speed: 0.034, radius: 0.38, tall: 1.62, range: 7, windup: 58, rest: 70, shotSpeed: 0.19, area: 0.55 },
  // On horseback. He gallops past, shoots as he comes, turns round and comes again. Only on wide ground, so an alley is safe from him.
  rider: { ...man, name: 'Outrider', role: 'ride', hp: 34, damage: 10, speed: 0.125, turn: 0.045, radius: 0.42, tall: 2.05, sight: 18, range: 14, keep: 2.6, windup: 48, rest: 84, spread: 40, shotSpeed: 0.21, sway: 0.06 },
  leader: { ...man, name: 'The wanted man', role: 'shoot', hp: 170, damage: 13, speed: 0.04, range: 15, keep: 6.5, windup: 36, rest: 52, spread: 26, shotSpeed: 0.21, count: 2, sway: 0.05, cover: { tall: 0.9, stay: 260 },
    phases: [{ below: 0.5, count: 3, rest: 46 }] },
  harrow: { ...man, name: 'Cole Harrow', role: 'shoot', hp: 420, damage: 13, speed: 0.04, range: 16, keep: 7, windup: 40, rest: 60, shotSpeed: 0.19, count: 3, sight: 18,
    phases: [{ below: 0.66, role: 'lob', damage: 22, windup: 40, rest: 80, area: 1.5, flight: 62, count: 3 }, { below: 0.33, role: 'shoot', damage: 12, windup: 32, rest: 46, count: 5, shotSpeed: 0.2 }] },
}
/** Money is a store like any other, so picking it up needs no code of its own. */
export const ITEMS = { coins: { ammo: { cash: 3 } }, wallet: { ammo: { cash: 8 } }, purse: { ammo: { cash: 20 } }, tonic: { ammo: { tonic: 1 } }, shells: { ammo: { shell: 6 } }, rounds: { ammo: { round: 8 } } }
/** What is in the pockets of whoever fell. One in three has something more on them, see `pockets` in the rules. */
export const DROPS = { knife: 'coins', gunman: 'coins', bomber: 'wallet', bruiser: 'purse', leader: 'purse', harrow: 'purse', rider: 'wallet' }

export const PLAYER = { hp: 100, speed: 0.062, radius: 0.27, tall: 1.5, eye: 1.42, step: 0.3, guns: ['revolver'], ammo: { cash: 0, tonic: 0 }, most: { cash: 9999, tonic: 3, shell: 40, round: 40, dynamite: 6 },
  run: 1.55, crouch: { tall: 0.95, eye: 0.82, speed: 0.5, peek: 40 }, prone: { tall: 0.36, eye: 0.3, speed: 0.2, rise: 30 }, dodge: { ticks: 16, safe: 10, speed: 0.15, rest: 42 }, kick: { damage: 12, reach: 1.1, push: 1.5, wait: 38 },
  // The sheriff's horse: a trot, and a gallop half as fast again.
  mount: { speed: 0.1, run: 1.55, gain: 0.0035, turn: 0.035, tall: 2.05, eye: 1.98, radius: 0.42, nose: 0.8, ram: { damage: 15, push: 1.5 } } }
export const VEST = 40, TONIC = 55, BILL = 5
/** What fits in the locker at the office. It holds more than anybody can carry. */
export const LOCKER = { tonic: 12, shell: 120, round: 120, dynamite: 18 }

/** What each counter sells. `once` is a thing you own from then on. */
export const SHOPS = {
  'General Store': { title: 'General Store', stock: {
    tonic: { name: 'Tonic', note: `Drink it any time: ${TONIC} health`, price: 9, store: 'tonic', gives: 1 },
    shells: { name: 'Shells', note: '8 for the shotgun', price: 8, store: 'shell', gives: 8, needs: 'shotgun' },
    rounds: { name: 'Rifle rounds', note: '10 for the rifle', price: 10, store: 'round', gives: 10, needs: 'rifle' },
    dynamite: { name: 'Dynamite', note: '2 sticks. Throw them, then get back', price: 14, store: 'dynamite', gives: 2, gun: 'dynamite' },
  } },
  Blacksmith: { title: 'Blacksmith', stock: {
    shotgun: { name: 'Shotgun', note: 'Two barrels. Best up close. 12 shells with it', price: 40, gun: 'shotgun', store: 'shell', gives: 12, once: true },
    rifle: { name: 'Rifle', note: 'Hits hard from far away. 15 rounds with it', price: 85, gun: 'rifle', store: 'round', gives: 15, once: true },
    vest: { name: 'Padded vest', note: `${VEST} more health, for good`, price: 55, once: true },
    quick: { name: 'Speed loader', note: 'Every gun reloads twice as fast', price: 45, once: true },
    // Bought again and again, for a little more each time.
    work: { name: 'Gunsmith work', note: 'Every gun hits 8% harder', price: 60, dearer: 45, most: 6 },
  } },
  Saloon: { title: 'The saloon', stock: { meal: { name: 'Hot meal', note: 'Beans, bread and a sit down. Full health', price: 4 } } },
}

/** Who waits where. The first of a list stands nearest to the door. A list per floor. */
export const GANGS = {
  Saloon: [['gunman', 'knife', 'gunman', 'knife', 'gunman']],
  // Riders always come last in a list. Saves count who was beaten by place in it.
  street: [['gunman', 'knife', 'gunman', 'knife', 'bomber', 'rider', 'rider']],
  Jail: [['gunman', 'knife', 'gunman', 'knife', 'gunman', 'bomber', 'knife', 'bruiser']],
  Bank: [['knife', 'gunman', 'bomber', 'gunman', 'knife', 'gunman', 'gunman']],
  Cave: [['gunman', 'knife', 'gunman', 'knife', 'bomber'], ['bomber', 'gunman', 'knife', 'gunman', 'knife', 'bruiser']],
  'Abandoned Mine': [['gunman', 'knife', 'gunman', 'knife', 'bomber', 'gunman', 'knife', 'gunman', 'bomber', 'knife', 'gunman', 'bruiser'], ['knife', 'gunman', 'knife', 'gunman', 'bomber', 'gunman', 'knife', 'gunman', 'bomber', 'bruiser', 'harrow']],
}
/** Pay for clearing a place. */
export const PAY = { Saloon: 30, street: 15, Jail: 40, Bank: 55, Cave: 70 }

/** The main job, step by step. `at` is where the marker points. */
export const STEPS = [
  { goal: 'See Deputy June at the sheriff\'s office', at: 'Sheriff' },
  { goal: 'Take back the saloon', at: 'Saloon' },
  { goal: 'Take back the jail and find the mine key', at: 'Jail' },
  { goal: 'Find Cole Harrow in the abandoned mine', at: 'Abandoned Mine' },
  { goal: 'Tell June it is over', at: 'Sheriff' },
  { goal: 'Pick a job from the contract board', at: 'Sheriff' },
]
/** Jobs nobody has to do. They open with step 2. */
export const EXTRAS = { Bank: `The bank is being robbed. Pays $${PAY.Bank}`, Cave: `The stolen payroll is in the cave. Pays $${PAY.Cave}` }

export const JUNE = [
  ['You are the new sheriff? Good. I am June, the deputy. The only one left.', 'Cole Harrow\'s gang has the saloon, the jail and the old mine. Folks are scared to go outside.', 'Here is $25. The general store has tonics and the blacksmith has a shotgun. Then clear out the saloon.'],
  ['The saloon first. There are five of them in there.', 'Stay by the door and use the tables. They cannot shoot through wood.'],
  ['You did it! But Harrow answered. His men took the jail while you were busy.', 'The jailer had the key to the mine gate. Get it back.', 'And take the buckskin outside. He was the old sheriff\'s horse. Now he is yours.'],
  ['That key opens the mine, in the far corner of town. Harrow is at the bottom.', 'Do not go in with empty pockets. Tonics, Sheriff. Buy tonics.'],
  ['Is it true? Harrow is done?', 'Listen to that. Doors opening, all down the street. That is you, Sheriff.'],
  ['Quiet out there. The board has work from other towns, if you want it.'],
]
export const KEEPERS = {
  'General Store': 'Tonics, shells, whatever keeps you breathing. Pay first, Sheriff.',
  Blacksmith: 'I made these for hunting. Go hunting.',
  Saloon: 'My tables! Well, they are only tables. Sit down, Sheriff. Eat something.',
}
/** Customers. They look along the shelves, ask for something at the counter, hear an answer and carry it out.
 *  Each line: what they ask, what the keeper says, and what is in their hands afterwards. */
export const CUSTOMERS = {
  'General Store': [
    ['A sack of flour, please. And some salt.', 'Flour is up two cents. Blame the road.', 'sack'], ['Do you have lamp oil?', 'Last bottle. Mind the cork.', 'bottle-oil'], ['Two tins of peaches. It is a birthday.', 'Then the second one is on me.', 'tin'],
    ['Cartridges, if there are any.', 'For the coyotes, I hope.', 'ammo'], ['The big cheese in the back. Yes, that one.', 'That one has a name, you know.', 'cheese'],
  ],
  Blacksmith: [['My hinge broke again.', 'Then buy the good hinge this time.', 'toolbox'], ['Is my hammer ready?', 'It was ready on Tuesday.', 'hammer'], ['Something for a stubborn mule?', 'Horseshoes, yes. Advice, no.', 'horseshoe'], ['A new blade for the pick.', 'Going back into the mine? Brave.', 'tool-pickaxe']],
}
/** What customers say when the sheriff stops them. */
export const CHAT = ['Is that the new badge? It shines.', 'I only came out because you were here, Sheriff.', 'Everything costs more since the coach stopped.', 'You first, Sheriff. I am only looking.', 'My feet hurt. This town is all street.', 'Did you hear shooting last night? So did I.']
/** Townsfolk on the street, once it is safe to walk there. */
export const STROLL = ['Good to walk in the sun again.', 'Morning, Sheriff.', 'I have not seen the well from this side in a month.', 'They say you can take the coach to other towns now.', 'You did right by us.', 'Do not mind me. I am counting windows without boards.']
/** People at home. Who says what depends on the house, and on whether the gang still has the town. */
export const FOLKS = {
  scared: ['Shut the door behind you! They will see the light.', 'My cousin worked that mine. Two floors down, and dark.', 'The powder men light a fuse, then throw. Watch the ground, not the man.', 'Big Amos runs straight and cannot turn. Step aside and let him pass.', 'They hear a shot from a long way off. A shut door keeps it in.', 'I saw them carry the payroll to the cave, up in the corner past the cactus.'],
  calm: ['We could sleep last night. First time in a month.', 'I opened the shutters today. Look at that sun.', 'My girl wants a badge like yours now.', 'You are always welcome here, Sheriff.', 'Heard the saloon has beans again. Real beans.', 'Is the mine safe? No? Then I will wait.'],
}
/** How the place is drawn, by the name in Settings. The first one is this game's own. A style never changes a map, so a save fits all of them. */
export const STYLES = { comic: ['Comic', { art: 'comic' }], toon: ['Toon', { art: 'toon' }], cel: ['Cartoon', { art: 'cel' }], natural: ['Natural', {}], noir: ['Noir', { art: 'toon', noir: 'pulp' }] }
