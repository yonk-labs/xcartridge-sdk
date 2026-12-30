// The bag, the chest, the shops, the forge and the cauldron as lists for the item screens of the SDK, and what a choice there asks of the rules.
import { rpgui } from './sdk.js'
import { BAG, CLASSES, FRIENDS, ITEMS, SHOPS, SLOTS } from './data.js'
import { PEOPLE } from './quests.js'
import { campaign, canWear, classOf, count, facts, forgeLit, gives, health, itemOf, lacks, levelOf, nameOf, recipes, sheet as numbers, stations, stoneIn, worn } from './rules.js'
import { cap, forWhom, itemName, list, STAT, things } from './words.js'
import { cellOf, still } from './art.js'

const STORY = { key: 'the store room key', clapper: 'the iron clapper', ring: 'Hesk\'s ring', ladle: 'the good ladle', letters: 'a bundle of letters' }
const EMPTY = { weapon: 0, body: 5, limbs: 22, charm: 20 }
const icon = key => cellOf(['items', ITEMS[key].art]), coins = n => n + (n === 1 ? ' coin' : ' coins')
const told = stats => Object.fromEntries(Object.entries(stats).map(([k, n]) => [cap(STAT[k]), n]))
const artOf = (s, id) => ['cast', id === 'hero' ? CLASSES[s.cls].art : FRIENDS[id].art]

function about(s, i) {
  const d = ITEMS[i.key], stone = stoneIn(s, i), gear = ['weapon', 'gear'].includes(d.type)
  const text = gear ? [d.kind && `Strikes with ${d.kind}.`, stone && `Holds a ${ITEMS[stone.key].name.toLowerCase()}.`, d.weapon && `For a ${forWhom(i.key)}.`].filter(Boolean).join(' ') : d.text ?? d.found
  return { id: i.id, name: itemName(i), icon: icon(i.key), text, count: i.count, rarity: gear ? rpgui.RARITY[d.tier] : undefined, stats: gear ? told(gives(i)) : undefined }
}
// A stone inside a weapon is part of it and has no place of its own.
const loose = (s, place) => s.bag.items.filter(i => i.place === place && !i.slot && !s.bag.items.some(w => w.parts.includes(i.id)))
const ORDER = ['weapon', 'gear', 'stone', 'goods', 'material', 'keepsake']
const grid = (s, place, id, name, note, more = () => ({})) => ({
  id, type: 'grid', name, note, size: 20,
  things: loose(s, place).sort((a, b) => ORDER.indexOf(ITEMS[a.key].type) - ORDER.indexOf(ITEMS[b.key].type)).map(i => ({ ...about(s, i), ...more(i) })),
})
function hero(s, who) {
  const { stats, kind } = numbers(s, who), { hp, max } = health(s, who)
  return {
    id: 'hero', type: 'hero', name: `${nameOf(who)}, ${CLASSES[classOf(s, who)].name}, level ${levelOf(s)}`, art: still(artOf(s, who)),
    stats: { Health: `${hp} of ${max}`, ...told(Object.fromEntries(['attack', 'power', 'defense', 'speed', 'maxFocus'].map(k => [k, stats[k]]))), Strikes: 'with ' + kind },
    places: Object.entries(SLOTS).map(([id, name]) => { const i = worn(s, who, id); return { id, name, icon: cellOf(['items', id === 'weapon' ? ITEMS[CLASSES[classOf(s, who)].weapon + '-worn'].art : EMPTY[id]]), thing: i && about(s, i) } }),
  }
}
/** What can be used from the bag on the spot. */
const uses = (s, who) => i => {
  const weapon = worn(s, who, 'weapon')
  if (i.key === 'bread') return { uses: s.party.some(p => p.share < 1) ? [{ id: 'eat', label: 'Eat' }] : [] }
  return ITEMS[i.key].type === 'stone' && weapon && ITEMS[weapon.key].sockets.length ? { uses: [{ id: 'fit', label: `Fit in the ${ITEMS[weapon.key].name.toLowerCase()}` }] } : {}
}
const needs = (s, key) => lacks(s, key).map(x => ({ name: ITEMS[x.key].name, icon: icon(x.key), have: x.have, need: x.need }))
const GROUPS = { weapon: 'Weapons', gear: 'Clothes', stone: 'Stones', goods: 'To use up', keepsake: 'To use up' }

function forge(s) {
  const at = stations(s), held = s.party.map(p => CLASSES[classOf(s, p.id)].weapon), learned = facts(s).flags
  // Older weapons and clothes than anybody still wears are left out, so the list stays short.
  const outgrown = d => ['weapon', 'body'].includes(d.slot) && s.party.filter(p => !d.weapon || CLASSES[classOf(s, p.id)].weapon === d.weapon).every(p => (ITEMS[worn(s, p.id, d.slot)?.key]?.tier ?? 0) > d.tier)
  const make = recipes(s).filter(({ key, known }) => { const d = ITEMS[key]; return d.make !== 'pot' && (!d.weapon || held.includes(d.weapon)) && !outgrown(d) && (known || d.from) }).map(({ key, known }) => {
    const d = ITEMS[key], short = lacks(s, key).filter(x => x.have < x.need), i = { key, id: key, rank: 0, parts: [] }
    return { ...about(s, i), id: key, count: undefined, kind: GROUPS[d.type], needs: needs(s, key), why: !known ? d.from : !at.includes(d.make) ? 'Needs a burning forge' : short.length ? `${ITEMS[short[0].key].name}: ${ITEMS[short[0].key].found}` : undefined }
  })
  const mine = s.bag.items.filter(i => i.place === 'bag')
  const better = mine.filter(i => ITEMS[i.key].upgrades?.length > i.rank).map(i => ({
    ...about(s, i), id: 'better' + i.id, kind: 'Improve', stats: undefined, text: `+2 ${i.slot?.endsWith('weapon') || ITEMS[i.key].type === 'weapon' ? STAT[Object.keys(ITEMS[i.key].gives)[0]] : 'defense'}${i.slot ? `. ${nameOf(i.slot.split(':')[0])} ${i.slot.startsWith('hero') ? 'wear' : 'wears'} it` : ''}.`,
    needs: [{ name: 'Coins', have: s.bag.cash, need: ITEMS[i.key].upgrades[i.rank] }], why: !forgeLit(s) ? 'Needs a burning forge' : undefined,
  }))
  const apart = loose(s, 'bag').filter(i => ITEMS[i.key].salvage).map(i => { const flag = ITEMS[i.key].needs?.flag; return { ...about(s, i), id: 'apart' + i.id, kind: 'Take apart', stats: undefined, needs: [], text: `Gives ${list(things(ITEMS[i.key].salvage))}${flag?.startsWith('learned:') && !learned.includes(flag) ? ', and you learn to make one' : ''}.` } })
  return { id: 'book', type: 'recipes', name: 'Workbench', recipes: [...make, ...better, ...apart] }
}
/** The cauldron finds out by trying: the parts of a recipe, in any order. */
const BREWS = Object.keys(ITEMS).filter(k => ITEMS[k].make === 'pot'), parts = key => Object.entries(ITEMS[key].recipe).flatMap(([k, n]) => Array(n).fill(k)).sort().join()
const brewOf = keys => BREWS.find(key => parts(key) === [...keys].sort().join())
const pot = s => ({ id: 'bench', type: 'bench', name: 'In the pot', places: 3, from: 'bag', verb: 'Brew', mix: all => { const key = brewOf(all.map(t => itemOf(s, t.id)?.key)); return key ? { id: key, name: ITEMS[key].name, icon: icon(key) } : null } })

/** One sheet: `bag`, `chest`, `shop` or `craft`. */
export function goodsView(s, { name, who, shop }) {
  const money = coins(s.bag.cash), full = `${s.bag.items.filter(i => i.place === 'bag' && !i.slot).length} of ${BAG.capacity}`
  const tabs = s.party.length > 1 ? s.party.map(p => ({ id: p.id, name: nameOf(p.id), on: p.id === who })) : undefined
  if (name === 'shop') return {
    title: `${PEOPLE[shop].name}'s shop`, money,
    panes: [{ id: 'shop', type: 'grid', name: 'For sale', face: cellOf(PEOPLE[shop].art, true), things: SHOPS[shop].map(k => ({ id: k, name: ITEMS[k].name, icon: icon(k), text: `${ITEMS[k].text ?? 'For crafting.'} You have ${count(s, k, 'bag')}.`, price: ITEMS[k].buy, why: s.bag.cash < ITEMS[k].buy ? 'Not enough coins' : undefined })) },
      grid(s, 'bag', 'bag', 'Bag', full)],
  }
  if (name === 'craft') return stations(s).includes('pot') ? { title: 'Sedge\'s cauldron', money, says: 'Two herbs, and one thing more. Tallow makes it red. Ore makes it blue.', panes: [pot(s), grid(s, 'bag', 'bag', 'Bag', full)] }
    : { title: 'Maren\'s forge', money, says: forgeLit(s) ? undefined : 'The forge is cold. Maren can still beat simple things out of cold ore.', panes: [forge(s), grid(s, 'bag', 'bag', 'Bag', full)] }
  const story = [...Object.entries(facts(s).metrics).filter(([k, n]) => k.startsWith('item:') && n > 0).map(([k]) => STORY[k.slice(5)] ?? k.slice(5)), ...loose(s, 'bag').filter(i => ITEMS[i.key].type === 'keepsake').map(i => ITEMS[i.key].name)]
  if (name === 'chest') return { title: 'Chest at the inn', money, tabs, panes: [hero(s, who), grid(s, 'bag', 'bag', 'Bag', full, uses(s, who)), grid(s, 'vault', 'vault', 'Chest')] }
  return { title: 'Bag', money, tabs, says: story.length ? `Carried for the story: ${list(story)}.` : undefined, panes: [hero(s, who), grid(s, 'bag', 'bag', 'Bag', full, uses(s, who))] }
}

/** The command a wish stands for, as [type, args], or a string that says why not. */
export function commandFor(s, sheet, { thing, from, to, place, do: act, parts: put }) {
  const { who } = sheet, i = typeof thing === 'number' ? itemOf(s, thing) : null, check = (command, why) => campaign.legal(s, { type: command[0], args: command[1] }) ? command : why
  if (from === 'shop') return place || to === 'hero' ? 'Buy it first' : check(['buy', { key: thing }], s.bag.cash < ITEMS[thing].buy ? 'Not enough coins' : 'The bag is full')
  if (act === 'mix') { const key = brewOf(put.map(id => itemOf(s, id)?.key)); return key ? check(['craft', { key }], 'The bag is full') : 'It hisses and does nothing. You fish the parts out again.' }
  if (act === 'craft') {
    const id = Number(String(thing).replace(/^(better|apart)/, ''))
    return String(thing).startsWith('better') ? check(['upgrade', { id }], 'Not enough coins') : String(thing).startsWith('apart') ? check(['salvage', { id }], 'Not here') : check(['craft', { key: thing }], 'Something is missing')
  }
  if (!i) return 'Nothing to do with it here'
  if (act === 'eat') return check(['eat', {}], 'Everybody is at full health')
  if (act === 'fit') return check(['fit', { id: worn(s, who, 'weapon')?.id, part: i.id }], 'It does not fit')
  if (to === 'hero') {
    const d = ITEMS[i.key]
    if (!place) return i.key === 'bread' ? check(['eat', {}], 'Everybody is at full health') : 'It goes nowhere there'
    if (d.type === 'stone' && place === 'weapon') return check(['fit', { id: worn(s, who, 'weapon')?.id, part: i.id }], 'This weapon has no place for a stone')
    if (d.slot !== place) return 'It does not go there'
    return !canWear(s, who, i) ? `Only a ${forWhom(i.key)} can use it` : i.place !== 'bag' ? 'Take it out first' : check(['equip', { id: i.id, who }], 'It cannot be worn now')
  }
  if (from === 'hero') return to !== 'bag' ? 'Take it off first' : i.slot?.endsWith('weapon') ? 'Nobody walks the Road without one' : check(['unequip', { id: i.id }], 'The bag is full')
  if (to === 'shop') return check(['sell', { id: i.id }], 'Nobody wants to buy that')
  if (to === 'vault') return check(['store', { id: i.id }], 'It stays with you')
  return check(['withdraw', { id: i.id }], 'The bag is full')
}
