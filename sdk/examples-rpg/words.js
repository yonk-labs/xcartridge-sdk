// Numbers and rules turned into short text. All screens share it, so a skill reads the same everywhere.
import { rpgui } from './sdk.js'
import { CLASSES, ITEMS, KINDS, SKILLS, STATUSES } from './data.js'
import { PEOPLE, questOf } from './quests.js'
import { placeOf, thingOf } from './places.js'

export const STAT = { maxHp: 'health', attack: 'attack', power: 'power', defense: 'defense', speed: 'speed', maxFocus: 'focus', regen: 'focus a round' }
const signed = n => (n > 0 ? '+' : '') + n
export const list = (words, last = 'and') => words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + ' ' + last + ' ' + words.at(-1)
export const cap = text => text.charAt(0).toUpperCase() + text.slice(1)
export const things = items => Object.entries(items ?? {}).filter(([, n]) => n).map(([k, n]) => (n > 1 ? n + ' ' : '') + (ITEMS[k]?.name ?? k).toLowerCase())
export const itemName = i => ITEMS[i.key].name + (i.rank ? ' +' + i.rank : '')
export const givesText = gives => Object.entries(gives).map(([k, n]) => `${signed(n)} ${STAT[k]}`).join(', ')
/** What changes when somebody puts this on: green for better, red for worse. */
export const changes = (before, after) => rpgui.compareStats(before, after).map(c => `<span class="${c.delta > 0 ? 'good' : 'bad'}">${signed(c.delta)} ${STAT[c.stat]}</span>`).join(', ') || 'no change'
export const status = id => STATUSES.find(x => x.id === id)

const WHO = { foe: 'one foe', foes: 'every foe', ally: 'one friend', allies: 'the whole party', self: 'yourself', fallen: 'a fallen friend' }
/** A skill in words. With `stats` it adds up the numbers for that person. */
export function skillText(id, stats) {
  const d = SKILLS[id], bits = [], sum = (times, stat) => Math.round(times * stats[stat])
  if (d.damage) bits.push(`Hits ${WHO[d.target]} ${d.hits ? d.hits + ' times ' : ''}for ${sum(d.damage, d.stat ?? 'attack')} ${d.kind ? KINDS[d.kind] : ''} damage, less their defense`)
  if (d.heal) bits.push(`Heals ${WHO[d.target]} for ${sum(d.heal, 'power')}`)
  if (d.ward) bits.push(`A ward on ${WHO[d.target]} soaks ${sum(d.ward, 'power')} damage`)
  if (d.raise) bits.push(`Gets a fallen friend up with ${d.raise * 100}% health`)
  if (d.stagger) bits.push(`${d.stagger} extra stagger`)
  for (const x of d.status ?? []) { const def = status(x.id), n = x.stacks ?? 1; bits.push(`${def.name} ${def.tick ? '× ' + n : n > 1 ? `for ${n} turns` : 'for a turn'}${x.self || d.target === 'self' ? ' (you)' : ''}: ${def.text.charAt(0).toLowerCase() + def.text.slice(1, -1)}`) }
  if (d.cleanse) bits.push('Takes away bad statuses')
  if (d.gain) bits.push(`Gives ${d.gain} focus back`)
  return bits.join('. ') + '.'
}
export const costText = id => { const { cost, cooldown } = SKILLS[id]; return [cost ? cost + ' focus' : 'Free', cooldown > 1 && `every ${cooldown} turns`].filter(Boolean).join(', ') }
export const modsText = mods => mods.map(m => m.op === 'mul' ? `${signed(Math.round((m.value - 1) * 100))}% ${STAT[m.stat]}` : `${signed(m.value)} ${STAT[m.stat]}`).join(', ')

/** Where a step is: "The Cold Forge" at "Root Cellars". */
export const placeName = path => placeOf(path.split('/')[0]).name
export const thingName = t => t.who && t.kind === 'person' ? PEOPLE[t.who].name : t.label
export const nameAt = path => thingName(thingOf(path))
/** What a rule still wants, in words. The story only asks for a few kinds of thing. */
export function wants(rule) {
  if (rule.metric?.startsWith('have:')) return `Needs ${ITEMS[rule.metric.slice(5)].name}`
  const quest = rule.flag?.startsWith('quest:') && questOf(rule.flag.split(':')[1])
  return quest ? `After "${quest.title}"` : 'Not yet'
}
export const forWhom = key => { const { weapon } = ITEMS[key]; return weapon ? Object.values(CLASSES).find(c => c.weapon === weapon).name : '' }
