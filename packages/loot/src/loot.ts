// Loot: kill-driven drop tables, rarity tiers, and prefix/suffix affix rolls.
//
// "What drops when this dies, and what is rolled onto it?" Useful for:
//   - ARPG kill/chest loot (rarity plus affixes)
//   - Roguelike/roguelite reward drops (boss chest, room clear)
//   - Any weighted "roll a thing, roll its quality, roll its modifiers" loop
//
// It answers "an entity died or a chest opened: what ITEMS fall out, at what rarity, carrying which
// rolled affixes". It does not decide what spawns in an encounter.
//
// ── STREAM SEPARATION IS A CONSTRUCTION RULE, NOT AN OPTION ────────────────
// Loot rolls run on their own mulberry32 stream. If they shared the sim's RNG, adding or removing a
// drop would shift every later sim roll and break replays. There is no API that accepts a caller's
// general-purpose rng: construct a `LootRoller` with its own `seed` (or a `lootRng` you created for
// loot alone), and every roll draws from that private stream. If your sim has an rng, do not hand
// it in here.
//
// Pure, with no dependencies. All state is plain serializable; a roller is fully determined by
// (config, seed-or-state, call sequence).

// ─────────────────────────────────────────────────────────────────────────────
// Data shapes (all plain JSON-serializable)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A rarity tier. `order` makes tiers comparable (0 = most common). Rarity gates affix count
 * through `affixCount`, for example "normal has none, rare has 4 to 6".
 */
export type RarityTier = {
  id: string
  /** Relative weight in the rarity roll. 0 disables the tier. */
  weight: number
  /** Ordering key: lower = more common. Used for compare/sort, not rolling. */
  order: number
  /** Inclusive affix-count range for a dropped item of this rarity. */
  affixCount: { min: number; max: number }
}

/** A base item an affix roll can land on. `slot` is the equipment-slot key
 *  affix slot restrictions match against. */
export type ItemBase = {
  id: string
  slot: string
  tags?: string[]
}

/** One affix in the prefix/suffix pool. Affixes are data, not code. */
export type Affix = {
  id: string
  kind: 'prefix' | 'suffix'
  /** Equipment slots this affix may roll on. Absent = any slot. */
  slots?: string[]
  /** Stats this affix modifies: stat id → scale applied to the rolled value
   *  (e.g. { attackPower: 1 } or { armor: 1, stamina: 0.5 }). */
  statModifiers: Record<string, number>
  /** Inclusive range the affix's rolled value is clamped into. */
  valueRange: { min: number; max: number }
  /** Relative weight within its kind+slot-eligible pool. 0 disables. */
  weight: number
  tags?: string[]
}

/** A weighted row in a drop table. */
export type DropEntry = {
  /** ItemBase id this entry drops. */
  itemId: string
  weight: number
  /** Inclusive quantity range; defaults to exactly 1. */
  quantity?: { min: number; max: number }
}

/** A drop table bound to a source: a monster tier, a zone, a chest kind. */
export type DropTable = {
  id: string
  /** What rolls against this table (e.g. { kind: 'monster', id: 'tier-2' }).
   *  Free-form; the caller maps kills/chests to tables. */
  source?: { kind: string; id?: string }
  /** Probability that a roll produces anything at all (default 1). */
  dropChance?: number
  entries: DropEntry[]
}

export type LootConfig = {
  bases: ItemBase[]
  rarities: RarityTier[]
  affixes: Affix[]
  tables: DropTable[]
}

// ─────────────────────────────────────────────────────────────────────────────
// Rolled results (plain serializable)
// ─────────────────────────────────────────────────────────────────────────────

export type RolledAffix = {
  affixId: string
  kind: 'prefix' | 'suffix'
  /** The raw rolled value, clamped into the affix's valueRange. */
  value: number
  /** Resolved per-stat magnitudes: statId → value * scale. */
  stats: Record<string, number>
}

export type RolledItem = {
  itemId: string
  slot: string
  rarity: string
  affixes: RolledAffix[]
  quantity: number
}

/** A drop roll result: the items that fell out (empty when dropChance missed). */
export type DropResult = {
  tableId: string
  items: RolledItem[]
}

// ─────────────────────────────────────────────────────────────────────────────
// Validation / parsing
// ─────────────────────────────────────────────────────────────────────────────

/** Validate a LootConfig. Throws Error listing every violation found. */
export const assertValidLootConfig = (config: LootConfig): void => {
  const errs: string[] = []
  const seen = (what: string, ids: Set<string>, id: string) => {
    if (!id) errs.push(`${what}: id is required`)
    else if (ids.has(id)) errs.push(`duplicate ${what} id: ${id}`)
    else ids.add(id)
  }

  const baseIds = new Set<string>()
  for (const b of config.bases) {
    seen('base', baseIds, b.id)
    if (!b.slot) errs.push(`base ${b.id}: slot is required`)
  }

  const rarityIds = new Set<string>()
  for (const r of config.rarities) {
    seen('rarity', rarityIds, r.id)
    if (!(r.weight >= 0) || !Number.isFinite(r.weight)) {
      errs.push(`rarity ${r.id}: weight must be a non-negative finite number`)
    }
    if (!Number.isInteger(r.order)) errs.push(`rarity ${r.id}: order must be an integer`)
    if (r.affixCount.min < 0 || r.affixCount.max < r.affixCount.min) {
      errs.push(`rarity ${r.id}: affixCount must satisfy 0 <= min <= max`)
    }
  }
  if (![...config.rarities].some((r) => r.weight > 0)) {
    errs.push('rarities: no positive-weight tier — every rarity roll would be empty')
  }

  const affixIds = new Set<string>()
  for (const a of config.affixes) {
    seen('affix', affixIds, a.id)
    if (a.kind !== 'prefix' && a.kind !== 'suffix') {
      errs.push(`affix ${a.id}: kind must be 'prefix' or 'suffix'`)
    }
    if (Object.keys(a.statModifiers).length === 0) {
      errs.push(`affix ${a.id}: statModifiers must name at least one stat`)
    }
    if (!(a.valueRange.max >= a.valueRange.min)) {
      errs.push(`affix ${a.id}: valueRange must satisfy min <= max`)
    }
    if (!(a.weight >= 0) || !Number.isFinite(a.weight)) {
      errs.push(`affix ${a.id}: weight must be a non-negative finite number`)
    }
  }

  const tableIds = new Set<string>()
  for (const t of config.tables) {
    seen('table', tableIds, t.id)
    if (t.dropChance !== undefined && !(t.dropChance > 0 && t.dropChance <= 1)) {
      errs.push(`table ${t.id}: dropChance must be in (0, 1]`)
    }
    if (!t.entries.some((e) => e.weight > 0)) {
      errs.push(`table ${t.id}: no positive-weight entries — every roll would be empty`)
    }
    for (const e of t.entries) {
      if (!baseIds.has(e.itemId)) errs.push(`table ${t.id}: unknown itemId ${e.itemId}`)
      if (e.quantity && (e.quantity.min < 1 || e.quantity.max < e.quantity.min)) {
        errs.push(`table ${t.id} entry ${e.itemId}: quantity must satisfy 1 <= min <= max`)
      }
    }
  }

  if (errs.length > 0) {
    throw new Error(`assertValidLootConfig — ${errs.length} violation(s):\n  - ${errs.join('\n  - ')}`)
  }
}

/** Parse JSON into a LootConfig. Throws on shape violations. */
export const parseLootConfig = (input: unknown): LootConfig => {
  if (!isObject(input)) throw new Error('parseLootConfig: input must be an object')
  const req = <T>(k: string): T[] => {
    const v = input[k]
    if (!Array.isArray(v)) throw new Error(`parseLootConfig: ${k} must be an array`)
    return v as T[]
  }
  const config: LootConfig = {
    bases: req<ItemBase>('bases'),
    rarities: req<RarityTier>('rarities'),
    affixes: req<Affix>('affixes'),
    tables: req<DropTable>('tables'),
  }
  assertValidLootConfig(config)
  return config
}

// ─────────────────────────────────────────────────────────────────────────────
// The roller — owns its stream by construction
// ─────────────────────────────────────────────────────────────────────────────

export type LootRollerSource =
  /** Fresh run, fresh stream. Deterministic for a given seed + call sequence. */
  | { seed: number }
  /** Bring your own stream ONLY if it is dedicated to loot — never the sim's
   *  rng (see header). The name is the reminder. */
  | { lootRng: () => number }
  /** Restore a stream snapshot from `roller.state()`. */
  | { state: number }

export type LootRoller = {
  /** Roll one drop event (a kill, a chest open) against a table. */
  rollDrop: (tableId: string) => DropResult
  /** Roll a single item directly (no table): pick rarity and affixes for a
   *  base. `rarityId` pins the tier instead of rolling it. */
  rollItem: (baseId: string, rarityId?: string) => RolledItem
  /** Current private-stream state: plain number, serializable. Pass back via
   *  `{ state }` to resume the exact stream position. */
  state: () => number | null
}

/**
 * Construct a loot roller with its own RNG stream. There is deliberately no way to pass in the
 * sim's rng, so drops can never shift a replay.
 */
export const makeLootRoller = (config: LootConfig, source: LootRollerSource): LootRoller => {
  assertValidLootConfig(config)

  let rngState: number | null = null
  let rng: () => number
  if ('lootRng' in source) {
    rng = source.lootRng
  } else {
    rngState = 'seed' in source ? source.seed >>> 0 : source.state >>> 0
    rng = () => {
      // mulberry32, the same generator as packages/common makeRng, inlined to keep this package
      // dependency-free. The stream is PRIVATE to this roller.
      rngState = (rngState! + 0x6d2b79f5) | 0
      let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  const baseById = new Map(config.bases.map((b) => [b.id, b]))
  const rarityById = new Map(config.rarities.map((r) => [r.id, r]))
  const tableById = new Map(config.tables.map((t) => [t.id, t]))
  const affixById = new Map(config.affixes.map((a) => [a.id, a]))

  const intIn = (lo: number, hi: number): number => lo + Math.floor(rng() * (hi - lo + 1))

  const weightedPick = <T extends { weight: number }>(rows: T[]): T | null => {
    const active = rows.filter((r) => r.weight > 0)
    if (active.length === 0) return null
    const total = active.reduce((s, r) => s + r.weight, 0)
    let roll = rng() * total
    for (const row of active) {
      roll -= row.weight
      if (roll <= 0) return row
    }
    return active[active.length - 1]!
  }

  const rollRarity = (): RarityTier => weightedPick(config.rarities)!

  const rollAffixes = (base: ItemBase, rarity: RarityTier): RolledAffix[] => {
    const count = intIn(rarity.affixCount.min, rarity.affixCount.max)
    const out: RolledAffix[] = []
    const used = new Set<string>()
    for (let i = 0; i < count; i++) {
      // Coin-flip the kind per slot: one rng draw per pick, so the call
      // sequence stays deterministic.
      const flipped: 'prefix' | 'suffix' = rng() < 0.5 ? 'prefix' : 'suffix'
      const eligibleFor = (kind: 'prefix' | 'suffix') =>
        config.affixes.filter(
          (a) =>
            a.kind === kind &&
            a.weight > 0 &&
            !used.has(a.id) &&
            (a.slots === undefined || a.slots.includes(base.slot)),
        )
      // If the flipped kind's pool is exhausted, fall back to the other kind —
      // an affix slot only goes unfilled when BOTH pools are exhausted.
      const picked =
        weightedPick(eligibleFor(flipped)) ??
        weightedPick(eligibleFor(flipped === 'prefix' ? 'suffix' : 'prefix'))
      if (!picked) continue // total eligible pool exhausted — fewer affixes than max
      used.add(picked.id)
      const raw = picked.valueRange.min + rng() * (picked.valueRange.max - picked.valueRange.min)
      const value = clamp(raw, picked.valueRange.min, picked.valueRange.max)
      const stats: Record<string, number> = {}
      for (const [stat, scale] of Object.entries(picked.statModifiers)) {
        stats[stat] = value * scale
      }
      out.push({ affixId: picked.id, kind: picked.kind, value, stats })
    }
    return out
  }

  const rollItem = (baseId: string, rarityId?: string): RolledItem => {
    const base = baseById.get(baseId)
    if (!base) throw new Error(`rollItem: unknown base id ${baseId}`)
    const rarity = rarityId === undefined ? rollRarity() : rarityById.get(rarityId)
    if (!rarity) throw new Error(`rollItem: unknown rarity id ${rarityId}`)
    return {
      itemId: base.id,
      slot: base.slot,
      rarity: rarity.id,
      affixes: rollAffixes(base, rarity),
      quantity: 1,
    }
  }

  const rollDrop = (tableId: string): DropResult => {
    const table = tableById.get(tableId)
    if (!table) throw new Error(`rollDrop: unknown table id ${tableId}`)
    const items: RolledItem[] = []
    if (rng() < (table.dropChance ?? 1)) {
      const entry = weightedPick(table.entries)
      if (entry) {
        const quantity = entry.quantity ? intIn(entry.quantity.min, entry.quantity.max) : 1
        const item = rollItem(entry.itemId)
        items.push({ ...item, quantity })
      }
    }
    return { tableId, items }
  }

  return {
    rollDrop,
    rollItem,
    state: () => rngState,
  }
}

/** Order rarity tiers most-common-first (by `order`, then id for stability). */
export const orderRarities = (rarities: RarityTier[]): RarityTier[] =>
  [...rarities].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))

// ─────────────────────────────────────────────────────────────────────────────
// Internals
// ─────────────────────────────────────────────────────────────────────────────

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x)
