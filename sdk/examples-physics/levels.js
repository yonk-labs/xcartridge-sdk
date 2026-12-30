// The farm, one shed at a time. A piece is [kind, x, y of its underside], in meters. `shots` is what the catapult gets.
// tools/sdk/physics-levels.mjs finds the `answer` of each level, and a test replays it: [angle, power, tick of the tap].
export const LEVELS = [
  { name: 'The Lean-To', answer: [[200, 600]], hint: 'Drag back, let go. Hit every crow, or bring down what it stands on.', shots: 'pppp', pieces: [
    ['post', 13, 0], ['post', 15.6, 0], ['plank', 14.3, 2], ['crow', 14.3, 2.3], ['crate', 18, 0], ['crow', 18, 1]] },
  { name: 'The Hay Loft', answer: [[150, 900], [100, 600]], hint: 'Hay is light and soft. It moves, but it does not break.', shots: 'ppppp', pieces: [
    ['bale', 12.4, 0], ['bale', 12.4, 1], ['bale', 17.6, 0], ['bale', 17.6, 1], ['beam', 15, 2], ['crate', 15, 0], ['crow', 15, 1], ['bale', 14.4, 2.3], ['crow', 14.4, 3.3], ['crow', 17, 2.3]] },
  { name: 'The Powder Store', answer: [[100, 1000]], hint: 'Somebody keeps powder here. Hit a keg.', shots: 'ppp', pieces: [
    ['stone', 12.5, 0], ['stone', 12.5, 1], ['keg', 13.7, 0], ['stone', 15, 0], ['stone', 15, 1], ['plank', 13.8, 2], ['crow', 13.2, 2.3], ['crow', 14.6, 2.3],
    ['stone', 17.4, 0], ['keg', 17.4, 1], ['plank', 17.4, 1.9], ['crow', 16.8, 2.2], ['crow', 18, 2.2]] },
  { name: 'Melon Season', answer: [[100, 1000, 45]], hint: 'A melon bursts in three. Tap while it flies.', shots: 'mmpm', pieces: [
    ['post', 10.5, 0], ['crate', 10.5, 2], ['crow', 10.5, 3], ['post', 14.2, 0], ['crate', 14.2, 2], ['crow', 14.2, 3], ['post', 17.9, 0], ['crate', 17.9, 2], ['crow', 17.9, 3]] },
  { name: 'The Stone Barn', answer: [[250, 700]], hint: 'Stone will not break. Go over it, or take away what it stands on.', shots: 'pmpp', pieces: [
    ['stone', 12, 0], ['stone', 12, 1], ['stone', 12, 2], ['crate', 16.8, 0], ['crate', 16.8, 1], ['crate', 16.8, 2], ['beam', 14.4, 3], ['crate', 14.4, 0], ['crow', 14.4, 1], ['crow', 13, 3.3], ['crow', 15.8, 3.3], ['stone', 14.4, 3.3], ['crow', 14.4, 4.3]] },
  { name: 'The Woodpile', answer: [[100, 800]], hint: 'Crates break when they are hit hard enough.', shots: 'pppp', pieces: [
    ['crate', 13, 0], ['crate', 14, 0], ['crate', 15, 0], ['crate', 16, 0], ['crate', 13.5, 1], ['crate', 14.5, 1], ['crate', 15.5, 1], ['crate', 14, 2], ['crate', 15, 2], ['crate', 14.5, 3],
    ['crow', 14.5, 4], ['crow', 16.4, 1], ['crow', 12.6, 1]] },
  { name: 'Three Towers', answer: [[150, 900]], hint: 'A tall tower wants to fall. Pick the side.', shots: 'ppm', pieces: [
    ['crate', 11.5, 0], ['post', 11.5, 1], ['crate', 11.5, 3], ['post', 11.5, 4], ['crow', 11.5, 6], ['crate', 15, 0], ['post', 15, 1], ['crate', 15, 3], ['post', 15, 4], ['crow', 15, 6],
    ['stone', 18.5, 0], ['post', 18.5, 1], ['keg', 18.5, 3], ['crate', 18.5, 3.9], ['crow', 18.5, 4.9], ['bale', 16.8, 0], ['crow', 16.8, 1]] },
  { name: 'The King’s Nest', answer: [[150, 1000], [150, 900, 65]], hint: 'The king takes a real beating before he leaves.', shots: 'pmppm', pieces: [
    ['stone', 13, 0], ['stone', 17, 0], ['stone', 13, 1], ['stone', 17, 1], ['beam', 15, 2], ['crate', 13.4, 2.3], ['crate', 16.6, 2.3], ['keg', 15, 0], ['post', 14.2, 2.3], ['post', 15.8, 2.3], ['plank', 15, 4.3], ['king', 15, 4.6],
    ['crow', 15, 2.3], ['crow', 13.4, 3.3], ['crow', 16.6, 3.3], ['bale', 19.2, 0], ['crow', 19.2, 1]] },
]
