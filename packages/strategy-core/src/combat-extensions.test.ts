// Damage numbers below use defaultDamage: round(atk² / (atk + def)).
import { describe, expect, it } from 'vitest'
import { hpScale, resolveAttack, resolveBattle, supportFire, survivalRoll } from './combat.js'
import type { Unit } from './combat.js'

const u = (hp: number, attack: number, defense: number): Unit => ({ hp, stats: { attack, defense } })

describe('supportFire', () => {
  it('sums factor × the strongest max supporters into one support source', () => {
    const s = supportFire([u(5, 10, 0), u(5, 4, 0), u(5, 10, 0)], { max: 2 })
    expect(s).toEqual({ source: 'support', mods: [{ stat: 'attack', op: 'add', value: 10 }] })
  })
  it('honors custom factor and stat (defensive fire adds defense)', () => {
    const s = supportFire([{ hp: 5, stats: { defense: 8 } }, { hp: 5, stats: { defense: 6 } }], { factor: 1, stat: 'defense' })
    expect(s.mods).toEqual([{ stat: 'defense', op: 'add', value: 14 }])
  })
  it('no supporters, or supporters without the stat, contribute nothing', () => {
    expect(supportFire([]).mods).toEqual([])
    expect(supportFire([{ hp: 1 }]).mods).toEqual([])
  })
  it('rounds the total once, at the end', () => {
    expect(supportFire([u(1, 5, 0)]).mods).toEqual([{ stat: 'attack', op: 'add', value: 3 }]) // 5·0.5 → 2.5 → 3
  })
  it('feeds resolveAttack as an attackerSources entry with a trace', () => {
    const r = resolveAttack(u(10, 30, 10), u(30, 24, 20), {
      attackerSources: [supportFire([u(5, 10, 0), u(5, 10, 0)])],
    })
    expect(r.effectiveAttack).toBe(40)
    expect(r.attackerTrace?.some(t => t.source === 'support')).toBe(true)
  })
})

describe('resolveBattle exchange scaling', () => {
  const attacker = u(50, 40, 10)
  const defender = u(100, 24, 20)
  it('unscaled baseline (regression guard for the numbers below)', () => {
    const b = resolveBattle(attacker, defender)
    expect(b.attackerToDefender.damage).toBe(27) // 1600/60 = 26.67
    expect(b.defenderToAttacker?.damage).toBe(17) // 576/34 = 16.94
  })
  it('strikeScale multiplies the initial strike attack', () => {
    const b = resolveBattle(attacker, defender, { strikeScale: 0.8 })
    expect(b.attackerToDefender.effectiveAttack).toBe(32)
    expect(b.attackerToDefender.damage).toBe(20) // 1024/52 = 19.69
  })
  it('counterScale multiplies the counter attack (number form)', () => {
    const b = resolveBattle(attacker, defender, { counterScale: 0.5 })
    expect(b.defenderToAttacker?.damage).toBe(7) // (24·0.5)²/22 = 144/22 = 6.55
  })
  it('counterScale function form enables hp-proportional retaliation via hpScale', () => {
    const b = resolveBattle(attacker, defender, { counterScale: hpScale })
    // defender 100 → 73 hp, scale 0.73: (24·0.73)²/(17.52+10) = 306.95/27.52 = 11.15
    expect(b.defenderToAttacker?.damage).toBe(11)
  })
  it('scaling composes with attackerSources as a named exchange source', () => {
    const b = resolveBattle(attacker, defender, {
      attackerSources: [{ source: 'tech', mods: [] }],
      strikeScale: 0.8,
    })
    expect(b.attackerToDefender.effectiveAttack).toBe(32)
    expect(b.attackerToDefender.attackerTrace?.some(t => t.source === 'exchange')).toBe(true)
  })
})

describe('hpScale / survivalRoll', () => {
  it('hpScale is the remaining hp fraction, 0 for a dead baseline', () => {
    expect(hpScale({ hp: 100 }, { hp: 73 })).toBe(0.73)
    expect(hpScale({ hp: 0 }, { hp: 0 })).toBe(0)
  })
  it('a destroyed defender survives at 1 hp when the roll comes in under chance', () => {
    const dead = resolveAttack(u(10, 100, 0), u(5, 0, 0))
    expect(dead.destroyed).toBe(true)
    const saved = survivalRoll(dead, 0.5, () => 0.3)
    expect(saved.defender.hp).toBe(1)
    expect(saved.destroyed).toBe(false)
    expect(saved.survived).toBe(true)
  })
  it('a failed roll leaves the result untouched (same object)', () => {
    const dead = resolveAttack(u(10, 100, 0), u(5, 0, 0))
    expect(survivalRoll(dead, 0.5, () => 0.9)).toBe(dead)
  })
  it('does not consume rng when the defender was not destroyed', () => {
    const alive = resolveAttack(u(10, 10, 0), u(100, 0, 50))
    let draws = 0
    const counted = () => {
      draws++
      return 0
    }
    expect(survivalRoll(alive, 0.9, counted)).toBe(alive)
    expect(draws).toBe(0)
  })
  it('throws on a chance outside [0,1] (config error)', () => {
    const dead = resolveAttack(u(10, 100, 0), u(5, 0, 0))
    expect(() => survivalRoll(dead, 1.2, () => 0)).toThrow(/chance/)
  })
})
