// Never reuse the live map, clock or save slot for an imported game.
import { debug } from './sdk.js'
import * as games from './rules.js'

function describe(s) {
  if (games.league) {
    const match = s.live ?? s.report
    const me = match?.sides.find(side => side.club === s.club)
    const other = match?.sides.find(side => side !== me)
    const period = s.live ? 'Quarter ' + (match.quarter + 1) : match ? 'Final' : s.phase
    return ['Season ' + (match?.year ?? s.league.year) + ' · Round ' + ((match?.day ?? s.round) + 1),
      me && other ? period + ' · ' + me.club + ' ' + me.score + ' – ' + other.score + ' ' + other.club : period,
      me && 'Turnovers ' + me.lost + ' · Made threes ' + me.shots.out[0] + '/' + me.shots.out[1],
      s.club && 'Owner trust ' + s.trust].filter(Boolean)
  }
  if (games.campaign) {
    const result = ['report', 'over'].includes(s.phase) && s.report
    const stage = s.stage + (result?.won ? 0 : 1)
    return ['Battle ' + stage + ' · ' + s.phase,
      result ? (result.won ? 'Victory' : 'Defeat') + ' in round ' + result.rounds : s.b && 'Round ' + s.b.round,
      result ? result.fell.length + ' heroes fell · ' + result.medals + ' medals earned'
        : s.b && s.b.units.filter(u => u.side === 'hero' && u.hp > 0).length + ' heroes standing',
      s.medals + ' medals · ' + s.supplies + ' supplies'].filter(Boolean)
  }
  if (!s.battle) return ['Before deployment']
  const b = s.battle, stats = b.sides[0].count
  return [b.won === null ? 'In battle' : b.won === 0 ? 'Victory' : 'Defeat',
    b.squads.filter(q => q.side === 0).length + ' friendly squads · ' + b.squads.filter(q => q.side === 1).length + ' enemy squads',
    stats.trained + ' trained · ' + stats.beaten + ' beaten · ' + stats.lost + ' lost',
    Math.floor(stats.wood) + ' wood · ' + Math.floor(stats.ore) + ' ore gathered']
}
self.onmessage = ({ data: { manifest, report, build } }) => {
  try {
    self.postMessage(debug.reviewReport(manifest, games.league ?? games.campaign ?? games.rules, report, build, describe))
  } catch (error) { self.postMessage({ error: error.message }) }
}
