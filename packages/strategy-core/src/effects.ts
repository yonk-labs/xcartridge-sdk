// EffectModifier — data-driven stat changes. A tech, building, or upgrade is
// just a list of {stat, op, value}. Apply them to a base stat block.
// This is the alternative to a hardcoded effect switch: add content as DATA,
// never as code. Order is deterministic: set → add → mul → max.

export type Op = 'add' | 'mul' | 'set' | 'max'
export type Modifier<S extends string = string> = {
  stat: S
  op: Op
  value: number
  when?: (ctx: unknown) => boolean // optional conditional (e.g. only vs hard targets)
}

const ORDER: Record<Op, number> = { set: 0, add: 1, mul: 2, max: 3 }

/** Returns a copy of the stats with the active modifiers applied in the order set, add, mul, max. */
export const applyMods = <S extends string>(
  base: Record<S, number>,
  mods: Modifier<S>[],
  ctx?: unknown,
): Record<S, number> => {
  const out = { ...base }
  const active = mods.filter(m => !m.when || m.when(ctx)).sort((a, b) => ORDER[a.op] - ORDER[b.op])
  for (const m of active) {
    const cur = out[m.stat] ?? 0
    out[m.stat] =
      m.op === 'add' ? cur + m.value
      : m.op === 'mul' ? cur * m.value
      : m.op === 'set' ? m.value
      : Math.max(cur, m.value)
  }
  return out
}

// --- the substrate: layered, named modifier sources ------------------------
// Real games fold MANY sources onto a base (for example base →
// variant → tech → citation → commander). composeEffects applies each source in
// order (op-order within each), expands stat-group aliases, and reports which
// source changed what — the data a tooltip needs ("+1 def from Composite Armor").

/** A named bundle of modifiers from one origin (a tech, a variant, a trait). */
export type ModifierSource<S extends string = string> = { source: string; mods: Modifier<S>[] }

/** A modifier on a group stat expands to one per member, e.g. { atk: ['atkS','atkH','atkA'] }. */
export type StatGroups = Record<string, string[]>

export type ComposeResult<S extends string> = {
  stats: Record<S, number>
  /** per-source net change, in application order — for tooltips / debugging. */
  trace: { source: string; deltas: Partial<Record<S, number>> }[]
}

const expandGroups = <S extends string>(mods: Modifier<S>[], groups?: StatGroups): Modifier<S>[] =>
  !groups
    ? mods
    : mods.flatMap(m => {
        const members = groups[m.stat as string]
        return members ? members.map(s => ({ ...m, stat: s as S })) : [m]
      })

/**
 * Fold modifier sources onto `base` IN ORDER (each source sees the running result
 * of the previous — so source order matters: a ×2 source then a +5 source gives
 * (base×2)+5). Within a source, ops still apply set→add→mul→max. Contrast with
 * applyMods (one flat same-tier list).
 */
export const composeEffects = <S extends string>(
  base: Record<S, number>,
  sources: ModifierSource<S>[],
  opts: { ctx?: unknown; groups?: StatGroups } = {},
): ComposeResult<S> => {
  let stats = { ...base }
  const trace: ComposeResult<S>['trace'] = []
  for (const src of sources) {
    const before = stats
    stats = applyMods(stats, expandGroups(src.mods, opts.groups), opts.ctx)
    const deltas: Partial<Record<S, number>> = {}
    for (const k of Object.keys(stats) as S[]) if (stats[k] !== before[k]) deltas[k] = stats[k] - before[k]
    trace.push({ source: src.source, deltas })
  }
  return { stats, trace }
}
