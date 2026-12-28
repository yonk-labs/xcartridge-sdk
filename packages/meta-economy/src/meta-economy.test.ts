// Every test title names what it covers: earnings banked across runs (deaths count), the unlock
// gate, balance conservation (no double spend), the fixed reject reasons and their precedence,
// prerequisite chains, repeatable cost scaling (both kinds and the max cap), JSON persistence of the
// hub, purity, and the full loop: run, earn, buy, unlock visible next run.

import { describe, it, expect } from 'vitest'
import type { HubState, PurchasableDef } from './types.js'
import {
  createHub,
  timesOwned,
  isUnlocked,
  costOf,
  earn,
  canPurchase,
  purchase,
} from './meta-economy.js'

const vitality: PurchasableDef = {
  id: 'vitality',
  cost: { gems: 20 },
  grants: ['card:vitality'],
}

const powerUp: PurchasableDef = {
  id: 'power-up',
  cost: { gems: 50, keys: 1 },
  prereq: ['card:vitality'],
  grants: ['card:power-up'],
}

describe('earn — per-run earnings into the hub', () => {
  it('earnings persist and accumulate across simulated runs', () => {
    let hub = createHub()
    hub = earn(hub, { earnings: { gems: 12, keys: 1 } })
    hub = earn(hub, { earnings: { gems: 8 } })
    hub = earn(hub, { earnings: { gems: 3, keys: 1 } })
    expect(hub.currencies).toEqual({ gems: 23, keys: 2 })
  })

  it('deaths count: a failed run still banks its earnings', () => {
    const died: HubState = earn(createHub(), { earnings: { gems: 5 } }) // no win flag exists; every run end earns
    expect(died.currencies).toEqual({ gems: 5 })
  })

  it('run-granted unlocks join the unlocked set, deduped', () => {
    let hub = earn(createHub(), { unlocks: ['zone:2'] })
    hub = earn(hub, { unlocks: ['zone:2', 'zone:3'] })
    expect(hub.unlocked).toEqual(['zone:2', 'zone:3'])
  })

  it('an empty RunResults is a no-op', () => {
    const hub = createHub()
    expect(earn(hub, {})).toEqual(hub)
  })
})

describe('shop gates — verbatim reject reasons', () => {
  const rich: HubState = { currencies: { gems: 100, keys: 5 }, unlocked: [], purchases: [] }

  it('unlocks gate content: isUnlocked flips only after purchase grants', () => {
    expect(isUnlocked(rich, 'card:vitality')).toBe(false)
    const bought = purchase(rich, vitality)
    expect(isUnlocked(bought, 'card:vitality')).toBe(true)
    expect(isUnlocked(bought, 'card:power-up')).toBe(false)
  })

  it('rejects INSUFFICIENT <CURRENCY> naming the first short currency, uppercased', () => {
    const poor = earn(createHub(), { earnings: { gems: 10 } })
    const check = canPurchase(poor, vitality)
    expect(check).toEqual({ ok: false, reason: 'INSUFFICIENT GEMS' })
  })

  it('rejects ALREADY OWNED for a one-shot rebuy', () => {
    const bought = purchase(rich, vitality)
    expect(canPurchase(bought, vitality)).toEqual({ ok: false, reason: 'ALREADY OWNED' })
    expect(() => purchase(bought, vitality)).toThrow('ALREADY OWNED')
  })

  it('prereq chain enforced: PREREQ <ID> REQUIRED until the prereq is unlocked', () => {
    expect(canPurchase(rich, powerUp)).toEqual({
      ok: false,
      reason: 'PREREQ card:vitality REQUIRED',
    })
    const step1 = purchase(rich, vitality)
    expect(canPurchase(step1, powerUp)).toEqual({ ok: true, cost: { gems: 50, keys: 1 } })
    const step2 = purchase(step1, powerUp)
    expect(isUnlocked(step2, 'card:power-up')).toBe(true)
  })

  it('ALREADY OWNED takes precedence over INSUFFICIENT (order documented)', () => {
    const broke = purchase(rich, vitality)
    const drained: HubState = { ...broke, currencies: {} }
    expect(canPurchase(drained, vitality)).toEqual({ ok: false, reason: 'ALREADY OWNED' })
  })
})

describe('balance conservation — spent currency never double-spends', () => {
  it('sum(history costs) + current balance == total earned, across runs and buys', () => {
    let hub = createHub()
    hub = earn(hub, { earnings: { gems: 60, keys: 2 } })
    hub = earn(hub, { earnings: { gems: 40 } })
    hub = purchase(hub, vitality)
    hub = purchase(hub, powerUp)

    const spent: Record<string, number> = {}
    for (const p of hub.purchases)
      for (const [k, v] of Object.entries(p.cost)) spent[k] = (spent[k] ?? 0) + (v ?? 0)
    expect(hub.currencies.gems).toBe(100 - spent.gems!)
    expect(hub.currencies.keys).toBe(2 - spent.keys!)
    expect(hub.currencies).toEqual({ gems: 30, keys: 1 })
  })

  it('a rejected purchase leaves the state untouched — no silent deduction', () => {
    const poor = earn(createHub(), { earnings: { gems: 10 } })
    expect(canPurchase(poor, vitality).ok).toBe(false)
    expect(() => purchase(poor, vitality)).toThrow('INSUFFICIENT GEMS')
    expect(poor.currencies).toEqual({ gems: 10 })
    expect(poor.purchases).toEqual([])
  })
})

describe('repeatables — cost scales as defined', () => {
  const addRep: PurchasableDef = {
    id: 'stat-point',
    cost: { gems: 10 },
    grants: ['stat:+1'],
    repeatable: { cost: { kind: 'add', per: { gems: 5 } } },
  }
  const mulRep: PurchasableDef = {
    id: 'campfire',
    cost: { gems: 8, keys: 1 },
    grants: ['campfire:+1'],
    repeatable: { max: 3, cost: { kind: 'multiply', factor: 2 } },
  }

  it('add kind: cost(n) = cost + n·per, and purchases record what was paid', () => {
    let hub: HubState = { currencies: { gems: 100 }, unlocked: [], purchases: [] }
    expect(costOf(hub, addRep)).toEqual({ gems: 10 })
    hub = purchase(hub, addRep)
    expect(costOf(hub, addRep)).toEqual({ gems: 15 })
    hub = purchase(hub, addRep)
    expect(costOf(hub, addRep)).toEqual({ gems: 20 })
    expect(hub.purchases.map((p) => p.cost)).toEqual([{ gems: 10 }, { gems: 15 }])
    expect(hub.currencies).toEqual({ gems: 75 })
    expect(timesOwned(hub, 'stat-point')).toBe(2)
  })

  it('multiply kind: cost(n) = ceil(cost·factor^n), capped at max with MAXED OUT', () => {
    let hub: HubState = { currencies: { gems: 1000, keys: 10 }, unlocked: [], purchases: [] }
    const expected = [{ gems: 8, keys: 1 }, { gems: 16, keys: 2 }, { gems: 32, keys: 4 }]
    for (const cost of expected) {
      expect(costOf(hub, mulRep)).toEqual(cost)
      hub = purchase(hub, mulRep)
    }
    expect(canPurchase(hub, mulRep)).toEqual({ ok: false, reason: 'MAXED OUT' })
    expect(hub.currencies).toEqual({ gems: 944, keys: 3 })
  })

  it('multiply ceils per currency so costs stay integers', () => {
    const odd: PurchasableDef = {
      id: 'odd',
      cost: { gems: 3 },
      grants: ['g'],
      repeatable: { cost: { kind: 'multiply', factor: 1.5 } },
    }
    let hub: HubState = { currencies: { gems: 100 }, unlocked: [], purchases: [] }
    hub = purchase(hub, odd) // paid 3
    expect(costOf(hub, odd)).toEqual({ gems: 5 }) // ceil(4.5)
  })
})

describe('persistence seam — hub state is plain serializable data', () => {
  it('JSON round-trip preserves the hub exactly and it keeps working', () => {
    let hub = earn(createHub(), { earnings: { gems: 100, keys: 2 }, unlocks: ['zone:2'] })
    hub = purchase(hub, vitality)
    const revived: HubState = JSON.parse(JSON.stringify(hub))
    expect(revived).toEqual(hub)
    expect(isUnlocked(revived, 'card:vitality')).toBe(true)
    expect(canPurchase(revived, powerUp).ok).toBe(true)
  })

  it('purity: earn and purchase never mutate their inputs', () => {
    const hub = earn(createHub(), { earnings: { gems: 30 } })
    const snapshot = JSON.parse(JSON.stringify(hub))
    purchase(hub, vitality)
    earn(hub, { earnings: { keys: 1 } })
    canPurchase(hub, vitality)
    expect(hub).toEqual(snapshot)
  })
})

describe('full loop — run → earn → buy → unlock visible next run', () => {
  it('a death-funded purchase gates the next run’s content', () => {
    // Game-side content filter: what run N+1 may offer, read through the hub.
    const availableCards = (hub: HubState, pool: string[]) =>
      pool.filter((c) => isUnlocked(hub, c))

    const pool = ['card:vitality', 'card:power-up']
    let hub = createHub()
    expect(availableCards(hub, pool)).toEqual([])

    // Run 1 ends in death — still earns.
    hub = earn(hub, { earnings: { gems: 25 } })
    // Hub visit: buy the permanent unlock.
    hub = purchase(hub, vitality)
    expect(hub.currencies).toEqual({ gems: 5 })

    // Run 2 sees the unlock. Run 2 also dies — earnings accumulate again.
    expect(availableCards(hub, pool)).toEqual(['card:vitality'])
    hub = earn(hub, { earnings: { gems: 50, keys: 1 } })

    // Run 3: the prereq chain has opened all the way through.
    hub = purchase(hub, powerUp)
    expect(availableCards(hub, pool)).toEqual(['card:vitality', 'card:power-up'])
    expect(hub.currencies).toEqual({ gems: 5, keys: 0 })
  })
})
