import { JSDOM } from 'jsdom'
import { afterEach, expect, test, vi } from 'vitest'
import { makeRng } from '../runtime/index.js'
import { CARGO, CRATE, createBoard, credits, legalMoves, trySwap, type Board } from '../match3/index.js'
import { findRoute, routeWins } from '../puzzle-board/index.js'
import { tuneDifficulty } from '../testkit/index.js'
import { mountScene } from '../ui/index.js'

test('every piece on the board is credited as removed, converted or furniture, never twice',()=>{
  const layout = Array(36).fill(0); layout[2] = layout[3] = CARGO; layout[20] = layout[21] = CRATE
  let made = 0, crates = 0, cargo = 0
  for (let seed = 1; seed < 40; seed++) {
    const rng = makeRng(seed), board = createBoard(6,6,5,rng,{layout,squares:true,combos:true})
    for (let i = 0; i < 25; i++) {
      const moves = legalMoves(board), [a,b] = moves[Math.floor(rng() * moves.length)]
      const swap = trySwap(board,a,b,rng), paid = credits(swap.frames,['a','b','c','d','e'])
      const sum = (o:Record<string,number>) => Object.values(o).reduce((x,y) => x + y,0)
      for (const [n,f] of paid.entries()) {
        const {removed,created} = swap.frames[n]
        expect(sum(f.totals)).toBe(f.cleared)
        expect(sum(f.converted)).toBe(created.length)
        expect(f.cleared + f.crates + f.cargo).toBe(removed.length)
        made += f.made; crates += f.crates; cargo += f.cargo
      }
    }
  }
  expect(Math.min(made,crates,cargo)).toBeGreaterThan(0)
})
test('a four-match pays three removed and one converted',()=>{
  const rows = ['AABAC','CDADE','DECED','ECDCB','BDEBD']
  const board: Board = {w:5,h:5,kinds:[0,1,2,3,4],nextId:26,
    cells:[...rows.join('')].map((c,i)=>({id:i+1,kind:'ABCDE'.indexOf(c),special:null}))}
  const [first] = credits(trySwap(board,2,7,makeRng(1)).frames,['iron'])
  expect(first).toMatchObject({totals:{iron:3},converted:{iron:1},made:1,cleared:3,crates:0,cargo:0})
})

// Seeded match-3 with refills: the case breadth-first search cannot cover.
type Play = {board:Board; rng:number; stock:number; moves:number}
const rules = {
  won:(p:Play)=>p.stock >= 14,
  apply(p:Play,[a,b]:[number,number]):Play|null {
    const rng = makeRng(p.rng), r = p.moves > 0 ? trySwap(p.board,a,b,rng) : null
    if (!r?.valid) return null
    return {board:p.board,rng:rng.state(),moves:p.moves-1,
      stock:p.stock + credits(r.frames,['iron']).reduce((n,f)=>n+(f.totals.iron ?? 0),0)}
  },
}
const deal = (seed:number,moves=7):Play => { const rng = makeRng(seed); return {board:createBoard(6,6,5,rng),rng:rng.state(),stock:0,moves} }
const search = {...rules,moves:(p:Play)=>legalMoves(p.board),score:(p:Play)=>p.stock,
  key:(p:Play)=>p.rng+':'+p.board.cells.map(t=>t.kind+(t.special ?? '')).join(),width:12,depth:7}

test('a found route is a proof that replays, and fails when the board or rules change',()=>{
  const start = deal(5), before = structuredClone(start), found = findRoute(start,search)
  expect(found.solved).toBe(true)
  expect(start).toEqual(before)
  const stored = JSON.parse(JSON.stringify(found.path)) as [number,number][]
  expect(routeWins(start,stored,rules)).toBe(true)
  expect(routeWins(start,stored.slice(0,-1),rules)).toBe(false)
  expect(routeWins(start,stored,{...rules,won:p=>p.stock >= 99})).toBe(false)
  expect(routeWins(start,[...stored,[0,35]],rules)).toBe(false)
  expect(routeWins({...start,moves:stored.length-1},stored,rules)).toBe(false)
  expect(start).toEqual(before)
})
test('an unsolved search still returns its best try and never claims a win',()=>{
  const r = findRoute(deal(5),{...search,won:()=>false,depth:2})
  expect([r.solved,r.path.length > 0]).toEqual([false,true])
  expect(findRoute(deal(5),{...search,won:()=>true})).toEqual({solved:true,path:[],expanded:0})
  expect(()=>findRoute(deal(5),{...search,width:0})).toThrow(/limits/)
  expect(()=>findRoute(deal(5),{...search,score:()=>NaN})).toThrow(/score/)
})
test('tuning keeps the setting nearest the target and shows every rate',()=>{
  const r = tuneDifficulty([10,14,18,22],0.6,10,(goal,trial)=>trial * 2.5 >= goal - 4)
  expect(r.tried.map(t=>t.winRate)).toEqual([0.7,0.6,0.4,0.2])
  expect(r.best).toEqual({setting:14,winRate:0.6})
  expect(()=>tuneDifficulty([],0.5,10,()=>true)).toThrow(/tuning/)
  expect(()=>tuneDifficulty([1],0.5,0,()=>true)).toThrow(/tuning/)
})

afterEach(()=>vi.unstubAllGlobals())
function page(autoResume?:boolean,dirty?:()=>boolean) {
  const {window} = new JSDOM('<button id=p></button><div id=o><button id=r></button></div><dialog id=d></dialog>')
  const doc = window.document, saves = vi.fn()
  let hidden = false
  Object.defineProperty(doc,'hidden',{get:()=>hidden})
  vi.stubGlobal('window',window); vi.stubGlobal('document',doc); vi.stubGlobal('AbortController',window.AbortController)
  vi.stubGlobal('requestAnimationFrame',()=>1); vi.stubGlobal('cancelAnimationFrame',()=>{})
  const rt = {paused:null as null|string,pause(r:string){rt.paused=r},resume(){rt.paused=null},dispose(){}}
  const at = (id:string)=>doc.getElementById(id)!
  mountScene(rt as never,{pause:at('p') as never,overlay:at('o'),resume:at('r') as never},
    {renderFrame(){},release(){},checkpoint:saves,...(dirty ? {dirty} : {})},...(autoResume === undefined ? [] : [{autoResume}] as const))
  const event = (n:string)=>window.dispatchEvent(new window.Event(n))
  return {rt,saves,at,event,hide(v:boolean){hidden=v;doc.dispatchEvent(new window.Event('visibilitychange'))},
    escape:()=>window.dispatchEvent(new window.KeyboardEvent('keydown',{code:'Escape'}))}
}
test('timed games stay paused on return, untimed games continue unless the player paused',()=>{
  const timed = page()
  timed.event('blur'); timed.event('focus')
  expect(timed.rt.paused).toBe('blur')
  const p = page(true)
  p.event('blur'); expect(p.rt.paused).toBe('blur')
  p.event('focus'); expect(p.rt.paused).toBeNull()
  p.hide(true); p.hide(false); expect(p.rt.paused).toBeNull()
  p.at('p').click(); p.event('blur'); p.event('focus'); p.hide(true); p.hide(false)
  expect(p.rt.paused).not.toBeNull()
  p.at('r').click(); p.event('blur'); p.event('focus')
  expect(p.rt.paused).toBeNull()
})
test('leaving a tab saves only when something changed',()=>{
  let changed = false
  const p = page(false,()=>changed)
  p.hide(true); expect(p.saves).not.toHaveBeenCalled()
  p.hide(false); changed = true; p.hide(true); expect(p.saves).toHaveBeenCalledTimes(1)
  const old = page(); old.hide(true); expect(old.saves).toHaveBeenCalledTimes(1)
})
test('Escape belongs to an open dialog before it belongs to pause',()=>{
  const p = page()
  p.at('d').setAttribute('open',''); p.escape(); expect(p.rt.paused).toBeNull()
  p.at('d').removeAttribute('open'); p.escape(); expect(p.rt.paused).toBe('user')
  p.escape(); expect(p.rt.paused).toBeNull()
})
