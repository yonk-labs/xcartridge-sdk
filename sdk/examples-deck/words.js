// Turns the effect lists in data.js into short sentences with the real numbers of this moment.
import { CARDS, FOES, WORDS } from './data.js'
import { foeHit, guardOf, hitOf, living, moveOf, spec } from './fight.js'

const POWERS = {
  gunner: n => `Start each turn with ${n} more Powder.`,
  harp: n => `Start each turn with ${n} more Charge.`,
  eye: () => 'Your Charge no longer goes down.',
  watch: n => `Gain ${n} Guard when you end your turn.`,
  keep: () => 'Your Guard no longer goes away.',
  hands: n => `Every third card in a turn hits all foes for ${n}.`,
  cat: n => `Draw ${n} more ${n > 1 ? 'cards' : 'card'} each turn.`,
  bell: n => `${n} more energy each turn.`,
}
export const powerText = (id, n) => POWERS[id](n)

// A number that is not the printed one is marked, up or down.
const mark = (now, base) => now === base ? String(now) : `<b class="${now > base ? 'up' : 'down'}">${now}</b>`

// s and foe are optional: without a fight the card shows its printed numbers.
export function cardText(c, s, foe) {
  const card = spec(c), live = s?.f && !s.f.result ? s : null
  // With one foe left there is no doubt who gets hit.
  if (live && !foe) { const all = living(live.f); if (all.length === 1) foe = all[0] }
  const lines = card.do.map(op => {
    if (op.hit) {
      const whom = op.all ? ' to all foes' : '', n = live ? hitOf(live, c, op, foe) : op.hit
      if (op.per === 'guard') return `Deal your Guard as damage${live ? ` (${mark(n, live.f.guard)})` : ''}.`
      if (op.per === 'charge') return `Deal ${op.hit} for each Charge${live ? ` (${mark(n, op.hit * live.f.charge)})` : ''}.`
      return `Deal ${mark(n, op.hit)}${op.times ? ` ${op.times} times` : ''}${whom}.`
    }
    if (op.guard) return op.per ? `${op.guard} Guard per card played this turn${live ? ` (${mark(guardOf(live, op), op.guard * (live.f.played + 1))})` : ', this one too'}.` : `${mark(live ? guardOf(live, op) : op.guard, op.guard)} Guard.`
    if (op.powder) return `${op.powder} Powder.`
    if (op.charge) return `${op.charge} Charge.`
    if (op.barbs) return `${op.barbs} Barbs.`
    if (op.fury) return `${op.fury} Fury.`
    if (op.crack) return `${op.crack} Cracked${op.all ? ' to all foes' : ''}.`
    if (op.soak) return `${op.soak} Soaked.`
    if (op.draw) return `Draw ${op.draw}.`
    if (op.energy) return `${op.energy} energy.`
    if (op.heal) return `Repair ${op.heal} hull.`
    if (op.coins) return `${op.coins} coins.`
    if (op.next) return `Next turn: ${op.n} more ${op.next === 'draw' ? (op.n > 1 ? 'cards' : 'card') : 'energy'}.`
    if (op.redraw) return `Drop your hand. Draw as many, plus ${op.redraw}.`
    if (op.clear) return 'Clears hazards in hand.'
    return powerText(op.power, op.n)
  })
  if (c.card === 'leak') lines.push('In your hand at the end of a turn: lose 2 hull.')
  if (c.card === 'weed') lines.push('Does nothing.')
  if (c.card === 'grip') lines.push('While in your hand, your cards give 2 less Guard.')
  if (c.card === 'mast') lines.push('Cannot be played.')
  if (card.cannon) lines.unshift('Cannon.')
  if (card.kind === 'power') lines.unshift('Lasting.')
  if (card.once) lines.push('Once.')
  return lines.join(' ')
}
export const plain = html => html.replace(/<[^>]+>/g, '')
// The explained words a card uses.
export function wordsIn(c) {
  const text = plain(cardText(c)), list = Object.keys(WORDS).filter(k => new RegExp('\\b' + WORDS[k][0] + '\\b').test(text))
  return CARDS[c.card].kind === 'hazard' ? ['hazard', ...list] : list
}

// What a foe is about to do. short goes over its head, long into the info box.
export function intent(s, foe) {
  const move = moveOf(foe), n = foeHit(s, foe), bits = [], more = []
  if (move.hit) bits.push(`hits for ${n}${move.times ? `, ${move.times} times` : ''}`)
  if (move.steal) bits.push(`steals ${move.steal} coins if your hull is hit`)
  if (move.guard) { bits.push(`gains ${move.guard} Guard`); more.push('guard') }
  if (move.fury) { bits.push(`gains ${move.fury} Fury`); more.push('fury') }
  if (move.heal) { bits.push(`heals ${move.heal}`); more.push('heal') }
  if (move.crack) { bits.push(`gives you ${move.crack} Cracked`); more.push('crack') }
  if (move.soak) { bits.push(`gives you ${move.soak} Soaked`); more.push('soak') }
  if (move.hazard) { bits.push(`puts ${move.count} ${CARDS[move.hazard].name} in your discard pile`); more.push('hazard') }
  if (move.call) { bits.push(`calls ${move.count} ${FOES[move.call].name}`); more.push('call') }
  return { name: move.name, hit: move.hit ? `${n}${move.times ? ' x ' + move.times : ''}` : '', more, long: `${move.name}: ${bits.join(', ')}.` }
}
