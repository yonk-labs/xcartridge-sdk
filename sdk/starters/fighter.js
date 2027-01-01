import {combat,input} from './sdk.js'
import {play,canvas,manifest} from './shell.js'
const {combos}=combat
const c=canvas(360,200)
const jab={id:'jab',startup:5,active:4,recovery:19,hitboxes:[{x:8,y:16,w:54,h:21}],
  damage:6,hitstun:6,knockback:0,chains:['cross']}
const cross={...jab,id:'cross',startup:12,recovery:32,damage:12,chains:[],weight:'heavy'}
const slam={...cross,id:'slam',startup:34,damage:16}
const done=s=>s.red.hp<=0||s.blue.hp<=0
function paint(f,color,guard){
  c.save()
  c.translate(f.x,158)
  c.scale(f.facing,1)
  const attack=f.attack,reach=attack&&combos.isActive(attack)?53:guard?20:25
  const wind=attack&&attack.frame<=attack.move.startup
  c.fillStyle='#111525';c.fillRect(-20,-4,45,6)
  c.fillStyle=f.state==='hitstun'?'#fff':color
  c.fillRect(-12,-60,24,19);c.fillRect(-15,-39,30,24)
  c.fillRect(-13,-16,9,16);c.fillRect(6,-16,9,16)
  c.fillStyle='#162339';c.fillRect(0,-54,12,6)
  c.fillStyle=wind?'#ffcc57':'#e4edf4'
  c.fillRect(-5,-32,reach,8);c.fillRect(reach-7,guard?-54:-37,14,guard?28:17)
  if(wind){c.fillStyle='#ffc85c';c.font='bold 20px system-ui';c.fillText('!',-5,-68)}
  c.restore()
}
await play({
  bindings:input.createBindings({id:manifest.id,actions:['punch','kick','pause'],
    more:{guard:{label:'Guard',keys:['KeyG'],pad:[1]}},labels:{punch:'Jab',kick:'Cross'}}),
  title:'Brass Ring',genre:'Fighter  /  Training bout',
  goal:'You are teal. Jab or cross to start. Chain a cross after contact or hold guard against the amber windup.',
  tip:'Keys: {punch} jabs, {kick} crosses, {guard} guards.',
  buttons:{jab:'Jab',cross:'Cross',guard:'Guard'},hold:['guard'],controls:{priority:['guard','punch','kick']},commands:{punch:'jab',kick:'cross'},
  init:()=>({blue:combos.createFighter({id:'blue',team:'a',x:151,hp:48}),
    red:combos.createFighter({id:'red',team:'b',x:209,facing:-1,hp:48}),guard:false,t:0,keys:[],started:false}),
  finished:done,waiting:s=>!s.started,startWith:['punch','kick'],
  update(s,cmd){
    if(done(s))return s
    const frame=cmd.type==='frame'
    const key=frame?cmd.args.find(k=>k!=='guard'&&!s.keys.includes(k)):cmd.type
    if(frame)s.keys=cmd.args
    s.guard=s.keys.includes('guard')&&!s.blue.attack&&s.blue.state==='idle'
    if(key&&!s.guard){
      const move=key==='jab'?jab:cross
      if(!combos.tryChain(s.blue,move))combos.startAttack(s.blue,move)
      s.started=true
    }
    if(!frame||!s.started)return s
    if(++s.t%92===36)combos.startAttack(s.red,slam)
    combos.stepFighter(s.red);combos.stepFighter(s.blue)
    if(s.guard)s.blue.invuln=1
    combos.resolveHits([s.blue,s.red],[s.red,s.blue])
    return s
  },
  draw(s){
    c.fillStyle='#242440';c.fillRect(0,0,360,200)
    for(let i=0;i<80;i++){c.fillStyle=i%3?'#313557':'#444769';c.fillRect(i*41%360,77+i*i%60,7,12)}
    c.fillStyle='#6c536b';c.fillRect(0,151,360,49)
    for(const y of [88,114,140]){c.fillStyle='#b39489';c.fillRect(0,y,360,3)}
    paint(s.blue,'#64e4c4',s.guard);paint(s.red,'#ff7869',false)
    c.fillStyle='#64e4c4';c.fillRect(10,15,s.blue.hp*3,9)
    c.fillStyle='#ff7869';c.fillRect(350-s.red.hp*3,15,s.red.hp*3,9)
    return (done(s)?s.red.hp<=0?'Bout won!':'Knocked out':s.guard?'Guarding':'In range')+' · You '+s.blue.hp+' · Rival '+s.red.hp
  }
})
