// What the pack and the shops show, as lists for the item screens of the SDK, and what each choice there asks of the rules.
import { rpgui } from './sdk.js'
import { CLASSES, LEVELS, SHOPS, SKILLS, SQUAD, TALENTS } from './data.js'
import { choices, learner, levelOf, maxHp, newHero, tree, unit } from './fight.js'
import { cannotBuy, priceOf } from './rules.js'

const icon = rpgui.iconAt('./art/icons/')
const PICTURE = { potion: 'red-potion', flask: 'fire-flask', arms: 'sword', mail: 'chainmail', boots: 'boots', bed: 'bread', knight: 'shield', archer: 'bow', healer: 'lantern', scout: 'dagger' }
const WORN = { arms: ['Blades', 'smithy'], mail: ['Mail', 'smithy'], boots: ['Boots', 'market'] }
const coins = n => n + (n === 1 ? ' coin' : ' coins')
const stockOf = (shop, id) => SHOPS[shop].stock[id]

/** What the company wears belongs to everybody, so every hero shows the same three places. */
const worn = run => Object.entries(WORN).map(([id, [name, shop]]) => {
  const { name: full, note, most } = stockOf(shop, id)
  return { id, name, icon: icon(PICTURE[id]), thing: run[id] ? { id, name: full, icon: icon(PICTURE[id]), count: run[id], text: `${most > 1 ? `Level ${run[id]} of ${most}. ` : ''}${note}. The whole company has it.` } : undefined }
})
const level = (run, id) => run[id] ? `${run[id]} of ${stockOf(WORN[id][1], id).most}` : 'none'
const numbers = (run, h, hp) => { const u = newHero(run, h, 0); return { Health: hp, Move: u.move, Damage: u.damage + run.arms, Reach: u.reach } }

/** The hero of the pack, with what they have now. In a fight that is what the fight says. */
function hero(run, who, art) {
  const h = run.heroes.find(h => h.id === who), hp = run.fight ? unit(run, who)?.hp ?? h.hp : h.hp
  return { id: 'hero', type: 'hero', name: `${h.name}, ${who === 'h1' ? 'captain and ' : ''}${CLASSES[h.kind].name.toLowerCase()}`, art, places: worn(run),
    stats: { Level: levelOf(h) + 1, XP: levelOf(h) < LEVELS.length ? `${h.xp} of ${LEVELS[levelOf(h)]}` : 'all learned', ...numbers(run, h, `${Math.max(0, hp)} of ${maxHp(run, h)}`), Blades: level(run, 'arms'), Mail: level(run, 'mail') } }
}
/** What the hero can learn. Those that can be had now come first, then what they know, then what is still far off. */
function talents(run, who) {
  const h = run.heroes.find(h => h.id === who), now = run.fight ? [] : choices(h), left = tree.points(learner(h)), state = id => now.includes(id) ? 0 : h.talents.includes(id) ? 1 : 2
  const things = Object.keys(TALENTS).filter(id => TALENTS[id].owner === h.kind).sort((a, b) => state(a) - state(b)).map(id => {
    const t = TALENTS[id], at = state(id)
    return { id, name: t.name, icon: icon(t.icon), text: t.text, price: at === 1 ? 'Learned' : at === 0 ? 'New' : levelOf(h) < t.minLevel ? `Level ${t.minLevel + 1}` : 'No point left', ...at === 0 ? { uses: [{ id: 'learn', label: 'Learn' }] } : { why: at === 1 ? 'Learned' : 'Not yet' } }
  })
  return { id: 'talents', type: 'catalog', name: 'Talents', note: left ? `${left} to choose` : levelOf(h) < LEVELS.length ? `Next at ${LEVELS[levelOf(h)]} XP` : '', things }
}
/** The one who is looked at before being hired. */
const novice = (run, kind) => ({ kind, hp: 1, xp: Math.min(...run.heroes.map(h => h.xp)), talents: [] })
const recruit = (run, kind, art) => ({ id: 'hero', type: 'hero', name: CLASSES[kind].name, art, places: [], stats: { Level: levelOf(novice(run, kind)) + 1, ...numbers(run, novice(run, kind), maxHp(run, novice(run, kind))), Skills: CLASSES[kind].skills.map(s => SKILLS[s].name).join(', ') } })

function bag(run, who) {
  const h = run.heroes.find(h => h.id === who), drink = !run.fight && who && h.hp < maxHp(run, h)
  const things = ['potion', 'flask'].filter(id => run[id] > 0).map(id => ({ id, name: stockOf('market', id).name, icon: icon(PICTURE[id]), count: run[id], text: stockOf('market', id).note + '.', ...id === 'potion' && drink && { uses: [{ id: 'drink', label: 'Drink' }] } }))
  return { id: 'bag', type: 'grid', name: 'Bag', size: 8, things }
}
/** The smith and the inn have a list with somebody beside it. The grocer has a counter. */
function shelf(run, shop, face) {
  const counter = shop === 'market'
  const things = Object.entries(SHOPS[shop].stock).map(([id, item]) => {
    const price = priceOf(run, item, id), why = cannotBuy(run, shop, id) || undefined
    return { id, name: item.name, icon: icon(PICTURE[id]), why, price: counter ? price : price ? coins(price) : 'Odo pays',
      text: item.note.replace(/\.?$/, '.') + (WORN[id] && item.most > 1 ? ` Level ${run[id]} of ${item.most} now.` : counter && run[id] !== undefined && !WORN[id] ? ` You have ${run[id]} of ${item.most}.` : '') }
  })
  return counter ? { id: 'shop', type: 'grid', name: 'On the counter', face, things } : { id: 'shop', type: 'catalog', name: shop === 'inn' ? 'Looking for work' : 'For sale', things }
}
/** One screen: `what` is `pack`, or the shop somebody keeps. `who` is the hero of the pack, `look` the class looked at in the inn. */
export function goodsView(run, { what, who, look, says, rise }, art, face) {
  const money = coins(run.coins)
  if (what === 'pack') {
    const h = run.heroes.find(h => h.id === who), kind = CLASSES[h.kind]
    const about = run.fight ? 'In a fight the pack only shows. Use potions with the fight buttons.' : `${kind.text} Foes beaten: ${h.kills}.${run.heroes.length < SQUAD ? ' The inn has people for hire.' : ''}`
    const learns = rise && run.heroes.filter(h => choices(h).length)
    return { title: 'Your squad', money, says: learns ? learns.length ? `Level up! Choose a talent for ${learns.map(h => h.name).join(', ')}.` : 'Everybody has chosen. On you go.' : about, tabs: run.heroes.length > 1 ? run.heroes.map(h => ({ id: h.id, name: h.name, on: h.id === who })) : undefined, panes: [hero(run, who, art), talents(run, who), ...rise ? [] : [bag(run, who)]] }
  }
  const beside = what === 'inn' ? recruit(run, look, art) : what === 'smithy' ? hero(run, 'h1', art) : bag(run)
  return { title: SHOPS[what].title, money, says, panes: [shelf(run, what, face), beside] }
}
/** The words on the button that pays. */
export function buyLabel(run, shop, id) {
  const item = stockOf(shop, id), price = priceOf(run, item, id)
  return (item.hire ? 'Hire' : 'Buy') + (price ? ` for ${coins(price)}` : ', Odo pays')
}

/** The command a wish stands for, as [type, args], or a string that says why it cannot be done. */
export function commandFor(run, { what, who }, { thing, from, to, place, do: act }) {
  if (run.fight) return 'Not in a fight'
  if (from === 'talents') {
    const h = run.heroes.find(h => h.id === who)
    return act !== 'learn' ? 'It stays with the hero' : choices(h).includes(thing) ? ['learn', { id: who, talent: thing }] : 'Not yet'
  }
  if (to === 'talents') return 'That is not something to learn'
  if (from === 'shop') return place ? 'Buy it first' : cannotBuy(run, what, thing) || ['buy', { shop: what, id: thing }]
  if (to === 'shop') return 'Nobody buys here'
  if (act === 'drink' || thing === 'potion' && to === 'hero' && !place) {
    const h = run.heroes.find(h => h.id === who)
    return !run.potion ? 'None left' : h.hp >= maxHp(run, h) ? `${h.name} feels fine` : ['drink', { id: who }]
  }
  return from === 'hero' ? 'It stays with the company' : 'It stays in the bag'
}
