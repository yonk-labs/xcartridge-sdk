// A sound device that is slow to wake (Bluetooth, HDMI) must never freeze a game. This browser's own audio
// process is stopped for four seconds, and the page has to keep running while audioBus().unlock() waits.
import { chromium } from 'playwright-core'
import { execSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
const { outputFiles: [{ text }] } = await build({ entryPoints: [fileURLToPath(new URL('../../sdk/audio/index.ts', import.meta.url))], bundle: true, write: false, format: 'iife', globalName: 'audio' })
const page = `<!doctype html><button>Play</button><script>${text}
const bus = audio.audioBus(); let last = performance.now(); window.gap = 0; window.unlocked = 0
setInterval(() => { const n = performance.now(); gap = Math.max(gap, n - last); last = n }, 10)
document.querySelector('button').onclick = async () => {
  const at = performance.now(); if (location.search) { const x = new XMLHttpRequest(); x.open('GET', 'stick', false); x.send(); last = performance.now() }
  window.context = await bus.unlock(); bus.prepare('beep', c => c.createBuffer(1, 4800, c.sampleRate)); window.played = bus.clip('beep'); window.unlocked = performance.now() - at }
</script>`
let stick = () => {}
const server = createServer((req, res) => {
  if (req.url === '/portal') return void res.writeHead(200, { 'Content-Type': 'text/html' }).end(`<!doctype html><iframe src="http://localhost:${server.address().port}/"></iframe><iframe sandbox="allow-scripts" src="/"></iframe>`)
  if (req.url === '/stick') return void setTimeout(() => { stick(); res.end('ok') }, 300)
  res.writeHead(200, { 'Content-Type': 'text/html' }).end(page)
})
await new Promise(ok => server.listen(0, '127.0.0.1', ok))
const url = `http://127.0.0.1:${server.address().port}/`, cache = join(homedir(), '.cache/ms-playwright')
const executablePath = process.env.CHROMIUM_PATH || [chromium.executablePath(), ...(existsSync(cache) ? readdirSync(cache).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(existsSync)
const children = pid => execSync(`ps -o pid=,args= --ppid ${pid} || true`).toString().trim().split('\n').filter(Boolean).flatMap(l => [l.trim(), ...children(l.trim().split(' ')[0])])
const host = await chromium.launchServer({ executablePath, args: ['--autoplay-policy=document-user-activation-required'] })
let device = 0, bad = 0
try {
  const browser = await chromium.connect(host.wsEndpoint()), first = await browser.newPage()
  await first.goto(url); await first.click('button'); await first.waitForFunction(() => window.unlocked)
  console.log('ready device: unlocked in', Math.round(await first.evaluate(() => unlocked)), 'ms, first sound played', await first.evaluate(() => played), 'sink', await first.evaluate(() => JSON.stringify(context.sinkId?.type ?? context.sinkId)))
  await first.close()
  // Inside another site's page the browser refuses to switch outputs, so the mixer has to open on the speakers at once.
  const portal = await browser.newPage(); await portal.goto(url + 'portal')
  for (const frame of portal.frames().slice(1)) {
    await frame.click('button'); await frame.waitForFunction(() => window.unlocked)
    const got = await frame.evaluate(() => ({ ms: Math.round(unlocked), played, sink: context.sinkId?.type ?? context.sinkId, state: context.state }))
    console.log('embedded:', JSON.stringify(got)); if (got.sink !== '' || !got.played || got.state !== 'running') bad++
  }
  await portal.close()
  device = +(children(host.process().pid).find(l => l.includes('audio.mojom.AudioService'))?.split(' ')[0] ?? 0)
  assert.ok(device, "found this browser's audio process")
  for (const when of ['before the click', 'between two questions']) {
    const p = await (await browser.newContext()).newPage(); await p.goto(url + (when === 'before the click' ? '' : '?hold')); await p.waitForTimeout(200)
    const hold = () => { process.kill(device, 'SIGSTOP'); setTimeout(() => process.kill(device, 'SIGCONT'), 4000) }
    stick = hold; if (when === 'before the click') hold()
    await p.click('button', { noWaitAfter: true }); await p.waitForTimeout(6000)
    const gap = Math.round(await p.evaluate(() => gap)); if (gap > 700) bad++
    const back = await p.waitForFunction(() => window.context?.state === 'running' && typeof context.sinkId !== 'object', undefined, { timeout: 12000 }).then(() => true, () => false); if (!back) bad++
    console.log(`device stuck ${when}: longest freeze ${gap} ms, unlock took ${Math.round(await p.evaluate(() => unlocked))} ms, sound came back ${back}`)
    await p.close()
  }
} finally { if (device) try { process.kill(device, 'SIGCONT') } catch { /* gone */ } await host.close(); server.close() }
if (bad) { console.error('SLOW SOUND FAILED'); process.exitCode = 1 } else console.log('SLOW SOUND PASS')
