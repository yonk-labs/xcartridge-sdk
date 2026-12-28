// Every menu screen as a string of HTML, made from the state. game.js puts it on the page and handles the taps.
// A button says what it does with data-do and more data fields.
import { inventory, quests } from './sdk.js'
import { BAG, CLASSES, FRIENDS, ITEMS, SHOPS, SKILLS, SLOTS, TREE, XP } from './data.js'
import { PEOPLE, QUESTS, ROAD, questOf } from './quests.js'
import { thingOf } from './places.js'
import { AWARDS, awardRows, beside, canLearn, canWear, classOf, count, epilogue, facts, forgeLit, gives, goal, health, holds, jobsNow, lacks, legTo, levelOf, nameOf, news, nodeOf, openNow, points, recipes, sheet, stations, stoneIn, worn } from './rules.js'
import { cap, changes, costText, forWhom, givesText, itemName, list, modsText, nameAt, placeName, skillText, STAT, things, wants } from './words.js'
import { face, picture } from './art.js'

export const button = (label, action, data = {}, { cls = '', off = false } = {}) => `<button type="button" data-do="${action}" data-key="${action}${Object.values(data).join('-')}" ${Object.entries(data).map(([k, v]) => `data-${k}="${v}"`).join(' ')} class="${cls}" ${off ? 'disabled' : ''}>${label}</button>`
const icon = key => picture(['items', ITEMS[key].art], 40, 'icon')
const row = (key, name, text, buttons = '', id = key) => `<li class="item" data-key="row${id}">${icon(key)}<div><b>${name}</b><small>${text}</small></div><div class="acts">${buttons}</div></li>`
const artOf = (s, id) => ['cast', id === 'hero' ? CLASSES[s.cls].art : FRIENDS[id].art]
const bar = (n, max, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.round(n / max * 100)}%"></i></span>`

export const awardName = id => AWARDS.find(a => a.id === id).name

// ---- Before the game ----
export const title = (s, { note, refused, sound }) => `<div class="cover">
  <h1>Ember Road</h1><p>The hearths under Emberford have gone out. Somebody has to walk down and light them again.</p>
  ${note ? `<p class="note">${note}</p>` : ''}
  ${refused ? '<p class="note">Your save cannot be opened by this version. It is kept, and nothing is saved until you start again.</p>' : ''}
  <nav>${refused ? button('Start again and keep the old save aside', 'renew', {}, { cls: 'main' })
    : s.phase === 'new' ? button('New game', 'classes', {}, { cls: 'main' })
    : button(`Continue<small>${CLASSES[s.cls].name}, level ${levelOf(s)}. ${goal(s)?.step.title ?? 'The road is quiet'}</small>`, 'continue', {}, { cls: 'main' }) + button('New game', 'classes')}
  ${button('Sound: ' + (sound ? 'on' : 'off'), 'sound')}</nav></div>`

export const classes = (playing, sure) => `<div class="sheet"><header><h2>Who walks the Road?</h2>${button('Back', 'title')}</header>
  ${playing ? '<p class="warn">Starting a new game replaces the one you have.</p>' : '<p class="dim">Friends join you on the way. A Warden and a Mender will, so nobody has to do everything.</p>'}
  <div class="classes">${Object.entries(CLASSES).map(([id, c]) => `<article class="card">${picture(['cast', c.art], 170)}<div><h3>${c.name}</h3><p>${c.text}</p>
    <p class="dim">${c.base.maxHp} health, ${Math.max(c.base.attack, c.base.power)} ${c.base.attack > c.base.power ? 'attack' : 'power'}, ${c.base.defense} defense, ${c.base.speed} speed</p>
    <ul>${c.skills.map(k => `<li><b>${SKILLS[k].name}.</b> ${skillText(k, c.base)}</li>`).join('')}</ul>${button(sure === id ? 'Tap again to replace your game' : 'Play the ' + c.name, 'begin', { cls: id }, { cls: 'main' })}</div></article>`).join('')}</div></div>`

export const over = s => `<div class="cover ending"><h1>${facts(s).flags.includes('quest:ember:fed') ? 'Every hearth is lit' : 'The Sleeper sleeps'}</h1>
  ${epilogue(s).map(text => `<p>${text}</p>`).join('')}
  <p class="dim">Level ${levelOf(s)}. ${s.won} fights won, ${s.lost} lost. ${s.made} things made. ${awardRows(s).filter(a => a.unlocked).length} of ${awardRows(s).length} awards.</p>
  <nav>${button('Walk around and finish the jobs', 'roam', {}, { cls: 'main' })}${button('Title', 'title')}</nav></div>`

// ---- On the map ----
// What a step still needs first. A step the world finishes by itself needs no such line.
const wait = o => o.missing.length && !o.step.when ? wants(o.missing[0]) : ''

export function card(s) {
  const o = goal(s)
  if (!o) return '<div class="goal"><small>The road is quiet</small><b>Nothing left to do. Well done.</b></div>'
  const late = wait(o)
  return `<div class="goal"><small>${o.quest.title} · ${placeName(o.step.at)}</small><b>${o.step.title}</b>${late ? `<small class="warn">${late}</small>` : ''}</div>${button('Walk there', 'walkTo', { at: o.step.at }, { cls: 'main' })}`
}

// ---- Sheets over the map: a head with the title and Close, then the body. ----
export const frame = (title, body, tabs = '') => `<header><h2>${title}</h2>${button('Close', 'close', {}, { cls: 'close' })}${tabs}</header><div class="body">${body}</div>`
const people = (s, who, action) => s.party.length < 2 ? '' : `<nav class="tabs">${s.party.map(({ id }) => button(`${nameOf(id)}${action === 'skills' && points(s, id) ? ` <em>${points(s, id)}</em>` : ''}`, 'who', { who: id }, { cls: id === who ? 'on' : '' })).join('')}</nav>`

function person(s, id) {
  const { stats, kind } = sheet(s, id), { hp, max } = health(s, id), next = XP[levelOf(s) - 1], from = XP[levelOf(s) - 2] ?? 0
  return `<div class="person">${picture(artOf(s, id), 132)}<div><h3>${nameOf(id)}, ${CLASSES[classOf(s, id)].name}</h3>
    <p>Level ${levelOf(s)}${next ? ` · ${next - s.xp} experience to the next` : ' · the highest'}</p>${bar(next ? s.xp - from : 1, next ? next - from : 1, 'gold')}
    <p>${hp} of ${max} health</p>${bar(hp, max)}
    <p class="dim">${['attack', 'power', 'defense', 'speed', 'maxFocus', 'regen'].map(k => `<span>${cap(STAT[k])} <b>${stats[k]}</b></span>`).join(' ')}</p><p class="dim">Strike does ${kind} damage.</p></div></div>`
}

export function bagScreen(s, { who }) {
  const { stats } = sheet(s, who), mine = s.bag.items.filter(i => i.place === 'bag'), loose = type => mine.filter(i => !i.slot && ITEMS[i.key].type === type)
  const slots = Object.entries(SLOTS).map(([slot, name]) => {
    const i = worn(s, who, slot), stone = stoneIn(s, i)
    return i ? row(i.key, itemName(i), `${name}. ${givesText(gives(i))}${ITEMS[i.key].kind ? '. Strikes with ' + ITEMS[i.key].kind : ''}${stone ? '. Holds a ' + ITEMS[stone.key].name.toLowerCase() : ''}`, slot === 'weapon' ? '' : button('Take off', 'unequip', { id: i.id }), 'slot' + slot)
      : `<li class="item empty" data-key="slot${slot}"><i class="icon"></i><div><b>${name}</b><small>Nothing worn</small></div></li>`
  }).join('')
  const gear = mine.filter(i => !i.slot && ['weapon', 'gear'].includes(ITEMS[i.key].type)).map(i => canWear(s, who, i)
    ? row(i.key, itemName(i), changes(stats, sheet(s, who, i).stats) + (ITEMS[i.key].kind ? `. Strikes with ${ITEMS[i.key].kind}` : ''), button('Wear', 'equip', { id: i.id, who }), i.id)
    : row(i.key, itemName(i), `Only a ${forWhom(i.key)} can use it`, '', i.id)).join('')
  const weapon = worn(s, who, 'weapon'), fits = weapon && ITEMS[weapon.key].sockets.length
  const stones = loose('stone').filter(i => !s.bag.items.some(w => w.parts.includes(i.id))).map(i => row(i.key, ITEMS[i.key].name, ITEMS[i.key].text + (fits ? '' : ' A worn weapon has no place for one.'), button('Fit', 'fit', { id: weapon?.id, part: i.id }, { off: !fits }), i.id)).join('')
  const story = Object.entries(facts(s).metrics).filter(([k, n]) => k.startsWith('item:') && n > 0).map(([k]) => k.slice(5))
  return frame('Bag', `${person(s, who)}<h3>Worn</h3><ul>${slots}</ul>
    ${gear ? `<h3>Can be worn</h3><ul>${gear}</ul>` : ''}${stones ? `<h3>Stones</h3><ul>${stones}</ul>` : ''}
    <h3>Goods</h3><ul>${loose('goods').map(i => row(i.key, `${ITEMS[i.key].name} × ${i.count}`, ITEMS[i.key].text, i.key === 'bread' ? button('Eat', 'eat', {}, { off: s.party.every(p => p.share >= 1) }) : '', i.id)).join('') || '<li class="dim">None. Hesk sells some at the inn.</li>'}</ul>
    <h3>Materials</h3><ul>${Object.keys(ITEMS).filter(k => ITEMS[k].type === 'material').map(k => row(k, `${ITEMS[k].name} × ${count(s, k, 'bag')}`, ITEMS[k].found)).join('')}</ul>
    ${story.length || loose('keepsake').length ? `<h3>Carried for somebody</h3><p>${cap(list([...story.map(k => STORY[k] ?? k), ...loose('keepsake').map(i => ITEMS[i.key].name)]))}. The story needs it, so it cannot be sold or used up.</p>` : ''}`, people(s, who, 'bag'))
}
const STORY = { key: 'the store room key', clapper: 'the iron clapper', ring: 'Hesk\'s ring', ladle: 'the good ladle', letters: 'a bundle of letters' }

export function skillsScreen(s, { who }) {
  const { taken } = s.party.find(p => p.id === who), { stats, skills } = sheet(s, who), left = points(s, who), owner = classOf(s, who), level = levelOf(s)
  const node = n => {
    const has = taken.includes(n.id), can = canLearn(s, who, n.id)
    const why = has ? 'Learned' : taken.includes(n.not) ? `You took ${name(nodeOf(n.not))} instead` : level < n.minLevel ? 'From level ' + n.minLevel : n.requires.some(r => !taken.includes(r)) ? 'After ' + name(nodeOf(n.requires[0])) : left < n.cost ? `Needs ${n.cost} point${n.cost > 1 ? 's' : ''}` : ''
    return `<li class="node ${has ? 'has' : can ? 'can' : ''}" data-key="${n.id}"><div><b>${name(n)}</b><small>${n.skill ? skillText(n.skill, stats) + ` ${costText(n.skill)}.` : cap(modsText(n.mods)) + ', always.'}</small></div>${can ? button(`Learn<small>${n.cost} point${n.cost > 1 ? 's' : ''}</small>`, 'learn', { who, node: n.id }, { cls: 'main' }) : `<span class="why">${why}</span>`}</li>`
  }
  const name = n => n.name ?? SKILLS[n.skill].name
  const branches = [...new Set(TREE.filter(n => n.owner === owner).map(n => n.branch))]
  return frame('Skills', `<p><b>${left ? `${left} point${left > 1 ? 's' : ''} to spend.` : 'No points to spend.'}</b> <span class="dim">Every level gives everybody one. Hesk can undo all of it for nothing.</span></p>
    <div class="branches">${branches.map(b => { const nodes = TREE.filter(n => n.owner === owner && n.branch === b); return `<section><h3>${b}</h3><ol>${nodes.slice(0, 3).map(node).join('')}</ol><p class="either">One of these two:</p><ol>${nodes.slice(3).map(node).join('')}</ol></section>` }).join('')}</div>
    <h3>Known from the start</h3><ul class="known">${skills.filter(k => !TREE.some(n => n.skill === k)).map(k => `<li><b>${SKILLS[k].name}.</b> ${skillText(k, stats)} ${costText(k)}.</li>`).join('')}</ul>`, people(s, who, 'skills'))
}

// The places a player keeps going back to, once they are there and have been reached.
const WAYS = ['village/hesk', 'village/maren', 'village/cauldron', 'cellars/hearth', 'cellars/camp', 'works/hearth', 'deep/camp', 'deep/dov', 'deep/aldous']
const ways = s => { const known = facts(s); return WAYS.filter(path => { const t = thingOf(path); return holds(s, t.needs, known) && (typeof t.rest !== 'object' || holds(s, t.rest, known)) && !!legTo(s, path)?.path && (!path.startsWith('deep') || known.flags.includes('did:warden:gate')) }) }

export function journalScreen(s) {
  const open = openNow(s), fresh = news(s), known = facts(s), main = goal(s)
  const past = q => quests.doneSteps(q, s.log).map(({ step, choice }) => `<li>${step.past ?? step.title}${choice?.label && !choice.when ? ` <small>You chose: ${choice.label.replace(/^"|"$/g, '')}</small>` : ''}</li>`).join('')
  const running = QUESTS.filter(q => open.some(o => o.quest.id === q.id)).sort((a, b) => (b.kind === 'road') - (a.kind === 'road'))
  const lead = o => `<li class="lead"><div><b>${o.step.title}</b><small>${placeName(o.step.at)}. ${o.step.hint ?? ''}${wait(o) ? ` <span class="warn">${wait(o)}.</span>` : ''}</small></div>${button('Walk there', 'walkTo', { at: o.step.at, quest: o.quest.id })}</li>`
  const jobs = jobsNow(s).map(q => `<li class="lead"><div><b>${nameAt(q.by)} ${q.by.endsWith('boat') ? 'is worth a look' : 'has a job for you'}</b><small>${placeName(q.by)}</small></div>${button('Walk there', 'walkTo', { at: q.by })}</li>`).join('')
  const closed = QUESTS.filter(q => known.flags.includes('quest:' + q.id))
  return frame('Journal', `
    ${running.map(q => `<section class="quest" data-key="q${q.id}"><h3>${q.title}${q.kind === 'road' ? '' : ' <small>side job</small>'}</h3><p class="dim">${q.summary}</p><ul class="past">${past(q)}</ul><ul>${open.filter(o => o.quest.id === q.id).map(lead).join('')}</ul>
      ${main?.quest.id !== q.id ? button('Show on the map screen', 'pin', { quest: q.id }) : '<small class="tip">Shown on the map screen</small>'}</section>`).join('') || '<p>Nothing is waiting for you.</p>'}
    ${fresh.length ? `<h3>New in old places</h3><ul>${fresh.map(path => `<li class="lead"><div><small>${placeName(path)}</small>${thingOf(path).news}</div>${button('Walk there', 'walkTo', { at: path })}</li>`).join('')}</ul>` : ''}
    ${jobs ? `<h3>Heard about</h3><ul>${jobs}</ul>` : ''}
    <h3>Go to</h3><div class="ways">${ways(s).map(path => button(`${nameAt(path)}<small>${placeName(path)}</small>`, 'walkTo', { at: path })).join('')}</div>
    ${closed.length ? `<h3>Finished</h3>${closed.map(q => `<details data-key="c${q.id}"><summary>${q.title}</summary><ul class="past">${past(q)}</ul></details>`).join('')}` : ''}
    <h3>Awards</h3><ul class="awards">${awardRows(s).map(a => `<li class="${a.unlocked ? 'got' : ''}"><b>${a.name}</b> <small>${a.text}${a.goal > 1 && !a.unlocked ? ` (${Math.min(a.count, a.goal)} of ${a.goal})` : ''}</small></li>`).join('')}</ul>`)
}

const GROUPS = [['Weapons', d => d.type === 'weapon'], ['Clothes and charms', d => d.type === 'gear'], ['Stones for a weapon', d => d.type === 'stone'], ['To use up', d => ['goods', 'keepsake'].includes(d.type)]]
export function craftScreen(s) {
  const at = stations(s), pot = at.includes('pot'), held = s.party.map(p => CLASSES[classOf(s, p.id)].weapon)
  // Older weapons and clothes than anybody still wears are left out, so the list stays short.
  const outgrown = d => ['weapon', 'body'].includes(d.slot) && s.party.filter(p => !d.weapon || CLASSES[classOf(s, p.id)].weapon === d.weapon).every(p => (ITEMS[worn(s, p.id, d.slot)?.key]?.tier ?? 0) > d.tier)
  const shown = recipes(s).filter(({ key }) => { const d = ITEMS[key]; return pot === (d.make === 'pot') && (!d.weapon || held.includes(d.weapon)) && !outgrown(d) })
  const entry = ({ key }) => {
    const d = ITEMS[key], need = lacks(s, key), short = need.filter(x => x.have < x.need), cold = !at.includes(d.make)
    const who = d.slot && s.party.filter(p => canWear(s, p.id, { key }))
    const text = d.slot ? who.map(p => `${nameOf(p.id)}: ${changes(sheet(s, p.id).stats, sheet(s, p.id, { key, rank: 0, parts: [] }).stats)}`).join('<br>') + (d.kind ? `<br>Strikes with ${d.kind}` : '') : d.text
    return `<li class="item make" data-key="${key}">${icon(key)}<div><b>${d.name}</b> <small>${text}</small>
      <small class="need">${need.map(x => `<span class="${x.have < x.need ? 'bad' : 'good'}">${ITEMS[x.key].name} ${x.have}/${x.need}</span>`).join(' ')}</small>
      ${cold ? '<small class="warn">Needs a burning forge.</small>' : short.length ? `<small class="warn">${short.map(x => `${ITEMS[x.key].name}: ${ITEMS[x.key].found}`).join(' ')}</small>` : ''}</div>
      <div class="acts">${button('Make', 'craft', { item: key }, { cls: short.length || cold ? '' : 'main', off: !!short.length || cold })}</div></li>`
  }
  const known = shown.filter(r => r.known), learnable = shown.filter(r => !r.known && ITEMS[r.key].from)
  const ready = r => lacks(s, r.key).every(x => x.have >= x.need) && at.includes(ITEMS[r.key].make)
  const upgrades = s.bag.items.filter(i => i.place === 'bag' && ITEMS[i.key].upgrades?.length > i.rank).map(i => { const cost = ITEMS[i.key].upgrades[i.rank], who = i.slot && nameOf(i.slot.split(':')[0]); return row(i.key, `${itemName(i)}${who ? ` (${who})` : ''}`, `+2 ${i.slot?.endsWith('weapon') || ITEMS[i.key].slot === 'weapon' ? STAT[Object.keys(ITEMS[i.key].gives)[0]] : 'defense'} for ${cost} coins`, button('Improve', 'upgrade', { id: i.id }, { off: !forgeLit(s) || s.bag.cash < cost }), 'up' + i.id) }).join('')
  const apart = s.bag.items.filter(i => i.place === 'bag' && !i.slot && ITEMS[i.key].salvage).map(i => { const flag = ITEMS[i.key].needs?.flag; return row(i.key, itemName(i), `Gives ${list(things(ITEMS[i.key].salvage))}${flag?.startsWith('learned:') && !s.flags.includes(flag) ? ', and teaches you to make it' : ''}`, button('Take apart', 'salvage', { id: i.id }), 'apart' + i.id) }).join('')
  return frame(pot ? 'Sedge\'s cauldron' : 'Maren\'s forge', `${pot ? '' : forgeLit(s) ? '' : '<p class="tip">The forge is cold. Maren can still beat simple things out of cold ore.</p>'}
    ${GROUPS.map(([name, test]) => { const all = known.filter(r => test(ITEMS[r.key])).sort((a, b) => ready(b) - ready(a)); return all.length ? `<h3>${name}</h3><ul>${all.map(entry).join('')}</ul>` : '' }).join('')}
    ${pot ? '' : `${upgrades ? `<h3>Improve <small>You have ${s.bag.cash} coins</small></h3><ul>${upgrades}</ul>` : ''}${apart ? `<h3>Take apart</h3><ul>${apart}</ul>` : ''}`}
    ${learnable.length ? `<h3>Not known yet</h3><ul>${learnable.map(r => row(r.key, ITEMS[r.key].name, ITEMS[r.key].from + '.')).join('')}</ul>` : ''}`)
}

export function shopScreen(s, { shop }) {
  const sell = s.bag.items.filter(i => i.place === 'bag' && !i.slot && ITEMS[i.key].sell && !s.bag.items.some(w => w.parts.includes(i.id)))
  return frame(`${PEOPLE[shop].name}'s shop`, `<p>You have <b class="gold">${s.bag.cash} coins</b>.</p><h3>Buy</h3><ul>${SHOPS[shop].map(k => row(k, ITEMS[k].name, `${ITEMS[k].text ?? 'For crafting.'} You have ${count(s, k, 'bag')}.`, button(`${ITEMS[k].buy} coins`, 'buy', { item: k }, { off: s.bag.cash < ITEMS[k].buy }), 'buy' + k)).join('')}</ul>
    ${sell.length ? `<h3>Sell</h3><ul>${sell.map(i => row(i.key, itemName(i) + (i.count > 1 ? ` × ${i.count}` : ''), `One for ${ITEMS[i.key].sell} coins`, button('Sell one', 'sell', { id: i.id }), 'sell' + i.id)).join('')}</ul>` : ''}`)
}

export function chestScreen(s) {
  const side = (place, label, action) => s.bag.items.filter(i => i.place === place && !i.slot).map(i => row(i.key, itemName(i) + (i.count > 1 ? ` × ${i.count}` : ''), ITEMS[i.key].text ?? givesText(gives(i)), button(label, action, { id: i.id }), action + i.id)).join('') || '<li class="dim">Empty</li>'
  return frame('Chest at the inn', `<p class="dim">Your bag holds ${BAG.capacity} stacks. What does not fit comes here by itself.</p><h3>In the chest</h3><ul>${side('vault', 'Take', 'withdraw')}</ul><h3>In your bag</h3><ul>${side('bag', 'Put in', 'store')}</ul>`)
}

export const menuScreen = (s, { sound, fast, sure }) => frame('Menu', `<div class="pair">${button('Sound: ' + (sound ? 'on' : 'off'), 'sound')}${button('Fights: ' + (fast ? 'fast' : 'normal speed'), 'fast')}</div>
  <h3>How to play</h3><ul class="help"><li>Tap the ground to walk. Tap somebody or something to walk up and use it.</li><li>Walk there on the goal card takes you to the next step. It stops before a fight.</li>
  <li>! is a step of the story, ? is a job, new is something that was not here before.</li><li>In a fight, foes show what they will do next. Pick a skill, pick a target, and read the number before you use it.</li>
  <li>If the party falls you wake at the last place you rested. You keep everything but a few coins.</li><li>The game saves after every move.</li></ul>
  <p class="keys">Keys: arrows or WASD walk, Enter uses what is next to you, B bag, K skills, J journal, G walk there, Esc closes or opens the menu. In a fight: 1 to 9 pick a skill, Tab a target, Enter uses it.</p>
  <div class="pair">${button('Title', 'title')}${button(sure ? 'Yes, give up this game' : 'Start over', 'classes')}</div>`)

/** What a finished story line changed: said once, in full, when it happens. */
export function chapter(s, quest, fresh) {
  const n = ROAD.indexOf(quest) + 1, joined = Object.entries(FRIENDS).find(([, f]) => f.joins === 'quest:' + quest)
  const after = goal(s)
  return `<p class="dim">${n < ROAD.length ? `Story line ${n} of ${ROAD.length - 1} is done` : "The road is done"}</p><h2>${questOf(quest).title}</h2>
    ${joined ? `<div class="joined">${picture(['cast', joined[1].art], 120)}<div><h3>${joined[1].name} walks with you</h3><p>${CLASSES[joined[1].class].name}. ${CLASSES[joined[1].class].text}</p></div></div>` : ''}
    ${fresh.length ? `<h3>The old places have changed</h3><ul class="news">${fresh.map(path => `<li><small>${placeName(path)}</small> ${thingOf(path).news}</li>`).join('')}</ul><p class="dim">They are marked "new" on the map until you have been there, and listed in the journal.</p>` : ''}
    ${after ? `<p>Next: <b>${after.step.title}</b></p>` : ''}${button('Go on', 'shut', {}, { cls: 'main' })}`
}
