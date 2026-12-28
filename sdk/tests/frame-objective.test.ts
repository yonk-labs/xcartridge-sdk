import {test,expect} from 'vitest'
import {frameObjective} from '../render-canvas/index.js'

test('keep world targets and player clear of a landscape HUD',()=>{
  expect(frameObjective(195,333,123,284)).toEqual({offset:-49,marker:284,clipped:false})
  expect(frameObjective(195,154,123,284)).toEqual({offset:0,marker:154,clipped:false})
  expect(frameObjective(195,-90,123,284)).toEqual({offset:89,marker:123,clipped:true})
  for(let p=-20;p<420;p+=13)for(let t=-100;t<540;t+=11){
    const f=frameObjective(p,t,123,284)
    expect(p+f.offset>=123&&p+f.offset<=284).toBe(true)
    expect(f.clipped).toBe(Math.abs(t-p)>161)
    expect(f.marker>=123&&f.marker<=284).toBe(true)
  }
  expect(()=>frameObjective(10,100,90,60)).toThrow()
})
test('reserve extra room for the objective ring while keeping the pilot visible',()=>{
  expect(frameObjective(195,280,123,284,36)).toEqual({offset:-32,marker:248,clipped:false})
  expect(frameObjective(155,310,123,284,36)).toEqual({offset:-32,marker:278,clipped:false})
  expect(frameObjective(195,420,123,284,36)).toEqual({offset:-72,marker:284,clipped:true})
  expect(frameObjective(7,7,5,5,10)).toEqual({offset:-2,marker:5,clipped:false})
  expect(()=>frameObjective(1,3,0,5,-1)).toThrow()
})
