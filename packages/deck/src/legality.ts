// Deck-list legality (TCG deck editor / run deck): size bounds + copy caps.
// Non-throwing — an illegal deck is normal play, the UI shows the errors.
import type { DeckRules } from './types.js'

export type DeckValidation = { valid: boolean; errors: string[] }

/** Checks deck size and copy limits and returns whether it is valid along with any errors. */
export const validateDeck = (cards: string[], rules: DeckRules): DeckValidation => {
  const errors: string[] = []
  if (rules.minSize !== undefined && cards.length < rules.minSize) {
    errors.push(`deck has ${cards.length} cards, min is ${rules.minSize}`)
  }
  if (rules.maxSize !== undefined && cards.length > rules.maxSize) {
    errors.push(`deck has ${cards.length} cards, max is ${rules.maxSize}`)
  }
  if (rules.maxCopies !== undefined) {
    const counts = new Map<string, number>()
    for (const c of cards) counts.set(c, (counts.get(c) ?? 0) + 1)
    for (const [card, count] of counts) {
      if (count > rules.maxCopies) errors.push(`${count} copies of "${card}", max is ${rules.maxCopies}`)
    }
  }
  return { valid: errors.length === 0, errors }
}
