// Meeting-count helpers, two shapes of MeetingCountFn: flat round-robin (uniform count) and
// division/conference (same-group pairs meet more often). Compose your own for anything fancier.

import { type MeetingCountFn } from './types.js'

const assertCount = (value: number, name: string): void => {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a non-negative integer, got ${value}`)
  }
}

/** Every pair meets exactly `timesPerPair` times. Flat round-robin. */
export const flatMeetingCounts = (timesPerPair: number): MeetingCountFn => {
  assertCount(timesPerPair, 'timesPerPair')
  return () => timesPerPair
}

/**
 * Division/conference shape: pairs in the same group meet `sameGroup` times,
 * pairs in different groups meet `differentGroup` times. Throws at query
 * time if a participant is missing from `groupOf`.
 */
export const groupMeetingCounts = (
  groupOf: Map<string, string>,
  sameGroup: number,
  differentGroup: number
): MeetingCountFn => {
  assertCount(sameGroup, 'sameGroup')
  assertCount(differentGroup, 'differentGroup')
  return (a, b) => {
    const ga = groupOf.get(a)
    if (ga === undefined) throw new Error(`groupMeetingCounts: participant "${a}" is missing from groupOf`)
    const gb = groupOf.get(b)
    if (gb === undefined) throw new Error(`groupMeetingCounts: participant "${b}" is missing from groupOf`)
    return ga === gb ? sameGroup : differentGroup
  }
}
