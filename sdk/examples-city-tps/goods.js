// What the pack, the locker and the shops show, as lists for the item screens of the SDK, and what each choice there asks of the rules.
import { rpgui } from './sdk.js'
import { GUN_LIST, LOCKER, MEDKIT, PLAYER, SHOPS, VEST } from './data.js'
import { cannotBuy, fits, priceOf, worldOf } from './rules.js'

const icon = rpgui.iconAt('./art/icons/')
const PICTURE = { nailer: 'nails', pump: 'pump-shotgun', smg: 'submachine-gun', canister: 'gas-can', medkit: 'first-aid', shell: 'shells', shells: 'shells', round: 'pistol-rounds', rounds: 'pistol-rounds', vest: 'work-vest', shoes: 'high-tops', quick: 'gloves', work: 'toolbox', meal: 'coffee-pie' }
const STORES = {
  medkit: ['First aid kit', `${MEDKIT} health, any time.`], shell: ['Shells', 'For the shotgun.'], round: ['Rounds', 'For the submachine gun.'], canister: ['Gas cans', 'Throw one, then get back.'],
}
const WORDS = { nailer: 'Nine nails, and it never runs out.', pump: 'Four in the tube. Best up close.', smg: 'Very fast. It eats rounds.', canister: 'Throw one, then get back.' }

/** What a gun does right now, with the tune-ups in it. */
const numbers = (run, id) => { const g = worldOf(run).guns[id]; return { Damage: Math.round(g.damage * (g.pellets ?? 1)), Shots: g.clip ?? 1, Reach: g.range } }
const gun = (run, id) => ({ id, name: worldOf(run).guns[id].name, icon: icon(PICTURE[id]), text: WORDS[id], stats: numbers(run, id) })
const store = (id, count) => ({ id, name: STORES[id][0], icon: icon(PICTURE[id]), text: STORES[id][1], count, ...id === 'medkit' && { uses: [{ id: 'heal', label: 'Use' }] } })

function hero(run, art) {
  const p = run.fps.player
  const worn = (id, place, on, name, text, count) => ({ id: place, name: id, icon: icon(PICTURE[name]), thing: on ? { id: name, name: SHOPS[name === 'quick' || name === 'work' ? 'Arcade' : 'Mall'].stock[name].name, icon: icon(PICTURE[name]), text, count } : undefined })
  return {
    id: 'hero', type: 'hero', name: 'Ray', art,
    stats: { Health: `${Math.ceil(p.hp)} of ${worldOf(run).player.hp}` },
    places: [
      { id: 'hand', name: 'In hand', thing: p.gun === 'canister' ? { ...gun(run, 'canister'), count: p.ammo.canister ?? 0 } : gun(run, p.gun) },
      worn('Vest', 'body', run.vest, 'vest', `${VEST} more health, for good.`),
      worn('Shoes', 'feet', run.shoes, 'shoes', 'You can roll again much sooner.'),
      worn('Hands', 'hands', run.quick, 'quick', 'Every gun reloads twice as fast.'),
      worn('Tune-up', 'work', run.work, 'work', `Every gun hits ${run.work * 8}% harder.`, run.work),
    ],
  }
}
function pack(run) {
  const p = run.fps.player, spare = GUN_LIST.filter(id => id !== 'canister' && id !== p.gun && p.guns.includes(id)).map(id => gun(run, id))
  const kept = Object.keys(STORES).filter(id => p.ammo[id] > 0 && !(id === 'canister' && p.gun === 'canister')).map(id => ({ ...store(id, p.ammo[id]), text: `${STORES[id][1]} You can carry ${PLAYER.most[id]}.` }))
  return { id: 'bag', type: 'grid', name: 'Pack', size: 10, things: [...spare, ...kept] }
}
const locker = run => ({ id: 'vault', type: 'grid', name: 'Locker', note: 'Stays at Dana\'s', size: 10, things: Object.keys(STORES).filter(id => run.locker[id] > 0).map(id => ({ ...store(id, run.locker[id]), uses: undefined })) })
/** The mall has a list with two tabs, the arcade a short one, and the coffee shop sets its one dish out. */
function shelf(run, shop) {
  const things = Object.entries(SHOPS[shop].stock).map(([id, item]) => ({
    id, name: item.name, text: item.note + '.', icon: icon(PICTURE[id]), price: '$' + priceOf(run, item, id), why: cannotBuy(run, shop, id) || undefined,
    ...item.gun && { stats: numbers(run, item.gun) }, ...shop === 'Mall' && { kind: item.store && !item.once ? 'Supplies' : 'Gear' },
  }))
  return { id: 'shop', type: shop === 'Coffee Shop' ? 'rack' : 'catalog', name: 'For sale', things }
}
/** One screen: `what` is `pack`, `locker`, or the shop somebody keeps. */
export function goodsView(run, what, art, says) {
  const money = '$' + (run.fps.player.ammo.cash ?? 0)
  if (what === 'pack') return { title: 'Your pack', money, panes: [hero(run, art), pack(run)] }
  if (what === 'locker') return { title: 'Your locker', money, panes: [hero(run, art), pack(run), locker(run)] }
  return { title: SHOPS[what].title, money, says, panes: [shelf(run, what), hero(run, art)] }
}

/** The command a wish stands for, as [type, args], or a string that says why it cannot be done. */
export function commandFor(run, what, { thing, from, to, place, do: act }) {
  const p = run.fps.player
  if (from === 'shop') return place ? 'Buy it first' : cannotBuy(run, what, thing) || ['buy', { shop: what, id: thing }]
  if (to === 'shop') return 'Nobody buys here'
  if (act === 'heal' || thing === 'medkit' && to === 'hero' && !place) return from !== 'bag' ? 'Take it first' : p.hp >= worldOf(run).player.hp ? 'You feel fine' : ['heal', {}]
  if (to === 'hero') return place === 'hand' && from === 'bag' && p.guns.includes(thing) ? ['hold', { gun: thing }] : place === 'hand' ? 'That is no weapon' : 'It does not go there'
  if (from === 'hero') return 'It stays with you'
  if (!Object.hasOwn(LOCKER, thing)) return 'Keep your guns on you'
  return fits(run, thing, from === 'vault') ? ['stow', { id: thing, back: from === 'vault' }] : from === 'vault' ? 'You cannot carry more' : 'The locker is full'
}
