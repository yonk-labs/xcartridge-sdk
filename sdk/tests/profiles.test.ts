import { test, expect } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { editBoard, undoBoard, nextHint } from '../puzzle-board/index.js'
import { commitQuote, settlePeriod } from '../economy/index.js'
import { claim, settleCounters } from '../progression/index.js'
import { openSlot } from '../storage/index.js'

test('board edits are isolated, bounded and monotonically revisioned across undo', () => {
  const initial = {board:{n:1},revision:0,history:[]}
  expect(editBoard(initial,0,draft=>{draft.n++;return false})).toBeNull()
  expect(initial.board.n).toBe(1)
  const change = (board:{n:number})=>{board.n++;return true}
  const first = editBoard(initial,0,change)!
  const second = editBoard(first,1,change,1)!
  const back = undoBoard(second)!
  expect(back).toEqual({board:{n:2},history:[],revision:3})
  expect(editBoard(back,1,change)).toBeNull()
  expect(undoBoard(back)).toBeNull()
})
test('bounded search distinguishes unknown, exhausted, complete and a legal hint', () => {
  const seek = (start:number, budget:number, goal:number) => nextHint(start,{
    key:String,won:n=>n===goal,moves:()=>[0,1],apply:(n,i)=>i===0?n:(n+1)%5,budget})
  expect(seek(0,1,2).kind).toBe('unknown')
  expect(seek(0,20,5).kind).toBe('exhausted')
  expect(seek(2,20,2).kind).toBe('complete')
  expect(seek(0,20,2)).toMatchObject({kind:'hint',move:1})
})
test('two-leg fleet acquisition rejects stale, repriced and partially feasible edits',()=>{
  const a = {cash:30,revision:4,assets:{ships:1}}
  const q = {id:'cargo',revision:4,cost:20,recurring:1}
  const add = (assets:{ships:number})=>{assets.ships++;return true}
  expect(commitQuote(a,{...q,revision:3},()=>q,add)).toMatchObject({reason:'stale'})
  expect(commitQuote(a,q,()=>({...q,cost:21}),add)).toMatchObject({reason:'changed'})
  expect(commitQuote({...a,cash:19},q,()=>q,add)).toMatchObject({reason:'funds'})
  expect(commitQuote(a,q,()=>q,s=>{add(s);return false})).toMatchObject({reason:'blocked'})
  expect(commitQuote(a,q,()=>q,add)).toEqual({ok:true,account:{cash:10,revision:5,assets:{ships:2}}})
  expect(a).toEqual({cash:30,revision:4,assets:{ships:1}})
  expect(settlePeriod(10,2,1,6,2)).toEqual({sold:1,revenue:6,expenses:2,idle:1,unmet:0,cash:14})
  expect(()=>settlePeriod(Number.MAX_SAFE_INTEGER,2,1,6,2)).toThrow()
})
test('a continued run pays only the delta after reload and a stale claim retry',async()=>{
  const slot = await openSlot('continued-run','slot',new IDBFactory())
  const initial = {gameId:'continued-run',revision:0,saveVersion:1,tick:0,seed:47,
    state:{kills:0,checkpoint:null as null|{kills:number}}}
  const pay = (kills:number)=>(s:typeof initial.state)=>{
    const {delta,checkpoint} = settleCounters(s.checkpoint,{kills})
    return {kills:s.kills+delta.kills,checkpoint}
  }
  await claim(slot,initial,'victory',pay(10))
  const saved = await slot.load() as typeof initial
  expect((await claim(slot,saved,'endless',pay(12))).status).toBe('ok')
  const retry = await claim(slot,saved,'endless',pay(12))
  expect(retry.status).toBe('duplicate')
  expect(retry.snapshot?.state).toMatchObject({kills:12})
  slot.close()
})
