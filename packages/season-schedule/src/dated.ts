import type { Fixture } from './types.js'

/** Integer calendar days, with no wall-clock or timezone dependency. */
export type DatedFixture = Fixture & { id: string; day: number; completed?: boolean }
export type CalendarOptions = { startDay: number; endDay?: number; minRestDays?: number; blackoutDays?: readonly number[] }
export type CalendarIssue = { code: 'INVALID_FIXTURE' | 'OUTSIDE_SEASON' | 'BLACKOUT' | 'DOUBLE_BOOKED' | 'REST'; fixtureId: string; teamId?: string }
function optionsOf(options: CalendarOptions) {
  const rest = options.minRestDays ?? 0
  if (![options.startDay, options.endDay ?? options.startDay, rest, ...(options.blackoutDays ?? [])].every(Number.isSafeInteger) || rest < 0 || (options.endDay ?? Infinity) < options.startDay) throw new Error('Invalid calendar bounds or rest days')
  return { rest, blackouts: new Set(options.blackoutDays ?? []) }
}

/** Returns the calendar problems, such as blackouts, double bookings and short rest. */
export function validateCalendar(fixtures: readonly DatedFixture[], options: CalendarOptions): CalendarIssue[] {
  const { rest, blackouts } = optionsOf(options), issues: CalendarIssue[] = [], ids = new Set<string>()
  const byTeam = new Map<string, DatedFixture[]>()
  for (const f of fixtures) {
    if (!f.id || ids.has(f.id) || !Number.isSafeInteger(f.day) || !Number.isSafeInteger(f.round) || f.round < 0 || !f.home || !f.away || f.home === f.away) issues.push({ code: 'INVALID_FIXTURE', fixtureId: f.id })
    ids.add(f.id)
    if (f.day < options.startDay || f.day > (options.endDay ?? Infinity)) issues.push({ code: 'OUTSIDE_SEASON', fixtureId: f.id })
    if (blackouts.has(f.day)) issues.push({ code: 'BLACKOUT', fixtureId: f.id })
    for (const team of [f.home, f.away]) {
      if (!byTeam.has(team)) byTeam.set(team, [])
      byTeam.get(team)!.push(f)
    }
  }
  for (const [teamId, games] of byTeam) {
    games.sort((a, b) => a.day - b.day || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    for (let i = 1; i < games.length; i++) {
      const gap = games[i].day - games[i - 1].day
      if (gap === 0) issues.push({ code: 'DOUBLE_BOOKED', fixtureId: games[i].id, teamId })
      else if (gap - 1 < rest) issues.push({ code: 'REST', fixtureId: games[i].id, teamId })
    }
  }
  return issues
}

/** Place each abstract round together on the earliest legal day. Round labels
 * remain stable on reschedule; IDs include the caller's competition namespace. */
export function dateFixtures(fixtures: readonly Fixture[], options: CalendarOptions & { competitionId?: string }): DatedFixture[] {
  const { rest, blackouts } = optionsOf(options), dates = new Map<number, number>()
  let day = options.startDay
  const rounds = [...new Set(fixtures.map(f => f.round))].sort((a, b) => a - b)
  for (const round of rounds) {
    while (blackouts.has(day)) day++
    if (!Number.isSafeInteger(day) || day > (options.endDay ?? Infinity)) throw new Error('Fixtures do not fit the season bounds')
    dates.set(round, day); day += rest + 1
  }
  const dated = fixtures.map((f, i) => ({ ...f, id: `${options.competitionId ?? 'season'}:${i + 1}`, day: dates.get(f.round)! }))
  if (validateCalendar(dated, options).length) throw new Error('Invalid fixture list for calendar')
  return dated
}

/** Moves one fixture to a new day and returns the new list, or the reason it cannot move. */
export function rescheduleFixture(fixtures: readonly DatedFixture[], id: string, day: number, options: CalendarOptions):
  { ok: true; value: DatedFixture[] } | { ok: false; reason: string; issues?: CalendarIssue[] } {
  optionsOf(options)
  const fixture = fixtures.find(f => f.id === id)
  if (!fixture) return { ok: false, reason: 'FIXTURE NOT FOUND' }
  if (fixture.completed) return { ok: false, reason: 'FIXTURE COMPLETE' }
  const next = fixtures.map(f => ({ ...f, day: f.id === id ? day : f.day }))
  const issues = validateCalendar(next, options)
  if (issues.length) return { ok: false, reason: 'CALENDAR CONFLICT', issues }
  return { ok: true, value: next }
}
