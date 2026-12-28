// League rules: seasons, squads, contracts, trades, the draft and the owner. The state is plain JSON.
// One seed and the same commands always give the same league. match.js holds the game itself.
import { runtime, sports } from './sdk.js'
import { CLUBS, CLUB_IDS, ATTACKS, DEFENSES, DRILLS, ROTATIONS, POSITIONS, SKILLS, TRAINING, CAP, MIN_PAY, MAX_YEARS, ROSTER, ROUNDS, DEADLINE, FIRST_YEAR, INJURIES } from './data.js'
import { asks, between, blankStats, clamp, grow, improve, learns, makePlayer, pay, pick, rate, worth } from './players.js'
import * as M from './match.js'

export const PHASES = ['choose', 'season', 'playoffs', 'review', 'contracts', 'draft', 'market', 'over']
const RECOVERY = 8
export const money = n => '$' + n + 'M'
export const clubName = id => CLUBS[id].name

// A separate random stream for each purpose, so a tap in one place never changes luck in another.
const roll = (s, ...labels) => runtime.streamRng(s.seed, s.league?.year ?? 0, ...labels)

// ---- Looking things up ----
export const team = (s, club = s.club) => s.league.teams[club]
export const year = s => s.league.year
export const everyone = s => [...CLUB_IDS.flatMap(c => team(s, c).players), ...s.league.freeAgents, ...(s.draft?.pool ?? [])]
export const find = (s, id) => everyone(s).find(p => p.id === id)
export const clubOf = (s, id) => CLUB_IDS.find(c => team(s, c).players.some(p => p.id === id)) ?? null
export const contract = (s, club, id) => sports.contractOf(team(s, club), id, year(s))
export const payroll = (s, club = s.club, at = year(s)) => sports.payroll(team(s, club).contracts, at)
export const room = (s, club = s.club, at = year(s)) => CAP - payroll(s, club, at)
export const table = s => sports.table(CLUB_IDS, s.results, { points: { win: 1, draw: 0, loss: 0 } })
export const place = (s, club = s.club) => table(s).findIndex(r => r.id === club) + 1
export const fit = p => !p.health.injury
const tired = p => p.rating * M.energy(p.health.condition)
const byRating = (a, b) => b.rating - a.rating || (a.id < b.id ? -1 : 1)

/** How strong a club is on paper: its best eight, starters counting most. */
export function power(s, club) {
  const parts = [1, 1, 1, 0.95, 0.9, 0.55, 0.45, 0.3]
  return [...team(s, club).players].sort(byRating).slice(0, 8).reduce((n, p, i) => n + p.rating * parts[i], 0) / 6.15
}
export const powerRank = (s, club = s.club) => [...CLUB_IDS].sort((a, b) => power(s, b) - power(s, a)).indexOf(club) + 1

// ---- Lineups ----
const SLOTS = [['guard', ['G']], ['guard2', ['G', 'W']], ['wing', ['W']], ['wing2', ['W', 'B', 'G']], ['big', ['B']]].map(([id, positions]) => ({ id, positions }))
/** The assistant's five: the best players tonight, with a Guard, a Wing and a Big. */
export function bestFive(players, resting = []) {
  const ready = players.filter(p => fit(p) && !resting.includes(p.id))
  const members = ready.map(p => ({ id: p.id, position: p.position, rating: tired(p) }))
  const five = Object.values(sports.assignLineup(members, SLOTS).assignments)
  for (const p of [...ready].sort((a, b) => tired(b) - tired(a))) if (five.length < 5 && !five.includes(p.id)) five.push(p.id)
  return five
}
// Injuries and trades leave holes. The best rested man steps in and the news says so.
function mendLineup(s) {
  const l = s.lineup, players = team(s).players
  l.resting = l.resting.filter(id => players.some(p => p.id === id))
  const ok = l.starters.filter(id => players.some(p => p.id === id && fit(p)) && !l.resting.includes(id))
  while (ok.length < 5) {
    const next = players.filter(p => fit(p) && !l.resting.includes(p.id) && !ok.includes(p.id)).sort((a, b) => tired(b) - tired(a))[0]
      ?? players.find(p => fit(p) && !ok.includes(p.id)) ?? players.find(p => !ok.includes(p.id))
    l.resting = l.resting.filter(id => id !== next.id)
    ok.push(next.id)
  }
  if (ok.some(id => !l.starters.includes(id)) && s.phase !== 'contracts') l.mended = true
  l.starters = ok
}

const modeOf = list => {
  const count = {}
  for (const v of list) count[v] = (count[v] ?? 0) + 1
  const [name, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0] ?? []
  return n >= 3 ? name : null
}
/** What a club did in its last five games: the plan it used three times or more, or null. */
export const habit = (s, club) => ({ attack: modeOf(s.tapes[club].map(t => t[0])), defense: modeOf(s.tapes[club].map(t => t[1])) })

function buildSide(s, club, own) {
  const players = team(s, club).players
  const chemistry = sports.teamChemistry(s.morale, players.map(p => p.id))
  if (own) {
    const l = s.lineup, ready = players.filter(p => (fit(p) && !l.resting.includes(p.id)) || l.starters.includes(p.id))
    return M.side(club, ready, l.starters, l, chemistry, 'you')
  }
  const five = bestFive(players)
  const ready = players.filter(p => fit(p) || five.includes(p.id))
  for (const p of players) if (five.length < 5 && !five.includes(p.id)) { five.push(p.id); if (!ready.includes(p)) ready.push(p) }
  const legs = five.reduce((n, id) => n + players.find(p => p.id === id).health.condition, 0) / 5
  return M.side(club, ready, five, { attack: 'motion', defense: 'man', rotation: legs < 72 ? 'deep' : 'even' }, chemistry)
}
// Before the tip a coach plans against what the other club usually does.
function kickOff(s, game, live) {
  const sides = [game.home, game.away].map(c => buildSide(s, c, live && c === s.club))
  const rng = roll(s, 'match', s.phase, s.round, game.home)
  sides.forEach((side, i) => {
    if (side.coach === 'you') return
    const other = sides[1 - i], seen = habit(s, other.club)
    Object.assign(side, M.cpuPlan(side, { ...other, attack: 'motion', defense: 'man' }, rng, { attack: seen.attack ?? undefined, defense: seen.defense ?? undefined }))
  })
  return M.match(...sides, rng.state())
}
/** Both sides as they would start today. The screen uses it to show what a plan should give. */
export function preview(s, game = myGame(s)) {
  const own = buildSide(s, s.club, true), rival = game.home === s.club ? game.away : game.home
  const other = buildSide(s, rival, false), seen = habit(s, rival)
  other.attack = seen.attack ?? 'motion'; other.defense = seen.defense ?? 'man'
  return { own, other, seen, rival, home: game.home === s.club }
}

// ---- Fixtures ----
/** The games of the day: one round of the league, or the next game of every playoff series. */
export function fixtures(s) {
  if (s.phase === 'season') return s.schedule.filter(f => f.round === s.round)
  if (s.phase === 'playoffs') return [...s.playoffs.semis, ...(s.playoffs.final ? [s.playoffs.final] : [])]
    .filter(x => !x.winner).map(x => ({ ...sports.nextSeriesGame(x), series: x.id }))
  return []
}
export const myGame = s => fixtures(s).find(f => f.home === s.club || f.away === s.club) ?? null
export const mySeries = s => s.playoffs && [s.playoffs.final, ...s.playoffs.semis].find(x => x && [x.higherSeed, x.lowerSeed].includes(s.club) && !x.winner)

function news(s, text, tone = '') {
  s.news.unshift({ year: year(s), round: s.phase === 'season' ? s.round + 1 : 0, text, tone })
  s.news.length = Math.min(s.news.length, 40)
}
function feel(s, club, id, event, scale, why) {
  Object.assign(s.morale, sports.applyMoraleEvent({ [id]: s.morale[id] ?? 50 }, id, event, scale))
  if (club === s.club && why) s.why[id] = why
}

// Minutes a player expects from his place in the squad.
const expects = (players, id) => [20, 20, 20, 16, 16, 8, 8][[...players].sort(byRating).findIndex(p => p.id === id)] ?? 0

// Books one finished game: tired legs, statistics, injuries and moods.
function book(s, m) {
  const rng = roll(s, 'after', s.phase, s.round, m.sides[0].club)
  for (const [i, side] of m.sides.entries()) {
    const { club } = side, squad = team(s, club), won = side.score > m.sides[1 - i].score
    s.tapes[club] = [...s.tapes[club], [side.attack, side.defense]].slice(-5)
    for (const p of [...squad.players]) {
      const line = side.squad.find(q => q.id === p.id), minutes = Math.round((line?.trips ?? 0) * M.TRIP_MINUTES)
      const before = p.health.condition
      feel(s, club, p.id, won ? 'WIN' : 'LOSS', 0.5)
      const due = expects(squad.players, p.id)
      if (line && minutes >= due - 4 && due) feel(s, club, p.id, 'PLAYING_TIME', 0.5, 'He plays as much as he expects.')
      else if (fit(p) && before >= 60 && minutes < due - 6) feel(s, club, p.id, 'BENCHED', 0.8, 'He played ' + minutes + ' minutes and expects about ' + due + '.')
      if (!line || !minutes) { p.health = sports.advanceHealth(p.health, { restDays: 0, gamesMissed: 1 }); continue }
      p.health = { ...p.health, condition: Math.round(line.condition) }
      for (const stats of [p.stats, p.career]) {
        stats.games++; stats.minutes += minutes
        for (const k of ['pts', 'reb', 'ast', 'stl']) stats[k] += line[k]
      }
      if (line.pts > s.records.points.value) s.records.points = { value: line.pts, name: p.name, club, year: year(s) }
      // Tired legs get hurt. A fresh player is almost safe.
      const risk = (0.004 + Math.max(0, 62 - line.condition) * 0.0011) * minutes / 24
      if (!p.health.injury && rng() < risk) {
        const games = 1 + Math.floor(rng() ** 2 * 7), kind = pick(rng, INJURIES)
        p.health = sports.injurePlayer(p.health, { kind, gamesRemaining: games, severity: games / 8 })
        if (club === s.club) news(s, p.name + ' has ' + kind + '. Out for ' + games + (games === 1 ? ' game.' : ' games.') + (line.condition < 62 ? ' He was worn out, at ' + Math.round(line.condition) + ' energy.' : ' Bad luck, he was fresh.'), 'bad')
      }
    }
  }
}

// Plays everything due today. `mine` is the game the player just finished, if there was one.
function finishDay(s, mine = null) {
  const played = {}
  const playGame = game => {
    const m = mine && mine.sides[0].club === game.home ? mine : M.playOn(kickOff(s, game, false))
    played[game.home] = m
    if (m.sides.some(x => x.club === s.club)) s.report = { ...m, stage: s.phase, day: s.round, year: year(s) }
    return { homeScore: m.sides[0].score, awayScore: m.sides[1].score }
  }
  let rest = 2
  if (s.phase === 'season') {
    const next = sports.playRound(s.schedule, { round: s.round, results: s.results }, playGame)
    for (const m of Object.values(played)) book(s, m)
    s.results = next.results
    rest = s.rests[s.round]
    s.round++
  } else {
    for (const game of fixtures(s)) {
      const { homeScore, awayScore } = playGame(game)
      const advance = x => x?.id === game.series ? sports.recordSeriesGame(x, game.id, homeScore > awayScore ? game.home : game.away).value : x
      s.playoffs.semis = s.playoffs.semis.map(advance)
      s.playoffs.final = advance(s.playoffs.final)
    }
    for (const m of Object.values(played)) book(s, m)
    s.round++
  }
  for (const c of CLUB_IDS) for (const p of team(s, c).players) p.health = sports.advanceHealth(p.health, { restDays: rest, gamesMissed: 0, recoveryPerDay: RECOVERY })
  practise(s)
  s.lineup.resting = []
  s.offer = null
  for (const c of CLUB_IDS) if (c !== s.club || team(s).players.filter(fit).length < 6) cover(s, c)
  mendLineup(s)
  if (s.phase === 'season') duringSeason(s)
  else duringPlayoffs(s)
}

/** Training after a game day. Progress adds up in s.work until a skill goes up by one. */
function practise(s) {
  const { drill, men } = s.practice
  for (const p of team(s).players.filter(fit)) {
    const add = (skill, amount, cost) => {
      p.health = { ...p.health, condition: Math.max(0, p.health.condition - cost) }
      const work = s.work[p.id] ??= {}, now = (work[skill] ?? 0) + amount * learns(p, skill)
      work[skill] = p.skills[skill] >= 99 ? 0 : now % 1
      if (now < 1 || p.skills[skill] >= 99) return
      improve(p, skill)
      const gained = s.gained[p.id] ??= {}
      gained[skill] = (gained[skill] ?? 0) + 1
      news(s, 'Training: ' + p.name + ' is better at ' + SKILLS[skill].toLowerCase() + ', now ' + p.skills[skill] + '.', 'good')
    }
    if (drill !== 'rest') add(drill, TRAINING.squad, TRAINING.squadCost)
    if (men[p.id]) add(men[p.id], TRAINING.extra, TRAINING.extraCost)
  }
}
/** Players who left stop training here. */
function clearTraining(s) {
  for (const list of [s.practice.men, s.work, s.gained]) for (const id of Object.keys(list)) if (!own(s, id)) delete list[id]
}

function duringSeason(s) {
  if (s.round === ROUNDS / 2) {
    const pace = s.goal.wins - table(s).find(r => r.id === s.club).wins * 2
    const by = pace <= 0 ? 6 : pace <= 3 ? 0 : -8
    s.trust = clamp(s.trust + by, 1, 100)
    news(s, by > 0 ? 'Halfway. The owner likes what he sees.' : by ? 'Halfway. The owner expected more wins by now.' : 'Halfway. The owner is waiting to see more.', by > 0 ? 'good' : by ? 'bad' : '')
  }
  if ([3, 6, 8].includes(s.round)) makeOffer(s)
  if (s.round === 4 || s.round === 7) rivalsTrade(s)
  if (s.round === DEADLINE) news(s, 'The trade deadline has passed.')
  if (s.round < ROUNDS) return
  const [a, b, c, d] = table(s).map(r => r.id)
  s.finish = table(s).map(r => r.id)
  s.phase = 'playoffs'; s.round = 0
  const semi = (id, hi, lo) => sports.createSeries(id, hi, lo, { bestOf: 3, homePattern: ['higher', 'lower', 'higher'] })
  s.playoffs = { semis: [semi('semi1', a, d), semi('semi2', b, c)], final: null }
  news(s, s.finish.indexOf(s.club) < 4 ? 'You finished ' + ordinal(place(s)) + '. The playoffs start now.' : 'You finished ' + ordinal(place(s)) + '. The first four go to the playoffs.', s.finish.indexOf(s.club) < 4 ? 'good' : 'bad')
}
function duringPlayoffs(s) {
  const p = s.playoffs
  if (!p.final && p.semis.every(x => x.winner)) {
    const [a, b] = p.semis.map(x => x.winner).sort((x, y) => s.finish.indexOf(x) - s.finish.indexOf(y))
    p.final = sports.createSeries('final', a, b, { bestOf: 5 })
  } else if (p.final?.winner) endSeason(s)
}
export const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n] ?? 'th')

// ---- The owner ----
const STAGES = ['out', 'playoffs', 'final', 'title']
const GOALS = [
  ['final', 10, 'Reach the final'], ['playoffs', 9, 'Make the playoffs'], ['playoffs', 8, 'Make the playoffs'], ['wins', 8, 'Win 8 games'],
  ['wins', 7, 'Win 7 games'], ['wins', 7, 'Win 7 games'], ['wins', 6, 'Win 6 games'], ['wins', 5, 'Win 5 games'],
]
function setGoal(s) {
  const [kind, wins, text] = GOALS[powerRank(s) - 1]
  s.goal = { kind, wins, text }
}
/** 2 beaten, 1 met, 0 missed, -1 missed badly. */
export function judge(goal, wins, stage) {
  const got = STAGES.indexOf(stage), want = STAGES.indexOf(goal.kind)
  if (got === 3) return 2
  if (goal.kind === 'wins') return wins >= goal.wins + 3 || got > 0 ? 2 : wins >= goal.wins ? 1 : wins >= goal.wins - 2 ? 0 : -1
  return got > want ? 2 : got === want ? 1 : wins >= goal.wins - 2 ? 0 : -1
}
const TRUST = { 2: 15, 1: 8, 0: -14, '-1': -30 }

function endSeason(s) {
  const champion = s.playoffs.final.winner, runnerUp = [s.playoffs.final.higherSeed, s.playoffs.final.lowerSeed].find(c => c !== champion)
  const row = table(s).find(r => r.id === s.club)
  const stage = champion === s.club ? 'title' : runnerUp === s.club ? 'final' : s.finish.indexOf(s.club) < 4 ? 'playoffs' : 'out'
  const verdict = judge(s.goal, row.wins, stage), before = s.trust
  s.trust = clamp(s.trust + TRUST[verdict] + (stage === 'title' ? 10 : 0), 0, 100)
  const seen = CLUB_IDS.flatMap(club => team(s, club).players.map(p => ({ p, club })))
  const value = ({ p, club }) => (p.stats.pts + p.stats.reb * 1.1 + p.stats.ast * 1.5 + p.stats.stl * 2) * (1 + (4 - s.finish.indexOf(club)) * 0.03)
  const [mvp] = seen.sort((a, b) => value(b) - value(a) || (a.p.id < b.p.id ? -1 : 1))
  const top = [...seen].sort((a, b) => b.p.stats.pts - a.p.stats.pts || (a.p.id < b.p.id ? -1 : 1))[0]
  const entry = { year: year(s), club: s.club, wins: row.wins, losses: row.losses, place: s.finish.indexOf(s.club) + 1, stage, goal: s.goal.text, verdict, champion, runnerUp,
    mvp: { name: mvp.p.name, club: mvp.club, face: mvp.p.face }, scorer: { name: top.p.name, club: top.club, pts: top.p.stats.pts, games: top.p.stats.games } }
  s.history.push(entry)
  s.titles[champion]++
  if (row.wins > s.records.wins.value) s.records.wins = { value: row.wins, year: year(s), club: s.club }
  s.review = { ...entry, trust: [before, s.trust] }
  s.phase = 'review'
  news(s, stage === 'title' ? 'Champions! The ' + clubName(s.club) + ' win the league.' : 'The ' + clubName(champion) + ' win the league.', stage === 'title' ? 'good' : '')
}

// ---- Squads ----
function addPlayer(s, club, p, salary, years) {
  const t = team(s, club)
  // Twenty portraits serve the whole league. Nobody shares one with a team mate.
  const used = t.players.map(q => q.face)
  if (used.includes(p.face)) p.face = Array.from({ length: 20 }, (_, i) => (p.face + i) % 20).find(f => !used.includes(f)) ?? p.face
  t.players.push(p)
  t.contracts.push({ playerId: p.id, years, salaryPerYear: salary, signingYear: year(s) })
  p.years = 0
}
function sign(s, club, id, salary, years) {
  const list = s.league.freeAgents, [p] = list.splice(list.findIndex(q => q.id === id), 1)
  addPlayer(s, club, p, salary, years)
  s.morale[id] = Math.max(s.morale[id] ?? 50, 55)
}
function release(s, club, id) {
  s.league = sports.releasePlayer(s.league, club, id).value
}
const count = (players, position) => players.filter(p => p.position === position).length
const SHORT = { G: 3, W: 2, B: 2 }
const missing = players => Object.keys(SHORT).filter(k => count(players, k) < SHORT[k])
const wantsAt = (s, club) => missing(team(s, club).players)

// Signs someone for the minimum when a club cannot fill its bench. That is allowed over the cap.
function cover(s, club, size = 7, only = fit, positions = false) {
  const t = team(s, club)
  while ((t.players.filter(only).length < size || (positions && missing(t.players).length)) && t.players.length < ROSTER.max && s.league.freeAgents.length) {
    const need = wantsAt(s, club), free = s.league.freeAgents.filter(p => pay(p.rating) <= 3)
    const list = free.length ? free : s.league.freeAgents
    const p = [...list].sort((a, b) => need.includes(b.position) - need.includes(a.position) || byRating(a, b))[0]
    sign(s, club, p.id, MIN_PAY, 1)
    if (club === s.club) news(s, 'Your assistant signs ' + p.name + ' for the minimum to fill the bench.')
  }
}

// ---- Trades ----
export const pickKey = p => ['pick', p.year, p.round, p.originalTeam].join(':')
const asPick = key => { const [, y, round, originalTeam] = key.split(':'); return { year: +y, round: +round, originalTeam } }
const isPick = key => key.startsWith('pick:')
export const pickName = key => { const p = asPick(key); return (p.round === 1 ? 'First' : 'Second') + ' round pick ' + p.year + (p.originalTeam ? ' (' + clubName(p.originalTeam) + ')' : '') }
/** What one asset is worth to other clubs. A pick from a weak club is worth more. */
export function assetWorth(s, key) {
  if (isPick(key)) {
    const p = asPick(key), rank = powerRank(s, p.originalTeam)
    return p.round === 1 ? 14 + rank * 3 : 3 + rank * 0.5
  }
  const club = clubOf(s, key), p = team(s, club).players.find(q => q.id === key)
  return worth(p, contract(s, club, key), year(s))
}
export const tradesOpen = s => (s.phase === 'season' && s.round < DEADLINE) || s.phase === 'market'
const salaries = (s, club, keys) => keys.filter(k => !isPick(k)).reduce((n, k) => n + (contract(s, club, k)?.salaryPerYear ?? 0), 0)
const toAsset = (s, club, key) => isPick(key) ? { kind: 'pick', pick: { ...asPick(key), owner: club } } : { kind: 'player', playerId: key }

/** The other club's honest answer to an offer, with the reason. Nothing changes. */
export function tradeReply(s, club, give, get, friendly = false) {
  const no = (text, more = {}) => ({ ok: false, text, ...more })
  if (!tradesOpen(s)) return no(s.phase === 'season' ? 'The trade deadline was after round ' + DEADLINE + '.' : 'Trades open again in the market after the draft.')
  if (!give.length || !get.length) return no('Pick at least one from each side.')
  const bodies = give.filter(k => !isPick(k)).length - get.filter(k => !isPick(k)).length
  const mine = team(s), theirs = team(s, club), them = clubName(club)
  const done = sports.applyTrade(s.league, { from: s.club, to: club, give: give.map(k => toAsset(s, s.club, k)), receive: get.map(k => toAsset(s, club, k)) }, { cap: 9999 })
  if (!done.ok) return no('That is not a fair list. Clear it and start again.')
  if (mine.players.length - bodies < ROSTER.min) return no('You would have ' + (mine.players.length - bodies) + ' players. You need ' + ROSTER.min + '.')
  if (mine.players.length - bodies > ROSTER.max) return no('You would have ' + (mine.players.length - bodies) + ' players. The limit is ' + ROSTER.max + '.')
  if (theirs.players.length + bodies > ROSTER.max) return no('The ' + them + ' have no room for that many players.')
  if (theirs.players.length + bodies < ROSTER.min) return no('The ' + them + ' would not have enough players left.')
  const out = salaries(s, s.club, give), back = salaries(s, club, get), after = payroll(s) - out + back, theirAfter = payroll(s, club) + out - back
  if (after > Math.max(CAP, payroll(s))) return no('Your payroll would be ' + money(after) + '. The cap is ' + money(CAP) + '.')
  if (theirAfter > Math.max(CAP, payroll(s, club))) return no('It does not fit under their cap. They have ' + money(Math.max(0, room(s, club))) + ' of room.')
  const next = done.value.teams[club].players, gap = missing(next).find(k => count(next, k) < count(theirs.players, k))
  if (gap) return no('It would leave the ' + them + ' short of ' + POSITIONS[gap] + 's.')
  const offer = give.reduce((n, k) => n + assetWorth(s, k), 0) - Math.max(0, bodies) * 4
  const price = get.reduce((n, k) => n + assetWorth(s, k), 0)
  const star = [...theirs.players].sort((a, b) => assetWorth(s, b.id) - assetWorth(s, a.id))[0]
  const wantsStar = get.includes(star.id)
  // Every deal you make this year makes the next one dearer.
  const margin = friendly ? 0 : 0.08 + s.deals * 0.08 + (wantsStar ? 0.12 : 0)
  const wanted = price + Math.abs(price) * margin + (friendly ? 0 : 3), short = wanted - offer, tell = { offer: Math.round(offer), wanted: Math.ceil(wanted) }
  if (short <= 0) return { ok: true, text: short < -15 ? 'The ' + them + ' say yes at once. You may be giving too much.' : 'The ' + them + ' accept this.', ...tell }
  const why = wantsStar ? star.name + ' is their best player and they ask extra for him.' : s.deals > 1 ? 'You have made ' + s.deals + ' trades this year, so clubs ask for more.'
    : give.some(k => assetWorth(s, k) < 0) ? 'They do not want the salary you are sending.' : 'What they lose is worth more than what they get.'
  return no((short < wanted * 0.12 ? 'Close. ' : short > wanted * 0.5 ? 'Not even close. ' : 'No. ') + why, tell)
}
/** The cheapest one or two things of yours that they would take for `get`, or null. */
export function sweetener(s, club, get) {
  const mine = tradeAssets(s, s.club), cost = keys => keys.reduce((n, k) => n + assetWorth(s, k), 0)
  return [...mine.map(k => [k]), ...mine.flatMap((a, i) => mine.slice(i + 1).map(b => [a, b]))]
    .map(keys => ({ keys, cost: cost(keys) })).sort((a, b) => a.cost - b.cost).find(x => tradeReply(s, club, x.keys, get).ok)?.keys ?? null
}
export const tradeAssets = (s, club) => [...[...team(s, club).players].sort(byRating).map(p => p.id), ...team(s, club).picks.map(pickKey)]

function swap(s, a, b, give, get) {
  const from = team(s, a), names = keys => keys.map(k => isPick(k) ? pickName(k) : find(s, k).name).join(' and ')
  const text = names(give), back = names(get)
  s.league = sports.applyTrade(s.league, { from: a, to: b, give: give.map(k => toAsset(s, a, k)), receive: get.map(k => toAsset(s, b, k)) }, { cap: 9999 }).value
  for (const c of [a, b]) {
    const seen = new Set()
    for (const p of team(s, c).players) {
      if (seen.has(p.face)) p.face = Array.from({ length: 20 }, (_, i) => i).find(f => !team(s, c).players.some(q => q.face === f)) ?? p.face
      seen.add(p.face)
    }
  }
  for (const k of [...give, ...get]) { delete s.why[k]; if (!isPick(k)) s.morale[k] = Math.max(45, s.morale[k] ?? 50) }
  return { from, text, back }
}

// Now and then a club calls you. The deal is fair by its own numbers and fills a gap it has.
function makeOffer(s) {
  const rng = roll(s, 'offer', s.round), found = []
  for (const club of CLUB_IDS) if (club !== s.club) for (const a of team(s, club).players) for (const b of team(s).players) {
    if (a.position === b.position || a.health.injury || b.health.injury || b.rating < 55) continue
    const va = assetWorth(s, a.id), vb = assetWorth(s, b.id)
    if (va < vb - 1 || va > vb * 1.12 + 2) continue
    const need = count(team(s, club).players, b.position) < count(team(s, club).players, a.position)
    if (need && tradeReply(s, club, [b.id], [a.id], true).ok) found.push({ club, give: [b.id], get: [a.id], need: b.position })
  }
  if (!found.length) return
  s.offer = pick(rng, found)
  news(s, 'The ' + clubName(s.offer.club) + ' have made you an offer.')
}
function rivalsTrade(s) {
  const rng = roll(s, 'rivals', s.round), found = []
  const others = CLUB_IDS.filter(c => c !== s.club)
  for (const x of others) for (const y of others) if (x < y) for (const a of team(s, x).players) for (const b of team(s, y).players) {
    if (a.position === b.position || a.rating < 58 || b.rating < 58 || Math.abs(assetWorth(s, a.id) - assetWorth(s, b.id)) > 4) continue
    const pa = contract(s, x, a.id).salaryPerYear, pb = contract(s, y, b.id).salaryPerYear
    if (pb - pa > room(s, x) || pa - pb > room(s, y)) continue
    const nextX = [...team(s, x).players.filter(p => p !== a), b], nextY = [...team(s, y).players.filter(p => p !== b), a]
    if (count(team(s, x).players, a.position) > count(team(s, x).players, b.position) && !missing(nextX).length && !missing(nextY).length) found.push([x, y, a, b])
  }
  if (!found.length) return
  const [x, y, a, b] = pick(rng, found)
  swap(s, x, y, [a.id], [b.id])
  news(s, 'Trade: ' + a.name + ' goes to the ' + clubName(y) + ' and ' + b.name + ' to the ' + clubName(x) + '.')
}

// ---- Summer: contracts ----
const lastYear = c => c.signingYear + c.years - 1
/** Players whose contract ends this year and who have no new one. */
export const expiring = (s, club = s.club) => team(s, club).players.filter(p => !team(s, club).contracts.some(c => c.playerId === p.id && !c.released && lastYear(c) > year(s)))
export const extension = (s, p, years) => asks(p, years, { morale: s.morale[p.id] ?? 50, own: true })
function extend(s, club, p, years) {
  team(s, club).contracts.push({ playerId: p.id, years, salaryPerYear: extension(s, p, years), signingYear: year(s) + 1 })
  s.morale = sports.applyMoraleEvent(s.morale, p.id, 'CONTRACT_SATISFIED')
}
function keepSquad(s, club) {
  const rng = roll(s, 'keep', club)
  for (const p of expiring(s, club).sort(byRating)) {
    const years = p.age > 31 ? 1 : 1 + Math.floor(rng() * MAX_YEARS), price = extension(s, p, years)
    const kept = team(s, club).contracts.filter(c => !c.released && lastYear(c) > year(s)).length
    if ((s.morale[p.id] ?? 50) >= 25 && p.rating >= 50 && rng() > 0.18 && price <= room(s, club, year(s) + 1) - Math.max(0, ROSTER.usual - kept - 1)) extend(s, club, p, years)
  }
}
function summer(s) {
  const rng = roll(s, 'summer')
  s.growth = {}
  const retire = p => p.age >= 37 || (p.age >= 34 && p.rating < 58 && rng() < 0.5) || (p.age >= 32 && p.rating < 50)
  const leave = (p, club) => {
    if (p.career.pts > 150) s.legends = [...s.legends, { name: p.name, club: club ?? '', pts: p.career.pts, games: p.career.games, best: p.best }].sort((a, b) => b.pts - a.pts).slice(0, 10)
    if (club === s.club) news(s, p.name + ' retires at ' + p.age + '.')
    delete s.morale[p.id]; delete s.why[p.id]
  }
  for (const club of CLUB_IDS) {
    const t = team(s, club)
    for (const p of t.players) { const by = grow(p, rng); p.years++; if (club === s.club) s.growth[p.id] = by }
    for (const p of t.players.filter(retire)) { leave(p, club); t.contracts = t.contracts.filter(c => c.playerId !== p.id); t.players = t.players.filter(q => q !== p) }
  }
  for (const p of s.league.freeAgents) grow(p, rng)
  const gone = s.league.freeAgents.filter(p => retire(p) || p.rating < 45)
  gone.forEach(p => leave(p, null))
  s.league.freeAgents = s.league.freeAgents.filter(p => !gone.includes(p))
  s.phase = 'contracts'
}
// The new year: contracts that ran out free their players, and the draft class arrives.
function turnYear(s) {
  for (const c of CLUB_IDS) if (c !== s.club) keepSquad(s, c)
  s.league.year++
  for (const c of CLUB_IDS) {
    const t = team(s, c)
    const free = t.players.filter(p => !contract(s, c, p.id))
    if (c === s.club) for (const p of free) news(s, p.name + ' leaves for the open market.')
    s.league.freeAgents.push(...free)
    t.players = t.players.filter(p => !free.includes(p))
    t.contracts = t.contracts.filter(x => lastYear(x) >= year(s))
  }
  s.lineup.starters = s.lineup.starters.filter(id => team(s).players.some(p => p.id === id))
  s.lineup.resting = []
  openDraft(s)
}

// ---- Summer: the draft ----
export const ROOKIE_PAY = [6, 5, 5, 4, 4, 3, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1], VISITS = 4
function openDraft(s) {
  const rng = roll(s, 'class'), taken = new Set(everyone(s).map(p => p.name.split(' ').at(-1)))
  const pool = Array.from({ length: 20 }, (_, i) => {
    const rating = Math.round(37 + 19 * rng() ** 1.4 + (i < 3 ? 4 : 0)), potential = Math.round(rating + 4 + 27 * rng() ** 1.35 + (i < 3 ? 4 : 0))
    return makePlayer(rng, { id: 'd' + year(s) + '-' + i, age: 19 + Math.floor(rng() * 4), position: 'GWB'[i % 3], rating, potential, taken, face: Math.floor(rng() * 20) })
  })
  const reports = Object.fromEntries(pool.map(p => [p.id, sports.scoutPlayer(p, rng, { accuracy: 0.25, maxError: 16 })]))
  // The four worst clubs draw lots for the first picks.
  const standings = s.finish.map(id => ({ id })), lots = sports.lotteryOrder(rng, standings, { teams: 4, odds: [40, 30, 20, 10] })
  const owner = (round, original) => CLUB_IDS.find(c => team(s, c).picks.some(p => p.year === year(s) && p.round === round && p.originalTeam === original))
  const order = [...lots.map(c => ({ round: 1, from: c, club: owner(1, c) })), ...sports.draftOrder(standings).map(c => ({ round: 2, from: c, club: owner(2, c) }))]
  for (const c of CLUB_IDS) {
    const t = team(s, c)
    t.picks = [...t.picks.filter(p => p.year > year(s)), ...sports.makeDraftPicks([c], year(s) + 1, 2)]
  }
  s.draft = { order, at: 0, pool: pool.sort((a, b) => seen(reports[b.id]) - seen(reports[a.id])), reports, visits: VISITS, visited: [], taken: [], open: false }
  s.phase = 'draft'
}
const seen = r => r.potential * 0.62 + r.rating * 0.38
function draftPlayer(s, id) {
  const d = s.draft, { club } = d.order[d.at], at = d.pool.findIndex(p => p.id === id), [p] = d.pool.splice(at, 1)
  addPlayer(s, club, p, ROOKIE_PAY[d.at], 3)
  s.morale[p.id] = 65
  d.taken.push({ club, id, name: p.name, position: p.position })
  d.at++
}
export const onClock = s => s.phase === 'draft' && s.draft.open && s.draft.at < s.draft.order.length && s.draft.order[s.draft.at].club === s.club
// Other clubs pick from their own reports, so they are wrong sometimes too.
function runDraft(s, all = false) {
  const d = s.draft
  while (d.at < d.order.length && (all || d.order[d.at].club !== s.club)) {
    const { club } = d.order[d.at], rng = roll(s, 'pick', d.at), need = wantsAt(s, club)
    const view = club === s.club ? p => seen(d.reports[p.id]) : p => p.potential * 0.62 + p.rating * 0.38 + between(rng, -6, 6)
    const best = d.pool.map(p => ({ p, v: view(p) + (need.includes(p.position) ? 4 : 0) })).sort((a, b) => b.v - a.v)[0]
    draftPlayer(s, best.p.id)
  }
}

// ---- Summer: the market ----
function openMarket(s) {
  if (s.draft.at < s.draft.order.length) runDraft(s, true)
  s.league.freeAgents.push(...s.draft.pool)
  s.draft = null
  s.day = 1
  s.phase = 'market'
}
export const marketPrice = (s, p, years) => asks(p, years, { day: s.phase === 'market' ? s.day : 3 })
// Weak clubs shop first. They buy what they lack, within the cap, and keep money for a full bench.
function clubsShop(s, club) {
  const t = team(s, club), rng = roll(s, 'shop', s.day, club)
  for (let tries = 0; tries < 3 && t.players.length < ROSTER.usual; tries++) {
    const need = wantsAt(s, club), left = room(s, club) - Math.max(0, ROSTER.usual - t.players.length - 1), years = 1 + Math.floor(rng() * MAX_YEARS)
    const target = s.league.freeAgents.filter(p => marketPrice(s, p, years) <= left && p.rating >= 50)
      .map(p => ({ p, v: p.rating + (p.potential - p.rating) * 0.25 - Math.max(0, p.age - 30) + (need.includes(p.position) ? 6 : 0) + rng() * 3 })).sort((a, b) => b.v - a.v)[0]
    if (!target || (s.day < 3 && rng() < 0.35)) return
    const price = marketPrice(s, target.p, years)
    sign(s, club, target.p.id, price, years)
    if (target.p.rating >= 64) news(s, 'The ' + clubName(club) + ' sign ' + target.p.name + ' for ' + money(price) + ' a year.')
  }
}
function marketDay(s) {
  for (const club of [...s.finish].reverse()) if (club !== s.club) clubsShop(s, club)
  if (s.day < 3) { s.day++; return }
  startSeason(s)
}

/** Your assistant does the paperwork the way other clubs do. */
function assistant(s) {
  if (s.phase === 'contracts') keepSquad(s, s.club)
  if (s.phase === 'draft') { s.draft.open = true; runDraft(s, true) }
  if (s.phase === 'market') { clubsShop(s, s.club); trim(s, s.club) }
}
function trim(s, club, size = ROSTER.max) {
  const promise = p => p.rating + Math.max(0, p.potential - p.rating) * 0.4
  while (team(s, club).players.length > size) {
    const { players } = team(s, club), spare = players.filter(p => count(players, p.position) > SHORT[p.position])
    release(s, club, spare.sort((a, b) => promise(a) - promise(b))[0].id)
  }
}

// ---- A new season ----
function startSeason(s) {
  const rng = roll(s, 'season')
  // Enough journeymen on the market for every position.
  const taken = new Set(everyone(s).map(p => p.name.split(' ').at(-1)))
  s.league.freeAgents.sort(byRating)
  for (const position of 'GWB') for (let i = count(s.league.freeAgents, position); i < 5; i++) s.league.freeAgents.push(makePlayer(rng, {
    id: 'j' + year(s) + '-' + position + i, age: 24 + Math.floor(rng() * 8), position, rating: Math.round(between(rng, 46, 52)), potential: 50, taken, face: Math.floor(rng() * 20) }))
  for (const c of CLUB_IDS) { if (c !== s.club) trim(s, c, ROSTER.usual); cover(s, c, c === s.club ? ROSTER.min : ROSTER.usual, () => true, true) }
  const kept = s.league.freeAgents.sort(byRating)
  s.league.freeAgents = kept.filter((p, i) => i < 14 || count(kept.slice(0, i), p.position) < 4)
  for (const p of kept) if (!s.league.freeAgents.includes(p)) { delete s.morale[p.id]; delete s.why[p.id] }
  for (const p of everyone(s)) {
    p.stats = blankStats()
    p.health = sports.createHealth()
    // A summer away softens good and bad moods.
    if (s.morale[p.id] !== undefined) s.morale[p.id] = Math.round(50 + (s.morale[p.id] - 50) * 0.5)
  }
  s.gained = {}; clearTraining(s)
  s.phase = 'season'; s.round = 0; s.day = 0; s.results = []; s.playoffs = null; s.review = null; s.offer = null; s.finish = null; s.deals = 0; s.why = {}
  s.schedule = sports.roundRobin(CLUB_IDS, { legs: 2, rng })
  s.rests = Array.from({ length: ROUNDS }, () => 1 + Math.floor(rng() * 3))
  s.lineup.starters = bestFive(team(s).players)
  s.lineup.resting = []; s.lineup.mended = false
  setGoal(s)
  news(s, 'The ' + year(s) + ' season starts. The owner wants: ' + s.goal.text.toLowerCase() + '.')
}

function mix(rng, list) {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] }
  return list
}
function newLeague(seed) {
  const rng = runtime.streamRng(seed, 'league'), taken = new Set(), teams = {}
  let id = 0
  for (const club of CLUB_IDS) {
    const players = [], contracts = []
    // Portraits come off a shuffled pile, so a squad never repeats one.
    const faces = Array.from({ length: 20 }, (_, i) => i)
    mix(rng, faces)
    const shape = [...mix(rng, ['G', 'W', 'B', 'G', 'W']), 'B', 'G', 'W', 'B', 'W']
    ;[75, 71, 68, 65, 62, 59, 56, 53, 50, 48].forEach((base, i) => {
      const age = Math.round(i < 5 ? between(rng, 22, 33) : between(rng, 20, 34)), rating = Math.round(base + CLUBS[club].lift + between(rng, -2.5, 2.5))
      const potential = age <= 27 ? rating + between(rng, 0, (28 - age) * 2.6) : rating
      const p = makePlayer(rng, { id: 'p' + id++, age, position: shape[i], rating, potential, taken, face: faces[i] })
      p.years = Math.floor(rng() * 4); p.best = p.rating
      players.push(p)
      contracts.push({ playerId: p.id, years: 1 + (i + Math.floor(rng() * 2)) % 3, salaryPerYear: Math.max(1, Math.round(pay(rating) * between(rng, 0.8, 1.15))), signingYear: FIRST_YEAR })
    })
    teams[club] = { id: club, players, contracts, picks: sports.makeDraftPicks([club], FIRST_YEAR + 1, 2) }
  }
  return { year: FIRST_YEAR, teams, freeAgents: [] }
}

// ---- Commands ----
const isPlan = a => !!a && Object.hasOwn(ATTACKS, a.attack) && Object.hasOwn(DEFENSES, a.defense)
const own = (s, id) => team(s).players.find(p => p.id === id)
/** Why a command cannot be done now, or null when it can. The screen shows the same words on a grey button. */
export function why(s, { type, args }) {
  const no = 'Not possible now.'
  if (type === 'club') return s.phase === 'choose' && Object.hasOwn(CLUBS, args) ? null : no
  if (s.phase === 'choose' || s.phase === 'over') return no
  if (s.live) {
    const m = s.live, us = m.sides.findIndex(x => x.club === s.club)
    if (type === 'play') return m.halt ? 'The game waits for you.' : null
    if (type === 'skip' || type === 'finish') return null
    if (type === 'coach') return isPlan(args) ? null : no
    if (type === 'timeout') return m.halt ? 'Play has already stopped.' : m.sides[us].timeouts ? null : 'No timeouts left.'
    if (type === 'sub') return m.halt === 'last' ? 'Call the shot first.' : M.cannotSwap(m, us, args?.out, args?.on)
    if (type === 'handBack') return m.sides[us].mine ? null : no
    if (type === 'go') return m.halt === 'break' ? null : no
    if (type === 'shot') return m.halt === 'last' && M.lastShots(m).some(x => x.who === args?.who && x.kind === args?.kind) ? null : no
    return 'Finish the game first.'
  }
  if (type === 'guide') return s.guide ? null : no
  if (type === 'plan') return isPlan(args) && Object.hasOwn(ROTATIONS, args.rotation) ? null : no
  if (type === 'auto') return null
  if (type === 'swap') {
    const [out, back] = args ?? [], p = own(s, back)
    return !s.lineup.starters.includes(out) || !p || s.lineup.starters.includes(back) ? no : p.health.injury ? 'He is injured.' : null
  }
  if (type === 'rest') {
    const p = own(s, args)
    if (!p) return no
    if (s.lineup.resting.includes(args)) return null
    return team(s).players.filter(q => fit(q) && !s.lineup.resting.includes(q.id)).length > 6 ? null : 'You need 6 fit players on the night.'
  }
  if (type === 'practice' || type === 'train') {
    if (!['season', 'playoffs'].includes(s.phase)) return 'Training starts with the season.'
    if (type === 'practice') return Object.hasOwn(DRILLS, args) ? null : no
    if (!own(s, args?.id) || !Object.hasOwn(SKILLS, args.skill)) return no
    return s.practice.men[args.id] || Object.keys(s.practice.men).length < TRAINING.men ? null : 'Two players at most. Stop one first.'
  }
  if (type === 'tip') return myGame(s) ? null : 'You have no game today.'
  if (type === 'sim') return s.phase === 'season' || s.phase === 'playoffs' ? null : no
  if (type === 'trade') { const r = Array.isArray(args?.give) && Array.isArray(args.get) && args.club !== s.club && Object.hasOwn(CLUBS, args.club) ? tradeReply(s, args.club, args.give, args.get) : null; return !r ? no : r.ok ? null : r.text }
  if (type === 'answer') return s.offer ? (args ? tradeReply(s, s.offer.club, s.offer.give, s.offer.get, true) : { ok: true }).ok ? null : 'It no longer works.' : no
  if (type === 'release') return !own(s, args) ? no : !['season', 'draft', 'market'].includes(s.phase) ? 'Not during the playoffs or contract talks.'
    : team(s).players.length <= ROSTER.min ? 'You need at least ' + ROSTER.min + ' players.' : null
  if (type === 'sign') {
    const p = s.league.freeAgents.find(q => q.id === args?.id)
    if (!p || !(args.years >= 1 && args.years <= MAX_YEARS && Number.isInteger(args.years))) return no
    if (s.phase !== 'market' && s.phase !== 'season') return 'The market is closed.'
    if (team(s).players.length >= ROSTER.max) return 'Your squad is full. Release someone first.'
    const price = marketPrice(s, p, args.years)
    // The minimum is always allowed, so a club at the cap can still fill its bench.
    return price <= room(s) || price === MIN_PAY ? null : 'You have ' + money(Math.max(0, room(s))) + ' of cap room.'
  }
  if (type === 'extend') {
    const p = own(s, args?.id)
    if (s.phase !== 'contracts' || !p || ![1, 2, 3].includes(args.years) || !expiring(s).includes(p)) return no
    if ((s.morale[p.id] ?? 50) < 25) return 'He is too unhappy to stay.'
    const left = room(s, s.club, year(s) + 1)
    return extension(s, p, args.years) <= left ? null : 'You have ' + money(Math.max(0, left)) + ' of room next year.'
  }
  if (type === 'scout') return s.phase !== 'draft' || !s.draft.pool.some(p => p.id === args) ? no : s.draft.visited.includes(args) ? 'Your scout has seen him.' : s.draft.visits ? null : 'No scout visits left.'
  if (type === 'open') return s.phase === 'draft' && !s.draft.open ? null : no
  if (type === 'draft') return onClock(s) && s.draft.pool.some(p => p.id === args) ? null : 'It is not your pick.'
  if (type === 'assist') return ['contracts', 'market'].includes(s.phase) || (s.phase === 'draft' && s.draft.at < s.draft.order.length) ? null : no
  if (type === 'next') {
    if (s.phase === 'market' && s.day === 3 && team(s).players.length > ROSTER.max) return 'You have ' + team(s).players.length + ' players. Release ' + (team(s).players.length - ROSTER.max) + ' to start the season.'
    if (s.phase === 'draft' && s.draft.at < s.draft.order.length) return 'The draft is not over.'
    return ['review', 'contracts', 'draft', 'market'].includes(s.phase) ? null : no
  }
  return no
}

// Anyone you could sign or draft looks unlike your own men, so a face you chose is the face you get.
function freshFaces(s) {
  const mine = team(s).players.map(p => p.face), spare = Array.from({ length: 20 }, (_, i) => i).filter(f => !mine.includes(f))
  const others = [...s.league.freeAgents, ...(s.draft?.pool ?? [])], uses = f => others.filter(p => p.face === f).length
  for (const p of others) if (mine.includes(p.face)) p.face = spare.reduce((a, b) => uses(b) < uses(a) ? b : a)
}

function run(s, { type, args }) {
  const m = s.live
  if (m) {
    const us = m.sides.findIndex(x => x.club === s.club)
    if (type === 'play') M.play(m)
    if (type === 'go') m.halt = null
    if (type === 'timeout') M.timeout(m, us)
    if (type === 'coach') M.setPlan(m, us, args)
    if (type === 'sub') M.swap(m, us, args.out, args.on)
    if (type === 'handBack') M.handBack(m, us)
    if (type === 'shot') M.play(m, args)
    if (type === 'skip' || type === 'finish') M.playOn(m, type === 'finish')
    if (m.over) { s.live = null; finishDay(s, m) }
    return
  }
  const l = s.lineup
  if (type === 'club') {
    s.club = args
    startSeason(s)
    // The first lesson: a good player sits on the bench. The player puts him in.
    const five = l.starters.map(id => own(s, id)).sort(byRating), sub = team(s).players.filter(p => !l.starters.includes(p.id) && p.position === five[1].position).sort(byRating)[0]
      ?? team(s).players.filter(p => !l.starters.includes(p.id)).sort(byRating)[0]
    l.starters = l.starters.map(id => id === five[1].id ? sub.id : id)
    s.guide = 'lineup'
  }
  if (type === 'guide') s.guide = null
  if (type === 'swap') { l.starters = l.starters.map(id => id === args[0] ? args[1] : id); l.resting = l.resting.filter(id => id !== args[1]); l.mended = false }
  if (type === 'auto') { l.starters = bestFive(team(s).players, l.resting); if (l.starters.length < 5) mendLineup(s); l.mended = false }
  if (type === 'rest') {
    l.resting = l.resting.includes(args) ? l.resting.filter(id => id !== args) : [...l.resting, args]
    if (l.starters.includes(args)) { mendLineup(s); l.mended = false }
  }
  if (type === 'plan') Object.assign(l, { attack: args.attack, defense: args.defense, rotation: args.rotation })
  if (type === 'practice') s.practice.drill = args
  if (type === 'train') { const { men } = s.practice; if (men[args.id] === args.skill) delete men[args.id]; else men[args.id] = args.skill }
  if (type === 'tip') { mendLineup(s); s.live = kickOff(s, myGame(s), true); s.guide = null; l.mended = false }
  if (type === 'sim') {
    // Your assistant picks the five and the plan in games you do not watch.
    const { phase } = s, until = phase === 'season' ? Math.min(ROUNDS, s.round + (args ?? ROUNDS)) : s.round + (args ?? 99)
    s.guide = null
    do finishDay(s); while (s.phase === phase && s.round < until)
  }
  if (type === 'trade' || (type === 'answer' && args)) {
    const { club, give, get } = type === 'trade' ? args : s.offer, { text, back } = swap(s, s.club, club, give, get)
    news(s, 'Trade done. ' + text + ' to the ' + clubName(club) + ' for ' + back + '.', 'good')
    s.deals++; s.offer = null
    clearTraining(s)
    if (s.phase === 'season') { mendLineup(s); cover(s, club) }
    else l.starters = l.starters.filter(id => own(s, id))
  }
  if (type === 'answer' && !args) s.offer = null
  if (type === 'release') {
    const p = own(s, args)
    release(s, s.club, args)
    clearTraining(s)
    news(s, 'You release ' + p.name + '.')
    if (s.phase === 'season') mendLineup(s)
    else l.starters = l.starters.filter(id => id !== args)
  }
  if (type === 'sign') {
    const p = find(s, args.id), price = marketPrice(s, p, args.years)
    sign(s, s.club, args.id, price, args.years)
    news(s, p.name + ' signs for ' + money(price) + ' a year.', 'good')
  }
  if (type === 'extend') extend(s, s.club, own(s, args.id), args.years)
  if (type === 'scout') {
    const d = s.draft, p = d.pool.find(q => q.id === args)
    d.reports[args] = sports.scoutPlayer(p, roll(s, 'visit', args), { accuracy: 0.75, maxError: 16, prior: d.reports[args] })
    d.visits--; d.visited.push(args)
  }
  if (type === 'open') { s.draft.open = true; runDraft(s) }
  if (type === 'draft') { draftPlayer(s, args); runDraft(s) }
  if (type === 'assist') assistant(s)
  if (type === 'next') {
    if (s.phase === 'review') { if (s.trust <= 0) s.phase = 'over'; else summer(s) }
    else if (s.phase === 'contracts') turnYear(s)
    else if (s.phase === 'draft') openMarket(s)
    else marketDay(s)
  }
  freshFaces(s)
}

export const league = {
  init(seed) {
    return {
      seed, phase: 'choose', club: null, league: newLeague(seed), round: 0, day: 0, results: [], schedule: [], rests: [], playoffs: null, finish: null,
      lineup: { starters: [], resting: [], attack: 'motion', defense: 'man', rotation: 'even', mended: false },
      tapes: Object.fromEntries(CLUB_IDS.map(c => [c, []])), morale: {}, why: {}, growth: {}, practice: { drill: 'rest', men: {} }, work: {}, gained: {}, deals: 0, offer: null, live: null, report: null, draft: null,
      goal: null, trust: 55, review: null, history: [], titles: Object.fromEntries(CLUB_IDS.map(c => [c, 0])), legends: [],
      records: { points: { value: 0 }, wins: { value: 0 } }, news: [], guide: null,
    }
  },
  legal: (s, command) => !why(s, command),
  step(s, commands) {
    for (const command of commands) run(s, command)
    return s
  },
  project: s => s,
  encode: s => s,
  // A save can be damaged or edited. Refuse it here, before the screen builds on it.
  // Version 1 was a six round demo with nothing worth keeping, so it becomes a new league.
  decode(raw, version = 2) {
    if (version < 2) return league.init(Number.isSafeInteger(raw?.seed) && raw.seed >= 0 ? raw.seed : 1)
    const s = structuredClone(raw), bad = what => { throw Error('Unreadable league save: ' + what) }
    const whole = n => Number.isSafeInteger(n) && n >= 0
    if (!s || !PHASES.includes(s.phase) || !whole(s.seed) || !whole(s.round) || !(s.trust >= 0 && s.trust <= 100)) bad('season')
    if (s.phase !== 'choose' && !Object.hasOwn(CLUBS, s.club)) bad('club')
    if (!whole(s.league?.year) || !Array.isArray(s.league.freeAgents) || ![s.news, s.history, s.legends, s.results, s.schedule, s.rests].every(Array.isArray)) bad('league')
    if (![s.morale, s.why, s.growth, s.records?.points, s.records?.wins, s.titles, s.tapes, s.lineup].every(v => v && typeof v === 'object')) bad('records')
    // Saves from before training had one player at extra work.
    s.practice ??= { drill: 'rest', men: {} }; s.work ??= {}; s.gained ??= {}
    delete s.train
    if (!Object.hasOwn(DRILLS, s.practice.drill) || !s.practice.men || Object.keys(s.practice.men).length > TRAINING.men || Object.values(s.practice.men).some(k => !Object.hasOwn(SKILLS, k))) bad('training')
    if (![s.work, s.gained].every(v => v && typeof v === 'object' && Object.values(v).every(x => x && Object.entries(x).every(([k, n]) => Object.hasOwn(SKILLS, k) && n >= 0)))) bad('training')
    const ids = new Set()
    const player = p => {
      if (!p || typeof p.id !== 'string' || ids.has(p.id) || typeof p.name !== 'string' || !Object.hasOwn(POSITIONS, p.position) || !whole(p.age) || !(p.face >= 0 && p.face < 20)) bad('player')
      if (!['in', 'out', 'pass', 'def', 'sta'].every(k => p.skills?.[k] >= 0 && p.skills[k] <= 99) || p.rating !== rate(p) || !whole(p.potential)) bad('player skills')
      if (!(p.health?.condition >= 0 && p.health.condition <= 100) || !whole(p.stats?.games) || !whole(p.career?.games)) bad('player record')
      ids.add(p.id)
    }
    for (const c of CLUB_IDS) {
      const t = s.league.teams?.[c]
      if (!Array.isArray(t?.players) || !Array.isArray(t.contracts) || !Array.isArray(t.picks) || !Array.isArray(s.tapes[c]) || !whole(s.titles[c])) bad('squad')
      t.players.forEach(player)
      if (t.players.some(p => !t.contracts.some(x => x.playerId === p.id && !x.released && x.years >= 1 && x.salaryPerYear >= 0))) bad('contract')
    }
    s.league.freeAgents.forEach(player)
    s.draft?.pool.forEach(player)
    if (s.phase === 'draft' && !(Array.isArray(s.draft?.order) && whole(s.draft.at))) bad('draft')
    const playing = s.phase === 'season' || s.phase === 'playoffs'
    if (playing && (new Set(s.lineup.starters).size !== 5 || s.lineup.starters.some(id => !own(s, id)))) bad('lineup')
    if (s.phase !== 'choose' && (!isPlan(s.lineup) || !Object.hasOwn(ROTATIONS, s.lineup.rotation) || !s.goal)) bad('plan')
    if (s.phase === 'playoffs' && !(s.playoffs?.semis?.length === 2)) bad('playoffs')
    if (s.live && (!playing || s.live.sides?.length !== 2 || !whole(s.live.seed) || !whole(s.live.trip) || !Array.isArray(s.live.log) ||
      s.live.sides.some(x => !Object.hasOwn(CLUBS, x.club) || !isPlan(x) || x.floor?.length !== 5 || new Set(x.floor).size !== 5 || x.floor.some(i => !x.squad?.[i])))) bad('live game')
    return s
  },
}
