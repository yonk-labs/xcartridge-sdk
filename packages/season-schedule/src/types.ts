// packages/season-schedule core types. Fixtures use abstract round indices; the caller maps a round
// to a calendar week or anything else.

export type Fixture = {
  round: number // 0-based abstract round index
  home: string // participant id
  away: string // participant id
}

/**
 * How many times a given unordered pair meets over the season.
 * Called exactly once per unordered pair; argument order follows the
 * participants array (a appears before b). Must return a non-negative
 * integer (0 = these two never meet). (b, a) is never asked.
 */
export type MeetingCountFn = (a: string, b: string) => number
