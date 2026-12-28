import {test,expect} from 'vitest'
import {standardPad} from '../input/index.js'
test('standard pad preserves stick direction and gates held buttons on reconnect and resume',()=>{
 const reader=standardPad()
 const pad={id:'pad',connected:true,index:1,axes:[.08,0,0,-1],buttons:[{value:1,pressed:true,touched:true}]}
 expect(reader.poll(pad)).toMatchObject({pressed:1,move:{x:0,y:0},aim:{x:0,y:-1}})
 expect(reader.poll(pad).pressed).toBe(0)
 reader.clear()
 expect(reader.poll(pad).held).toBe(0)
 expect(reader.poll(null).disconnected).toBe(true)
 expect(reader.poll(pad).pressed).toBe(0)
 pad.axes.fill(0);pad.buttons=[]
 reader.poll(pad)
 pad.axes[1]=1
 pad.buttons.push({pressed:true,value:1,touched:true})
 expect(reader.poll(pad)).toMatchObject({pressed:1,move:{y:1}})
 expect(reader.poll({...pad,index:2})).toMatchObject({pressed:0,disconnected:true})
 expect(()=>standardPad(1)).toThrow()
})
