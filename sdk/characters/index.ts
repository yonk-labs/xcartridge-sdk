export * from '../../packages/builds/src/index.js'
export * from '../../packages/strategy-core/src/effects.js'
import { composeEffects, type ModifierSource } from '../../packages/strategy-core/src/effects.js'

/** Apply class, skill, equipment and temporary sources in caller order.
 * Preserve relative health through gear swaps and respecs. */
export function derive(base:Record<string,number>, sources:ModifierSource[],
  caps:Record<string,number>={}, prior?:{hp:number;maxHp:number}) {
  const {stats,trace}=composeEffects(base,sources)
  const capped:string[]=[]
  for (const [stat,value] of Object.entries(stats)) {
    if (!Number.isFinite(value)) throw Error('Invalid stat '+stat)
    if (Object.hasOwn(caps,stat)) {
      if (!Number.isFinite(caps[stat])) throw Error('Invalid cap')
      if (value>caps[stat]) { stats[stat]=caps[stat]; capped.push(stat) }
    }
  }
  if (!(stats.maxHp>0)) throw Error('Expected positive maxHp')
  if (prior && (!Number.isFinite(prior.hp) || !Number.isFinite(prior.maxHp) || prior.maxHp<=0)) throw Error('Invalid health')
  const share=prior ? Math.min(1,Math.max(0,prior.hp/prior.maxHp)) : 1
  return {stats,trace,capped,hp:share*stats.maxHp}
}
