import {test,expect} from 'vitest'
import {comparePilots,targetObstructions} from '../testkit/index.js'
test('pilot comparisons keep the exact seeds and reject unmatched metrics',()=>{
 const p=comparePilots([3,1],['idle','vent'],(seed,strategy)=>({wins:Number(strategy==='vent'&&seed===1),cash:seed}))
 expect(p.map(row=>row.mean)).toEqual([{wins:0,cash:2},{wins:.5,cash:2}])
 expect(p[1].samples[1].seed).toBe(1)
 expect(()=>comparePilots([1,1],['a','b'],()=>({n:1}))).toThrow()
 expect(()=>comparePilots([1],['a','b'],(_,s)=>({[s]:1}))).toThrow()
 expect(()=>comparePilots([1],['a','b'],()=>({n:Infinity}))).toThrow()
})
test('projected target can be hidden even when no panels overlap',()=>{
 const viewport={left:0,top:0,right:844,bottom:390}
 const panels={heat:{left:205,top:317,right:445,bottom:384}}
 const truck={left:247,top:306,right:286,bottom:365}
 expect(targetObstructions(truck,viewport,panels)).toEqual(['heat'])
 expect(targetObstructions({...truck,top:260,bottom:317},viewport,panels)).toEqual([])
 expect(targetObstructions({...truck,bottom:400},viewport,panels)).toEqual(['viewport','heat'])
})
