import {world,input} from './sdk.js'
import {play,canvas,$,manifest} from './shell.js'
const {production}=world,c=canvas(360,200)
const attacks=[[3,0],[0,4],[4,2],[3,5],[6,4]]
const done=s=>s.wave===attacks.length||s.hp<=0
await play({
  bindings:input.createBindings({id:manifest.id,actions:['pause']}),
  title:'Last Beacon',genre:'Real-time strategy  /  Outpost',
  goal:'Survive five raids. Queue miners for income or guards for defense. New guards start north. Shift units before each raid. The first order starts the clock.',
  buttons:{miner:'Miner · 4',guard:'Guard · 3',north:'Send north',south:'Send south'},
  init:()=>({hp:6,ore:8,miners:1,guards:[1,1],queue:[],wave:0,clock:0,started:false}),
  finished:done,
  update(s,{type}){
    if(done(s))return s
    if(type==='miner'||type==='guard'){
      const price=type==='miner'?4:3
      if(s.ore>=price&&s.queue.length<4){
        s.ore-=price;s.queue=production.enqueue(s.queue,type,type==='miner'?3:2)
        s.started=true
      }
    }else if(type==='north'||type==='south'){
      const dest=type==='north'?0:1
      if(s.guards[1-dest]){s.guards[1-dest]--;s.guards[dest]++}
    }else if(s.started&&++s.clock%30===0){
      s.ore+=s.miners
      const step=production.tick(s.queue)
      s.queue=step.queue
      for(const id of step.done)if(id==='miner')s.miners++;else s.guards[0]++
      if(s.clock===180){
        s.hp=Math.max(0,s.hp-attacks[s.wave].reduce((loss,n,i)=>loss+Math.max(0,n-s.guards[i]),0))
        s.clock=0;s.wave++
      }
    }
    return s
  },
  draw(s){
    const foes=attacks[s.wave]??[0,0]
    c.fillStyle='#12242c';c.fillRect(0,0,360,200);c.font='bold 14px system-ui'
    foes.forEach((count,i)=>{
      const y=28+i*68
      c.fillStyle='#284449';c.fillRect(8,y+7,344,39)
      c.fillStyle='#d9f4ef';c.fillText((i?'South':'North')+'   /   '+s.guards[i]+' defending   ·   '+count+' inbound',12,y)
      for(let j=0;j<s.guards[i];j++){c.fillStyle='#84f4d6';c.fillRect(16+j*10,y+15,7,24)}
      for(let j=0;j<count;j++){c.fillStyle='#ff9567';c.fillRect(330-j*16-s.clock*.7,y+18,11,19)}
    })
    c.fillStyle='#efca80';c.fillText('Queue   /   '+(s.queue.map(q=>q.item+' '+q.left+'s').join('  ')||'idle'),12,181)
    for(const [id,price] of [['guard',3],['miner',4]])$('#'+id).disabled=done(s)||s.queue.length===4||s.ore<price
    return (done(s)?s.hp?'Beacon safe!':'Beacon lost':'Raid '+(s.wave+1)+' · '+Math.ceil((180-s.clock)/30)+'s')+' · Hull '+s.hp+' · Ore '+s.ore+' (+'+s.miners+'/s)'
  }
})
