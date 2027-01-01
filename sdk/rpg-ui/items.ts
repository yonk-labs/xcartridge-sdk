// Pack, storage, shops and crafting: one set of parts, so they feel the same in every game. A screen never changes anything itself.
// It says what the player wants, the game's own rules decide, and the game draws again.
import type { Action, Inventory, Rules, Stack } from '../inventory/index.js'
import { contents, transactBatch } from '../inventory/index.js'
import { moveFocus } from '../input/index.js'
import { compareStats } from './index.js'

export type Thing = {
  id: string | number; name: string
  /** Any CSS background, such as `iconAt('./art/icons/')('revolver')`. Without one the first letters are shown. */
  icon?: string
  count?: number; text?: string
  /** A word for how special it is. The first five of `RARITY` have a colour of their own. */
  rarity?: string
  stats?: Record<string, number>
  /** What it costs here, such as `$12`, and why it cannot be bought now. */
  price?: number | string; why?: string
  /** What it can do right here, such as `[{ id: 'drink', label: 'Drink' }]`. Comes back as `do`. */
  uses?: { id: string; label: string }[]
  /** Its tab in a catalog, such as `Weapons`. */
  kind?: string
  locked?: boolean
}
export type Place = { id: string; name: string; thing?: Thing; /** Shown faintly while nothing is there. */ icon?: string }
export type Recipe = Thing & { needs: { name: string; icon?: string; have: number; need: number }[]; makes?: number }
export type Pane = { id: string; name: string; note?: string } & (
  /** Somebody with what they wear round them. `art` is any element: a live 3D person, a picture, a canvas. */
  | { type: 'hero'; art?: HTMLElement; places: Place[]; stats?: Record<string, number | string> }
  /** A grid. With `size` the empty places are shown too. `face` is a picture of whose it is, such as a shopkeeper. */
  | { type: 'grid'; things: Thing[]; size?: number; face?: string }
  /** A few large cards with what each one changes. */
  | { type: 'rack'; things: Thing[] }
  /** Tabs by `kind` and a list. */
  | { type: 'catalog'; things: Thing[] }
  | { type: 'recipes'; recipes: Recipe[]; verb?: string }
  /** Places to drop parts on. `mix` says what they make, or null when nobody knows yet. */
  | { type: 'bench'; places: number; from: string; verb?: string; mix(things: Thing[]): Thing | null }
)
export type ItemView = { title: string; money?: string; /** Whose things these are, such as each of a party. */ tabs?: { id: string; name: string; on?: boolean }[]; panes: Pane[]; /** What somebody says, such as the shopkeeper. */ says?: string; /** Why the last thing did not work. */ wrong?: string }
/** What the player wants: a thing from one pane to another, or to a worn place of a hero, or something to `do` with it. */
export type Wish = { thing: string | number; from: string; to?: string; place?: string; do?: string; parts?: (string | number)[] }
export type ItemScreenOptions = {
  /** Why it cannot be done, or null when it can. It decides which places light up and which buttons there are. */
  cannot(wish: Wish): string | null
  ask(wish: Wish): void
  /** The words on a button and beside a dragged thing, such as `Buy for $12`. Null uses the standard ones. */
  label?(wish: Wish, thing: Thing): string | null
  /** The player looks at a thing: show it on the hero, for example. */
  look?(thing: Thing | null, pane: string | null): void
  /** A press on one of the `tabs`. */
  tab?(id: string): void
  close?(): void
  skin?: 'wood' | 'steel' | 'ink'
}
/** How rare a thing is, from plain to best. Each has its own colour round the picture. */
export const RARITY = ['common', 'good', 'rare', 'epic', 'legend']

/** Backgrounds for icons that are files in one folder. */
export const iconAt = (folder: string) => (name: string) => `url("${folder}${name}.webp") center/contain no-repeat`

/** What a wish means for an `inventory`: the steps for `transactBatch`. `bag` is the pack, `vault` the storage and `shop` what is for sale. */
export function stepsFor(state: Inventory, wish: Wish): Action[] {
  if (wish.from === 'shop') return wish.to === 'bag' ? [{ type: 'buy', key: String(wish.thing) }] : []
  if (wish.do === 'craft') return [{ type: 'craft', key: String(wish.thing) }]
  const id = Number(wish.thing), item = state.items.find(i => i.id === id)
  if (!item) return []
  const out: Action[] = wish.place && item.place === 'vault' ? [{ type: 'withdraw', id }] : []
  if (wish.place) return item.slot === wish.place ? [] : [...out, { type: 'equip', id, slot: wish.place }]
  if (item.slot && wish.to) out.push({ type: 'unequip', id })
  if (wish.to === 'vault' && item.place === 'bag') out.push({ type: 'store', id })
  if (wish.to === 'bag' && item.place === 'vault') out.push({ type: 'withdraw', id })
  if (wish.to === 'shop') out.push({ type: 'sell', id })
  return out
}
/** `cannot` for a game that keeps its goods in an `inventory`: it tries the wish on a copy. */
export function cannotFor(rules: Rules, state: Inventory, wish: Wish): string | null {
  const steps = stepsFor(state, wish)
  if (!steps.length) return 'It is there already'
  const tried = transactBatch(rules, state, steps)
  return tried.ok ? null : tried.reason
}
/** The loose things of the pack or the storage, for a grid. `look` adds the icon, the words and the numbers. */
export const thingsIn = (rules: Rules, state: Inventory, place: 'bag' | 'vault', look: (item: Stack) => Partial<Thing>): Thing[] =>
  contents(state, place).map(i => ({ id: i.id, name: rules.catalog[i.key].name, count: i.count, ...i.locked && { locked: true }, ...look(i) }))

const CSS = `.items{--back:#2b2018;--slab:#3b2c20;--cell:#231910;--edge:#7a5b3a;--ink:#f6ecd9;--dim:#cdbb9e;--main:#c9772b;--mainink:#1c1108;--good:#a5e08a;--bad:#ffab94;--round:10px;--face:Georgia,"Times New Roman",serif;--cellsize:68px;
position:relative;box-sizing:border-box;height:100%;display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr);gap:10px;padding:12px;background:var(--back);color:var(--ink);font:16px/1.3 system-ui,sans-serif;container-type:size}
.items.steel{--back:#12171d;--slab:#1d252e;--cell:#0d1115;--edge:#465a6b;--ink:#eaf2f7;--dim:#a9bac6;--main:#38b6d8;--mainink:#06161c;--round:3px;--face:system-ui,sans-serif}
.items.ink{--back:#f3e7c9;--slab:#fff8e6;--cell:#ffffff;--edge:#17120d;--ink:#17120d;--dim:#5b5143;--main:#ffc83d;--mainink:#17120d;--good:#1f6b1a;--bad:#a81f12;--round:4px;--face:Impact,"Arial Narrow",sans-serif}
.items *{box-sizing:border-box}.items h2,.items h3,.items p{margin:0;text-transform:none}.items h2,.items h3{font-family:var(--face);line-height:1.1}.items h2{font-size:1.6em}.items h3{font-size:1.15em}
.items button{font:inherit;color:inherit;cursor:pointer;min-width:0;min-height:auto;box-shadow:none;text-transform:none}.items button:focus-visible{outline:3px solid var(--main);outline-offset:2px;z-index:2}
.items>header{display:flex;align-items:center;gap:12px}.items>header h2{flex:1}.items .it-money{font-weight:700;background:var(--slab);border:2px solid var(--edge);border-radius:var(--round);padding:6px 12px}
.items .it-btn{min-height:44px;padding:6px 14px;border:2px solid var(--edge);border-radius:var(--round);background:var(--slab)}.items .it-btn.it-main{background:var(--main);color:var(--mainink);font-weight:700}.items .it-btn:disabled{opacity:.55;cursor:default}
.items>header{flex-wrap:wrap}.items>header .it-tabs{flex-basis:100%}.items .it-says{color:var(--dim);font-style:italic;flex-basis:100%;margin-top:-4px}.items .it-wrong{color:var(--bad);font-weight:600;font-style:normal}
.items .it-panes{display:grid;gap:10px;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);min-height:0}.items .it-pane{display:flex;flex-direction:column;gap:8px;min-height:0;min-width:0;background:var(--slab);border:2px solid var(--edge);border-radius:var(--round);padding:10px}
.items .it-pane>header{display:flex;gap:10px;align-items:center}.items .it-pane>header small{color:var(--dim);margin-left:auto}.items .it-face{width:56px;height:56px;border-radius:50%;border:2px solid var(--edge);flex:none}
.items .it-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--cellsize),1fr));gap:6px;overflow:auto;align-content:start;min-height:0;flex:1;padding:3px;touch-action:pan-y;overscroll-behavior:contain}
.items .it-cell{position:relative;aspect-ratio:1;border:2px solid var(--edge);border-radius:var(--round);background:var(--cell);padding:0;min-width:0;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.items .it-cell[aria-pressed=true]{border-color:var(--main);box-shadow:0 0 0 2px var(--main)}.items .it-cell i,.items .it-icon{display:grid;place-items:center;font:700 1.1em var(--face)}.items .it-cell i{position:absolute;inset:5px;pointer-events:none}
.items .it-cell b{position:absolute;right:3px;bottom:1px;font-size:.85em;background:var(--cell);border-radius:4px;padding:0 4px;pointer-events:none}.items .it-cell b.it-price{left:3px;text-align:center;color:var(--gold,#ffd35c)}.items .it-cell:has(.it-price) i{inset:3px 5px 20px}.items .it-cell em{position:absolute;left:4px;top:1px;font:700 .72em system-ui;pointer-events:none}
.items .it-cell.it-lifted{opacity:.35}.items .it-cell .it-hint{position:absolute;inset:9px;opacity:.16;filter:grayscale(1)}.items [data-rarity=good]{--edge:#4f9d4a}.items [data-rarity=rare]{--edge:#4284d8}.items [data-rarity=epic]{--edge:#a55be0}.items [data-rarity=legend]{--edge:#e8a021}
.items.it-dragging .it-can{box-shadow:inset 0 0 0 3px var(--main)}.items.it-dragging .it-over{background:color-mix(in srgb,var(--main) 35%,var(--cell))}
.items .it-is-hero .it-body{display:grid;grid-template-columns:var(--cellsize) minmax(0,1fr) var(--cellsize);gap:8px;flex:1;min-height:0}.items .it-is-hero .it-side{display:flex;flex-direction:column;gap:8px;justify-content:center}.items .it-place{display:grid;gap:1px;text-align:center}.items .it-place small{font-size:.75em;color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.items .it-is-hero .it-body:not(:has(.it-place)){display:flex}.items .it-side:empty{display:none!important}.items .it-art{position:relative;flex:1;min-height:0;min-width:0}.items .it-art>*{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.items .it-stats{display:flex;flex-wrap:wrap;gap:2px 14px;color:var(--dim);font-size:.92em}.items .it-stats b{color:var(--ink)}
.items .it-rack{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;overflow:auto;flex:1;align-content:start;padding:3px}.items .it-goods{display:grid;grid-template-rows:96px auto 1fr auto;gap:6px;background:var(--cell);border:2px solid var(--edge);border-radius:var(--round);padding:10px}.items .it-goods .it-icon{height:96px}
.items .it-rows{display:grid;grid-auto-rows:max-content;gap:5px;overflow:auto;align-content:start;flex:1;padding:5px}.items .it-row{display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:10px;align-items:center;text-align:left;min-height:56px;background:var(--cell);border:2px solid var(--edge);border-radius:var(--round);padding:3px 10px 3px 5px}.items .it-row[aria-pressed=true]{border-color:var(--main);box-shadow:0 0 0 2px var(--main)}.items .it-row .it-icon{width:48px;height:48px}.items .it-row small{display:block;color:var(--dim)}.items .it-row.it-no{opacity:.72}
.items .it-tabs{display:flex;gap:6px;flex-wrap:wrap}.items .it-tabs .it-btn[aria-pressed=true]{background:var(--main);color:var(--mainink)}
.items .it-bench{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;flex:1}.items .it-bench .it-cell{width:calc(var(--cellsize)*1.15)}.items .it-bench .it-out{width:calc(var(--cellsize)*1.5)}
.items .it-card{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 14px;align-items:center;min-height:104px;background:var(--slab);border:2px solid var(--edge);border-radius:var(--round);padding:10px}.items .it-card>.it-icon{width:76px;height:76px}.items .it-card p{color:var(--dim)}.items .it-card .it-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.items .it-card .it-word{font-size:.8em;font-weight:700;text-transform:capitalize;border:2px solid var(--edge);border-radius:99px;padding:0 8px;margin-left:6px}
.items .it-up{color:var(--good);font-weight:700}.items .it-less{color:var(--bad);font-weight:700}.items .it-needs{display:flex;flex-wrap:wrap;gap:6px}.items .it-needs span{display:inline-flex;align-items:center;gap:5px;border:2px solid var(--edge);border-radius:var(--round);padding:1px 8px 1px 3px;background:var(--cell);color:var(--ink)}.items .it-needs .it-icon{width:30px;height:30px}
.items-ghost{position:fixed;z-index:99;pointer-events:none;width:72px;height:72px;margin:-44px 0 0 -36px;filter:drop-shadow(0 6px 6px #000a)}.items-ghost i{position:absolute;inset:0}.items-ghost span{position:absolute;top:100%;left:50%;transform:translateX(-50%);white-space:nowrap;background:#000d;color:#fff;border-radius:6px;padding:2px 8px;font:600 14px system-ui}
@container (max-width:640px) or (max-height:480px){.items .it-pane .it-tabs{flex-wrap:nowrap;overflow-x:auto;flex:none}.items .it-pane .it-tabs button{flex:none}}
@container (max-width:640px) or (max-height:480px){.items .it-rack{grid-template-columns:minmax(0,1fr);gap:6px}.items .it-goods{grid-template:auto 1fr/52px minmax(0,1fr) auto;gap:0 10px;padding:6px 8px}.items .it-goods .it-icon{grid-row:1/3;height:52px}.items .it-goods .it-btn{grid-area:1/3/3/4;align-self:center}}
@container (max-width:640px){.items .it-panes:has(.it-is-rack) .it-is-hero{flex:0 0 34%}.items .it-panes:has(.it-is-catalog) .it-is-hero{flex:0 0 38%}.items .it-panes{display:flex;flex-direction:column}.items .it-pane{flex:1 1 0;padding:8px}.items .it-is-bench{flex:0 0 auto}.items .it-card{grid-template-columns:auto minmax(0,1fr)}.items .it-card .it-acts{grid-column:1/-1;justify-content:stretch}.items .it-card .it-acts .it-btn{flex:1}.items .it-card>.it-icon{width:56px;height:56px}
.items .it-is-hero .it-body{grid-template-columns:auto minmax(0,1fr) auto}.items .it-is-hero .it-side{display:grid;grid-template-columns:repeat(2,48px);gap:6px;align-content:center}.items .it-is-hero .it-place small{display:none}.items .it-panes:has(.it-pane:nth-child(3)) .it-is-hero{flex:0 0 auto}.items .it-panes:has(.it-pane:nth-child(3)) .it-art{min-height:104px}
.items .it-panes:has(.it-pane:nth-child(3)) .it-is-catalog{flex:2 1 0}.items>*{--cellsize:56px}.items .it-bench{flex-wrap:nowrap;gap:6px}.items .it-bench .it-cell{width:52px}.items .it-bench .it-out{width:70px}}
@container (max-height:480px){.items>*{--cellsize:46px}.items{gap:6px;padding:6px}.items .it-pane{padding:6px;gap:4px}.items .it-card{min-height:56px;padding:6px 10px}.items .it-card>.it-icon{width:44px;height:44px}.items>header h2{font-size:1.15em}.items .it-btn{padding-block:2px}
.items .it-is-hero .it-body{grid-template-columns:auto minmax(0,1fr) auto}.items .it-is-hero .it-side{display:grid;grid-template-columns:repeat(2,44px);gap:5px;align-content:center}.items .it-is-hero .it-side:not(:has(.it-place:nth-child(3))){grid-template-columns:44px}.items .it-is-hero .it-place small{display:none}.items .it-face{width:34px;height:34px}
.items .it-panes:has(.it-pane:nth-child(3)){grid-template-columns:1.4fr 1fr 1fr}.items .it-panes:has(.it-is-catalog):has(.it-pane:nth-child(3)){display:flex}.items .it-panes:has(.it-pane:nth-child(3)) .it-pane{flex:1 1 0}.items .it-panes:has(.it-pane:nth-child(3)) .it-is-catalog{flex:1.7 1 0}.items .it-is-catalog>header{display:none}.items>header .it-tabs{flex-basis:auto;order:1}.items .it-close{order:2}.items .it-says:not(.it-wrong){display:none}}`

type Got = { thing: Thing; pane: Pane; place?: string }
/** Fills `host` with item screens. Call `draw` with what to show, again after every change. */
export function itemScreen(host: HTMLElement, { cannot, ask, label, look, tab: turn, close, skin = 'wood' }: ItemScreenOptions) {
  const doc = host.ownerDocument, abort = new AbortController(), opts = { signal: abort.signal }
  if (!doc.getElementById('items-css')) doc.head.append(Object.assign(doc.createElement('style'), { id: 'items-css', textContent: CSS }))
  const root = doc.createElement('div'); root.className = 'items ' + skin; host.replaceChildren(root)
  let view: ItemView = { title: '', panes: [] }, chosen: { pane: string; id: string } | null = null, tab: Record<string, string> = {}, bench: (string | number)[] = [], at = new Map<string, Got>()

  function make<K extends keyof HTMLElementTagNameMap>(tag: K, name = '', ...inside: (Node | string | false | undefined)[]) { const e = doc.createElement(tag); if (name) e.className = name; e.append(...inside.filter((x): x is Node | string => !!x)); return e }
  const icon = (t: { name: string; icon?: string }, name = 'it-icon') => { const i = make('i', name, !t.icon && t.name.slice(0, 2)); if (t.icon) i.style.background = t.icon; i.ariaHidden = 'true'; return i }
  const button = (text: string, go: () => void, main = false) => { const b = make('button', main ? 'it-btn it-main' : 'it-btn', text); b.type = 'button'; b.onclick = go; return b }
  const keyOf = (pane: string, id: string | number) => pane + ' ' + id

  function cell(t: Thing | undefined, pane: Pane, place?: string, name?: string, hint?: string) {
    const c = make('button', 'it-cell'); c.type = 'button'
    if (place !== undefined) c.dataset.place = place
    c.dataset.pane = pane.id
    if (!t) { c.setAttribute('aria-label', name ? name + ', empty' : 'Empty'); if (!name) { c.tabIndex = -1; c.ariaHidden = 'true' } if (hint) c.append(icon({ name: '', icon: hint }, 'it-hint')); return c }
    const key = keyOf(pane.id, t.id); at.set(key, { thing: t, pane, place })
    c.dataset.key = key; if (t.rarity) c.dataset.rarity = t.rarity
    c.append(icon(t, '')); if ((t.count ?? 1) > 1) c.append(make('b', '', String(t.count))); if (t.locked) c.append(make('em', '', '🔒')); if (t.price !== undefined && pane.id === 'shop') c.append(make('b', 'it-price', String(t.price)))
    c.setAttribute('aria-label', [name, t.name, (t.count ?? 1) > 1 && t.count, t.rarity, t.price !== undefined && 'costs ' + t.price].filter(Boolean).join(', '))
    c.setAttribute('aria-pressed', String(chosen?.pane === pane.id && chosen.id === String(t.id)))
    return c
  }
  const heroes = () => view.panes.filter((p): p is Pane & { type: 'hero' } => p.type === 'hero')
  /** Everything that can be done with a thing now, the usual one first. */
  function moves({ thing, pane, place }: Got): { wish: Wish; label: string; why: string | null }[] {
    if (pane.type === 'recipes') return [{ wish: { thing: thing.id, from: pane.id, do: 'craft' }, label: label?.({ thing: thing.id, from: pane.id, do: 'craft' }, thing) ?? pane.verb ?? 'Make', why: thing.why ?? cannot({ thing: thing.id, from: pane.id, do: 'craft' }) }]
    const out: { wish: Wish; label: string; why: string | null }[] = (thing.uses ?? []).map(u => ({ wish: { thing: thing.id, from: pane.id, do: u.id }, label: u.label, why: null }))
    const worn = pane.type === 'hero', add = (wish: Wish, word: string, always = false) => { const why = thing.why && wish.to === 'bag' && pane.id === 'shop' ? thing.why : cannot(wish); if (!why || always) out.push({ wish, label: label?.(wish, thing) ?? word, why }) }
    const wear = () => {
      const all = heroes().flatMap(h => h.places.filter(p => !(pane.id === h.id && p.id === place) && !cannot({ thing: thing.id, from: pane.id, to: h.id, place: p.id })).map(p => ({ h, p })))
      for (const { h, p } of all) add({ thing: thing.id, from: pane.id, to: h.id, place: p.id }, all.length > 1 || worn ? `Wear: ${heroes().length > 1 ? h.name + ', ' : ''}${p.name.toLowerCase()}` : 'Wear')
    }
    if (!worn) wear()
    for (const p of view.panes) {
      if (p.id === pane.id || p.type === 'hero' || p.type === 'recipes') continue
      if (p.type === 'bench') { if (p.from === pane.id && bench.length < p.places && free(thing) > 0) out.push({ wish: { thing: thing.id, from: pane.id, to: p.id }, label: 'Add', why: null }); continue }
      const buys = pane.id === 'shop', word = buys ? 'Buy' + (thing.price === undefined ? '' : ' for ' + thing.price) : p.id === 'shop' ? 'Sell' : p.id !== 'bag' ? 'Store' : worn ? 'Take off' : 'Take'
      if (buys && p.id !== 'bag') continue
      add({ thing: thing.id, from: pane.id, to: p.id }, word, buys)
    }
    if (worn) wear()
    if (pane.id === 'shop' && !view.panes.some(p => p.id === 'bag')) add({ thing: thing.id, from: 'shop', to: 'bag' }, 'Buy' + (thing.price === undefined ? '' : ' for ' + thing.price), true)
    return out
  }
  let primed = ''
  const free = (t: Thing) => (t.count ?? 1) - bench.filter(id => id === t.id).length
  function send(wish: Wish) {
    const target = view.panes.find(p => p.id === wish.to)
    if (target?.type === 'bench') { bench.push(wish.thing); draw(view); return }
    primed = ''
    ask(wish)
  }
  /** What wearing it would change, against what is worn in the place it goes to. */
  function changes(t: Thing, got?: Got) {
    const h = heroes()[0], to = got && h?.places.find(p => p.thing && p.thing.id !== t.id && !cannot({ thing: t.id, from: got.pane.id, to: h.id, place: p.id })), out = make('p', 'it-stats')
    if (!t.stats) return null
    // What the worn one gives and this one does not is a loss too.
    for (const stat of new Set([...Object.keys(t.stats), ...Object.keys(to?.thing?.stats ?? {})])) {
      const n = t.stats[stat] ?? 0
      const d = to?.thing?.stats ? compareStats({ [stat]: to.thing.stats[stat] ?? 0 }, { [stat]: n })[0]?.delta : 0
      out.append(make('span', '', stat + ' ', make('b', '', String(n)), d ? make('span', d > 0 ? 'it-up' : 'it-less', ` ${d > 0 ? '▲ +' : '▼ '}${Number(d.toFixed(2))}`) : undefined))
    }
    return out
  }
  function card() {
    const old = root.querySelector('.it-card'), got = chosen && at.get(keyOf(chosen.pane, chosen.id))
    // Cards on a rack have their own button and words, so they need no card below, only what somebody wears does.
    if (view.panes.every(p => p.type === 'rack' || p.type === 'hero' && !got)) return old?.remove()
    const box = make('section', 'it-card')
    box.setAttribute('aria-live', 'polite')
    if (!got) box.append(make('p', '', view.panes.some(p => p.type === 'recipes') ? 'Choose what to make.' : view.panes.some(p => p.type === 'grid') ? 'Choose something, or drag it where you want it.' : 'Choose something.'))
    else {
      const { thing: t, pane } = got, info = make('div'), acts = make('div', 'it-acts'), name = make('h3', '', t.name)
      if (t.rarity) { const w = make('span', 'it-word', t.rarity); w.dataset.rarity = t.rarity; name.append(w) }
      info.append(name); if (t.text) info.append(make('p', '', t.text))
      const c = changes(t, got); if (c) info.append(c)
      if (pane.type === 'recipes') info.append(needs(t as Recipe))
      const all = moves(got)
      all.forEach((m, i) => { const b = button(m.label, () => send(m.wish), i === 0); if (m.why) { b.disabled = true; b.title = m.why } acts.append(b) })
      const why = all.find(m => m.why)?.why; if (why) info.append(make('p', 'it-less', why))
      box.append(icon(t), info, acts)
    }
    if (old) old.replaceWith(box); else root.append(box)
  }
  const needs = (r: Recipe) => make('p', 'it-needs', ...r.needs.map(n => make('span', '', icon(n), `${n.name} `, make('b', n.have < n.need ? 'it-less' : 'it-up', `${n.have}/${n.need}`))))
  function choose(pane: string, id: string | number) {
    // Twice in a row does the usual thing. After that it takes two presses again, so nothing is bought by one tap too many.
    const again = primed === keyOf(pane, id), got = at.get(keyOf(pane, id))
    primed = keyOf(pane, id)
    chosen = { pane, id: String(id) }
    for (const c of root.querySelectorAll<HTMLElement>('[data-key]')) c.setAttribute('aria-pressed', String(c.dataset.key === keyOf(pane, id)))
    if (again && got) { const first = moves(got).find(m => !m.why); if (first) return send(first.wish) }
    card(); look?.(got?.thing ?? null, pane)
  }

  function paint(p: Pane): HTMLElement {
    const box = make('section', 'it-pane it-is-' + p.type), head = make('header', '', p.type === 'grid' && p.face ? (() => { const f = make('i', 'it-face'); f.style.background = p.face!; return f })() : undefined, make('h3', '', p.name), p.note ? make('small', '', p.note) : undefined)
    box.dataset.drop = p.id; box.setAttribute('aria-label', p.name); box.append(head)
    if (p.type === 'hero') {
      const half = Math.ceil(p.places.length / 2), side = (list: Place[]) => make('div', 'it-side', ...list.map(q => make('div', 'it-place', cell(q.thing, p, q.id, q.name, q.icon), make('small', '', q.name))))
      box.append(make('div', 'it-body', side(p.places.slice(0, half)), make('div', 'it-art', p.art), side(p.places.slice(half))))
      if (p.stats) box.append(make('p', 'it-stats', ...Object.entries(p.stats).map(([k, v]) => make('span', '', k + ' ', make('b', '', String(v))))))
    } else if (p.type === 'grid') {
      const cells = p.things.map(t => { const n = free(t), used = n < (t.count ?? 1); return used && n < 1 ? undefined : cell(used ? { ...t, count: n } : t, p) }).filter((c): c is HTMLButtonElement => !!c)
      box.append(make('div', 'it-grid', ...cells, ...Array.from({ length: Math.max(0, (p.size ?? 0) - cells.length) }, () => cell(undefined, p))))
    } else if (p.type === 'rack') {
      box.append(make('div', 'it-rack', ...p.things.map(t => {
        at.set(keyOf(p.id, t.id), { thing: t, pane: p })
        const m = moves({ thing: t, pane: p })[0], b = m && button(m.why && m.why !== t.why ? m.label : t.why ?? m.label, () => send(m.wish), !m.why), one = make('article', 'it-goods', icon(t), make('h3', '', t.name), make('div', '', t.text && make('p', '', t.text), changes(t, { thing: t, pane: p }) ?? undefined, m?.why && m.why !== t.why ? make('p', 'it-less', m.why) : undefined), b)
        if (b) { b.disabled = !!m.why; b.dataset.key = keyOf(p.id, t.id); b.setAttribute('aria-label', `${b.textContent}: ${t.name}`) }
        if (t.rarity) one.dataset.rarity = t.rarity
        return one
      })))
    } else if (p.type === 'catalog' || p.type === 'recipes') {
      const blocked = (t: Thing) => short(t) || !!t.why
      const all: Thing[] = p.type === 'catalog' ? p.things : [...p.recipes].sort((a, b) => Number(blocked(a)) - Number(blocked(b))), kinds = [...new Set(all.map(t => t.kind).filter((k): k is string => !!k))], now = kinds.includes(tab[p.id]) ? tab[p.id] : p.type === 'catalog' ? kinds[0] : undefined
      if (kinds.length > 1) box.append(make('div', 'it-tabs', ...(p.type === 'recipes' ? ['All', ...kinds] : kinds).map(k => { const b = button(k, () => { tab[p.id] = k; draw(view); [...root.querySelectorAll<HTMLElement>('[data-tab]')].find(el => el.dataset.tab === k)?.focus() }); b.dataset.tab = k; b.setAttribute('aria-pressed', String(k === (now ?? 'All'))); return b })))
      box.append(make('div', 'it-rows', ...all.filter(t => !now || t.kind === now).map(t => {
        at.set(keyOf(p.id, t.id), { thing: t, pane: p })
        const no = p.type === 'recipes' ? blocked(t) : !!t.why
        const sub = p.type === 'recipes'
          ? (short(t as Recipe) ? (t as Recipe).needs.filter(n => n.have < n.need).map(n => `${n.need - n.have} more ${n.name.toLowerCase()}`).join(', ') : t.why ?? 'Ready to make')
          : t.text ?? ''
        const b = make('button', no ? 'it-row it-no' : 'it-row', icon(t), make('span', '', t.name, make('small', '', sub)), t.price !== undefined ? make('b', '', String(t.price)) : undefined)
        b.type = 'button'; b.dataset.key = keyOf(p.id, t.id); b.setAttribute('aria-pressed', String(chosen?.pane === p.id && chosen.id === String(t.id)))
        return b
      })))
    } else {
      const from = view.panes.find(q => q.id === p.from), seen = new Map<string | number, number>(), held: (Thing | undefined)[] = []
      const kept: (string | number)[] = []
      for (const id of bench) {
        const found = from?.type === 'grid' ? from.things.find(t => t.id === id) : undefined
        const used = seen.get(id) ?? 0
        if (found && used < (found.count ?? 1)) { seen.set(id, used + 1); kept.push(id); held.push(found) }
      }
      bench = kept
      const things = held.filter((t): t is Thing => !!t), makes = things.length ? p.mix(things) : null, go = button(p.verb ?? 'Mix', () => { const parts = [...bench]; bench = []; ask({ thing: makes?.id ?? '', from: p.id, do: 'mix', parts }) }, true)
      go.disabled = things.length < 2
      const put = Array.from({ length: p.places }, (_, i) => { const t = things[i], c = cell(t && { ...t, count: 1, id: 'part' + i, locked: false }, p, String(i), `Part ${i + 1}`); if (t) { at.delete(keyOf(p.id, 'part' + i)); delete c.dataset.key; c.onclick = () => { bench.splice(i, 1); draw(view) } } return c })
      const out = make('div', 'it-cell it-out', makes ? icon(makes, '') : make('i', '', things.length > 1 ? '?' : '')); out.setAttribute('role', 'img'); out.setAttribute('aria-label', makes ? 'Makes ' + makes.name : things.length > 1 ? 'Nobody knows what this makes' : 'Nothing yet')
      box.append(make('div', 'it-bench', ...put, make('b', '', '➜'), out), make('p', 'it-stats', makes ? makes.name : things.length > 1 ? 'Nobody knows what this makes. Try it.' : 'Drop two or more parts here.'), go)
    }
    return box
  }
  const short = (r: Thing) => (r as Recipe).needs.some(n => n.have < n.need)

  function draw(next: ItemView) {
    const focus = (doc.activeElement as HTMLElement | null)?.closest<HTMLElement>('.items') === root ? doc.activeElement as HTMLElement : null, key = focus?.dataset.key, order = focus ? stops().indexOf(focus) : -1
    // Another person has another list, which starts at its top.
    const whose = (v: ItemView) => v.tabs?.find(t => t.on)?.id, same = whose(view) === whose(next)
    const scroll = new Map(!same ? [] : [...root.querySelectorAll<HTMLElement>('.it-pane')].map(p => [p.dataset.drop, p.querySelector('.it-grid,.it-rows,.it-rack')?.scrollTop ?? 0]))
    view = next; at = new Map(); drop()
    const head = make('header', '', make('h2', '', view.title), view.money !== undefined && make('span', 'it-money', view.money))
    if (close) { const b = button('Close', close); b.classList.add('it-close'); head.append(b) }
    const panes = make('div', 'it-panes', ...view.panes.map(paint))
    const people = view.tabs && make('nav', 'it-tabs', ...view.tabs.map(t => { const b = button(t.name, () => { chosen = null; turn?.(t.id); [...root.querySelectorAll<HTMLElement>('[data-who]')].find(el => el.dataset.who === t.id)?.focus() }); b.dataset.who = t.id; b.setAttribute('aria-pressed', String(!!t.on)); return b }))
    if (people) head.append(people)
    for (const [name, text] of [['it-says', view.says], ['it-says it-wrong', view.wrong]]) if (text) { const line = make('p', name, text); line.setAttribute('role', 'status'); head.append(line) }
    root.replaceChildren(head, panes); card()
    for (const p of root.querySelectorAll<HTMLElement>('.it-pane')) { const body = p.querySelector('.it-grid,.it-rows,.it-rack'); if (body) body.scrollTop = scroll.get(p.dataset.drop) ?? 0 }
    // A thing that is gone must not take the keyboard with it.
    if (focus) (key && [...root.querySelectorAll<HTMLElement>('[data-key]')].find(c => c.dataset.key === key) || stops()[Math.min(order, stops().length - 1)] || stops()[0])?.focus({ preventScroll: true })
  }
  const stops = () => [...root.querySelectorAll<HTMLElement>('button:enabled')].filter(b => b.tabIndex >= 0)

  // ---- Dragging, with a mouse or a finger ----
  let drag: { got: Got; id: number; x: number; y: number; from: HTMLElement; ghost: HTMLElement | null; word: HTMLElement | null; hold: ReturnType<typeof setTimeout> | 0; to: Wish | null } | null = null, dragged = false
  const wishAt = (got: Got, el: Element | null): Wish | null => {
    const pane = el?.closest<HTMLElement>('[data-drop]'); if (!pane) return null
    const to = pane.dataset.drop!, target = view.panes.find(p => p.id === to), place = target?.type === 'hero' ? el!.closest<HTMLElement>('[data-place]')?.dataset.place : undefined
    if (to === got.pane.id && (target?.type !== 'hero' || !place || place === got.place)) return null
    if (target?.type !== 'hero') return { thing: got.thing.id, from: got.pane.id, to }
    // Dropped on the person and not on a place: they use it, or it goes to the first place that takes it.
    if (!place && !cannot({ thing: got.thing.id, from: got.pane.id, to })) return { thing: got.thing.id, from: got.pane.id, to }
    const fits = place ?? target.places.find(p => !cannot({ thing: got.thing.id, from: got.pane.id, to, place: p.id }))?.id
    return { thing: got.thing.id, from: got.pane.id, to, place: fits ?? target.places[0]?.id }
  }
  const refuses = (got: Got, wish: Wish) => { const t = view.panes.find(p => p.id === wish.to); return t?.type === 'bench' ? t.from !== got.pane.id ? 'Take it first' : bench.length >= t.places ? 'It is full' : null : t?.type === 'recipes' ? 'Nothing to do with it here' : got.pane.id === 'shop' && got.thing.why ? got.thing.why : cannot(wish) }
  function lift() {
    if (!drag || drag.ghost) return
    clearTimeout(drag.hold || undefined)
    const { got, from } = drag
    drag.ghost = make('div', 'items-ghost', icon(got.thing), drag.word = make('span')); drag.word.hidden = true
    doc.body.append(drag.ghost); from.classList.add('it-lifted'); root.classList.add('it-dragging')
    for (const el of root.querySelectorAll<HTMLElement>('[data-drop]')) {
      if (el.classList.contains('it-is-hero')) { for (const c of el.querySelectorAll<HTMLElement>('[data-place]')) { const w = wishAt(got, c); if (w && !refuses(got, w)) c.classList.add('it-can') } }
      else { const w = wishAt(got, el); if (w && !refuses(got, w)) el.classList.add('it-can') }
    }
    steer(drag.x, drag.y)
  }
  function steer(x: number, y: number) {
    if (!drag?.ghost) return
    drag.ghost.style.left = x + 'px'; drag.ghost.style.top = y + 'px'
    const under = doc.elementFromPoint(x, y), wish = wishAt(drag.got, under), why = wish && refuses(drag.got, wish)
    for (const el of root.querySelectorAll('.it-over')) el.classList.remove('it-over')
    drag.to = wish && !why ? wish : null
    if (drag.to) (under!.closest('[data-place]') ?? under!.closest('[data-drop]'))?.classList.add('it-over')
    const buys = wish && drag.got.pane.id === 'shop', word = why ?? (wish && (label?.(wish, drag.got.thing) ?? (buys && drag.got.thing.price !== undefined ? 'Buy for ' + drag.got.thing.price : wish.to === 'shop' ? 'Sell' : '')))
    drag.word!.hidden = !word; drag.word!.textContent = word || ''
    // Near the top or bottom of a list it scrolls along.
    const list = under?.closest<HTMLElement>('.it-grid,.it-rows,.it-rack'), r = list?.getBoundingClientRect()
    if (list && r) list.scrollTop += y < r.top + 26 ? -9 : y > r.bottom - 26 ? 9 : 0
  }
  function drop() { if (!drag) return; clearTimeout(drag.hold || undefined); drag.ghost?.remove(); drag.from.classList.remove('it-lifted'); root.classList.remove('it-dragging'); for (const el of root.querySelectorAll('.it-can,.it-over')) el.classList.remove('it-can', 'it-over'); drag = null }
  root.addEventListener('pointerdown', e => {
    dragged = false
    const from = (e.target as Element).closest<HTMLElement>('.it-cell[data-key],.it-row[data-key]'), got = from && at.get(from.dataset.key!)
    if (drag || !from || !got || e.button !== 0 || got.pane.type === 'recipes') return
    drag = { got, id: e.pointerId, x: e.clientX, y: e.clientY, from, ghost: null, word: null, hold: 0, to: null }
    if (e.pointerType !== 'mouse') drag.hold = setTimeout(lift, 190)
  }, opts)
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return
    if (!drag.ghost) {
      const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y)
      // A finger that goes up or down first is scrolling.
      if (e.pointerType !== 'mouse' && dy > 9 && dy >= dx) return drop()
      if (e.pointerType === 'mouse' ? Math.hypot(dx, dy) < 5 : dx < 9) return
      lift()
    }
    drag.x = e.clientX; drag.y = e.clientY; steer(e.clientX, e.clientY)
  }, opts)
  addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return
    const { to, ghost, got } = drag
    dragged = !!ghost; drop()
    if (to) { chosen = null; send(to) } else if (ghost && got) card()
  }, opts)
  addEventListener('pointercancel', e => { if (drag?.id === e.pointerId) drop() }, opts)
  // Once a thing is lifted the page must not scroll under it.
  root.addEventListener('touchmove', e => { if (drag?.ghost && e.cancelable) e.preventDefault() }, { ...opts, passive: false })
  root.addEventListener('contextmenu', e => { if (drag || (e.target as Element).closest('.it-cell')) e.preventDefault() }, opts)
  root.addEventListener('click', e => {
    if (dragged) { dragged = false; e.preventDefault(); return }
    const c = (e.target as Element).closest<HTMLElement>('.it-cell[data-key],.it-row[data-key]'), got = c && at.get(c.dataset.key!)
    if (got) choose(got.pane.id, got.thing.id)
  }, opts)
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (drag) { drop(); e.stopPropagation() } else if (close) { e.stopPropagation(); close() } return }
    const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]
    if (way) { e.preventDefault(); e.stopPropagation(); moveFocus(way[0], way[1], root) }
  }, opts)
  return {
    draw, root,
    /** What the player is looking at. */
    get chosen() { return chosen && at.get(keyOf(chosen.pane, chosen.id))?.thing || null },
    choose,
    dispose() { drop(); abort.abort(); root.remove() },
  }
}
