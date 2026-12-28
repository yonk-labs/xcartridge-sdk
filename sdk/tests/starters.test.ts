import { test, expect } from 'vitest'
import { makeRng } from '../runtime/index.js'
import { credits, createBoard, legalMoves, trySwap } from '../match3/index.js'

test('a saved cascade pays once per removed tile even with special effects',()=>{
  const rng=makeRng(103)
  const board=createBoard(5,5,5,rng)
  for(let i=0;i<50;i++){
    const [a,b]=legalMoves(board)[0]
    const swap=trySwap(board,a,b,rng)
    const earned=credits(swap.frames,['strike','shield','heal','charge','strike'])
    const queue=JSON.parse(JSON.stringify(earned)) as typeof earned
    expect(queue.reduce((n,f)=>n+Object.values(f.totals).reduce((x,y)=>x+y,0),0)).toBe(swap.cleared)
    expect(queue.map(f=>f.step)).toEqual(swap.frames.map(f=>f.step))
  }
})
