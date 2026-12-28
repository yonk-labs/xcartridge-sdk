import {test,expect} from 'vitest'
import {discoveryBook,experiments,mastery} from '../progression/index.js'
import {transactBatch,emptyInventory} from '../inventory/index.js'
test('ordered discoveries expire, reset and unlock only once',()=>{
 const lab=experiments([{id:'steam',first:'fire',then:'ice',within:2,repeats:2}])
 let s=discoveryBook()
 for(const [e,t] of [['fire',0],['ice',3],['fire',4],['ice',5],['ice',6]] as const)s=lab.record(s,e,t)
 expect(s.counts.steam).toBe(1)
 s=lab.resetEncounter(lab.record(s,'fire',8))
 expect(lab.record(s,'ice',1).unlocked).toEqual([])
 for(let i=0;i<2;i++)s=lab.record(lab.record(s,'fire',2),'ice',3)
 expect(s.unlocked).toEqual(['steam'])
 expect(mastery(20,[10,20,30])).toEqual({rank:2,next:30})
 expect(()=>mastery(1,[10,5])).toThrow()
})
test('crafting chain rolls back a missing ingredient',()=>{
 const rules={capacity:4,catalog:{iron:{name:'Iron'},sword:{name:'Sword',recipe:{iron:2}}}}
 const bag=emptyInventory()
 const result=transactBatch(rules,bag,[{type:'grant',key:'iron'},{type:'craft',key:'sword'}])
 expect(result.ok).toBe(false)
 expect(result.state).toBe(bag)
 expect(bag.items).toHaveLength(0)
})
