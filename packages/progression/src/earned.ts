import type { PerkDef, PerkModifier, XpState } from './types.js'

export type { PerkDef, PerkModifier }

const assertCurve = (thresholds: number[]): void => {
  for (let i = 0; i < thresholds.length; i++) {
    if (thresholds[i] <= (i === 0 ? 0 : thresholds[i - 1])) {
      throw new Error(`progression: thresholds must be strictly increasing and positive (index ${i})`)
    }
  }
}

/** Level for a total-xp amount: the count of thresholds reached. Level 0 = start. */
export const levelOf = (xp: number, thresholds: number[]): number => {
  assertCurve(thresholds)
  let level = 0
  for (const t of thresholds) if (xp >= t) level++
  return level
}

/** Add xp, recompute level. Non-throwing for normal play; curve errors throw. */
export const grantXp = (
  state: XpState,
  amount: number,
  thresholds: number[],
): { state: XpState; leveledUp: boolean } => {
  const xp = state.xp + amount
  const level = levelOf(xp, thresholds)
  return { state: { xp, level }, leveledUp: level > state.level }
}

const isAvailable = (def: PerkDef, taken: string[], level: number): boolean =>
  !taken.includes(def.id) &&
  level >= (def.minLevel ?? 0) &&
  (def.requires ?? []).every(r => taken.includes(r))

/** Perks takeable right now (not taken, level + prereqs met), in defs order. */
export const availablePerks = (defs: PerkDef[], taken: string[], level: number): PerkDef[] =>
  defs.filter(d => isAvailable(d, taken, level))

/** New taken list, or null when the perk isn't available (normal play). Unknown id throws. */
export const takePerk = (defs: PerkDef[], taken: string[], id: string, level: number): string[] | null => {
  const def = defs.find(d => d.id === id)
  if (!def) throw new Error(`progression: unknown perk "${id}"`)
  return isAvailable(def, taken, level) ? [...taken, id] : null
}

/** Taken perks as named modifier sources, in taken order — feed composeEffects. */
export const perkModifiers = (
  defs: PerkDef[],
  taken: string[],
): { source: string; mods: PerkModifier[] }[] =>
  taken.map(id => {
    const def = defs.find(d => d.id === id)
    if (!def) throw new Error(`progression: unknown perk "${id}"`)
    return { source: def.id, mods: def.mods }
  })
