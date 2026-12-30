import {debug,input,runtime,storage,ui} from './sdk.js'
export const $=selector=>document.querySelector(selector)
export const manifest=await (await fetch('./game.manifest.json')).json()
export function board(size,action){
  return ui.tileButtons($('#stage'),size,size,i=>action('cell',i)).cells
}
export function canvas(width,height){
  const el=document.createElement('canvas')
  el.width=width;el.height=height
  $('#stage').append(el)
  return el.getContext('2d')
}
// The rules as the runtime runs them. debug.replayReport needs the same ones.
export const rulesOf=game=>({
  init:game.init,decode:s=>s,encode:s=>s,project:s=>s,
  step(s,commands,dt){
    if(commands[0]?.type==='restart')return game.init(103)
    return game.update(s,commands[0],dt)
  }
})
export async function play(game){
  const fixed=manifest.scheduler==='fixed'
  document.title=$('h1').textContent=game.title
  $('#label').textContent=game.genre
  // The player's keys, pad buttons and touch choices. The tip names them, so it follows a change.
  const buttons=game.bindings
  input.touchStyle(buttons);void buttons.learnKeyboard()
  function tip(){
    const device=input.connectedPad()?'pad':matchMedia('(pointer:coarse)').matches?'touch':'keys'
    $('#goal').textContent=game.goal+(game.tip&&device!=='touch'?' '+buttons.text(game.tip,device):'')
  }
  tip();buttons.onChange(tip);addEventListener('gamepadconnected',tip)
  let slot,old,damaged=false,revision=0,blocked=false
  try{
    slot=await storage.openSlot(manifest.id,'main',indexedDB,{keep:2,every:10})
    ;({snapshot:old,damaged}=await storage.loadOrRepair(slot,s=>!!runtime.createRuntime(manifest,rulesOf(game),103,s)))
    revision=old?.revision??0
    $('#save').textContent=damaged?(old?'Save was damaged · went back to an older one':'Save was damaged · started again'):'Saved · '+revision
  }catch{
    slot=null
    $('#save').textContent='Session only'
  }
  let gameLoop
  // A whole save that this version cannot use, for example after you change what a game keeps.
  async function renew(){
    gameLoop=runtime.createRuntime(manifest,rulesOf(game),103)
    try{
      if(!confirm('This save cannot be opened. Start again? The old one is kept.'))throw Error('Kept')
      revision=await storage.startOver(slot,gameLoop, revision)
      $('#save').textContent='Saved · '+revision
    }catch{slot=null;$('#save').textContent='Session only'}
  }
  try{gameLoop=runtime.createRuntime(manifest,rulesOf(game),103,old??undefined)}
  catch(error){if(!old)throw error;await renew()}
  // Null unless the page was opened with ?log or ?debug.
  const recorder=debug.createRecorder({id:manifest.id,build:manifest.version})
  let writing=false,dirty=false
  async function save(){
    if(!slot||blocked)return
    dirty=true
    if(writing)return
    writing=true
    try{
      while(dirty){
        dirty=false
        const result=await slot.commit(gameLoop.snapshot(revision+1),revision)
        if(result!=='ok'){
          blocked=true
          pause()
          $('#save').textContent='Stale tab · reload'
          return
        }
        $('#save').textContent='Saved · '+(++revision)
      }
    }catch(error){recorder?.error(error);$('#save').textContent='Could not save'}
    finally{writing=false}
  }
  let controls
  function draw(){
    const state=gameLoop.view()
    const message=game.draw(state)
    if($('#status').textContent!==message)$('#status').textContent=message
    $('#stage').inert=!!gameLoop.paused
    $('nav').inert=!!gameLoop.paused
    $('#restart').disabled=!!gameLoop.paused
    $('#pause').textContent=gameLoop.paused?'Resume':'Pause'
  }
  function pause(){
    if(gameLoop.paused)return
    controls?.clear();gameLoop.pause();draw();save()
  }
  $('#pause').onclick=()=>{
    if(blocked)return
    if(!gameLoop.paused)return pause()
    gameLoop.resume();draw()
  }
  function act(type,args){
    if(gameLoop.paused)return
    gameLoop.enqueue({type,args,tick:gameLoop.tick+1,seq:0})
    gameLoop.step();draw();save()
  }
  $('#restart').onclick=()=>{controls?.clear();act('restart')}
  for(const [name,label] of Object.entries(game.buttons)){
    const button=document.createElement('button')
    button.id=name;button.textContent=label
    if(game.hold && (!Array.isArray(game.hold)||game.hold.includes(name))){
      button.dataset.action=name
    }else button.onclick=()=>act(name)
    $('nav').append(button)
  }
  // A game with held buttons reads keys and pad every frame. Its own name for an action is what gets saved.
  const as=name=>game.commands?.[name]??name
  if(game.controls)controls=input.bindInput($('nav'),game.controls,buttons.keys,()=>!gameLoop.paused&&!$('dialog[open]'))
  // In the other games a key or pad button presses the button on screen with the same name.
  input.listen(buttons,{
    go(name,event){
      const button=$('#'+as(name))
      if(event?.repeat||$('dialog[open]')||!button||controls&&name!=='pause')return false
      button.click()
    },
    // The stick steers a running game, so it only walks the buttons when there is one to choose.
    menu:()=>!controls||gameLoop.paused?$('main'):$('nav button:not([data-action]):enabled')?$('nav'):$('#stage')
  })
  $('#controls').onclick=()=>{if(!blocked){pause();void input.openControls(buttons)}}
  addEventListener('blur',pause)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  game.setup?.(act)
  // The shell accepts any state, so an old shape first shows up here.
  try{draw()}catch(error){if(!old)throw error;await renew();draw()}
  if(recorder){recorder.attach(gameLoop);debug.recorderPanel(recorder)}
  let lastSave=0
  function frame(now){
    controls?.pollPad(input.connectedPad(),buttons.pad)
    if(!gameLoop.paused&&!game.finished(gameLoop.view())){
      const steps=gameLoop.frame(now,tick=>{
        const {move,button}=controls?.flush()??{move:[]}
        gameLoop.enqueue({tick,seq:0,type:'frame',args:(button?[...move,button]:move).filter(a=>a!=='pause').map(as)})
      })
      if(steps){
        draw()
        if(now-lastSave>=2000||game.finished(gameLoop.view())){lastSave=now;save()}
      }
    }
    requestAnimationFrame(frame)
  }
  if(fixed)requestAnimationFrame(frame)
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{$('#save').textContent='Offline cache unavailable'})
}

// Static controls preserve keyboard focus while results change.
export function list(n,act){
  const stage=$('#stage')
  stage.className='list'
  return ui.choiceList(stage,n,i=>act('row',i)).render
}
