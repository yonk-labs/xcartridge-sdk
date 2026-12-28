// ResourceLedger: typed resource balances and threshold-gated spend.
// Pure functions over a plain bag. Resource keys are yours (gold, food, rp, …).
// A record and a few functions: no class and no per-side state. Wrap it yourself if you want sides.

export type Bag<K extends string = string> = Partial<Record<K, number>>

export const get = <K extends string>(bag: Bag<K>, k: K): number => bag[k] ?? 0

export const canAfford = <K extends string>(bag: Bag<K>, cost: Bag<K>): boolean =>
  Object.entries(cost).every(([k, v]) => get(bag, k as K) >= (v as number))

/** Returns a NEW bag = bag + delta (delta values may be negative). Input untouched. */
export const add = <K extends string>(bag: Bag<K>, delta: Bag<K>): Bag<K> => {
  const out: Bag<K> = { ...bag }
  for (const [k, v] of Object.entries(delta)) out[k as K] = get(out, k as K) + (v as number)
  return out
}

/** Deduct cost. Throws if unaffordable — check canAfford first (or catch). */
export const pay = <K extends string>(bag: Bag<K>, cost: Bag<K>): Bag<K> => {
  if (!canAfford(bag, cost)) throw new Error('strategy-core/ledger: insufficient funds')
  const neg: Bag<K> = {}
  for (const [k, v] of Object.entries(cost)) neg[k as K] = -(v as number)
  return add(bag, neg)
}

/** Refund a fraction of a cost (e.g. cancelling a build). Floors per-resource. */
export const refund = <K extends string>(bag: Bag<K>, cost: Bag<K>, rate = 0.8): Bag<K> => {
  const back: Bag<K> = {}
  for (const [k, v] of Object.entries(cost)) back[k as K] = Math.floor((v as number) * rate)
  return add(bag, back)
}

// --- bounded currencies (for example command points kept in [60,120]) ---------

/** Per-key clamp bands. Keys without an entry are unbounded. */
export type Bounds<K extends string = string> = Partial<Record<K, { min?: number; max?: number }>>

/** Clamp every bounded key into its band. Absent bounded keys materialize at
 * the floor (an empty bag with cp:[60,120] holds 60 cp, not 0). Pure. */
export const clampBag = <K extends string>(bag: Bag<K>, bounds: Bounds<K>): Bag<K> => {
  const out: Bag<K> = { ...bag }
  for (const [k, b] of Object.entries(bounds) as [K, { min?: number; max?: number }][]) {
    if (!b) continue
    out[k] = Math.min(b.max ?? Infinity, Math.max(b.min ?? -Infinity, get(out, k)))
  }
  return out
}

/** add() then clamp — the bounded-currency workhorse: gains and spends never
 * leave the band. */
export const addClamped = <K extends string>(bag: Bag<K>, delta: Bag<K>, bounds: Bounds<K>): Bag<K> =>
  clampBag(add(bag, delta), bounds)

// --- nested sub-bags (grouped resources: { gold: 5, x: { bio: 2 } }) ---------
// One nesting level, handled by ADAPTERS instead of a parallel nested API:
// flatten to dotted keys, run any ledger fn, nest back.

export type NestedBag = Record<string, number | Record<string, number>>

/** { gold: 5, x: { bio: 2 } } → { gold: 5, 'x.bio': 2 }. One level only. */
export const flattenBag = (nested: NestedBag, sep = '.'): Bag => {
  const out: Bag = {}
  for (const [k, v] of Object.entries(nested)) {
    if (typeof v === 'number') {
      if (k.includes(sep)) throw new Error(`strategy-core/ledger: scalar key "${k}" contains the separator "${sep}"`)
      out[k] = v
    } else {
      for (const [sub, n] of Object.entries(v)) {
        if (typeof n !== 'number') throw new Error(`strategy-core/ledger: "${k}${sep}${sub}" nests deeper than one level`)
        out[`${k}${sep}${sub}`] = n
      }
    }
  }
  return out
}

/** Inverse of flattenBag. Throws if a key is both scalar and sub-bag. */
export const nestBag = (flat: Bag, sep = '.'): NestedBag => {
  const out: NestedBag = {}
  for (const [k, v] of Object.entries(flat)) {
    const i = k.indexOf(sep)
    if (i < 0) {
      if (typeof out[k] === 'object') throw new Error(`strategy-core/ledger: ambiguous key "${k}" is both scalar and sub-bag`)
      out[k] = v ?? 0
    } else {
      const group = k.slice(0, i)
      const sub = k.slice(i + sep.length)
      if (typeof out[group] === 'number') throw new Error(`strategy-core/ledger: ambiguous key "${group}" is both scalar and sub-bag`)
      const g = (out[group] ??= {}) as Record<string, number>
      g[sub] = v ?? 0
    }
  }
  return out
}

/** One group's sub-bag out of a flattened bag: subBag({'x.bio':2, gold:5}, 'x') → { bio: 2 }. */
export const subBag = (flat: Bag, group: string, sep = '.'): Bag => {
  const out: Bag = {}
  const prefix = group + sep
  for (const [k, v] of Object.entries(flat)) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v ?? 0
  return out
}
