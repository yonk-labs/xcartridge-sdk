import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir, homedir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { checkControlLayout } from '../../packages/ui-verify/control-layout.cjs'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const flag = process.argv[2]
const reviewCheck = process.argv.includes('--review-check')
if (reviewCheck && !['--sports-sim','--tactics','--rts','--rts-2d','--rpg'].includes(flag)) throw Error('Choose a starter with replays or checkpoints')
const cityCheck = process.argv.includes('--city-check')
if (cityCheck && !/^--city-(brawler|tactics|fps|tps)$/.test(flag)) throw Error('Use --city-check after --city-brawler, --city-tactics, --city-fps or --city-tps')
const sizes = [[390,844],[844,390]].filter(([w])=>w===Number(process.env.SDK_WIDTH ?? w))
if (!sizes.length) throw Error('SDK_WIDTH must be 390 or 844')
// Use SDK_DPR=1 for a standard-density phone, particularly with software WebGL.
const deviceScaleFactor = Number(process.env.SDK_DPR ?? 2)
if (!(deviceScaleFactor > 0 && Number.isFinite(deviceScaleFactor))) throw Error('SDK_DPR must be positive')
const work = mkdtempSync(join(tmpdir(),'sdk-test-'))
const dir = join(work,'game')
const output = resolve('dist/xcartridge-sdk/browser')
mkdirSync(output,{recursive:true})
const metadata = JSON.parse(execFileSync(process.execPath,['sdk/cli/bin.mjs','new','tidepool-test',dir,...(flag?[flag]:[])]))
const server = createServer((req,res) => {
  const file = req.url.split('?')[0].slice(1) || 'index.html'
  if (!metadata.files.includes(file)) return res.writeHead(file === 'favicon.ico' ? 204 : 404).end()
  res.writeHead(200,{'Content-Type':{'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.glb':'model/gltf-binary','.txt':'text/plain','.svg':'image/svg+xml'}[extname(file)]})
  res.end(readFileSync(join(dir,file)))
})
const cache = join(homedir(),'.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(),
  ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d=>join(cache,d,'chrome-linux64/chrome')) : [])].find(existsSync)
let browser
const errors = []
const reports = []
try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url = 'http://127.0.0.1:'+server.address().port+'/'
  browser = await chromium.launch({executablePath,headless:true,args:['--autoplay-policy=document-user-activation-required',
    // The samples in 3D need a real graphics chip. At 5 frames a second the scripted player loses.
    ...(/^--(city|fps|rts)/.test(flag)?['--enable-gpu','--use-angle=gl-egl','--ignore-gpu-blocklist']:[])]})
  // SDK_WIDTH=844 plays one size only.
  for (const [width,height] of sizes) {
    const context = await browser.newContext({viewport:{width,height},hasTouch:true, isMobile:true,
      deviceScaleFactor,reducedMotion:width===390?'no-preference':'reduce'})
    context.on('page', p=>p.on('pageerror',err=>{ console.error(err.stack ?? err.message); errors.push(String(err)) }))
    // The last touches, printed when a playthrough fails: did the tap arrive, and what did it hit?
    await context.addInitScript(()=>{ window.lastTouches=[]; for(const type of ['pointerdown','pointerup','pointercancel','click','contextmenu','blur']) addEventListener(type,e=>{ window.lastTouches.push([type,Math.round(e.timeStamp),e.target?.id||e.target?.tagName||'']); if(window.lastTouches.length>24)window.lastTouches.shift() },true) })
    // A missing value shows up as text and not as an error: read the page and what is drawn on a canvas.
    await context.exposeFunction('saysOdd',text=>{ console.error('on the screen:',text); errors.push('on the screen: '+text) })
    await context.addInitScript(()=>{ const odd=/.{0,30}(\bundefined\b|\bNaN\b|\[object \w+\]).{0,30}/, told=new Set(), read=(text,near)=>{ const hit=odd.exec(text??''); if(hit&&!near?.closest('script,style')&&!told.has(hit[0])){ told.add(hit[0]); window.saysOdd(hit[0]) } }
      new MutationObserver(list=>{ for(const m of list) for(const n of m.type==='characterData'?[m.target]:m.addedNodes) read(n.textContent,n.nodeType===1?n:n.parentElement) }).observe(document,{subtree:true,childList:true,characterData:true})
      const draw=CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText=function(text,...at){ read(String(text)); return draw.call(this,text,...at) } })
    const page = await context.newPage()
    page.setDefaultTimeout(5000)
    const ready = async () => page.waitForFunction(()=>window.tidepool)
    const tap = async selector => page.locator(selector).tap()
    const state = () => page.evaluate(()=>window.tidepool.view())
    const tick = () => page.evaluate(()=>window.tidepool.tick())
    const layout = async scene => {
      const report = await page.evaluate(checkControlLayout,{selector:'nav a,footer button,#pause',minCount:8})
      assert.ok(report.pass, JSON.stringify(report.violations))
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth || [...document.querySelectorAll('button')].some(b=>b.offsetParent && b.scrollWidth>b.clientWidth+1) ||
        [...document.querySelectorAll('nav a,footer button,#pause')].some(el=>el.offsetHeight<44 || el.offsetWidth<44)),false)
      await page.screenshot({path:join(output,scene+'-'+width+'.png')})
    }
    // A whole save the game cannot use: it asks once, starts again and keeps the old one.
    const refused = async (name='main') => {
      const inSlot = (fn)=>page.evaluate(async ([name,fn])=>{
        const sdk = await import('./sdk.js'), { id } = await (await fetch('./game.manifest.json')).json()
        const slot = await (sdk.openSlot??sdk.storage.openSlot)(id,name)
        try { return await (0,eval)(fn)(slot) } finally { slot.close() }
      },[name,fn.toString()])
      await inSlot(async slot=>{
        for(let i=0;i<20;i++){
          const old = await slot.load()
          if(old && await slot.commit({...old,revision:old.revision+1,state:null},old.revision)==='ok')return
          await new Promise(done=>setTimeout(done,100))
        }
        throw Error('Could not plant a save')
      })
      if(flag==='--puzzle'){
        // The runtime accepts this journal, but the first draw cannot open it.
        page.once('dialog',d=>d.dismiss())
        await page.reload()
        await page.locator('#save:text-is("Session only")').waitFor()
        await tap('#restart')
        await page.waitForTimeout(200)
        assert.equal(await inSlot(async slot=>(await slot.load()).state),null,'declining recovery preserves the old save')
      }
      let asked = 0
      page.on('dialog',d=>{asked++;return d.accept()})
      await page.reload()
      await page.waitForTimeout(400)
      assert.equal(asked,1,'asks before starting again')
      assert.deepEqual(await inSlot(async slot=>[(await slot.load()).state!==null,(await slot.archived()).state]),[true,null])
      await page.reload()
      await page.waitForTimeout(400)
      assert.equal(asked,1,'opens normally afterwards')
    }
    // Full games bring their own playthrough.
    const route = join('tools/sdk/playthroughs',flag?.slice(2)+'.mjs')
    if(flag && existsSync(route)){
      const journey = reviewCheck ? 'review-check' : cityCheck ? 'city-check' : flag.slice(2)
      const { default: play } = await import(new URL('./playthroughs/'+journey+'.mjs',import.meta.url))
      const shot = name=>page.screenshot({path:join(output,flag.slice(2)+'-'+name+'-'+width+'.png')})
      const layout = async ()=>assert.deepEqual(await page.evaluate(()=>{
        const seen = [...document.querySelectorAll('button,summary,select,a[href]')].filter(el=>el.offsetParent && getComputedStyle(el).visibility==='visible')
        const name = el=>(el.id || el.getAttribute('aria-label') || el.textContent).trim().slice(0,40)
        return [...(document.documentElement.scrollWidth>innerWidth?['page scrolls sideways']:[]),
          ...seen.filter(el=>el.offsetHeight<44 || el.offsetWidth<44).map(el=>'under 44px: '+name(el)),
          ...seen.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>'text cut off: '+name(el))]
      }),[])
      reports.push({width,height,...await play({page,context,url,width,height,shot,layout,assert,name:flag.slice(2)}).catch(async e=>{
        console.error('Last touches at '+width+': '+await page.evaluate(()=>JSON.stringify({now:Math.round(performance.now()),focus:document.hasFocus(),touches:window.lastTouches})).catch(String))
        throw e
      })})
      await context.close()
      continue
    }
    if(flag==='--puzzle-levels'){
      const shot = name=>page.screenshot({path:join(output,'puzzle-levels-'+name+'-'+width+'.png'),fullPage:true})
      const view = () => page.evaluate(()=>window.glassGarden.view())
      const status = () => page.locator('#status').textContent()
      const cell = i => tap('[data-cell="'+i+'"]')
      const noScroll = async () => assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth || [...document.querySelectorAll('button')].some(b=>b.offsetParent && b.scrollWidth>b.clientWidth+1) ||
        [...document.querySelectorAll('button')].some(el=>el.offsetParent && !el.classList.contains('hole') && (el.offsetHeight<44 || el.offsetWidth<44))),false)
      await page.goto(url)
      await page.waitForSelector('[data-cell="0"]')
      await page.waitForFunction(()=>navigator.serviceWorker.controller)
      const levels = (await page.evaluate(()=>import('./levels.js').then(m=>m.default)))
      await noScroll()
      await shot('start')
      // Level 1 by keyboard: arrows move inside the bed, Enter picks.
      const goTo = async target => {
        const w = (await view()).play.board.w
        const at = await page.evaluate(()=>Number(document.querySelector('#board [tabindex="0"]').dataset.cell))
        await page.locator('#board [tabindex="0"]').focus()
        const press = async (key,times) => { for(let i=0;i<times;i++) await page.keyboard.press(key) }
        await press(target%w>at%w?'ArrowRight':'ArrowLeft',Math.abs(target%w-at%w))
        await press(target>at?'ArrowDown':'ArrowUp',Math.abs(Math.floor(target/w)-Math.floor(at/w)))
        await page.keyboard.press('Enter')
      }
      for(const [a,b] of levels[0].route){ await goTo(a); await goTo(b) }
      assert.match(await status(),/Order filled/)
      await noScroll()
      await shot('won')
      await tap('#next')
      // Level 2 by touch, with a pause and an offline reload in the middle.
      const [first,...rest] = levels[1].route
      await tap('#hint')
      assert.equal(await page.locator('.hinted').count(),2)
      for(const i of first) await cell(i)
      await tap('#pause')
      assert.equal(await page.locator('#board').evaluate(el=>el.inert),true)
      await shot('paused')
      await page.waitForFunction(()=>document.querySelector('#save').textContent.startsWith('Saved · '))
      await page.waitForTimeout(150)
      const held = await view()
      await context.setOffline(true)
      await page.reload()
      await page.waitForSelector('#resume:visible')
      assert.deepEqual(await view(),held)
      await tap('#resume')
      for(const move of rest) for(const i of move) await cell(i)
      assert.match(await status(),/Order filled/)
      // Retry deals the same bed again.
      await tap('#retry')
      assert.equal((await view()).history.length,0)
      // Every other level plays its stored route through the real screen.
      for(let n=1;n<levels.length;n++){
        await tap('#levels'); await tap('[data-level="'+n+'"]')
        await noScroll()
        if(n===4 || n===7) await shot('level'+(n+1))
        for(const move of levels[n].route) for(const i of move) await cell(i)
        assert.match(await status(),/Order filled/,'level '+(n+1))
      }
      assert.match(await status(),/You win/)
      await tap('#levels')
      await noScroll()
      await shot('map')
      reports.push({width,height,cleared:(await view()).cleared})
      await refused()
      await context.close()
      continue
    }
    if(flag){
      const name=flag.slice(2)
      await page.goto(url)
      await page.waitForSelector('#restart')
      await page.waitForFunction(()=>navigator.serviceWorker.controller&&document.querySelector('#status').textContent)
      const status=()=>page.locator('#status').textContent()
      const cell=i=>tap('[data-cell="'+i+'"]')
      const before=await status()
      const row=i=>tap('[data-row="'+i+'"]')
      if(name==='fighter'){
        if(width===390)await tap('#jab')
        else await page.keyboard.press(await page.evaluate(async()=> {
          const {input}=await import('./sdk.js')
          return input.STANDARD.punch.keys[0]
        }))
        await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Rival 42'))
      }else if(name==='rts-survival'){
        await tap('#guide')
        assert.ok(await page.locator('#miner').isDisabled())
        await tap('#guard')
        assert.match(await page.locator('#advice').textContent(),/Send its guard north/)
        await tap('#north')
        await tap('#guide')
        await page.waitForSelector('#guide:text-is("Continue to raid 2")', { timeout: 15000 })
        assert.match(await status(),/Raid 2.*Hull 6/)
        await tap('#guide')
        await tap('#restart')
        await tap('#guard')
        await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Ore 7'))
        await tap('#south')
      }else if(name==='city-builder'){
        await cell(2)
        assert.match(await status(),/empty land/)
        for(const i of [11,10,13,14])await cell(i)
        await tap('#mill')
        for(const i of [5,8])await cell(i)
        await tap('#home')
        for(const i of [15,16,18,19])await cell(i)
        assert.match(await status(),/District complete/)
      }else if(name==='transport-tycoon'){
        for(let i=0;i<6;i++){
          if(i===2||i===3||i===5){await row(0);await row(1)}
          await tap('#ship')
        }
        assert.match(await status(),/230 · Contract won/)
      }else if(name==='grand-strategy'){
        for(let i=0;i<3;i++){await row(i);await tap('#mission');if(i===1)await tap('#trade');await tap('#mission')}
        assert.equal(await status(),'Compact signed!')
      }else if(name==='routing-puzzle'){
        await cell(0);await tap('#undo')
        assert.equal(await status(),before)
        for(const i of [0,1,5,6,6,6,10,10,10,11,11,15]){
          await tap('#hint')
          assert.equal(await status(),'Rotate track '+(i+1)+' clockwise')
          await cell(i)
        }
        assert.equal(await page.locator('#hint').isDisabled(),true)
        assert.equal(await status(),'Line connected!')
      }else if(name==='investigation'){
        await row(0);await row(1);await tap('#suspects');await row(1)
        assert.match(await status(),/Case closed/)
      }else if(name==='survivor'){
        await page.keyboard.down('ArrowRight')
        await page.waitForFunction(()=>!document.querySelector('#rapid').disabled,undefined,{timeout:12000})
        await page.keyboard.up('ArrowRight')
        await tap('#rapid')
        await page.waitForFunction(()=>document.querySelector('#rapid').disabled)
      }else if(name==='puzzle'){
        await tap('#hint')
        assert.match(await status(),/Try moon/)
        await cell(0);await tap('#undo')
        assert.equal(await status(),before)
        for(const i of [0,4,7])await cell(i)
        assert.equal(await status(),'Unlocked!')
      }else if(name==='match3-combat'){
        await tap('#hint')
        const guide=page.locator('.marked')
        assert.equal(await guide.count(),2)
        await guide.first().tap();await guide.last().tap()
        await page.waitForFunction(()=>!document.querySelector('#status').textContent.includes('Enemy 15'))
      }else throw Error('Unknown test flag '+flag)
      await tap('#pause')
      await page.waitForTimeout(160)
      const outcome=await status()
      assert.notEqual(outcome,before)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth || [...document.querySelectorAll('button')].some(b=>b.offsetParent && b.scrollWidth>b.clientWidth+1)),false)
      await page.screenshot({path:join(output,name+'-'+width+'.png'),fullPage:true})
      await context.setOffline(true)
      await page.reload()
      await page.waitForSelector('#pause:text-is("Resume")')
      assert.equal(await status(),outcome)
      await tap('#pause');await tap('#restart')
      assert.equal(await status(),before)
      reports.push({width,height,outcome})
      await refused()
      await context.close()
      continue
    }
    await page.goto(url)
    await ready()
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.waitForFunction(()=>navigator.serviceWorker.controller)
    await layout('dive')
    await tap('[data-action=right]')
    await page.waitForFunction(()=>window.tidepool.view().x>50)
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(()=>window.tidepool.view().x<50)
    await tap('#pause')
    const x = (await state()).x
    const paused = await tick()
    await page.waitForTimeout(150)
    assert.equal(await tick(),paused)
    await tap('#resume')
    await page.waitForFunction(t=>window.tidepool.tick()>t+2,paused)
    assert.equal((await state()).x,x)
    await page.keyboard.up('ArrowLeft')
    const session = await context.newCDPSession(page)
    const touch = async (type,points) => session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
    const xy = async (action,id) => {
      const box = await page.locator('[data-action='+action+']').boundingBox()
      return {x:box.x+16,y:box.y+20,id}
    }
    const left = await xy('left',1), right = await xy('right',2)
    await touch('touchStart',[left,right])
    await page.waitForTimeout(100)
    await touch('touchCancel',[])
    const after = (await state()).x
    await page.waitForTimeout(110)
    assert.equal((await state()).x,after)
    await tap('#save')
    await page.waitForFunction(()=>document.querySelector('#note').textContent.includes('revision 1'))
    // Exercise the persistent DOM through repeated, real touch transitions.
    for (let i=0; i<30; i++) {
      await tap('#pause')
      const held = await tick()
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
      assert.equal(await tick(),held)
      await tap('#resume')
    }
    const trace = await page.evaluate(()=>window.tidepool.trace())
    assert.ok(trace.pause.total >= 30)
    await context.setOffline(true)
    await page.reload()
    await ready()
    assert.equal((await state()).x,after)
    assert.equal(await page.evaluate(()=>window.tidepool.paused()),'restore')
    await tap('#resume')
    await context.setOffline(false)
    await page.goto(url+'?scene=reef')
    await ready()
    await layout('reef')
    await tap('text=Hint')
    await tap('#pause')
    await tap('#resume')
    await tap('text=Hint')
    await page.waitForFunction(()=>document.querySelector('#note').textContent.startsWith('Try beacon'))
    await tap('#actions button:nth-child(1)')
    await tap('#actions button:nth-child(3)')
    if ((await state()).board.light !== 7) {
      throw Error('Unexpected puzzle solution')
    }
    await tap('text=Undo')
    assert.notEqual((await state()).board.light,7)
    await page.goto(url+'?scene=port')
    await ready()
    await layout('port')
    await tap('#actions button:first-child')
    await page.waitForFunction(()=>window.tidepool.view().boats===2)
    await tap('text=+90 days')
    await page.waitForFunction(()=>window.tidepool.view().day===91)
    const port = await state()
    assert.equal(port.cash,748)
    await page.evaluate(async () => {
      const { openSlot } = await import('./sdk.js')
      const slot = await openSlot('tidepool-test','interruption')
      const save = {gameId:'tidepool-test',revision:1,saveVersion:1,seed:1,tick:0,state:{cash:11}}
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        const req = put.apply(this,args)
        req.onsuccess = ()=>this.transaction.abort()
        return req
      }
      let aborted = false
      try { await slot.commit(save,0,['award']) } catch { aborted = true }
      finally { IDBObjectStore.prototype.put = put }
      if (!aborted || await slot.load() || await slot.commit(save,0,['award']) !== 'ok') throw Error('Abort was not atomic')
      slot.close()
    })
    const other = await context.newPage()
    await other.goto(url+'?scene=port')
    await other.waitForFunction(()=>window.tidepool)
    await tap('#save')
    await page.waitForFunction(()=>document.querySelector('#note').textContent.includes('revision 1'))
    await other.locator('#save').tap()
    await other.waitForFunction(()=>document.querySelector('#note').textContent.includes('Another tab'))
    reports.push({width,height,port,trace})
    await refused('port')
    await context.close()
  }
  // Sound must start on a finger coming up. Playwright's own page calls count as the player allowing sound, so this
  // sends raw touches, asks the page nothing and listens to its console.
  const quiet = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}), heard = []
  await quiet.addInitScript(()=>{
    const Real = window.AudioContext
    window.AudioContext = class extends Real { constructor(...a){ super(...a); console.log('AUDIO made'); this.addEventListener('statechange',()=>console.log('AUDIO '+this.state)) } }
  })
  const listener = await quiet.newPage(), touch = await quiet.newCDPSession(listener)
  listener.on('console',m=>{ if (m.text().startsWith('AUDIO ')) heard.push(m.text().slice(6)) })
  await listener.goto(url)
  await listener.waitForTimeout(1500)
  for (let i=0;i<2;i++) {
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:195,y:20}]})
    await listener.waitForTimeout(60)
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await listener.waitForTimeout(500)
  }
  assert.ok(!heard.length || heard.includes('running'),'sound never started: '+heard)
  await quiet.close()
  if (!flag) {
    // A new build waits while the game is open. The button must switch to it. The worker treats 127.0.0.1 as a
    // development machine, so use another loopback address.
    const live = createServer(server.listeners('request')[0])
    await new Promise(resolve=>live.listen(0,'127.0.0.2',resolve))
    const site = 'http://127.0.0.2:'+live.address().port+'/', stamp = () => execFileSync(process.execPath,['sdk/cli/bin.mjs','stamp',dir])
    const visit = await browser.newContext(), tab = await visit.newPage()
    const build = () => tab.evaluate(()=>document.querySelector('meta[name=build]').content)
    stamp()
    await tab.goto(site)
    await tab.waitForFunction(()=>navigator.serviceWorker.controller)
    const first = await build()
    writeFileSync(join(dir,'game.js'),readFileSync(join(dir,'game.js'),'utf8')+'\n// next')
    stamp()
    await tab.reload()
    await tab.waitForFunction(()=>!document.querySelector('#update').hidden)
    assert.equal(await build(),first,'a reload alone stays on the old build')
    // A save that fails must keep the page open. The next try, with storage back, switches.
    const click = () => tab.evaluate(()=>document.querySelector('#update').click())
    await tab.evaluate(()=>{ window.put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = () => { throw Error('full') } })
    await click()
    await tab.waitForFunction(()=>/Save failed/.test(document.querySelector('#note').textContent))
    await tab.waitForTimeout(400)
    assert.equal(await tab.evaluate(()=>!!window.put),true,'the page did not reload')
    await tab.evaluate(()=>{ IDBObjectStore.prototype.put = window.put })
    await click()
    await tab.waitForFunction(old=>document.querySelector('meta[name=build]')?.content!==old,first)
    await visit.close()
    live.closeAllConnections()
    live.close()
  }
  assert.deepEqual(errors,[])
  const report = {heard:[...new Set(heard)],build:metadata.build,physical:false,deviceScaleFactor,engine:browser.version(),playableBytes:metadata.playableBytes,reports,errors}
  const filename = flag ? flag.slice(2) + (reviewCheck ? '-review' : cityCheck ? '-check' : '-smoke') + '.json' : 'smoke.json'
  writeFileSync(join(output,filename),JSON.stringify(report,null,2))
  console.log(JSON.stringify(report))
} finally {
  await browser?.close()
  server.close()
  rmSync(work,{recursive:true,force:true})
}
