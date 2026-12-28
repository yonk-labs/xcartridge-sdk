// Typed weapon-vs-armor path (nature × target domain × armor class), and the proof
// that it sits BESIDE the scalar/channel paths without disturbing them.
// Scalar damage numbers below use defaultDamage: round(atk² / (atk + def)).
import { describe, expect, it } from 'vitest'
import {
  channelDamage, cover, defaultDamage, resolveAttack, resolveBattle, resolveSalvo, salvoDamage,
  weaponCanTarget, weaponEffectiveness, weaponsAtRange,
  type ArmorProfile, type Unit, type Weapon,
} from './combat.js'

const rifle: Weapon = {
  nature: 'ballistic', targets: ['ground'], power: { vsSoft: 6, vsHard: 2 }, range: 1,
}
const cannon: Weapon = {
  nature: 'ballistic', targets: ['ground', 'naval'], power: { vsSoft: 4, vsHard: 8 }, range: 3,
}
const sam: Weapon = {
  nature: 'explosive', targets: ['air'], power: { vsSoft: 6, vsHard: 8 }, range: 2,
}
const softGround: ArmorProfile = {
  armorClass: 'soft', domain: 'ground', def: { ballistic: 1, energy: 0, explosive: 0 },
}
const hardGround: ArmorProfile = { ...softGround, armorClass: 'hard' }

describe('typed combat', () => {
  it('uses target domain, armor class, nature defense, and count', () => {
    expect(resolveSalvo([rifle], softGround)).toBe(5) // 6 soft − 1 ballistic def
    expect(resolveSalvo([{ ...rifle, count: 2 }], softGround)).toBe(10)
    expect(resolveSalvo([sam], softGround)).toBe(0) // air-only weapon cannot engage ground
    expect(resolveSalvo([cannon], hardGround)).toBe(7) // 8 hard − 1
  })

  it('a typed weapon with a WRONG armor domain contributes nothing', () => {
    expect(resolveSalvo([rifle], { armorClass: 'soft', domain: 'air' })).toBe(0) // rifle can't reach air
  })

  it('a typed weapon vs armor with NO domain declared deals full typed damage (gradual-adoption path)', () => {
    // armor.domain is optional — an armor profile that hasn't opted into the typed
    // domain gate yet must not silently zero out every typed weapon (regression: was `!armor.domain`).
    expect(resolveSalvo([rifle], { armorClass: 'soft' })).toBe(6) // vsSoft power, no def/resist
  })

  it('keeps range per weapon', () => {
    expect(weaponsAtRange([rifle, cannon, sam], 3)).toEqual([cannon])
    expect(weaponsAtRange([rifle, cannon, sam], 3, 1)).toEqual([cannon, sam]) // +1 range tech
    expect(weaponCanTarget(cannon, 'naval', 3)).toBe(true)
    expect(weaponCanTarget(cannon, 'air', 1)).toBe(false)
    expect(weaponCanTarget({ channels: { frag: 10 } }, 'space', 1)).toBe(true) // no targets = engages anything
  })

  it('preserves scalar modifiers while typed matchups scale the result', () => {
    const attacker: Unit = { hp: 20, stats: { attack: 10, defense: 3 }, weapons: [rifle], typed: true }
    const defender: Unit = { hp: 20, stats: { attack: 4, defense: 5 }, armor: softGround, weapons: [rifle], typed: true }
    const plain = resolveBattle(attacker, defender, { damage: channelDamage })
    const covered = resolveBattle(attacker, defender, { damage: channelDamage, defenderMods: [cover(5)] })
    expect(covered.attackerToDefender.damage).toBeLessThan(plain.attackerToDefender.damage)
  })

  it('does not counter at a range where no typed weapon can fire', () => {
    // `typed: true` is what makes an EMPTY loadout mean "nothing can fire" rather than
    // "this game does not use loadouts" — the caller filters by weaponsAtRange first.
    const attacker: Unit = { hp: 20, stats: { attack: 10, defense: 3 }, weapons: [cannon], typed: true }
    const defender: Unit = { hp: 20, stats: { attack: 10, defense: 3 }, weapons: [], typed: true, armor: softGround }
    const result = resolveBattle(attacker, defender, { damage: channelDamage })
    expect(result.attackerToDefender.damage).toBeGreaterThan(0)
    expect(result.defenderToAttacker?.damage).toBe(0)
  })
})

describe('weaponEffectiveness matrix', () => {
  it('typed: the matchup is the ratio of real damage to the unopposed ceiling', () => {
    expect(weaponEffectiveness([rifle], softGround, true)).toBeCloseTo(5 / 6) // 1 nature def off 6
    expect(weaponEffectiveness([cannon], hardGround, true)).toBeCloseTo(7 / 8)
    expect(weaponEffectiveness([rifle], hardGround, true)).toBeCloseTo(1 / 2) // 2 hard power − 1 def
  })

  it('typed: rock-paper-scissors bottoms out at a genuine 0 (wrong domain)', () => {
    expect(weaponEffectiveness([sam], softGround, true)).toBe(0)
    expect(weaponEffectiveness([rifle], { armorClass: 'soft', domain: 'air' }, true)).toBe(0)
  })

  it('an unarmoured target is a flat 1.0 on both paths', () => {
    expect(weaponEffectiveness([rifle], { armorClass: 'soft', domain: 'ground' }, true)).toBe(1)
    expect(weaponEffectiveness([{ channels: { ballistic: 100 } }])).toBe(1)
  })

  it('untyped channel loadouts floor at 0.35 — a bad matchup blunts, never nullifies', () => {
    const heavyResist: ArmorProfile = { resist: { ballistic: 0.9 } }
    expect(weaponEffectiveness([{ channels: { ballistic: 100 } }], heavyResist)).toBe(0.35) // raw ratio 0.1
    const flak: Weapon = { channels: { frag: 40 }, vsTags: { ground: 0 } }
    expect(weaponEffectiveness([flak], { tags: ['ground'] })).toBe(0.35) // raw ratio 0
  })

  it('a favourable matchup scales up, clamped at 1.5', () => {
    const lance: Weapon = { channels: { energy: 30 }, vsTags: { shielded: 1.5 } }
    expect(weaponEffectiveness([lance], { tags: ['shielded'] })).toBeCloseTo(1.5)
    const overtuned: Weapon = { channels: { energy: 30 }, vsTags: { shielded: 4 } }
    expect(weaponEffectiveness([overtuned], { tags: ['shielded'] })).toBe(1.5)
  })

  it('an empty loadout is 1 for a scalar unit and 0 for a typed one', () => {
    expect(weaponEffectiveness([], softGround)).toBe(1)
    expect(weaponEffectiveness([], softGround, true)).toBe(0)
  })

  it('untyped: fractional channel values are exactly 1.0 vs unarmored (regression: rounded baseline)', () => {
    // Old bug: baseline used resolveSalvo (rounded) while the numerator stayed unrounded,
    // so a fractional channel amount produced a ratio ≠ 1 even with no armor at all.
    // 2.4 rounded UP to baseline 2 → ratio 1.2; 0.6 rounded UP to baseline 1 → ratio 0.6.
    // Both must be exactly 1.0 now that the baseline is resolveSalvoRaw (unrounded).
    expect(weaponEffectiveness([{ channels: { ballistic: 2.4 } }])).toBe(1)
    expect(weaponEffectiveness([{ channels: { ballistic: 0.6 } }])).toBe(1)
  })
})

describe('typed combat is backward-compatible with the scalar and channel paths', () => {
  const armor: ArmorProfile = { resist: { ballistic: 0.6 }, tags: ['hard'] }

  it('channel-only salvos resolve to the SAME numbers as before the typed path landed', () => {
    expect(resolveSalvo([{ channels: { ballistic: 100 } }], armor)).toBe(40)
    expect(resolveSalvo([{ channels: { explosive: 100 } }], armor)).toBe(100)
    const atGun: Weapon = { channels: { ap: 50 }, vsTags: { hard: 1, soft: 0.5 } }
    expect(resolveSalvo([atGun], { tags: ['hard'] })).toBe(50)
    expect(resolveSalvo([atGun], { tags: ['soft'] })).toBe(25)
    expect(resolveSalvo([{ channels: { ballistic: 40 }, count: 3 }], {})).toBe(120) // count still multiplies
    expect(resolveSalvo([], armor)).toBe(0)
  })

  it('salvoDamage still replaces the curve outright (unchanged wiring)', () => {
    const shipA: Unit = { hp: 200, weapons: [{ channels: { ballistic: 40 }, count: 3 }] }
    const shipB: Unit = { hp: 300, armor: { resist: { ballistic: 0.5 } } }
    expect(resolveAttack(shipA, shipB, { damage: salvoDamage }).damage).toBe(60)
  })

  it('channelDamage is EXACTLY defaultDamage for units with no loadout at all', () => {
    const attacker: Unit = { hp: 100, stats: { attack: 60, defense: 40 } }
    const defender: Unit = { hp: 100, stats: { attack: 30, defense: 50 } }
    const scalar = resolveAttack(attacker, defender)
    const typed = resolveAttack(attacker, defender, { damage: channelDamage })
    expect(typed.damage).toBe(scalar.damage)
    expect(typed.damage).toBe(defaultDamage(60, 50))
  })

  it('a scalar defender with no armor takes full channelDamage from an armed attacker', () => {
    const attacker: Unit = { hp: 100, stats: { attack: 60, defense: 40 }, weapons: [{ channels: { ballistic: 40 } }] }
    const defender: Unit = { hp: 100, stats: { attack: 30, defense: 50 } }
    expect(resolveAttack(attacker, defender, { damage: channelDamage }).damage).toBe(defaultDamage(60, 50))
  })

  it('the default damage curve is untouched by the merge', () => {
    expect(defaultDamage(50, 50)).toBe(25)
    expect(defaultDamage(100, 50)).toBe(67)
    expect(defaultDamage(0, 0)).toBe(0)
  })
})
