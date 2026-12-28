// Deck builder pile state. Cards are OPAQUE string ids (instance or def ids, the game decides);
// card content lives in game data.

export type DeckState = {
  /** End of the array is the TOP of the pile. */
  draw: string[]
  hand: string[]
  discard: string[]
  exhaust: string[]
  energy: number
}

export type DeckRules = { minSize?: number; maxSize?: number; maxCopies?: number }
