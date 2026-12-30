// @vitest-environment jsdom
import { readdirSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { emptyInventory, transact, transactBatch, type Inventory, type Rules } from '../inventory/index.js'
import { cannotFor, iconAt, itemScreen, stepsFor, thingsIn, type Pane, type Thing } from '../rpg-ui/index.js'

const rules: Rules = { capacity: 3, vaultCapacity: 4, catalog: {
  sword: { name: 'Sword', slots: ['hand'], buy: 10, sell: 4 }, hat: { name: 'Hat', slots: ['head'], sell: 1 }, ore: { name: 'Ore', stack: 9, sell: 2 }, bar: { name: 'Bar', stack: 9, recipe: { ore: 2 } },
} }
const start = () => { let s = emptyInventory(12, { sword: 2, hat: 0, ore: 0 }); for (const [key, count] of [['sword', 1], ['hat', 1], ['ore', 5]] as const) s = done(s, { type: 'grant', key, count }); return s }
const done = (s: Inventory, a: Parameters<typeof transact>[2]) => { const r = transact(rules, s, a); if (!r.ok) throw Error(r.reason); return r.state }
const id = (s: Inventory, key: string) => s.items.find(i => i.key === key)!.id

describe('what a wish means for an inventory', () => {
  const play = (s: Inventory, wish: Parameters<typeof stepsFor>[1]) => { const r = transactBatch(rules, s, stepsFor(s, wish)); if (!r.ok) throw Error(r.reason); return r.state }
  it('wears, takes off, stores, takes, buys, sells and makes', () => {
    let s = start(); const sword = id(s, 'sword')
    s = play(s, { thing: sword, from: 'bag', to: 'hero', place: 'hand' }); expect(s.items.find(i => i.id === sword)!.slot).toBe('hand')
    s = play(s, { thing: sword, from: 'hero', to: 'vault' }); expect(s.items.find(i => i.id === sword)).toMatchObject({ place: 'vault' }); expect(s.items.find(i => i.id === sword)!.slot).toBeUndefined()
    s = play(s, { thing: sword, from: 'vault', to: 'hero', place: 'hand' }); expect(s.items.find(i => i.id === sword)).toMatchObject({ place: 'bag', slot: 'hand' })
    s = play(s, { thing: 'sword', from: 'shop', to: 'bag' }); expect(s.cash).toBe(2)
    s = play(s, { thing: id(s, 'hat'), from: 'bag', to: 'shop' }); expect(s.cash).toBe(3)
    s = play(s, { thing: 'bar', from: 'book', do: 'craft' }); expect(s.items.find(i => i.key === 'bar')!.count).toBe(1)
  })
  it('says why not, and changes nothing', () => {
    const s = start(), copy = structuredClone(s)
    expect(cannotFor(rules, s, { thing: id(s, 'ore'), from: 'bag', to: 'hero', place: 'head' })).toBe('Incompatible or broken gear')
    expect(cannotFor(rules, s, { thing: 'sword', from: 'shop', to: 'bag' })).toBe('No storage space')
    expect(cannotFor(rules, s, { thing: id(s, 'hat'), from: 'bag', to: 'bag' })).toBe('It is there already')
    expect(cannotFor(rules, s, { thing: 999, from: 'bag', to: 'vault' })).toBe('It is there already')
    expect(s).toEqual(copy)
  })
})

describe('the screen', () => {
  const open = (panes: (s: Inventory) => Pane[], s = start(), more = {}) => {
    const host = document.createElement('div'), asked = vi.fn(); document.body.replaceChildren(host)
    const screen = itemScreen(host, { cannot: w => cannotFor(rules, s, w), ask: asked, ...more }); screen.draw({ title: 'Pack', money: '$12', panes: panes(s) })
    return { host, asked, screen, s, named: (n: string) => host.querySelector<HTMLElement>(`[aria-label^="${n}"]`)!, acts: () => [...host.querySelectorAll('.it-card .it-btn')].map(b => b.textContent) }
  }
  const bag = (s: Inventory): Pane => ({ id: 'bag', type: 'grid', name: 'Pack', size: 3, things: thingsIn(rules, s, 'bag', () => ({})) })
  const hero = (thing?: Thing): Pane => ({ id: 'hero', type: 'hero', name: 'You', places: [{ id: 'hand', name: 'Hand', thing }, { id: 'head', name: 'Head' }] })
  it('offers only what the rules allow, and one press more does the first of it', () => {
    const { named, acts, asked, s } = open(s => [hero(), bag(s), { id: 'vault', type: 'grid', name: 'Chest', things: [] }])
    named('Ore').click(); expect(acts()).toEqual(['Store'])
    named('Sword').click(); expect(acts()).toEqual(['Wear', 'Store'])
    named('Sword').click(); expect(asked).toHaveBeenCalledExactlyOnceWith({ thing: id(s, 'sword'), from: 'bag', to: 'hero', place: 'hand' })
    // One tap too many does nothing. The next one does it again.
    named('Sword').click(); expect(asked).toHaveBeenCalledTimes(1); named('Sword').click(); expect(asked).toHaveBeenCalledTimes(2)
  })
  it('compares with what is worn, in words and signs and not only in colour', () => {
    const { host, named } = open(() => [hero({ id: 50, name: 'Knife', stats: { Damage: 9 } }), { id: 'bag', type: 'grid', name: 'Pack', things: [{ id: 1, name: 'Sword', stats: { Damage: 14, Speed: 1 } }] }], start(), { cannot: (w: { place?: string }) => w.place === 'hand' ? null : 'No' })
    named('Sword').click(); expect(host.querySelector('.it-card .it-stats')!.textContent).toBe('Damage 14 ▲ +5Speed 1 ▲ +1')
  })
  it('shows why something cannot be bought and never asks for it', () => {
    const { host, named, asked } = open(s => [{ id: 'shop', type: 'grid', name: 'Smith', things: [{ id: 'sword', name: 'Sword', price: '$10', why: 'You need $5 more' }] }, bag(s)])
    named('Sword').click(); named('Sword').click()
    expect(host.querySelector<HTMLButtonElement>('.it-card .it-btn')).toMatchObject({ disabled: true, textContent: 'Buy for $10' }); expect(host.querySelector('.it-card')!.textContent).toContain('You need $5 more'); expect(asked).not.toHaveBeenCalled()
  })
  it('puts what can be made now first', () => {
    const { host } = open(() => [{ id: 'book', type: 'recipes', name: 'Forge', recipes: [{ id: 'a', name: 'Anvil', needs: [{ name: 'Ore', have: 1, need: 9 }] }, { id: 'b', name: 'Bar', needs: [{ name: 'Ore', have: 5, need: 2 }] }] }])
    expect([...host.querySelectorAll('.it-row')].map(r => r.textContent)).toEqual(['BaBarReady to make', 'AnAnvil8 more ore'])
  })
  it('takes parts from the pack for the bench, never more than there are, and gives them back', () => {
    const { host, named, asked, s } = open(s => [{ id: 'bench', type: 'bench', name: 'Bench', places: 3, from: 'bag', mix: t => t.length === 2 ? { id: 'bar', name: 'Bar' } : null }, bag(s)])
    named('Hat').click(); named('Hat').click(); expect(named('Hat')).toBeNull()
    host.querySelector<HTMLElement>('.it-bench .it-cell')!.click(); expect(named('Hat')).not.toBeNull()
    named('Ore').click(); named('Ore').click(); named('Ore').click()
    expect(host.querySelector('.it-out')!.getAttribute('aria-label')).toBe('Makes Bar')
    ;[...host.querySelectorAll('button')].find(b => b.textContent === 'Mix')!.click()
    expect(asked).toHaveBeenLastCalledWith({ thing: 'bar', from: 'bench', do: 'mix', parts: [id(s, 'ore'), id(s, 'ore')] })
  })
  it('keeps the keyboard when the thing it was on is gone', () => {
    const { host, named, screen, s } = open(s => [bag(s)])
    named('Hat').focus(); screen.draw({ title: 'Pack', panes: [bag({ ...s, items: s.items.filter(i => i.key !== 'hat') })] })
    expect(host.contains(document.activeElement)).toBe(true)
  })
  it('writes names as text, never as page code', () => {
    const { host } = open(() => [{ id: 'bag', type: 'grid', name: '<img src=x>', things: [{ id: 1, name: '<b>x</b>', text: '<i>y</i>' }] }])
    expect(host.querySelector('img,h3 b')).toBeNull()
  })
})
it('has an icon for every name in the docs', () => {
  const files = readdirSync('sdk/rpg-ui/icons'); expect(files.length).toBe(96); expect(iconAt('./art/icons/')('sword')).toContain('./art/icons/sword.webp'); expect(files).toContain('sword.webp')
})
