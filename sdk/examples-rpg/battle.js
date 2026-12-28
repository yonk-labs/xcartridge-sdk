// The fight screen. The rules answer every command at once with a list of events. This plays them back one by one,
// then shows what everybody will do next and lets the player choose.
import { ui } from './sdk.js'
import { CLASSES, FOES, FRIENDS, ITEMS, KINDS, SKILLS, SPOTS } from './data.js'
import { placeOf, thingOf } from './places.js'
import { BATTLE, LESSONS, blocked, classOf, count, levelOf, nameOf, party, startsAt } from './rules.js'
import { costText, list, nameAt, skillText, status, things } from './words.js'
import { suggest } from './auto.js'
import { button } from './screens.js'
import { face, picture } from './art.js'

const PACK = Object.keys(SKILLS).filter(k => k.startsWith('item:'))
const WAIT = { round: 200, group: 750, tick: 480, skip: 420, phase: 1500, end: 500 }

export function createBattle({ stage, panel, send, say, sound, settings }) {
  let s = null, shown = null, playing = null, sel = {}, items = false, auto = false, line = '', act = {}, floats = [], told = [], seen = new Set()
  const sure = ui.askFirst(), sleep = ms => new Promise(done => { const id = setTimeout(done, ms); playing.skip = () => { clearTimeout(id); done() } })
  const find = id => s.fight.b.fighters.find(f => f.id === id), up = () => party.upNow(s.fight.b)
  const name = f => {
    if (f.side === 'hero') return nameOf(f.id)
    const same = shown.filter(x => x.kind === f.kind)
    return FOES[f.kind].name + (same.length > 1 ? ' ' + 'ABC'[same.findIndex(x => x.id === f.id)] : '')
  }
  const art = f => f.side === 'foe' ? FOES[f.kind].art : ['cast', f.id === 'hero' ? CLASSES[s.cls].art : FRIENDS[f.id].art]
  const boss = () => !!thingOf(s.fight.foe).boss

  // ---- The stage ----
  const plan = p => {
    if (!p.skill) return '<span class="plan calm">loses its turn</span>'
    const hits = p.effects.filter(e => find(e.id).side === 'hero'), def = SKILLS[p.skill], all = hits.length > 1 || def.target === 'foes'
    const n = hits.map(e => e.damage + e.soaked), most = Math.max(...n)
    return `<span class="plan ${hits.some(e => e.falls) ? 'deadly' : ''}">${def.name}${hits.length ? ` <b>${Math.min(...n) === most ? most : Math.min(...n) + ' to ' + most}</b> ${all ? 'to all' : 'to ' + nameOf(hits[0].id).toLowerCase().replace(/^(corin|sedge)/, x => x[0].toUpperCase() + x.slice(1))}` : ''}</span>`
  }
  function drawStage() {
    const h = stage.clientHeight, w = stage.clientWidth, unit = Math.min(h * 0.36, w * 0.34), { b } = s.fight, now = !playing && up(), plans = playing ? [] : party.foePlans(BATTLE, b)
    const aim = now?.side === 'hero' && !s.fight.report && sel.skill ? targetsOf(sel.skill, sel.target) : []
    const side = who => shown.filter(f => f.side === who)
    const one = (f, i, all) => {
      const [x, y] = SPOTS[f.side][all.length - 1][i], foe = f.side === 'foe', size = foe ? [1, 1, 0.85, 0.72][all.length - 1] * (f.kind === 'drake' ? 1.1 : Math.min(FOES[f.kind].size, FOES[f.kind].boss ? 1.55 : 1.1)) : 1, p = plans.find(z => z.id === f.id)
      const tags = f.statuses.map(t => `<span class="${status(t.id).harm ? 'harm' : ''}">${status(t.id).name}${status(t.id).tick ? ' ' + t.stacks : ''}</span>`).join('') + (f.reeling ? '<span class="harm">Reeling</span>' : '')
      return `<button type="button" data-do="target" data-id="${f.id}" data-key="f${f.id}" class="fighter ${foe ? 'foe' : 'hero'} ${f.hp ? '' : 'down'} ${now?.id === f.id ? 'up' : ''} ${aim.includes(f.id) ? 'aim' : ''} ${act[f.id] ?? ''}" style="left:${foe ? 100 - x : x}%;top:${y}%;z-index:${Math.round(y)}" aria-label="${name(f)}, ${f.hp} of ${f.stats.maxHp} health">
        ${p && f.hp ? plan(p) : ''}<span class="plate"><b>${name(f)}</b><span class="bar ${f.hp / f.stats.maxHp < 0.3 ? 'low' : ''}"><i style="width:${f.hp / f.stats.maxHp * 100}%"></i><small>${f.hp}${f.ward ? ` <em>+${f.ward}</em>` : ''}</small></span>
        ${f.maxStagger ? `<span class="bar white"><i style="width:${(f.reeling ? 1 : f.stagger / f.maxStagger) * 100}%"></i></span>` : ''}<span class="tags">${tags}</span></span>
        ${picture(art(f), unit * size, 'body')}<span class="floats">${floats.filter(x => x.id === f.id).map(x => `<b class="${x.cls}" data-key="${x.key}">${x.text}</b>`).join('')}</span></button>`
    }
    const turn = b.queue.map(id => b.fighters.find(f => f.id === id)).map((f, i) => `<li class="${f.side} ${i ? '' : 'now'}">${face(art(f), 30)}</li>`).join('')
    ui.patch(stage, `<ol class="order" aria-label="Turn order">${playing ? '' : turn}</ol><p class="round">Round ${b.round}</p>${side('hero').map(one).join('')}${side('foe').map(one).join('')}`)
    // What a foe says it will do may be wider than its place near the edge, so it moves in until all of it shows.
    for (const p of stage.querySelectorAll('.plan')) { p.style.left = '0'; const r = p.getBoundingClientRect(), edge = stage.getBoundingClientRect().right - 4; if (r.right > edge) p.style.left = edge - r.right + 'px' }
  }

  // ---- The panel ----
  const targetsOf = (skill, target) => {
    const all = party.skillTargets(BATTLE, s.fight.b, up().id, skill)
    return ['foes', 'allies', 'self'].includes(SKILLS[skill].target) ? all : all.includes(target) ? [target] : []
  }
  // The target a skill starts with: the same foe as before, or whoever has the least health.
  const best = skill => {
    const all = party.skillTargets(BATTLE, s.fight.b, up().id, skill).map(find), share = f => f.side === 'foe' ? f.hp : f.hp / f.stats.maxHp
    return (all.find(f => f.id === sel.foe) ?? all.sort((a, b) => share(a) - share(b))[0])?.id
  }
  const single = skill => ['foe', 'ally', 'fallen'].includes(SKILLS[skill].target)
  const numbers = (skill, target) => party.preview(BATTLE, s.fight.b, up().id, skill, target)
  const range = n => Math.min(...n) === Math.max(...n) ? n[0] : Math.min(...n) + ' to ' + Math.max(...n)
  // The short line on a skill button.
  function short(skill) {
    const why = blocked(s, skill), d = SKILLS[skill], u = up()
    if (why) return `<small class="why">${{ focus: `Needs ${d.cost} focus`, cooldown: u.cooldowns[skill] > 1 ? `In ${u.cooldowns[skill]} turns` : 'Next turn', none: 'None left', 'no-target': 'Nobody has fallen' }[why]}</small>`
    const e = numbers(skill, single(skill) ? best(skill) : undefined), all = e.length > 1 ? ' each' : ''
    const text = d.damage ? range(e.map(x => x.damage + x.soaked)) + (all || ' damage') : d.raise || d.heal ? 'heals ' + range(e.map(x => x.heal)) + all : d.ward ? 'ward ' + Math.max(...e.map(x => x.ward)) + all : d.gain ? '+' + d.gain + ' focus' : status(d.status[0].id).name + all
    return `<small>${text}</small><small class="cost">${skill.startsWith('item:') ? count(s, skill.slice(5), 'bag') + ' left' : d.cost ? d.cost + ' focus' : '+' + d.gain + ' focus'}</small>`
  }
  function choice() {
    const { skill, target } = sel, d = SKILLS[skill], e = numbers(skill, target), one = e.length === 1 && find(e[0].id)
    const told = x => { const f = find(x.id), total = x.damage + x.soaked; return [d.damage && `${total} damage${x.weak ? ', <b class="good">weak</b>' : x.resist ? ', <b class="bad">resisted</b>' : ''}${x.soaked ? `, ${x.soaked} into its ward` : ''}${x.falls ? ', <b class="good">beats it</b>' : `, leaves ${f.hp - x.damage}`}`, x.reels && '<b class="good">makes it reel</b>', x.heal && `${d.raise ? 'gets up with' : 'gets'} ${x.heal} health`, x.ward && `ward +${x.ward}`].filter(Boolean).join(', ') }
    const added = [...(d.status ?? []).map(x => status(x.id).name + (x.stacks ? ' ' + x.stacks : '') + (x.self ? ' on you' : '')), d.cleanse && 'takes away bad statuses', d.stagger && `+${d.stagger} stagger`].filter(Boolean)
    const about = one && one.side === 'foe' ? `<p class="about">${one.weak.length ? `Weak to ${list(one.weak.map(k => KINDS[k]))}. ` : ''}${one.resist.length ? `Resists ${list(one.resist.map(k => KINDS[k]))}. ` : ''}${tell(one)}</p>` : one && one.statuses.length ? `<p class="about">${tell(one)}</p>` : ''
    return `<p><b>${d.name}</b> ${one ? 'on ' + (one.id === up().id ? 'yourself' : name(one)) + ': ' + (told(e[0]) || added.join(', ')) : e.map(x => `${name(find(x.id))}: ${told(x) || added.join(', ')}`).join('. ')}${added.length && told(e[0]) ? '. ' + added.join(', ') : ''}.</p>${about}`
  }
  const tell = f => f.statuses.map(x => `<b>${status(x.id).name}</b>: ${status(x.id).text}`).join(' ') + (f.reeling ? ' <b>Reeling</b>: loses its next turn and takes a quarter more.' : '')
  // What to explain now: the first thing on the screen that has not come up before.
  function lesson() {
    const { b } = s.fight, on = f => b.fighters.some(x => x.hp && f(x)), due = {
      plan: true, focus: b.round > 1, speed: b.round > 1 || s.won > 0, weak: seen.has('weak'), stagger: on(f => f.reeling), status: on(f => f.statuses.some(x => status(x.id).harm)), taunt: on(f => f.statuses.some(x => x.id === 'guard')), ward: on(f => f.ward > 0),
    }
    return LESSONS.find(l => due[l.id] && !s.lessons.includes(l.id))
  }
  function drawPanel() {
    const { report, b } = s.fight, u = up()
    let text, grid = '', main = '', foot = ''
    if (playing) { text = told.map(x => `<p>${x}</p>`).join(''); main = button('Skip', 'skip') }
    else if (report) {
      const won = report.result === 'won', up = report.to > report.from
      text = `<h2 class="${won ? 'good' : ''}">${{ won: 'You won', lost: 'The party has fallen', fled: 'You got away' }[report.result]}</h2>
        ${won ? `<p>${list([report.xp + ' experience', report.coin && report.coin + ' coins', ...things(report.items)].filter(Boolean))}.</p>` : ''}
        ${up ? `<p class="gold"><b>Level ${report.to}.</b> Everybody is stronger and has ${report.to - report.from > 1 ? report.to - report.from + ' new skill points' : 'a new skill point'}.</p>` : ''}
        ${report.result === 'lost' ? `<p>Somebody carries you back. You wake ${s.camp === 'village/hesk' ? 'at the inn' : 'at ' + nameAt(s.camp).replace(/^An /, 'the ')}, with everything you had${report.coin ? ` but ${-report.coin} coins` : ''}. You learned something down there: ${report.xp} experience.</p><p class="tip">${advice()}</p><p>What beat you is hurt too. Next time it starts with ${Math.round(startsAt(s, s.fight.foe) * 100)}% of its health.</p>` : ''}${report.result === 'fled' ? '<p>They are still there. So are you.</p>' : ''}`
      main = button('Go on', 'next', {}, { cls: 'main' })
    } else if (lesson()) {
      const l = lesson()
      text = `<p class="tip">${l.prompt}</p>`
      main = button('Got it', 'lesson', { id: l.id }, { cls: 'main' })
    } else if (u) {
      const can = items ? PACK : u.skills.filter(k => !PACK.includes(k))
      text = sel.about ? `<p><b>${name(find(sel.about))}</b> ${tell(find(sel.about)) || 'Nothing on them right now.'}</p>` : choice()
      grid = can.map(k => button(`<b>${SKILLS[k].name}</b>${short(k)}`, 'skill', { skill: k }, { cls: sel.skill === k ? 'on' : '', off: !!blocked(s, k) })).join('')
      main = button(`${sel.skill.startsWith('item:') ? 'Use' : ''} ${SKILLS[sel.skill].name}`, 'use', {}, { cls: 'main' })
      foot = button(items ? 'Skills' : 'Items', 'items', {}, { cls: items ? 'on' : '' }) + button('Wait', 'pass') + (boss() ? '' : button('Auto', 'auto')) + (b.noFlee ? '' : button(sure.asking === 'flee' ? 'Really run?' : 'Run', 'flee'))
    }
    ui.patch(panel, `<div class="who">${u && !playing && !report ? `${face(art(u), 34)}<b>${u.id === 'hero' ? 'Your turn' : nameOf(u.id) + '\'s turn'}</b><span>${u.hp}/${u.stats.maxHp} health · <u>${u.focus}/${u.stats.maxFocus} focus</u></span>` : ''}</div><div class="say ${playing || report ? 'log' : ''}">${text}</div><div class="skills">${grid}</div><div class="go">${main}</div><div class="foot">${foot}</div>`)
  }
  // After a defeat: one thing that would help, picked from what the player has not done.
  function advice() {
    const foes = thingOf(s.fight.foe).foes, weak = [...new Set(foes.flatMap(k => FOES[k].weak))]
    if (s.party.some(p => levelOf(s) > p.taken.length + 2)) return 'You have skill points to spend.'
    if (!s.made) return 'Maren in the village can make you something better than what you hold.'
    if (weak.length) return `Weak spot: ${list(weak.map(k => KINDS[k]), 'or')}. A stone in a weapon changes what Strike does. Potions help too.`
    return 'A better weapon, better clothes, or two more potions would help.'
  }
  const draw = next => { s = next ?? s; if (!s?.fight) return; drawStage(); drawPanel() }

  // ---- Playing the events back ----
  const who = id => name(shown.find(f => f.id === id))
  function apply(e) {
    const f = shown.find(x => x.id === e.id), float = (text, cls = '') => floats.push({ id: e.id, text, cls, key: ++apply.n })
    if (e.type === 'use') { act[e.id] = f.side === 'hero' ? 'strike-right' : 'strike-left'; line = `<b>${who(e.id)}: ${SKILLS[e.skill].name}</b>`; sound(SKILLS[e.skill].damage ? 'swing' : SKILLS[e.skill].ward ? 'ward' : 'heal') }
    if (e.type === 'hit') { f.hp = Math.max(0, f.hp - e.amount); f.ward = Math.max(0, f.ward - e.soaked); act[e.id] = 'hurt'; float(e.amount || 'blocked', e.weak ? 'weak' : ''); if (e.weak) { float('weak!', 'word'); if (f.side === 'foe') seen.add('weak') } line += ` ${who(e.id)} takes ${e.amount}${e.weak ? ', weak' : ''}.`; sound(e.weak ? 'weak' : 'hit') }
    if (e.type === 'tick') { f.hp = Math.max(0, Math.min(f.stats.maxHp, f.hp - e.amount)); float(Math.abs(e.amount), e.amount < 0 ? 'heal' : 'burn'); line = `${who(e.id)} ${e.amount < 0 ? 'gets' : 'loses'} ${Math.abs(e.amount)} health.`; sound(e.amount < 0 ? 'heal' : 'hit') }
    if (e.type === 'heal' || e.type === 'raise') { f.hp = Math.min(f.stats.maxHp, f.hp + (e.amount ?? 0)); if (e.amount) { float('+' + e.amount, 'heal'); line += ` ${who(e.id)} gets ${e.amount} health.` } }
    if (e.type === 'ward') { f.ward += e.amount; float('ward ' + e.amount, 'ward') }
    if (e.type === 'status') { f.statuses = [...f.statuses.filter(x => x.id !== e.status), { id: e.status, stacks: e.stacks }]; line += ` ${who(e.id)}: ${status(e.status).name.toLowerCase()}.` }
    if (e.type === 'reel') { f.reeling = true; float('reels!', 'word'); line += ` ${who(e.id)} reels.` }
    if (e.type === 'skip') { f.reeling = false; float('no turn', 'word'); line = `${who(e.id)} loses this turn.` }
    if (e.type === 'fall') { f.hp = 0; act[e.id] = 'falling'; line += ` ${who(e.id)} falls.`; sound('fall') }
    if (e.type === 'cleanse') f.statuses = f.statuses.filter(x => !status(x.id).harm)
    if (e.type === 'phase') { line = `<b>${e.say}</b>`; act[e.id] = 'rage'; sound('bell') }
    if (e.type === 'end') sound(e.result === 'won' ? 'won' : e.result === 'lost' ? 'lost' : 'tap')
  }
  apply.n = 0
  async function play(events, before) {
    const mine = playing = { skip() {} }
    shown = before
    told = []
    // Everything one skill does is shown at once.
    const beats = []
    for (const e of events) if (['use', 'round', 'tick', 'skip', 'phase', 'end'].includes(e.type) || !beats.length) beats.push([e]); else beats.at(-1).push(e)
    for (const beat of beats) {
      floats = []; act = {}
      line = ''
      beat.forEach(apply)
      if (line) told = [...told.slice(-7), line]
      draw()
      await sleep((WAIT[beat[0].type] ?? WAIT.group) * (settings.fast ? 0.5 : 1))
      if (playing !== mine || mine.cut) break
    }
    if (playing !== mine) return
    playing = null; floats = []; act = {}
    say(told.join(' ').replace(/<[^>]*>/g, ''))
    turn()
  }
  // The rules are waiting for the player.
  function turn() {
    shown = s.fight.b.fighters
    items = false
    const u = up()
    if (u) { sel = { foe: sel.foe, skill: u.skills[0] }; sel.target = best(sel.skill) }
    draw()
    if (auto && u) send({ ...suggest(s, { items: false }) })
  }
  const pick = skill => { if (blocked(s, skill)) return; sel = { foe: sel.foe, skill, target: best(skill) }; draw() }

  const cut = () => { auto = false; if (playing) { playing.cut = true; playing.skip() } }
  return {
    get busy() { return !!playing || auto },
    /** Shows a fight as it stands, for example after a reload. */
    open(state) { s = state; auto = false; playing = null; turn() },
    /** A command was taken: `before` is how everybody stood when it began. */
    play(state, events, before) { s = state; if (state.fight.report) auto = false; return play(events, before) },
    draw,
    /** Skip to the end of the animation at once, for a pause or a turned phone. */
    settle() { auto = false; if (playing) { playing = null; floats = []; act = {}; turn() } },
    do: {
      skip: cut,
      skill: ({ skill }) => pick(skill),
      target({ id }) {
        if (playing || s.fight.report || lesson()) return
        delete sel.about
        const f = find(id), all = party.skillTargets(BATTLE, s.fight.b, up().id, sel.skill)
        if (f.side === 'foe' && f.hp) sel.foe = id
        if (all.includes(id) && single(sel.skill)) sel.target = id
        // A foe under a heal, or a friend under a blow: go back to a skill that fits.
        else if (f.side === 'foe' && f.hp) return pick(up().skills[0])
        else if (!all.includes(id)) sel.about = id
        draw()
      },
      use() { send({ skill: sel.skill, ...(single(sel.skill) && { target: sel.target }) }) },
      items() { items = !items; const first = PACK.find(k => !blocked(s, k)); if (items && first) return pick(first); if (!items) return pick(up().skills[0]); draw() },
      pass: () => send({ pass: true }),
      auto() { auto = true; send({ ...suggest(s, { items: false }) }) },
      flee() { if (sure.tap('flee')) send({ flee: true }); else draw() },
    },
    next(step) { const u = up(); if (!u || playing || !single(sel.skill)) return; const all = party.skillTargets(BATTLE, s.fight.b, u.id, sel.skill); sel.target = all[(all.indexOf(sel.target) + step + all.length) % all.length]; if (find(sel.target).side === 'foe') sel.foe = sel.target; draw() },
    number(n) { const u = up(); if (u && !playing) { const k = (items ? PACK : u.skills.filter(x => !PACK.includes(x)))[n - 1]; if (k) pick(k) } },
  }
}
