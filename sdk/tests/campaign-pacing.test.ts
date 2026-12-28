import {test,expect} from 'vitest'
import {auditCampaign,milestoneShop} from '../progression/index.js'
import {sdkCommand} from '../cli/main.js'
test('checkpoints from an early-capped campaign flag saturation and also disclose sparse evidence',()=>{
 const r=sdkCommand(['progression','sdk/tests/fixtures/early-cap.json'],process.cwd())
 expect(r).toMatchObject({capBy:19,finalCash:124795,metricGate:false,issues:expect.arrayContaining(['early-cap','sparse-samples','stale:weapon','stale:skills','growing-surplus'])})
})
test('no credit for swapping back, missing endpoints or malformed rows',()=>{
 const t={length:8,cap:8,reserve:100,samples:Array.from({length:8},(_,i)=>({mission:i+1,level:i+1,cash:0,build:{gun:String(i)}}))}
 expect(auditCampaign(t).metricGate).toBe(true)
 t.samples.slice(4).forEach(s=>s.build.gun='1')
 t.samples.pop()
 expect(auditCampaign(t).issues).toEqual(['missing-finale','stale:gun'])
 t.samples[3].mission=3
 expect(()=>auditCampaign(t)).toThrow()
 t.samples[3].mission=4
 t.samples[3].build.gun=''
 expect(()=>auditCampaign(t)).toThrow()
})
test('licenses require a milestone and payment, refitting is free, saves validate',()=>{
 const defs=['a','b','c'].map((id,i)=>({id,at:i,socket:i===2?'armor':'gun',cost:5}))
 const store=milestoneShop(defs)
 const empty={owned:[],fitted:[]}
 expect(store.fit(empty,0,100,'b')).toBeNull()
 expect(store.fit(empty,1,4,'b')).toBeNull()
 const a=store.fit(empty,1,5,'a')!
 const b=store.fit(a.state,1,5,'b')!
 expect(store.fit(b.state,1,b.cash,'a')).toEqual({cash:0,state:{owned:['a','b'],fitted:['a']}})
 expect(store.fit(b.state,1,5,'b')).toBeNull()
 expect(()=>store.inspect(b.state,0)).toThrow()
 expect(()=>store.inspect({...b.state,fitted:['a','b']},1)).toThrow()
 expect(()=>milestoneShop([...defs,defs[0]])).toThrow()
 expect(empty.owned).toEqual([])
})
