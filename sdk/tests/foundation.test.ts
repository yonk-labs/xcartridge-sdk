import { expect, test } from 'vitest'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { type GameModule, type Manifest, type Snapshot, parseManifest } from '../contracts/index.js'
import { createRuntime, replaceableWorker } from '../runtime/index.js'
import { deviceMatrix, evidenceIssues, replay } from '../testkit/index.js'
import { openSlot, migrate } from '../storage/index.js'
import { diagnostics } from '../diagnostics/index.js'
import { assetVariant, resolutionController, warmup } from '../render-canvas/index.js'
import { stick } from '../input/index.js'

const common = {id:'test-sdk',version:'1.0.0', saveVersion:1, renderer:'dom' as const,offline:true,
  budgets:{initialJsKB:350,firstPlayableKB:1500,maxDpr:2}}
const m: Manifest = {...common, tickHz:60}
const cmd = {tick:1,seq:0,type:'move',args:1}
type State = { n:number; moves:number[] }
const game: GameModule<State,State> = {
  init:n => ({n,moves:[]}),
  legal:(_,c) => c.type === 'move',
  step(s,commands) { s.n++; s.moves.push(...commands.map(c=>Number(c.args))); return s },
  project:s=>s, encode:s=>s, decode:s=>s as State,
}
test('five clock types are mutually exclusive including the implicit fixed policy', () => {
  for (const schedule of [{tickHz:60},{scheduler:'timed-puzzle',tickMs:75},{scheduler:'turn'},{scheduler:'calendar'},{scheduler:'move'}])
    expect(parseManifest({...common,...schedule})).toEqual({...common,...schedule})
  for (const schedule of [{},{tickHz:0},{tickHz:30,tickMs:999},{scheduler:'turn',tickMs:1},{scheduler:'timed-puzzle',tickMs:0},{scheduler:'fixed',tickMs:60},{tickHz:60,unknown:true}])
    expect(()=>parseManifest({...common,...schedule})).toThrow()
})
test('the first-load target is optional but never malformed',()=>{
  const {firstPlayableKB,...budgets}=common.budgets
  expect(parseManifest({...common,tickHz:60,budgets}).budgets).toEqual(budgets)
  for (const bad of [{...budgets,firstPlayableKB:0},{...budgets,totalKB:3000},{firstPlayableKB,maxDpr:2}])
    expect(()=>parseManifest({...common,tickHz:60,budgets:bad})).toThrow(/budgets/)
})
test.each([30,60,90,120,144])('same logical ticks at %i display Hz', hz => {
  const run = createRuntime(m,game,9)
  run.enqueue(cmd)
  for (let i=0; i<=hz*2; i++) run.frame(i*1000/hz)
  expect(run.snapshot(0)).toEqual(replay(m,game,9,[cmd],120))
})
test('caps catch-up, prevents phantom resume time and disposes', () => {
  const r = createRuntime(m,game,3)
  r.frame(0)
  expect(r.frame(1200)).toBe(3)
  expect(r.droppedMs).toBeCloseTo(1150)
  r.pause()
  expect(r.frame(5000)).toBe(0)
  r.resume()
  expect(r.frame(6000)).toBe(0)
  r.dispose()
  expect(()=>r.step()).toThrow(/disposed/)
})
test('snapshots, projected state and future commands do not alias the game', () => {
  const r = createRuntime(m,game,1)
  const last = {...cmd,tick:2,seq:2,args:5}
  r.enqueue(last)
  last.args = 10
  expect(()=>r.enqueue(last)).toThrow(/Duplicate/)
  r.enqueue({...cmd,tick:2})
  r.step()
  expect(()=>r.enqueue(cmd)).toThrow(/past/)
  const saved = r.snapshot(2)
  const restored = createRuntime(m,game,100,saved)
  ;(saved.state as State).n = 10
  restored.view().moves.push(12)
  expect(restored.step()).toBe(false)
  restored.resume()
  restored.step()
  expect(restored.view()).toEqual({n:3,moves:[1,5]})
  expect(()=>createRuntime(m,game,1,{...saved,gameId:'foreign'})).toThrow(/foreign/)
  expect(()=>createRuntime(m,game,1,{...saved,saveVersion:99})).toThrow(/Newer/)
})
test.each(['turn','move'] as const)('%s advances only on legal input', scheduler => {
  const r = createRuntime({...common,scheduler},game,0)
  r.enqueue({...cmd,type:'invalid'})
  expect(r.step()).toBe(false)
  r.enqueue(cmd)
  expect(r.frame(4000)).toBe(0)
  expect(r.step()).toBe(true)
  expect(r.step()).toBe(false)
  expect(r.tick).toBe(1)
})
test('a command that breaks the rules is told once and is not saved with the game', () => {
  const fragile: GameModule<State,State> = { ...game,
    legal: (_, c) => { if (c.type === 'odd') throw Error('No such type'); return true },
    step(s, commands) { if (commands.some(c => c.type === 'bad')) throw Error('No such door'); s.n++; return s } }
  for (const clock of [{ tickHz: 60 as const }, { scheduler: 'move' as const }, { scheduler: 'calendar' as const }]) for (const type of ['bad', 'odd']) {
    const manifest = { ...common, ...clock } as Manifest, run = (r: ReturnType<typeof createRuntime<State,State>>) => clock.scheduler === 'calendar' ? r.drain(1) : r.step()
    const first = createRuntime(manifest, fragile, 7)
    if (clock.scheduler === 'calendar') first.schedule(3)
    first.enqueue({ tick: 1, seq: 0, type, args: null }); first.enqueue({ tick: 2, seq: 0, type: 'move', args: 1 })
    const stuck = first.snapshot(0)
    expect(() => run(first)).toThrow(/No such/)
    expect(first.snapshot(0).pending?.map(c => c.type)).toEqual(['move'])
    // A save from before this rule still has it. It is told once more, and then the game goes on.
    const again = createRuntime(manifest, fragile, 7, stuck); again.resume()
    expect(() => run(again)).toThrow(/No such/)
    if (clock.scheduler === 'move') again.enqueue({ tick: 1, seq: 0, type: 'move', args: 1 })
    run(again); expect([again.tick, again.view()?.n]).toEqual([1, 8])
  }
})
test('calendar preserves all queued periods through a mid-batch checkpoint', () => {
  const cal: Manifest = {...common,scheduler:'calendar'}
  const r = createRuntime(cal,game,0)
  r.schedule(100)
  r.frame(1)
  const copy = createRuntime(cal,game,0,r.snapshot(1))
  expect(copy.backlog).toBe(97)
  expect(copy.drain(10)).toBe(0)
  copy.resume()
  while (copy.backlog) copy.drain(17)
  expect(copy.view().n).toBe(100)
})
const save: Snapshot = {gameId:m.id,revision:1,saveVersion:1,seed:1,tick:0,state:{coins:1}}
test('two writers, lost acknowledgement, duplicate batch and slot isolation',async()=>{
  const factory = new IDBFactory()
  const [a,b,other] = await Promise.all(['one','one','two'].map(slot=>openSlot(m.id,slot,factory)))
  const writes = await Promise.all([a.commit(save,0,['first']),b.commit(save,0,['second'])])
  expect(writes.sort()).toEqual(['conflict','ok'])
  expect(await b.commit(save,0,['first'])).toBe('duplicate')
  expect(await a.commit({...save,revision:2},1,['second','second'])).toBe('duplicate')
  expect(await a.commit({...save,revision:2},1,['second'])).toBe('ok')
  expect(await other.commit(save,0,['first'])).toBe('ok')
  expect((await other.load())?.revision).toBe(1)
  a.close(); b.close(); other.close()
})
test('transaction abort after successful put rolls back claim and state',async()=>{
  const slot = await openSlot(m.id,'one',new IDBFactory())
  const put = IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put = function(value,key) {
    const request = put.call(this,value,key)
    request.onsuccess = () => this.transaction.abort()
    return request
  }
  try { await expect(slot.commit(save,0,['id'])).rejects.toThrow() }
  finally { IDBObjectStore.prototype.put = put }
  expect(await slot.load()).toBeNull()
  expect(await slot.commit(save,0,['id'])).toBe('ok')
  slot.close()
})
test('migration validates before write, retains previous schema and refuses rollback',async()=>{
  const slot = await openSlot(m.id,'one',new IDBFactory())
  await slot.commit(save,0)
  expect(()=>migrate(save,2,{},()=>true)).toThrow(/Missing/)
  expect(()=>migrate(save,2,{1:()=>null},()=>false)).toThrow(/Invalid/)
  const upgraded = migrate(save,2,{1:s=>Object.assign(s as object,{xp:10})},Boolean)
  expect(await slot.commit(upgraded,1)).toBe('ok')
  expect(await slot.backup()).toEqual(save)
  await expect(slot.commit({...save,revision:3},2)).rejects.toThrow(/downgrade/)
  expect(await slot.exportRaw()).toEqual(upgraded)
  slot.close()
})
test('worker replacement terminates CPU work and rejects late messages',()=>{
  let stopped=0
  const jobs: Worker[] = []
  const results: number[] = []
  const worker = replaceableWorker<number,number>(() => {
    const w = { terminate:()=>stopped++,postMessage:()=>{} } as unknown as Worker
    jobs.push(w)
    return w
  },n=>results.push(n),e=>{throw e})
  worker.run(1); worker.run(2)
  jobs.forEach((w,i)=>w.onmessage!(new MessageEvent('message',{data:i})))
  expect(stopped).toBe(2)
  expect(results).toEqual([1])
  worker.dispose()
  expect(()=>worker.run(3)).toThrow(/disposed/)
})
test('bounded timings, normalized stick, hysteresis, allowed tiers, cancellation',async()=>{
  const metrics = diagnostics(2)
  for (const n of [50,5,8]) metrics.sample('sim',n)
  expect(metrics.export().sim).toEqual({total:3,retained:2,p50:5,p95:8,max:8})
  expect(stick(2,0,50).x).toBe(0)
  expect(stick(100,0,50).x).toBe(1)
  const q = resolutionController(3,1)
  q.sample(30)
  expect(q.ratio(3)).toBe(1.75)
  q.sample(16); q.sample(16)
  expect(q.ratio(3)).toBe(1.75)
  q.sample(16)
  expect(q.ratio(3)).toBe(2)
  expect(assetVariant([32,64,128].map(width=>({width,height:width,url:'/'+width,hash:'a'})),50,['https://local'],'https://local/').width).toBe(64)
  await expect(warmup([1],()=>{},AbortSignal.abort())).rejects.toThrow()
})
test('gate refuses the shape-valid failed record and incomplete device coverage',()=>{
  const record = {gameId:m.id,buildHash:'abc',physical:true,durationSeconds:900,device:'test fixture',os:'iOS',browser:'Safari',
    temperature:'nominal',quality:'low',criticalErrors:0,pauseLostCount:0,pauseCount:30,maxTicksPerFrame:3,saveRestorePassed:true,
    samples:{frameP95Ms:31,simP95Ms:7,pauseP95Ms:95,inputP95Ms:85},counts:{frameP95Ms:20000,simP95Ms:20000,pauseP95Ms:30,inputP95Ms:100}}
  expect(evidenceIssues(record,m.id,'abc')).toEqual([])
  expect(deviceMatrix([record],m.id,'abc')).toHaveLength(3)
  expect(evidenceIssues({...record,physical:false,durationSeconds:0,criticalErrors:19,saveRestorePassed:false,pauseLostCount:5},m.id,'abc')).toHaveLength(5)
  expect(evidenceIssues(record,m.id,'other')).toContain('Wrong build')
})
