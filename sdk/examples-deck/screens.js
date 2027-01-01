// The HTML of every screen that is not the fight. Buttons carry data-do, and game.js acts on it.
import { CARDS, EVENTS, FOES, LEVELS, PLANS, PRICES, SEAS, STOPS } from './data.js'
import { LANES, ROWS, ahead, campRepair, canUpgrade, choiceBlocked, removePrice, repairPrice } from './rules.js'
import { boat, cardHtml, cardName, relicHtml, relicImg } from './cards.js'

const button = (label, action, { cls = '', data = {}, off = '' } = {}) =>
  `<button type="button" data-do="${action}" class="${cls}${off ? ' off' : ''}"${Object.entries(data).map(([k, v]) => ` data-${k}="${v}"`).join('')}>${label}${off ? ` <small>${off}</small>` : ''}</button>`
const small = text => ` <small>${text}</small>`
const placeOf = (sea, row) => `${SEAS[sea].name}, stop ${Math.max(1, row + 1)} of ${ROWS}`
export const where = s => s.phase === 'map' && s.row < 0 ? SEAS[s.sea].name : placeOf(s.sea, s.row)
export const BY = { leak: 'a leak nobody plugged', squall: 'the rising storm' }

export const purse = s => `<span class="stat" role="img" aria-label="Hull ${s.hull} of ${s.max}">Hull <b>${s.hull}/${s.max}</b></span> <span class="stat">Coins <b>${s.coins}</b></span>
  ${button(`<span class="few">${s.relics.slice(-3).map(id => relicImg(id, 26)).join('')}</span>${s.relics.length} ${s.relics.length === 1 ? 'relic' : 'relics'}`, 'relics')}
  ${button(`${s.deck.length} cards`, 'pile', { data: { pile: 'deck' } })}`

export function title(s, { sound, note, refused, best }) {
  if (refused) return `<div class="cover"><h1>Storm Deck</h1><p>This save cannot be opened.</p>
    <nav>${button('Start again', 'renew', { cls: 'main' })}</nav>
    <p class="note">${note || 'It stays as it is until you start again. Reload to try it once more.'}</p></div>`
  const going = !['new', 'over'].includes(s.phase)
  return `<div class="cover"><h1>Storm Deck</h1><p>Three seas. One small ship. A deck of cards against the storm.</p>
    <nav>${going ? button('Continue' + small(where(s)), 'continue', { cls: 'main' }) : ''}
    ${button('New voyage', 'levels', { cls: going ? '' : 'main' })}
    ${button('Sound: ' + (sound ? 'on' : 'off'), 'sound')}</nav>
    ${best ? `<p class="note">${best}</p>` : ''}${note ? `<p class="note">${note}</p>` : ''}</div>`
}

export const bestText = b => b.won ? `Won in ${b.turns} turns with ${b.hull} hull left` : `Best: ${SEAS[b.sea].name}, stop ${b.row + 1}`
export const levels = (best, { replacing, today, number }) => `<div class="cover solid"><h2>Choose your weather</h2>
  <div class="grid two">${LEVELS.map((l, i) => {
    const open = !i || best[i - 1]?.won
    return button(`<b>${l.name}</b>${small(l.text + (best[i] ? ' ' + bestText(best[i]) + '.' : ''))}`, 'begin', { cls: 'choice', data: { level: i }, off: open ? '' : `Locked. Win ${LEVELS[i - 1].name} first.` })
  }).join('')}</div>
  <label class="seed">Voyage number <input id="seed" inputmode="numeric" maxlength="10" placeholder="random" value="${number}"></label>
  <p class="row">${button("Today's voyage" + small(`Number ${today}, the same for everybody`), 'today')}${button('Back', 'title')}</p>
  <p class="hint">${replacing ? 'A new voyage replaces the one you have now.' : 'The same number gives the same map, foes and rewards.'}</p></div>`

// ---- The sea chart ----
const PIC = { fight: 'cslash', hard: 'ccannon', camp: 'clantern', port: 'canchor', chest: 'cchest' }
export function map(s, { wide, look }) {
  const spot = (row, lane) => { const along = (row + 0.5) / ROWS * 100, across = (lane + 0.5) / LANES * 100; return wide ? [along, across] : [across, 100 - along] }
  const open = ahead(s), sea = SEAS[s.sea], lines = [], stops = []
  s.map.forEach((row, r) => row.forEach((stop, lane) => {
    if (!stop) return
    const [x, y] = spot(r, lane), here = r === s.row && lane === s.lane, can = r === s.row + 1 && open.includes(lane), past = r <= s.row
    for (const to of stop.to) { const [a, b] = spot(r + 1, to); lines.push(`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" class="${here && open.includes(to) ? 'open' : past ? 'past' : ''}"/>`) }
    const boss = stop.type === 'boss' ? sea.boss.find(id => FOES[id].boss) : ''
    stops.push(`<button type="button" class="stop ${stop.type}${can ? ' can' : ''}${here ? ' here' : ''}${past ? ' past' : ''}${look?.[0] === r && look[1] === lane ? ' look' : ''}" style="left:${x}%;top:${y}%" data-do="look" data-row="${r}" data-lane="${lane}" aria-label="${STOPS[stop.type].name}, stop ${r + 1}${can ? ', you can sail here' : here ? ', you are here' : ''}">
      <span class="stamp">${here ? boat : boss ? `<img src="./art/${FOES[boss].art}.webp" alt="">` : stop.type === 'event' ? '<b>?</b>' : `<img src="./art/${PIC[stop.type]}.webp" alt="">`}</span><small>${here ? 'You' : STOPS[stop.type].name} </small></button>`)
  }))
  const at = look && s.map[look[0]][look[1]], can = at && look[0] === s.row + 1 && open.includes(look[1])
  const boss = FOES[sea.boss.find(id => FOES[id].boss)]
  const text = !at ? `<b>${sea.name}.</b> ${boss.name} waits at the end. Pick a stop with an orange ring.`
    : at.type === 'boss' ? `<b>${boss.name}.</b> ${boss.text}` : `<b>${STOPS[at.type].name}.</b> ${STOPS[at.type].text}${can ? '' : look[0] <= s.row ? ' You have passed it.' : ` ${look[0] - s.row} stops ahead.`.replace(/ 1 stops ahead/, ' No line leads there from here')}`
  return `<div class="chart ${wide ? 'wide' : ''}"><div class="sheetmap" style="--sea:url(./art/${sea.art}.webp)"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>${stops.join('')}</div>
    <div class="bar"><p>${text}</p>${button('Sail here', 'sail', { cls: 'main', off: can ? '' : 'Pick a stop first' })}</div></div>`
}

// ---- Stops ----
const cardRow = (cards, chosen, more = () => ({})) => `<div class="cards n${cards.length}">${cards.map((c, i) => cardHtml(c, { attrs: `data-do="offer" data-i="${i}" data-key="o${i}"`, cls: chosen === i ? 'held' : '', ...more(c, i) })).join('')}</div>`
const relicRow = (ids, action) => `<div class="grid two">${ids.map(id => button(relicHtml(id), action, { cls: 'relicpick', data: { id } })).join('')}</div>`

export function reward(s, { chosen }) {
  const o = s.offer, head = { fight: 'The water is clear', hard: 'That was a hard one', boss: 'You are through ' + SEAS[s.sea].name.replace('The', 'the'), lesson: 'One lesson' }[o.kind]
  if (o.relics.length) return `<div class="sheet scene reward ${SEAS[s.sea].art}"><h2>${head}</h2><p>You find ${o.coins} coins. The harbour will put your ship in order. Pick one relic to keep.</p>${relicRow(o.relics, 'relic')}</div>`
  const c = o.cards[chosen]
  return `<div class="sheet scene reward ${SEAS[s.sea].art}"><h2>${head}</h2><p>${o.coins ? `You find ${o.coins} coins. ` : ''}Add one card to your deck, or none. A small deck shows its best cards more often.</p>
    ${o.won ? `<p class="found">${relicHtml(o.won)}</p>` : ''}${cardRow(o.cards, chosen)}
    <p class="row">${button('Take no card', 'take', { data: { i: '' } })}${button(c ? 'Take ' + cardName(c) : 'Take the card', 'take', { cls: 'main', data: { i: chosen ?? 'none' }, off: c ? '' : 'Tap a card first' })}</p></div>`
}
export const chest = s => `<div class="sheet scene event ${SEAS[s.sea].art}"><h2>Treasure</h2><p>Two things are worth the space on board. You can keep one.</p><img class="pic" src="./art/cchest.webp" alt="">${relicRow(s.offer.relics, 'relic')}</div>`

export const camp = s => `<div class="sheet scene ${SEAS[s.sea].art}"><h2>A quiet cove</h2><p>There is light for one job before the tide turns.</p><div class="grid two big">
  ${button(`<img src="./art/cpatch.webp" alt=""><span><b>Repair the ship </b>${campRepair(s)} hull, from ${s.hull} to ${s.hull + campRepair(s)} of ${s.max}</span>`, 'repair', { cls: 'choice' })}
  ${button(`<img src="./art/cchart.webp" alt=""><span><b>Upgrade a card </b>Make one card better for good</span>`, 'pick', { cls: 'choice', data: { why: 'upgrade' }, off: s.deck.some(canUpgrade) ? '' : 'Every card is upgraded.' })}</div></div>`

const short = (s, price) => s.coins < price ? `Needs ${price - s.coins} more coins` : ''
export function port(s, { chosen }) {
  const o = s.offer, c = o.cards[chosen], gone = removePrice(s), mend = repairPrice(s)
  return `<div class="sheet scene port ${SEAS[s.sea].art}"><h2>Port</h2>
    ${cardRow(o.cards, chosen, c => ({ tag: c.sold ? 'Sold' : c.price + ' coins', off: c.sold ? 'Sold.' : short(s, c.price) }))}
    <div class="grid two">${o.relics.map((r, i) => button(relicHtml(r.id, r.sold ? 'yours now' : [r.price + ' coins', short(s, r.price)].filter(Boolean).join('. ')), 'buy', { cls: 'relicpick' + (r.sold || short(s, r.price) ? ' off' : ''), data: { what: 'relics', i } })).join('')}</div>
    <div class="grid four">
    ${button('Remove a card' + small(gone + ' coins'), 'pick', { data: { why: 'remove' }, off: o.removed ? 'Once per port' : s.deck.length <= 5 ? 'Minimum 5 cards' : short(s, gone) })}
    ${button(`Repair ${PRICES.repairHull} hull` + small(mend + ' coins'), 'mend', { off: s.hull === s.max ? 'Hull is whole' : short(s, mend) })}
    ${button(c && !c.sold ? 'Buy ' + cardName(c) + small(c.price + ' coins') : 'Buy a card', 'buy', { cls: c && !c.sold ? 'main' : '', data: { what: 'cards', i: chosen ?? -1 }, off: !c || c.sold ? 'Tap a card first' : short(s, c.price) })}
    ${button('Sail on', 'leave', { cls: c && !c.sold ? '' : 'main' })}</div></div>`
}

const giving = (what, sign) => [what?.coins && `${sign}${what.coins} coins`, what?.hull && `${sign}${what.hull} hull`, what?.max && `${sign}${what.max} to the most hull you can have`, what?.relic && 'a relic', what?.card && `the card ${CARDS[what.card].name}`].filter(Boolean).join(', ')
// Everything a choice does is on its button, luck included.
export function outcome(c) {
  const gain = [giving(c.gain, '+'), c.pick === 'upgrade' && 'upgrade a card you pick', c.pick === 'remove' && 'remove a card you pick', c.offer && `pick one of three cards: ${PLANS[c.offer]}`].filter(Boolean).join(', ')
  const luck = c.luck ? `${c.luck}% chance: ${gain}. Otherwise ${c.worse ? giving(c.worse, '-') : 'nothing'}.` : gain && gain[0].toUpperCase() + gain.slice(1) + '.'
  return [c.cost && 'Costs ' + giving(c.cost, '') + '.', luck].filter(Boolean).join(' ') || 'Nothing happens.'
}
export function event(s) {
  const e = EVENTS[s.offer.event]
  return `<div class="sheet scene event ${SEAS[s.sea].art}"><h2>${e.name}</h2><img class="pic" src="./art/${e.art}.webp" alt=""><p>${s.offer.result ?? e.text}</p>
    ${s.offer.result ? `${s.offer.won ? `<p class="found">${relicHtml(s.offer.won)}</p>` : ''}<p class="row">${button('Sail on', 'leave', { cls: 'main' })}</p>`
    : `<div class="grid">${e.choices.map((c, i) => button(`<b>${c.label} </b><span>${outcome(c)}</span>`, c.pick ? 'pick' : 'choose', { cls: 'choice', data: { i, ...(c.pick && { why: c.pick }) }, off: choiceBlocked(s, c) })).join('')}</div>`}</div>`
}

export function over(s, { best, record }) {
  const { won, by, sea, row } = s.end, foe = FOES[by]
  return `<div class="cover solid ${won ? 'won' : 'lost'}"><h2>${won ? 'Clear skies' : 'Lost at sea'}</h2>
    <p>${won ? 'The Kraken is gone and the storm with it.' : `${foe ? foe.name : 'In the end it was ' + (BY[by] ?? 'the sea')}${foe ? ' sank you' : ''}, ${placeOf(sea, row)}.`}</p>
    ${!won && foe ? `<img class="killer" src="./art/${foe.art}.webp" alt="">` : ''}
    <ul class="facts"><li><b>${s.stats.fights}</b> fights won</li> <li><b>${s.stats.sunk}</b> foes sunk</li> <li><b>${s.stats.turns}</b> turns</li> <li><b>${s.stats.cards}</b> cards played</li> <li><b>${s.stats.best}</b> biggest hit</li> <li><b>${s.relics.length}</b> relics</li></ul>
    <p>${LEVELS[s.level].name}, voyage number ${s.seed}. ${record ? '<b>A new best.</b>' : best ? bestText(best) + '.' : ''}${won && LEVELS[s.level + 1] ? ` <b>${LEVELS[s.level + 1].name} is open now.</b>` : ''}</p>
    <nav>${button('New voyage', 'levels', { cls: 'main' })}${button('See the deck', 'pile', { data: { pile: 'deck' } })}${button('Title', 'title')}</nav></div>`
}

// ---- Dialogs ----
export const closer = `<button type="button" data-do="close" class="main">Close</button>`
export const list = (title, parts) => `<h2>${title}</h2>${parts.map(([head, cards, s]) => `${head ? `<h3>${head}</h3>` : ''}<div class="deck">${cards.map(c => cardHtml(c, { s, attrs: `data-do="read" data-id="${c.id}"` })).join('') || '<p>Empty.</p>'}</div>`).join('')}${closer}`
export const relics = s => `<h2>Relics</h2>${s.relics.map(id => `<p class="found">${relicHtml(id)}</p>`).join('') || '<p>None yet. Hard fights, treasure and bosses give you relics.</p>'}${closer}`
export function picker(s, why, chosen) {
  const can = c => why === 'remove' || canUpgrade(c), c = s.deck.find(x => x.id === chosen)
  if (c) return `<h2>${why === 'upgrade' ? 'Upgrade' : 'Remove'} ${CARDS[c.card].name}?</h2><div class="cards n2">${cardHtml(c, { attrs: 'data-do="read" data-id="' + c.id + '"' })}${why === 'upgrade' ? cardHtml({ ...c, up: true }, { cls: 'held', attrs: 'data-do="read" data-up="1" data-id="' + c.id + '"' }) : ''}</div>
    <p class="row">${button('Back', 'picked', { data: { id: '' } })}${button(why === 'upgrade' ? 'Upgrade it' : 'Remove it', 'sure', { cls: 'main' })}</p>`
  return `<h2>${why === 'upgrade' ? 'Upgrade which card?' : 'Remove which card?'}</h2><div class="deck">${s.deck.filter(can).map(c => cardHtml(c, { attrs: `data-do="picked" data-id="${c.id}"` })).join('')}</div><button type="button" data-do="close">Cancel</button>`
}
