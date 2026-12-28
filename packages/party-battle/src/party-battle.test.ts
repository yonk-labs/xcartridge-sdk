import { describe, expect, it } from 'vitest'
import { act, battleStats, canAct, foePlans, makeFighter, preview, readBattle, skillBlocked, skillTargets, standing, startBattle, upNow, type Battle, type BattleRules, type Fighter } from './party-battle.js'

const rules: BattleRules = {
  skills: {
    strike: { target: 'foe', damage: 1, kind: 'blade', gain: 1 }, ember: { target: 'foe', damage: 1.2, stat: 'power', kind: 'fire', cost: 2 },
    sweep: { target: 'foes', damage: 0.5, kind: 'blade', cooldown: 2 }, mend: { target: 'ally', heal: 1, cost: 1 }, shell: { target: 'allies', ward: 0.5 },
    rise: { target: 'fallen', raise: 0.5 }, dare: { target: 'self', status: [{ id: 'bold', stacks: 1 }] }, clean: { target: 'ally', cleanse: true },
    scorch: { target: 'foe', damage: 0.5, kind: 'fire', status: [{ id: 'burn', stacks: 2 }] }, slam: { target: 'foe', damage: 2 }, stun: { target: 'foe', status: [{ id: 'dazed' }] },
  },
  statuses: [
    { id: 'burn', stack: 'add', decay: 'turnStart', mods: [], harm: true, tick: 3 }, { id: 'bold', stack: 'refresh', decay: 'turnEnd', mods: [{ stat: 'defense', op: 'add', value: 10 }], taunt: true },
    { id: 'dazed', stack: 'refresh', decay: 'turnStart', mods: [], harm: true, skip: true },
  ],
  foes: { rat: { moves: [{ skill: 'strike' }] }, golem: { moves: [{ skill: 'strike', aim: 'weakest' }], phases: [{ below: 0.5, moves: [{ skill: 'slam', aim: 'strongest' }], say: 'It melts faster.' }] } },
}
const stats = { maxHp: 60, maxFocus: 6, attack: 20, power: 20, defense: 10, speed: 10, regen: 1 }
const hero = (id: string, extra: Partial<Fighter> = {}) => makeFighter({ id, side: 'hero', kind: 'x', stats, skills: Object.keys(rules.skills), ...extra })
const foe = (id: string, kind = 'rat', extra: Partial<Fighter> = {}) => makeFighter({ id, side: 'foe', kind, stats: { ...stats, speed: 5 }, skills: ['strike', 'slam'], ...extra })
const rng = (seed = 1) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000 }
const at = (b: Battle, id: string) => b.fighters.find(f => f.id === id)!
const go = (b: Battle, skill: string, target?: string, r = rng()) => { const x = act(rules, b, { skill, target }, r); if (!x) throw Error('refused ' + skill); return x }

describe('party battle', () => {
  it('goes by speed and shows what each foe will do, which it then does', () => {
    let { battle } = startBattle(rules, [hero('a'), foe('r'), hero('b', { stats: { ...stats, speed: 12 } })], rng())
    expect(battle.queue).toEqual(['b', 'a', 'r'])
    battle = go(battle, 'strike', 'r').battle
    battle = go(battle, 'strike', 'r').battle
    const [plan] = foePlans(rules, battle)
    expect(plan.skill).toBe('strike')
    const hit = plan.effects[0], before = at(battle, hit.id).hp
    const next = act(rules, battle, undefined, rng())!
    expect(before - at(next.battle, hit.id).hp).toBe(hit.damage)
    expect(next.battle.round).toBe(2)
  })
  it('does exactly what the preview said, through weakness, resistance and wards', () => {
    const { battle } = startBattle(rules, [hero('a'), foe('w', 'rat', { weak: ['fire'] }), foe('s', 'rat', { resist: ['fire'], ward: 5 })], rng())
    for (const id of ['w', 's']) {
      const [p] = preview(rules, battle, 'a', 'ember', id), after = go(battle, 'ember', id).battle
      expect(at(battle, id).hp - at(after, id).hp).toBe(p.damage)
      expect(at(battle, id).ward - at(after, id).ward).toBe(p.soaked)
    }
    // 20 power against 10 defense is 13, times 1.2
    expect(preview(rules, battle, 'a', 'ember', 'w')[0]).toMatchObject({ damage: 23, weak: true })
    expect(preview(rules, battle, 'a', 'ember', 's')[0]).toMatchObject({ damage: 3, soaked: 5, resist: true })
  })
  it('staggers a foe hit where it is weak, and it loses its turn once', () => {
    let { battle } = startBattle(rules, [hero('a'), hero('b'), foe('r', 'rat', { weak: ['fire'], maxStagger: 2 })], rng())
    battle = go(battle, 'ember', 'r').battle
    expect(preview(rules, battle, 'b', 'ember', 'r')[0].reels).toBe(true)
    const { events, battle: after } = go(battle, 'ember', 'r')
    expect(events.map(e => e.type)).toEqual(expect.arrayContaining(['reel', 'skip']))
    expect(after.round).toBe(2)
    expect(at(after, 'r')).toMatchObject({ reeling: false, stagger: 0 })
    expect(foePlans(rules, after)[0].skill).toBe('strike')
  })
  it('moves a planned blow onto whoever taunts, and the taunt lasts until that hero acts again', () => {
    let { battle } = startBattle(rules, [hero('a', { hp: 5 }), hero('b'), foe('g', 'golem')], rng())
    expect(foePlans(rules, battle)[0].effects[0].id).toBe('a')
    battle = go(battle, 'strike', 'g').battle
    battle = go(battle, 'dare').battle
    expect(upNow(battle)!.id).toBe('g')
    expect(foePlans(rules, battle)[0].effects[0].id).toBe('b')
    expect(battleStats(rules, at(battle, 'b')).defense).toBe(20)
    battle = act(rules, battle, undefined, rng())!.battle
    expect(at(battle, 'a').hp).toBe(5)
    battle = go(battle, 'strike', 'g').battle
    battle = go(battle, 'strike', 'g').battle
    expect(at(battle, 'b').statuses).toEqual([])
  })
  it('burns at the start of a turn, can end the fight that way, and cleansing stops it', () => {
    const burning = [{ id: 'burn', stacks: 2 }]
    const { battle, events } = startBattle(rules, [hero('a', { statuses: burning }), foe('r')], rng())
    expect(events).toContainEqual({ type: 'tick', id: 'a', amount: 6 })
    expect(at(battle, 'a')).toMatchObject({ hp: 54, statuses: [{ id: 'burn', stacks: 1 }] })
    expect(at(go(battle, 'clean', 'a').battle, 'a').statuses).toEqual([])
    const last = startBattle(rules, [hero('a'), foe('r', 'rat', { hp: 20 })], rng()).battle
    const end = go(last, 'scorch', 'r')
    expect(at(end.battle, 'r').hp).toBe(20 - 7 - 6)
    expect(startBattle(rules, [hero('a', { hp: 4, statuses: burning }), foe('r')], rng()).battle.result).toBe('lost')
  })
  it('changes a boss when its health falls past a line, once', () => {
    const { battle } = startBattle(rules, [hero('a', { stats: { ...stats, attack: 45 } }), foe('g', 'golem')], rng())
    const { battle: hurt, events } = go(battle, 'strike', 'g')
    expect(events.filter(e => e.type === 'phase')).toEqual([{ type: 'phase', id: 'g', phase: 1, say: 'It melts faster.' }])
    expect(foePlans(rules, hurt)[0].skill).toBe('slam')
  })
  it('raises the fallen, keeps cooldowns, spends focus and says why a skill is off', () => {
    let { battle } = startBattle(rules, [hero('a', { focus: 0 }), hero('b', { hp: 0 }), foe('r'), foe('q')], rng())
    expect(skillBlocked(rules, battle, 'a', 'ember')).toBe('focus')
    expect(canAct(rules, battle, { skill: 'ember', target: 'r' })).toBe(false)
    expect(act(rules, battle, { skill: 'ember', target: 'r' }, rng())).toBeNull()
    expect(at(go(battle, 'rise', 'b').battle, 'b').hp).toBe(30)
    battle = go(battle, 'sweep').battle
    while (upNow(battle)!.side === 'foe') battle = act(rules, battle, undefined, rng())!.battle
    expect(skillBlocked(rules, battle, 'a', 'sweep')).toBe('cooldown')
    expect(skillTargets(rules, battle, 'a', 'rise')).toEqual(['b'])
  })
  it('lets the party flee, but not from a boss, and refuses moves after the end', () => {
    const boss = startBattle(rules, [hero('a'), foe('g', 'golem')], rng(), { noFlee: true }).battle
    expect(act(rules, boss, { flee: true }, rng())).toBeNull()
    const fled = act(rules, startBattle(rules, [hero('a'), foe('r')], rng()).battle, { flee: true }, rng())!.battle
    expect(fled.result).toBe('fled')
    expect(act(rules, fled, { skill: 'strike', target: 'r' }, rng())).toBeNull()
  })
  it('plays the same fight twice from one seed, survives a save at every turn, and always ends', () => {
    const run = (seed: number, save: boolean) => {
      const r = rng(seed), pick = rng(seed + 99)
      let b = startBattle(rules, [hero('a'), hero('b'), foe('r', 'rat', { weak: ['fire'], maxStagger: 3 }), foe('g', 'golem', { maxStagger: 4 })], r).battle, turns = 0
      while (!b.result && turns++ < 2000) {
        if (save) b = readBattle(rules, JSON.parse(JSON.stringify(b)))
        const me = upNow(b)!, can = me.skills.filter(k => !['dare', 'mend', 'shell'].includes(k) && !skillBlocked(rules, b, me.id, k))
        const skill = can[Math.floor(pick() * can.length)], targets = skillTargets(rules, b, me.id, skill)
        b = act(rules, b, me.side === 'foe' ? undefined : { skill, target: targets[Math.floor(pick() * targets.length)] }, r)!.battle
        for (const f of b.fighters) if (!(f.hp >= 0 && f.hp <= f.stats.maxHp && f.focus >= 0 && f.ward >= 0)) throw Error('bad number')
      }
      return b
    }
    for (let seed = 1; seed <= 60; seed++) {
      const b = run(seed, false)
      expect(b.result).not.toBeNull()
      expect(run(seed, true)).toEqual(b)
    }
  })
  it('refuses a saved fight these rules could not have made', () => {
    const { battle } = startBattle(rules, [hero('a'), foe('r')], rng())
    const broken: ((b: any) => void)[] = [b => { b.fighters[0].hp = 999 }, b => { b.fighters[0].hp = NaN }, b => { b.queue = ['nobody'] }, b => { b.fighters[1].kind = 'gone' },
      b => { b.fighters[0].skills.push('gone') }, b => { b.fighters[0].statuses.push({ id: 'gone', stacks: 1 }) }, b => { b.queue = [] }, b => { b.fighters[1].id = 'a' }, b => { b.result = 'draw' }]
    for (const f of broken) { const b = structuredClone(battle); f(b); expect(() => readBattle(rules, b)).toThrow('Invalid battle') }
    expect(() => readBattle(rules, null)).toThrow('Invalid battle')
    expect(standing(readBattle(rules, battle)).length).toBe(2)
  })

  // Everything the first rules leave out: buffs that end with the turn, costs, cooldowns on foes, foes faster than the party.
  const hard: BattleRules = {
    skills: {
      hit: { target: 'foe', damage: 1 }, big: { target: 'foe', damage: 1.6, cooldown: 1, cost: 1 }, rare: { target: 'foes', damage: 0.6, cooldown: 3, kind: 'fire' }, pump: { target: 'self', status: [{ id: 'fury' }], cooldown: 2 },
      curse: { target: 'foe', status: [{ id: 'weak', stacks: 2 }], cost: 1 }, drain: { target: 'foe', damage: 0.8, heal: 0.3 }, shield: { target: 'allies', ward: 0.6, cooldown: 2 }, help: { target: 'ally', heal: 0.5, cooldown: 1 }, up: { target: 'fallen', raise: 0.3, cooldown: 4 },
    },
    statuses: [{ id: 'fury', stack: 'refresh', decay: 'turnEnd', mods: [{ stat: 'attack', op: 'mul', value: 2 }] }, { id: 'weak', stack: 'add', decay: 'turnEnd', harm: true, mods: [{ stat: 'attack', op: 'mul', value: 0.5 }, { stat: 'power', op: 'add', value: -30 }], tick: 1 }],
    foes: { imp: { moves: [{ skill: 'big', weight: 3 }, { skill: 'rare' }, { skill: 'pump' }, { skill: 'curse' }, { skill: 'help' }], phases: [{ below: 0.6, moves: [{ skill: 'hit' }, { skill: 'rare', weight: 2 }] }, { below: 0.3, moves: [{ skill: 'big' }] }] } },
  }
  const every = Object.keys(hard.skills), start = (seed: number) => startBattle(hard, [
    makeFighter({ id: 'a', side: 'hero', kind: 'x', stats, skills: every, weak: ['fire'], maxStagger: 3 }), makeFighter({ id: 'b', side: 'hero', kind: 'x', stats: { ...stats, speed: 14 }, skills: every }),
    makeFighter({ id: 'i', side: 'foe', kind: 'imp', stats: { ...stats, speed: 16, maxHp: 90 }, skills: every, resist: ['fire'] }), makeFighter({ id: 'j', side: 'foe', kind: 'imp', stats: { ...stats, speed: 3 }, skills: every, weak: ['fire'], maxStagger: 2 })], rng(seed))

  it('keeps every shown number, for both sides, through buffs, costs and cooldowns', () => {
    let hits = 0, idle = 0
    for (let seed = 1; seed <= 80; seed++) {
      const r = rng(seed), pick = rng(seed + 7)
      let { battle: b } = start(seed)
      for (let turn = 0; !b.result && turn < 400; turn++) {
        const me = upNow(b)!, plan = foePlans(hard, b).find(p => p.id === me.id)
        let action: Parameters<typeof act>[2], shown = plan?.effects ?? []
        if (me.side === 'hero') {
          for (const p of foePlans(hard, b)) if (!p.skill && !at(b, p.id).reeling) idle++
          const can = me.skills.filter(k => !skillBlocked(hard, b, me.id, k)), skill = can[Math.floor(pick() * can.length)], to = skillTargets(hard, b, me.id, skill)
          action = { skill, target: to[Math.floor(pick() * to.length)] }
          shown = preview(hard, b, me.id, skill, action.target)
        }
        const next = act(hard, b, action, r)!
        for (const p of shown) {
          const hit = next.events.find(e => e.type === 'hit' && e.id === p.id)
          if (p.damage || p.soaked) { expect(hit).toMatchObject({ amount: p.damage, soaked: p.soaked }); hits++ }
          expect(next.events.some(e => e.type === 'reel' && e.id === p.id)).toBe(p.reels)
          if (p.heal) expect(next.events.some(e => (e.type === 'heal' && e.amount === p.heal || e.type === 'raise') && e.id === p.id)).toBe(true)
        }
        b = readBattle(hard, JSON.parse(JSON.stringify(next.battle)))
      }
      expect(b.result).not.toBeNull()
    }
    expect(hits).toBeGreaterThan(1000)
    expect(idle).toBe(0) // a foe always has something ready here, so its plan is always on show
  })
  it('keeps a plan on show for a foe that already acted, and does that plan next', () => {
    let { battle } = startBattle(rules, [hero('a'), foe('f', 'rat', { stats: { ...stats, speed: 20 } })], rng())
    battle = act(rules, battle, undefined, rng())!.battle
    const [plan] = foePlans(rules, battle)
    expect(plan).toMatchObject({ skill: 'strike', effects: [{ id: 'a' }] })
    battle = go(battle, 'strike', 'f').battle
    expect(foePlans(rules, battle)[0].skill).toBe(plan.skill)
  })
  it('lets a hero with nothing to use pass, so a boss fight cannot stick', () => {
    const only = { ...rules, skills: { ...rules.skills, slow: { target: 'foe', damage: 1, cooldown: 3 } as const } }
    let { battle } = startBattle(only, [hero('a', { skills: ['slow'] }), foe('g', 'golem')], rng(), { noFlee: true })
    battle = act(only, battle, { skill: 'slow', target: 'g' }, rng())!.battle
    battle = act(only, battle, undefined, rng())!.battle
    expect(skillBlocked(only, battle, 'a', 'slow')).toBe('cooldown')
    const next = act(only, battle, { pass: true }, rng())!
    expect(next.events[0]).toEqual({ type: 'skip', id: 'a' })
    expect(upNow(next.battle)!.id).toBe('g')
  })
  it('heals nothing below zero, does not heal what it kills, and shows only what a ward adds', () => {
    const { battle } = startBattle(hard, [makeFighter({ id: 'a', side: 'hero', kind: 'x', stats, skills: every, statuses: [{ id: 'weak', stacks: 1 }] }), makeFighter({ id: 'b', side: 'hero', kind: 'x', stats, skills: every, hp: 5, ward: 8 }),
      makeFighter({ id: 'i', side: 'foe', kind: 'imp', stats: { ...stats, speed: 1 }, skills: every, hp: 3 })], rng())
    expect(preview(hard, battle, 'a', 'help', 'b')[0].heal).toBe(0)
    expect(preview(hard, battle, 'b', 'shield').map(p => p.ward)).toEqual([12, 4])
    expect(act(hard, battle, { skill: 'drain', target: 'i' }, rng())!.battle.result).toBe('won')
  })
  it('refuses rules that would hang or announce a move the foe cannot make, and keeps odd skill names apart', () => {
    const stuck: BattleRules = { ...rules, statuses: [{ id: 'stone', stack: 'refresh', decay: 'never', skip: true, mods: [] }] }
    expect(() => startBattle(stuck, [hero('a'), foe('r')], rng())).toThrow(/never ends/)
    expect(() => startBattle(rules, [hero('a'), foe('g', 'golem', { skills: ['strike'] })], rng())).toThrow(/plans slam/)
    const odd = { ...rules, skills: { ...rules.skills, constructor: { target: 'foe', damage: 1 } as const } }
    expect(skillBlocked(odd, startBattle(odd, [hero('a', { skills: ['constructor'] }), foe('r')], rng()).battle, 'a', 'constructor')).toBeNull()
    const over = startBattle(rules, [hero('a'), foe('r', 'rat', { hp: 0 })], rng()).battle
    expect(readBattle(rules, over).result).toBe('won')
  })
})
