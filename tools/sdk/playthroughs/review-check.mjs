// Run with node tools/sdk/browser.mjs --sports-sim --review-check (also rpg, tactics, rts, rts-2d).
import { readFileSync } from 'node:fs'
export default async function check({ name, page, context, url, assert, shot }) {
  page.setDefaultTimeout(25000)
  const tap = selector => page.locator(selector + ':visible').first().tap()
  const press = action => tap('[data-do=' + action + ']')
  const inside = text => page.locator('#replays').getByRole('button', { name: text, exact: true }).tap()
  const report = {}
  await page.goto(url)
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  if (name !== 'rpg') {
    await tap('[data-replays]')
    await inside('Record this session')
    if (name === 'sports-sim') {
      await tap('[data-act=new]')
      await tap('[data-act=do][data-arg*="club"]')
      await tap('[data-act=quick]')
    } else if (name === 'tactics') {
      await press('levels')
      await tap('[data-level=normal]')
      await tap('#pause')
      await press('retreat')
      await page.waitForTimeout(550)
      await press('retreat')
      await press('next')
    } else {
      await press('setup')
      await press('begin')
      await page.waitForFunction(() => window.supplyLine?.view().battle?.tick > 2)
      await tap('#menu-open')
      await press('yield')
      await press('yield')
    }
    await tap('[data-replays]')
    const checked = async () => {
      await page.waitForFunction(() => !document.querySelector('#replays [role=status]').textContent.includes('Checking'))
      assert.match(await page.locator('#replays [role=status]').textContent(), /Verified/)
      return page.locator('#replays b').first().innerText()
    }
    report.final = await checked()
    await shot('review')
    const [download] = await Promise.all([page.waitForEvent('download'), inside('Export replay')])
    const file = JSON.parse(readFileSync(await download.path(), 'utf8'))
    assert.equal(report.final, 'Tick ' + file.recordings[0].to)
    const upload = data => page.locator('#replays input[type=file]').setInputFiles({
      name: 'game.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
    })
    await upload({ ...file, build: 'wrong' })
    await page.locator('#replays [role=status]').filter({ hasText: 'different game build' }).waitFor()
    await upload(file)
    assert.equal(await checked(), report.final)
    await inside('Play timeline')
    await page.waitForFunction(last => document.querySelector('#replays b').textContent !== last, report.final, { timeout: 2000 })
    await inside('Stop and clear recording')
    assert.equal(await page.evaluate(() => 'xcartridgeReport' in window), false)
    if (name !== 'sports-sim') return report
  } else {
    await press('classes')
    await tap('[data-cls=warden]')
    await page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved')
  }
  // Simulate two completed writes while an older view is open.
  async function write(tab) {
    return tab.evaluate(async () => {
      const { storage } = await import('./sdk.js')
      const { id } = await (await fetch('./game.manifest.json')).json()
      const slot = await storage.openSlot(id, 'main', indexedDB, { keep: 4, every: 1 })
      try {
        const current = await slot.load()
        if (!current) throw Error('Expected a save')
        const next = { ...current, savedAt: Date.now(), revision: current.revision + 1 }
        if (await slot.commit(next, current.revision) !== 'ok') throw Error('Write failed')
        return next.revision
      } finally { slot.close() }
    })
  }
  await write(page)
  await write(page)
  const picker = async () => {
    await page.reload()
    await tap('[data-act=checkpoints],[data-do=checkpoints]')
    await page.locator('#checkpoints button').filter({ hasText: 'Save ' }).first().tap()
    assert.match(await page.locator('#checkpoints').innerText(),/archived save/)
  }
  await picker()
  const tab = await context.newPage()
  await tab.goto(url)
  const changed = await write(tab)
  await tab.close()
  await page.getByRole('button', { name: 'Restore save' }).tap()
  await page.locator('#checkpoints [role=status]').filter({ hasText: 'changed' }).waitFor()
  await picker()
  await shot('checkpoint')
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Restore save' }).tap()])
  const [current, archive] = await page.evaluate(async () => {
    const { storage } = await import('./sdk.js')
    const { id } = await (await fetch('./game.manifest.json')).json()
    const slot = await storage.openSlot(id)
    try { return [(await slot.load()).revision, (await slot.archived()).revision] } finally { slot.close() }
  })
  assert.deepEqual([current, archive], [changed + 1, changed])
  return { ...report, current, archive }
}
