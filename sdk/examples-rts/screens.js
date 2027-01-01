// The HTML of every screen, sheet and panel. Buttons carry data-do, and game.js acts on it. Prices, reasons and names come from the rules.
import { GAME } from './land.js'
import { rts } from './sdk.js'
import { LEVELS, MAPS, MISSIONS, STYLES } from './data.js'

const { HOUSES, SQUADS, TECHS } = rts
export const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
export const button = (text, action, { off = false, cls = '', data = {} } = {}) => `<button type="button" data-do="${action}" class="${cls}"${Object.entries(data).map(([k, v]) => ` data-${k}="${v}"`).join('')}${off ? ' disabled' : ''}>${text}</button>`
const icon = id => `<svg aria-hidden="true"><use href="#${id}"></use></svg>`
export const cost = (goods, me) => `<span class="cost">${Object.entries(goods).filter(([, n]) => n).map(([k, n]) => `<span class="${me && me[k] < n ? 'short' : ''}">${icon(k)} ${n}<span class="dim" hidden> ${k}</span></span>`).join('')}</span>`
export const clock = ticks => { const t = Math.floor(ticks / rts.RULES.hz); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
const mapName = ask => ask.map === null ? 'New land ' + ask.seed : MAPS[ask.map].name

export function title(s, { settings, note, refused }) {
  if (refused) return `<div class="cover"><h1>${GAME.name}</h1><p>This save cannot be opened.</p><nav>${button('Start again', 'renew', { cls: 'main' })}</nav><p class="note">${note || 'It stays as it is until you start again. Reload to try it once more.'}</p></div>`
  const going = s.battle && s.battle.won === null
  return `<div class="cover"><h1>${GAME.name}</h1><p>Cut wood, dig ore, pump fuel. Build a base and break theirs.</p>
    <nav>${going ? button(`Continue <small>${mapName(s.ask)}, ${LEVELS[s.ask.level].name}, ${clock(s.battle.tick)}</small>`, 'continue', { cls: 'main' }) : ''}
    ${button('New battle', 'setup', { cls: going ? '' : 'main' })}<button type="button" data-replays>Replays</button>${button('Sound: ' + (settings.sound ? 'on' : 'off'), 'sound')}${GAME.looks ? button('Graphics · ' + (settings.flat ? '2D' : 'Automatic'), 'graphics') : ''}</nav>${note ? `<p class="note">${note}</p>` : ''}</div>`
}
export function setup(s, choice, endless) {
  const r = s.record
  return `<div class="sheet"><header><h2>New battle</h2>${button('Back', 'title')}</header>
    <h3>Where</h3><div class="choices">${MAPS.map((m, i) => button(`${m.name}<small>${m.about}</small>`, 'map', { cls: choice.map === i ? 'on' : '', data: { map: i } })).join('')}${endless ? button('New land<small>Nobody has seen this one before.</small>', 'map', { cls: choice.map === null ? 'on' : '', data: { map: 'new' } }) : ''}</div>
    <h3>The enemy commander</h3><div class="choices">${Object.entries(LEVELS).map(([id, l]) => button(`${l.name}<small>${l.about}${r[id].won + r[id].lost ? ` You won ${r[id].won} of ${r[id].won + r[id].lost}.` : ''}</small>`, 'level', { cls: choice.level === id ? 'on' : '', data: { level: id } })).join('')}</div>
    ${button('Enemy tactics · ' + (STYLES[choice.style] ?? 'Random'), 'style')}
    ${s.battle && s.battle.won === null ? '<p class="note">This ends the battle you are in.</p>' : ''}${button('Start the battle', 'begin', { cls: 'main' })}
    <h3>Field missions</h3><p class="dim">Complete the objective or destroy the enemy command post. Missions have fixed settings and their own progress.</p>
    <div class="choices">${MISSIONS.map((m, i) => button(`${i + 1}. ${m.name}${i < s.completed ? ' ✓' : ''}<small>${i > s.completed ? 'Finish Lost patrol to unlock.' : m.about}</small>`, 'mission', { off: i > s.completed, data: { mission: i } })).join('')}</div></div>`
}
export function result(s) {
  const b = s.battle, won = b.won === 0, [me, foe] = b.sides.map(p => p.count), mission = MISSIONS[s.ask.mission]
  const lostBase = !b.houses.some(h => h.side === 0 && h.kind === 'command')
  const title = won ? mission ? mission.name + ' complete' : 'Their command post fell'
    : s.surrendered ? 'You gave up' : lostBase ? 'Your command post fell' : s.ask.mission === 0 ? 'The patrol was lost' : 'The refinery was lost'
  const rows = { trained: 'Squads trained', beaten: 'Enemies beaten', lost: 'Squads lost', razed: 'Buildings destroyed', wood: 'Wood gathered', ore: 'Ore gathered', fuel: 'Fuel pumped' }
  const tip = mission ? mission.about : !me.razed && me.wood > foe.wood
    ? `You gathered ${Math.round(me.wood - foe.wood)} more wood but destroyed no buildings. Scout the route to their command post before your next push.`
    : !me.trained ? 'Build power and barracks early, then train rifles to cover your engineers.'
    : me.ore < foe.ore ? 'Send a second crew to ore and protect the route back to base.'
    : 'Scout before attacking. Use rifles against rockets and rockets against armour.'
  return `<div class="sheet"><h2>${title}</h2><p>${mapName(s.ask)}, ${LEVELS[s.ask.level].name}, ${clock(b.tick)} · Seed ${s.ask.seed}</p>
    <table class="facts"><thead><tr><th>Battle report</th><th>Blue · You</th><th>Red</th></tr></thead><tbody>
    ${Object.entries(rows).map(([key, label]) => `<tr><th scope="row">${label}</th><td>${Math.round(me[key])}</td><td>${Math.round(foe[key])}</td></tr>`).join('')}</tbody></table>
    ${won ? '' : `<p>${tip}</p>`}${won && s.ask.mission === 0 ? button('Next mission · ' + MISSIONS[1].name, 'mission', { cls: 'main', data: { mission: 1 } }) : ''}
    <button type="button" data-replays>Review game</button>${button('Same land again', 'again', { cls: won && s.ask.mission === 0 ? '' : 'main' })}${button('Another battle', 'setup')}${button('Title', 'title')}</div>`
}
export function menu({ settings, sure, keys, speed, flat }) {
  return `<div class="row">${button('Sound: ' + (settings.sound ? 'on' : 'off'), 'sound')}${button('Speed · ' + speed + '×', 'speed')}${GAME.looks && !flat ? button('Picture: ' + settings.picture, 'picture') : ''}${button('Controls', 'controls')}</div>
    <h3>How it works</h3><ul class="dim"><li>Tap a squad to pick it, then tap where it should go. Soldiers fight whatever they meet on the way.</li><li>Hold a finger still, then drag, to pick everybody in a box. With a mouse, drag.</li><li>With a mouse the right button gives the order.</li><li>Engineers gather, build and repair. Tap a tree or a rock to send them there.</li><li>Rifles beat rockets. Rockets beat tanks and aircraft. Tanks beat rifles.</li><li>Trees and slopes are no problem: engineers clear and level the ground before they build.</li><li>You can give orders while the battle is paused.</li></ul><p class="dim">${keys}</p>
    <div class="row">${button(sure === 'leave' ? 'Tap again: go to the title' : 'Title', 'leave')}${button(sure === 'yield' ? 'Tap again: give up this battle' : 'Give up', 'yield', { cls: sure === 'yield' ? 'danger' : '' })}</div>`
}

// ---- While playing ----
/** 980, 1.2k, 12k: a long war must not push the buttons off a small phone. */
export const short = n => n < 1000 ? String(Math.floor(n)) : (n < 1e4 ? Math.floor(n / 100) / 10 : Math.floor(n / 1000)) + 'k'
export function goods(b, idle) {
  const me = b.sides[0], p = rts.powerOf(b, 0), r = rts.roomOf(b, 0), item = (id, text, bad, label) => `<span class="${bad ? 'bad' : ''}" title="${label}">${icon(id)}<span class="unseen" hidden>${label}</span>${text}</span>`
  return item('wood', short(me.wood), false, 'Wood') + item('ore', short(me.ore), false, 'Ore') + item('fuel', short(me.fuel), false, 'Fuel') + item('power', `${p.used}/${p.made}`, p.used > p.made, 'Power used and made') + item('army', `${r.used}/${r.all}`, r.used >= r.all, 'Army and its limit') + `<span class="clock">${icon('time')}${clock(b.tick)}</span>`
}
export const tools = (b, { sheet, idle, army }) => button('Build', 'sheet', { cls: sheet === 'build' ? 'on' : '', data: { sheet: 'build' } }) + button('Research', 'sheet', { cls: sheet === 'study' ? 'on' : '', data: { sheet: 'study' } })
  + button(`Engineers<small>${idle ? idle + ' idle' : 'all busy'}</small>`, 'idle') + button(`Army<small>${many(army, 'squad')}</small>`, 'army', { off: !army })

const life = (part, words) => `<div class="life" role="img" aria-label="${words}"><i style="width:${Math.max(0, Math.min(1, part)) * 100}%;background:${part > 0.6 ? '#7be07b' : part > 0.3 ? '#ffd35c' : '#ff6a55'}"></i></div>`
const DOING = { follow: 'Following the escort', stand: 'Waiting', hold: 'Holding this place', go: 'On the way', charge: 'Advancing', attack: 'Attacking', build: 'Building', strike: 'On a bombing run' }
export function panel(b, land, { picked, house, foe, plan, arm, sure, touch, keys }) {
  const me = b.sides[0]
  if (b.won !== null) return b.won === 0 ? 'Victory' : 'Defeat'
  if (plan) {
    const spec = HOUSES[plan.kind], work = plan.work, extra = [work?.trees.length ? 'clears ' + many(work.trees.length, 'tree') : '', work?.ore ? `includes ${work.ore} ore for levelling, refundable until work starts` : ''].filter(Boolean).join(', ')
    const quote = plan.quote, price = quote.count ? quote.total : { ...spec.cost, ore: (spec.cost.ore ?? 0) + (work?.ore ?? 0) }
    return `<h3>${spec.name}${plan.from ? ' · ' + quote.count + '/' + quote.sites.length : ''} ${cost(price, me)}</h3><p class="${plan.why ? 'why' : 'dim'}">${plan.why ?? (extra ? extra[0].toUpperCase() + extra.slice(1) + '.' : spec.line && !plan.from ? 'Tap where the line starts.' : spec.line ? 'Only the green sections will be built.' : touch ? 'Tap a place, or build here.' : 'Click to build here.')}</p><div class="row">${spec.line && !plan.from ? '' : button('Build here', 'place', { cls: 'main', off: !!plan.why })}${button('Cancel', 'unplan')}</div>`
  }
  if (arm) return `<h3>${arm === 'rally' ? 'Meeting point' : arm === 'go' ? 'Move without fighting' : 'Attack'}</h3><p>Tap a place on the field or the map.</p><div class="row">${button('Cancel', 'disarm')}</div>`
  const squads = b.squads.filter(q => picked.has(q.id))
  if (squads.length) {
    const kinds = new Map(); for (const q of squads) kinds.set(q.kind, (kinds.get(q.kind) ?? 0) + 1)
    const one = squads.length === 1 ? squads[0] : null, hp = squads.reduce((n, q) => n + q.hp, 0) / squads.reduce((n, q) => n + SQUADS[q.kind].hp, 0), diggers = kinds.has('engineers')
    const what = one ? one.order.do === 'gather' ? `Gathering ${land.ground[one.order.at] === rts.GROUND.tree ? 'wood' : 'ore'}` : DOING[one.order.do] : ''
    return `<h3>${one ? SQUADS[one.kind].name : many(squads.length, 'squad')} ${button('Drop', 'drop')}</h3>${life(hp, Math.round(hp * 100) + '% health')}${one ? `<p class="dim">${what}. ${SQUADS[one.kind].says}.</p>` : `<div class="row">${[...kinds].map(([k, n]) => button(`${n} ${SQUADS[k].name}${n > 1 && !SQUADS[k].name.endsWith('s') ? 's' : ''}`, 'only', { data: { kind: k } })).join('')}</div>`}
      <div class="row">${button('Stop', 'stop')}${button('Hold', 'hold')}${button('Move only', 'arm', { data: { arm: 'go' } })}${button('Retreat', 'retreat')}${diggers ? button('Build', 'sheet', { data: { sheet: 'build' } }) : ''}</div>`
  }
  const h = house && b.houses.find(x => x.id === house && x.side === 0)
  if (h) {
    const spec = HOUSES[h.kind], trains = Object.keys(SQUADS).filter(k => SQUADS[k].from === h.kind), low = (spec.power ?? 0) < 0 && (p => p.used > p.made)(rts.powerOf(b, 0))
    const state = h.done < 1 ? h.rough > 0 ? 'Engineers are clearing the ground.' : `Going up: ${Math.floor(h.done * 100)}%.` : low ? 'Too little power: slow.' : spec.says + '.'
    return `<h3>${spec.name}</h3>${life(h.done < 1 ? h.done : h.hp / spec.hp, h.done < 1 ? 'Building' : 'Health')}<p class="dim">${state}</p>
      ${h.queue.length ? `<div class="row">${h.queue.map((q, i) => button(`${SQUADS[q.kind].name}<small>${i ? 'waiting' : Math.floor((1 - q.left / (SQUADS[q.kind].time * rts.RULES.hz)) * 100) + '%'} ✕</small>`, 'cancel', { data: { n: i } })).join('')}</div>` : ''}
      ${h.done >= 1 && trains.length ? `<div class="row">${trains.map(k => { const why = rts.untrained(b, 0, h, k); return button(`${SQUADS[k].name} ${cost(SQUADS[k].cost, me)}<small>${SQUADS[k].time}s · ${SQUADS[k].says}</small>${why && !why.startsWith('Needs ' + (/\d/.exec(why)?.[0] ?? '#')) ? `<small>${why}</small>` : ''}`, 'train', { off: !!why, data: { kind: k } }) }).join('')}${button('Meeting point', 'arm', { data: { arm: 'rally' } })}</div>` : ''}
      ${h.kind === 'lab' && h.done >= 1 ? `<div class="row">${button('Research', 'sheet', { data: { sheet: 'study' } })}</div>` : ''}${h.kind === 'command' ? '' : `<div class="row">${button(sure === 'sell' ? 'Tap again to sell' : 'Sell', 'sell', { cls: sure === 'sell' ? 'danger' : '' })}</div>`}`
  }
  if (foe) {
    const t = rts.thing(b, foe)
    if (!t || !rts.inSight(b, land, 0, t)) return '<p class="dim">Enemy out of sight.</p>'
    const spec = ('w' in t ? HOUSES : SQUADS)[t.kind], part = t.hp / spec.hp, hp = Math.ceil(part * 100) + '%'
    return `<h3>Red ${spec.name.toLowerCase()} <span>${hp}</span></h3>${life(part, 'Health ' + hp)}<p class="dim">${spec.says}.</p>`
  }
  const queued = b.houses.filter(h => !h.side && h.queue.length).map(h => SQUADS[h.queue[0].kind].name + (h.queue.length > 1 ? ' +' + (h.queue.length - 1) : ''))
  return `<h3>${many(b.squads.filter(q => q.side === 0).length, 'squad')}</h3><p class="dim">${goal(b)}</p>${queued.length ? `<p>Training · ${queued.join(', ')}</p>` : ''}${!touch && keys ? `<small>${keys}</small>` : ''}`

}
export function build(b, crew) {
  const me = b.sides[0], groups = { base: 'Supplies', army: 'Army', defence: 'Defence' }
  return `<header><h2>Build</h2>${button('Close', 'sheet', { data: { sheet: '' } })}</header>${crew ? '' : '<p class="why">You have no engineers. The command post trains them.</p>'}${Object.entries(groups).map(([g, name]) => `<h3>${name}</h3><div class="grid">${Object.entries(HOUSES).filter(([k, h]) => h.group === g && k !== 'command').map(([k, h]) => {
    const why = rts.locked(b, 0, k), price = Object.entries(h.cost).some(([m, n]) => me[m] < n), gate = why && !(price && /\d/.test(why)); return button(`<span>${h.name}</span>${cost(h.cost, me)}<small class="${gate ? 'why' : 'dim'}">${gate ? why : h.says}</small>`, 'plan', { off: !!why || !crew, data: { kind: k } })
  }).join('')}</div>`).join('')}`
}
export function study(b) {
  const me = b.sides[0], lines = Object.groupBy ? Object.groupBy(Object.entries(TECHS), ([, t]) => t.line) : Object.entries(TECHS).reduce((o, e) => { (o[e[1].line] ??= []).push(e); return o }, {})
  return `<header><h2>Research</h2>${button('Close', 'sheet', { data: { sheet: '' } })}</header>${Object.entries(lines).map(([line, list]) => `<h3>${line}</h3><div class="grid">${list.map(([id, t]) => {
    const done = me.techs.includes(id), going = me.study?.id === id, why = rts.unready(b, 0, id); return button(`<span>${t.step}. ${t.name}</span>${done ? '<small>Done</small>' : going ? `<small>${Math.floor((1 - me.study.left / (t.time * rts.RULES.hz)) * 100)}%</small>` : cost(t.cost, me)}<small class="dim">${t.says}</small>${why && !done && !going && !/\d/.test(why) ? `<small class="why">${why}</small>` : ''}`, 'study', { cls: done ? 'done' : going ? 'on' : '', off: !!why, data: { tech: id } })
  }).join('')}</div>`).join('')}`
}
/** What to do next, for somebody who has not done it yet. */
export function goal(b) {
  const mine = kind => b.houses.find(h => h.side === 0 && h.kind === kind), wait = (kind, then) => { const h = mine(kind); return !h ? null : h.done < 1 ? `The ${HOUSES[kind].name.toLowerCase()} is going up.` : then }
  return wait('power', null) ?? (!mine('power') ? 'Your engineers are gathering wood and ore. Press Build and put up a power plant.' : null) ?? wait('barracks', null) ?? (!mine('barracks') ? 'Next, build barracks to train soldiers.' : null)
    ?? wait('refinery', null) ?? (!mine('refinery') ? 'Tanks need fuel. Build a refinery on a black oil field.' : null) ?? wait('motorpool', null) ?? (!mine('motorpool') ? 'Build a motor pool for cars and tanks, or a laboratory for research.' : null)
    ?? (b.squads.filter(q => q.side === 0 && q.kind !== 'engineers').length < 7 ? 'Train more squads. Rifles beat rockets, rockets beat tanks, tanks beat rifles.' : 'You have an army. Find the red command post and destroy it.')
}
