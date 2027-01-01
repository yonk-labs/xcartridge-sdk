// Every word and button outside the canvas. Buttons carry data-do, and game.js acts on it.
import { CRIER, EVENTS, FASHION, GOAL_PRIZE, HOUSES, LEVELS, LEVELS_UP, PROJECTS, RIVALS, SEASONS, SKIES, TRADES, YEAR } from './data.js'
import { crowd, fairAt, moodGoal, passing, reachable, seasonAt, seasonOf, shopAt, skyAt, SPOTS, spotOf, stepsTo, trade, weekOf, yours } from './town.js'
import { answerText, planText, settleCost } from './rivals.js'
import { costOf, crierCost, deedPrice, eventChoice, goalAt, goalNow, houseWorth, rank, rentOf, resale, table, upgradeCost, whyNot, worth } from './rules.js'
import { after, laterNet, weekNet } from './advice.js'
import { ui } from './sdk.js'

const esc = ui.escapeHtml
const button = (label, action, { off = '', cls = '', data = {}, title } = {}) =>
  `<button type="button" data-key="${esc(action + Object.values(data).join(''))}" data-do="${esc(action)}" class="${esc(cls)}"${Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${title ? ` aria-label="${esc(title)}"` : ''}${off ? ' disabled' : ''}>${label}</button>`
const face = (who, size = 64) => `<img class="face" src="./art/${who}.webp" alt="" width="${size}" height="${size}">`
const thumb = (name, size = 34) => `<img class="thumb" src="./art/${name}.webp" alt="" width="${size}" height="${size}">`
export const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n)
const tint = n => `<b class="${n > 0 ? 'good' : n < 0 ? 'bad' : ''}">${signed(n)}</b>`
const percent = times => signed(Math.round((times - 1) * 100)) + '%'
const weeks = n => n + (n === 1 ? ' week' : ' weeks')
const place = n => ['', '1st', '2nd', '3rd', '4th'][n]
export const pitchName = p => 'pitch ' + (p + 1)
export const stallName = (s, p) => TRADES[shopAt(s, p).trade].name.toLowerCase() + ' on ' + pitchName(p)

// ---- Title, levels, the end ----
export const where = s => `${SEASONS[seasonOf(s)]}, week ${weekOf(s) + 1}, ${s.cash} coins`
export function title(s, { sound, note, refused, best }) {
  if (refused) return `<div class="cover"><h1>Cobble Row</h1><p>This save cannot be opened.</p><nav>${button('Start again', 'renew', { cls: 'main' })}</nav>
    <p class="note">${note || 'It stays as it is until you start again. Reload to try it once more.'}</p></div>`
  const going = s.phase === 'play'
  return `<div class="cover"><h1>Cobble Row</h1><p>One market street. Three rivals. A year to become its richest trader.</p>
    <nav>${going ? button(`Continue <small>${s.result ? 'The year is over' : where(s)}</small>`, 'continue', { cls: 'main' }) : ''}${button('New market', 'levels', { cls: going ? '' : 'main' })}${button('Sound: ' + (sound ? 'on' : 'off'), 'sound')}</nav>
    ${best.length ? `<p class="note">Best years: ${best.map(([level, b]) => `${LEVELS[level].name} ${place(b.rank)}, ${b.worth} coins`).join('. ')}</p>` : ''}${note ? `<p class="note">${note}</p>` : ''}</div>`
}
export const levels = replacing => `<div class="cover solid"><h2>What kind of year?</h2>${Object.entries(LEVELS).map(([id, l]) => button(`<b>${l.name}</b> <small>${l.text} You start with ${l.cash} coins.</small>`, 'begin', { cls: 'choice', data: { level: id } })).join('')}
  <p>${replacing ? '<b>This replaces the market you have now.</b>' : 'A year is 48 weeks, about 20 minutes. It saves by itself.'}</p>${button('Back', 'title')}</div>`

const standings = rows => `<ol class="table">${rows.map((r, i) => `<li class="${r.who}">${r.who === 'you' ? '<span class="face you">You</span>' : face(r.who, 44)}<span>${place(i + 1)} <b>${r.who === 'you' ? 'You' : RIVALS[r.who].name}</b></span><b>${r.worth}</b></li>`).join('')}</ol>`
export function over(s) {
  const { broke, table: rows } = s.result, at = s.result.rank, met = s.met.filter(Boolean).length
  const head = broke ? 'The bailiffs came' : ['', 'First trader of the Row', 'Second on the Row', 'Third on the Row', 'Last on the Row'][at]
  const text = broke ? 'Two weeks in a row ended below zero, so your stalls were sold.' : at === 1 ? 'The whole town came to the last market of the year, and most of it stopped at your stalls.' : `${RIVALS[rows[0].who].name} is richer by ${rows[0].worth - worth(s)} coins. Next year could be yours.`
  return `<div class="cover solid"><h1>${head}</h1><p>${text}</p>${standings(rows)}<p>${broke ? '' : `Season targets met: ${met} of 4. `}Counted: coins, pitches, houses, and half of what your stalls cost.</p>
    <nav>${broke ? '' : button('Keep trading <small>No end date</small>', 'stay')}${button('New market', 'levels', { cls: 'main' })}${button('Title', 'title')}</nav></div>`
}

// ---- Top line and clock ----
export function ledger(s) {
  const to = moodGoal(s).to
  return button(`<b class="${s.cash < 0 ? 'bad' : ''}">${s.cash}</b> <small>coins</small>`, 'books', { title: s.cash + ' coins. Open the books' }) +
    button(`<b>${s.mood}${Math.abs(to - s.mood) < 2 ? '' : to > s.mood ? '↑' : '↓'}</b> <small>mood</small>`, 'mood', { title: 'Town mood ' + s.mood + ' of 100, heading to ' + to }) +
    button(`<b>${SKIES[skyAt(s, weekOf(s))].name}</b> <small>${SEASONS[seasonOf(s)]} ${weekOf(s) % YEAR + 1}</small>`, 'almanac', { title: `Week ${weekOf(s) % YEAR + 1} of 48, ${SEASONS[seasonOf(s)]}, ${SKIES[skyAt(s, weekOf(s))].name}. Open the almanac` }) +
    button(`<b>${place(rank(s))}</b> <small>of 4</small>`, 'rivals', { title: 'You are ' + place(rank(s)) + ' of 4 traders. See the rivals' })
}
export function clock(s, { running, left, speed, wait }) {
  const fast = button('Speed ' + speed + '×', 'speed', { cls: 'speed' })
  if (running) return button('Pause', 'hold', { cls: 'main' }) + button('Skip', 'skip') + fast
  if (wait) return button(wait, 'answer', { cls: 'main wide' })
  if (left) return button(`Go on <small>${left} ${left === 1 ? 'day' : 'days'} left</small>`, 'goon', { cls: 'main' }) + fast
  return button('Day', 'day') + button('Run a week', 'week', { cls: 'main' }) + button('Until needed', 'until') + fast
}

// Beside the panel on a large screen.
export function aside(s) {
  const now = weekOf(s), fairs = Array.from({ length: Math.max(0, s.free ? 24 : YEAR - now) }, (_, i) => [now + i, fairAt(s, now + i)]).filter(([, f]) => f).slice(0, 3)
  return `<h4>The race</h4>${standings(table(s))}<h4>Coming up</h4><ul class="weeks">${[`<li><b>Next week</b><span>${now + 1 < YEAR || s.free ? SKIES[skyAt(s, now + 1)].name : 'The end of the year'}</span></li>`, ...fairs.map(([week, f]) => `<li><b>${week === now ? 'Now' : 'Week ' + (week % YEAR + 1)}</b><span>${f.name}: ${starsOf(f)}</span></li>`)].join('')}</ul>`
}

// ---- What a choice does, from the rules ----
export function goalText(s, season = seasonOf(s)) {
  const g = goalAt(s, season)
  return { earn: `Take ${g.n} coins this season`, trades: `Run ${g.n} different trades`, mood: `Town mood of ${g.n}`, fine: `${g.n} stalls that are fine or famous` }[g.kind]
}
export function choiceName(c, s) {
  const { type, args } = c
  return { open: () => `Open a ${TRADES[args.trade].name.toLowerCase()}`, upgrade: () => `Make it a ${LEVELS_UP[Math.min(2, (shopAt(s, args.pitch)?.level ?? 0) + 1)].name.toLowerCase()}`, close: () => 'Close this stall',
    price: () => ['Set low prices', 'Set fair prices', 'Set high prices'][args.price + 1], deed: () => `Buy ${pitchName(args.pitch)}`, house: () => 'Buy ' + HOUSES[args.house].name.replace(/^The/, 'the'),
    build: () => ({ gate: 'Open the river gate', north: 'Pave the north yard', south: 'Pave the south yard', lamps: 'Put up street lamps', stones: 'Lay new paving' })[args.what] ?? `Build the ${PROJECTS[args.what].name.toLowerCase()}`,
    crier: () => 'Hire the town crier' }[type]()
}
const reasons = why => why.filter(([, n]) => Math.abs(n - 1) > 0.015).sort((a, b) => Math.abs(Math.log(b[1])) - Math.abs(Math.log(a[1])))
const chips = (why, most) => reasons(why).slice(0, most).map(([words, n]) => `<li class="${n > 1 ? 'up' : 'down'}">${percent(n)} ${words}</li>`).join('')
const people = rows => rows.reduce((n, r) => n + r.customers, 0)

// The lines under a choice: what changes on the street, taken from the state after it.
function effects(s, c) {
  const then = after(s, c), was = trade(s), now = trade(then), lines = [], { type, args } = c
  if (type === 'open' || type === 'price' || type === 'upgrade') {
    const row = now.find(r => r.pitch === args.pitch)
    lines.push(`Today ${row.customers} customers${row.missed ? ` and ${row.missed} turned away` : ''}, ${row.coins} coins.` + (type === 'open' ? ` Rent and wages ${Math.round(rentOf(s, args.pitch) / 4) + LEVELS_UP[0].wage * 7} a week.` : type === 'upgrade' ? ` It can serve ${LEVELS_UP[shopAt(then, args.pitch).level].serves} a day. Wages ${LEVELS_UP[shopAt(then, args.pitch).level].wage * 7} a week.` : ''))
  }
  if (type === 'build') lines.push(PROJECTS[args.what].hint)
  if (type === 'crier') lines.push(CRIER.hint)
  if (type === 'close') lines.push(`You get ${resale(shopAt(s, args.pitch))} coins back. The pitch is free for anybody.`)
  if (type === 'deed') lines.push('No more rent. No rival can take the pitch or hire your people there. It counts at full price at the end of the year.')
  if (type === 'house') lines.push(`Pays ${HOUSES[args.house].pays} coins a week. Counts as ${houseWorth(args.house)} coins at the end of the year.`)
  const crowds = [s, then].map(x => crowd(x).gates.reduce((a, b) => a + b, 0))
  if (Math.round(crowds[1] - crowds[0])) lines.push(`${signed(Math.round(crowds[1] - crowds[0]))} visitors today.`)
  const mood = moodGoal(then).to - moodGoal(s).to
  if (mood) lines.push(`Town mood heads ${mood > 0 ? 'up' : 'down'} by ${Math.abs(mood)}.`)
  const others = now.filter(r => r.owner === 'you' && r.pitch !== args.pitch).map(r => [r, r.customers - (was.find(x => x.id === r.id)?.customers ?? 0)]).filter(([, n]) => n).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3)
  if (others.length) lines.push(others.map(([r, n]) => `${TRADES[shopAt(then, r.pitch).trade].short} ${signed(n)}`).join(', ') + ' customers a day.')
  return lines.join(' ')
}

// One card for every purchase: price, weekly change from the forecast, and why. Then the button that does it.
export function card(s, c, { change, refused }) {
  const { type, args } = c, then = refused && !refused.startsWith('Needs') ? null : after(s, c), row = then && args.pitch !== undefined ? trade(then).find(r => r.pitch === args.pitch) : null, cost = costOf(s, c)
  const far = Math.min(8, s.free ? 8 : YEAR - weekOf(s) - 1), later = then && far > 1 && type !== 'crier' ? laterNet(then, far) - laterNet(s, far) : null
  const spots = type === 'build' && PROJECTS[args.what].spot ? `<div class="seg">${SPOTS.map((_, i) => button(['West', 'Middle', 'River'][i] + ' square', 'where', { data: { spot: i }, cls: args.spot === i ? 'on' : '', off: spotOf(s, i) })).join('')}</div>` : ''
  return `<div class="head"><h3>${choiceName(c, s)}</h3></div>
    <div class="say"><p class="sums">${cost < 0 ? `<span>You get <b class="good">${-cost}</b></span>` : `<span>Costs <b>${cost || 'nothing'}</b></span>`}${change === null ? '' : `<span>Next 7 days ${tint(change)}</span>`}${later === null ? '' : `<span>In ${far} weeks ${tint(later)} a week</span>`}</p>
    ${then ? `<p>${effects(s, c)}</p>` : ''}${row && type !== 'deed' ? `<ul class="why">${chips(row.why, 3)}</ul>` : ''}</div>${spots}
    <div class="foot">${button('Back', 'back')}${button(refused || (cost > 0 ? `${choiceName(c, s)} <small>${cost} coins</small>` : choiceName(c, s)), 'confirm', { cls: 'main', off: refused })}</div>`
}

// ---- The panel ----
const ideaButton = (s, idea) => {
  const lane = idea.args.what === 'north' || idea.args.what === 'south'
  return button(`Idea: ${choiceName(idea, s)}${idea.args.pitch !== undefined && idea.type !== 'deed' ? ' on ' + pitchName(idea.args.pitch) : ''} <small>${idea.cost > 0 ? 'Costs ' + idea.cost + '. ' : ''}Worth ${idea.coins} more after ${idea.weeks} weeks${lane ? ' with a stall there' : ''}</small>`, 'idea', { cls: 'idea' })
}
const owing = '<p class="bad"><b>You are below zero. If the next week ends below zero too, the market is sold.</b> Close a stall or cut costs.</p>'
export function home(s, { tip, idea }) {
  const season = seasonOf(s), g = goalAt(s, season), now = goalNow(s, g), left = 12 - weekOf(s) % 12
  const goal = s.free ? 'The year is done. Trade as long as you like.' : `<b>${goalText(s)}</b> by the end of ${SEASONS[season].toLowerCase()}. Now ${Math.max(0, now)}. ${weeks(left)} left.`
  const plan = Object.keys(s.rivals).filter(who => s.rivals[who].plan)[0]
  return `<button type="button" class="goal" data-do="goal" data-key="goal"><i style="width:${s.free ? 0 : Math.max(0, Math.min(100, now / g.n * 100))}%"></i><span>${goal}</span></button>
    <div class="say">${tip ? `<p class="tip">${tip}</p>` : ''}${s.owing ? owing : ''}
    ${plan && !tip ? `<p class="warn">${planText(s, plan)} ${answerText(s.rivals[plan].plan)}</p>` : ''}${!tip && !plan ? '<p>Tap a pitch, a square or a house on the street. Tap a number at the top to see what is behind it.</p>' : ''}</div>
    ${idea && !tip ? ideaButton(s, idea) : ''}
    <div class="foot">${button('Build', 'builds')}${button('Almanac', 'almanac')}${button('Rivals', 'rivals')}${button('Books', 'books')}</div>`
}
export function empty(s, pitch, changes, first) {
  const open = reachable(s, pitch), owned = s.deeds.includes(pitch)
  if (!open) return `<div class="head"><h3>Pitch ${pitch + 1}</h3>${close}</div><div class="say"><p>No lane goes here yet. Paving the ${pitch < 8 ? 'north' : 'south'} yard opens two pitches with low rent.</p></div>
    <div class="foot">${button(`Pave the yard <small>${PROJECTS.north.cost} coins</small>`, 'pick', { cls: 'main', data: { type: 'build', what: pitch < 8 ? 'north' : 'south' } })}</div>`
  return `<div class="head"><h3>Pitch ${pitch + 1}</h3><p class="${first ? 'tip' : ''}">${first ? 'Pick a trade. The number is what it earns in the next 7 days.' : owned ? 'Yours. No rent.' : `Rent ${Math.round(rentOf(s, pitch) / 4)} a week`}${first ? '' : ` · ${Math.round(passersAt(s, pitch))} pass by a day`}</p>${close}</div>
    <div class="grid">${Object.entries(TRADES).map(([id, t]) => button(`${thumb(id)}<span>${t.short} <small>${tint(changes[id])}</small></span>`, 'pick', { data: { type: 'open', pitch, trade: id }, title: `${t.name}, ${signed(changes[id])} coins in the next 7 days. ${t.hint}` })).join('')}</div>
    <div class="foot">${button(owned ? 'You own this pitch' : `Buy the pitch <small>${deedPrice(s, pitch)} coins</small>`, 'pick', { data: { type: 'deed', pitch }, off: owned })}</div>`
}
const passersAt = (s, pitch) => crowd(s).gates.reduce((n, people, g) => n + people * passing(s, stepsTo(s, pitch)[g]), 0)
const close = '<button type="button" class="x" data-do="leave" data-key="x" aria-label="Close">&times;</button>'
export function stall(s, pitch) {
  const shop = shopAt(s, pitch), t = TRADES[shop.trade], row = trade(s).find(r => r.pitch === pitch), mine = shop.owner === 'you'
  const top = `<div class="head"><h3>${mine ? t.name : RIVALS[shop.owner].name + ', ' + t.name.toLowerCase()}</h3><p>${LEVELS_UP[shop.level].name}, pitch ${pitch + 1}${mine ? ` · today ${row.coins - LEVELS_UP[shop.level].wage - Math.round(rentOf(s, pitch) / 28) < 0 ? 'loses' : 'earns'} ${Math.abs(row.coins - LEVELS_UP[shop.level].wage - Math.round(rentOf(s, pitch) / 28))}` : ''}</p>${close}</div>`
  if (!mine) {
    const same = yours(s).some(x => x.trade === shop.trade)
    return `${top}<div class="say"><p>${row.customers} customers a day. ${same ? `You sell ${t.short.toLowerCase()} too. The better stall keeps its custom, then the cheaper, then the nearer.` : `If you sell ${t.short.toLowerCase()} as well, a better or cheaper stall wins the custom.`}</p><ul class="why">${chips(row.why, 3)}</ul></div><div class="foot">${button(`About ${RIVALS[shop.owner].name}`, 'rivals', { cls: 'main' })}</div>`
  }
  const big = shop.level > 1
  return `${top}<div class="say"><p><b>${row.customers}</b> of ${LEVELS_UP[shop.level].serves} served, <b>${row.coins}</b> coins a day.${row.missed ? ` <b class="warn">${row.missed} turned away.</b>` : ''}</p><ul class="why">${chips(row.why, 4)}</ul></div>
    <div class="seg">${[-1, 0, 1].map(price => button(['Low', 'Fair', 'High'][price + 1] + ' prices', 'pick', { data: { type: 'price', pitch, price }, cls: shop.price === price ? 'on' : '', off: shop.price === price })).join('')}</div>
    <div class="foot">${button(big ? 'Best size' : `Bigger <small>${upgradeCost(shop)} coins</small>`, 'pick', { data: { type: 'upgrade', pitch }, off: big })}${button(s.deeds.includes(pitch) ? 'Pitch is yours' : `Buy pitch <small>${deedPrice(s, pitch)} coins</small>`, 'pick', { data: { type: 'deed', pitch }, off: s.deeds.includes(pitch) })}${button(`Close <small>+${resale(shop)} coins</small>`, 'pick', { data: { type: 'close', pitch } })}</div>`
}
export function builds(s, spot) {
  const icon = { well: 'well', puppets: 'puppets', linden: 'linden', lamps: 'lamp', gate: 'river', north: 'cart', south: 'cart', stones: 'house1' }
  const list = Object.entries(PROJECTS).filter(([, p]) => spot === undefined || p.spot), free = SPOTS.findIndex((_, i) => !spotOf(s, i)), call = whyNot(s, { type: 'crier', args: {} }) === 'Still calling'
  return `<div class="head"><h3>${spot === undefined ? 'Build for the street' : ['West', 'Middle', 'River'][spot] + ' square'}</h3>${close}</div>
    ${spot === undefined ? '' : `<div class="say">${list.map(([, p]) => `<p><b>${p.name}:</b> ${p.hint}</p>`).join('')}</div>`}
    <div class="grid three${spot === undefined ? '' : ' low'}">${list.map(([id, p]) => button(`${thumb(icon[id], 28)}<span>${p.name} <small>${s.built[id] ? 'built' : p.cost}</small></span>`, 'pick', { data: { type: 'build', what: id, ...(p.spot && { spot: spot ?? Math.max(0, free) }) }, off: s.built[id] })).join('')}
    ${spot === undefined ? button(`${thumb('musician', 28)}<span>${CRIER.name} <small>${call ? 'calling now' : crierCost(s)}</small></span>`, 'pick', { data: { type: 'crier' }, off: call }) : ''}</div>`
}
export function built(s, spot) {
  const p = PROJECTS[spotOf(s, spot)]
  return `<div class="head"><h3>${p.name}</h3>${close}</div><div class="say"><p>${p.hint}</p></div>`
}
export function house(s, i) {
  const h = HOUSES[i], who = s.houses[i]
  return `<div class="head"><h3>${h.name}</h3>${close}</div><div class="say"><p>${who === 'you' ? `Yours. It pays ${h.pays} coins a week.` : who ? `${RIVALS[who].name} owns it.` : `For sale at ${h.cost} coins. It pays ${h.pays} a week and counts as ${houseWorth(i)} at the end of the year.`}</p></div>
    ${who ? '' : `<div class="foot">${button(`Buy it <small>${h.cost} coins</small>`, 'pick', { cls: 'main', data: { type: 'house', house: i } })}</div>`}`
}
export function gate(s, river) {
  const { why, gates } = crowd(s)
  if (river && !s.built.gate) return `<div class="head"><h3>River gate</h3><p>Shut</p>${close}</div><div class="say"><p>${PROJECTS.gate.hint} Pitches at the river end get busy, and fish comes in fresh.</p></div><div class="foot">${button(`Open the gate <small>${PROJECTS.gate.cost} coins</small>`, 'pick', { cls: 'main', data: { type: 'build', what: 'gate' } })}</div>`
  return `<div class="head"><h3>${river ? 'River gate' : 'Town gate'}</h3><p>${Math.round(gates[+river])} people come in today</p>${close}</div><div class="say"><ul class="why">${chips(why, 8)}</ul></div>`
}

export function report(s, idea) {
  const r = s.report, net = r.took + r.let - r.rent - r.wages, sorted = [...r.stalls].sort((a, b) => b.net - a.net), best = sorted[0], worst = sorted.at(-1)
  const today = trade(s), cause = pitch => { const row = today.find(x => x.pitch === pitch), down = row && reasons(row.why).find(([, n]) => n < 1); return down ? ` (${down[1] ? percent(down[1]) : ''} ${down[0].toLowerCase()})` : '' }
  const why = [...r.came.map(([w, n]) => `${esc(w)} ${percent(n)}`), ...r.gone.map(([w]) => `no more ${esc(w[0].toLowerCase() + w.slice(1))}`)].filter(x => !/ [+−]?0%$/.test(x)).slice(0, r.news.length ? 1 : 3)
  const more = r.was === null ? '' : `Sales ${signed(r.took - r.was)} on the week before.`
  // Two lines of news fit a phone. What touches your own street comes first, and the rest is one tap away.
  const news = [...r.news].sort((a, b) => /\byour?s?\b/i.test(b) - /\byour?s?\b/i.test(a)), told = news.slice(0, 2).map(esc).join(' ') + (news.length > 2 ? ' There is more under Rivals.' : '')
  return `<div class="head"><h3>Week ${r.week % YEAR + 1}: ${net < 0 ? 'lost' : 'made'} ${Math.abs(net)}</h3><p>took ${r.took}, rent ${r.rent}, wages ${r.wages}${r.let ? `, houses +${r.let}` : ''}</p>${close}</div>
    <div class="say">${s.owing ? owing : told ? `<p class="warn">${told}</p>` : ''}${best ? `<p>Best: <b>${TRADES[best.trade].short}</b> ${tint(best.net)}.${worst !== best ? ` Worst: <b>${TRADES[worst.trade].short}</b> ${tint(worst.net)}${worst.net < best.net / 2 ? cause(worst.pitch) : ''}.` : ''}</p>` : '<p>You had no stalls. Empty pitches earn nothing.</p>'}
    ${news.length > 1 || s.owing ? '' : `<p>${more}${why.length ? ' Crowd: ' + why.join(', ') + '.' : ''}${r.mood[0] === r.mood[1] ? '' : ` Mood ${r.mood[0]} to ${r.mood[1]}.`}</p>`}</div>
    ${idea ? ideaButton(s, idea) : '<p class="idea none">Nothing you can pay for now would earn its price back soon. Saving is fine.</p>'}`
}

// ---- Dialogs ----
export function words(s, act) {
  const out = [], name = s.event?.pitch === undefined ? '' : TRADES[shopAt(s, s.event.pitch).trade].name.toLowerCase()
  if (act.cash) out.push(signed(act.cash) + ' coins')
  if (act.mood) out.push(signed(act.mood) + ' mood')
  if (act.crowd) out.push(`crowd ${percent(act.crowd[0])} for ${weeks(act.crowd[1])}`)
  if (act.trade) out.push(`sales at the ${name} ${percent(act.trade[0])} for ${weeks(act.trade[1])}`)
  if (act.weeks) out.push(`the ${name} is as well known as after ${weeks(act.weeks)} more`)
  if (act.rent) out.push(`rents ${percent(act.rent[0])} for ${weeks(act.rent[1])}`)
  if (act.rival) out.push(`${RIVALS[act.rival[0]].name} ${signed(act.rival[1])} coins`)
  if (act.delay) out.push(`${RIVALS[act.delay[0]].name} makes no plans for ${weeks(act.delay[1])}`)
  if (act.lose) out.push('the next rival plan is off')
  if (act.odds) { const p = Math.round(act.odds[0] * 100); return `${p}% chance: ${words(s, act.odds[1])}. ${100 - p}%: ${words(s, act.odds[2])}` }
  return out.join(', ') || 'nothing changes'
}
const upper = text => text[0].toUpperCase() + text.slice(1)
export function visitor(s, cashAfter) {
  const e = EVENTS.find(x => x.id === s.event.id)
  return `<div class="who">${face(e.who, 112)}<div><h2>${{ inspector: 'The inspector', landlady: 'Your landlady', musician: 'A musician', merchant: RIVALS.merchant.title, fishwife: RIVALS.fishwife.title, sly: RIVALS.sly.title }[e.who]}</h2>
    <p>${e.text.replace('{stall}', s.event.pitch === undefined ? '' : stallName(s, s.event.pitch))}</p></div></div>
    ${e.choices.map(([label], pick) => { const refused = whyNot(s, { type: 'answer', args: { pick } }), act = eventChoice(s, pick); return button(`<b>${label}</b> <small>${refused || upper(words(s, act))}${!refused && !act.odds ? `. In a week: ${cashAfter[pick]} coins` : ''}</small>`, 'reply', { cls: 'choice', data: { pick }, off: refused }) }).join('')}
    ${button('Look at the street first', 'close')}`
}
export const outcome = (s, o) => `<h2>${esc(o.name)}</h2><p>${o.won ? 'It went well' : 'It went badly'}: ${esc(words(s, o.act))}.</p>${button('Go on', 'close', { cls: 'main' })}`

const starsOf = f => Object.entries(f.stars).map(([t, n]) => `${TRADES[t].short} ${percent(n)}`).join(', ')
export function almanac(s) {
  const now = weekOf(s), rows = []
  for (let week = now; week < now + (s.free ? 24 : Math.min(YEAR - now, 48)); week++) {
    const fair = fairAt(s, week), turn = week % 12 === 0 && week > now, known = week < now + 2
    if (known || fair || turn) rows.push(`<li><b>${week === now ? 'Now' : 'Week ' + (week % YEAR + 1)}</b><span>${[known ? SKIES[skyAt(s, week)].name + skyWords(skyAt(s, week)) : '', turn ? `${SEASONS[seasonAt(week)]} begins.` : '', fair ? `<strong>${fair.name}.</strong> Crowd ${percent(fair.crowd)}. ${starsOf(fair)}.` : ''].filter(Boolean).join(' ')}</span></li>`)
  }
  const season = seasonOf(s), mode = i => { const m = s.fashion[i % 4], n = list => list.map(t => TRADES[t].short).join(' and '); return `<b>${SEASONS[i % 4]}:</b> <span class="good">in fashion ${n(m.in)}, ${percent(FASHION.in)}</span>. <span class="bad">Out ${n(m.out)}, ${percent(FASHION.out)}</span>.` }
  return `<h2>Almanac</h2><p>The sky is known for two weeks. Fairs never move.</p><p>${mode(season)}<br>${mode(season + 1)}</p>
    <p class="dim">Good in ${SEASONS[season].toLowerCase()}: ${bySeason(season)}. In ${SEASONS[(season + 1) % 4].toLowerCase()}: ${bySeason((season + 1) % 4)}.</p><ul class="weeks">${rows.join('')}</ul>${button('Close', 'close', { cls: 'main' })}`
}
const bySeason = i => Object.values(TRADES).filter(t => t.season[i] >= 1.15).map(t => t.short).join(', ') || 'nothing special'
const skyWords = id => { const list = Object.entries(SKIES[id]).filter(([k, n]) => TRADES[k] && n !== 1).map(([k, n]) => `${TRADES[k].short} ${percent(n)}`); return `. Crowd ${SKIES[id].crowd === 1 ? 'as usual' : percent(SKIES[id].crowd)}${list.length ? '. ' + list.join(', ') : ''}.` }

export function rivals(s) {
  return `<h2>Rivals</h2><p>The richest trader at the end of the year wins.</p>${standings(table(s))}
    ${Object.entries(RIVALS).map(([who, r]) => { const { plan } = s.rivals[who], cost = settleCost(s, who), off = plan && whyNot(s, { type: 'settle', args: { who } })
      return `<article class="rival">${face(who, 72)}<div><h3>${r.title}</h3><p>${r.aim}</p>${plan ? `<p class="warn"><b>${planText(s, who)}</b> ${answerText(plan)}</p>${button(off ? `Pay to stop it. ${off}` : `Pay to stop it <small>${cost} coins</small>`, 'settle', { data: { who }, off })}` : '<p class="dim">No plan that anybody has heard of. You will know two weeks ahead.</p>'}</div></article>` }).join('')}${button('Close', 'close', { cls: 'main' })}`
}
export function goal(s) {
  return `<h2>Season targets</h2><p>The council sets one target each season.</p><ul class="weeks">${SEASONS.map((name, i) => { const past = i < s.met.length, now = !past && i === s.met.length
    return `<li><b>${name}</b><span>${i <= s.met.length + 1 || past ? goalText(s, i) : 'Not announced yet'}. ${past ? (s.met[i] ? '<b class="good">Met.</b>' : '<b class="bad">Missed.</b>') : now ? `Now ${Math.max(0, goalNow(s, goalAt(s, i)))}.` : ''} ${past ? '' : `Met: +${GOAL_PRIZE[i]} coins. Missed: ${i < 3 ? 'all rents go up by 12% for good' : `a fine of ${GOAL_PRIZE[i]} coins`}.`}</span></li>` }).join('')}</ul>${button('Close', 'close', { cls: 'main' })}`
}
export function mood(s) {
  const m = moodGoal(s)
  return `<h2>Town mood: ${s.mood}</h2><p>A happy town sends more people. At 50 the crowd is normal. Now it is ${percent(0.55 + s.mood * 0.009)}. It moves a few points a week, and is heading to <b>${m.to}</b>.</p><ul class="sum">${m.why.map(([w, n]) => `<li><span>${w}</span>${tint(n)}</li>`).join('')}</ul>${button('Close', 'close', { cls: 'main' })}`
}
export function books(s) {
  const rows = trade(s).filter(r => r.owner === 'you'), r = s.report
  return `<h2>Books</h2><p>You are worth <b>${worth(s)}</b>: ${s.cash} coins, ${s.deeds.length} pitches, ${s.houses.filter(x => x === 'you').length} houses, and half of what your stalls cost. A week like this one brings ${tint(weekNet(s))}.</p>
    ${r ? `<h3>Last week</h3><ul class="sum"><li><span>Taken at the stalls</span>${tint(r.took)}</li><li><span>Rent</span>${tint(-r.rent)}</li><li><span>Wages</span>${tint(-r.wages)}</li>${r.let ? `<li><span>From your houses</span>${tint(r.let)}</li>` : ''}<li><span>Bought, sold, visitors</span>${tint(r.other)}</li></ul>${r.stalls.length ? `<h3>Each stall last week</h3><ul class="sum">${[...r.stalls].sort((a, b) => b.net - a.net).map(x => `<li><span>${TRADES[x.trade].name}, pitch ${x.pitch + 1}</span>${tint(x.net)}</li>`).join('')}</ul>` : ''}` : ''}
    ${rows.length ? `<p class="dim">Today: ${people(rows)} customers at your stalls.</p>` : ''}
    <h3>Go back to an earlier week</h3><div id="restores" data-keep></div>${button('Close', 'close', { cls: 'main' })}`
}
export const menu = ({ sound, speed }, keys) => `<div class="pair">${button('Sound: ' + (sound ? 'on' : 'off'), 'sound')}${button('Speed: ' + speed + '×', 'speed')}</div>
  <h3>How to play</h3><ul class="how"><li>Rent pitches, open stalls, then let the days run. Choosing takes no time.</li><li>Every card shows the cost, what the next 7 days change, and why.</li><li>Stalls of one trade share the custom. The better one keeps it, then the cheaper, then the nearer.</li><li>Neighbours count: cheese likes bread, books like tea and hate noise, nobody likes fish.</li><li>Rivals say what they will do two weeks ahead. Read how to stop them.</li><li>Money left over buys pitches and houses. They count at the end of the year.</li></ul>
  <p class="keys">${keys}</p>
  <div class="pair">${button('Controls', 'controls')}${button('Title', 'title')}</div>`
