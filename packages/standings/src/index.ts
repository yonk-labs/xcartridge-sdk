// packages/standings: fold results into a deterministic league table (configurable points and
// tiebreakers, streaks). Use with fixtures from packages/season-schedule and feed the top seeds to
// buildBracket.

export { table, type MatchResult, type StandingRow, type TableOpts, type Tiebreaker } from './standings.js'
