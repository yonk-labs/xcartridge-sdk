// The fight as HTML. Nothing here changes the game: it reads the state and what the player is looking at.
import { FOES, WORDS } from './data.js'
import { blockedBy, cardById, foeByKey, furyOf, has } from './fight.js'
import { cardHtml, icon } from './cards.js'
import { intent } from './words.js'

const chip = (what, n, label, cls = '') => `<button type="button" class="chip ${cls}" data-key="${what}" data-do="word" data-word="${what}" aria-label="${label ?? WORDS[what][0]} ${n}">${icon(what)}${n}</button>`

// at: { card, foe } is what the player holds or points at. seen: the preview of that card, or null.
export function foesHtml(s, at, cast, seen) {
  return s.f.foes.map(foe => {
    const def = FOES[foe.id], key = `data-key="${foe.key}"`
    // A sunk foe leaves its place empty, so the others do not move under your finger.
    if (foe.hp <= 0) return `<div class="foe gone ${foe.id}" ${key}>${foe.back ? `<span class="intent">Back in ${foe.back}</span>` : ''}</div>`
    const plan = intent(s, foe), hit = cast.foes[foe.key], falls = cast.falls.includes(foe.key), p = seen?.foes[foe.key], left = p && (p.lost || p.guard > 0) ? p : null
    const states = [foe.guard && ['guard', foe.guard], foe.fury && ['fury', foe.fury], foe.crack && ['crack', foe.crack], foe.soak && ['soak', foe.soak], def.barbs && ['barbs', def.barbs], foe.faded && ['faded', '']].filter(Boolean)
    const will = falls && !hit ? 'sinks first' : plan.hit ? (hit?.damage ? `${hit.damage} to hull` : 'all blocked') : ''
    return `<button type="button" class="foe ${foe.id}${def.boss ? ' boss' : ''}${foe.faded ? ' faded' : ''}${at.foe === foe.key ? ' aim' : ''}${at.card && at.aiming ? ' target' : ''}" ${key} data-do="foe" data-foe="${foe.key}"
      aria-label="${def.name}. Health ${foe.hp} of ${foe.max}. ${foe.guard ? `Guard ${foe.guard}. ` : ''}Next: ${plan.long} ${will}">
      <span class="intent${plan.hit ? ' angry' : ''}"><b>${plan.hit ? icon('hit') + plan.hit + ' ' : ''}${plan.more.map(icon).join('')}</b>${will ? `<small>${will} </small>` : `<small>${plan.name} </small>`}</span>
      <span class="body"><img src="./art/${def.art}.webp" alt="" draggable="false"></span>
      <span class="meta"><span class="states">${states.map(([k, n]) => `<i>${icon(k)}${n}</i>`).join('')}</span>
      <span class="health"><i style="width:${foe.hp / foe.max * 100}%"></i>${left ? `<i class="ghost" style="width:${left.lost / foe.max * 100}%;left:${left.hp / foe.max * 100}%"></i>` : ''}<b>${left ? (left.sinks ? 'sinks' : `${foe.hp} to ${left.hp}`) : `${foe.hp}/${foe.max}`}</b></span>
      <span class="who">${def.name} </span></span></button>`
  }).join('')
}

export function shipHtml(s, cast, seen) {
  const { f } = s, lost = Math.min(s.hull, cast.lost), gain = seen?.guard ?? 0
  const chips = [chip('guard', f.guard + (gain > 0 ? `<em>+${gain}</em>` : ''), 'Guard', f.guard ? 'lit' : '')]
  if (f.powder) chips.push(chip('powder', f.powder)); if (f.charge) chips.push(chip('charge', f.charge)); if (f.barbs) chips.push(chip('barbs', f.barbs))
  if (furyOf(s)) chips.push(chip('fury', furyOf(s))); if (f.crack) chips.push(chip('crack', f.crack, 'You are Cracked', 'bad')); if (f.soak) chips.push(chip('soak', f.soak, 'You are Soaked', 'bad'))
  const powers = Object.keys(f.powers).length
  if (powers) chips.push(chip('power', powers, 'Lasting cards at work'))
  if (has(s, 'drum')) chips.push(`<button type="button" class="chip" data-key="drum" data-do="relic-info" data-id="drum" aria-label="War Drum, attack ${f.attacks % 5} of 5"><img src="./art/rdrum.webp" alt="">${f.attacks % 5}</button>`)
  return `<div class="hull" role="img" aria-label="Hull ${s.hull} of ${s.max}"><i style="width:${s.hull / s.max * 100}%"></i>${lost ? `<i class="ghost" style="width:${lost / s.max * 100}%;left:${(s.hull - lost) / s.max * 100}%"></i>` : ''}<b>Hull ${s.hull}/${s.max}</b></div><div class="chips">${chips.join('')}</div>`
}

// Cards never overlap. One row if they stay readable, otherwise two.
export function fit(n, width, height) {
  const gap = 6, tries = [1, 2].map(rows => {
    const cols = Math.ceil(n / rows) || 1, w = Math.min(200, (width - gap * (cols - 1)) / cols), h = Math.min((height - gap * (rows - 1)) / rows, w * 1.7)
    return { cols, w: Math.floor(w), h: Math.floor(h), score: Math.min(w, h / 1.15) }
  })
  return tries[1].score > tries[0].score ? tries[1] : tries[0]
}
export function handHtml(s, at) {
  return s.f.piles.hand.map((id, i) => {
    const c = cardById(s, id), off = blockedBy(s, id)
    return cardHtml(c, { s, foe: at.card === id && at.foe ? foeByKey(s.f, at.foe) : undefined, off, cls: at.card === id && at.held ? 'held' : '', attrs: `data-key="${id}" data-do="card" data-id="${id}" data-slot="${i + 1}"` })
  }).join('')
}
export function footHtml(s, cast, sure) {
  const { piles } = s.f
  return `<p class="energy" aria-label="${piles.energy} energy left"><b>${piles.energy} </b><small>energy</small></p>
    <button type="button" data-do="pile" data-pile="draw">${piles.draw.length} <small>Draw pile</small></button>
    <button type="button" data-do="pile" data-pile="discard">${piles.discard.length} <small>Discard</small></button>
    <button type="button" data-do="end" class="end${sure ? ' sure' : ''}">${sure ? 'End anyway' : 'End turn'} <small>${cast.sinks ? 'you would sink' : cast.bottle ? 'your bottle breaks' : cast.wins ? 'you win' : cast.lost ? `you lose ${cast.lost} hull` : 'no damage'}</small></button>`
}
