import {runtime,waves,progression,input} from './sdk.js'
import {play,canvas,$,manifest} from './shell.js'

const c=canvas(360,240)
const director=waves.createDirector({threats:[{id:'drone',counters:['range']}],waves:[],cadence:180,specialistProbability:0,rng:()=>0})
const done=s=>s.t>=900||s.hull<=0
function initial(){
  return {t:0,x:180,y:120,hull:6,seed:103,enemies:[],kills:0,rate:14,shot:0,aim:null,
    director:waves.setPortent({...director.state,lastWaveAt:-180},'drone'),offer:null}
}
await play({
  bindings:input.createBindings({id:manifest.id,actions:['up','down','left','right','pause']}),
  title:'Star Drift',genre:'Survivor  /  Orbital debris',
  goal:'Survive 30 seconds. Hold the arrow buttons or steer. Guns target the nearest drone. Pick repairs or rapid fire between swarms.',
  tip:'Move with {up}, {left}, {down} and {right}.',
  buttons:{left:'←',up:'↑',down:'↓',right:'→',repair:'Repair +2',rapid:'Faster fire'},
  hold:['left','up','down','right'],controls:{priority:[],opposites:[['left','right'],['up','down']]},
  init:initial,finished:done,waiting:s=>!!s.offer,
  update(s,{type,args}){
    if(done(s))return s
    if(s.offer){
      if(progression.select(s.offer,type)){
        if(type==='repair')s.hull=Math.min(6,s.hull+2)
        else s.rate=Math.max(5,s.rate-3)
        s.offer=null
      }
      return s
    }
    if(type!=='frame')return s
    const plan=director.tick(s.director,{at:s.t,axes:{range:1}})
    if(plan){
      s.director=waves.applyWavePlan(s.director,plan)
      if(s.t>0){s.offer=progression.choice('upgrade-'+s.t,['repair','rapid'],0);return s}
    }
    const dx=Number(args.includes('right'))-Number(args.includes('left'))
    const dy=Number(args.includes('down'))-Number(args.includes('up'))
    const speed=3/Math.max(1,Math.hypot(dx,dy))
    s.x=Math.max(10,Math.min(350,s.x+dx*speed));s.y=Math.max(10,Math.min(230,s.y+dy*speed))
    const wave=s.director.breakCount
    if(s.t%Math.max(7,17-2*wave)===0){
      const rng=runtime.makeRng(s.seed)
      const side=rng()<.5
      s.enemies.push({x:side?360*rng():350*Number(rng()<.5),y:side?230*Number(rng()<.5):240*rng()})
      s.seed=rng.state()
    }
    const distance=e=>Math.hypot(e.x-s.x,e.y-s.y)
    for(const e of s.enemies){
      const a=Math.atan2(s.y-e.y,s.x-e.x)
      e.x+=Math.cos(a)*(1+wave*.13);e.y+=Math.sin(a)*(1+wave*.13)
    }
    s.enemies.sort((a,b)=>distance(a)-distance(b))
    if(--s.shot<=0&&s.enemies.length&&distance(s.enemies[0])<100){
      s.aim=s.enemies.shift();s.shot=s.rate;s.kills++
    }
    while(s.enemies.length&&distance(s.enemies[0])<12){s.enemies.shift();s.hull=Math.max(0,s.hull-1)}
    s.t++
    return s
  },
  draw(s){
    c.fillStyle='#11132a';c.fillRect(0,0,360,240)
    c.fillStyle='#626399'
    for(let i=0;i<85;i++)c.fillRect(i*73%360,i*i%240,2,2)
    c.fillStyle='#fc926c'
    for(const e of s.enemies)c.fillRect(e.x-4,e.y-4,9,9)
    c.strokeStyle='#98e6de'
    if(s.aim&&s.shot>=s.rate-2){c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.aim.x,s.aim.y);c.stroke()}
    c.fillStyle='#63eacc';c.beginPath();c.moveTo(s.x,s.y-11);c.lineTo(s.x-9,s.y+6);c.lineTo(s.x+9,s.y+6);c.fill()
    for(const id of ['repair','rapid'])$('#'+id).disabled=!s.offer
    const label=done(s)?s.hull?'Survived!':'Ship lost':s.offer?'Choose upgrade':Math.ceil((900-s.t)/30)+'s'
    return label+' · Hull '+s.hull+' · KOs '+s.kills
  }
})
