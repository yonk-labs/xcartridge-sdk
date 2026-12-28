// MissionsConfig is the data contract a game provides. Declare your missions once;
// `validateMissionsConfig` is the build-time check that reports every problem by path.

// The mission list format and its validator.
import { type Requirement } from './requirement.js'
import { type Mission } from './types.js'

export type MissionsConfig = { missions: Mission[] }

export type ValidationResult = { ok: boolean; errors: string[] }

const checkRequirement = (r: Requirement, prefix: string, errors: string[]): void => {
  if ('all' in r) r.all.forEach((x, i) => checkRequirement(x, `${prefix}.all[${i}]`, errors))
  else if ('any' in r) r.any.forEach((x, i) => checkRequirement(x, `${prefix}.any[${i}]`, errors))
  else if ('not' in r) checkRequirement(r.not, `${prefix}.not`, errors)
  else if ('flag' in r) {
    if (!r.flag) errors.push(`${prefix}: flag requirement needs a flag name`)
  } else if ('metric' in r) {
    if (r.gte === undefined && r.lte === undefined && r.eq === undefined) errors.push(`${prefix}: metric "${r.metric}" needs gte/lte/eq`)
  } else errors.push(`${prefix}: unrecognized requirement`)
}

/** Checks a mission list and returns whether it is valid along with every error found. */
export const validateMissionsConfig = (cfg: MissionsConfig): ValidationResult => {
  const errors: string[] = []
  if (!cfg.missions?.length) errors.push('missions: declare at least one')

  const ids = new Set<string>()
  for (const m of cfg.missions ?? []) {
    const prefix = `missions["${m.id}"]`
    if (!m.id) errors.push('missions: every mission needs an id')
    else if (ids.has(m.id)) errors.push(`missions: duplicate id "${m.id}"`)
    else ids.add(m.id)

    if (!m.label) errors.push(`${prefix}: label is required`)

    if (m.goal.kind === 'state') checkRequirement(m.goal.requirement, `${prefix}.goal.requirement`, errors)
    else if (m.goal.kind === 'counter') {
      if (!m.goal.counterKey) errors.push(`${prefix}.goal: counterKey is required`)
      if (!(m.goal.target > 0)) errors.push(`${prefix}.goal: target must be > 0`)
    } else errors.push(`${prefix}.goal: unrecognized kind`)

    const { resources, packs, cards, flags } = m.reward
    if (!resources && !packs && !cards?.length && !flags?.length) errors.push(`${prefix}.reward: grants nothing (declare resources/packs/cards/flags)`)

    if (m.tier !== undefined && !m.family) errors.push(`${prefix}: tier set without a family`)
    if (m.availableFrom !== undefined && m.availableUntil !== undefined && m.availableFrom > m.availableUntil)
      errors.push(`${prefix}: availableFrom is after availableUntil`)
  }

  return { ok: errors.length === 0, errors }
}
