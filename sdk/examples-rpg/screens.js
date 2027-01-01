// Every menu screen as a string of HTML, made from the state. game.js puts it on the page and handles the taps.
// A button says what it does with data-do and more data fields.
import { quests } from './sdk.js'
import { CLASSES, FRIENDS, ITEMS, SKILLS, TREE, XP } from './data.js'
import { QUESTS, ROAD, questOf } from './quests.js'
import { thingOf } from './places.js'
import { AWARDS, awardRows, canLearn, classOf, count, epilogue, facts, gives, goal, health, holds, jobsNow, legTo, levelOf, nameOf, news, nodeOf, openNow, points, sheet } from './rules.js'
import { cap, costText, modsText, nameAt, placeName, skillText, STAT, things, wants } from './words.js'
import { picture } from './art.js'

export const button = (label, action, data = {}, { cls = '', off = false } = {}) => `<button type="button" data-do="${action}" data-key="${action}${Object.values(data).join('-')}" ${Object.entries(data).map(([k, v]) => `data-${k}="${v}"`).join(' ')} class="${cls}" ${off ? 'disabled' : ''}>${label}</button>`
const icon = key => picture(['items', ITEMS[key].art], 40, 'icon')
const row = (key, name, text, buttons = '', id = key) => `<li class="item" data-key="row${id}">${icon(key)}<div><b>${name}</b><small>${text}</small></div><div class="acts">${buttons}</div></li>`
const artOf = (s, id) => ['cast', id === 'hero' ? CLASSES[s.cls].art : FRIENDS[id].art]
const bar = (n, max, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.round(n / max * 100)}%"></i></span>`

export const awardName = id => AWARDS.find(a => a.id === id).name

// ---- Before the game ----
export const title = (s, { note, refused, sound, history }) => `<div class="cover">
  <h1>Ember Road</h1><p>The hearths under Emberford have gone out. Somebody has to walk down and light them again.</p>
  ${note ? `<p class="note">${note}</p>` : ''}
  ${refused ? '<p class="note">Your save cannot be opened by this version. It is kept, and nothing is saved until you start again.</p>' : ''}
  <nav>${refused ? button('Start again and keep the old save aside', 'renew', {}, { cls: 'main' })
    : s.phase === 'new' ? button('New game', 'classes', {}, { cls: 'main' })
    : button(`Continue<small>${CLASSES[s.cls].name}, level ${levelOf(s)}. ${goal(s)?.step.title ?? 'The road is quiet'}</small>`, 'continue', {}, { cls: 'main' }) + button('New game', 'classes')}
  ${!refused && history ? button('Earlier saves', 'checkpoints') : ''}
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

export function skillsScreen(s, { who }) {
  const { taken } = s.party.find(p => p.id === who), { stats, skills } = sheet(s, who), left = points(s, who), owner = classOf(s, who), level = levelOf(s)
  const node = n => {
    const has = taken.includes(n.id), can = canLearn(s, who, n.id)
    const other = n.excludes?.find(id => taken.includes(id))
    const why = has ? 'Learned' : other ? `You took ${name(nodeOf(other))} instead` : level < n.minLevel ? 'From level ' + n.minLevel : n.requires.some(r => !taken.includes(r)) ? 'After ' + name(nodeOf(n.requires[0])) : left < n.cost ? `Needs ${n.cost} point${n.cost > 1 ? 's' : ''}` : ''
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

export const menuScreen = (s, { sound, fast, sure, keys }) => frame('Menu', `<div class="pair">${button('Sound: ' + (sound ? 'on' : 'off'), 'sound')}${button('Fights: ' + (fast ? 'fast' : 'normal speed'), 'fast')}${button('Controls', 'controls')}</div>
  <h3>How to play</h3><ul class="help"><li>Tap the ground to walk. Tap somebody or something to walk up and use it.</li><li>Walk there on the goal card takes you to the next step. It stops before a fight.</li>
  <li>! is a step of the story, ? is a job, new is something that was not here before.</li><li>In a fight, foes show what they will do next. Pick a skill, pick a target, and read the number before you use it.</li>
  <li>If the party falls you wake at the last place you rested. You keep everything but a few coins.</li><li>The game saves after every move.</li></ul>
  <p class="keys">${keys}</p>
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
