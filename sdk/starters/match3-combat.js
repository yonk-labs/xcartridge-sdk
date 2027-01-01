import {match3,runtime,input} from './sdk.js'
import {play,board,$,manifest} from './shell.js'

const icons=['✦','◆','✚','▲','●']
const colors=['#ff9c71','#84cdff','#a4f1bc','#eab7ff','#ffe688']
const effects=['strike','shield','heal','charge','strike']
const finished=s=>s.hull<=0||s.wave>3
let cells
await play({
  bindings:input.createBindings({id:manifest.id,actions:['pause']}),
  title:'Signal Guard',genre:'Match-3 combat  /  Outpost',
  goal:'Swap two neighbors. Each clear strikes. Blue shields, green heals, violet charges a pulse. Stop three raids. Time starts on your first match.',
  buttons:{hint:'Hint',pulse:'Pulse · 6'},
  setup(act){cells=board(5,act)},
  init(){
    const rng=runtime.makeRng(103)
    return {tiles:match3.createBoard(5,5,5,rng),seed:rng.state(),selected:null,guide:[],hull:30,
      wave:1,enemy:15,shield:0,charge:0,queue:[],delay:0,clock:300,moves:0,elapsed:0,cleared:0,chains:0}
  },
  finished,waiting:s=>!s.moves,
  update(s,cmd){
    if(finished(s))return s
    if(cmd.type==='frame'){
      if(!s.moves)return s
      s.elapsed++
      if(s.queue.length&&--s.delay<=0){
        const {totals,chain,cleared}=s.queue.shift()
        s.enemy-=cleared+(totals.strike??0)+chain*3
        s.shield=Math.min(12,s.shield+(totals.shield??0))
        s.hull=Math.min(30,s.hull+(totals.heal??0))
        s.charge=Math.min(12,s.charge+(totals.charge??0))
        s.cleared+=cleared;s.chains+=chain;s.delay=6
      }
      if(s.enemy>0&&--s.clock<=0){
        const damage=4+s.wave
        s.hull=Math.max(0,s.hull-Math.max(0,damage-s.shield))
        s.shield=Math.max(0,s.shield-damage);s.clock=240
      }
    }else if(!s.queue.length){
      if(cmd.type==='hint'){s.selected=null;s.guide=match3.legalMoves(s.tiles)[0]??[]}
      if(cmd.type==='pulse'&&s.charge>=6){s.charge-=6;s.enemy-=12}
      if(cmd.type==='cell'){
        const a=s.selected,b=cmd.args
        if(a===b){s.selected=null;s.guide=[];return s}
        if(!s.guide.includes(b))s.guide=[]
        s.selected=b
        if(a!==null){
          const rng=runtime.makeRng(s.seed)
          const swap=match3.trySwap(s.tiles,a,b,rng)
          if(swap.valid){
            s.moves++;s.queue=match3.credits(swap.frames,effects);s.seed=rng.state()
            s.delay=1;s.guide=[];s.selected=null
          }
        }
      }
    }
    if(s.enemy<=0){
      s.wave++;s.enemy=10+5*s.wave;s.clock=300
      if(s.wave>3)s.queue=[]
    }
    return s
  },
  draw(s){
    cells.forEach((el,i)=>{
      el.disabled=finished(s)
      const t=s.tiles.cells[i]
      if(el.dataset.id!==String(t.id)+'/'+t.special){
        el.dataset.id=t.id+'/'+t.special
        el.textContent=icons[t.kind]+(t.special?'⁺':'')
        el.setAttribute('aria-label',effects[t.kind]+' '+(i+1))
        el.style.color=colors[t.kind]
      }
      el.classList.toggle('marked',s.selected===i||s.guide.includes(i))
    })
    $('#pulse').disabled=s.charge<6||!!s.queue.length||finished(s)
    $('#hint').disabled=!!s.queue.length||finished(s)
    if(finished(s))return (s.hull?'Outpost safe!':'Outpost lost')+' · '+s.moves+' swaps · '+s.cleared+' clears · '+(s.elapsed/30).toFixed(1)+'s'
    return 'Raid '+s.wave+' · Enemy '+s.enemy+' · '+Math.ceil(s.clock/30)+'s · Hull '+s.hull+' + '+s.shield+' · Charge '+s.charge
  }
})
