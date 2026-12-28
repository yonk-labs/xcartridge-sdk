export * from '../../packages/city/src/index.js'

import { buildingAt, place, setRoad, type BuildingDef, type CityGrid } from '../../packages/city/src/placement.js'
import { inBounds,neighbors4,type Cell } from '../../packages/strategy-core/src/grid.js'

export type District = {grid:CityGrid; cash:number}
export type Construction = {type:'road';cost:number;extend?:boolean}|{type:'building';def:BuildingDef}
// A preview is a detached candidate. Refused placements leave both the grid
// and treasury untouched. Terrain policy is shared by roads and whole lots.
export function construct(source:District,at:Cell,order:Construction,terrainOk:(tile:number)=>boolean=()=>true) {
  const {grid:g,cash}=source
  const cost=order.type==='road'?order.cost:order.def.cost
  const fail=(reason:string)=>({ok:false as const,reason,state:source})
  if(!Number.isSafeInteger(cash)||!Number.isSafeInteger(cost)||cost<0||cash<cost)return fail('funds')
  const inside=(p:Cell)=>inBounds(p,g.w,g.h)
  if(!Number.isInteger(at.x)||!Number.isInteger(at.y)||!inside(at))return fail('outside')
  const index=(p:Cell)=>p.y*g.w+p.x
  let grid:CityGrid
  if(order.type==='road'){
    if(!terrainOk(g.terrain[index(at)])||g.roads[index(at)]||buildingAt(g,at))return fail('blocked')
    if(order.extend&&!neighbors4(at).some(c=>inside(c)&&g.roads[index(c)]))return fail('disconnected')
    grid=setRoad(g,at,true)
  }else{
    if(![order.def.w,order.def.h].every(n=>Number.isSafeInteger(n)&&n>0)||order.def.w>g.w||order.def.h>g.h)
      return fail('footprint')
    const result=place(g,order.def,at,terrainOk)
    if(!result.building)return fail(result.error??'blocked')
    grid=result.grid
  }
  return {ok:true as const,state:{grid,cash:cash-cost}}
}

// The tiles a drag covers: across, then down. Every step shares an edge, so a
// road drawn along it is always connected.
export function dragPath(from:Cell,to:Cell):Cell[] {
  if(![from.x,from.y,to.x,to.y].every(Number.isSafeInteger))throw Error('Invalid drag')
  const path=[{x:from.x,y:from.y}]
  let {x,y}=from
  while(x!==to.x)path.push({x:x+=Math.sign(to.x-x),y})
  while(y!==to.y)path.push({x,y:y+=Math.sign(to.y-y)})
  return path
}
// Build every tile of a drag or none of it. A road stroke crosses existing road
// for free. Call it on pointer move for a preview and on release to commit.
// Clones the grid per tile. Batch the writes if long drags on large maps show up in a trace.
export function constructStroke(source:District,cells:readonly Cell[],order:Construction,terrainOk?:(tile:number)=>boolean) {
  let state=source
  const built:Cell[]=[]
  for(const at of cells){
    if(order.type==='road'&&inBounds(at,source.grid.w,source.grid.h)&&state.grid.roads[at.y*source.grid.w+at.x])continue
    const step=construct(state,at,order,terrainOk)
    if(!step.ok)return {ok:false as const,reason:step.reason,at,state:source}
    state=step.state
    built.push(at)
  }
  if(!built.length)return {ok:false as const,reason:'nothing',at:undefined,state:source}
  return {ok:true as const,state,built,cost:source.cash-state.cash}
}
// Refund exactly what a construction spent and keep money earned since. Null
// when the site has changed, because restoring it would erase later work.
export function undoConstruction(current:District,before:District,after:District):District|null {
  if(JSON.stringify(current.grid)!==JSON.stringify(after.grid))return null
  return {grid:before.grid,cash:current.cash+before.cash-after.cash}
}
