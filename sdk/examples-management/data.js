// Everything a player reads about in the market: trades, weather, fairs, projects, rivals, visitors with questions.
// Numbers here are the whole balance. rules.js and town.js only apply them.
export const YEAR = 48, SEASON = 12, MONTH = 28, LAST_DAY = YEAR * 7
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter']
// How many people come through a gate, by season.
export const SEASON_CROWD = [1, 1.12, 1, 0.88]

// buys: how many of 100 passers-by stop. spend: coins each. loyal: share of the custom that comes for the
// stall itself and not because the pitch is busy. fame: how much a stall gains once the town knows it (12 weeks).
export const TRADES = {
  bread: { name: 'Bakery', short: 'Bread', fit: 100, buys: 22, spend: 1.2, loyal: 0, fame: 0.15, season: [1, 0.95, 1.05, 1.1], weekend: [1, 1], hint: 'Lives off the crowd. Steady all year.' },
  flower: { name: 'Florist', short: 'Flowers', fit: 120, buys: 18, spend: 1.6, loyal: 0, fame: 0.2, season: [1.5, 1.25, 0.75, 0.4], weekend: [0.75, 1.9], hint: 'Weekends and spring. Poor in winter.' },
  tin: { name: 'Tinsmith', short: 'Tin', fit: 140, buys: 11, spend: 2.1, loyal: 0.7, fame: 1.1, season: [1, 1, 1.05, 1], weekend: [1, 1], hint: 'Slow start. Grows as its name spreads, on any pitch.' },
  cheese: { name: 'Cheesemonger', short: 'Cheese', fit: 150, buys: 14, spend: 1.95, loyal: 0.2, fame: 0.4, season: [0.95, 0.9, 1.5, 1.2], weekend: [1, 1.2], hint: 'Best beside bread, and in autumn.' },
  book: { name: 'Bookseller', short: 'Books', fit: 160, buys: 9, spend: 2.9, loyal: 0.45, fame: 0.5, season: [0.9, 0.75, 1.2, 1.4], weekend: [1, 1.1], hint: 'Likes rain, winter and quiet neighbours.' },
  fish: { name: 'Fishmonger', short: 'Fish', fit: 130, buys: 17, spend: 1.75, loyal: 0, fame: 0.2, season: [1.15, 0.8, 1.05, 1.2], weekend: [1.05, 0.9], hint: 'Best by the open river gate. Hates heat. Smells.' },
  toy: { name: 'Toymaker', short: 'Toys', fit: 170, buys: 11, spend: 2.4, loyal: 0.1, fame: 0.3, season: [0.8, 1.1, 0.9, 1.9], weekend: [0.8, 1.7], hint: 'Fairs, weekends and winter gifts.' },
  tea: { name: 'Tea stall', short: 'Tea', fit: 140, buys: 16, spend: 1.5, loyal: 0.1, fame: 0.3, season: [0.95, 0.75, 1.2, 1.45], weekend: [1, 1.25], hint: 'Earns more with every stall around it.' },
}
// serves: customers a day before people give up and walk on. cost: times the price of the first fit-out.
export const LEVELS_UP = [
  { name: 'Small stall', serves: 16, custom: 1, wage: 5, cost: 0 },
  { name: 'Fine stall', serves: 27, custom: 1.15, wage: 13, cost: 5 },
  { name: 'Famous stall', serves: 40, custom: 1.3, wage: 25, cost: 14 },
]
// A neighbour is a stall within two tiles. [who, next to whom, change].
export const NEIGHBOURS = [
  ['cheese', 'bread', 1.35], ['bread', 'tea', 1.12], ['book', 'tea', 1.2], ['tea', 'book', 1.15], ['flower', 'tea', 1.15], ['toy', 'bread', 1.1],
  ['book', 'tin', 0.8], ['tea', 'tin', 0.88], ['book', 'toy', 0.88], ['tea', 'fish', 0.82], ['flower', 'fish', 0.85], ['cheese', 'fish', 0.9],
]
// Weather lasts a week. crowd is for everybody, the rest per trade.
export const SKIES = {
  sun: { name: 'Sunny', crowd: 1.1, flower: 1.15, book: 0.9 },
  cloud: { name: 'Cloudy', crowd: 1 },
  rain: { name: 'Rainy', crowd: 0.75, flower: 0.75, book: 1.6, tea: 1.4, toy: 0.85 },
  heat: { name: 'Hot', crowd: 0.92, fish: 0.6, cheese: 0.75, flower: 0.85, tea: 0.8, bread: 0.95 },
  snow: { name: 'Snowy', crowd: 0.78, tea: 1.4, toy: 1.25, book: 1.2, flower: 0.6 },
}
export const SKY_ODDS = [['sun', 'cloud', 'cloud', 'rain', 'rain'], ['sun', 'sun', 'cloud', 'heat', 'heat', 'rain'], ['sun', 'cloud', 'cloud', 'rain', 'rain'], ['cloud', 'cloud', 'snow', 'snow', 'rain', 'sun']]
// Each fair fills one week. It falls on `week` or up to two weeks later.
export const FAIRS = [
  { id: 'blossom', name: 'Blossom Fair', week: 5, crowd: 1.35, stars: { flower: 1.6, tea: 1.3 } },
  { id: 'smiths', name: 'Smiths Day', week: 9, crowd: 1.2, stars: { tin: 1.8, bread: 1.2 } },
  { id: 'midsummer', name: 'Midsummer Fair', week: 14, crowd: 1.45, stars: { toy: 1.5, flower: 1.4 } },
  { id: 'regatta', name: 'River Regatta', week: 19, crowd: 1.2, river: 2, stars: { fish: 1.6, bread: 1.3 } },
  { id: 'harvest', name: 'Harvest Fair', week: 26, crowd: 1.4, stars: { cheese: 1.7, bread: 1.4 } },
  { id: 'lantern', name: 'Lantern Week', week: 32, crowd: 1.1, lamps: 1.4, stars: { book: 1.5, tin: 1.4 } },
  { id: 'frost', name: 'Frost Fair', week: 39, crowd: 1.4, stars: { tea: 1.6, fish: 1.3 } },
  { id: 'gifts', name: 'Gift Market', week: 44, crowd: 1.35, stars: { toy: 1.8, book: 1.4, cheese: 1.2 } },
]
// What the town talks about. Each season two trades are in fashion and two are out of it. Shown a season ahead.
export const FASHION = { in: 1.5, out: 0.5 }
// Things to build for the whole street. A `spot` project stands on a square and helps stalls within three tiles.
export const PROJECTS = {
  gate: { name: 'River gate', cost: 600, hint: 'A second crowd walks in from the river.' },
  north: { name: 'North yard', cost: 140, hint: 'Paves a lane to two cheap pitches.' },
  south: { name: 'South yard', cost: 140, hint: 'Paves a lane to two cheap pitches.' },
  well: { name: 'Well', cost: 650, spot: true, mood: 8, near: 1.1, hint: 'Mood +8. Stalls near it sell 10% more. Heat harms nobody near it.' },
  puppets: { name: 'Puppet stage', cost: 800, spot: true, mood: 3, near: 1, toy: 1.35, weekend: 1.25, hint: 'Weekend crowd +25% for all. Toys near it sell 35% more.' },
  linden: { name: 'Linden tree', cost: 450, spot: true, mood: 6, near: 1, shade: { tea: 1.25, flower: 1.25, book: 1.25 }, hint: 'Mood +6. Tea, flowers and books near it sell 25% more.' },
  lamps: { name: 'Street lamps', cost: 1200, mood: 3, evening: [1.04, 1, 1.18, 1.3], hint: 'Evening trade: +18% in autumn, +30% in winter.' },
  stones: { name: 'New paving', cost: 1500, mood: 3, hint: 'People walk further. Pitches far from a gate see more of them.' },
}
export const CRIER = { name: 'Town crier', cost: 60, more: 30, days: 7, crowd: 1.25, hint: 'Crowd +25% for 7 days. Each call costs 30 more than the last.' }

// Houses on the corners. Each pays rent to its owner, and at the end of the year it counts for more than it cost.
export const HOUSES = [
  { name: "The baker's house", cost: 2400, pays: 60 }, { name: 'The tall house', cost: 3200, pays: 80 },
  { name: 'The ferry house', cost: 4200, pays: 110 }, { name: 'The gate house', cost: 5500, pays: 145 },
  { name: 'The blue house', cost: 7500, pays: 200 }, { name: 'The old mint', cost: 10000, pays: 270 },
]
export const HOUSE_COUNTS = 1.2

export const RIVALS = {
  merchant: { name: 'Corvin', title: 'Corvin the merchant', aim: 'Wants the pitches with the biggest crowd.', trades: ['toy', 'cheese', 'book'], first: 3 },
  fishwife: { name: 'Marta', title: 'Marta the fishwife', aim: 'Wants the river end, and hands from your stalls.', trades: ['fish', 'bread', 'tea'], first: 7 },
  sly: { name: 'Fenwick', title: 'Fenwick the dealer', aim: 'Copies your best trade and sells it cheaper.', trades: ['tin', 'flower', 'bread'], first: 5 },
}
// pace: coins a week each rival earns away from the Row, growing through the year. gap: weeks between their moves.
export const LEVELS = {
  easy: { name: 'Easy', text: 'Poorer rivals who plot less often. Coin targets 25% lower.', cash: 580, rent: 1, pace: 690, gap: 8, goal: 0.75, hold: 2 },
  normal: { name: 'Normal', text: 'A fair year. You will need to plan ahead.', cash: 560, rent: 1, pace: 835, gap: 6, goal: 1, hold: 2 },
  hard: { name: 'Hard', text: 'Rich rivals who plot more often. Coin targets 20% higher.', cash: 540, rent: 1.02, pace: 955, gap: 5, goal: 1.2, hold: 3 },
}

// One target a season, one of two kinds. n is scaled by the level for coins only.
export const GOALS = [
  [{ kind: 'earn', n: 5500 }, { kind: 'trades', n: 6 }],
  [{ kind: 'earn', n: 22000 }, { kind: 'mood', n: 58 }],
  [{ kind: 'earn', n: 29000 }, { kind: 'fine', n: 7 }],
  [{ kind: 'earn', n: 31000 }, { kind: 'mood', n: 62 }],
]
export const GOAL_PRIZE = [300, 900, 1600, 2500]

// Visitors with a question. `do` is data, so the words on a button are made from the effect itself and cannot disagree.
//   cash: coins, grows with the season. mood: points. crowd: [times, weeks]. trade: [times, weeks] for the stall named.
//   weeks: the stall's name grows by so many weeks. rent: [times, weeks]. rival: [who, coins]. delay: [who, weeks].
//   odds: [chance, do, otherwise] is the only hidden thing, and the chance is shown.
// The last choice always costs nothing now, so nobody can be stuck.
export const EVENTS = [
  { id: 'scales', name: 'Old scales', who: 'inspector', text: 'These scales look old. I could test them, or you could buy new ones today.', choices: [
    ['Buy new scales', { cash: -45, mood: 4 }], ['Let him test them', { odds: [0.55, { mood: 2 }, { cash: -110, mood: -5 }] }]] },
  { id: 'lane', name: 'Fire lane', who: 'inspector', text: 'Crates block the fire lane. Clear them this week, or pay the fine.', choices: [
    ['Pay the fine', { cash: -80 }], ['Close early and clear it', { crowd: [0.85, 1], mood: 5 }]] },
  { id: 'licence', name: 'Late licence', who: 'inspector', text: 'A late licence would let the gates stay open until nine.', choices: [
    ['Buy the licence', { cash: -110, crowd: [1.18, 3] }], ['Close at the usual hour', {}]] },
  { id: 'water', name: 'High water', who: 'inspector', from: 24, needs: 'gate', text: 'The river is high. Sandbags, or we hope for the best?', choices: [
    ['Pay for sandbags', { cash: -90 }], ['Hope', { odds: [0.5, { mood: 1 }, { crowd: [0.75, 2], mood: -4 }] }]] },
  { id: 'roof', name: 'Leaking awning', who: 'landlady', needs: 'stall', text: 'The awning on your {stall} leaks. My nephew can mend it today.', choices: [
    ['Mend it', { cash: -65 }], ['Put a bucket under it', { trade: [0.75, 3] }]] },
  { id: 'soup', name: 'Soup kitchen', who: 'landlady', text: 'My soup kitchen needs bread and cheese for the week. Can the Row help?', choices: [
    ['Fill the baskets', { cash: -70, mood: 9 }], ['Give a little', { cash: -25, mood: 3 }], ['Not this week', { mood: -4 }]] },
  { id: 'early', name: 'Rent paid early', who: 'landlady', text: 'Pay me something now, dear, and I will ask for less rent until I have earned it back.', choices: [
    ['Pay early', { cash: -120, rent: [0.65, 8] }], ['Keep to the lease', {}]] },
  { id: 'pupil', name: 'A new pupil', who: 'landlady', needs: 'stall', text: 'My niece is good with people. She could learn at your {stall}.', choices: [
    ['Take her on', { cash: -60, weeks: 5 }], ['No room now', {}]] },
  { id: 'play', name: 'The lute player', who: 'musician', text: 'I know forty songs. Hire me for two weeks, or let me play for my hat.', choices: [
    ['Hire him', { cash: -60, crowd: [1.15, 2], mood: 3 }], ['Let him try for his hat', { odds: [0.5, { crowd: [1.1, 1], mood: 3 }, { mood: -4 }] }], ['Send him on', {}]] },
  { id: 'song', name: 'Song about the stall', who: 'musician', needs: 'stall', text: 'I wrote a song about your {stall}. Shall I sing it at every inn?', choices: [
    ['Pay for the song', { cash: -55, trade: [1.3, 4] }], ['Too embarrassing', {}]] },
  { id: 'wedding', name: 'Wedding dance', who: 'musician', text: 'A wedding party wants to dance on the Row. Shall we pay for the band?', choices: [
    ['Pay for the band', { cash: -100, crowd: [1.2, 1], mood: 9 }], ['Let them dance without one', { mood: 2 }]] },
  { id: 'bulk', name: 'Sold-out shelves', who: 'merchant', needs: 'stall', text: 'I will take the best stock from your {stall}. Good money, today.', choices: [
    ['Sell it to him', { cash: 130, trade: [0.6, 2], rival: ['merchant', 150] }], ['Keep it for the town', { mood: 2 }]] },
  { id: 'wager', name: 'The wager', who: 'merchant', text: 'A wager between traders. My horse against the baker\'s donkey?', choices: [
    ['Take the bet', { odds: [0.5, { cash: 120, rival: ['merchant', -120] }, { cash: -120, rival: ['merchant', 120] }] }], ['I only bet on bread', {}]] },
  { id: 'boat', name: 'Marta\'s boat', who: 'fishwife', text: 'My boat took a rock. Help me and I will leave your street alone for a while.', choices: [
    ['Pay for the repair', { cash: -90, mood: 5, delay: ['fishwife', 8] }], ['Wish her luck', { rival: ['fishwife', -80] }]] },
  { id: 'supper', name: 'The long table', who: 'fishwife', text: 'One long table, the whole street, fish for everyone. Share the bill?', choices: [
    ['Share the bill', { cash: -85, crowd: [1.25, 1], mood: 5, rival: ['fishwife', 80] }], ['Let her host alone', { rival: ['fishwife', 40] }]] },
  { id: 'cheap', name: 'Cheap stock', who: 'sly', needs: 'stall', text: 'Stock for your {stall}. Very cheap. Please do not ask where it is from.', choices: [
    ['Take it', { odds: [0.6, { cash: 150 }, { cash: -130, mood: -8 }] }], ['Show him the gate', { mood: 2 }]] },
  { id: 'rumour', name: 'Nasty rumour', who: 'sly', needs: 'stall', text: 'Have you heard what they say about your {stall}? I could make them stop.', choices: [
    ['Pay him to stop', { cash: -60, rival: ['sly', 60] }], ['Give free samples', { cash: -30, trade: [0.9, 1], mood: 3 }], ['Ignore it', { trade: [0.7, 3] }]] },
  { id: 'papers', name: 'Lost papers', who: 'sly', needs: 'plan', text: 'I know what your rivals plan. For a price, one plan gets lost on the way.', choices: [
    ['Pay him', { cash: -80, lose: true, mood: -2 }], ['Play fair', { mood: 1 }]] },
]
// Coins in an event grow with the size of the business.
export const EVENT_SCALE = [1, 1.8, 2.8, 3.6]
