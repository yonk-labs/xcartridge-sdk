// A reference brain + applier pair — enough behavior to soak (harvest, sue
// for peace, declare war on the outweighed) without pretending to be game
// design. A real game injects its own pair; this one exists so the driver is
// runnable and testable out of the box, and to demonstrate the seam's shape.
//
// Determinism discipline: targets are picked by FIRST MATCH in world.order
// (the fixed decision order), never by Math.random or map iteration order;
// the only rng use is the harvest yield, drawn through the driver's seam.

import { joinFaction } from './factions.js'
import { setStance, type WorldState } from './nations.js'
import type { ActionApplier, NationBrain } from './driver.js'

/** The reference action vocabulary (a game's is its own). */
export type ReferenceKind = 'harvest' | 'makePeace' | 'declareWar' | 'proposeAlliance' | 'joinFaction'

/** Apply a reference action to the working world. Mechanical checks only;
 *  rejections are events with verbatim reasons (never silent no-ops). */
export const referenceApplier: ActionApplier = (world, actor, action) => {
  const me = world.nations[actor]
  if (!me) return [{ kind: 'rejected', data: { reason: `no nation called ${actor}` } }]
  switch (action.kind) {
    case 'harvest': {
      const amount = ((action.payload as { amount?: number })?.amount ?? 1) | 0
      me.resources.gold = (me.resources.gold ?? 0) + amount
      return [{ kind: 'harvested', data: { amount } }]
    }
    case 'makePeace': {
      if (!action.target || !world.nations[action.target]) {
        return [{ kind: 'rejected', data: { reason: `no nation called ${action.target}` } }]
      }
      setStance(world, actor, action.target, 'peace')
      return [{ kind: 'peaceMade', data: { with: action.target } }]
    }
    case 'declareWar': {
      if (!action.target || !world.nations[action.target]) {
        return [{ kind: 'rejected', data: { reason: `no nation called ${action.target}` } }]
      }
      setStance(world, actor, action.target, 'war')
      return [{ kind: 'warDeclared', data: { on: action.target } }]
    }
    case 'proposeAlliance': {
      if (!action.target || !world.nations[action.target]) {
        return [{ kind: 'rejected', data: { reason: `no nation called ${action.target}` } }]
      }
      setStance(world, actor, action.target, 'ally')
      return [{ kind: 'allianceFormed', data: { with: action.target } }]
    }
    case 'joinFaction': {
      if (!action.target) return [{ kind: 'rejected', data: { reason: 'joinFaction needs a target faction' } }]
      const joined = joinFaction(world, action.target, actor)
      return joined.ok
        ? [{ kind: 'factionJoined', data: { faction: action.target } }]
        : [{ kind: 'rejected', data: { reason: joined.reason } }]
    }
    default:
      return [{ kind: 'rejected', data: { reason: `${actor} has no verb called ${action.kind}` } }]
  }
}

/**
 * The reference brain: sue for peace when war-weary and broke, prey on the outweighed when rich and
 * aggressive, otherwise harvest. Persona weights come from the nation's agenda.
 */
export const referenceBrain: NationBrain = (ctx) => {
  const me = ctx.world.nations[ctx.self]
  const gold = me.resources.gold ?? 0
  const aggression = me.agenda.aggression ?? 0.5
  const wars = ctx.world.order.filter((id) => id !== ctx.self && me.stances[id] === 'war')

  // War-weariness: at war and running dry → sue for peace with the first
  // foe in fixed order.
  if (wars.length > 0 && gold < 30) return { kind: 'makePeace', target: wars[0] }

  // Opportunity: rich and aggressive → war on the first non-ally we outweigh.
  if (gold >= 40 && aggression > 0.5) {
    const prey = ctx.world.order.find((id) => {
      if (id === ctx.self || me.stances[id] === 'war' || me.stances[id] === 'ally') return false
      const theirs = ctx.world.nations[id].resources.gold ?? 0
      return theirs < gold - 20
    })
    if (prey) return { kind: 'declareWar', target: prey }
  }

  // Otherwise: harvest (yield through the driver's rng seam).
  return { kind: 'harvest', payload: { amount: 1 + Math.floor(ctx.rng() * 3) } }
}

/** Count wars a nation is currently fighting (test/soak convenience). */
export const warCount = (world: WorldState, id: string): number =>
  Object.values(world.nations[id]?.stances ?? {}).filter((s) => s === 'war').length
