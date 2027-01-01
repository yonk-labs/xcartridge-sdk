// Each case is a fault that reached players of a finished game.
import { JSDOM } from 'jsdom'
import { afterEach, expect, test, vi } from 'vitest'
import { achievements } from '../achievements/index.js'
import { audioBus } from '../audio/index.js'
import { templateLeaks } from '../cli/audit.js'
import type { GameModule, Manifest } from '../contracts/index.js'
import { bindInput, connectedPad } from '../input/index.js'
import { emptyInventory, transact, type Action, type Rules } from '../inventory/index.js'
import { choice, select } from '../progression/index.js'
import { resolutionController } from '../render-canvas/index.js'
import { createRuntime, makeRng, streamRng } from '../runtime/index.js'
import { sightClear } from '../tactics/index.js'
import { mountScene } from '../ui/index.js'

afterEach(() => { vi.unstubAllGlobals() })
function page(html: string) {
  const { window } = new JSDOM(html,{pretendToBeVisual:true})
  for (const key of ['window','document','Element','AbortController'] as const) vi.stubGlobal(key,key==='window' ? window : window[key])
  vi.stubGlobal('requestAnimationFrame',()=>1); vi.stubGlobal('cancelAnimationFrame',()=>{})
  return window
}

test('Space acts in the game after a mouse click, and still presses a button reached by keyboard',()=>{
  const w = page('<div id="r"></div><button id="hud">Map</button><input id="name">')
  const input = bindInput(w.document.querySelector('#r')!,{priority:['jump'],opposites:[]},{Space:'jump'},()=>true)
  const hud = w.document.querySelector<HTMLButtonElement>('#hud')!
  const space = () => {
    const at = w.document.activeElement ?? w.document.body
    for (const type of ['keydown','keyup']) at.dispatchEvent(new w.KeyboardEvent(type,{code:'Space',bubbles:true}))
    return input.flush().button
  }
  hud.focus(); hud.dispatchEvent(new w.MouseEvent('click',{detail:1,bubbles:true}))
  expect(space()).toBe('jump')
  hud.focus(); hud.dispatchEvent(new w.MouseEvent('click',{detail:0,bubbles:true}))
  expect(w.document.activeElement).toBe(hud)
  expect(space()).toBeNull()
  input.dispose()
})
test('a scene can resume by itself in menus and stay paused in a battle',()=>{
  const w = page('<button id="p"></button><div id="o"><button id="r"></button></div>')
  let screen = 'hub', paused: string | null = null
  const $ = (id: string) => w.document.querySelector<HTMLButtonElement>(id)!
  const runtime = { get paused() { return paused as never }, pause(r: string) { paused = r }, resume() { paused = null }, dispose() {} }
  const scene = mountScene(runtime,{pause:$('#p'),overlay:$('#o'),resume:$('#r')},{renderFrame(){},release(){}},{autoResume:()=>screen !== 'battle'})
  const away = () => { w.dispatchEvent(new w.Event('blur')); w.dispatchEvent(new w.Event('focus')); return paused }
  expect(away()).toBeNull()
  screen = 'battle'; expect(away()).toBe('blur')
  scene.resume(); screen = 'hub'; $('#p').click(); expect(away()).not.toBeNull()
  scene.dispose()
})
test('one long stall does not blur the canvas, and a slow device still gets relief',()=>{
  const q = resolutionController(2,45)
  for (let i = 0; i < 44; i++) q.sample(16)
  expect(q.sample(5000)).toBe(false)
  expect(q.ratio(2)).toBe(2)
  for (let i = 0; i < 45; i++) q.sample(200)
  expect(q.ratio(2)).toBe(1.75)
})
test('crafting never eats an upgraded or locked item, and a lock survives a merge',()=>{
  const rules: Rules = {capacity:9,catalog:{blade:{name:'Blade',upgrades:[5],sell:1,salvage:{ore:1}},charm:{name:'Charm',recipe:{blade:1}},ore:{name:'Ore',stack:9,sell:1}}}
  let s = emptyInventory(50,{blade:0,ore:0})
  const act = (a: Action) => { const r = transact(rules,s,a); if (r.ok) s = r.state; return r.ok || r.reason }
  act({type:'grant',key:'blade'}); act({type:'upgrade',id:1})
  expect(act({type:'craft',key:'charm'})).toBe('Missing ingredient')
  act({type:'grant',key:'blade'}); expect(act({type:'lock',id:2})).toBe(true)
  expect(act({type:'craft',key:'charm'})).toBe('Missing ingredient')
  expect([act({type:'sell',id:2}),act({type:'salvage',id:2})]).toEqual(['Unlock first','Unlock first'])
  act({type:'unlock',id:2}); expect(act({type:'craft',key:'charm'})).toBe(true)
  expect(s.items.map(i=>[i.key,i.rank])).toEqual([['blade',1],['charm',0]])
  act({type:'grant',key:'ore',count:2}); const ore = s.items.find(i=>i.key==='ore')!.id
  act({type:'lock',id:ore}); act({type:'grant',key:'ore',count:3})
  expect(s.items.filter(i=>i.key==='ore').map(i=>[i.count,!!i.locked])).toEqual([[2,true],[3,false]])
})
test('a second click cannot answer the next choice',()=>{
  const next = choice('b',['x','z'],0)
  expect(select(next,'x','a')).toBeNull()
  expect(select(next,'x','b')?.selected).toBe('x')
  expect(select(next,'x')?.selected).toBe('x')
})
test('an award can show progress while it cannot be earned',()=>{
  const read = (free: boolean) => achievements<number>([{id:'full',name:'Full house',goal:12,progress:n=>n,eligible:()=>!free}])
  expect(read(true)(5,[]).rows[0]).toMatchObject({count:5,unlocked:false})
  expect(read(true)(35,[])).toMatchObject({added:[],rows:[{count:12,unlocked:false}]})
  expect(read(false)(35,[]).added).toEqual(['full'])
})
test('a forecast leaves out what the game conceals, and the real day still has it',()=>{
  type S = {cash:number; bluff:boolean}
  const game: GameModule<S,S> = { init:()=>({cash:10,bluff:true}), step:s=>({...s,cash:s.cash-(s.bluff?7:0),bluff:false}),
    project:s=>s as S, encode:s=>s, decode:raw=>raw as S, conceal:s=>({...s,bluff:false}) }
  const manifest: Manifest = {id:'tiny-shop',version:'1.0.0',saveVersion:1,renderer:'dom',offline:true,scheduler:'calendar',
    budgets:{initialJsKB:350,firstPlayableKB:1500,maxDpr:2}}
  const run = createRuntime(manifest,game,1)
  expect(run.forecast(1)!.cash).toBe(10)
  expect(run.view().bluff).toBe(true)
  run.schedule(1); run.drain()
  expect(run.view().cash).toBe(3)
})
test('adding a random stream leaves the others alone',()=>{
  const five = (r: () => number) => Array.from({length:5},r)
  const loot = five(streamRng(9,'loot',1))
  streamRng(9,'weather',1)()
  expect(five(streamRng(9,'loot',1))).toEqual(loot)
  const firsts = new Set([['loot',1],['loot',2],['weather',1],['loot',11],['loot','1']].map(l => streamRng(9,...l)()))
  expect(firsts.size).toBe(5)
  // Pinned: a different hash would change every saved seed.
  expect(streamRng(9,'loot',1).state()).toBe(2572504181)
  // A label that is missing or not a number would repeat one roll for ever.
  for (const bad of [undefined, NaN, null]) expect(() => streamRng(9,'loot',bad as never)).toThrow('Invalid stream label')
})
test('sight is the same both ways and never slips through touching corners',()=>{
  const at = (walls: string[]) => (x: number,y: number) => walls.includes(x+','+y)
  const a = {x:0,y:0}, b = {x:1,y:1}
  for (const walls of [['1,0'],['0,1'],['1,0','0,1']]) expect([sightClear(a,b,at(walls)),sightClear(b,a,at(walls))]).toEqual([false,false])
  expect(sightClear(a,b,at([]))).toBe(true)
  expect(sightClear({x:0,y:0},{x:NaN,y:0},at([]))).toBe(false)
  const rng = makeRng(3)
  let open = 0, shut = 0
  for (let i = 0; i < 4000; i++) {
    const map = Array.from({length:64},()=>rng()<.2), hit = (x: number,y: number) => map[y*8+x]
    const p = () => ({x:Math.floor(rng()*32)/4,y:Math.floor(rng()*32)/4}), [from,to] = [p(),p()]
    const clear = sightClear(from,to,hit)
    expect(sightClear(to,from,hit)).toBe(clear)
    let sampled = true
    for (let t = 0; t <= 400; t++) if (hit(Math.floor(from.x+.5+(to.x-from.x)*t/400),Math.floor(from.y+.5+(to.y-from.y)*t/400))) sampled = false
    // Sampling can miss a clipped corner. It can never find a wall that the walk missed.
    if (clear) { expect(sampled).toBe(true); open++ } else shut++
  }
  expect(Math.min(open,shut)).toBeGreaterThan(500)
})
test('music can start quiet, dip under speech and keep its level when the player moves a slider',async()=>{
  const nodes: {value:number}[] = []
  vi.stubGlobal('AudioContext',class {
    state='running'; currentTime=2; destination={}
    async resume(){} async close(){}
    createGain(){const gain={value:1,cancelScheduledValues(){},setValueAtTime(v:number){this.value=v},linearRampToValueAtTime(v:number){this.value=v}};nodes.push(gain);return {gain,connect:(n:unknown)=>n,disconnect(){}}}
  })
  const source = () => ({connect:(n:unknown)=>n,disconnect(){},addEventListener(){},start(){},stop(){}}) as unknown as AudioScheduledSourceNode
  const bus = audioBus(), music = source(); await bus.unlock()
  bus.play(music,'music',.5); expect(nodes[0].value).toBe(.5)
  expect(bus.fade(music,.2)).toBe(true); expect(nodes[0].value).toBe(.2)
  bus.gain('music',.5); expect(nodes[0].value).toBe(.1)
  expect(bus.fade(source(),1)).toBe(false)
  expect(()=>bus.play(source(),'sfx',NaN)).toThrow(/level/)
  await bus.dispose()
})
test('code left in a label is found, and real templates, regexes and comments are not',()=>{
  const leaks = (code: string) => templateLeaks(code).map(l => l.text)
  expect(leaks("a(`x ${b ? 'cost ${n}' : ''}`)")).toEqual(['cost ${n}'])
  expect(leaks('// "${a}"\n/* \'${b}\' */ const r = s.replace(/["\'`${]/g, `${c}`); const d = 4 / 2 / 1; f("$" + `{`)')).toEqual([])
})

test('a screen that runs at 30 or 50 Hz keeps its sharpness, and a slow chip still gets relief',()=>{
  const run = (q: ReturnType<typeof resolutionController>, frames: number, ms: (ratio: number) => number) => { for (let i = 0; i < frames; i++) q.sample(ms(q.ratio(2))); return q.ratio(2) }
  for (const ms of [33.3,20]) {
    const q = resolutionController(2)
    const steps = ms > 25 ? 1 : 2 // windows until a step down
    expect(run(q,45 * 4 * steps,() => ms)).toBe(1)
    expect(run(q,45 * steps,() => ms)).toBe(2)
    expect(run(q,45 * 40,() => ms)).toBe(2)
    // Back on a fast screen it can help again.
    run(q,45,() => 16)
    expect(run(q,45,() => 30)).toBe(1.75)
  }
  const slow = resolutionController(2)
  expect(run(slow,45 * 20,ratio => 12 + ratio * 9)).toBe(1)
  // The load rose while the ratio was coming down, so the first comparison was unfair.
  const rising = resolutionController(2)
  run(rising,45,() => 19)
  run(rising,45 * 12,ratio => 5 + ratio * 20)
  expect(run(rising,45 * 8,ratio => 5 + ratio * 20)).toBeLessThan(1.5)
  // A 50 Hz screen, then a heavy scene, then a light one.
  const fifty = resolutionController(2)
  expect(run(fifty,45 * 10,() => 20)).toBe(2)
  expect(run(fifty,45 * 6,ratio => Math.max(20,ratio * 22))).toBeLessThan(1.5)
  expect(run(fifty,45 * 20,() => 20)).toBe(2)
})
test('a large window starts at a size the chip can draw, and a step up that fails is not tried all the time',()=>{
  // 2004 by 1073 on a screen of ratio 1.875, where a frame costs 7 ms for each million pixels.
  const area = 2004 * 1073, q = resolutionController(2,45,{ least: 0.75, pixels: 2.3e6 }), cost = (r: number) => Math.max(16.7,area * r * r / 1e6 * 7)
  expect(q.ratio(1.875,area)).toBe(1)
  expect(resolutionController(2,45,{ pixels: 2.3e6 }).ratio(3,390 * 844)).toBe(2)
  let changes = 0
  for (let i = 0; i < 45 * 200; i++) if (q.sample(cost(q.ratio(1.875,area)))) changes++
  expect(q.ratio(1.875,area)).toBe(1); expect(changes).toBeLessThan(9)
  for (let i = 0; i < 45; i++) q.sample(30)
  expect(q.ratio(1.875,area)).toBe(0.75)
  // Whoever had to come down stays down when the window grows and shrinks again, until frames have been good for a while.
  const down = resolutionController(2,45,{ least: 0.75, pixels: 2.3e6 }), small = 1300 * 900, big = 2600 * 1500
  expect(down.ratio(2,small)).toBe(1.25)
  while (down.ratio(2,small) > 0.75) down.sample(30)
  expect(down.ratio(2,big)).toBe(0.75); expect(down.ratio(2,small)).toBe(0.75)
  for (let i = 0; i < 45 * 12; i++) down.sample(16.7)
  expect(down.ratio(2,small)).toBe(1.25)
  expect(() => resolutionController(2,45,{ least: 0 })).toThrow('Invalid'); expect(() => resolutionController(2,45,{ pixels: 0 })).toThrow('Invalid')
})
test('the pixel budget is a ceiling: a smooth game stays as it is, in a window of any size',()=>{
  // Every frame is on time, which on a 60 Hz screen says nothing about how much room is left. Each change stops the game for a moment.
  const area = 1680 * 871, q = resolutionController(2,45,{ least: 0.75, pixels: 2.6e6 })
  expect(q.ratio(2,area)).toBe(1.25)
  let changes = 0
  for (let i = 0; i < 45 * 400; i++) if (q.sample(16.7)) changes++
  expect([q.ratio(2,area),changes]).toEqual([1.25,0])
  // A bigger window gets fewer pixels for each point, a smaller one more.
  expect(q.ratio(2,2560 * 1300)).toBe(0.75); expect(q.ratio(2,844 * 390)).toBe(2); expect(q.ratio(2,area)).toBe(1.25)
  // Whoever had to come down does not get it all back by turning the phone.
  for (let i = 0; i < 90; i++) q.sample(30)
  const low = q.ratio(2,area); expect(low).toBeLessThan(1.25); expect(q.ratio(2,844 * 390)).toBe(low)
})
test('fights that are too heavy and calm walks between them do not change the picture again and again',()=>{
  // Holds a ratio of 1 in a fight and 1.25 on a walk. Twenty minutes, a fight every half minute.
  const area = 1680 * 871, q = resolutionController(2,45,{ least: 0.75, pixels: 2.6e6 })
  let changes = 0, late = 0; const frames = 60 * 60 * 20
  for (let i = 0; i < frames; i++) {
    const cost = area * q.ratio(2,area) ** 2 / 1e6 * (i % 1800 < 900 ? 9 : 6), ms = cost > 16.7 ? 33.3 : 16.7
    if (ms > 25) late++
    if (q.sample(ms)) changes++
  }
  expect(changes).toBeLessThan(18); expect(late / frames).toBeLessThan(0.02)
})
test('a few late frames on arrival do not cost sharpness, and late frames that go on do',()=>{
  const q = resolutionController(2)
  for (let i = 0; i < 45; i++) q.sample(i < 6 ? 34 : 16.7)
  for (let i = 0; i < 45; i++) q.sample(16.7)
  expect(q.ratio(2)).toBe(2)
  for (let i = 0; i < 90; i++) q.sample(i % 7 ? 16.7 : 34)
  expect(q.ratio(2)).toBe(1.75)
})
test('connectedPad finds a pad in any slot and survives a refusal',()=>{
  const pad = { connected: true, index: 2 }, was = Object.getOwnPropertyDescriptor(globalThis,'navigator')
  const use = (getGamepads: () => unknown) => Object.defineProperty(globalThis,'navigator',{ configurable: true, value: { getGamepads } })
  use(() => [null,{ connected: false },pad]); expect(connectedPad()).toBe(pad)
  use(() => [null]); expect(connectedPad()).toBeNull()
  use(() => { throw Error('SecurityError') }); expect(connectedPad()).toBeNull()
  if (was) Object.defineProperty(globalThis,'navigator',was)
})

test('Start on a gamepad ends a pause, but only a new press does',()=>{
  vi.useFakeTimers()
  try {
    const w = page('<button id="p"></button><div id="o"><button id="r"></button></div>')
    let paused: string | null = null, down = true
    vi.stubGlobal('navigator',{ getGamepads: () => [null,{ connected: true, buttons: Array.from({ length: 10 },(_,i) => ({ pressed: i === 9 && down })) }] })
    const $ = (id: string) => w.document.querySelector<HTMLButtonElement>(id)!
    const runtime = { get paused() { return paused as never }, pause(r: string) { paused = r }, resume() { paused = null }, dispose() {} }
    const scene = mountScene(runtime,{pause:$('#p'),overlay:$('#o'),resume:$('#r')},{renderFrame(){},release(){}})
    scene.pause()
    vi.advanceTimersByTime(300); expect(paused).toBe('user')
    down = false; vi.advanceTimersByTime(100); expect(paused).toBe('user')
    down = true; vi.advanceTimersByTime(100); expect(paused).toBeNull()
    scene.dispose()
    expect(vi.getTimerCount()).toBe(0)
    mountScene({ paused: null, pause() {}, resume() {}, dispose() {} },{pause:$('#p'),overlay:$('#o'),resume:$('#r')},{renderFrame(){},release(){}})
    vi.stubGlobal('document',undefined)
    vi.advanceTimersByTime(100)
    expect(vi.getTimerCount()).toBe(0)
  } finally { vi.useRealTimers() }
})
test('a sound file falls back to the next format, and a failed download is tried again later',async()=>{
  vi.stubGlobal('AudioContext',class { state='running'; async resume(){} async close(){}
    async decodeAudioData(data: ArrayBuffer) { if (data.byteLength === 1) throw Error('Cannot decode'); return {} } })
  let online = false
  const asked: string[] = []
  vi.stubGlobal('fetch',async (url: string) => { asked.push(url); if (!online) throw TypeError('offline'); return { ok: !url.startsWith('gone'), arrayBuffer: async () => new ArrayBuffer(url.endsWith('.ogg') ? 1 : 2) } })
  const bus = audioBus()
  expect(await bus.load('hit','hit.mp3')).toBe(false)
  await bus.unlock()
  expect(await bus.load('hit',['hit.ogg','hit.mp3'])).toBe(false)
  online = true
  expect(await bus.load('other','gone.mp3')).toBe(false)
  expect(await bus.load('hit',['gone.mp3','hit.ogg','hit.mp3'])).toBe(true)
  asked.length = 0
  expect(await bus.load('hit','hit.mp3')).toBe(true)
  expect(asked).toEqual([])
  await bus.dispose()
})

const speakerPage = (allowed: boolean | null = true) => {
  const log: string[] = [], gains: { value: number }[] = []
  let answer: () => void = () => {}, cut = answer
  vi.stubGlobal('document',allowed === null ? undefined : { featurePolicy: { allowsFeature: (name: string) => name === 'speaker-selection' && allowed } })
  vi.stubGlobal('AudioContext',class {
    state='running'; currentTime=0; destination={}
    constructor(options?: { sinkId?: unknown }) { log.push('open ' + JSON.stringify(options?.sinkId ?? 'speakers')) }
    async resume(){} async suspend(){} async close(){}
    async setSinkId(id: string) { log.push('move ' + JSON.stringify(id)) }
    createGain(){const gain={value:1,cancelScheduledValues(){},setValueAtTime(v:number){this.value=v},linearRampToValueAtTime(v:number){this.value=v}};gains.push(gain);return {gain,connect:(n:unknown)=>n,disconnect(){}}}
    createMediaElementSource(){log.push('source');return {connect:(n:unknown)=>n,disconnect(){}}}
  })
  vi.stubGlobal('Audio',class { onended?: () => void; onpause?: () => void; async play() { log.push('probe'); answer = () => this.onended?.(); cut = () => this.onpause?.() } })
  return { log, gains, answer: () => answer(), cut: () => cut() }
}
test('the mixer opens silent and moves to the speakers only after they answer',async()=>{
  vi.useFakeTimers()
  try {
    const page = speakerPage(), bus = audioBus()
    const open = bus.unlock()
    await vi.advanceTimersByTimeAsync(499)
    expect(page.log).toEqual(['open {"type":"none"}','probe'])
    await vi.advanceTimersByTimeAsync(1)
    await open
    // It answers late, so it is asked again before the page depends on it.
    await vi.advanceTimersByTimeAsync(1500); page.answer(); await vi.advanceTimersByTimeAsync(2000)
    expect(page.log.slice(2)).toEqual(['probe'])
    page.answer(); await vi.advanceTimersByTimeAsync(10)
    expect(page.log.slice(3)).toEqual(['move ""'])
    await bus.dispose()
  } finally { vi.useRealTimers() }
})
test('a page that may not switch outputs opens on the speakers at once',async()=>{
  for (const allowed of [false,null]) {
    const page = speakerPage(allowed), bus = audioBus()
    await bus.unlock(); await bus.unlock()
    expect(page.log).toEqual(['open "speakers"'])
    await bus.dispose()
  }
})
test('a test sound cut short by a phone call still counts, once',async()=>{
  const page = speakerPage(), bus = audioBus(), open = bus.unlock()
  await Promise.resolve(); page.cut(); page.answer(); await open
  expect(page.log.slice(2)).toEqual(['move ""'])
  await bus.dispose()
})
test('streamed music follows the bus, fades, and stops with the game',async()=>{
  const page = speakerPage(), bus = audioBus()
  const music = { paused: true, async play(){ this.paused = false }, pause(){ this.paused = true } }, song = music as unknown as HTMLMediaElement
  expect(bus.stream(song)).toBe(false)
  const open = bus.unlock(); await Promise.resolve(); page.answer(); await open
  expect(bus.stream(song,'music',.5)).toBe(true)
  await song.play()
  expect(page.gains[0].value).toBe(.5)
  bus.gain('music',.5); expect(page.gains[0].value).toBe(.25)
  expect(bus.fade(song,1,0)).toBe(true); expect(page.gains[0].value).toBe(.5)
  expect(bus.stream(song,'music',.2)).toBe(true); expect(page.log.filter(x => x === 'source')).toHaveLength(1)
  await bus.suspend(true); expect(music.paused).toBe(true)
  await bus.suspend(false); expect(music.paused).toBe(false)
  music.pause(); await bus.suspend(true); await bus.suspend(false); expect(music.paused).toBe(true)
  await bus.dispose(); expect(bus.stream(song)).toBe(false)
})
test('fast-forward runs the same ticks sooner and stops at a pause',()=>{
  type S = { n: number }
  const game: GameModule<S,S> = { init:()=>({n:0}), step:s=>({n:s.n+1}), project:s=>s, encode:s=>s, decode:raw=>raw as S }
  const make = () => createRuntime({ id:'fast-demo',version:'1.0.0',saveVersion:1,renderer:'dom',offline:true,scheduler:'fixed',tickHz:20,
    budgets:{initialJsKB:350,maxDpr:2} },game,1)
  const plain = make(); plain.frame(0); expect(plain.frame(100)).toBe(2)
  const fast = make(); fast.frame(0); expect(fast.frame(100,undefined,4)).toBe(8)
  const stops = make(); stops.frame(0)
  const asked: number[] = []
  expect(stops.frame(100,tick => { asked.push(tick); if (tick === 3) stops.pause('scene') },4)).toBe(2)
  expect(asked).toEqual([1,2,3])
  expect(() => fast.frame(200,undefined,0)).toThrow(/Speed/)
  expect(() => fast.frame(200,undefined,NaN)).toThrow(/Speed/)
})

test('after a pause, a held stick must return to neutral before it can walk again', () => {
  const w = page('<main></main>')
  const input = bindInput(w.document.body,{ priority: [], opposites: [['left','right']] },{ KeyD:'right' },()=>true)
  const poll = (x: number) => {
    input.pollPad({ axes: [x,0], buttons: [] } as unknown as Gamepad, {})
    return input.flush().move
  }
  expect(poll(1)).toEqual(['right'])
  input.clear()
  expect(poll(1)).toEqual([])
  expect(poll(0.1)).toEqual([])
  expect(poll(1)).toEqual(['right'])
  input.dispose()
})

test('sustained very slow rendering can step down early without reacting to one stall', () => {
  const q = resolutionController(2, 45, { slowFrames: 10, least: 0.75, pixels: 2.6e6 })
  expect(q.ratio(1, 1300 * 871)).toBe(1)
  expect(q.ratio(2, 390 * 844)).toBe(2)
  for (const ms of [5000,16, ...Array(9).fill(100)]) expect(q.sample(ms)).toBe(false)
  expect(q.sample(100)).toBe(true)
  expect(q.ratio(2)).toBe(1.75)
  for (let i = 0; i < 80; i++) q.sample(180)
  expect(q.ratio(2)).toBe(0.75)
  for (let i = 0; i < 200; i++) q.sample(16)
  expect(q.ratio(2)).toBeGreaterThan(0.75)
  expect(() => resolutionController(2, 45, { slowFrames: -1 })).toThrow('Invalid')
})
