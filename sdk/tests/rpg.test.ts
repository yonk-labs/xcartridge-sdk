import { test, expect } from 'vitest'
import { emptyInventory, transact, validateInventory, contents, packGrid, sortedContents, type Action, type Rules } from '../inventory/index.js'
import { choice, select, reroll, skillTree } from '../progression/index.js'
import { derive } from '../characters/index.js'
import { finish, journal, type Quest } from '../quests/index.js'
import { recover } from '../loot/index.js'
const rules:Rules={capacity:2,vaultCapacity:1,catalog:{
  rifle:{name:'Rifle',slots:['arm'],sockets:['optic'],durability:3,upgrades:[8],salvage:{ore:2},recipe:{ore:3}},
  scope:{name:'Lens',part:'optic',buy:8,sell:3},ore:{name:'Ore',stack:3},
}}
function apply(...actions:Action[]) {
  let s=emptyInventory(20,{scope:2})
  for(const action of actions) {
    const result=transact(rules,s,action)
    if (!result.ok) throw Error(result.reason)
    s=result.state
  }
  return s
}
test('full bag, stale quotes, and oversized rewards never partially commit',()=>{
  const s=apply({type:'grant',key:'ore',count:7})
  expect(contents(s,'vault')[0].count).toBe(1)
  const before=structuredClone(s)
  expect(transact(rules,s,{type:'buy',key:'scope'}).state).toBe(s)
  expect(transact(rules,s,{type:'craft',key:'rifle'},0).ok).toBe(false)
  for(const count of [3,0,-1,0.1,NaN,Infinity]) expect(transact(rules,s,{type:'grant',key:'ore',count}).ok).toBe(false)
  expect(s).toEqual(before)
  expect(()=>validateInventory(rules,{...s,items:[s.items[0],s.items[0]]})).toThrow(/Duplicate/)
})
test('craft, wear, repair and salvage preserve the attached instance exactly once',()=>{
  const s=apply({type:'grant',key:'ore',count:3},{type:'craft',key:'rifle'},{type:'buy',key:'scope'},
    {type:'attach',id:2,part:3},{type:'equip',id:2,slot:'arm'},{type:'wear',id:2,amount:6},
    {type:'repair',id:2},{type:'upgrade',id:2})
  expect(s.cash).toBe(1)
  expect(contents(s)).toEqual([])
  expect(transact(rules,s,{type:'sell',id:3}).ok).toBe(false)
  const next=transact(rules,s,{type:'salvage',id:2}).state
  expect(contents(next).map(i=>[i.id,i.count])).toEqual([[3,1],[4,2]])
  expect(transact(rules,next,{type:'salvage',id:2}).ok).toBe(false)
  expect(transact(rules,next,{type:'sell',id:3}).state.stock.scope).toBe(2)
})
test('layout and sorting are views over physical ids',()=>{
  const s=apply({type:'grant',key:'rifle'},{type:'grant',key:'scope'})
  expect(sortedContents(rules,s).map(i=>i.id)).toEqual([2,1])
  expect(s.items[0].id).toBe(1)
  expect(packGrid([{id:1,w:2,h:2},{id:2,w:1,h:1}],3,{1:0,2:3}).positions).toEqual({1:0,2:2})
})
test('tree enforces prerequisites, level, owner and cost, refunding on respec',()=>{
  const a={id:'a',owner:'pilot',mods:[]}
  const tree=skillTree([a,{...a,id:'b',cost:2,minLevel:3,requires:['a']}])
  const start={owner:'pilot',earned:3,taken:[],level:3}
  expect(tree.available({...start,owner:'other'})).toEqual([])
  expect(tree.available(start)).toEqual(['a'])
  const s=tree.learn(start,'a')!
  expect(tree.learn({...s,level:2},'b')).toBeNull()
  expect(tree.learn({...s,earned:2},'b')).toBeNull()
  const full=tree.learn(s,'b')!
  expect(tree.points(full)).toBe(0)
  expect(tree.respec(full)).toEqual(start)
  expect(()=>skillTree([{...a,requires:['a']}])).toThrow()
  expect(derive({maxHp:120},[],{maxHp:100},{hp:10,maxHp:40}).hp).toBe(25)
})
test('saved choices reject stale, repeated and exhausted actions',()=>{
  const c=structuredClone(reroll(choice('r',['a','b'],1),['c','d'])!)
  expect(select(c,'a')).toBeNull()
  expect(reroll(c,['a'])).toBeNull()
  expect(select(select(c,'d')!,'c')).toBeNull()
})
test('a guaranteed unique cannot be recovered again',()=>{
  const pool=[{id:'a',rare:false},{id:'b',rare:true,unique:true}]
  const drop=recover({misses:5,unique:[]},pool,6,0)!
  expect(drop.item.id).toBe('b')
  expect(recover(drop.state,pool.slice(1),1,0)).toBeNull()
})
test('claim unlocks the next branch, repins and closes alternatives',()=>{
  const q:Quest={id:'go',label:'Go',goal:{kind:'counter',counterKey:'wins',target:1},reward:{resources:{gold:1}}}
  const qs=[q,...['a','b'].map(id=>({...q,id,after:['go'],exclusiveGroup:'path'}))]
  const ctx={counters:{wins:1}},s={claimedIds:[]}
  expect(finish(qs,ctx,s,'a')).toBeNull()
  const next=finish(qs,ctx,s,'go')!.state
  expect(next.pinned).toBe('a')
  expect(finish(qs,ctx,next,'go')).toBeNull()
  expect(journal(qs,ctx,finish(qs,ctx,next,'b')!.state).active).toEqual([])
})
