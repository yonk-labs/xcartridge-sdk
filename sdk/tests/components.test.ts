import { expect,test } from 'vitest'
import { construct,newGrid } from '../city/index.js'
import { playRound,roundRobin,rotateLineup,createHealth } from '../sports/index.js'
import { dispatchFleet } from '../logistics/index.js'
import { traceRoute } from '../puzzle-board/index.js'

test('dispatch does not sell the same demand twice or skip idle costs',()=>{
  const routes=[{distance:6,demand:5,handling:2,fare:4}]
  const models=[{speed:3,capacity:3,runningCost:3,upkeep:4}]
  const loads=[{line:0,model:0},{line:0,model:0}]
  const report=dispatchFleet(routes,models,loads,16)
  expect(report.vehicles.map(q=>q.sold)).toEqual([5,0])
  expect(report.profit).toBe(6)
  expect(routes[0].demand).toBe(5)
  expect(()=>dispatchFleet(routes,models,[...loads,{line:5,model:0}],16)).toThrow()
})

test('budget, terrain, road extension and the entire building footprint agree',()=>{
  const empty={grid:newGrid(3,2,[0,1,0,0,0,0]),cash:5}
  const site=construct(empty,{x:0,y:1},{type:'road',cost:1}).state
  const def={kind:'mill',cost:4,touchRoad:true,w:2,h:1}
  const order={type:'building' as const,def}
  expect(construct(site,{x:0,y:0},order,t=>t===0).state).toBe(site)
  expect(construct(site,{x:2,y:1},{type:'road',cost:1,extend:true}).state).toBe(site)
  expect(construct(site,{x:1,y:1},order).state.cash).toBe(0)
  expect(construct({...site,cash:2},{x:1,y:1},order).ok).toBe(false)
  expect(site.grid.buildings).toHaveLength(0)
})

test('invalid scores cannot partially post a round or trigger a second result',()=>{
  const schedule=roundRobin(['a','b','c','d'])
  const initial={round:0,results:[]}
  const score=()=>({homeScore:1,awayScore:0})
  let calls=0
  expect(()=>playRound(schedule,initial,()=>({...score(),awayScore:-calls++}))).toThrow()
  expect(initial.results).toEqual([])
  const first=playRound(schedule,initial,score)!
  expect(first.results.length).toBe(2)
  expect(playRound(schedule,first,score,0)).toBeNull()
  expect(()=>playRound([schedule[0],schedule[0]],initial,score)).toThrow()
  const options={minutes:30,fatiguePerMinute:1,restDays:1,recoveryPerDay:15}
  const team=[createHealth(),createHealth(75)]
  expect(rotateLineup(team,[0],options).map(h=>h.condition)).toEqual([70,90])
  expect(()=>rotateLineup(team,[0,0],options)).toThrow()
  expect(team[0].condition).toBe(100)
})

test('track tracing stops at edges, broken links and loops',()=>{
  const ports=[[1,3],[0,2],[1,2],[2,3],[0,3],[0,1]]
  const start={cell:0,port:3}
  expect(traceRoute([0,0],2,ports,start,{cell:1,port:1}).won).toBe(true)
  expect(traceRoute([0,0,0,0],2,ports,start,{cell:3,port:1}).path.size).toBe(2)
  expect(traceRoute([0,1],2,ports,start,{cell:1,port:1}).stop).toBe('blocked')
  expect(traceRoute([2,3,5,4],2,ports,{cell:0,port:2},{cell:3,port:1}).stop).toBe('cycle')
})
