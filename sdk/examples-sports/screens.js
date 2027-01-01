// Every screen as text for ui.patch. Nothing here changes the league. A button names its action in data-act
// and game.js runs it. Reasons on grey buttons come from why() in rules.js, so screen and rules agree.
import * as R from './rules.js'
import * as M from './match.js'
import { sports, ui } from './sdk.js'
import { CLUBS, CLUB_IDS, POSITIONS, SKILLS, ATTACKS, DEFENSES, DRILLS, ROTATIONS, TRAINING, CAP, ROSTER, ROUNDS, DEADLINE } from './data.js'
import { learns, words, pay } from './players.js'

const { money, clubName, ordinal } = R
const esc = ui.escapeHtml
const list = (items, draw) => items.map(draw).join('')
const pct = n => Math.round(n * 100) + '%'
const last = name => esc(String(name ?? '').split(' ').at(-1))
const many = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')
const each = (n, games) => games ? (n / games).toFixed(1) : '0'
const attr = v => JSON.stringify(v ?? null).replaceAll('&', '&amp;').replaceAll("'", '&#39;')

export const crest = (club, size = 40) => `<img class="crest" src="./art/${club}.webp" alt="" style="height:${size}px;width:${size}px">`
const face = (p, size = 44) => `<img class="face" src="./art/face${p.face}.webp" alt="" width="${size}" height="${size}">`
const button = (act, arg, label, { cls = '', off = null, name = '', pressed } = {}) =>
  `<button type="button" data-act="${esc(act)}" data-arg='${attr(arg)}' class="${esc(cls)}"${off ? ' disabled' : ''}${name ? ` aria-label="${esc(name)}"` : ''}${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${label}</button>`
// A button for a rules command. Greyed with the reason when the rules refuse it.
const order = (s, type, args, label, cls = '') => {
  const off = R.why(s, { type, args })
  return button('do', [type, args], label + (off && cls.includes('why') ? `<small>${off}</small>` : ''), { cls, off })
}
const legs = c => c >= 75 ? 'Fresh' : c >= 55 ? 'OK' : c >= 40 ? 'Tired' : 'Worn out'
const bar = (value, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.round(value)}%"></i></span>`
const energy = p => p.health.injury ? `<span class="hurt">Injured, ${p.health.injury.gamesRemaining} ${p.health.injury.gamesRemaining === 1 ? 'game' : 'games'}</span>`
  : `<span class="legs ${p.health.condition < 55 ? 'low' : ''}">${bar(p.health.condition)}${Math.round(p.health.condition)} ${legs(p.health.condition)}</span>`
const morale = (s, p) => s.morale[p.id] ?? 50
const deal = (s, club, p) => { const c = R.contract(s, club, p.id); return c ? money(c.salaryPerYear) + ' to ' + (c.signingYear + c.years - 1) : '' }
const record = r => r.wins + '-' + r.losses

// ---- Title and club choice ----
export function title(saved, confirm, sound, history) {
  if (confirm) return `<p class="ask">A new career replaces the one you have.</p>${button('fresh', null, 'Replace it', { cls: 'go' })}${button('keep', null, 'Go back')}`
  return (saved ? button('resume', null, `Continue<small>${saved}</small>`, { cls: 'go' }) : '') + button('new', null, 'New career', { cls: saved ? '' : 'go' }) + (saved && history ? button('checkpoints', null, 'Earlier saves') : '') + '<button type="button" data-replays>Replays</button>' + button('help', null, 'How to play') + button('sound', null, sound ? 'Sound: on' : 'Sound: off')
}
export const refused = earlier => (earlier ? button('earlier', null, 'Open an earlier save', { cls: 'go' }) : '') + button('startAgain', null, 'Start again', { cls: earlier ? '' : 'go' })
export function chooseClub(s, v) {
  const pick = v.pick ?? 'gulls', c = CLUBS[pick], squad = [...R.team(s, pick).players].sort((a, b) => b.rating - a.rating)
  return `<div class="choose"><h2>Pick your club</h2>
  <div class="clubs">${list(CLUB_IDS, id => button('pick', id, `${crest(id, 54)}<b>${clubName(id)}</b><small>${CLUBS[id].start}</small>`, { pressed: id === pick }))}</div>
  <section class="card picked" style="--club:${c.color}">${crest(pick, 84)}<div><h3>${c.town} ${c.name}</h3><p>${c.note}</p>
  <p class="dim">Squad strength ${Math.round(R.power(s, pick))}, ${ordinal(R.powerRank(s, pick))} of 8. Best player: ${squad[0].name}, ${POSITIONS[squad[0].position]}, ${squad[0].rating}.</p></div>
  <div class="five">${list(squad.slice(0, 5), p => `<div>${face(p, 48)}<b>${last(p.name)}</b><small>${POSITIONS[p.position]} ${p.rating}</small></div>`)}</div></section>
  ${button('do', ['club', pick], 'Run the ' + c.name, { cls: 'go wide' })}</div>`
}

// ---- Frame ----
export function top(s) {
  if (!s.club) return `<div class="who"><b>Harbor League</b></div><button id="pause" data-key="pause" type="button">Menu</button>`
  const row = R.table(s).find(r => r.id === s.club)
  return `${crest(s.club, 40)}<div class="who"><b>${clubName(s.club)}</b><span>${['draft', 'market'].includes(s.phase) ? 'Summer ' + R.year(s) : `${record(row)} · ${row.played ? ordinal(R.place(s)) + ' · ' : ''}${R.year(s)}`}</span></div>
  <span id="save" role="status"></span><button id="pause" data-key="pause" type="button">${s.live ? 'Pause' : 'Menu'}</button>`
}
const TABS = { club: 'Club', squad: 'Squad', moves: 'Moves', league: 'League', history: 'History' }
const ICONS = { club: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', squad: 'M8 11a4 4 0 100-8 4 4 0 000 8zm8 0a3 3 0 100-6 3 3 0 000 6zM1 21c0-5 3-8 7-8s7 3 7 8zm15 0h7c0-4-3-7-6-7l-2 .4c1 1.6 1 4 1 6.6z',
  moves: 'M3 7h13V3l6 6-6 6v-4H3zm18 10H8v4l-6-5 6-5v3h13z', league: 'M3 3h18v4H3zm0 7h13v4H3zm0 7h9v4H3z', history: 'M6 2h12v3h4c0 5-2 8-5 8.5-1 2-2 3-3 3.5V19h4v3H6v-3h4v-2c-1-.5-2-1.5-3-3.5C4 13 2 10 2 5h4z' }
export const tabs = (s, tab) => list(Object.keys(TABS), t => button('tab', t, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[t]}"/></svg><span>${t === 'club' && ['review', 'contracts', 'draft', 'market'].includes(s.phase) ? 'Summer' : TABS[t]}</span>${t === 'moves' && s.offer ? '<em>1</em>' : ''}`, { pressed: t === tab }))

// ---- Club: the day before a game ----
const planLine = (kind, name) => (kind === 'attack' ? ATTACKS : DEFENSES)[name].name
function lesson(s, v) {
  if (!s.guide) return ''
  const five = R.team(s).players.filter(p => s.lineup.starters.includes(p.id)), best = R.bestFive(R.team(s).players)
  const sub = R.team(s).players.filter(p => best.includes(p.id) && !s.lineup.starters.includes(p.id)).sort((a, b) => b.rating - a.rating)[0]
  const out = five.filter(p => !best.includes(p.id)).sort((a, b) => a.rating - b.rating)[0]
  const step = sub ? 1 : v.planned ? 3 : 2
  const text = sub ? v.tab === 'squad' && v.start && out ? `Now tap Sit next to <b>${out.name}</b> (${out.rating}).`
    : `<b>${sub.name}</b> (${sub.rating}) is on the bench. ${v.tab === 'squad' ? 'Tap Start on his row.' : 'Open Squad and start him.'}`
    : v.tab !== 'club' ? 'Good. Now go back to Club for the game plan.' : step === 2 ? 'Good five. Now tap Attack and choose how to score.' : 'You are ready. Tap Play the game.'
  return `<aside class="lesson"><span>${step} of 3</span><p>${text}</p>${order(s, 'guide', null, 'Skip tips')}</aside>`
}
function goal(s) {
  const row = R.table(s).find(r => r.id === s.club), g = s.goal
  return `<section class="card owner"><h3>The owner wants: ${g.text}</h3><p>${g.kind === 'wins' ? `You have ${row.wins} of ${g.wins}.` : `The first four go to the playoffs.${row.played ? ` You are ${ordinal(R.place(s))}.` : ''}`}</p>
  <div class="trust"><span>Trust</span>${bar(s.trust, s.trust < 30 ? 'low' : '')}<b>${s.trust}</b></div><p class="dim">${s.trust < 30 ? 'One more bad season could cost you the job.' : 'At 0 you lose the job. Reach the goal to gain trust.'}</p></section>`
}
const newsList = (s, n) => s.news.length ? `<section class="card news"><h3>News</h3><ul>${list(s.news.slice(0, n), x => `<li class="${esc(x.tone)}">${esc(x.text)}</li>`)}</ul></section>` : ''
function seriesLine(x) {
  return `<div class="series">${crest(x.higherSeed, 34)}<b>${x.wins[x.higherSeed]}</b><span>${x.id === 'final' ? 'Final' : 'Semifinal'}<br><small>first to ${(x.bestOf + 1) / 2}</small></span><b>${x.wins[x.lowerSeed]}</b>${crest(x.lowerSeed, 34)}</div>`
}
const bracket = s => s.playoffs ? `<section class="card"><h3>Playoffs</h3>${list([...s.playoffs.semis, ...(s.playoffs.final ? [s.playoffs.final] : [])], seriesLine)}</section>` : ''
function offerCard(s) {
  if (!s.offer) return ''
  const { club, give, get, need } = s.offer, a = R.find(s, get[0]), b = R.find(s, give[0])
  return `<section class="card offer"><h3>${crest(club, 28)}The ${clubName(club)} call</h3><p>They need a ${POSITIONS[need]}. They offer:</p>
  <div class="versus">${mini(s, club, a)}<span>for</span>${mini(s, s.club, b)}</div><div class="pair">${order(s, 'answer', true, 'Accept', 'go')}${order(s, 'answer', false, 'No thanks')}</div></section>`
}
const mini = (s, club, p) => `<div class="mini">${button('player', p.id, face(p, 48), { name: 'About ' + p.name })}<b>${last(p.name)}</b><small>${POSITIONS[p.position]} · ${p.age}</small><small>Rating ${p.rating}</small><small>${deal(s, club, p)}</small></div>`

export function club(s, v) {
  const game = R.myGame(s)
  if (!game) {
    return `<div class="cols"><div>${bracket(s)}<section class="card"><h3>${s.finish.indexOf(s.club) < 4 ? 'You are out of the playoffs' : 'No playoffs this year'}</h3><p>Watch the others finish, then plan the summer.</p>
    ${order(s, 'sim', 1, 'Next playoff day')}${order(s, 'sim', null, 'Finish the playoffs', 'go')}</section></div><div>${goal(s)}${newsList(s, 6)}</div></div>`
  }
  const { own, other, seen, rival, home } = R.preview(s, game), table = R.table(s), row = c => table.find(r => r.id === c), l = s.lineup
  const us = M.outlook(own, other), them = M.outlook(other, own), mine = R.habit(s, s.club), men = l.starters.map(id => R.find(s, id))
  const known = [seen.attack && planLine('attack', seen.attack), seen.defense && planLine('defense', seen.defense)].filter(Boolean)
  const low = men.filter(p => p.health.condition < 55 || p.health.injury)
  const series = R.mySeries(s), rest = s.phase === 'season' ? s.rests[s.round] : 2
  return `${lesson(s, v)}<div class="cols"><div>${offerCard(s)}
  <section class="card game" style="--club:${CLUBS[rival].color}"><p class="kicker">${series ? (series.id === 'final' ? 'Final' : 'Semifinal') + ', game ' + (series.results.length + 1) + '. First to ' + (series.bestOf + 1) / 2 : 'Round ' + (s.round + 1) + ' of ' + ROUNDS} · ${home ? 'Home' : 'Away'}</p>
  <div class="tie"><div>${crest(s.club, 74)}<b>${clubName(s.club)}</b><small>${series ? series.wins[s.club] + ' won' : record(row(s.club))}</small></div><span>vs</span><div>${crest(rival, 74)}<b>${clubName(rival)}</b><small>${series ? series.wins[rival] + ' won' : record(row(rival)) + (row(rival).played ? ' · ' + ordinal(R.place(s, rival)) : '')}</small></div></div>
  <p>${known.length ? 'They like to: ' + known.join(' and ').toLowerCase() + '.' : 'No clear habits yet. Your scouts will learn them as they play.'} Strength ${Math.round(R.power(s, s.club))} against ${Math.round(R.power(s, rival))}.</p>
  ${mine.attack || mine.defense ? `<p class="warn">They have seen you ${[mine.attack && planLine('attack', mine.attack).toLowerCase(), mine.defense && planLine('defense', mine.defense).toLowerCase()].filter(Boolean).join(' and ')} in most games. They will plan for it.</p>` : ''}
  ${order(s, 'tip', null, 'Coach it live', 'go wide')}<div class="pair">${button('quick', null, 'Sim this game<small>straight to the result</small>')}${button('sheet', 'ahead', 'Sim ahead<small>days or the season</small>')}</div></section></div>
  <div><section class="card plan"><h3>Game plan</h3>
  <div class="plans">${button('sheet', 'attack', `<small>Attack</small><b>${ATTACKS[l.attack].name}</b>`)}${button('sheet', 'defense', `<small>Defense</small><b>${DEFENSES[l.defense].name}</b>`)}${button('sheet', 'rotation', `<small>Minutes</small><b>${ROTATIONS[l.rotation].name}</b>`)}</div>
  <p>Expected points in 10 attacks: <b>${(us.points * 10).toFixed(1)}</b> for you, <b>${(them.points * 10).toFixed(1)}</b> for them.</p></section>
  ${trainingCard(s)}
  <section class="card"><h3>Starting five</h3><div class="five">${list(men, p => button('player', p.id, `${face(p, 52)}<b>${last(p.name)}</b>${bar(p.health.condition, p.health.condition < 55 ? 'low' : '')}`, { name: p.name + ', energy ' + Math.round(p.health.condition) }))}</div>
  ${l.mended ? '<p class="warn">Your assistant changed the five. Someone was not able to start.</p>' : ''}<p class="${low.length ? 'warn' : 'dim'}">${low.length ? low.map(p => last(p.name)).join(' and ') + (low.length > 1 ? ' are' : ' is') + ' tired. Tired players miss more and get hurt.' : `Everyone is ready. ${rest} ${rest === 1 ? 'day' : 'days'} off after this game.`}</p></section>
  ${goal(s)}${series ? bracket(s) : ''}${newsList(s, 5)}</div></div>`
}

const extraMen = s => Object.entries(s.practice.men).map(([id, skill]) => last(R.find(s, id).name) + ' (' + SKILLS[skill].toLowerCase() + ')')
function trainingCard(s) {
  const men = extraMen(s), { drill } = s.practice
  return `<section class="card"><h3>Training</h3><div class="plans two">${button('sheet', 'training', `<small>Whole squad</small><b>${DRILLS[drill].name}</b>`)}${button('sheet', 'training', `<small>Extra work</small><b>${men.length ? men.join(', ') : 'Nobody'}</b>`)}</div>
  <p class="dim">${drill === 'rest' && !men.length ? 'Nobody is training. Skills only go up now if you train them.' : 'You train after every game day. It costs energy.'}</p></section>`
}
/** About how many game days until the skill goes up. */
const daysTo = (s, p, skill, amount) => Math.max(1, Math.ceil((1 - (s.work[p.id]?.[skill] ?? 0)) / (amount * learns(p, skill))))
export function trainingSheet(s) {
  const { drill, men } = s.practice, squad = [...R.team(s).players].sort((a, b) => learns(b, 'def') * (b.potential - b.rating + 1) - learns(a, 'def') * (a.potential - a.rating + 1))
  const gained = Object.entries(s.gained).flatMap(([id, by]) => Object.entries(by).map(([k, n]) => `${last(R.find(s, id).name)} +${n} ${SKILLS[k].toLowerCase()}`))
  return `<h2>Training</h2><h3>The whole squad</h3><div class="options">${list(Object.entries(DRILLS), ([k, x]) => order(s, 'practice', k, `<b>${x.name}</b><span>${x.text}</span><small>${k === 'rest' ? 'No energy cost' : `Costs everyone ${TRAINING.squadCost} energy a game day`}</small>`).replace('<button', `<button aria-pressed="${k === drill}"`))}</div>
  <h3>Extra work, ${Object.keys(men).length} of ${TRAINING.men} players</h3><p class="dim">Three times as fast, one skill, ${TRAINING.extraCost} more energy. Young players with room to grow are first in the list.</p>
  <ul class="rows">${list(squad, p => `<li data-key="${p.id}">${button('player', p.id, `${face(p, 40)}<span class="name"><b>${p.name}</b><small>${men[p.id] ? 'Working on ' + SKILLS[men[p.id]].toLowerCase() : POSITIONS[p.position] + ' · ' + p.age}</small></span><span class="rate">${p.rating}<small>${p.potential > p.rating + 1 ? 'to ' + p.potential : 'at his best'}</small></span>`, { cls: 'row', name: 'Train ' + p.name, pressed: !!men[p.id] })}</li>`)}</ul>
  <p>${gained.length ? 'This season: ' + gained.join(', ') + '.' : 'No skill has gone up yet this season.'}</p>${button('close', null, 'Done', { cls: 'go wide' })}`
}

/** Bottom sheets: plan choices, skipping ahead, a player, help. */
export function planSheet(s, kind) {
  const { own, other } = R.preview(s), l = s.lineup, plan = extra => ({ attack: l.attack, defense: l.defense, rotation: l.rotation, ...extra })
  const table = { attack: ATTACKS, defense: DEFENSES, rotation: ROTATIONS }[kind]
  const effect = name => kind === 'attack' ? shots(M.outlook(own, other, name, other.defense)) : kind === 'defense' ? 'They get: ' + shots(M.outlook(other, own, other.attack, name), true) : ''
  return `<h2>${{ attack: 'How do you score?', defense: 'How do you stop them?', rotation: 'Who plays how long?' }[kind]}</h2>${kind === 'rotation' ? '' : '<p class="dim">Worked out for your five against what they usually do.</p>'}
  <div class="options">${list(Object.entries(table), ([name, x]) => button('plan', plan({ [kind]: name }), `<b>${x.name}</b><span>${x.text}</span>${effect(name) ? `<small>${effect(name)}</small>` : ''}`, { pressed: l[kind] === name }))}</div>${button('close', null, 'Done', { cls: 'go wide' })}`
}
const shots = o => `inside ${pct(o.in)}, deep ${pct(o.out)}, ${(o.points * 10).toFixed(1)} points in 10 attacks`
export function aheadSheet(s) {
  const left = DEADLINE - s.round
  return `<h2>Sim ahead</h2><p>Your assistant picks the five and the plan in these games. He does an average job.</p><div class="options">${order(s, 'sim', 1, 'One game day')}
  ${s.phase === 'season' && left > 1 ? order(s, 'sim', left, `To the trade deadline (${left} rounds)`) : ''}${order(s, 'sim', null, s.phase === 'season' ? 'To the end of the season' : 'To the end of the playoffs')}</div>${button('close', null, 'Go back', { cls: 'wide' })}`
}
export function playerSheet(s, id) {
  const p = R.find(s, id)
  if (!p) return `<p>He has left the league.</p>${button('close', null, 'Close', { cls: 'wide' })}`
  const where = R.clubOf(s, id), mine = where === s.club, report = s.draft?.reports[id], c = where && R.contract(s, where, id), st = p.stats
  const playing = s.phase === 'season' || s.phase === 'playoffs', dead = c ? c.salaryPerYear * (c.signingYear + c.years - R.year(s)) : 0
  if (report && !where) return `<div class="bio">${face(p, 92)}<div><h2>${p.name}</h2><p>${POSITIONS[p.position]} · ${p.age} · Prospect</p></div></div><p>Your scout thinks he is ${range(report.rating, report.uncertainty)} today and could reach ${range(report.potential, report.uncertainty)}.</p>${button('close', null, 'Close', { cls: 'wide' })}`
  return `<div class="bio">${face(p, 92)}<div><h2>${p.name}</h2><p>${POSITIONS[p.position]} · ${p.age} years · ${where ? clubName(where) : 'Free agent'}</p><p class="big">${p.rating}<small> now</small> ${p.potential > p.rating ? p.potential + '<small> possible</small>' : ''}</p></div></div>
  <div class="skills">${list(Object.entries(SKILLS), ([k, name]) => `<span>${name}</span>${bar(p.skills[k])}<b>${p.skills[k]}</b>`)}</div>
  <p>${energy(p)}</p>${mine ? `<p>Mood: <b>${words.mood(morale(s, p))}</b>. ${s.why[id] ?? (p.years ? 'Settled at the club.' : 'New at the club.')}</p>` : ''}
  ${c ? `<p>Contract: ${money(c.salaryPerYear)} a year until ${c.signingYear + c.years - 1}. A player of ${p.rating} usually costs ${money(pay(p.rating))}.</p>` : ''}
  <p>${st.games ? `This season: ${each(st.pts, st.games)} points, ${each(st.reb, st.games)} rebounds, ${each(st.ast, st.games)} assists in ${Math.round(st.minutes / st.games)} minutes.` : 'No games yet this season.'}${p.career.games ? ` Career: ${p.career.pts} points in ${p.career.games} games.` : ''}</p>
  ${mine && playing ? `<h3>Extra work</h3><div class="trio skillset">${list(Object.entries(SKILLS), ([k, name]) => { const on = s.practice.men[id] === k; return order(s, 'train', { id, skill: k }, `${name}<small>${on ? 'Training. Tap to stop' : `+1 in ${daysTo(s, p, k, TRAINING.extra)} game days`}</small>`).replace('<button', `<button aria-pressed="${on}"`) })}</div>${!s.practice.men[id] && R.why(s, { type: 'train', args: { id, skill: 'def' } }) ? `<p class="warn">${R.why(s, { type: 'train', args: { id, skill: 'def' } })}</p>` : ''}` : ''}
  ${mine ? `<div class="options">  ${order(s, 'release', id, `Release<small>You still pay him ${money(dead)} in total.</small>`, 'why bad')}</div>` : ''}${button('close', null, 'Close', { cls: 'wide' })}`
}
export const help = () => `<h2>How to play</h2><ul class="help">
<li><b>Win games.</b> The first four of eight clubs reach the playoffs.</li>
<li><b>Pick five.</b> You want a Guard, a Wing and a Big. Tired players miss more and get hurt.</li>
<li><b>Pick a plan.</b> A packed paint stops the Bigs. Chasing stops shooters. Clubs learn what you repeat.</li>
<li><b>Coach the game.</b> Tap Subs to change a player, or call a timeout to cool down a hot rival and change the plan. No time? Sim the game, or sim the rest of it.</li>
<li><b>Train.</b> Pick a drill for the squad and extra work for two players. Skills go up during the season, and it costs energy.</li>
<li><b>Build.</b> Trade before round ${DEADLINE + 1}. In summer you keep players, draft new ones and shop. The cap is ${money(CAP)}.</li>
<li><b>Keep the job.</b> The owner sets a goal each season. Trust falls when you miss it.</li></ul>${button('close', null, 'Got it', { cls: 'go wide' })}`

// ---- Squad ----
export function squad(s, v) {
  const l = s.lineup, players = [...R.team(s).players].sort((a, b) => b.rating - a.rating), playing = s.phase === 'season' || s.phase === 'playoffs'
  const starters = playing ? l.starters.map(id => R.find(s, id)) : [], bench = players.filter(p => !starters.includes(p))
  const row = p => {
    const starts = starters.includes(p), resting = l.resting.includes(p.id)
    let act = ''
    if (playing && v.start) act = starts ? button('swap', [p.id, v.start], 'Sit', { cls: 'go', name: p.name + ' sits' }) : p.id === v.start ? button('start', null, 'Cancel') : ''
    else if (playing) act = starts ? button('do', ['rest', p.id], 'Rest', { off: R.why(s, { type: 'rest', args: p.id }), name: 'Rest ' + p.name + ' tonight' })
      : resting ? button('do', ['rest', p.id], 'Resting', { pressed: true, name: p.name + ' rests tonight. Tap to undo' }) : button('start', p.id, 'Start', { off: p.health.injury ? 'He is injured.' : null, name: 'Start ' + p.name })
    return `<li data-key="${p.id}" class="${v.start && !starts && p.id !== v.start ? 'faint' : ''}">${button('player', p.id, `${face(p, 46)}<span class="name"><b>${p.name}</b><small>${POSITIONS[p.position]} · ${p.age} · ${words.best(p)}${s.practice.men[p.id] ? ' · training' : ''}</small>${energy(p)}</span><span class="rate">${p.rating}<small>${p.potential > p.rating + 1 ? 'to ' + p.potential : words.mood(morale(s, p))}</small></span>`, { cls: 'row', name: 'About ' + p.name })}${act}</li>`
  }
  const lacks = playing ? ['G', 'B'].filter(k => !starters.some(p => p.position === k)).map(k => ({ G: 'No Guard starts. You will lose the ball more.', B: 'No Big starts. You will lose rebounds.' })[k]) : []
  const unhappy = players.filter(p => morale(s, p) < 40)
  return `${lesson(s, v)}<div class="cols"><div>${v.start ? `<p class="lead">Who sits so ${last(R.find(s, v.start).name)} can start?</p>` : ''}
  ${playing ? `<div class="line"><h2>Starting five</h2>${button('do', ['auto', null], 'Best five')}</div><ul class="rows">${list(starters, row)}</ul>${list(lacks, t => `<p class="warn">${t}</p>`)}</div><div><h2>Bench</h2>` : '<h2>Squad</h2>'}<ul class="rows">${list(bench, row)}</ul>
  <p class="dim">Tap a player for his skills, contract and mood.</p></div></div>
  <section class="card sums"><span><b>${players.length}</b> players of ${ROSTER.max}</span><span><b>${money(R.payroll(s))}</b> of ${money(CAP)} cap</span><span><b>${unhappy.length || 'None'}</b> unhappy${unhappy.length ? ': ' + unhappy.map(p => last(p.name)).join(', ') : ''}</span></section>`
}

// ---- Moves: trades and free agents ----
export function moves(s, v) {
  const seg = v.moves ?? 'trade'
  return `<div class="seg">${button('seg', 'trade', 'Trade', { pressed: seg === 'trade' })}${button('seg', 'sign', 'Free agents', { pressed: seg === 'sign' })}</div>${seg === 'trade' ? offerCard(s) + trade(s, v) : market(s)}`
}
function trade(s, v) {
  const t = v.trade, rivals = CLUB_IDS.filter(c => c !== s.club), club = t.club ?? rivals[0]
  const chip = (owner, key, picked, side) => {
    const isPick = key.startsWith('pick:'), p = isPick ? null : R.find(s, key)
    return `<li data-key="${key}">${button('toggle', [side, key], isPick ? `<span class="name"><b>${R.pickName(key)}</b></span>` : `${face(p, 38)}<span class="name"><b>${last(p.name)}</b><small>${POSITIONS[p.position]} ${p.age}${p.health.injury ? ' · hurt' : ''}</small><small>${deal(s, owner, p)}</small></span><span class="rate">${p.rating}${p.potential > p.rating + 1 ? `<small>to ${p.potential}</small>` : ''}</span>`, { pressed: picked, cls: 'chip', name: isPick ? R.pickName(key) : p.name + ', ' + p.rating })}</li>`
  }
  const reply = R.tradeReply(s, club, t.give, t.get), open = R.tradesOpen(s)
  const after = t.give.length || t.get.length ? R.payroll(s) - t.give.reduce((n, k) => n + (R.contract(s, s.club, k)?.salaryPerYear ?? 0), 0) + t.get.reduce((n, k) => n + (R.contract(s, club, k)?.salaryPerYear ?? 0), 0) : R.payroll(s)
  return `<div class="shop">${list(rivals, c => button('rival', c, crest(c, 36), { pressed: c === club, name: clubName(c) }))}</div>
  <div class="deal"><div><h3>You give</h3><ul>${list(R.tradeAssets(s, s.club), k => chip(s.club, k, t.give.includes(k), 'give'))}</ul></div><div><h3>${clubName(club)} give</h3><ul>${list(R.tradeAssets(s, club), k => chip(club, k, t.get.includes(k), 'get'))}</ul></div></div>
  <div class="reply ${reply.ok ? 'yes' : ''}"><p><b>${reply.ok ? 'Yes. ' : ''}</b>${reply.text}${reply.wanted === undefined ? '' : `<small>They value your side at ${reply.offer} and want ${reply.wanted}. Your payroll would be ${money(after)}.</small>`}</p>
  <div class="pair">${button('do', ['trade', { club, give: t.give, get: t.get }], 'Make the trade', { cls: 'go', off: reply.ok ? null : reply.text })}${button('sweeten', null, 'What would help?', { off: open && t.get.length && !reply.ok ? null : 'Pick a player you want first.' })}</div></div>`
}
function market(s) {
  const free = [...s.league.freeAgents].sort((a, b) => b.rating - a.rating).slice(0, 24), open = s.phase === 'market' || s.phase === 'season'
  return `<p class="lead">${open ? `You have ${money(Math.max(0, R.room(s)))} of cap room and ${R.team(s).players.length} of ${ROSTER.max} players. $1M deals are always allowed.` : 'The market opens after the draft.'}</p>
  <ul class="rows free">${list(free, p => {
    const offers = [1, 2, 3].map(years => ({ years, price: R.marketPrice(s, p, years), off: R.why(s, { type: 'sign', args: { id: p.id, years } }) }))
    return `<li data-key="${p.id}">${button('player', p.id, `${face(p, 46)}<span class="name"><b>${p.name}</b><small>${POSITIONS[p.position]} · ${p.age} · ${words.best(p)}</small></span><span class="rate">${p.rating}${p.potential > p.rating + 1 ? `<small>to ${p.potential}</small>` : ''}</span>`, { cls: 'row', name: 'About ' + p.name })}
    ${open ? `<div class="trio">${list(offers, o => button('do', ['sign', { id: p.id, years: o.years }], `${money(o.price)}<small>${o.years} ${o.years === 1 ? 'year' : 'years'}</small>`, { off: o.off, name: 'Sign ' + p.name + ' for ' + o.years + ' years at ' + money(o.price) }))}</div>${offers.every(o => o.off) ? `<p class="dim">${offers[0].off}</p>` : ''}` : ''}</li>`
  })}</ul>`
}

// ---- League and history ----
export function league(s) {
  const table = R.table(s), all = CLUB_IDS.flatMap(c => R.team(s, c).players.map(p => ({ p, c }))), bookOf = Object.fromEntries(all.map(({ p }) => [p.id, p.stats]))
  const day = s.phase === 'season' ? s.round - 1 : ROUNDS - 1, results = s.results.slice(day * 4, day * 4 + 4)
  const leaders = [['pts', 'Points'], ['reb', 'Rebounds'], ['ast', 'Assists']]
  return `<div class="cols"><div>${bracket(s)}<section class="card"><h3>Table</h3><table class="standings"><thead><tr><th></th><th>Club</th><th>W</th><th>L</th><th>+/-</th><th>Run</th></tr></thead><tbody>
  ${list(table, (r, i) => `<tr class="${r.id === s.club ? 'me' : ''} ${i === 3 ? 'cut' : ''}"><td>${i + 1}</td><td>${crest(r.id, 26)}${clubName(r.id)}</td><td>${r.wins}</td><td>${r.losses}</td><td>${r.scored - r.conceded}</td><td>${r.streak > 0 ? 'W' + r.streak : r.streak < 0 ? 'L' + -r.streak : ''}</td></tr>`)}</tbody></table><p class="dim">The first four reach the playoffs.</p></section></div>
  <div>${results.length ? `<section class="card"><h3>Last round</h3>${list(results, r => `<div class="result">${crest(r.home, 26)}<span class="${r.homeScore > r.awayScore ? 'won' : ''}">${clubName(r.home)}</span><b>${r.homeScore} - ${r.awayScore}</b><span class="${r.awayScore > r.homeScore ? 'won' : ''}">${clubName(r.away)}</span>${crest(r.away, 26)}</div>`)}</section>
  <section class="card"><h3>Leaders this season</h3><div class="leaders">${list(leaders, ([key, name]) => `<div><h4>${name}</h4>${list(sports.leagueLeaders(bookOf, key, 5), row => { const { p, c } = all.find(x => x.p.id === row.playerId); return `<p>${crest(c, 20)}<span>${last(p.name)}</span><b>${row.value}</b></p>` })}</div>`)}</div></section>` : '<section class="card"><h3>Results</h3><p>No games yet. Results and leading players show up here after round 1.</p></section>'}</div></div>`
}
const VERDICT = { 2: 'Better than asked', 1: 'Goal reached', 0: 'Goal missed', '-1': 'Goal missed badly' }
const STAGE = { title: 'Champions', final: 'Lost the final', playoffs: 'Lost the semifinal', out: 'No playoffs' }
export function history(s) {
  const legends = [...s.legends.map(x => ({ ...x, done: true })), ...CLUB_IDS.flatMap(c => R.team(s, c).players.filter(p => p.career.pts > 150).map(p => ({ name: p.name, club: c, pts: p.career.pts, games: p.career.games })))].sort((a, b) => b.pts - a.pts).slice(0, 8)
  const mine = s.history.filter(h => h.stage === 'title').length, { points, wins } = s.records
  return `<div class="cols"><div><section class="card"><h3>Your career</h3>${s.history.length ? `<p>${s.history.length} ${s.history.length === 1 ? 'season' : 'seasons'}, ${s.history.reduce((n, h) => n + h.wins, 0)} wins, ${mine} ${mine === 1 ? 'title' : 'titles'}.</p>
  <table><thead><tr><th>Year</th><th>W-L</th><th>Finish</th><th>Champion</th></tr></thead><tbody>${list([...s.history].reverse(), h => `<tr class="${h.stage === 'title' ? 'me' : ''}"><td>${h.year}</td><td>${h.wins}-${h.losses}</td><td>${STAGE[h.stage]}</td><td>${crest(h.champion, 22)}${clubName(h.champion)}</td></tr>`)}</tbody></table>`
    : '<p>Your first season is under way. Every season you finish is kept here, with its champion.</p>'}</section>
  <section class="card"><h3>Records</h3><p>Most points in a game: ${points.value ? `<b>${points.value}</b>, ${esc(points.name)}, ${clubName(points.club)}, ${points.year}` : 'none yet'}.</p><p>Your best season: ${wins.value ? `<b>${wins.value} wins</b>, ${wins.year}` : 'none yet'}.</p></section></div>
  <div><section class="card"><h3>Titles</h3><div class="titles">${list([...CLUB_IDS].sort((a, b) => s.titles[b] - s.titles[a]), c => `<span class="${c === s.club ? 'me' : ''}">${crest(c, 40)}<b>${s.titles[c]}</b></span>`)}</div></section>
  <section class="card"><h3>Most career points</h3>${legends.length ? list(legends, x => `<p class="result">${x.club ? crest(x.club, 24) : ''}<span>${esc(x.name)}${x.done ? ' (retired)' : ''}</span><b>${x.pts}</b></p>`) : '<p>The list starts at 150 points.</p>'}</section></div></div>`
}

// ---- The live game ----
export const clock = (left, quarter) => { const t = Math.round(left * M.QUARTER_MINUTES * 60 / M.TRIPS); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') }
export const period = q => q < 4 ? 'Quarter ' + (q + 1) : 'Overtime' + (q > 4 ? ' ' + (q - 3) : '')
export function live(s, m, v) {
  const e = v.shown, us = m.sides.findIndex(x => x.club === s.club), score = v.score, me = m.sides[us]
  const nameOf = id => CLUBS[id]?.name ?? m.sides.flatMap(x => x.squad).find(p => p.id === id)?.name ?? ''
  const lines = m.log.slice(0, v.known).slice(-6).reverse(), mood = m.momentum * (us ? -1 : 1), q = e?.quarter ?? m.quarter
  const men = me.floor.map(i => me.squad[i]), stopped = v.panel || m.over ? 'Play has stopped.' : null
  return `<div class="live">
  <div class="board"><div>${crest(m.sides[0].club, 38)}<span>${clubName(m.sides[0].club)}</span><b>${score[0]}</b></div><p>${period(q)}<strong>${clock(e ? e.left : M.length(m), q)}</strong></p><div><b>${score[1]}</b><span>${clubName(m.sides[1].club)}</span>${crest(m.sides[1].club, 38)}</div></div>
  <div class="court" data-keep><canvas width="1200" height="638" role="img" aria-label="The court"></canvas></div>
  <div class="feed"><div class="flow"><span>${mood > 2.5 ? 'You have the momentum' : mood < -2.5 ? 'They have the momentum' : 'Even game'}</span><i class="${mood < 0 ? 'theirs' : ''}" style="--m:${Math.min(1, Math.abs(mood) / 10)}"></i></div>
  <ol>${list(lines, x => `<li class="${x.pts ? 'pts' : ''} ${x.team === us ? 'ours' : ''}"><span>${x.score[0]}-${x.score[1]}</span><p>${M.describe(m, x, nameOf)}</p></li>`)}</ol></div>
  <div class="floor">${list(men, p => button('subs', p.id, `${face(p, 40)}<b>${last(p.name)}</b><small>${p.pts} pts</small>${bar(p.condition, p.condition < 55 ? 'low' : '')}`, { name: 'Take off ' + p.name + ', energy ' + Math.round(p.condition), off: stopped }))}</div>
  <div class="calls">${button('timeout', null, `Timeout<small>${me.timeouts} left</small>`, { off: stopped ?? R.why({ ...s, live: s.live ?? m }, { type: 'timeout' }) })}${button('subs', null, `Subs<small>${me.mine ? 'you decide' : 'assistant'}</small>`, { off: stopped })}
  ${button('speed', null, `Speed<small>${v.speed}</small>`)}${button('skip', null, 'Sim<small>to the break</small>', { off: stopped })}${button('finish', null, 'Sim<small>to the end</small>', { off: m.over ? 'Play has stopped.' : null })}</div>
  ${v.panel ? `<div class="panel">${v.panel === 'last' ? lastShot(s, m, us) : v.subs ? subsPanel(m, us, v) : breakPanel(s, m, us, v.panel)}</div>` : ''}</div>`
}
function breakPanel(s, m, us, kind) {
  const me = m.sides[us], them = m.sides[1 - us], ratio = ([a, b]) => `${a} of ${b}`
  const cards = (table, current, key) => list(Object.entries(table), ([name, x]) => {
    const plan = { attack: me.attack, defense: me.defense, [key]: name }
    const o = key === 'attack' ? M.outlook(me, them, name, them.defense) : M.outlook(them, me, them.attack, name)
    return button('coach', plan, `<b>${x.name}</b><small>${(o.points * 10).toFixed(1)} ${key === 'attack' ? 'for you' : 'for them'}</small>`, { pressed: current === name })
  })
  const lead = me.score - them.score
  return `<h2>${kind === 'timeout' ? 'Timeout' : m.quarter < 4 ? 'Break after quarter ' + m.quarter : 'Overtime'}. ${lead ? `You ${lead > 0 ? 'lead' : 'trail'} by ${Math.abs(lead)}.` : 'All square.'}</h2>
  <table class="versusTable"><thead><tr><th></th><th>You</th><th>${clubName(them.club)}</th></tr></thead><tbody><tr><td>Inside</td><td>${ratio(me.shots.in)}</td><td>${ratio(them.shots.in)}</td></tr><tr><td>Deep</td><td>${ratio(me.shots.out)}</td><td>${ratio(them.shots.out)}</td></tr><tr><td>Lost balls</td><td>${me.lost}</td><td>${them.lost}</td></tr></tbody></table>
  <p>They now ${ATTACKS[them.attack].name.toLowerCase()} and ${DEFENSES[them.defense].name.toLowerCase()}. Numbers are points expected in 10 attacks.</p>
  <h3>Attack</h3><div class="grid2">${cards(ATTACKS, me.attack, 'attack')}</div><h3>Defense</h3><div class="grid2">${cards(DEFENSES, me.defense, 'defense')}</div>
  <div class="stick"><div class="pair">${button('subs', null, 'Subs')}${button('finish', null, 'Sim to the end')}</div>${button('goon', null, kind === 'timeout' ? 'Back to the game' : m.quarter < 4 ? 'Play quarter ' + (m.quarter + 1) : 'Play overtime', { cls: 'go wide' })}</div>`
}
function subsPanel(m, us, v) {
  const me = m.sides[us], on = me.floor.map(i => me.squad[i]), bench = me.squad.filter(p => !on.includes(p)).sort((a, b) => b.rating - a.rating), off = me.squad.find(p => p.id === v.out)
  const reason = off && bench.map(p => M.cannotSwap(m, us, off.id, p.id)).find(Boolean)
  const row = (p, act, arg, extra) => button(act, arg, `${face(p, 40)}<span><b>${last(p.name)}</b><small>${POSITIONS[p.position]} · ${p.rating} · ${legs(p.condition)}</small>${bar(p.condition, p.condition < 55 ? 'low' : '')}</span>`, extra)
  return `<h2>${off ? 'Who comes on for ' + last(off.name) + '?' : 'Who comes off?'}</h2>${reason ? `<p class="warn">${reason}</p>` : ''}<div class="subs">
  <div><h3>On the floor</h3>${list(on, p => row(p, 'out', p.id, { pressed: v.out === p.id }))}</div>
  <div><h3>Bench</h3>${list(bench, p => row(p, 'sub', p.id, { off: off ? M.cannotSwap(m, us, off.id, p.id) : 'Pick who comes off first.' }))}</div></div>
  <p>${me.mine ? 'Your five stays on until the break. Watch their legs.' : 'Your assistant makes the changes until you do.'}</p>
  <div class="stick">${me.mine ? button('handBack', null, 'Let the assistant decide', { cls: 'wide' }) : ''}${button('subsDone', null, v.panel === 'subs' ? 'Back to the game' : 'Done', { cls: 'go wide' })}</div>`
}
function lastShot(s, m, us) {
  const me = m.sides[us], behind = m.sides[1 - us].score - me.score, all = M.lastShots(m)
  const best = kind => all.filter(x => x.kind === kind).sort((a, b) => b.chance - a.chance).slice(0, 2)
  const does = kind => { const d = (kind === 'in' ? 2 : 3) - behind; return d > 0 ? 'puts you ahead' : d === 0 ? 'ties the game' : 'is not enough alone' }
  return `<h2>${clock(M.length(m) - m.trip, m.quarter)} left. ${behind ? 'You trail by ' + behind + '.' : 'The game is tied.'}</h2><p>Your ball. Who takes the big shot?</p>
  <div class="options">${list([...best('in'), ...best('out')], x => { const p = me.squad.find(q => q.id === x.who); return button('shot', { who: x.who, kind: x.kind }, `${face(p, 44)}<span><b>${last(p.name)} ${x.kind === 'in' ? 'drives inside' : 'shoots a 3'}</b><small>${pct(x.chance)} chance. A score ${does(x.kind)}.</small></span>`, { cls: 'big' }) })}</div>`
}
export function report(s, v) {
  const m = s.report, us = m.sides.findIndex(x => x.club === s.club), me = m.sides[us], them = m.sides[1 - us], won = me.score > them.score, side = m.sides[v.box === 'them' ? 1 - us : us]
  const reasons = M.explain(m, us), men = [...side.squad].filter(p => p.trips).sort((a, b) => b.trips - a.trips), star = [...me.squad].sort((a, b) => b.pts + b.reb + b.ast - a.pts - a.reb - a.ast)[0]
  return `<div class="cols report"><div><section class="card final ${won ? 'won' : ''}"><p class="kicker">${won ? 'You win' : 'You lose'}</p><div class="tie">${list(m.sides, x => `<div>${crest(x.club, 64)}<b class="score">${x.score}</b><small>${clubName(x.club)}</small></div>`)}</div>
  <table><thead><tr><th></th>${list(me.quarters, (_, i) => `<th>${i < 4 ? i + 1 : 'OT'}</th>`)}</tr></thead><tbody>${list(m.sides, x => `<tr class="${x.club === s.club ? 'me' : ''}"><td>${clubName(x.club)}</td>${list(x.quarters, q => `<td>${q}</td>`)}</tr>`)}</tbody></table></section>
  <section class="card"><button type="button" data-replays>Review game</button><h3>Why you ${won ? 'won' : 'lost'}</h3><ul>${reasons.length ? list(reasons, t => `<li>${t}</li>`) : `<li>${won ? 'It could have gone either way. You made the last shots.' : 'It could have gone either way. They made the last shots.'}</li>`}</ul><p>Best man: ${star.name}, ${many(star.pts, 'point')}, ${many(star.reb, 'rebound')}, ${many(star.ast, 'assist')}.</p></section>${button('done', null, 'Continue', { cls: 'go wide' })}</div>
  <div><section class="card"><div class="seg">${button('box', 'us', clubName(s.club), { pressed: v.box !== 'them' })}${button('box', 'them', clubName(them.club), { pressed: v.box === 'them' })}</div>
  <table class="box"><thead><tr><th>Player</th><th>Min</th><th>Pts</th><th>Reb</th><th>Ast</th><th>Shots</th></tr></thead><tbody>${list(men, p => `<tr><td>${last(p.name)}</td><td>${Math.round(p.trips * M.TRIP_MINUTES)}</td><td><b>${p.pts}</b></td><td>${p.reb}</td><td>${p.ast}</td><td>${p.made}/${p.shots}</td></tr>`)}</tbody></table></section></div></div>`
}

// ---- Summer ----
const steps = (s, now) => `<ol class="steps">${list(['Review', 'Contracts', 'Draft', 'Market'], (t) => `<li class="${t === now ? 'on' : ''}">${t}</li>`)}</ol>`
export function review(s) {
  const r = s.review, [before, after] = r.trust
  return `${steps(s, 'Review')}<div class="cols"><div><section class="card final ${r.stage === 'title' ? 'won' : ''}"><p class="kicker">${r.year} champions</p>${crest(r.champion, 110)}<h2>${CLUBS[r.champion].town} ${clubName(r.champion)}</h2><p>They beat the ${clubName(r.runnerUp)} in the final.</p></section>
  <section class="card"><div class="award">${`<img class="face" src="./art/face${r.mvp.face}.webp" alt="" width="56" height="56">`}<div><h3>Player of the year</h3><p>${r.mvp.name}, ${clubName(r.mvp.club)}</p><p class="dim">Top scorer: ${r.scorer.name}, ${each(r.scorer.pts, r.scorer.games)} a game</p></div></div></section></div>
  <div><section class="card owner"><h3>${VERDICT[r.verdict]}</h3><p>The owner asked: ${r.goal.toLowerCase()}. You won ${r.wins} of ${r.wins + r.losses} and finished ${ordinal(r.place)}. ${STAGE[r.stage]}.</p>
  <button type="button" data-replays>Review game</button><div class="trust"><span>Trust</span>${bar(after, after < 30 ? 'low' : '')}<b>${after}</b></div><p class="${after < before ? 'warn' : 'dim'}">${after === before ? 'No change' : after > before ? 'Up from ' + before : 'Down from ' + before}. ${after <= 0 ? 'The owner has had enough.' : after < 30 ? 'Next season has to be better.' : ''}</p></section>
  ${order(s, 'next', null, after <= 0 ? 'Hear the owner out' : 'Go to contracts', 'go wide')}</div></div>`
}
export function contracts(s) {
  const out = R.expiring(s).sort((a, b) => b.rating - a.rating), left = R.room(s, s.club, R.year(s) + 1)
  const grown = R.team(s).players.map(p => ({ p, by: s.growth[p.id] ?? 0 })).sort((a, b) => b.by - a.by)
  return `${steps(s, 'Contracts')}<div class="cols"><div><h2>Who stays?</h2><p class="lead">These contracts end now. Whoever you do not sign leaves. You have <b>${money(Math.max(0, left))}</b> of room for next year.</p>
  ${out.length ? `<ul class="rows free">${list(out, p => { const offs = [1, 2, 3].map(years => R.why(s, { type: 'extend', args: { id: p.id, years } }))
    return `<li data-key="${p.id}">${button('player', p.id, `${face(p, 46)}<span class="name"><b>${p.name}</b><small>${POSITIONS[p.position]} · ${p.age} · ${words.mood(morale(s, p))}</small></span><span class="rate">${p.rating}${p.potential > p.rating + 1 ? `<small>to ${p.potential}</small>` : ''}</span>`, { cls: 'row', name: 'About ' + p.name })}
    <div class="trio">${list([1, 2, 3], y => button('do', ['extend', { id: p.id, years: y }], `${money(R.extension(s, p, y))}<small>${y} ${y === 1 ? 'year' : 'years'}</small>`, { off: offs[y - 1], name: 'Keep ' + p.name + ' for ' + y + ' years' }))}</div>${offs.every(Boolean) ? `<p class="warn">${offs[0]}</p>` : ''}</li>` })}</ul>` : '<section class="card"><p>Nobody left to decide on. The squad for next year is set.</p></section>'}</div>
  <div><section class="card"><h3>How they changed this summer</h3><p class="dim">Young players grow faster when they play. Players over 30 slip.</p>${list(grown, ({ p, by }) => `<p class="result">${face(p, 32)}<span>${p.name}, ${p.age}</span><b class="${by > 0 ? 'up' : by < 0 ? 'down' : ''}">${p.rating} (${by > 0 ? '+' : ''}${by})</b></p>`)}</section>
  <div class="pair">${order(s, 'assist', null, 'Let the assistant decide')}${order(s, 'next', null, 'Go to the draft', 'go')}</div></div></div>`
}
const range = (n, by) => Math.max(0, Math.round(n - by)) + ' to ' + Math.min(99, Math.round(n + by))
export function draft(s) {
  const d = s.draft, mine = R.onClock(s), done = d.at >= d.order.length, next = d.order.slice(d.at).findIndex(o => o.club === s.club), first = d.order.findIndex(o => o.club === s.club)
  const status = !d.open ? (first < 0 ? 'You traded your picks away. ' : `Your first pick is number ${first + 1}. `) + `Your scout can visit ${d.visits} more ${d.visits === 1 ? 'player' : 'players'}. A visit narrows the guess.` : mine ? `Pick ${d.at + 1} is yours.` : done ? 'The draft is over.' : 'Other clubs are picking.'
  return `${steps(s, 'Draft')}<div class="cols"><div><h2>${mine ? 'You are on the clock' : 'The draft'}</h2><p class="lead">${status}</p>
  ${done ? drafted(s) : `<ul class="rows free">${list(d.pool.slice(0, 14), p => { const r = d.reports[p.id], u = r.uncertainty
    return `<li data-key="${p.id}">${button('player', p.id, `${face(p, 46)}<span class="name"><b>${p.name}</b><small>${POSITIONS[p.position]} · ${p.age}${d.visited.includes(p.id) ? ' · visited' : ''}</small><small>Now ${range(r.rating, u)}. Could reach ${range(r.potential, u)}.</small></span>`, { cls: 'row', name: 'About ' + p.name })}
    <div class="duo">${mine ? order(s, 'draft', p.id, 'Draft', 'go') : ''}${order(s, 'scout', p.id, d.visited.includes(p.id) ? 'Visited' : 'Scout')}</div></li>` })}</ul>`}</div>
  <div><section class="card"><h3>Order</h3><p class="dim">The four weakest clubs drew lots for the first picks.</p><ol class="picks">${list(d.order, (o, i) => { const t = d.taken[i]; return `<li class="${o.club === s.club ? 'me' : ''} ${i === d.at && d.open ? 'now' : ''}"><span>${i + 1}</span>${crest(o.club, 24)}<b>${t ? t.name : clubName(o.club)}</b><small>${t ? POSITIONS[t.position] : i < 8 ? 'Round 1' : 'Round 2'}</small></li>` })}</ol></section>
  ${!d.open ? order(s, 'open', null, 'Start the draft', 'go wide') : ''}${done ? '' : `<div class="pair">${order(s, 'assist', null, 'Let the assistant pick')}</div>`}</div></div>`
}
function drafted(s) {
  const mine = s.draft.taken.map(t => R.find(s, t.id)).filter(p => p && R.clubOf(s, p.id) === s.club)
  return `<ul class="rows free">${list(mine, p => `<li>${button('player', p.id, `${face(p, 64)}<span class="name"><b>${p.name}</b><small>${POSITIONS[p.position]} · ${p.age} · ${words.best(p)}</small><small>${p.potential > p.rating ? 'Could reach ' + p.potential + '.' : ''}</small></span><span class="rate">${p.rating}</span>`, { cls: 'row' })}</li>`)}</ul>
  <p class="dim">${mine.length ? 'Welcome to the squad. Young players grow faster when they play.' : 'You made no picks this year.'}</p>${order(s, 'next', null, 'Go to the market', 'go wide')}`
}
export function summerMarket(s) {
  const n = R.team(s).players.length, lacks = Object.keys(POSITIONS).filter(k => R.team(s).players.filter(p => p.position === k).length < 2)
  return `${steps(s, 'Market')}<div class="line"><h2>Market, day ${s.day} of 3</h2></div><p class="lead">Prices fall each day, but other clubs shop too. ${n < ROSTER.min ? `You have ${n} players. Below ${ROSTER.min}, your assistant fills the bench with cheap ones.` : ''} ${lacks.length ? 'You are short of ' + lacks.map(k => POSITIONS[k] + 's').join(' and ') + '.' : ''}</p>
  ${market(s)}<div class="stick pair">${order(s, 'assist', null, 'Let the assistant shop')}${order(s, 'next', null, s.day < 3 ? 'End day ' + s.day : 'Start the season', 'go why')}</div>`
}
export function over(s) {
  const titles = s.history.filter(h => h.stage === 'title').length, wins = s.history.reduce((n, h) => n + h.wins, 0)
  return `<div class="cols"><section class="card final">${crest(s.club, 110)}<h2>The owner lets you go</h2><p>You missed the goal once too often. You ran the ${clubName(s.club)} for ${s.history.length} ${s.history.length === 1 ? 'season' : 'seasons'}: ${wins} wins and ${titles} ${titles === 1 ? 'title' : 'titles'}.</p>${button('new', null, 'New career', { cls: 'go wide' })}</section><div>${history(s)}</div></div>`
}
