// Clubs, names and the numbers a designer would want to change.

// lift moves every rating at the start of a career. It is the difficulty of the club.
export const CLUBS = {
  orcas: { town: 'Northsound', name: 'Orcas', color: '#7cc4f0', lift: 4, start: 'Easy start', note: 'The best squad in the league. The owner expects a final.' },
  storm: { town: 'Thunder Reach', name: 'Storm', color: '#a77be0', lift: 2.5, start: 'Easy start', note: 'Strong and ready to win now.' },
  gulls: { town: 'Greywick', name: 'Gulls', color: '#f2b632', lift: 0.5, start: 'Fair start', note: 'A steady club with room to grow.' },
  waves: { town: 'Marram Bay', name: 'Waves', color: '#35c2c1', lift: 0.5, start: 'Fair start', note: 'Average today. One good trade from the playoffs.' },
  lights: { town: 'Candle Point', name: 'Lights', color: '#f3e2b8', lift: 0, start: 'Fair start', note: 'Could finish second or seventh.' },
  pines: { town: 'Tarn Hill', name: 'Pines', color: '#4fbf78', lift: -1, start: 'Fair start', note: 'A small club that has to spend well.' },
  anchors: { town: 'Ironquay', name: 'Anchors', color: '#f0883a', lift: -2.5, start: 'Hard start', note: 'Weak squad, patient owner.' },
  crabs: { town: 'Saltmouth', name: 'Crabs', color: '#ee5a52', lift: -4, start: 'Hard start', note: 'Last place last year. Build it from the bottom.' },
}
export const CLUB_IDS = Object.keys(CLUBS)

export const POSITIONS = { G: 'Guard', W: 'Wing', B: 'Big' }
export const SKILLS = { in: 'Inside', out: 'Outside', pass: 'Passing', def: 'Defense', sta: 'Stamina' }
// How much each skill counts toward the rating. Stamina is shown on its own.
export const WEIGHTS = {
  G: { in: 0.18, out: 0.34, pass: 0.28, def: 0.2 },
  W: { in: 0.26, out: 0.3, pass: 0.14, def: 0.3 },
  B: { in: 0.4, out: 0.08, pass: 0.1, def: 0.42 },
}

// One drill for the whole squad between games. It builds one skill slowly and costs legs.
export const DRILLS = {
  rest: { name: 'Day off', text: 'Nobody learns, everybody recovers.' },
  in: { name: 'Finishing', text: 'Inside shots. Best for Bigs and Wings.' },
  out: { name: 'Shooting', text: 'Outside shots. Best for Guards and Wings.' },
  pass: { name: 'Passing', text: 'Fewer lost balls and better looks.' },
  def: { name: 'Defense', text: 'Harder shots for them. Useful for everyone.' },
  sta: { name: 'Running', text: 'Stamina. Legs last longer in every game.' },
}
export const TRAINING = { men: 2, squad: 0.15, extra: 0.45, squadCost: 3, extraCost: 3 }

// share: how often a shot is taken inside. turn: extra lost balls. shot: better looks. tire: how fast legs go.
export const ATTACKS = {
  motion: { name: 'Move the ball', text: 'Safe against any defense. Good passers find better shots, poor ones lose the ball.', share: 0.54, turn: 0.015, shot: 0, tire: 1 },
  inside: { name: 'Feed the Bigs', text: 'Three shots in four are close to the rim. Poor against a packed paint.', share: 0.75, turn: 0, shot: 0, tire: 1 },
  deep: { name: 'Shoot from deep', text: 'Two shots in three are worth 3 points. Poor when they chase shooters.', share: 0.34, turn: 0, shot: 0, tire: 1 },
  run: { name: 'Run the floor', text: 'Quick, easy shots. More lost balls and everyone tires fast.', share: 0.6, turn: 0.025, shot: 0.032, tire: 1.35 },
}
export const DEFENSES = {
  man: { name: 'Stay with your man', text: 'No weak spot and no surprise.', in: 0, out: 0, turn: 0, tire: 1 },
  paint: { name: 'Pack the paint', text: 'Closes the rim. Leaves shooters open from deep.', in: -0.065, out: 0.04, turn: 0, tire: 1 },
  chase: { name: 'Chase shooters', text: 'Closes the 3 point line. Leaves the rim open.', in: 0.05, out: -0.05, turn: 0, tire: 1 },
  press: { name: 'Press all over', text: 'Steals more balls, gives easier shots and tires your side.', in: 0.03, out: 0.02, turn: 0.075, tire: 1.35 },
}
// starter: the part of the game a starter plays. bench: the same for the next men, best first.
export const ROTATIONS = {
  short: { name: 'Lean on starters', text: 'Starters play about 27 of 32 minutes.', starter: 0.85, bench: [0.33, 0.25, 0.17] },
  even: { name: 'Even', text: 'Starters play about 23 minutes.', starter: 0.72, bench: [0.45, 0.4, 0.32, 0.23] },
  deep: { name: 'Use the bench', text: 'Starters play about 19 minutes and stay fresh.', starter: 0.6, bench: [0.5, 0.45, 0.42, 0.35, 0.28] },
}

export const CAP = 88, MIN_PAY = 1, MAX_YEARS = 3
export const ROSTER = { min: 8, max: 12, usual: 10 }
export const ROUNDS = 14, DEADLINE = 9, FIRST_YEAR = 2031

export const FIRST = `Abel Ansel Arlo Aziz Bashir Beck Bram Cael Cato Cedric Cillian Corin Dario Davi Desh Dov Eamon Ebo Elio Emeka Enzo Ewan Farid Finn Gael Goran Hale Hugo Idris Ilya Isko Jabari Jago Jonah Joss Kado Kai Kellan Kofi Lando Leif Lucan Mako Malik Marek Mateo Milo Nico Niall Obi Odin Omar Oren Otto Pavel Quill Rafe Rohan Rune Sami Seth Silas Soren Tariq Teo Tobin Uri Vance Wim Yuki Yusuf Zane`.split(' ')
export const LAST = `Abernale Adewine Amberley Arkwell Bakari Barlowe Bellweather Birch Blackmoor Brannoc Brightwater Calloway Carrick Castellane Copperfield Corrigale Cragmoor Dabrowe Dacosta Danforth Delmare Demirel Drummore Duskin Eastwick Ekundare Elmhurst Fairwind Falk Farrow Fenwick Ferro Foxglove Galloway Garnett Glasswater Goldfinch Greaves Hadley Halvorsen Harrowgate Hathersage Hollins Ibarren Inkpen Ironside Jessamy Juhl Kaplane Kestrel Kingsley Kirkwall Lanternby Larkspur Lindqvane Lockwood Longshore Mabry Marchetta Marlowe Mbekani Merryfield Moorcroft Nakatani Nightingale Norcliffe Oakhanger Okonjola Osprey Pallister Pemberly Pettigrew Quarrie Quillon Rainford Ravenhill Redfern Rockaway Rosewarne Sandoval Sefton Selassane Shoreditch Skerry Sorrell Stavros Stillwater Strand Summerlin Tamsin Tanakura Thistlewood Thorne Tidewell Trelawney Umber Valerian Varga Wainscott Westerly Whitlock Wilder Winterborn Wolfe Wren Yarrow Zamorin Zeller`.split(' ')

export const INJURIES = ['a sore ankle', 'a tight hamstring', 'a jammed finger', 'a bruised knee', 'a stiff back']
