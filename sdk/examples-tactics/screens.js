// The HTML of every screen that is not the battlefield. Buttons carry data-do, and game.js acts on it.
import { CLASSES, FOES, LEVELS, PERKS, RANKS, SHOP, SKILLS, XP } from './data.js'
import { LEGEND, MAPS, STAGES, goalText } from './maps.js'
import { alive, canPromote, campaign, maxHp, nextMap, squadSize } from './rules.js'

const button = (label, action, { off = '', cls = '', data = {}, title } = {}) =>
  `<button type="button" data-do="${action}" class="${cls}"${Object.entries(data).map(([k, v]) => ` data-${k}="${v}"`).join('')}${title ? ` aria-label="${title}"` : ''}${off ? ' disabled' : ''}>${label}${off && off !== true ? `<small>${off}</small>` : ''}</button>`
const face = (kind, size = 56) => `<img class="face" src="./art/${FOES[kind]?.art ?? kind}.webp" alt="" width="${size}" height="${size}">`
const many = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')
export const perkText = id => PERKS[id].text ?? SKILLS[PERKS[id].skill].text

export function where(s) {
  if (s.phase === 'over') return 'finished'
  const name = MAPS[s.b?.map ?? nextMap(s) ?? '']?.name ?? 'the crossroads'
  return s.phase === 'battle' ? name + ', round ' + s.b.round : s.phase === 'camp' ? 'camp before ' + name : 'after ' + MAPS[s.report.map].name
}

export function title(s, { won, sound, note, refused }) {
  if (refused) return `<div class="cover"><h1>Stone Pass</h1><p>This save cannot be opened.</p>
    <nav>${button('Start again', 'renew', { cls: 'main' })}</nav>
    <p class="note">${note || 'It stays as it is until you start again. Reload to try it once more.'}</p></div>`
  const going = s && !['new', 'over'].includes(s.phase)
  return `<div class="cover"><h1>Stone Pass</h1><p>Eight battles. One road over the mountain.</p>
    <nav>${going ? button(`Continue<small>${where(s)}</small>`, 'continue', { cls: 'main' }) : ''}
    ${button('New campaign', 'levels', { cls: going ? '' : 'main' })}
    <button type="button" data-replays>Replays</button>${button('Sound: ' + (sound ? 'on' : 'off'), 'sound')}</nav>
    ${won.length ? `<p class="won">Won on ${won.map(([level, medals]) => `${LEVELS[level].name} (${medals} of 24 medals)`).join(', ')}</p>` : ''}
    ${note ? `<p class="note">${note}</p>` : ''}</div>`
}

export const levels = replacing => `<div class="cover solid"><h2>How hard?</h2>
  ${Object.entries(LEVELS).map(([id, l]) => button(`<b>${l.name}</b><small>${l.text}</small>`, 'begin', { cls: 'choice', data: { level: id } })).join('')}
  ${replacing ? '<p class="warn">This replaces the campaign you have now.</p>' : '<p>Pick Normal if you have played a tactics game before.</p>'}
  ${button('Back', 'title')}</div>`

const bar = (now, max, cls = '') => `<i class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, now / max * 100))}%"></i></i>`

function hero(s, h) {
  const max = maxHp(h), inSquad = s.squad.includes(h.id), full = s.squad.length >= squadSize(s), goal = XP.ranks[h.rank]
  if (h.dead) return `<li class="hero gone">${face(h.id, 52)}<div><b>${CLASSES[h.id].name}</b><p>${CLASSES[h.id].job}. Lost in the pass.</p></div></li>`
  return `<li class="hero${inSquad ? ' in' : ''}">${face(h.id, 60)}<div>
    <b>${CLASSES[h.id].name}</b><span>${CLASSES[h.id].job} · ${RANKS[h.rank]}</span>
    <p>Health ${max - h.hurt} of ${max}${bar(max - h.hurt, max)}</p>
    <p>${goal ? `Experience ${h.xp} of ${goal}${bar(h.xp, goal, 'gold')}` : 'Fully trained'}</p></div>
    <div class="acts">${button(inSquad ? 'Going' : full ? 'Squad full' : 'Resting', 'squad', { data: { id: h.id }, off: (full && !inSquad) || (inSquad && s.squad.length === 1), cls: inSquad ? 'on' : '', title: `${CLASSES[h.id].name}: ${inSquad ? 'going, tap to rest' : full ? 'squad is full' : 'resting, tap to take along'}` })}
    ${canPromote(h) ? button('Promote', 'promote', { data: { id: h.id }, cls: 'gold' }) : button('Skills', 'about', { data: { id: h.id }, title: 'Skills of ' + CLASSES[h.id].name })}</div></li>`
}

export function foesOf(map) {
  const seen = {}
  for (const sign of map.on.join('')) { const kind = LEGEND[sign]; if (FOES[kind] && !FOES[kind].thing) seen[kind] = (seen[kind] ?? 0) + 1 }
  return Object.entries(seen)
}
const battleCard = (id, extra) => {
  const map = MAPS[id]
  return `<article class="next"><h3>${map.name}</h3><p>${map.story}</p><p><b>Goal:</b> ${goalText(map)} Round limit ${map.limit}.</p>
    <p class="foes">${foesOf(map).map(([kind, n]) => `<span>${face(kind, 40)}${n} ${FOES[kind].name}</span>`).join('')}</p>${map.waves ? '<p>More foes will arrive during the battle.</p>' : ''}${extra}</article>`
}

export function camp(s) {
  const stage = STAGES[s.stage], next = nextMap(s), spare = squadSize(s) - s.squad.length, waiting = alive(s).filter(canPromote).length
  const can = (type, args) => campaign.legal(s, { type, args })
  const why = (id, item) => s.buff[id] ? 'Bought' : id === 'banner' && s.banners >= 3 ? 'You hold 3, the most allowed' : s.supplies < item.cost ? 'Needs ' + item.cost : 'Nobody needs it'
  return `<div class="sheet camp"><header><h2>Camp</h2><p>Battle ${s.stage + 1} of 8</p>
    <ul class="purse"><li><b>${s.supplies}</b>supplies</li><li><b>${s.banners}</b>second chances</li><li><b>${s.medals}</b>medals</li></ul></header>
    ${stage.length > 1 ? `<h3>The road splits. Pick one.</h3><div class="ways">${stage.map(id => button(`<b>${MAPS[id].name}</b><small>${MAPS[id].hint}</small>`, 'way', { data: { to: id }, cls: 'choice' + (s.way === id ? ' on' : '') })).join('')}</div>` : ''}
    ${next ? battleCard(next, '') : ''}
    <h3>Squad <small>${s.squad.length} of ${squadSize(s)} going. Those who rest heal fully.</small></h3>
    ${waiting ? `<p class="tip">${many(waiting, 'hero').replace('heros', 'heroes')} can be promoted.</p>` : ''}
    <ul class="heroes">${s.heroes.map(h => hero(s, h)).join('')}</ul>
    <h3>Spend supplies</h3>
    <div class="shop">${Object.entries(SHOP).map(([id, item]) => {
      const ok = item.who ? alive(s).some(h => can('buy', { item: id, id: h.id })) : can('buy', { item: id })
      return button(`<b>${item.name} <em>${item.cost}</em></b><small>${ok ? item.text : why(id, item)}</small>`, item.who ? 'who' : 'buy', { data: { item: id }, off: ok ? '' : true, cls: 'choice' })
    }).join('')}</div></div>
    <footer class="go">${button('Title', 'title')}${button(!next ? 'Pick a road first' : spare > 0 && alive(s).length > s.squad.length ? `March with ${s.squad.length}` : 'March', 'deploy', { cls: 'main', off: !next })}</footer>`
}

// Contents of the dialog: who gets a purchase, which perk, or what a hero can do.
export const pickHero = (s, item) => `<h2>${SHOP[item].name}</h2><p>${SHOP[item].text}</p>${alive(s).map(h => {
  const ok = campaign.legal(s, { type: 'buy', args: { item, id: h.id } }), max = maxHp(h)
  return button(`${face(h.id, 40)}<span><b>${CLASSES[h.id].name}</b><small>${item === 'bandage' ? (h.hurt ? `Health ${max - h.hurt} of ${max}` : 'Not hurt') : XP.ranks[h.rank] ? `Experience ${h.xp} of ${XP.ranks[h.rank]}` : 'Fully trained'}</small></span>`, 'buy', { data: { item, id: h.id }, off: !ok, cls: 'row' })
}).join('')}${button('Cancel', 'close')}`
export const pickPerk = h => `<div class="who">${face(h.id, 84)}<div><h2>${CLASSES[h.id].name}</h2><p>${CLASSES[h.id].job} becomes ${h.rank ? 'Champion' : 'Veteran'}. Choose one.</p></div></div>
  ${CLASSES[h.id].perks[h.rank].map(id => button(`<b>${PERKS[id].name}${PERKS[id].skill ? ' <em>new skill</em>' : ''}</b><small>${perkText(id)}</small>`, 'perk', { data: { id: h.id, perk: id }, cls: 'choice' })).join('')}${button('Later', 'close')}`
export function about(h) {
  const c = CLASSES[h.id], sum = key => h.perks.reduce((n, p) => n + (PERKS[p].add?.[key] ?? 0), c[key])
  return `<div class="who">${face(h.id, 84)}<div><h2>${c.name}</h2><p>${c.text}</p></div></div>
  <p>Move ${sum('move')}. Range ${sum('range')}. Damage ${sum('damage')}. ${sum('aim')}% to hit.</p>
  <p><b>${SKILLS[c.skill].name}.</b> ${SKILLS[c.skill].text}</p>${h.perks.map(p => `<p><b>${PERKS[p].name}.</b> ${perkText(p)}</p>`).join('')}
  <p class="dim">Fought ${many(h.battles, 'battle')} and beat ${many(h.kills, 'foe')}.</p>${button('Close', 'close')}`
}

export function report(s) {
  const r = s.report, map = MAPS[r.map], medal = (ok, text) => `<li class="${ok ? 'got' : ''}"><b aria-hidden="true">${ok ? '★' : '☆'}</b>${text}${ok ? '' : ' (missed)'}</li>`
  return `<div class="sheet report ${r.won ? 'victory' : 'defeat'}"><h2>${r.won ? 'Victory' : 'Defeat'}</h2><p class="sub">${map.name}, round ${Math.min(r.rounds, map.limit)}</p>
    ${r.won ? `<p>${map.after}</p><ul class="medals">${medal(true, 'Won')}${medal(r.clean, 'Nobody fell')}${medal(r.quick, 'By round ' + map.par)}</ul>
      <p class="tip">+${r.supplies} supplies: 3 for the win and 1 for each extra medal.</p>` : `<p>${r.last ? 'There is nobody left to carry the banner.' : `The squad falls back to camp. Second chances left: ${s.banners}. You can change the squad and try again.`}</p>`}
    ${r.joined ? `<div class="who joined">${face(r.joined, 84)}<div><b>${CLASSES[r.joined].name} the ${CLASSES[r.joined].job.toLowerCase()} joins you.</b><p>${CLASSES[r.joined].text}</p></div></div>` : ''}
    <button type="button" data-replays>Review game</button><ul class="heroes">${r.heroes.map(h => `<li class="hero">${face(h.id, 44)}<div><b>${CLASSES[h.id].name}</b><p>${h.dead ? 'Died in the pass.' : h.bench ? `Rested and healed. +${h.xp} experience.` : `${r.fell.includes(h.id) ? 'Fell. Badly hurt.' : h.hurt ? `Still hurt: ${h.hurt} health missing.` : 'In good health.'} ${h.kills ? `Beat ${h.kills}. ` : ''}+${h.xp} experience.`}</p></div></li>`).join('')}</ul></div>
    <footer class="go">${button(r.last ? 'See how it ends' : 'To camp', 'next', { cls: 'main' })}</footer>`
}

export function over(s) {
  const won = s.report.won, best = [...s.heroes].sort((a, b) => b.kills - a.kills)[0]
  return `<div class="cover solid"><h1>${won ? 'The pass is open' : 'The pass is lost'}</h1>
    <p>${won ? MAPS.warlord.after : `The banner falls at ${MAPS[s.report.map].name}. Somebody else will have to try.`}</p>
    <ul class="purse"><li><b>${s.medals}</b>of 24 medals</li><li><b>${LEVELS[s.level].name}</b>difficulty</li><li><b>${alive(s).length}</b>of ${s.heroes.length} heroes alive</li></ul>
    <div class="faces">${s.heroes.map(h => `<span class="${h.dead ? 'gone' : ''}">${face(h.id, 56)}${CLASSES[h.id].name}</span>`).join('')}</div>
    <p>${CLASSES[best.id].name} beat the most foes: ${best.kills}.${won && s.level !== 'hard' ? ' Ready for a harder road?' : ''}</p>
    <nav><button type="button" data-replays>Review game</button>${button('New campaign', 'levels', { cls: 'main' })}${button('Title', 'title')}</nav></div>`
}
