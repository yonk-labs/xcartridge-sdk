// packages/season-schedule: pre-season fixture lists. Round-robin with configurable meeting counts
// per pair, home/away balance and byes. Rounds are abstract indices with no calendar dependency;
// the caller maps a round to a week or date.

export { type Fixture, type MeetingCountFn } from './types.js'
export { flatMeetingCounts, groupMeetingCounts } from './meetings.js'
export { buildSchedule } from './schedule.js'
export { buildBracket, reportWinner, championOf, type BracketMatch } from './bracket.js'
export * from './round-robin.js'
export * from './dated.js'
export * from './series.js'
