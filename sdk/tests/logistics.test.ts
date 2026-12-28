import {expect,test} from 'vitest'
import {quoteRoute} from '../logistics/index.js'
const road={distance:7,demand:5,fare:8,handling:2}
const truck={capacity:4,speed:3,runningCost:6,upkeep:3}
test('return leg and handling both count, last partial load pays full cost',()=>{
  expect(quoteRoute(road,truck,1,7)).toMatchObject({cycle:8,trips:0,profit:-3,unmet:5})
  expect(quoteRoute(road,truck,1,16)).toMatchObject({trips:2,profit:25,sold:5,idle:3})
  expect(quoteRoute(road,truck,3,16)).toMatchObject({trips:6,used:2,expenses:21})
  expect(quoteRoute(road,truck,0,8)).toMatchObject({trips:0,profit:0,unmet:5})
})
test('malformed routes and unsafe products are refused',()=>{
  for(const speed of [0,-1,Infinity,0.5])expect(()=>quoteRoute(road,{...truck,speed},1,9)).toThrow()
  expect(()=>quoteRoute(road,truck,Number.MAX_SAFE_INTEGER,9)).toThrow()
})
