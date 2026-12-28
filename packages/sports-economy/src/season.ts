export type SeasonPhase = 'preseason' | 'regular' | 'playoffs' | 'review' | 'draft' | 'free-agency'
export type SeasonState = { year: number; phase: SeasonPhase; history: { year: number; phase: SeasonPhase }[] }
export type SeasonAction = 'play' | 'trade' | 'draft' | 'sign' | 'lineup'
const phases: SeasonPhase[] = ['preseason', 'regular', 'playoffs', 'review', 'draft', 'free-agency']

/** Returns a new season in the preseason for the given year. */
export function createSeason(year: number): SeasonState {
  if (!Number.isSafeInteger(year)) throw new Error('Season year must be an integer')
  return { year, phase: 'preseason', history: [] }
}

/** Caller proves sport-specific completion (all fixtures, selections, etc.). */
export function advanceSeason(state: SeasonState, options: { ready: boolean }): { ok: true; value: SeasonState } | { ok: false; reason: 'PHASE NOT COMPLETE' } {
  const index = phases.indexOf(state.phase)
  if (index < 0) throw new Error('Unknown season phase')
  if (!options.ready) return { ok: false, reason: 'PHASE NOT COMPLETE' }
  return { ok: true, value: { year: state.year + (index === phases.length - 1 ? 1 : 0), phase: phases[(index + 1) % phases.length], history: [...state.history.map(h => ({ ...h })), { year: state.year, phase: state.phase }] } }
}

/** Deadline is exclusive: trading closes at that regular-season round. */
export function seasonActionAllowed(state: SeasonState, action: SeasonAction, options: { round?: number; tradeDeadline?: number } = {}): boolean {
  if (action === 'draft') return state.phase === 'draft'
  if (action === 'play') return ['preseason', 'regular', 'playoffs'].includes(state.phase)
  if (action === 'lineup') return true
  if (action === 'sign') return state.phase !== 'playoffs'
  if (state.phase === 'playoffs') return false
  if (state.phase === 'regular' && options.tradeDeadline !== undefined) {
    if (!Number.isSafeInteger(options.round) || options.round! < 0 || !Number.isSafeInteger(options.tradeDeadline) || options.tradeDeadline < 0) throw new Error('Trade deadline requires valid round indices')
    return options.round! < options.tradeDeadline
  }
  return true
}
