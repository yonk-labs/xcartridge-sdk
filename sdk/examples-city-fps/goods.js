// What the pack, the locker and the shops show, as lists for the item screens of the SDK, and what each choice there asks of the rules.
import { rpgui } from './sdk.js'
import { GUN_LIST, LOCKER, PLAYER, SHOPS, TONIC, VEST } from './data.js'
import { cannotBuy, fits, priceOf, worldOf } from './rules.js'

const icon = rpgui.iconAt('./art/icons/')
const PICTURE = { revolver: 'revolver', shotgun: 'shotgun', rifle: 'lever-rifle', dynamite: 'dynamite', tonic: 'tonic', shell: 'shells', shells: 'shells', round: 'rifle-rounds', rounds: 'rifle-rounds', vest: 'padded-vest', quick: 'speed-loader', work: 'toolbox', meal: 'beans' }
const STORES = {
  tonic: ['Tonic', `${TONIC} health, any time.`], shell: ['Shells', 'For the shotgun.'], round: ['Rifle rounds', 'For the rifle.'], dynamite: ['Dynamite', 'Throw it, then get back.'],
}
const WORDS = { revolver: 'Six shots, and it never runs dry for long.', shotgun: 'Two barrels. Best up close.', rifle: 'Hits hard from far away.', dynamite: 'Throw it, then get back.' }

/** What a gun does right now, with the gunsmith's work in it. */
const numbers = (run, id) => { const g = worldOf(run).guns[id]; return { Damage: Math.round(g.damage * (g.pellets ?? 1)), Shots: g.clip ?? 1, Reach: g.range } }
const gun = (run, id) => ({ id, name: worldOf(run).guns[id].name, icon: icon(PICTURE[id]), text: WORDS[id], stats: numbers(run, id) })
const store = (id, count) => ({ id, name: STORES[id][0], icon: icon(PICTURE[id]), text: STORES[id][1], count, ...id === 'tonic' && { uses: [{ id: 'drink', label: 'Drink' }] } })

function hero(run, art) {
  const p = run.fps.player
  return {
    id: 'hero', type: 'hero', name: 'The sheriff', art,
    stats: { Health: `${Math.ceil(p.hp)} of ${worldOf(run).player.hp}` },
    places: [
      { id: 'hand', name: 'In hand', thing: p.gun === 'dynamite' ? { ...gun(run, 'dynamite'), count: p.ammo.dynamite ?? 0 } : gun(run, p.gun) },
      { id: 'body', name: 'Vest', icon: icon('padded-vest'), thing: run.vest && { id: 'vest', name: 'Padded vest', icon: icon('padded-vest'), text: `${VEST} more health, for good.` } || undefined },
      { id: 'belt', name: 'Belt', icon: icon('speed-loader'), thing: run.quick && { id: 'quick', name: 'Speed loader', icon: icon('speed-loader'), text: 'Every gun reloads twice as fast.' } || undefined },
      { id: 'work', name: 'Gun work', icon: icon('toolbox'), thing: run.work && { id: 'work', name: 'Gunsmith work', count: run.work, icon: icon('toolbox'), text: `Every gun hits ${run.work * 8}% harder.` } || undefined },
    ],
  }
}
function pack(run) {
  const p = run.fps.player, spare = GUN_LIST.filter(id => id !== 'dynamite' && id !== p.gun && p.guns.includes(id)).map(id => gun(run, id))
  const kept = Object.keys(STORES).filter(id => p.ammo[id] > 0 && !(id === 'dynamite' && p.gun === 'dynamite')).map(id => ({ ...store(id, p.ammo[id]), text: `${STORES[id][1]} You can carry ${PLAYER.most[id]}.` }))
  return { id: 'bag', type: 'grid', name: 'Pack', size: 12, things: [...spare, ...kept] }
}
const locker = run => ({ id: 'vault', type: 'grid', name: 'Locker', note: 'It stays at the office', size: 12, things: Object.keys(STORES).filter(id => run.locker[id] > 0).map(id => ({ ...store(id, run.locker[id]), uses: undefined })) })
/** The smith shows guns and gear with the sheriff beside them. The other two have a counter. */
function shelf(run, shop) {
  const things = Object.entries(SHOPS[shop].stock).map(([id, item]) => ({
    id, name: item.name, text: item.note + '.', icon: icon(PICTURE[id]), price: '$' + priceOf(run, item, id), why: cannotBuy(run, shop, id) || undefined,
    ...item.gun && item.once && { stats: numbers(run, item.gun), kind: 'Guns' }, ...!item.gun && { kind: 'Gear' },
  }))
  return shop === 'Blacksmith' ? { id: 'shop', type: 'catalog', name: 'For sale', things } : { id: 'shop', type: 'grid', name: 'On the counter', things: things.map(({ kind, ...t }) => t) }
}
/** One screen: `what` is `pack`, `locker`, or the shop somebody keeps. */
export function goodsView(run, what, art, says) {
  const money = '$' + (run.fps.player.ammo.cash ?? 0)
  if (what === 'pack') return { title: 'Your pack', money, panes: [hero(run, art), pack(run)] }
  if (what === 'locker') return { title: 'Your locker', money, panes: [hero(run, art), pack(run), locker(run)] }
  return { title: SHOPS[what].title, money, says, panes: [shelf(run, what), what === 'Blacksmith' ? hero(run, art) : pack(run)] }
}

/** The command a wish stands for, as [type, args], or a string that says why it cannot be done. */
export function commandFor(run, what, { thing, from, to, place, do: act }) {
  const p = run.fps.player
  if (from === 'shop') return place ? 'Buy it first' : cannotBuy(run, what, thing) || ['buy', { shop: what, id: thing }]
  if (to === 'shop') return 'Nobody buys here'
  if (act === 'drink' || thing === 'tonic' && to === 'hero' && !place) return from !== 'bag' ? 'Take it first' : p.hp >= worldOf(run).player.hp ? 'You feel fine' : ['drink', {}]
  if (to === 'hero') return place === 'hand' && from === 'bag' && p.guns.includes(thing) ? ['hold', { gun: thing }] : place === 'hand' ? 'That is no gun' : 'It does not go there'
  if (from === 'hero') return 'It stays with you'
  if (!Object.hasOwn(LOCKER, thing)) return 'Keep your guns on you'
  return fits(run, thing, from === 'vault') ? ['stow', { id: thing, back: from === 'vault' }] : from === 'vault' ? 'You cannot carry more' : 'The locker is full'
}
