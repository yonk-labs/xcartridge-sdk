import {test,expect} from 'vitest'
import {riskLadder} from '../progression/index.js'
test('risk ladder allows a single cash-out or a committed next stage',()=>{
 const prizes=[10,25], ladder=riskLadder(prizes)
 prizes[0]=999
 const first=ladder.start(), won=ladder.step(first,0,'win')!
 expect(won.run.pot).toBe(10)
 expect(won.payout).toBe(0)
 expect(ladder.step(won.run,0,'win')).toBeNull()
 const take=ladder.step(won.run,1,'bank')!
 expect(take.payout).toBe(10)
 expect(ladder.step(take.run,1,'bank')).toBeNull()
 const next=ladder.step(structuredClone(won.run),1,'continue')!
 expect(ladder.step(next.run,1,'bank')).toBeNull()
 expect(ladder.step(next.run,0,'lose')).toBeNull()
 expect(ladder.step(next.run,1,'lose')).toEqual({run:{phase:'lost',cleared:1,pot:0},payout:0})
 expect(ladder.step(next.run,1,'win')).toEqual({run:{phase:'banked',cleared:2,pot:0},payout:35})
 expect(()=>ladder.check({...won.run,pot:11})).toThrow()
 expect(()=>riskLadder([Number.MAX_SAFE_INTEGER,1])).toThrow()
 expect(()=>riskLadder([])).toThrow()
})
