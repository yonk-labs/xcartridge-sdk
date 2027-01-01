import {world,input} from './sdk.js'
import {play,canvas,$,manifest} from './shell.js'
const {production}=world,c=canvas(360,200)
const attacks=[[3,0],[0,4],[4,2],[3,5],[6,4]]
const done=s=>s.wave===attacks.length||s.hp<=0
const tip=document.createElement('p')
tip.id='advice'
tip.style.cssText='margin:4px 0;line-height:1.4;color:#f9d589'
$('#stage').append(tip)
const label=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const waiting=s=>!s.started||['north','ready','recap'].includes(s.guide)
await play({
  bindings:input.createBindings({id:manifest.id,actions:['pause']}),
  title:'Last Beacon',genre:'Real-time strategy  /  Outpost',
  goal:'Survive five raids. Queue miners for income or guards for defense. New guards start north. Shift units before each raid. Outside the guide, your first purchase starts the clock.',
  buttons:{miner:'Miner · 4',guard:'Guard · 3',north:'Send north',south:'Send south'},
  setup(act){
    const guide=document.createElement('button')
    guide.id='guide'
    guide.onclick=()=>act('guide')
    $('footer').prepend(guide)
  },
  init:()=>({hp:6,ore:8,miners:1,guards:[1,1],queue:[],wave:0,clock:0,started:false}),
  finished:done,waiting,
  update(s,{type}){
    if(done(s))return s
    if(type==='guide'){
      if(s.guide==='ready')s.guide='running'
      else if(s.guide)s.guide=null
      else if(!s.started){s.guards=[1,1];s.guide='guard'}
      return s
    }
    if(s.guide==='guard'&&type!=='guard')return s
    if(s.guide==='north'&&type!=='north')return s
    if(s.guide==='ready'||s.guide==='recap')return s
    if(type==='miner'||type==='guard'){
      const price=type==='miner'?4:3
      if(s.ore>=price&&s.queue.length<4){
        s.ore-=price;s.queue=production.enqueue(s.queue,type,type==='miner'?3:2)
        s.started=true
        if(s.guide==='guard')s.guide='north'
      }
    }else if(type==='north'||type==='south'){
      const dest=type==='north'?0:1
      if(s.guards[1-dest]){s.guards[1-dest]--;s.guards[dest]++}
      if(s.guide==='north')s.guide='ready'
    }else if(s.started&&++s.clock%30===0){
      s.ore+=s.miners
      const step=production.tick(s.queue)
      s.queue=step.queue
      for(const id of step.done)if(id==='miner')s.miners++;else s.guards[0]++
      if(s.clock===180){
        s.hp=Math.max(0,s.hp-attacks[s.wave].reduce((loss,n,i)=>loss+Math.max(0,n-s.guards[i]),0))
        s.clock=0;s.wave++
        if(s.guide==='running')s.guide='recap'
      }
    }
    return s
  },
  draw(s,paused){
    const foes=attacks[s.wave]??[0,0]
    c.fillStyle='#12242c';c.fillRect(0,0,360,200);c.font='bold 14px system-ui'
    foes.forEach((count,i)=>{
      const y=28+i*68
      c.fillStyle='#284449';c.fillRect(8,y+7,344,39)
      c.fillStyle='#d9f4ef';c.fillText((i?'South':'North')+'   /   '+s.guards[i]+' defending   ·   '+count+' inbound',12,y)
      for(let j=0;j<s.guards[i];j++){c.fillStyle='#84f4d6';c.fillRect(16+j*10,y+15,7,24)}
      for(let j=0;j<count;j++){c.fillStyle='#ff9567';c.fillRect(330-j*16-s.clock*.7,y+18,11,19)}
    })
    // Production resolves before the attack on the same second.
    let eta=0
    const queue=s.queue.map(q=>(q.item==='guard'?'G':'M')+' '+(eta+=q.left)+'s')
    c.fillStyle='#efca80';c.fillText(queue.length?'Ready in   '+queue.join('   ·   '):'Queue empty',12,181,336)
    const guide=$('#guide')
    guide.disabled=paused
    guide.hidden=!!(done(s)||s.started&&!s.guide)
    label(guide,({ready:'Start raid',recap:'Continue to raid 2'})[s.guide]??(s.guide?'Skip guide':'Guide first raid'))
    const lesson={
      guard:'1 / 3 · Three attack north. Queue one guard. It takes 2s and the clock will wait.',
      north:'2 / 3 · South is safe. Send its guard north. The new guard will join them.',
      ready:'3 / 3 · Two ready, one due in 2s. Start the raid to face three in 6s.',
      running:'The new guard arrives before the raid. Watch the north line.',
      recap:(s.hp===6?'No damage.':(6-s.hp)+' hull lost.')+' Four are coming south next. Continue, then shift defenders south.'
    }
    const frozen=['ready','recap'].includes(s.guide)
    for(const [id,index] of [['north',1],['south',0]]){
      const empty=!s.guards[index],el=$('#'+id)
      el.disabled=done(s)||frozen||empty||s.guide==='guard'||s.guide==='north'&&id!=='north'
      label(el,empty?(index?'South empty':'North empty'):'Send '+id)
    }
    for(const [id,price,seconds] of [['guard',3,2],['miner',4,3]]){
      const el=$('#'+id),short=price-s.ore,wait=eta+seconds
      const why=s.queue.length>=4?'Queue full':short>0?'Need '+short+' ore':price+' ore · '+wait+'s'
      el.disabled=done(s)||frozen||s.guide==='north'||s.guide==='guard'&&id!=='guard'||s.queue.length>=4||short>0
      label(el,(id==='miner'?'Miner':'Guard')+' · '+why)
    }
    const risk=foes.map((n,i)=>n>s.guards[i]?(i?'South':'North')+' short '+(n-s.guards[i]):'').filter(Boolean)
    const timing=eta+2>6-Math.floor(s.clock/30)?'A new guard will miss this raid.':s.ore<3?'Shift defenders while the miners work.':'A new guard can arrive in time.'
    label(tip,done(s)?'':lesson[s.guide]??((risk.join(' · ')||'Both fronts covered')+'. '+(s.queue.length===4?'Queue full.':timing)))
    return (done(s)?s.hp?'Beacon safe!':'Beacon lost':'Raid '+(s.wave+1)+' · '+Math.ceil((180-s.clock)/30)+'s')+' · Hull '+s.hp+' · Ore '+s.ore+' (+'+s.miners+'/s)'
  }
})
