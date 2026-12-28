import {test,expect} from 'vitest'
import {emptyInventory,fitLoadout,transactBatch} from '../inventory/index.js'
const slots=['left','right']
const rules={capacity:2,catalog:{axe:{name:'Axe',slots,durability:2},bow:{name:'Bow',slots}}}
function setup(){
 const r=transactBatch(rules,emptyInventory(),[
   {type:'grant',key:'axe'},{type:'equip',id:1,slot:'left'},
   {type:'grant',key:'bow'},{type:'equip',id:2,slot:'right'},
   {type:'grant',key:'axe'},{type:'grant',key:'bow'}])
 expect(r.ok).toBe(true)
 return r.state
}
test('loadouts swap in a full bag, retain matching copies and increment once',()=>{
 const bag=setup(), before=structuredClone(bag)
 const swap=fitLoadout(rules,bag,{left:'bow',right:'axe'})
 expect(swap.ok).toBe(true)
 expect(swap.state.items.map(i=>i.slot)).toEqual(['right','left',undefined,undefined])
 expect(swap.state.revision).toBe(bag.revision+1)
 const dual=fitLoadout(rules,bag,{right:'axe',left:'axe'})
 expect(dual.state.items.map(i=>i.slot)).toEqual(['left',undefined,'right',undefined])
 expect(bag).toEqual(before)
})
test('loadouts never take an unnamed slot or vault stock and reject broken or missing copies',()=>{
 const bag=setup()
 bag.items[2].durability=0
 expect(fitLoadout(rules,bag,{right:'axe'})).toMatchObject({ok:false,state:bag})
 bag.items[2].durability=2
 bag.items[2].place='vault'
 const vault={...rules,vaultCapacity:1}
 expect(fitLoadout(vault,bag,{right:'axe',left:'axe'}).ok).toBe(false)
 expect(fitLoadout(vault,bag,{right:null}).state.items[1].slot).toBeUndefined()
})
test('bad slot, stale revision and overflow roll back all loadout changes',()=>{
 const bag=setup()
 for(const r of [fitLoadout(rules,bag,{left:null}),fitLoadout(rules,bag,{right:'bow',head:'axe'}),fitLoadout(rules,bag,{left:'bow'},0)]){
   expect(r.ok).toBe(false)
   expect(r.state).toBe(bag)
 }
})
