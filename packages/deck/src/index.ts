// packages/deck: the deck builder fight loop (draw, hand, discard and exhaust piles, seeded
// shuffle when the draw pile empties, energy) and deck-list legality. Cards are opaque ids; your
// game supplies the card content.

export { type DeckState, type DeckRules } from './types.js'
export { startCombat, draw, play, discardHand, gainEnergy } from './piles.js'
export { validateDeck, type DeckValidation } from './legality.js'
