// Combined-arms army engagement resolver.
// Damage numbers below use the existing defaultDamage curve: round(atk² / (atk + def)),
// applied over each force's COMBINED (summed × combinedArms) attack/defense.
// Archetypes: `strong` atk8/def5/hp14, `weak` atk3/def3/hp10.
import { describe, expect, it } from 'vitest'
import { combinedArms, resolveArmyEngagement } from './combat.js'
import type { ArmorProfile, ArmyMember, Weapon } from './combat.js'

const member = (hp: number, attack: number, defense: number, role = 'infantry'): ArmyMember => ({
  hp,
  stats: { attack, defense },
  role,
})
const strong = (role = 'infantry') => member(14, 8, 5, role)
const weak = () => member(10, 3, 3)

describe('combinedArms', () => {
  it('rewards distinct ROLES: 1.0 homogeneous, 1.35 for two, 1.6 for three or more', () => {
    expect(combinedArms([])).toBe(1.0)
    expect(combinedArms([{ role: 'infantry' }])).toBe(1.0)
    expect(combinedArms([{ role: 'infantry' }, { role: 'infantry' }, { role: 'infantry' }])).toBe(1.0)
    expect(combinedArms([{ role: 'infantry' }, { role: 'armor' }])).toBe(1.35)
    expect(combinedArms([{ role: 'infantry' }, { role: 'armor' }, { role: 'air' }])).toBe(1.6)
    expect(combinedArms([{ role: 'a' }, { role: 'b' }, { role: 'c' }, { role: 'd' }])).toBe(1.6) // caps at 1.6
  })

  it('is agnostic about what the role strings MEAN (caller-supplied vocabulary)', () => {
    expect(combinedArms([{ role: 'brawler' }, { role: 'high-flyer' }])).toBe(1.35)
  })
})

describe('resolveArmyEngagement — quality/concentration beats quantity', () => {
  it('3-strong beats 3-weak DECISIVELY on concentration alone (combinedArms 1.0, all one role)', () => {
    const r = resolveArmyEngagement([strong(), strong(), strong()], [weak(), weak(), weak()])
    // firepower: strong Σatk 24 × 1.0 (homogeneous) = 24; weak survivors Σatk = 6
    expect(r.attackerFirepower).toBe(24)
    // strike into weak defense (Σdef 9): round(24²/(24+9)) = round(576/33) = 17
    expect(r.strikeDamage).toBe(17)
    expect(r.defenderLosses).toBe(1)
    // counter from the 2 weak survivors (Σatk 6) into strong defense (Σdef 15): round(36/21) = 2
    expect(r.defenderFirepower).toBe(6)
    expect(r.counterDamage).toBe(2)
    expect(r.attackerLosses).toBe(0)
    expect(r.winner).toBe('attacker')
  })

  it('the +35% two-role bonus scales firepower without changing anything else', () => {
    // SAME stats as above — only the member roles differ, so combinedArms → 1.35.
    const r = resolveArmyEngagement([strong('infantry'), strong('armor'), strong('armor')], [weak(), weak(), weak()])
    expect(r.attackerFirepower).toBeCloseTo(32.4) // 24 × 1.35
    // round(32.4²/(32.4+9)) = round(1049.76/41.4) = 25 → kills 2 of the 3 weak
    expect(r.strikeDamage).toBe(25)
    expect(r.defenderLosses).toBe(2)
  })

  it('the +60% three-role bonus turns a 1-kill into a wipe', () => {
    const mixed = [strong('infantry'), strong('armor'), strong('air')]
    const r = resolveArmyEngagement(mixed, [weak(), weak(), weak()])
    expect(r.attackerFirepower).toBeCloseTo(38.4) // 24 × 1.6
    // round(38.4²/(38.4+9)) = round(1474.56/47.4) = 31 → wipes all 3 weak
    expect(r.defenderLosses).toBe(3)
    expect(r.attackerLosses).toBe(0)
    expect(r.winner).toBe('attacker')
  })

  it('a strong ARMY one-shots a weak LOOSE unit and takes ZERO damage', () => {
    // Loose units fight 1v1: a single unit is a 1-member force. The army resolves as ONE.
    const r = resolveArmyEngagement([strong(), strong(), strong()], [weak()])
    // round(24²/(24+3)) = round(576/27) = 21 > 10 hp → dead
    expect(r.strikeDamage).toBe(21)
    expect(r.defenderLosses).toBe(1)
    expect(r.counterDamage).toBe(0) // no survivor to counter
    expect(r.attackerLosses).toBe(0)
    expect(r.winner).toBe('attacker')
  })

  it('symmetric equal armies resolve decisively via first-strike — no infinite grind', () => {
    const r = resolveArmyEngagement([strong(), strong(), strong()], [strong(), strong(), strong()])
    // strike: round(24²/(24+15)) = round(576/39) = 15 → kills 1 defender (14 hp + 1 overflow)
    expect(r.strikeDamage).toBe(15)
    expect(r.defenderLosses).toBe(1)
    // counter from 2 survivors (Σatk 16) into Σdef 15: round(256/31) = 8 → kills 0
    expect(r.counterDamage).toBe(8)
    expect(r.attackerLosses).toBe(0)
    expect(r.winner).toBe('attacker') // first-strike edge → a victor, not a stalemate
  })
})

describe('resolveArmyEngagement — casualty distribution + mechanics', () => {
  it('focuses fire on the STRONGEST defender first (killing quality costs real firepower)', () => {
    // one attacker dealing exactly 14 damage; defenders = [weak(10), strong(14)].
    // Strongest (strength 13 > 6) absorbs first → dies; weak untouched.
    const attacker = [member(30, 20, 0)] // Σatk 20 vs Σdef 8 → round(400/28) = 14
    const r = resolveArmyEngagement(attacker, [weak(), strong()])
    expect(r.strikeDamage).toBe(14)
    expect(r.defenders[1].hp).toBe(0) // strong destroyed
    expect(r.defenders[0].hp).toBe(10) // weak untouched
    expect(r.defenderLosses).toBe(1)
  })

  it('overflow from a killed member spills into the next-strongest', () => {
    // Σatk 30 vs Σdef 8 → round(900/38) = 24; kills strong(14) fully then spills 10 into weak(10) → both dead
    const r = resolveArmyEngagement([member(30, 30, 0)], [strong(), weak()])
    expect(r.strikeDamage).toBe(24)
    expect(r.defenderLosses).toBe(2)
    expect(r.winner).toBe('attacker')
  })

  it('survivors counter with their REDUCED firepower, not their starting firepower', () => {
    // 2 weak defenders; the strike kills one, so the counter comes from Σatk 3, not 6.
    const r = resolveArmyEngagement([member(30, 12, 4)], [weak(), weak()])
    // strike: round(144/(12+6)) = 8 → kills nobody (both at 10 hp, strongest absorbs 8)
    expect(r.strikeDamage).toBe(8)
    expect(r.defenderFirepower).toBe(6) // both alive → full return fire
    const wiping = resolveArmyEngagement([member(30, 30, 4)], [weak(), weak()])
    // strike: round(900/36) = 25 → kills one outright (10) + 15 into the second → both dead
    expect(wiping.defenderLosses).toBe(2)
    expect(wiping.defenderFirepower).toBe(0)
    expect(wiping.counterDamage).toBe(0)
  })

  it('cover raises defense and blunts the strike, on either side', () => {
    const r = resolveArmyEngagement([strong(), strong(), strong()], [weak(), weak(), weak()], { defenderCover: 20 })
    // Σdef 9 + 20 cover = 29 → round(24²/(24+29)) = round(576/53) = 11 (vs 17 uncovered)
    expect(r.strikeDamage).toBe(11)
    expect(r.defenderDefense).toBe(29)
    const c = resolveArmyEngagement([weak()], [strong()], { attackerCover: 10 })
    expect(c.attackerDefense).toBe(13) // Σdef 3 + 10
  })

  it('is pure — inputs are not mutated', () => {
    const attackers = [strong(), strong()]
    const defenders = [weak(), weak(), weak()]
    const snap = JSON.stringify([attackers, defenders])
    resolveArmyEngagement(attackers, defenders)
    resolveArmyEngagement(attackers, defenders)
    expect(JSON.stringify([attackers, defenders])).toBe(snap)
  })

  it('a fully-wiped defender leaves no counter and yields a clean attacker win', () => {
    const r = resolveArmyEngagement([member(30, 100, 0)], [weak()])
    expect(r.defenderLosses).toBe(1)
    expect(r.counterDamage).toBe(0)
    expect(r.winner).toBe('attacker')
  })

  it('two forces that trade no damage and end at equal strength resolve to a draw', () => {
    // atk 0 both ways → nobody takes damage → equal surviving hp → draw (no false victor)
    const r = resolveArmyEngagement([member(10, 0, 0)], [member(10, 0, 0)])
    expect(r.strikeDamage).toBe(0)
    expect(r.counterDamage).toBe(0)
    expect(r.winner).toBe('draw')
  })

  it('untagged members are homogeneous → identical to an all-one-role force', () => {
    const untagged: ArmyMember[] = [{ hp: 14, stats: { attack: 8, defense: 5 } }, { hp: 14, stats: { attack: 8, defense: 5 } }]
    const tagged = [strong(), strong()]
    expect(resolveArmyEngagement(untagged, [weak()])).toEqual(
      expect.objectContaining({ strikeDamage: resolveArmyEngagement(tagged, [weak()]).strikeDamage }),
    )
  })
})

describe('resolveArmyEngagement — typed loadouts scale firepower', () => {
  const softGround: ArmorProfile = {
    armorClass: 'soft', domain: 'ground', def: { ballistic: 0, energy: 0, explosive: 0 },
  }
  const sam: Weapon = { nature: 'explosive', targets: ['air'], power: { vsSoft: 6, vsHard: 8 } }
  const groundTarget = (): ArmyMember => ({ hp: 20, stats: { attack: 3, defense: 3 }, armor: softGround })

  it('a member whose weapons cannot engage the target domain contributes no firepower', () => {
    const flakOnly: ArmyMember = { hp: 14, stats: { attack: 8, defense: 5 }, weapons: [sam], typed: true }
    const r = resolveArmyEngagement([flakOnly], [groundTarget()])
    expect(r.attackerFirepower).toBe(0)
    expect(r.strikeDamage).toBe(0)
  })

  it('members with no loadout are unaffected — firepower is the plain Σattack', () => {
    const r = resolveArmyEngagement([member(14, 8, 5)], [groundTarget()])
    expect(r.attackerFirepower).toBe(8)
  })

  it('a typed attacker vs a scalar defender with NO armor still deals typed damage (regression: was zeroed)', () => {
    // Old bug: a missing `armor.domain` (the common case for a defender that has no
    // armor object at all — undefined defaults to {}) was treated as "wrong domain"
    // and zeroed the weapon out, breaking the gradual-adoption path for any force
    // mixing typed attackers against not-yet-typed defenders.
    const rifle: Weapon = { nature: 'ballistic', targets: ['ground'], power: { vsSoft: 6, vsHard: 2 } }
    const typedAttacker: ArmyMember = { hp: 14, stats: { attack: 8, defense: 5 }, weapons: [rifle], typed: true }
    const scalarDefender: ArmyMember = { hp: 20, stats: { attack: 3, defense: 3 } } // no armor at all
    const r = resolveArmyEngagement([typedAttacker], [scalarDefender])
    expect(r.attackerFirepower).toBeGreaterThan(0)
    expect(r.strikeDamage).toBeGreaterThan(0)
  })
})
