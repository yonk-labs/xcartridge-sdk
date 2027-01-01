import {logistics,economy,input} from './sdk.js'
import {play,list,$,manifest} from './shell.js'

// The six months use identical trip math for the preview and the ledger.
const routes=[{name:'Ridge',distance:6,fare:4,handling:2},{name:'Docks',distance:15,fare:6,handling:2}]
const demand=[[8,4],[5,8],[12,3],[4,10],[8,8],[13,6]]
const fleet=[{name:'Truck',speed:3,capacity:3,runningCost:3,upkeep:4},
  {name:'Rail',speed:5,capacity:6,runningCost:8,upkeep:10}]
function report(s){
  const loads=demand[Math.min(5,s.month)]
  return logistics.dispatchFleet(routes.map((r,i)=>({...r,demand:loads[i]})),fleet,s.account.assets,16)
}
let render
await play({
  bindings:input.createBindings({id:manifest.id,actions:['pause']}),
  title:'Freight Line',genre:'Transport tycoon  /  Dispatch',
  goal:'Earn 222 cash in six months. Tap vehicles to switch routes. Each month has 16 hours. Vehicles load in order and pay upkeep even if idle.',
  buttons:{buy:'Buy truck · 24',ship:'Run month'},setup(act){render=list(4,act)},
  init:()=>({month:0,account:{revision:0,cash:36,assets:[{model:0,line:0},{model:1,line:1}]}}),
  update(s,{type,args}){
    if(s.month===6)return s
    const a=s.account
    if(type==='row'){a.assets[args].line^=1;a.revision++}
    if(type==='buy'){
      const quote=()=>({id:'truck',cost:24,recurring:fleet[0].upkeep,revision:a.revision})
      const result=economy.commitQuote(a,quote(),quote,f=>f.length<4&&!!f.push({model:0,line:0}))
      if(result.ok)s.account=result.account
    }
    if(type==='ship'){
      a.cash+=report(s).profit
      a.revision++;s.month++
    }
    return s
  },
  draw(s){
    const a=s.account,done=s.month===6,{vehicles:quotes,profit}=report(s)
    render(done?'Final accounts':routes.map((r,i)=>r.name+' · '+demand[s.month][i]+' loads at '+r.fare).join('   /   '),
      done?[]:quotes.map(q=>({text:fleet[q.model].name+' → '+routes[q.line].name+' · '+q.cycle+'h round trip · '+q.sold+' sold · Net '+q.profit})))
    $('#buy').disabled=done||a.cash<24||a.assets.length===4
    $('#ship').disabled=done
    return 'Cash '+a.cash+' · '+(done?(a.cash>=222?'Contract won':'Target missed'):'Month '+(s.month+1)+' · Forecast '+profit+' · After '+(a.cash+profit))
  }
})
