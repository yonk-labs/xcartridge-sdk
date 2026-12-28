import { createRuntime, makeRng, replaceableWorker, openSlot, loadOrRepair, startOver, bindInput, connectedPad, mountScene,
  meter, diagnostics, afterPaint, commitQuote, settlePeriod, editBoard, undoBoard, resolutionController, audioBus, createRecorder, recorderPanel, watchUpdates } from './sdk.js'

const $ = id => document.getElementById(id)
const query = new URLSearchParams(location.search)
const scene = ['reef','port'].includes(query.get('scene')) ? query.get('scene') : 'dive'
const dive = scene === 'dive', reef = scene === 'reef'
const manifest = await (await fetch('game.manifest.json')).json()
if (!dive) {
  delete manifest.tickHz
  manifest.scheduler = reef ? 'move' : 'calendar'
  manifest.profile = reef ? 'puzzle' : 'city-tycoon'
}
document.querySelector('a[href="?scene='+scene+'"]').setAttribute('aria-current','page')
const note = message => { $('note').textContent = message }
const bus = audioBus()
const metrics = diagnostics()
const quality = resolutionController(manifest.budgets.maxDpr)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const game = {
  init: () => ({x:50,score:0,board:{light:2},revision:0,history:[],cash:60,boats:1,day:0}),
  step(state,commands,dt) {
    if (dive) {
      state.x = Math.max(4,Math.min(96,state.x + (commands[0]?.args ?? 0)*dt*42))
      if (Math.abs(state.x - beacon(state.score)) < 3) state.score++
    } else if (reef) {
      const [{type,args}] = commands
      const change = type === 'undo' ? undoBoard(state) : editBoard(state,state.revision,board => {
        board.light ^= [3,7,6][args]
        return true
      })
      if (change) Object.assign(state,change)
    } else {
      if (commands[0]?.type === 'buy') {
        const purchase = commitQuote({assets:{boats:state.boats},cash:state.cash,revision:state.day},commands[0].args,
          () => quote(state.day), assets => { assets.boats++; return true })
        if (purchase.ok) {
          state.boats = purchase.account.assets.boats
          state.cash = purchase.account.cash
        }
      }
      state.day++
      state.cash = settlePeriod(state.cash,state.boats,2+(state.day%5),6,state.boats*2).cash
    }
    return state
  },
  legal: (s,c) => c.type !== 'undo' || s.history.length > 0,
  project:s => s, encode:s => s,
  decode(s,version) {
    if (version !== 1 || !s || !Number.isFinite(s.x) || s.x < 4 || s.x > 96 ||
        ![s.score,s.boats,s.day,s.revision].every(n => Number.isSafeInteger(n) && n >= 0) ||
        !Number.isSafeInteger(s.cash) || s.boats < 1 ||
        !Array.isArray(s.history) || s.history.length > 50 || !s.history.every(v => Number.isInteger(v.light) && v.light>=0 && v.light<8) ||
        !Number.isInteger(s.board.light) || s.board.light<0 || s.board.light>7) throw Error('Invalid logbook')
    return s
  },
}
function quote(revision) { return {id:'boat',revision,cost:40,recurring:2} }
function beacon(score) { return 10 + ((score*47+63)%81) }
let store, run, revision = 0
try {
  store = await openSlot(manifest.id,scene)
  const {snapshot:saved,damaged} = await loadOrRepair(store)
  revision = saved?.revision ?? 0
  try { run = createRuntime(manifest,game,47,saved??undefined) } catch (error) {
    if (!saved || !confirm('This save cannot be opened. Start again? The old one is kept.')) throw error
    run = createRuntime(manifest,game,47)
    revision = await startOver(store,run, revision)
  }
  note(damaged ? 'The logbook was damaged. Starting a new one' : saved ? 'Logbook restored · Resume when ready' : dive ? 'Steer into the golden ring' :
    reef ? 'Light all three beacons. Each switch also flips its neighbors.' : 'Boats earn 6 per shipment and cost 2 per day. Demand varies from 2 to 6.')
} catch {
  store?.close()
  store = undefined
  $('save').disabled = true
  run = createRuntime(manifest,game,47)
  note('Logbook unavailable. Session only. Existing saves preserved.')
}
// Null unless the page was opened with ?log or ?debug.
const recorder = createRecorder({id:manifest.id,build:manifest.version})
if (recorder) {
  recorder.scene(scene)
  recorder.attach(run)
  recorderPanel(recorder)
}
let queue = Promise.resolve(), blocked = false
// True when the game is stored.
function save() {
  if (!store || blocked) return Promise.resolve(false)
  let snapshot
  try { snapshot = run.snapshot(0) } catch { note('Save failed · retry'); return Promise.resolve(false) }
  return queue = queue.then(async () => {
    if (blocked) return false
    snapshot.revision = revision+1
    const result = await store.commit(snapshot,revision)
    if (result !== 'ok') {
      blocked = true
      $('save').disabled = true
      note('Another tab saved first. Reload to use its logbook.')
      return false
    }
    revision++
    note('Saved · revision '+revision)
    return true
  }).catch(()=>{ note('Save failed · retry'); return false })
}
$('save').onclick = save
let audio = false
$('sound').onclick = async () => {
  try {
    if (!audio) await bus.unlock()
    audio = !audio
    bus.gain('master',audio ? 0.1 : 0)
    $('sound').setAttribute('aria-pressed',String(audio))
    chime()
  } catch { note('Sound unavailable') }
}
async function chime() {
  if (!audio || run.paused) return
  try {
    const ctx = await bus.unlock()
    const tone = ctx.createOscillator()
    tone.frequency.value = 660
    if (bus.play(tone)) tone.stop(ctx.currentTime+.07)
  } catch { note('Sound unavailable') }
}
const hint = replaceableWorker(() => new Worker('./hint.js',{type:'module'}),
  move => note(move === -2 ? 'No hint found within the search limit' : move < 0 ? 'All lit!' : 'Try beacon '+(move+1)), () => note('Hint unavailable'))
const input = bindInput($('actions'),{priority:[],opposites:[['left','right']]},
  {ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right'},()=>!run.paused)
function action(label,handler) {
  const button = document.createElement('button')
  button.textContent = label
  if (typeof handler === 'string') button.dataset.action = handler
  else button.onclick = () => { if (!run.paused) handler() }
  $('actions').append(button)
}
function edit(type,args = null) {
  hint.cancel()
  run.enqueue({tick:run.tick+1,seq:0,type,args})
  if (run.step()) { note(run.view().board.light === 7 ? 'Reef restored!' : 'Light all three beacons'); chime() }
  paint()
}
if (dive) { action('← Left','left'); action('Right →','right') }
else if (reef) {
  for (let n=0;n<3;n++) action(String(n+1),()=>edit('flip',n))
  action('Undo',()=>edit('undo'))
  action('Hint',()=>hint.run(run.view().board.light))
} else {
  action('Boat −40',()=>{
    if (run.backlog || run.view().cash < 40) return note('Wait for settlement and check cash')
    run.enqueue({tick:run.tick+1,seq:0,type:'buy',args:quote(run.view().day)})
    run.schedule(1)
  })
  action('+1 day',()=>run.schedule(1))
  action('+90 days',()=>run.schedule(90))
}
const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const rng = makeRng(47)
const fish = Array.from({length:200},()=>({x:rng(),y:rng(),v:0.02+rng()*.07,r:1+rng()*3}))
let w,h
function resize() {
  const ratio = quality.ratio(devicePixelRatio)
  w = canvas.clientWidth
  h = canvas.clientHeight
  canvas.width = Math.round(w*ratio)
  canvas.height = Math.round(h*ratio)
  ctx.setTransform(ratio,0,0,ratio,0,0)
  paint()
}
function dot(x,y,r,color) {
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.arc(x,y,r,0,Math.PI*2)
  ctx.fill()
}
function paint() {
  const s = run.view()
  const t = reduced.matches ? 0 : (run.tick+run.alpha)/30
  const gradient = ctx.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,'#147e86')
  gradient.addColorStop(1,'#062436')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,w,h)
  for (const f of fish) {
    const x = ((f.x+f.v*t)%1)*w, y = f.y*h+Math.sin(t*2+f.x*36)*5
    ctx.fillStyle = f.r>3 ? '#6cd6bb88' : '#99edda44'
    ctx.beginPath()
    ctx.moveTo(x-f.r*2,y-f.r)
    ctx.lineTo(x+f.r,y)
    ctx.lineTo(x-f.r*2,y+f.r)
    ctx.fill()
    dot(x+f.r,y,f.r,ctx.fillStyle)
  }
  for (let i=0;i<12;i++) {
    const base = (i+.25)*w/12
    const length = h*(.10+.11*Math.abs(Math.cos(i*13)))
    ctx.strokeStyle = i%2 ? '#137c77' : '#0f615f'
    ctx.lineWidth=5
    ctx.lineCap='round'
    for (let j=-1;j<=1;j++) {
      ctx.beginPath()
      ctx.moveTo(base,h)
      ctx.quadraticCurveTo(base+j*20,h-length*.45,base+j*12+3*Math.sin(i+t),h-length/(1+Math.abs(j)*.4))
      ctx.stroke()
    }
  }
  for (let i=0;i<35;i++) dot(i*w/33,h+14,26+14*Math.sin(i*1.2),'#061e30')
  if (dive) {
    const x = s.x*w/100,y=h/2,goal=beacon(s.score)*w/100
    dot(goal,y,23,'#ffd260'); dot(goal,y,17,'#126070'); dot(goal,y,7,'#ffeda1')
    ctx.fillStyle='#ff925c'
    ctx.fillRect(x-25,y-9,47,18)
    ctx.fillRect(x-8,y-19,14,9)
    ctx.fillRect(x-33,y-3,10,6)
    ctx.fillRect(x-35,y-9,4,18)
    dot(x-16,y,13,'#ff925c'); dot(x+15,y,13,'#ff925c')
    dot(x-9,y,5,'#ffe3ae')
    dot(x-9,y,3,'#0f5266')
    dot(x+10,y,9,'#fefae1'); dot(x+10,y,6,'#063445')
  } else {
    ctx.textAlign='center'
    ctx.font='bold 18px system-ui'
    const labels = reef ? [1,2,3] : ['Boats','Demand','Cash']
    const values = reef ? [] : [s.boats,2+(s.day+1)%5,s.cash]
    labels.forEach((label,i)=>{
      const x = (i+1)*w/4, y=h*.48, lit = s.board.light & (1<<i)
      dot(x,y,32,reef && lit ? '#ffe086' : '#073d51')
      ctx.fillStyle=reef && lit ? '#042939' : '#f5f1d8'
      ctx.fillText(reef ? (lit?'★':'○') : values[i],x,y+6)
      ctx.fillStyle='#ffffff'
      ctx.fillText(label,x,y+62)
    })
  }
}
const status = meter($('status'))
let last, latency
// Touch to painted frame. This is a software estimate.
const acknowledge = (kind, start) => afterPaint(start, ms => metrics.sample(kind,ms))
let pauseStart
$('pause').addEventListener('pointerdown',e=>{pauseStart=e.timeStamp})
function readout(now) {
  const s = run.view()
  status(now,dive ? 'Pearls · '+s.score : reef ? (s.board.light===7?'All lit!':'Moves · '+run.tick) :
    'Day '+s.day+' · '+run.backlog+' queued')
}
$('actions').addEventListener('pointerdown',e=>{ latency = e.timeStamp })
resize()
const observer = new ResizeObserver(resize)
observer.observe(canvas)
const sceneHost = mountScene(run,{pause:$('pause'),resume:$('resume'),overlay:$('overlay')},{
  release() { input.clear(); hint.cancel(); last=latency=undefined },
  suspend(value) {
    if (value && pauseStart !== undefined) acknowledge('pause',pauseStart)
    pauseStart = undefined
    $('actions').inert = value
    bus.suspend(value).catch(()=>note('Sound unavailable'))
  },
  checkpoint:save,
  renderFrame(now) {
    if (last !== undefined) {
      metrics.sample('frame',Math.max(0,now-last))
      if (quality.sample(now-last)) resize()
    }
    last=now
    const start = performance.now()
    const steps = run.frame(now,tick => {
      input.pollPad(connectedPad(),Array(14).fill('').concat('left','right'))
      const move = input.flush().move
      if (move.length) run.enqueue({tick,seq:0,type:'steer',args:move[0]==='left'?-1:1})
    })
    metrics.sample('sim',performance.now()-start)
    if (dive || steps) paint()
    readout(now)
    if (latency !== undefined && (steps || !dive)) { acknowledge('input',latency); latency=undefined }
  },
  dispose(){ observer.disconnect(); input.dispose(); hint.dispose(); bus.dispose(); store?.close() },
})
readout(performance.now())
window.addEventListener('pagehide',e=>{ sceneHost.pause('hidden'); if (!e.persisted) queue.finally(()=>sceneHost.dispose()) })
window.tidepool = { tick:()=>run.tick, paused:()=>run.paused, view:()=>run.view(), trace:()=>metrics.export() }
watchUpdates(apply=>{
  $('update').hidden = false
  // With no store there is nothing to lose. Otherwise a failed save keeps this page open.
  $('update').onclick = async () => { if (!store || await save()) apply() }
}).catch(()=>note('Offline cache unavailable'))
