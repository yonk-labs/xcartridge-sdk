import { afterEach, expect, test, vi } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import type { GameModule, Manifest, Snapshot } from '../contracts/index.js'
import { createRuntime } from '../runtime/index.js'
import { replay } from '../testkit/index.js'
import { openSlot } from '../storage/index.js'
import { accrue } from '../economy/index.js'
import { construct, constructStroke, dragPath, frontageDistance, newGrid, setRoad, undoConstruction, walkingDistance } from '../city/index.js'
import { audioBus } from '../audio/index.js'
import { afterPaint } from '../diagnostics/index.js'
import { idlePolicy, menuAnimation } from '../render-canvas/index.js'

const m: Manifest = {id:'tiny-shop',version:'1.0.0',saveVersion:1,renderer:'dom',offline:true,scheduler:'calendar',
  budgets:{initialJsKB:350,firstPlayableKB:1500,maxDpr:2}}
type Shop = { day:number; cash:number; rent:number; luck:number }
// Mutates in place on purpose. A forecast must not leak through that.
const shop: GameModule<Shop,Shop> = {
  init: seed => ({day:0,cash:100,rent:0,luck:seed}),
  legal: (s,c) => c.type === 'lease' && s.cash >= Number(c.args),
  step(s,commands) {
    if (commands.length) for (const c of commands) { s.cash -= Number(c.args); s.rent += Number(c.args) }
    else { s.luck = s.luck * 48271 % 2147483647; s.cash += accrue(s.rent,7,s.day % 7) + s.luck % 5; s.day++ }
    return s
  },
  project: s => s, encode: s => s, decode: s => s as Shop,
}
afterEach(() => vi.unstubAllGlobals())

test('a decision spends no trading day, works while paused and replays exactly',()=>{
  const r = createRuntime(m,shop,7)
  r.schedule(5); r.drain(2); r.pause()
  expect(r.decide('lease',40)).toBe(true)
  expect(r.view()).toMatchObject({day:2,rent:40})
  expect([r.backlog,r.paused,r.tick]).toEqual([3,'user',3])
  const before = r.snapshot(0)
  expect(r.decide('lease',9999)).toBe(false)
  expect(r.snapshot(0)).toEqual(before)
  r.resume(); r.drain(3)
  expect(r.view().day).toBe(5)
  expect(replay(m,shop,7,[{tick:3,seq:0,type:'lease',args:40}],6).state).toEqual(r.view())
  expect(()=>createRuntime({...m,scheduler:'turn'},shop,1).decide('lease',1)).toThrow(/calendar/)
  r.enqueue({tick:r.tick+2,seq:0,type:'lease',args:1})
  expect(()=>r.decide('lease',1)).toThrow(/queued/)
})
test('rules that throw leave no half-made decision behind',()=>{
  let broken = true
  const r = createRuntime(m,{...shop,step(s,c,dt){ if (c.length && broken) throw Error('bug'); return shop.step(s,c,dt) }},3)
  expect(()=>r.decide('lease',20)).toThrow('bug')
  broken = false
  expect(r.snapshot(0)).toMatchObject({tick:0,pending:[]})
  r.schedule(1); r.drain(1)
  expect(r.view().rent).toBe(0)
  expect(r.decide('lease',20)).toBe(true)
})
test('a forecast equals the week that follows and changes nothing',()=>{
  const r = createRuntime(m,shop,11)
  const before = r.snapshot(0)
  const idle = r.forecast(7)!, signed = r.forecast(7,{type:'lease',args:60})!
  expect(r.forecast(7,{type:'lease',args:101})).toBeNull()
  expect(r.snapshot(0)).toEqual(before)
  expect(signed).not.toEqual(idle)
  r.decide('lease',60); r.schedule(7); r.drain(7)
  expect(r.view()).toEqual(signed)
  r.enqueue({tick:r.tick+2,seq:0,type:'lease',args:5})
  const queued = r.forecast(3)
  r.schedule(3); r.drain(3)
  expect(r.view()).toEqual(queued)
})
test('a slow period yields the rest of the backlog without losing any',()=>{
  const r = createRuntime(m,shop,1)
  let now = 0
  const clock = () => now += 5
  r.schedule(6)
  expect(r.drain(3,0,clock)).toBe(1)
  expect(r.drain(3,8,clock)).toBe(2)
  expect(r.drain(3)).toBe(3)
  expect([r.backlog,r.view().day]).toEqual([0,6])
  expect(()=>r.drain(3,-1)).toThrow()
  expect(()=>r.drain(3,NaN)).toThrow()
})
test('accrual sums to the total for every sign and split',()=>{
  for (const total of [0,1,-1,100,-100,12345,-99999]) for (const n of [1,7,30,365]) {
    const shares = Array.from({length:n},(_,i)=>accrue(total,n,i))
    expect(shares.reduce((a,b)=>a+b,0)).toBe(total)
    expect(Math.max(...shares)-Math.min(...shares)).toBeLessThanOrEqual(1)
  }
  for (const [t,n,i] of [[10,7,7],[10,0,0],[1.5,7,0],[10,7,-1],[Number.MAX_SAFE_INTEGER,7,0]]) expect(()=>accrue(t,n,i)).toThrow()
})

const save = (revision:number,state:unknown={coins:revision}): Snapshot => ({gameId:m.id,revision,saveVersion:1,seed:1,tick:0,state})
test('rolling checkpoints keep spaced revisions per slot and restore after damage',async()=>{
  const factory = new IDBFactory()
  const slot = await openSlot(m.id,'main',factory,{keep:3,every:4})
  const plain = await openSlot(m.id,'other',factory)
  for (let i=1;i<=22;i++) { expect(await slot.commit(save(i),i-1,['c'+i])).toBe('ok'); await plain.commit(save(i),i-1) }
  expect((await slot.checkpoints()).map(s=>s.revision)).toEqual([21,17,13])
  expect(await plain.checkpoints()).toEqual([])
  expect(await slot.commit(save(9),3)
    .catch(()=>'rejected')).toBe('rejected')
  expect(await slot.commit(save(4),3)).toBe('conflict')
  expect((await slot.checkpoints()).map(s=>s.revision)).toEqual([21,17,13])
  // Overwrite the live record with junk, as a failed write or a bad build would.
  const db = await new Promise<IDBDatabase>(done=>{const q=factory.open('xcartridge/'+m.id,1);q.onsuccess=()=>done(q.result)})
  await new Promise<void>(done=>{const tx=db.transaction('saves','readwrite')
    tx.objectStore('saves').put('garbage',['main','current'])
    tx.objectStore('saves').put('garbage',['main','checkpoint',5,17])
    tx.oncomplete=()=>done()})
  db.close()
  await expect(slot.load()).rejects.toThrow()
  const [good] = await slot.checkpoints()
  expect(good.state).toEqual({coins:21})
  expect(await slot.recover(await slot.exportRaw(),{...good,revision:1})).toBe('ok')
  expect((await slot.load())?.state).toEqual({coins:21})
  // Revisions restarted at one. The next commits must still be checkpointed.
  expect(await slot.commit(save(2),1)).toBe('ok')
  expect((await slot.checkpoints())[0].revision).toBe(1)
  expect(()=>openSlot(m.id,'main',factory,{keep:3,every:0})).toThrow(/policy/)
  slot.close(); plain.close()
})

test('walking distance uses the nearest open entrance and frontage finds the door',()=>{
  let grid = newGrid(7,3)
  for (let x=0;x<7;x++) if (x!==3) grid = setRoad(grid,{x,y:1},true)
  const both = walkingDistance(grid,[{x:0,y:1},{x:6,y:1}])
  expect(both.slice(7,14)).toEqual([0,1,2,-1,2,1,0])
  const west = walkingDistance(grid,[{x:0,y:1},{x:3,y:0}])
  expect(west.slice(7,14)).toEqual([0,1,2,-1,-1,-1,-1])
  expect(frontageDistance(grid,west,{anchor:{x:1,y:0},w:2,h:1})).toBe(1)
  expect(frontageDistance(grid,west,{anchor:{x:5,y:2},w:1,h:1})).toBe(-1)
  expect(()=>walkingDistance(grid,[{x:7,y:1}])).toThrow()
})
test('a stroke builds everything or nothing and undo keeps later income',()=>{
  const start = {grid:newGrid(5,4),cash:10}
  const path = dragPath({x:0,y:0},{x:3,y:2})
  expect(path).toHaveLength(6)
  expect(dragPath({x:3,y:2},{x:0,y:0}).at(-1)).toEqual({x:0,y:0})
  const road = {type:'road' as const,cost:1}
  const r = constructStroke(start,path,road)
  if (!r.ok) throw Error(r.reason)
  expect([r.cost,r.state.cash,r.built.length]).toEqual([6,4,6])
  expect(constructStroke({...start,cash:5},path,road)).toMatchObject({ok:false,reason:'funds',state:{cash:5}})
  expect(constructStroke(r.state,path,road)).toMatchObject({ok:false,reason:'nothing'})
  const crossing = constructStroke(r.state,dragPath({x:3,y:3},{x:3,y:0}),road)
  expect(crossing).toMatchObject({ok:true,cost:1})
  expect(constructStroke(start,[{x:0,y:0},{x:9,y:0}],road)).toMatchObject({ok:false,reason:'outside',at:{x:9,y:0}})
  const reloaded = structuredClone({now:{...r.state,cash:54},undo:{before:start,after:r.state}})
  expect(undoConstruction(reloaded.now,reloaded.undo.before,reloaded.undo.after)).toEqual({grid:start.grid,cash:60})
  const later = construct(r.state,{x:4,y:3},road).state
  expect(undoConstruction(later,start,r.state)).toBeNull()
})

test('prepared clips render once and a missing clip stays silent',async()=>{
  const started: unknown[] = []
  const node = { connect:(n:unknown)=>n, disconnect(){}, gain:{value:1} }
  vi.stubGlobal('AudioContext',class {
    state='running'; destination=node
    async resume(){} async suspend(){} async close(){}
    createGain(){return {...node,gain:{value:1}}}
    createBufferSource(){return {buffer:null as unknown,connect:(n:unknown)=>n,disconnect(){},addEventListener(){},stop(){},start(){started.push(this.buffer)}}}
  })
  const bus = audioBus(), buffer = {} as AudioBuffer, render = vi.fn(()=>buffer)
  expect(bus.prepare('tap',render)).toBe(false)
  await bus.unlock()
  expect(bus.clip('tap')).toBe(false)
  bus.prepare('tap',render); bus.prepare('tap',render)
  expect([bus.clip('tap'),bus.clip('tap')]).toEqual([true,true])
  expect(render).toHaveBeenCalledTimes(1)
  expect(started).toEqual([buffer,buffer])
  await bus.dispose()
  expect(bus.clip('tap')).toBe(false)
})
test('tap latency runs from the touch to after the painted frame',()=>{
  let now = 100, frame = () => {}, timer = () => {}
  vi.stubGlobal('performance',{now:()=>now})
  vi.stubGlobal('requestAnimationFrame',(f:()=>void)=>{frame=f})
  vi.stubGlobal('setTimeout',(f:()=>void)=>{timer=f})
  const seen: number[] = []
  afterPaint(40,ms=>seen.push(ms))
  now = 116; frame()
  expect(seen).toEqual([])
  now = 125; timer()
  expect(seen).toEqual([85])
  afterPaint(130,ms=>seen.push(ms)); frame(); now = 60000; timer()
  expect(seen).toEqual([85])
})
test('idle frames stop or slow down while changes draw at once',()=>{
  const still = idlePolicy(), ambient = idlePolicy(10)
  expect([still(0,true),still(16,false),still(32,false,true),still(9999,false)]).toEqual([true,false,true,false])
  let drawn = 0
  for (let i=0;i<60;i++) if (ambient(i*1000/60,false)) drawn++
  expect(drawn).toBe(10)
  expect(()=>idlePolicy(-1)).toThrow()
})

test('a game can keep reading saves stored under another database name', async () => {
  const factory = new IDBFactory()
  const save: Snapshot = { gameId:'garden', saveVersion:1, revision:1, seed:1, tick:0, state:{ plants:4 } }
  const old = await openSlot('garden','main',factory,{database:'arcade/garden'})
  expect(await old.commit(save,0)).toBe('ok')
  old.close()
  const kept = await openSlot('garden','main',factory,{database:'arcade/garden'})
  expect((await kept.load())?.state).toEqual({ plants:4 })
  const fresh = await openSlot('garden','main',factory)
  expect(await fresh.load()).toBeNull()
  expect((await factory.databases()).map(d=>d.name).sort()).toEqual(['arcade/garden','xcartridge/garden'])
  kept.close(); fresh.close()
})

test('title animation caps draws and a still title repaints on a resize or motion change', () => {
  const cover = menuAnimation()
  const frames = Array.from({ length: 120 }, (_, i) => i * 1000 / 120)
  expect(frames.filter(t => cover.draw(t, false))).toHaveLength(20)
  expect(frames.filter(t => cover.draw(1000 + t, true))).toHaveLength(1)
  cover.invalidate()
  expect(cover.draw(2000, true)).toBe(true)
  expect(cover.draw(2001, true)).toBe(false)
  expect(cover.draw(2002, false)).toBe(true)
})
