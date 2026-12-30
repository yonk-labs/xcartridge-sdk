import {city,input} from './sdk.js'
import {play,board,$,manifest} from './shell.js'
const at=i=>({x:i%5,y:Math.floor(i/5)})
const defs={home:{kind:'home',w:1,h:1,cost:3,touchRoad:true},mill:{kind:'mill',w:2,h:1,cost:5,touchRoad:true}}
const count=(s,kind)=>s.grid.buildings.filter(b=>b.kind===kind).length
const won=s=>count(s,'home')>=4&&count(s,'mill')>=2
let cells
await play({
  bindings:input.createBindings({id:manifest.id,actions:['undo','pause']}),
  title:'Canal Ward',genre:'City builder  /  Land grant',
  goal:'Build four homes and two double-width mills beside connected roads. Extend the central road around water. Each mill occupies its tile and the next tile to the right.',
  buttons:{road:'Road · 1',home:'Home · 3',mill:'Mill · 5',undo:'Undo'},
  setup(act){cells=board(5,act)},
  init:()=>({grid:city.setRoad(city.newGrid(5,5,Array.from({length:25},(_,i)=>Number([2,7,17,22].includes(i)))),at(12),true),
    mode:'road',cash:26,history:[],note:''}),
  update(s,{type,args:i}){
    s.note=''
    if(type==='undo'){
      if(s.history.length)Object.assign(s,s.history.pop())
      return s
    }
    if(won(s))return s
    if(type!=='cell'){s.mode=type;return s}
    const order=s.mode==='road'?{type:'road',cost:1,extend:true}:{type:'building',def:defs[s.mode]}
    const result=city.construct({grid:s.grid,cash:s.cash},at(i),order,tile=>tile===0)
    if(!result.ok){
      s.note=result.reason==='funds'?'Over budget':s.mode==='road'?'Choose empty land beside a road':'Needs clear land beside a road'
      return s
    }
    s.history.push({grid:s.grid,cash:s.cash})
    return Object.assign(s,result.state)
  },
  draw(s){
    for(const id of ['road','home','mill'])$('#'+id).classList.toggle('active',id===s.mode)
    cells.forEach((el,i)=>{
      const kind=city.buildingAt(s.grid,at(i))?.kind
      const name=kind??(s.grid.roads[i]?'road':s.grid.terrain[i]?'water':'land')
      el.textContent=({water:'≈',road:'╬',home:'⌂',mill:'M',land:'·'})[name]
      el.className=({water:'range',road:'lit',home:'ally',mill:'foe'})[name]??''
      el.setAttribute('aria-label',name+' '+(i+1))
    })
    return won(s)?'District complete · '+s.cash+' spare':s.note||'Budget '+s.cash+' · Homes '+count(s,'home')+'/4 · Mills '+count(s,'mill')+'/2'
  }
})
