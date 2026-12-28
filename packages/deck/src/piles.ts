// The fight loop core of a deck builder: draw, hand, discard and exhaust piles with seeded
// shuffle-on-empty, an energy budget, and a play action that returns null instead of throwing.
import type { DeckState } from './types.js'

type Rng = () => number

const shuffled = (rng: Rng, arr: string[]): string[] => {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** A fresh fight: the whole deck shuffled into the draw pile. */
export const startCombat = (deck: string[], energy: number, rng: Rng): DeckState => {
  if (energy < 0) throw new Error('deck: energy must be >= 0')
  return { draw: shuffled(rng, deck), hand: [], discard: [], exhaust: [], energy }
}

/**
 * Draw up to n cards (top = END of draw array). When the draw pile empties and
 * the discard has cards, the discard is shuffled in (seeded) and drawing
 * continues. Stops early when both piles are empty or the hand hits handLimit.
 */
export const draw = (state: DeckState, n: number, rng: Rng, opts: { handLimit?: number } = {}): DeckState => {
  if (!Number.isInteger(n) || n < 0) throw new Error('deck: draw count must be a non-negative integer')
  const limit = opts.handLimit ?? Infinity
  let drawPile = [...state.draw]
  let discard = [...state.discard]
  const hand = [...state.hand]
  for (let i = 0; i < n && hand.length < limit; i++) {
    if (drawPile.length === 0) {
      if (discard.length === 0) break
      drawPile = shuffled(rng, discard)
      discard = []
    }
    hand.push(drawPile.pop()!)
  }
  return { ...state, draw: drawPile, hand, discard }
}

/**
 * Play a card from hand: spend energy, route it to discard (default) or
 * exhaust. Null when the card isn't in hand or energy is short (normal play).
 */
export const play = (
  state: DeckState,
  cardId: string,
  cost: number,
  opts: { to?: 'discard' | 'exhaust' } = {},
): DeckState | null => {
  const idx = state.hand.indexOf(cardId)
  if (idx < 0 || state.energy < cost) return null
  const hand = [...state.hand.slice(0, idx), ...state.hand.slice(idx + 1)]
  const to = opts.to ?? 'discard'
  return {
    ...state,
    hand,
    energy: state.energy - cost,
    discard: to === 'discard' ? [...state.discard, cardId] : state.discard,
    exhaust: to === 'exhaust' ? [...state.exhaust, cardId] : state.exhaust,
  }
}

/** End of turn: the whole hand goes to the discard pile. */
export const discardHand = (state: DeckState): DeckState => ({
  ...state,
  hand: [],
  discard: [...state.discard, ...state.hand],
})

/** Gain (or, negative n, lose — floored at 0) energy. */
export const gainEnergy = (state: DeckState, n: number): DeckState => ({
  ...state,
  energy: Math.max(0, state.energy + n),
})
