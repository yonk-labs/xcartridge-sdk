import {world,input} from './sdk.js'
import {play,list,$,manifest} from './shell.js'

const player='Port',rivals=['Shoal','Reef','Cape']
const status=(s,id)=>world.stanceBetween(s.map,player,id)
const allies=s=>rivals.filter(id=>status(s,id)==='ally').length
const ended=s=>s.map.cycle>=9||allies(s)===3
let render
await play({
  bindings:input.createBindings({id:manifest.id,actions:['pause']}),
  title:'Island Compact',genre:'Grand strategy  /  Treaty race',
  goal:'Unite three neighbors in nine seasons. A mission costs 3 and advances war → peace → pact → ally. Each season brings 1 plus 1 per ally. Neglected neighbors turn hostile on their deadline.',
  buttons:{mission:'Send mission · 3',trade:'Trade · +3'},setup(act){render=list(3,act)},
  init:()=>({map:world.makeWorld([player,...rivals].map(id=>world.makeNation(id))),gold:6,target:0}),
  update(s,{type,args}){
    if(ended(s))return s
    if(type==='row'){s.target=args;return s}
    const id=rivals[s.target]
    if(type==='mission'){
      const next={war:'peace',peace:'nap',nap:'ally'}[status(s,id)]
      if(!next||s.gold<3)return s
      world.setStance(s.map,player,id,next)
      s.gold-=3
    }else s.gold+=3
    s.map.cycle++
    rivals.forEach((r,i)=>{
      if(s.map.cycle===2*i+2&&status(s,r)==='peace')world.setStance(s.map,player,r,'war')
    })
    s.gold+=1+allies(s)
    return s
  },
  draw(s){
    render('Treasury '+s.gold+'  ·  Alliances '+allies(s)+'/3',rivals.map((id,i)=>({
      text:id+'   /   '+(status(s,id)==='nap'?'pact':status(s,id))+(status(s,id)==='peace'&&s.map.cycle<2*i+2?'   /   Deadline '+(2*i+2):''),
      active:i===s.target,disabled:ended(s)
    })))
    $('#mission').disabled=ended(s)||s.gold<3||status(s,rivals[s.target])==='ally'
    $('#trade').disabled=ended(s)
    return ended(s)?allies(s)===3?'Compact signed!':'Summit adjourned':'Season '+(s.map.cycle+1)+' of 9 · Envoy to '+rivals[s.target]
  }
})
