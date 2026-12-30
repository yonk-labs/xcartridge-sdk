// A page with every item screen and real rules behind it, for tools/sdk/items-browser.mjs. ?kind=pack|storage|counter|rack|catalog|recipes|bench&skin=wood|steel|ink
import * as ui from '../../sdk/rpg-ui/index.js'
import { emptyInventory, transact, transactBatch, type Rules } from '../../sdk/inventory/index.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadPeople, portrait } from '../../packages/people/src/people.js'
const icon = ui.iconAt('./icons/')
const D: Record<string, any> = {
  revolver: { name: 'Revolver', slots: ['gun', 'side'], sell: 18, buy: 30, s: { Damage: 14, Range: 9 }, t: 'Six shots. Never let anybody down.' },
  shotgun: { name: 'Double barrel', slots: ['gun'], sell: 24, buy: 40, s: { Damage: 38, Range: 4 }, r: 'good', t: 'Two barrels. Best up close.', recipe: undefined },
  'lever-rifle': { name: 'Lever rifle', slots: ['gun'], sell: 45, buy: 85, s: { Damage: 30, Range: 18 }, r: 'rare', t: 'Hits hard from far away.' },
  'cowboy-hat': { name: 'Dusty hat', slots: ['head'], sell: 3, buy: 6, s: { Shade: 2 }, t: 'Keeps the sun off.' },
  'padded-vest': { name: 'Padded vest', slots: ['body'], sell: 25, buy: 55, s: { Health: 25 }, r: 'good', recipe: { leather: 2, thread: 1 }, t: 'More health, for good.' },
  'leather-coat': { name: 'Trail coat', slots: ['body'], sell: 12, buy: 28, s: { Health: 10 }, recipe: { leather: 3, thread: 2 }, t: 'Smells of horse.' },
  'cowboy-boots': { name: 'Riding boots', slots: ['feet'], sell: 8, buy: 18, s: { Speed: 3 }, recipe: { leather: 1, nails: 2 } }, gloves: { name: 'Work gloves', slots: ['hands'], sell: 4, buy: 9, s: { Reload: 2 } },
  amulet: { name: 'Lucky stone', slots: ['charm'], sell: 60, s: { Luck: 7 }, r: 'legend', t: 'It is warm, even at night.' },
  tonic: { name: 'Tonic', stack: 9, sell: 3, buy: 9, recipe: { berries: 2, bottle: 1 }, t: '35 health, any time.' }, shells: { name: 'Shells', stack: 50, sell: 0, buy: 8 }, beans: { name: 'Beans and bread', stack: 5, buy: 4, sell: 1 },
  leather: { name: 'Leather', stack: 20, sell: 2 }, thread: { name: 'Thread', stack: 20, sell: 1 }, nails: { name: 'Nails', stack: 50, sell: 0 }, berries: { name: 'Berries', stack: 20, sell: 1 }, bottle: { name: 'Bottle', stack: 10, sell: 1 }, iron: { name: 'Iron', stack: 20, sell: 3 },
  dynamite: { name: 'Dynamite', stack: 6, buy: 14, sell: 5, recipe: { iron: 1, thread: 2 }, r: 'rare' }, 'gold-nugget': { name: 'Gold nugget', stack: 5, sell: 40, r: 'epic' },
}
const rules = { capacity: 20, vaultCapacity: 30, catalog: Object.fromEntries(Object.entries(D).map(([k, { s, t, r, ...d }]) => [k, d])) } as Rules
let state = emptyInventory(96, { revolver: 1, shotgun: 1, 'lever-rifle': 1, 'padded-vest': 2, tonic: 6, shells: 90, beans: 3, dynamite: 4, 'cowboy-hat': 1, leather: 0, thread: 0, berries: 0, 'gold-nugget': 0, gloves: 0, amulet: 0, 'cowboy-boots': 1, 'leather-coat': 1, iron: 0, bottle: 0, nails: 0 })
for (const [key, count] of [['revolver', 1], ['cowboy-hat', 1], ['leather-coat', 1], ['tonic', 4], ['shells', 24], ['leather', 5], ['thread', 3], ['berries', 4], ['bottle', 2], ['gold-nugget', 1], ['amulet', 1], ['gloves', 1], ['revolver', 1], ['nails', 1], ['iron', 2]] as const) state = (transact(rules, state, { type: 'grant', key, count }) as any).state
for (const [i, slot] of [[0, 'gun'], [1, 'head'], [2, 'body']] as const) state = (transact(rules, state, { type: 'equip', id: state.items[i].id, slot }) as any).state
for (const k of ['nails', 'iron', 'gold-nugget']) state = (transact(rules, state, { type: 'store', id: state.items.find(i => i.key === k)!.id }) as any).state
const about = (key: string) => ({ icon: icon(key), text: D[key].t, rarity: D[key].r, stats: D[key].s })
const SLOTS = { head: 'Head', body: 'Body', hands: 'Hands', gun: 'Gun', side: 'Second gun', feet: 'Feet', charm: 'Charm' }
const url = new URLSearchParams(location.search), kind = url.get('kind') ?? 'pack', skin = (url.get('skin') ?? 'wood') as 'wood' | 'steel' | 'ink' | 'steel' | 'ink'
const face = document.createElement('canvas'); face.width = 420; face.height = 640; 
const gl = new THREE.WebGLRenderer({ antialias: true }); gl.setSize(700, 700)
const back = { wood: '#3b2c20', steel: '#1d252e', ink: '#fff8e6' }[skin]
if (!url.has('nobody')) void loadPeople({ THREE, GLTFLoader, renderer: gl, art: './people/', style: skin === 'ink' ? 'comic' : 'regular', quality: 'medium' }).then(async people => {
  const me = people.make({ look: 'west-sheriff', seed: 3, weapon: 'revolver' }), at = portrait({ THREE, renderer: gl, canvas: face, back }); await me.ready
  let t = 0; const go = () => { t += 1 / 60; me.move({ time: t, walked: 0, pace: 0 }); at.draw(me, 0.35 + Math.sin(t / 2) * 0.3); requestAnimationFrame(go) }; go(); (window as any).drawn = true
})
let says: string | undefined
const hero = (): ui.Pane => ({ id: 'hero', type: 'hero', name: 'Sheriff', art: (window as any).art ?? face, places: Object.entries(SLOTS).map(([id, name]) => { const i = state.items.find(x => x.slot === id); return { id, name, icon: icon(({ head: 'cowboy-hat', body: 'padded-vest', hands: 'gloves', gun: 'revolver', side: 'revolver', feet: 'boots', charm: 'amulet' } as any)[id]), thing: i && { id: i.id, name: rules.catalog[i.key].name, ...about(i.key) } } }), stats: { Health: 100, Speed: 12, Luck: 1 } })
const bag = (): ui.Pane => ({ id: 'bag', type: 'grid', name: 'Pack', note: `${ui.thingsIn(rules, state, 'bag', () => ({})).length} of 20`, size: 20, things: ui.thingsIn(rules, state, 'bag', i => ({ ...about(i.key), ...i.key === 'tonic' && { uses: [{ id: 'drink', label: 'Drink' }] } })) })
const vault = (): ui.Pane => ({ id: 'vault', type: 'grid', name: 'Locker at the office', note: '3 of 30', size: 30, things: ui.thingsIn(rules, state, 'vault', i => about(i.key)) })
const goods = (keys: string[]) => keys.map(key => ({ id: key, name: D[key].name, ...about(key), price: '$' + D[key].buy, kind: D[key].slots ? D[key].slots[0] === 'gun' ? 'Guns' : 'Clothes' : 'Supplies', ...state.stock[key] < 1 ? { why: 'Sold out' } : state.cash < D[key].buy ? { why: `You need $${D[key].buy - state.cash} more` } : {} }))
const shop = (type: 'grid' | 'rack' | 'catalog'): ui.Pane => ({ id: 'shop', type, name: type === 'rack' ? 'Gunsmith' : 'General store', things: goods(type === 'rack' ? ['shotgun', 'lever-rifle', 'padded-vest', 'dynamite'] : ['revolver', 'shotgun', 'lever-rifle', 'padded-vest', 'leather-coat', 'cowboy-boots', 'tonic', 'shells', 'beans', 'dynamite']), ...type === 'grid' && { face: icon('cowboy-hat') } } as ui.Pane)
const have = (key: string) => state.items.filter(i => i.key === key && i.place === 'bag').reduce((n, i) => n + i.count, 0)
const recipes = (): ui.Pane => ({ id: 'book', type: 'recipes', name: 'Workbench', recipes: Object.entries(D).filter(([, d]) => d.recipe).map(([key, d], i) => ({ id: key, name: d.name, ...about(key), kind: ['Weapons', 'Clothes', 'Stones', 'Supplies', 'Improve', 'Take apart'][i % 6], needs: Object.entries(d.recipe).map(([k, need]) => ({ name: D[k].name, icon: icon(k), have: have(k), need: need as number })) })) })
const bench = (): ui.Pane => ({ id: 'bench', type: 'bench', name: 'Mixing table', places: 3, from: 'bag', mix: t => { const names = t.map(x => x.name).sort().join(); return names === 'Berries,Bottle' ? { id: 'tonic', name: 'Tonic', icon: icon('tonic') } : null } })
const VIEWS: Record<string, () => ui.Pane[]> = { pack: () => [hero(), bag()], storage: () => [hero(), bag(), vault()], counter: () => [shop('grid'), bag()], rack: () => [shop('rack')], catalog: () => [shop('catalog'), hero()], hire: () => [shop('catalog'), { ...hero(), places: [] } as ui.Pane], recipes: () => [recipes(), bag()], bench: () => [bench(), bag()] }
const TITLE: Record<string, string> = { pack: 'Pack', storage: 'Your locker', counter: 'General store', rack: 'Gunsmith', catalog: 'Outfitter', hire: 'The inn', recipes: 'Workbench', bench: 'Mixing table' }
const wishes: ui.Wish[] = (window as any).wishes = []
const screen = ui.itemScreen(document.querySelector('#app')!, { skin, cannot: w => ui.cannotFor(rules, state, w), label: (w, t) => w.from === 'shop' && w.to === 'bag' ? `Buy for ${t.price}` : w.to === 'shop' ? `Sell for $${D[state.items.find(i => i.id === w.thing)!.key].sell}` : null, close: () => { (window as any).left = true },
  ask(w) { wishes.push(w); const steps = ui.stepsFor(state, w); if (steps.length) { const r = transactBatch(rules, state, steps); state = r.state; says = r.ok ? undefined : r.reason } show() } })
const show = () => { (window as any).state = state; screen.draw({ title: TITLE[kind], money: '$' + state.cash, panes: VIEWS[kind](), wrong: says }) }
show(); (window as any).screenUi = screen; (window as any).again = show
