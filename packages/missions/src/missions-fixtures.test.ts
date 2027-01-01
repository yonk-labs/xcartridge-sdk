// Fixture tests that check the design against two kinds of content:
//  1. A card collection game's mission ladders.
//  2. Common 4X mission and achievement patterns (explore, expand, exploit, exterminate, research).
// If a realistic mission can't be expressed cleanly, the design is wrong. That is the point of this
// file.
import { describe, it, expect } from 'vitest'
import { type Mission, emptyMissionsState } from './types.js'
import { missionProgress, listMissions } from './progress.js'
import { claim, claimAll } from './claim.js'
import { validateMissionsConfig } from './config.js'

describe('card collection mission ladders', () => {
  // A collection ladder: 5 tiers in one family with escalating counts. Owned cards are rolled up per
  // archetype, modelled here as a flat metric key.
  const brawlersLadder: Mission[] = [
    { id: 'brawl_union', family: 'brawlers', familyLabel: "Brawlers' Union", tier: 1,
      label: "Brawlers' Union", description: 'Collect 8 different brawlers.',
      goal: { kind: 'state', requirement: { metric: 'archetype.brawler', gte: 8 } },
      reward: { resources: { duckets: 200 }, packs: { booster: 1 } } },
    { id: 'brawl_union_2', family: 'brawlers', familyLabel: "Brawlers' Union", tier: 2,
      label: 'Brawl Brigade', description: 'Collect 16 different brawlers.',
      goal: { kind: 'state', requirement: { metric: 'archetype.brawler', gte: 16 } },
      reward: { resources: { duckets: 400 }, cards: ['wrestler.dredge_halloran.common'] } },
    { id: 'brawl_union_3', family: 'brawlers', familyLabel: "Brawlers' Union", tier: 3,
      label: 'Brawl Dynasty', description: 'Collect 28 different brawlers.',
      goal: { kind: 'state', requirement: { metric: 'archetype.brawler', gte: 28 } },
      reward: { resources: { duckets: 600 }, cards: ['wrestler.roy_tankard.rare'] } },
  ]

  it('ranks a ladder by tier and groups by family for a /missions screen', () => {
    const byFamily = new Map<string, Mission[]>()
    for (const m of brawlersLadder) byFamily.get(m.family!)?.push(m) ?? byFamily.set(m.family!, [m])
    const ladder = byFamily.get('brawlers')!.sort((a, b) => a.tier! - b.tier!)
    expect(ladder.map((m) => m.tier)).toEqual([1, 2, 3])
  })

  it('progress comes straight from the collection stat the game already computes', () => {
    const ctx = { metrics: { 'archetype.brawler': 12 } } // owns 12 brawlers
    const state = emptyMissionsState()
    const list = listMissions(brawlersLadder, ctx, state)
    expect(list[0].progress).toEqual({ current: 8, target: 8, fraction: 1, status: 'claimable' }) // tier 1 done
    expect(list[1].progress).toEqual({ current: 12, target: 16, fraction: 0.75, status: 'in_progress' }) // tier 2 at 12/16
    expect(list[2].progress.status).toBe('in_progress')
  })

  it('claim grants the reward once and rejects a second claim', () => {
    const ctx = { metrics: { 'archetype.brawler': 30 } } // all 3 tiers complete
    let state = emptyMissionsState()
    const r1 = claim(brawlersLadder, ctx, state, 'brawl_union')
    expect(r1.ok).toBe(true)
    if (!r1.ok) throw new Error('unreachable')
    expect(r1.reward).toEqual({ resources: { duckets: 200 }, packs: { booster: 1 } })
    state = r1.state

    const r2 = claim(brawlersLadder, ctx, state, 'brawl_union')
    expect(r2).toEqual({ ok: false, reason: 'already_claimed' })
  })

  it('"claim all ready" pays out every completed-but-unclaimed rung at once', () => {
    const ctx = { metrics: { 'archetype.brawler': 30 } } // all 3 tiers complete
    const { granted, state } = claimAll(brawlersLadder, ctx, emptyMissionsState())
    expect(granted.map((g) => g.mission.id)).toEqual(['brawl_union', 'brawl_union_2', 'brawl_union_3'])
    expect(state.claimedIds).toHaveLength(3)
  })

  it('"Legend Hunter" (own >=1 legendary) — a single-copy goal, not a count ladder', () => {
    const m: Mission = {
      id: 'legend_hunter', label: 'Legend Hunter', description: 'Land your first legendary card.',
      goal: { kind: 'state', requirement: { metric: 'rarity.legendary', gte: 1 } },
      reward: { resources: { duckets: 500 }, packs: { premium_booster: 1 } },
    }
    expect(missionProgress(m, { metrics: { 'rarity.legendary': 0 } }, emptyMissionsState()).status).toBe('in_progress')
    expect(missionProgress(m, { metrics: { 'rarity.legendary': 1 } }, emptyMissionsState()).status).toBe('claimable')
  })
})

describe('combat/4X: common mission patterns (explore/expand/exploit/exterminate + research)', () => {
  // EXPAND — "get your first 3 planets". Modeled as `state`, not `counter`:
  // owning >=3 planets right now is re-derivable from current empire state
  // (planet count doesn't need historical tracking the way "battles fought" does).
  const firstThreeColonies: Mission = {
    id: 'expand_3_colonies', family: 'expansion', tier: 1,
    label: 'Founding Fathers', description: 'Control 3 colonies at once.',
    goal: { kind: 'state', requirement: { metric: 'planetsOwned', gte: 3 } },
    reward: { resources: { credits: 500 }, flags: ['milestone_expand_3'] },
  }

  it('expand: 3-colony milestone tracks a real progress bar (1/3, 2/3, 3/3)', () => {
    const state = emptyMissionsState()
    expect(missionProgress(firstThreeColonies, {}, state), 'nothing counted yet').toMatchObject({ current: 0, target: 3, status: 'in_progress' })
    expect(missionProgress(firstThreeColonies, { metrics: { planetsOwned: 1 } }, state).fraction).toBeCloseTo(1 / 3)
    expect(missionProgress(firstThreeColonies, { metrics: { planetsOwned: 2 } }, state).fraction).toBeCloseTo(2 / 3)
    expect(missionProgress(firstThreeColonies, { metrics: { planetsOwned: 3 } }, state).status).toBe('claimable')
  })

  // EXPLORE — "discover this thing": a one-off find, modeled as a flag the game
  // sets the moment a scout uncovers it (ancient ruins / a natural wonder).
  const discoverRuins: Mission = {
    id: 'explore_ancient_ruins', label: 'Echoes of the Past', description: 'Discover an Ancient Ruins site.',
    goal: { kind: 'state', requirement: { flag: 'discovered_ancient_ruins' } },
    reward: { resources: { researchPoints: 150 } },
  }

  it('explore: a discovery flag is boolean progress (no partial credit for a find)', () => {
    const notYet = missionProgress(discoverRuins, { flags: [] }, emptyMissionsState())
    expect(notYet).toEqual({ current: 0, target: 1, fraction: 0, status: 'in_progress' })
    const found = missionProgress(discoverRuins, { flags: ['discovered_ancient_ruins'] }, emptyMissionsState())
    expect(found.status).toBe('claimable')
  })

  // RESEARCH — "research this": unlocking a SPECIFIC tech is most naturally a
  // flag (the tech-prereq DAG already tracks "researched" as persistent state);
  // "research your Nth tech" (any tech) is a metric count instead.
  const researchLasers: Mission = {
    id: 'research_lasers', label: 'First Light', description: 'Research Laser Weapons.',
    goal: { kind: 'state', requirement: { flag: 'tech_lasers' } },
    reward: { flags: ['milestone_lasers'] },
  }
  const researchTenTechs: Mission = {
    id: 'research_10_techs', label: 'Renaissance', description: 'Research 10 technologies.',
    goal: { kind: 'state', requirement: { metric: 'techsResearched', gte: 10 } },
    reward: { resources: { credits: 300 } },
  }

  it('research: specific-tech flag vs any-N-techs count are both expressible', () => {
    expect(missionProgress(researchLasers, { flags: ['tech_lasers'] }, emptyMissionsState()).status).toBe('claimable')
    expect(missionProgress(researchTenTechs, { metrics: { techsResearched: 7 } }, emptyMissionsState()).current).toBe(7)
  })

  // EXTERMINATE — "win your first battle": a historical EVENT count that current
  // empire state can't re-derive (a won battle leaves no standing condition) —
  // the canonical `counter` case, fed by the game incrementing battlesWon.
  const conquestLadder: Mission[] = [
    { id: 'conquest_1', family: 'conquest', tier: 1, label: 'First Blood', description: 'Win 1 battle.',
      goal: { kind: 'counter', counterKey: 'battlesWon', target: 1 }, reward: { resources: { credits: 50 } } },
    { id: 'conquest_2', family: 'conquest', tier: 2, label: 'Warmonger', description: 'Win 5 battles.',
      goal: { kind: 'counter', counterKey: 'battlesWon', target: 5 }, reward: { resources: { credits: 250 } } },
    { id: 'conquest_3', family: 'conquest', tier: 3, label: 'Scourge of the Stars', description: 'Win 15 battles.',
      goal: { kind: 'counter', counterKey: 'battlesWon', target: 15 }, reward: { resources: { credits: 800 }, flags: ['milestone_warlord'] } },
  ]

  it('exterminate: a counter ladder progresses as the game increments its own tally', () => {
    const ctx = { counters: { battlesWon: 6 } }
    const list = listMissions(conquestLadder, ctx, emptyMissionsState())
    expect(list.map((m) => m.progress.status)).toEqual(['claimable', 'claimable', 'in_progress'])
    expect(list[2].progress.fraction).toBeCloseTo(6 / 15)
  })

  // COMPOUND — "destroy a rival's capital" (one-off flag) AND "with 10+ techs
  // researched" (a tech-superiority conquest achievement) — exercises `all`.
  const techedConquest: Mission = {
    id: 'tech_superior_conquest', label: 'Overwhelming Force',
    description: 'Destroy a rival capital while at 10+ researched technologies.',
    goal: { kind: 'state', requirement: { all: [{ flag: 'destroyed_enemy_capital' }, { metric: 'techsResearched', gte: 10 }] } },
    reward: { resources: { credits: 1000 }, flags: ['milestone_tech_conquest'] },
  }

  it('compound all/any requirements fall back to boolean progress (no single continuous metric)', () => {
    const partial = missionProgress(techedConquest, { flags: ['destroyed_enemy_capital'], metrics: { techsResearched: 4 } }, emptyMissionsState())
    expect(partial).toEqual({ current: 0, target: 1, fraction: 0, status: 'in_progress' })
    const done = missionProgress(techedConquest, { flags: ['destroyed_enemy_capital'], metrics: { techsResearched: 10 } }, emptyMissionsState())
    expect(done.status).toBe('claimable')
  })

  it('end to end: claim the conquest ladder grants resources and sets a milestone flag for tier 3', () => {
    const ctx = { counters: { battlesWon: 15 } }
    const { granted, state } = claimAll(conquestLadder, ctx, emptyMissionsState())
    expect(granted).toHaveLength(3)
    const tier3 = granted.find((g) => g.mission.id === 'conquest_3')!
    expect(tier3.reward.flags).toEqual(['milestone_warlord'])
    expect(state.claimedIds).toEqual(['conquest_1', 'conquest_2', 'conquest_3'])
  })
})

describe('timing: deadlines and availability windows (not a new goal kind — layered on state/counter)', () => {
  // Deadline: "found 3 colonies by turn 20" — like byTurn in packages/objectives.
  const speedrunExpand: Mission = {
    id: 'speedrun_3_colonies', label: 'Rapid Expansion', description: 'Control 3 colonies by turn 20.',
    goal: { kind: 'state', requirement: { metric: 'planetsOwned', gte: 3 } },
    reward: { resources: { credits: 1000 } },
    expiresBy: 20,
  }

  it('unmet + past the deadline -> failed (not just stuck at in_progress forever)', () => {
    const onTime = missionProgress(speedrunExpand, { metrics: { planetsOwned: 2 }, now: 15 }, emptyMissionsState())
    expect(onTime.status).toBe('in_progress')
    const late = missionProgress(speedrunExpand, { metrics: { planetsOwned: 2 }, now: 21 }, emptyMissionsState())
    expect(late.status).toBe('failed')
  })

  it('met before the deadline is claimable, and stays claimed even after the deadline passes', () => {
    let state = emptyMissionsState()
    const metOnTime = missionProgress(speedrunExpand, { metrics: { planetsOwned: 3 }, now: 18 }, state)
    expect(metOnTime.status).toBe('claimable')
    const r = claim([speedrunExpand], { metrics: { planetsOwned: 3 }, now: 18 }, state, speedrunExpand.id)
    expect(r.ok).toBe(true)
    if (!r.ok) throw new Error('unreachable')
    state = r.state
    // deadline has since passed, but a claimed mission never reverts to failed
    const afterDeadline = missionProgress(speedrunExpand, { metrics: { planetsOwned: 3 }, now: 25 }, state)
    expect(afterDeadline.status).toBe('claimed')
  })

  // Availability window: a seasonal event mission, only offered turns 100-110.
  const anniversaryEvent: Mission = {
    id: 'anniversary_packs', label: 'Founding Anniversary', description: 'Open 5 packs during the anniversary event.',
    goal: { kind: 'counter', counterKey: 'anniversaryPacksOpened', target: 5 },
    reward: { packs: { anniversary_booster: 1 } },
    availableFrom: 100, availableUntil: 110,
  }

  it('a windowed mission is hidden from the list before its window opens', () => {
    const list = listMissions([anniversaryEvent], { now: 95, counters: {} }, emptyMissionsState())
    expect(list).toHaveLength(0)
  })

  it('a windowed mission appears during its window and can be completed/claimed normally', () => {
    const list = listMissions([anniversaryEvent], { now: 105, counters: { anniversaryPacksOpened: 5 } }, emptyMissionsState())
    expect(list).toHaveLength(1)
    expect(list[0].progress.status).toBe('claimable')
  })

  it('a windowed mission disappears once its window closes, even if it was completed and claimed', () => {
    const ctx = { now: 105, counters: { anniversaryPacksOpened: 5 } }
    const { state } = claimAll([anniversaryEvent], ctx, emptyMissionsState())
    expect(state.claimedIds).toEqual(['anniversary_packs'])
    const afterEvent = listMissions([anniversaryEvent], { now: 111, counters: {} }, state)
    expect(afterEvent).toHaveLength(0) // gone with the season
  })
})

describe('validateMissionsConfig', () => {
  const valid: Mission = {
    id: 'm1', label: 'Test', goal: { kind: 'state', requirement: { metric: 'x', gte: 1 } },
    reward: { resources: { gold: 10 } },
  }

  it('accepts a well-formed config', () => {
    expect(validateMissionsConfig({ missions: [valid] })).toEqual({ ok: true, errors: [] })
  })

  it('rejects an empty missions list', () => {
    expect(validateMissionsConfig({ missions: [] }).ok).toBe(false)
  })

  it('rejects duplicate ids, rewardless missions, malformed goals, and tier-without-family', () => {
    const r = validateMissionsConfig({
      missions: [
        valid,
        { ...valid, reward: {} }, // duplicate id AND no reward
        { id: 'm2', label: 'Bad counter', goal: { kind: 'counter', counterKey: '', target: 0 }, reward: { flags: ['x'] } },
        { id: 'm3', label: 'Bad metric', goal: { kind: 'state', requirement: { metric: 'y' } }, reward: { flags: ['x'] } },
        { id: 'm4', label: 'Orphan tier', goal: { kind: 'state', requirement: { flag: 'f' } }, reward: { flags: ['x'] }, tier: 2 },
      ],
    })
    expect(r.ok).toBe(false)
    expect(r.errors).toEqual(expect.arrayContaining([
      expect.stringContaining('duplicate id "m1"'),
      expect.stringContaining('grants nothing'),
      expect.stringContaining('counterKey is required'),
      expect.stringContaining('target must be > 0'),
      expect.stringContaining('needs gte/lte/eq'),
      expect.stringContaining('tier set without a family'),
    ]))
  })
})
