import { settlePeriod,amount } from '../economy/index.js'
export * from '../../packages/strategy-map/src/index.js'
export * as convoy from '../../packages/convoy/src/convoy.js'

export type Route = { distance:number; demand:number; fare:number; handling:number }
export type Vehicle = { capacity:number; speed:number; runningCost:number; upkeep:number }

// Quote each leg in integer periods and minor currency units. Only a full
// return trip frees capacity for another departure. Upkeep applies when idle.
export function quoteRoute(r:Route,v:Vehicle,count:number,period:number) {
  for(const n of [r.distance,v.capacity,v.speed,period])
    if(amount(n)<=0) throw Error('Expected positive route scale')
  for(const n of [r.handling,r.demand,r.fare,v.runningCost,v.upkeep,count])
    if(amount(n)<0) throw Error('Negative route input')
  const travel=amount(Math.ceil(r.distance/v.speed))
  const cycle=amount(2*travel+r.handling)
  const trips=amount(count*Math.floor(period/cycle))
  const capacity=amount(trips*v.capacity)
  const used=Math.min(trips,Math.ceil(r.demand/v.capacity))
  const cost=amount(amount(count*v.upkeep)+amount(used*v.runningCost))
  const {cash:profit,...result}=settlePeriod(0,capacity,r.demand,r.fare,cost)
  return {cycle,trips,used,capacity,profit,...result}
}

export type Assignment = { line:number; model:number }
// Dispatch order determines priority. A second truck on the same route sees
// only demand left by the first. Idle vehicles still incur upkeep.
export function dispatchFleet(routes:readonly Route[],models:readonly Vehicle[],assignments:readonly Assignment[],period:number) {
  const remaining=routes.map(r=>amount(r.demand))
  let profit=0
  const vehicles=assignments.map(({line,model})=>{
    if(!Number.isSafeInteger(line)||!Number.isSafeInteger(model)||!routes[line]||!models[model])
      throw Error('Unknown route or vehicle')
    const result=quoteRoute({...routes[line],demand:remaining[line]},models[model],1,period)
    remaining[line]-=result.sold
    profit=amount(profit+result.profit)
    return {...result,line,model}
  })
  return {vehicles,profit,remaining}
}
