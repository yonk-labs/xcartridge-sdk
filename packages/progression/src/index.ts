// packages/progression: per-entity progression. Earned (xp, levels and perks with prerequisites,
// exported as modifier sources for composeEffects) and drifted (age and potential development curves
// with optional seeded noise).

export { type PerkDef, type PerkModifier, type XpState, type DevelopConfig } from './types.js'
export { levelOf, grantXp, availablePerks, takePerk, perkModifiers } from './earned.js'
export { develop } from './develop.js'
