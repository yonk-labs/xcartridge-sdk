// The HTML of every screen and of the panel under the map. Buttons carry data-do, and game.js acts on it.
import { AIMS, FOES, LIVES, MODES, TOWERS } from './data.js'
import { MAPS, STAND } from './maps.js'
import { upgradePlan, nextWaveSeconds, canCall, earlyCoins, isOpen, levelOf, mapOf, nextLevels, preview, refund, waveCount } from './rules.js'
import { spriteOf } from './draw.js'

export const button = (text, action, { off = false, cls = '', data = {}, title } = {}) =>
  `<button type="button" data-do="${action}" class="${cls}"${Object.entries(data).map(([k, v]) => ` data-${k}="${v}"`).join('')}${title ? ` aria-label="${title}"` : ''}${off ? ' disabled' : ''}>${text}</button>`
const pic = (name, size, cls = '') => `<img class="pic ${cls}" src="./art/${name}.webp" alt="" width="${size}" height="${size}">`
const round = n => String(+n.toFixed(2))
const stars = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`
export const foeName = (kind, n) => n === 1 ? FOES[kind].name : FOES[kind].many

export function title(s, { settings, note, refused }) {
  if (refused) return `<div class="cover"><h1>Reed Watch</h1><p>This save cannot be opened.</p>
    <nav>${button('Start again', 'renew', { cls: 'main' })}</nav><p class="note">${note || 'It stays as it is until you start again. Reload to try it once more.'}</p></div>`
  const run = s.run && !s.run.done ? s.run : null
  return `<div class="cover"><h1>Reed Watch</h1><p>Frog guards, one small village, and a marsh full of pests.</p>
    <nav>${run ? button(`Continue <small>${mapOf(run).name}, ${run.wave ? 'wave ' + run.wave : 'before the first wave'}</small>`, 'continue', { cls: 'main' }) : ''}
    ${button(s.games ? 'Choose a map' : 'Play', 'maps', { cls: run ? '' : 'main' })}
    ${button('Sound: ' + (settings.sound ? 'on' : 'off'), 'sound')}</nav>${note ? `<p class="note">${note}</p>` : ''}</div>`
}

export function maps(s) {
  const run = s.run && !s.run.done ? s.run : null, total = s.best.reduce((n, b) => n + b.normal + b.hard, 0)
  return `<div class="sheet"><header>${button('Title', 'title')}<p>${total} of ${MAPS.length * 6} stars</p><h2>Choose a map</h2></header>${run ? `<div class="going"><p>You are in the middle of ${mapOf(run).name}. Starting a map ends that game.</p>${button('Go on', 'continue', { cls: 'main' })}</div>` : ''}<ol class="maps">${MAPS.map((map, i) => {
    const open = isOpen(s, i, 'normal'), best = s.best[i]
    const play = (mode, why) => { const ok = isOpen(s, i, mode); return button(`<b>${MODES[mode].name}</b> ${ok ? stars(best[mode]) : `<small>${why}</small>`}`, 'start', { off: !ok, cls: ok && !best[mode] ? 'main' : '', data: { map: i, mode }, title: `${map.name}, ${MODES[mode].name}` + (ok ? `, ${best[mode]} of 3 stars` : `. ${why}`) }) }
    return `<li class="${open ? '' : 'shut'}"><canvas data-keep data-map="${i}" width="360" height="240" aria-hidden="true"></canvas><div><h3>${i + 1}. ${map.name}</h3><p>${map.twist}</p><p class="dim">${map.waves.length} waves</p></div>
      <div class="modes">${open ? play('normal') + play('hard', 'Win Normal first') + (i === STAND ? (best.normal ? button(`<b>Last Stand</b> <small>${best.stand ? 'Best: ' + best.stand + ' waves' : 'Waves without end'}</small>`, 'start', { data: { map: i, mode: 'stand' } }) : '') : '') : `<p class="lock">Win ${MAPS[i - 1].name} to open this map.</p>`}</div></li>`
  }).join('')}</ol></div>`
}

// ---- The panel ----
export function stats(kind, level) {
  const l = TOWERS[kind].levels[level]
  if (l.beam) return `Damage ${round(l.damage / l.every)} a second, up to ${round(l.damage * l.beam / l.every)}. Range ${round(l.range)}.`
  return `Damage ${l.damage}${l.arrows ? ' x' + l.arrows : ''} every ${round(l.every)} s. Range ${round(l.range)}.` + (l.blast ? ` Splash ${round(l.blast)}.` : '') + (l.slow ? ` Slows by ${Math.round(l.slow * 100)}%.` : '')
}
// What changes between two levels, in the order a player asks.
function change(kind, from, to) {
  const a = TOWERS[kind].levels[from], b = TOWERS[kind].levels[to], rate = l => l.damage / l.every, out = []
  if (b.beam) out.push(`Damage a second ${round(rate(a))} to ${round(rate(b))}, up to ${round(rate(b) * b.beam)}`)
  else out.push(a.damage === b.damage ? `Damage ${b.damage}${b.arrows ? ' x' + b.arrows : ''}` : `Damage ${a.damage} to ${b.damage}${b.arrows ? ' x' + b.arrows : ''}`)
  if (!b.beam && a.every !== b.every) out.push(`every ${round(a.every)} to ${round(b.every)} s`)
  if (a.range !== b.range) out.push(`range ${round(a.range)} to ${round(b.range)}`)
  if (a.blast !== b.blast) out.push(`splash ${round(a.blast)} to ${round(b.blast)}`)
  if (a.slow !== b.slow) out.push(`slows ${a.slow * 100}% to ${b.slow * 100}%`)
  return out.join(', ') + '.'
}
const price = (run, cost) => run.coins >= cost ? '' : `Needs ${cost - Math.floor(run.coins)} more coins`

function buildPanel(run, at) {
  const def = at.pick && TOWERS[at.pick], cost = def?.levels[0].cost, short = def && price(run, cost)
  return `<div class="row four">${Object.entries(TOWERS).map(([kind, t]) => button(`${pic(kind + '1', 36)}<span><b>${t.name}</b> <em class="${run.coins < t.levels[0].cost ? 'short' : ''}">${t.levels[0].cost}</em></span>`, 'pick', { cls: 'tile' + (at.pick === kind ? ' on' : ''), data: { pick: kind }, title: `${t.name}, ${t.levels[0].cost} coins` })).join('')}</div>
    ${def ? `<div class="deal"><p>${def.job} <b class="weak">${def.weak}.</b><br><small>${stats(at.pick, 0)}</small></p>${button(short || `Build for ${cost}`, 'buy', { cls: 'main', off: !!short })}</div>`
      : `<p class="say">${at.lesson || 'Pick a guard for this spot. You see its reach before you pay.'}</p>`}`
}

function towerPanel(run, at, tower) {
  const def = TOWERS[tower.kind], level = levelOf(tower), options = nextLevels(tower)
  const raising = options.includes(at.pick), sale = at.pick === 'sell', next = raising && def.levels[at.pick], short = next && price(run, next.cost)
  const seconds = nextWaveSeconds(run)
  const when = seconds === null ? 'Instant' : 'Instant · wave in '+seconds+'s'
  const top = raising ? `<p class="fact"><b>${when}.</b> ${next.text ?? ''} ${change(tower.kind, tower.level, at.pick)}</p>`
    : sale ? `<p class="fact"><b>Sell this ${def.name.toLowerCase()}?</b> You get ${refund(tower)} of the ${tower.spent} coins back.</p>`
      : `<div class="fact who">${pic(spriteOf(tower.kind, tower.level), 44)}<p><b>${level.name}</b> <span class="dim">${def.weak}.</span><br>${stats(tower.kind, tower.level)}<br><span class="done">Damage done ${Math.round(tower.done)}. ${tower.kind === 'heron' ? `Slowed ${tower.chilled}.` : `Beat ${tower.kills}.`}</span></p></div>`
  const middle = `<div class="row">${options.map(l => button(`<b>${def.levels[l].name}</b> <em class="${run.coins < def.levels[l].cost ? 'short' : ''}">${def.levels[l].cost}</em>`, 'pick', { cls: at.pick === l ? 'on' : '', data: { pick: l }, title: `${def.levels[l].name}, ${def.levels[l].cost} coins` })).join('') || '<p class="say dim">Fully raised.</p>'}
    ${button(`Sell <em>+${refund(tower)}</em>`, 'pick', { cls: 'thin' + (sale ? ' on' : ''), data: { pick: 'sell' }, title: `Sell for ${refund(tower)} coins` })}</div>`
  const last = raising || sale ? `<div class="row">${button('Back', 'unpick', { cls: 'thin' })}${button(sale ? `Sell for ${refund(tower)}` : short || `Raise for ${next.cost}`, 'buy', { cls: 'main', off: !!short })}</div>`
    : level.all ? '<p class="say dim">Reaches every foe in its ring.</p>'
      : `<div class="row aims" role="group" aria-label="Which foe to hit"><span>Aim at</span>${Object.entries(AIMS).map(([id, name]) => button(name, 'aim', { cls: tower.aim === id ? 'on' : '', data: { aim: id }, title: 'Aim at ' + name.toLowerCase() })).join('')}</div>`
  return top + middle + last
}

export const foeCard = (kind, health) => `<div class="fact who">${pic(kind, 56)}<p><b>${FOES[kind].name}.</b> ${health ? `Health ${health}. ` : ''}${FOES[kind].about}<br><span class="good">${FOES[kind].beat}</span></p></div>`

function wavePanel(run, at) {
  const rows = preview(run), left = run.queue.length + run.foes.length
  if (!rows.length) return `<p class="say"><b>This is the last wave.</b> ${left} still to beat.</p>`
  const many = mapOf(run).lanes.length > 1 && !mapOf(run).split
  const plan = upgradePlan(run), seconds = nextWaveSeconds(run)
  const hint = plan && run.wave ? `<small class="good">Spot ${plan.pad+1} · ${plan.name} · ${plan.short ? plan.short+' coins short' : 'ready now for '+plan.cost}</small>` : ''
  return `${at.lesson ? `<p class="say">${at.lesson} <span class="dim">Wave ${run.wave + 1}${seconds === null ? '' : ' in '+seconds+'s'}</span></p>` : `<p class="say"><b>Next, wave ${run.wave + 1}.</b> ${seconds !== null ? `Comes in ${seconds} s.` : run.wave ? '' : 'Comes when you are ready.'}</p>`}
    <div class="coming">${rows.map(r => button(`${pic(r.kind, 34)}<span><b>${r.count}</b> ${foeName(r.kind, r.count)}${many && r.lanes.includes(1) ? ' <small>(back)</small>' : ''}</span>`, 'foe', { data: { kind: r.kind }, title: `${r.count} ${foeName(r.kind, r.count)}, health ${r.health}. Tap for more` })).join('')}</div>${hint}`
}

export function panel(s, at) {
  const run = s.run, tower = run.towers.find(t => t.pad === at.pad)
  if (at.foe) { const row = preview(run).find(r => r.kind === at.foe); return foeCard(at.foe, at.health ?? row?.health) + `<div class="row">${button('Back', 'back')}</div>` }
  if (tower) return towerPanel(run, at, tower)
  return at.pad !== null ? buildPanel(run, at) : wavePanel(run, at)
}
export function callText(run) {
  if (run.wave >= waveCount(run)) return ['Last wave', true]
  if (!canCall(run)) return [`Wave ${run.wave} is coming`, true]
  const coins = earlyCoins(run)
  return [run.wave ? `Send wave ${run.wave + 1}${coins ? ` <em>+${coins}</em>` : ''}` : 'Start wave 1', false]
}

// ---- After a map ----
export function result(s) {
  const run = s.run, map = mapOf(run), won = run.done === 'won', stand = run.mode === 'stand', worst = Object.entries(run.leaks).sort((a, b) => b[1] - a[1])[0]
  const towers = [...run.towers].sort((a, b) => b.done - a.done).slice(0, 5), top = towers[0]?.done || 1, next = run.map + 1
  const missed = upgradePlan(run)
  const opened = won && run.mode === 'normal' ? (next < MAPS.length ? `${MAPS[next].name} is open.` : 'The marsh is safe. Hard and Last Stand are waiting.') : ''
  return `<div class="sheet end ${won ? 'won' : 'lost'}"><h2>${won ? (run.map === MAPS.length - 1 ? 'The king is beaten!' : 'The village is safe!') : stand ? `You held ${run.wave - 1} waves` : 'The village is lost'}</h2>
    <p class="dim">${map.name}, ${MODES[run.mode].name}${won ? '' : `, wave ${run.wave}`}</p>
    ${won ? `<p class="big">${stars(run.stars)}</p><p>${run.lives} of ${LIVES} lives left. ${run.stars === 3 ? 'Nothing better than that.' : `Keep ${run.stars === 2 ? LIVES - 2 : LIVES / 2} for ${run.stars + 1} stars.`} ${opened}</p>` : stand ? `<p>${run.record ? 'That is your best yet.' : `Your best is ${s.best[run.map].stand}.`}</p>` : ''}
    ${!won && missed && !missed.short ? `<p class="good">You finished with ${Math.floor(run.coins)} coins. On a retry, watch spot ${missed.pad+1} for ${missed.name} at ${missed.cost} coins.</p>` : ''}
    ${worst ? `<div class="who">${pic(worst[0], 56)}<p><b>${FOES[worst[0]].many} got through and took ${worst[1]} ${worst[1] === 1 ? 'life' : 'lives'}.</b><br><span class="good">${FOES[worst[0]].beat}</span></p></div>` : ''}
    ${towers.length ? `<h3>Your best guards</h3><ul class="guards">${towers.map(t => `<li>${pic(spriteOf(t.kind, t.level), 36)}<span>${levelOf(t).name}</span><i style="width:${Math.max(3, t.done / top * 100)}%"></i><b>${Math.round(t.done)}</b></li>`).join('')}</ul>` : '<p>No guard was built. Tap a round wooden deck beside the track to build one.</p>'}
    <nav>${won && next < MAPS.length && run.mode !== 'stand' ? button(`Next: ${MAPS[next].name}`, 'start', { cls: 'main', data: { map: next, mode: isOpen(s, next, run.mode) ? run.mode : 'normal' } }) : ''}${button(won ? 'Play again' : 'Try again', 'start', { cls: won && next < MAPS.length ? '' : 'main', data: { map: run.map, mode: run.mode } })}${button('All maps', 'maps')}</nav></div>`
}

export function menu(s, { settings, sure, keys }) {
  return `<div class="pair">${button('Sound: ' + (settings.sound ? 'on' : 'off'), 'sound')}${button('Music: ' + (settings.music ? 'on' : 'off'), 'music')}</div>
    <div class="pair">${button(sure === 'again' ? 'Tap again to restart' : 'Restart this map', 'again', { cls: sure === 'again' ? 'danger' : '' })}${button(sure === 'leave' ? 'Tap again to give up' : 'Leave this map', 'leave', { cls: sure === 'leave' ? 'danger' : '' })}</div>
    <div class="pair">${button('Controls', 'controls')}${button('Title screen', 'title')}</div><p class="dim">The title screen keeps this game. You can go on later.</p>
    <h3>How it works</h3><ul class="help"><li>Tap a wooden deck to build. Tap a guard to raise it, aim it or sell it.</li><li>You can build while the game is paused.</li><li>Each guard grows twice. The second time you choose between two forms.</li><li>Send the next wave early for extra coins.</li></ul>
    <h3>Pests you have met</h3>${s.met.length ? s.met.map(kind => foeCard(kind)).join('') : '<p>None yet.</p>'}
    <p class="keys">${keys}</p>`
}
