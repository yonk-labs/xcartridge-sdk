// packages/builds: run build-crafting from any source. Cards, relics and boons share one tagged
// modifier model, so a crossover roguelite gets set bonuses across them without a second code path.

export { type BuildSource, type BuildState, type SetBonus } from './types.js'
export { emptyBuild, canAcquire, acquire, buildModifiers } from './build.js'
export { tagCounts, activeBonuses, bonusModifiers, validateBonuses } from './synergy.js'
export { offerChoices, type OfferOpts } from './offer.js'
