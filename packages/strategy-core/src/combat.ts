// Combat resolver — attacker vs defender → damage → casualties. Configurable,
// because combat is the system games disagree on most:
//  - situational modifiers (terrain cover, flanking, entrench) are Modifiers,
//    applied to the combatants' stats via the same effects engine as tech.
//  - the DAMAGE CURVE is pluggable: a clean ratio default, or your own (e.g.
//    typed attack-vs-armor-class rock-paper-scissors).
//  - determinism is opt-in: no rng = deterministic (replay-safe); pass rng +
//    variance for dice-like spread.

import { type Modifier, type ModifierSource, type ComposeResult, applyMods, composeEffects } from './effects.js'

/** A combatant: hp + a stat bag (expects at least `attack` / `defense`), plus an
 * OPTIONAL typed loadout (weapons/armor) for multi-channel damage (see resolveSalvo). */
export type Unit = {
  hp: number
  stats?: Record<string, number>
  weapons?: Weapon[]
  armor?: ArmorProfile
  /** True when an empty `weapons` array means "no weapon can fire", not legacy scalar fallback. */
  typed?: boolean
}

// --- typed weapon-vs-armor vocabulary (opt-in; the scalar/channel paths ignore it) ---
// A second, narrower way to describe a loadout: instead of free-string channels,
// a weapon declares ONE damage nature, the domains it can engage, and a two-point
// power curve (vs soft / vs hard). Games that don't use it pay nothing — every
// field is optional and the channel path below is untouched.
export type DamageNature = 'ballistic' | 'energy' | 'explosive'
export type TargetDomain = 'ground' | 'naval' | 'air' | 'space'
export type ArmorClass = 'soft' | 'hard'
export type NatureVector = Record<DamageNature, number>

/** A weapon deals damage across named channels, optionally more/less effective vs
 * target classes. `count` = how many of this weapon fire (3 cannons).
 * A weapon carrying `nature` + `targets` + `power` instead resolves on the TYPED
 * path (domain gate → armor-class power → nature defense); anything else falls
 * back to `channels`. */
export type Weapon = {
  id?: string // optional content/component id for diagnostics and UI labels
  channels?: Record<string, number> // damage per channel, e.g. { ballistic: 40, energy: 0 }
  vsTags?: Record<string, number> // effectiveness × per target tag, e.g. { hard: 1.5, air: 0 }
  count?: number // default 1
  nature?: DamageNature // typed path: what KIND of damage this deals
  targets?: TargetDomain[] // typed path: domains it can engage at all (else it can't fire)
  power?: { vsSoft: number; vsHard: number } // typed path: power against each armor class
  range?: number // tiles it can reach; default 1 (see weaponsAtRange)
}

/** Defensive profile: per-channel resistance (0..1) + flat soak, and target tags
 * the weapons' vsTags key off (hard/soft, air/ground, shielded…). `def`/`armorClass`/
 * `domain` are the typed path's counterparts to flat/tags. */
export type ArmorProfile = {
  resist?: Record<string, number> // fraction mitigated per channel, e.g. { ballistic: 0.5, explosive: 0 }
  flat?: Record<string, number> // flat reduction per channel, applied before resist
  tags?: string[] // target classes, e.g. ['hard','ground','shielded']
  def?: NatureVector // typed path: flat reduction per damage nature (takes precedence over flat)
  armorClass?: ArmorClass // typed path: which half of a weapon's power curve applies
  domain?: TargetDomain // typed path: the domain a weapon must be able to target
}

export type AttackContext = {
  attackerMods?: Modifier[] // flanking, tech, morale → applied to attacker stats (flat, unordered)
  defenderMods?: Modifier[] // terrain cover, entrench → applied to defender stats (flat, unordered)
  // Staged alternative to *Mods: ORDERED named contributors (terrain → fort →
  // city → entrench → tags → tech, …), folded via composeEffects so each result
  // carries a per-source trace (the data a tooltip needs: "+15 def from City").
  // Takes precedence over attackerMods/defenderMods when given.
  attackerSources?: ModifierSource[]
  defenderSources?: ModifierSource[]
  rng?: () => number // 0..1; omit for deterministic
  variance?: number // ± fraction applied via rng (e.g. 0.15 = ±15%)
  damage?: (atk: number, def: number, units: { attacker: Unit; defender: Unit }) => number
}

export type AttackResult = {
  effectiveAttack: number
  effectiveDefense: number
  damage: number
  defender: Unit // updated copy (hp reduced, floored at 0)
  destroyed: boolean
  /** set by survivalRoll when a destroyed defender clung on at 1 hp */
  survived?: boolean
  attackerTrace?: ComposeResult<string>['trace'] // present iff attackerSources was used
  defenderTrace?: ComposeResult<string>['trace'] // present iff defenderSources was used
}

/** Default curve: attacker power mitigated by defense. 50 vs 50 → 25; 100 vs 50 → 66. */
export const defaultDamage = (atk: number, def: number): number =>
  atk + def <= 0 ? 0 : Math.round((atk * atk) / (atk + def))

const effStats = (
  unit: Unit,
  mods: Modifier[] | undefined,
  sources: ModifierSource[] | undefined,
): { value: Record<string, number>; trace?: ComposeResult<string>['trace'] } => {
  const base = { attack: 0, defense: 0, ...unit.stats }
  if (sources) {
    const { stats, trace } = composeEffects(base, sources)
    return { value: stats, trace }
  }
  return { value: applyMods(base, mods ?? []) }
}

/** One-directional strike: attacker hits defender. Pure (given a pure/absent rng). */
export const resolveAttack = (attacker: Unit, defender: Unit, ctx: AttackContext = {}): AttackResult => {
  const atk = effStats(attacker, ctx.attackerMods, ctx.attackerSources)
  const def = effStats(defender, ctx.defenderMods, ctx.defenderSources)
  const effAtk = atk.value['attack'] ?? 0
  const effDef = def.value['defense'] ?? 0
  let dmg = (ctx.damage ?? defaultDamage)(effAtk, effDef, { attacker, defender })
  if (ctx.rng && ctx.variance) dmg = Math.round(dmg * (1 + ctx.variance * (2 * ctx.rng() - 1)))
  dmg = Math.max(0, dmg)
  const hp = defender.hp - dmg
  return {
    effectiveAttack: effAtk,
    effectiveDefense: effDef,
    damage: dmg,
    defender: { ...defender, hp: Math.max(0, hp) },
    destroyed: hp <= 0,
    attackerTrace: atk.trace,
    defenderTrace: def.trace,
  }
}

export type BattleResult = {
  attacker: Unit // updated (may have taken counter damage)
  defender: Unit // updated
  attackerToDefender: AttackResult
  defenderToAttacker?: AttackResult // present iff the defender survived and countered
}

/** Attack multiplier for one side of an exchange: a constant, or a function of
 * the defender before/after the initial strike (see hpScale). */
export type ExchangeScale = number | ((before: Unit, after: Unit) => number)

const scaledCtx = (ctx: AttackContext, scale: number): AttackContext =>
  scale === 1
    ? ctx
    : ctx.attackerSources
      ? { ...ctx, attackerSources: [...ctx.attackerSources, { source: 'exchange', mods: [{ stat: 'attack', op: 'mul', value: scale }] }] }
      : { ...ctx, attackerMods: [...(ctx.attackerMods ?? []), { stat: 'attack', op: 'mul', value: scale }] }

/**
 * A full exchange: attacker strikes; if the defender survives and `counter` isn't disabled, it
 * strikes back with roles and mods swapped. `strikeScale`/`counterScale` multiply each side's attack
 * (pass `counterScale: hpScale` for retaliation proportional to remaining strength).
 * The counter swaps the two mod lists, which suits symmetric terrain. Games that need asymmetric
 * counter rules call resolveAttack twice themselves.
 */
export const resolveBattle = (
  attacker: Unit,
  defender: Unit,
  ctx: AttackContext & { counter?: boolean; strikeScale?: number; counterScale?: ExchangeScale } = {},
): BattleResult => {
  const a2d = resolveAttack(attacker, defender, scaledCtx(ctx, ctx.strikeScale ?? 1))
  if (a2d.destroyed || ctx.counter === false) {
    return { attacker, defender: a2d.defender, attackerToDefender: a2d }
  }
  const counterScale = typeof ctx.counterScale === 'function' ? ctx.counterScale(defender, a2d.defender) : ctx.counterScale ?? 1
  const swapped: AttackContext = {
    ...ctx,
    attackerMods: ctx.defenderMods,
    defenderMods: ctx.attackerMods,
    attackerSources: ctx.defenderSources,
    defenderSources: ctx.attackerSources,
  }
  const d2a = resolveAttack(a2d.defender, attacker, scaledCtx(swapped, counterScale))
  return { attacker: d2a.defender, defender: a2d.defender, attackerToDefender: a2d, defenderToAttacker: d2a }
}

// --- common modifier constructors (build the situational mods as data) -------
export const cover = (amount: number): Modifier => ({ stat: 'defense', op: 'add', value: amount })
/** Returns a modifier that adds a flat amount of defense. */
export const entrench = (amount: number): Modifier => ({ stat: 'defense', op: 'add', value: amount })
/** Returns a modifier that multiplies attack by one plus the bonus. */
export const flank = (bonus: number): Modifier => ({ stat: 'attack', op: 'mul', value: 1 + bonus })

/**
 * Support fire: the strongest `max` supporters (all, if omitted) each contribute `factor` × their
 * `stat` (default attack), summed and rounded into ONE named 'support' source. Feed into
 * attackerSources for offensive support or defenderSources (with stat: 'defense') for defensive
 * fire.
 */
export const supportFire = (
  supporters: Unit[],
  opts: { factor?: number; stat?: string; max?: number } = {},
): ModifierSource => {
  const factor = opts.factor ?? 0.5
  const stat = opts.stat ?? 'attack'
  const values = supporters.map(s => s.stats?.[stat] ?? 0).sort((a, b) => b - a)
  const capped = opts.max === undefined ? values : values.slice(0, opts.max)
  const total = Math.round(capped.reduce((sum, v) => sum + v * factor, 0))
  return { source: 'support', mods: total === 0 ? [] : [{ stat, op: 'add', value: total }] }
}

/** Remaining-strength fraction for counterScale: after.hp / before.hp (0 for a dead baseline). */
export const hpScale = (before: Unit, after: Unit): number => (before.hp <= 0 ? 0 : after.hp / before.hp)

/**
 * Combined-arms multiplier for a force: **+35% for 2 distinct member ROLES present, +60% for 3+.**
 * A force that is all one role, or has 1 member or none, gets 1.0 (no bonus).
 * Takes only each member's `role` tag, a string the caller supplies, so combat.ts stays decoupled
 * from any game's unit types. The strings can mean branches (infantry/armor/artillery/air), domains
 * (ground/naval/air) or anything else; only the count of DISTINCT ones matters.
 *
 * Key this on the axis your force can actually vary. If every army is ground-only, keying on domain
 * leaves the bonus permanently inert, while role still varies inside one domain.
 */
export const combinedArms = (members: { role: string }[]): number => {
  const distinct = new Set(members.map(m => m.role)).size
  if (distinct >= 3) return 1.6
  if (distinct >= 2) return 1.35
  return 1.0
}

// --- army engagement: small-force combined-arms resolution -------------------
// A force fights as ONE: its members' stats are SUMMED and firepower is scaled by combinedArms
// (role diversity), so a few strong units out-punch a weak swarm. Pure and deterministic (no rng).
// Sized for small stacks (3 vs 3), but nothing here caps the count.

/** A member of a force: a combat `Unit` plus its combined-arms `role` tag (a caller-supplied
 * string — see combinedArms) . A lone/loose unit is simply a 1-member force. */
export type ArmyMember = Unit & { role?: string }

/** Situational folds: flat defense from terrain cover / fortification, added to a side's
 * combined defense. Both default to 0 (no cover). */
export type ArmyEngagementOpts = {
  attackerCover?: number
  defenderCover?: number
}

export type ArmyEngagementResult = {
  attackers: ArmyMember[] // updated copies (hp reduced by the counter), ORIGINAL order
  defenders: ArmyMember[] // updated copies (hp reduced by the strike), ORIGINAL order
  attackerFirepower: number // A = combinedArms(attackers) × Σ attack
  defenderFirepower: number // counter firepower from the SURVIVING defenders (0 if wiped)
  attackerDefense: number // Σ defense (+ attackerCover)
  defenderDefense: number // Σ defense (+ defenderCover)
  strikeDamage: number // dealt to the defender force
  counterDamage: number // dealt back to the attacker force (0 if the defenders were wiped)
  attackerLosses: number // members destroyed
  defenderLosses: number
  winner: 'attacker' | 'defender' | 'draw'
}

const memberAttack = (m: ArmyMember): number => m.stats?.attack ?? 0
const memberDefense = (m: ArmyMember): number => m.stats?.defense ?? 0
/** Focus-fire priority: kill the highest-value unit first (attack + defense). */
const memberStrength = (m: ArmyMember): number => memberAttack(m) + memberDefense(m)

/** Combined firepower: Σ members' attack × the combined-arms diversity multiplier, each
 * member's attack first scaled by its MEAN typed effectiveness against the target force
 * (1 for members without a typed loadout — see weaponEffectiveness). A missing `role` is
 * treated as 'infantry', so an untagged force is homogeneous → no bonus by default. */
const forceFirepower = (members: ArmyMember[], targets: ArmyMember[]): number =>
  combinedArms(members.map(m => ({ role: m.role ?? 'infantry' }))) * members.reduce((total, member) => {
    const effectiveness = targets.length
      ? targets.reduce((sum, target) => sum + weaponEffectiveness(member.weapons ?? [], target.armor, member.typed), 0) / targets.length
      : 1
    return total + memberAttack(member) * effectiveness
  }, 0)

const forceDefense = (members: ArmyMember[]): number => members.reduce((t, m) => t + memberDefense(m), 0)

/** Pour `damage` into the force, strongest member first, spilling overflow to the
 * next. Returns NEW member copies in the ORIGINAL order (pure — no input mutation). */
const distributeCasualties = (members: ArmyMember[], damage: number): ArmyMember[] => {
  const out = members.map(m => ({ ...m }))
  const order = out.map((_, i) => i).sort((a, b) => memberStrength(out[b]) - memberStrength(out[a]))
  let remaining = damage
  for (const i of order) {
    if (remaining <= 0) break
    const absorbed = Math.min(out[i].hp, remaining)
    out[i].hp -= absorbed
    remaining -= absorbed
  }
  return out
}

const surviving = (members: ArmyMember[]): ArmyMember[] => members.filter(m => m.hp > 0)
const totalHp = (members: ArmyMember[]): number => members.reduce((t, m) => t + Math.max(0, m.hp), 0)

/**
 * Resolve one combined-arms engagement between two small forces:
 *   1. attacker firepower A = combinedArms(attackers) × Σ(members' attack × typed effectiveness)
 *   2. defender defense D = Σ(members' defense) + cover/fort
 *   3. strike damage = round(A² / (A + D)) — the EXISTING defaultDamage curve — over
 *      the COMBINED stats; distributed across defender members, strongest first
 *   4. counter: the SURVIVING defenders fire back (roles swapped) — casualties from
 *      step 3 diminish the return fire, so killing quality genuinely costs the enemy
 *   5. ONE resolution, deterministic — no rng, no per-unit free-strike pile-on.
 *
 * Reuses `defaultDamage` (the shared curve) for both directions. `resolveBattle`'s
 * stateless auto-counter is deliberately NOT used: the counter MUST be recomputed
 * from the post-strike survivors (its combinedArms/Σattack shrink with casualties),
 * which a single combined `Unit` can't express. `supportFire` doesn't fit either —
 * it's a lead+supporters factor/cap model, whereas a force sums all members flat.
 */
export const resolveArmyEngagement = (
  attackers: ArmyMember[],
  defenders: ArmyMember[],
  opts: ArmyEngagementOpts = {},
): ArmyEngagementResult => {
  const attackerFirepower = forceFirepower(attackers, defenders)
  const attackerDefense = forceDefense(attackers) + (opts.attackerCover ?? 0)
  const defenderDefense = forceDefense(defenders) + (opts.defenderCover ?? 0)

  const strikeDamage = defaultDamage(attackerFirepower, defenderDefense)
  const defendersAfter = distributeCasualties(defenders, strikeDamage)
  const defenderSurvivors = surviving(defendersAfter)

  const defenderFirepower = forceFirepower(defenderSurvivors, attackers)
  const counterDamage = defenderSurvivors.length === 0 ? 0 : defaultDamage(defenderFirepower, attackerDefense)
  const attackersAfter = distributeCasualties(attackers, counterDamage)

  const attackerLosses = attackersAfter.filter(m => m.hp <= 0).length
  const defenderLosses = defendersAfter.filter(m => m.hp <= 0).length
  const atkHp = totalHp(attackersAfter)
  const defHp = totalHp(defendersAfter)
  const winner: 'attacker' | 'defender' | 'draw' =
    atkHp === defHp ? 'draw' : defHp === 0 || atkHp > defHp ? 'attacker' : 'defender'

  return {
    attackers: attackersAfter,
    defenders: defendersAfter,
    attackerFirepower,
    defenderFirepower,
    attackerDefense,
    defenderDefense,
    strikeDamage,
    counterDamage,
    attackerLosses,
    defenderLosses,
    winner,
  }
}

/**
 * Survival from death: a destroyed defender gets one seeded chance to cling on at 1 hp. Consumes
 * exactly one rng draw if and only if the defender was destroyed.
 */
export const survivalRoll = (result: AttackResult, chance: number, rng: () => number): AttackResult => {
  if (chance < 0 || chance > 1) throw new Error(`combat: survival chance must be in [0,1], got ${chance}`)
  if (!result.destroyed) return result
  if (rng() >= chance) return result
  return { ...result, defender: { ...result.defender, hp: 1 }, destroyed: false, survived: true }
}

// --- typed multi-channel damage (weapons vs armor) ---------------------------
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))

/**
 * Total damage from a loadout of weapons against an armor profile. Per channel:
 *   (amount − flat) × (1 − resist) × Π(vsTag mult for target's tags) × count
 * Channels are game-defined strings (ballistic/explosive/energy/…). Pure.
 *
 *   ship A (3 ballistic cannons + 3 energy) vs ship B (shielded, hard, ballistic-resistant):
 *   resolveSalvo(shipA.weapons, shipB.armor)
 *
 * A weapon on the TYPED path (nature + targets + power) resolves differently: it must be
 * able to target the armor's `domain` at all (else it contributes nothing), draws its
 * amount from the power curve for the armor's class, and is soaked by `def[nature]`.
 * Unrounded so callers can compare ratios without rounding noise (see weaponEffectiveness).
 */
const resolveSalvoRaw = (weapons: Weapon[], armor: ArmorProfile = {}): number => {
  const tags = armor.tags ?? []
  let total = 0
  for (const w of weapons) {
    const count = w.count ?? 1
    let mult = 1
    for (const t of tags) if (w.vsTags && t in w.vsTags) mult *= w.vsTags[t]
    if (w.nature && w.targets && w.power) {
      if (armor.domain !== undefined && !w.targets.includes(armor.domain)) continue
      const amt = armor.armorClass === 'hard' ? w.power.vsHard : w.power.vsSoft
      const afterFlat = amt - (armor.def?.[w.nature] ?? armor.flat?.[w.nature] ?? 0)
      if (afterFlat > 0) total += afterFlat * (1 - clamp01(armor.resist?.[w.nature] ?? 0)) * mult * count
      continue
    }
    for (const [ch, amt] of Object.entries(w.channels ?? {})) {
      const afterFlat = amt - (armor.flat?.[ch] ?? 0)
      if (afterFlat <= 0) continue
      total += afterFlat * (1 - clamp01(armor.resist?.[ch] ?? 0)) * mult * count
    }
  }
  return Math.max(0, total)
}

/** Total damage from a loadout against an armor profile, rounded to a whole hit point. */
export const resolveSalvo = (weapons: Weapon[], armor: ArmorProfile = {}): number =>
  Math.round(resolveSalvoRaw(weapons, armor))

/** Ceiling a loadout could deal against this armor CLASS with no defense at all — the
 * denominator weaponEffectiveness measures the real salvo against. */
const salvoPotential = (weapons: Weapon[], armor: ArmorProfile): number =>
  weapons.reduce((total, w) => {
    const count = w.count ?? 1
    if (w.nature && w.targets && w.power) {
      const power = armor.armorClass === 'hard' ? w.power.vsHard : w.power.vsSoft
      return total + Math.max(0, power) * count
    }
    return total + Object.values(w.channels ?? {}).reduce((sum, amount) => sum + Math.max(0, amount), 0) * count
  }, 0)

/** Can this weapon engage `domain` at `range` at all? (No `targets` = engages anything.) */
export const weaponCanTarget = (weapon: Weapon, domain: TargetDomain, range = 1): boolean =>
  (!weapon.targets || weapon.targets.includes(domain)) && (weapon.range ?? 1) >= range

/** The subset of a loadout that can still reach at `range`, with an optional flat
 * `rangeBonus` (tech, elevation, a spotter). Weapons default to range 1. */
export const weaponsAtRange = (weapons: Weapon[], range: number, rangeBonus = 0): Weapon[] =>
  weapons.filter(weapon => (weapon.range ?? 1) + rangeBonus >= range)

/**
 * Matchup multiplier relative to the same loadout hitting an unprotected target: the
 * 0–1.5 rock-paper-scissors knob a scalar damage curve can be scaled BY (see channelDamage).
 * An empty loadout is 1 (a scalar unit that simply has no weapons listed) unless the unit
 * is `typed`, in which case empty genuinely means "nothing can fire" → 0. Untyped/channel
 * loadouts floor at 0.35 so a bad channel matchup blunts a strike without nullifying it;
 * typed loadouts may legitimately reach 0 (wrong domain — a SAM cannot hit a tank).
 */
export const weaponEffectiveness = (weapons: Weapon[], armor: ArmorProfile = {}, typed = false): number => {
  if (!weapons.length) return typed ? 0 : 1
  const hasTyped = weapons.some(w => w.nature && w.targets && w.power)
  const baseline = hasTyped ? salvoPotential(weapons, armor) : resolveSalvoRaw(weapons)
  const ratio = baseline > 0 ? resolveSalvoRaw(weapons, armor) / baseline : 1
  return hasTyped ? Math.max(0, Math.min(1.5, ratio)) : Math.max(0.35, Math.min(1.5, ratio))
}

/** A `damage` function that PRESERVES the scalar balance curve (attack/defense, mods, cover)
 * and merely scales it by the typed weapon-vs-armor matchup. The gradual-adoption path: a
 * game keeps its tuned scalar stats and layers typing on top, unlike salvoDamage which
 * replaces the curve outright. Units with no typed/channel loadout resolve unchanged. */
export const channelDamage = (atk: number, def: number, u: { attacker: Unit; defender: Unit }): number =>
  Math.round(defaultDamage(atk, def) * weaponEffectiveness(u.attacker.weapons ?? [], u.defender.armor, u.attacker.typed))

/** A `damage` function for resolveAttack/resolveBattle that uses the units' typed
 * loadouts instead of the scalar attack/defense curve. */
export const salvoDamage = (_atk: number, _def: number, u: { attacker: Unit; defender: Unit }): number =>
  resolveSalvo(u.attacker.weapons ?? [], u.defender.armor ?? {})
