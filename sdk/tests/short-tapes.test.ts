import {test,expect} from 'vitest'
import {encodeTape,decodeTape} from '../input/index.js'
test('13-bit input packets round-trip held inputs, edges and all values',()=>{
 const frames=[...Array(65).fill(8191),...Array.from({length:8192},(_,i)=>i)]
 const text=encodeTape(frames,frames.length)
 expect(text).toMatch(/^[A-Za-z0-9_-]+$/)
 expect(decodeTape(text,frames.length)).toEqual(frames)
 expect(encodeTape([0],1)).toBe('AAA')
 expect(encodeTape(Array(32).fill(8191),32)).toBe('___')
})
test('bounds apply to decoded ticks and text before replay',()=>{
 for(const text of ['','AA','   ','<b>','AAA\nAA','AAA___','AAA'.repeat(33)])expect(()=>decodeTape(text,32)).toThrow()
 for(const n of [0,NaN,1.5,65537])expect(()=>decodeTape('AAA',n)).toThrow()
 for(const array of [[],[1,2],[-1],[1.5],[8192]])expect(()=>encodeTape(array,1)).toThrow()
})
