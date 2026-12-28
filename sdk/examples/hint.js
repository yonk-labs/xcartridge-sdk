import { nextHint } from './sdk.js'
self.onmessage = ({data:bits}) => {
  const result = nextHint(bits,{key:String,won:b=>b===7,moves:()=>[0,1,2],
    apply:(board,i)=>board ^ [3,7,6][i],budget:32})
  self.postMessage(result.kind === 'hint' ? result.move : result.kind === 'complete' ? -1 : -2)
}
