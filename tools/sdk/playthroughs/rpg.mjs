// Plays Ember Road by tapping, as a person would: picks a class, plays the whole first story line, sees what it
// changed, makes a weapon, learns a skill, digs at the new seam in the old cellars, rings the bell in the Flooded
// Works, and reloads with and without a network. Then every screen of the later game from a saved state.
export default async function ({ page, context, url, width, shot, layout, assert }) {
  const view = () => page.evaluate(() => window.emberRoad.view())
  const idle = () => page.waitForFunction(() => !window.emberRoad.busy(), undefined, { timeout: 45000 })
  const ready = () => page.waitForFunction(() => window.emberRoad)
  const saved = () => page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved')
  const shown = selector => page.locator(selector + ':visible').count()
  const press = selector => page.locator(selector + ':visible').first().tap()
  const act = what => press(`[data-do=${what}]`)
  const shut = () => press('#goods header .it-close')
  const done = []
  let s, dressed = 0

  // Every control has to be inside the window, unless it is in something that scrolls.
  const inside = async () => {
    await layout()
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.checkVisibility({ visibilityProperty: true }) && !b.closest('#sheet,#page,dialog,.it-rack,.it-rows,.it-grid,.it-tabs') && !b.matches('.fighter')).filter(b => {
      const r = b.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1
    }).map(b => b.textContent)), [], 'controls on screen')
  }
  const picture = async name => { await inside(); await shot(name) }

  // ---- Title and class ----
  // The game rolls its dice from Math.random once, at the start. A fixed number makes this the same game every time.
  await page.addInitScript(() => { Math.random = () => 0.4321 })
  await page.goto(url); await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // The demo before this game had the same id. Its players still have a save, and it must not stop the game.
  const plant = (saveVersion, state) => page.evaluate(async ([saveVersion, state]) => {
    const { storage } = await import('./sdk.js'), manifest = await (await fetch('./game.manifest.json')).json()
    const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 4, every: 12 }), revision = (await slot.load())?.revision ?? 0
    const result = await slot.commit({ gameId: manifest.id, seed: 7, tick: 40, pending: [], backlog: 0, revision: revision + 1, saveVersion, state }, revision)
    slot.close()
    return result
  }, [saveVersion, state])
  assert.equal(await plant(1, { gold: 39, hp: 80 }), 'ok')
  await page.reload(); await ready()
  assert.equal((await view()).phase, 'new', 'the old demo starts fresh')
  await picture('01-title')
  await act('classes'); await picture('02-classes')
  await press('[data-cls=warden]')
  await page.waitForTimeout(600); await picture('03-letter')

  // ---- One step at a time, the way the screen offers it ----
  const pictured = new Set(), once = async name => { if (!pictured.has(name)) { pictured.add(name); await picture(name) } }
  // Watches the first two fights and skips to the result after that, or the test would take as long as the game.
  async function fight() {
    if ((await view()).won > 1 && await shown('[data-do=skip]')) await page.evaluate(() => document.querySelector('[data-do=skip]')?.click())
    await idle()
    const s = await view()
    if (s.phase !== 'battle') return
    if (await shown('[data-do=lesson]')) { await once('10-lesson'); return act('lesson') }
    if (s.fight.report) { await once(s.fight.report.result === 'won' ? '13-won' : '14-lost'); return act('next') }
    const boss = await page.evaluate(() => import('./places.js').then(m => !!m.thingOf(window.emberRoad.view().fight.foe).boss))
    // Small fights after the first one use the Auto button.
    if (!boss && s.won > 0) return act('auto')
    const move = await page.evaluate(() => import('./auto.js').then(m => m.suggest(window.emberRoad.view())))
    if (!move.skill) return act('pass')
    if (move.skill.startsWith('item:')) { await act('items'); await once('12-items') }
    await press(`[data-skill="${move.skill}"]`)
    if (move.target) await page.locator(`.fighter[data-id="${move.target}"] .plate`).tap()
    await once('11-fight')
    const words = await page.locator('.say').textContent()
    assert.match(words, /damage|health|ward|you|:/)
    await act('use')
    // In the middle of a blow the numbers fly out of their boxes, so this one is only a picture.
    if (!pictured.has('15-hit')) { pictured.add('15-hit'); await page.waitForTimeout(200); await shot('15-hit') }
  }
  async function talk() {
    if (await shown('dialog h2')) { const text = await page.locator('dialog').textContent(); if (/is done/.test(text)) await once('16-chapter'); else await once('17-dialog'); return press('dialog button.main') }
    if (await shown('#talk [data-do=take]')) return act('take')
    if (await shown('#talk [data-do=choose]')) { await once('18-choice'); return page.locator('#talk [data-do=choose]:visible').last().tap() }
    if (await shown('#talk [data-do=hush]')) return act('hush')
    if (await shown('#talk')) return press('.answers [data-do=more]')
    return false
  }
  // Spends skill points and puts on anything that is only better.
  async function prepare() {
    if (/\d/.test(await page.locator('#tools [data-sheet=skills]').textContent())) {
      await press('[data-sheet=skills]')
      const learn = page.locator('#sheet [data-do=learn]:enabled')
      while (await learn.count()) await learn.first().tap()
      await act('close')
    }
    await press('[data-sheet=bag]')
    // Everybody puts on what is better in one way and worse in none, read from the comparison on the card.
    for (let turns = 0; turns < 40; turns++) {
      const found = await page.evaluate(() => {
        for (const tab of [null, ...[...document.querySelectorAll('#goods .it-tabs button[data-who]')].map(b => b.dataset.who)]) {
          if (tab) document.querySelector(`#goods .it-tabs [data-who="${tab}"]`).click()
          for (const key of [...document.querySelectorAll('#goods [data-key^="bag "]')].map(b => b.dataset.key)) {
            document.querySelector(`#goods [data-key="${key}"]`).click()
            const card = document.querySelector('#goods .it-card'), main = card.querySelector('.it-btn.it-main')
            if (main?.textContent === 'Wear' && card.textContent.includes('▲') && !card.textContent.includes('▼')) return true
          }
        }
        return false
      })
      if (!found) break
      await press('#goods .it-card .it-main')
    }
    await shut()
  }
  // Plays on until `end` is true: talks, fights, and follows the goal card.
  async function playUntil(end, what) {
    for (let i = 0; i < 700; i++) {
      const s = await view()
      if (end(s) && s.phase === 'map' && !await shown('#talk') && !await shown('dialog h2')) return s
      if (s.phase === 'battle') { await fight(); continue }
      if (await talk() !== false) continue
      if (s.won + s.lost !== dressed) { dressed = s.won + s.lost; await prepare(); continue }
      if (s.party.some(p => p.share < 0.75) && s.bag.items.some(x => x.key === 'bread')) { await press('[data-sheet=bag]'); await eat(); await shut(); continue }
      await act('walkTo')
      await page.waitForFunction(() => { const e = window.emberRoad; return e.screen() === 'battle' || (!e.busy() && (document.querySelector('#talk:not([hidden])') || document.querySelector('dialog[open]'))) }, undefined, { timeout: 25000 }).catch(() => {})
    }
    await shot('stuck')
    s = await view()
    throw Error(`Did not get to: ${what}. At ${s.map} ${s.x},${s.y}, ${s.won} won, ${s.lost} lost, ${JSON.stringify(s.log.paths)}`)
  }
  const eat = async () => { const at = (await view()).bag.items.find(x => x.key === 'bread').id; await press(`#goods [data-key="bag ${at}"]`); await page.locator('#goods .it-card button:visible', { hasText: 'Eat' }).tap() }
  const has = (s, quest, step) => s.log.paths[quest]?.some(e => e.step === step)
  const count = (s, key) => s.bag.items.filter(x => x.key === key).reduce((n, x) => n + x.count, 0)
  // Goes somewhere from the journal, through fights and talk, until the wanted button is there.
  async function goFor(at, button) {
    for (let i = 0; i < 60; i++) {
      if (await shown(button)) return
      if ((await view()).phase === 'battle') { await fight(); continue }
      if (await talk() !== false) { await page.waitForTimeout(50); continue }
      await press('[data-sheet=journal]')
      await page.locator(`#sheet [data-at="${at}"]`).first().tap()
      await page.waitForFunction(() => { const e = window.emberRoad; return e.screen() === 'battle' || (!e.busy() && (document.querySelector('#talk:not([hidden])') || document.querySelector('dialog[open]'))) }, undefined, { timeout: 25000 }).catch(() => {})
    }
    throw Error('Did not get to ' + at)
  }

  await talk(); await talk()
  await picture('04-village')
  await press('#pause'); await act('fast'); await act('close')
  // A tap on the ground walks there, and opening a panel moves nothing.
  const before = await view(), spot = await page.evaluate(() => window.emberRoad.where('crate'))
  if (spot.x > 0) { await page.touchscreen.tap(spot.x, spot.y); await page.waitForTimeout(200); await idle(); assert.notDeepEqual([(await view()).x, (await view()).y], [before.x, before.y]) }
  const steady = await page.evaluate(() => window.emberRoad.where('hesk'))
  await press('[data-sheet=skills]'); await picture('05-skills')
  await page.locator('#sheet [data-do=learn]').first().tap()
  s = await view()
  assert.equal(s.party[0].taken.length, 1, 'learned a skill')
  await act('close')
  assert.deepEqual(await page.evaluate(() => window.emberRoad.where('hesk')), steady, 'the camera stays put')
  done.push('learned ' + s.party[0].taken[0])

  // ---- Line 1, with a weapon made on the way ----
  await playUntil(s => has(s, 'forge', 'free'), 'Corin set free')
  await press('[data-sheet=bag]'); await picture('06-bag'); await shut()
  await goFor('village/maren', '#talk [data-sheet=craft]')
  await press('#talk [data-sheet=craft]'); await picture('07-craft')
  await press('#goods .it-row:not(.it-no)'); await press('#goods .it-card .it-main')
  s = await view()
  assert.equal(s.made, 1, 'made something')
  await shut()
  await prepare()
  await goFor('village/hesk', '#talk [data-do=rest]'); await act('rest')
  assert.equal((await view()).party[0].share, 1)
  done.push('made ' + s.bag.items.at(-1).key)

  s = await playUntil(s => s.log.ended.forge, 'the first hearth lit')
  assert.ok(pictured.has('16-chapter'), 'the end of the line was told in full')
  assert.equal(s.party.length, 2, 'Corin came along')
  done.push(`first hearth lit after ${s.won} wins and ${s.lost} defeats`)
  await page.waitForTimeout(300); await picture('20-hearth-lit')
  await press('[data-sheet=journal]'); await picture('21-journal')
  assert.match(await page.locator('#sheet').textContent(), /New in old places/)
  assert.doesNotMatch(await page.locator('#sheet').textContent(), /\?\?\?/)
  await act('close')

  // ---- The old cellars have something new: an ore seam ----
  const ore = count(await view(), 'ore')
  await press('[data-sheet=journal]'); await page.locator('#sheet [data-at="cellars/seam"]').first().tap()
  for (let i = 0; i < 40 && count(await view(), 'ore') < ore + 4; i++) {
    if ((await view()).phase === 'battle') await fight()
    else if (await talk() === false) { await page.waitForTimeout(400); if (!(await page.evaluate(() => window.emberRoad.busy())) && count(await view(), 'ore') < ore + 4) { await press('[data-sheet=journal]'); const link = page.locator('#sheet [data-at="cellars/seam"]').first(); if (await link.count()) await link.tap(); else { await act('close'); await act('near') } } }
  }
  assert.ok(count(await view(), 'ore') >= ore + 4, 'dug at the new seam')
  done.push('dug at the new seam')
  await shot('22-seam')

  // ---- Down into the Flooded Works ----
  s = await playUntil(s => has(s, 'bell', 'look'), 'the drowned bell')
  assert.equal(s.map, 'works')
  await picture('23-works')
  done.push('reached the Flooded Works')

  // ---- Reload, and reload with no network ----
  await saved(); await page.waitForTimeout(150)
  s = await view()
  await page.reload(); await ready(); await picture('24-continue')
  await context.setOffline(true)
  await page.reload(); await ready(); await act('continue')
  assert.deepEqual(await view(), s, 'the offline copy has the same game')
  await page.waitForTimeout(200); await picture('25-offline')
  await act('walkTo'); await page.waitForTimeout(400)
  assert.notDeepEqual(await view(), s, 'and it goes on')
  await context.setOffline(false)
  await idle(); await page.waitForTimeout(300)
  done.push('offline reload')

  // ---- A big screen: all controls stay on it. A turned phone in the middle of a fight does no harm. ----
  const size = page.viewportSize()
  for (const [w, h, name] of [[1300, 871, 'desktop'], [820, 1180, 'tablet']]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(200)
    if (await shown('#talk')) await page.evaluate(() => document.querySelector('#talk [data-do=hush]')?.click())
    await picture('30-' + name)
  }
  await page.setViewportSize(size)

  // ---- A game under way is hard to lose ----
  await page.reload(); await ready(); await act('continue')
  await page.waitForFunction(() => window.emberRoad.screen() === 'map')
  const kept = await view()
  // A conversation does not follow the player to the title.
  await page.evaluate(() => document.querySelector('#card [data-do=walkTo]')?.click())
  await page.waitForSelector('#talk:not([hidden]),dialog[open]', { timeout: 45000 })
  if (await shown('dialog[open]')) await act('shut')
  await page.locator('#pause').tap(); assert.equal(await shown('#talk'), 0, 'the menu closes the talk')
  await page.locator('#sheet [data-do=title]').tap()
  // Two quick taps where a class button is: the first opens the page, the second must not replace the game.
  await page.evaluate(() => { document.querySelector('#page [data-do=classes]').click(); document.querySelector('#page [data-do=begin]').click(); document.querySelector('#page [data-do=begin]').click() })
  assert.equal((await view()).cls, kept.cls); assert.equal((await view()).xp, kept.xp, 'a double tap keeps the game')
  assert.match(await page.locator('#page [data-do=begin]').first().textContent(), /Tap again to replace/)
  await picture('30-replace')
  await act('title'); await act('continue')
  // A save that fails is said on the map too, and goes away when saving works again.
  await page.evaluate(() => { window.realPut = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = () => { throw new DOMException('Full', 'QuotaExceededError') } })
  const pin = () => page.evaluate(() => { document.querySelector('#tools [data-sheet=bag]').click(); document.querySelector('#goods .it-is-hero .it-cell[data-key]').click(); const put = () => document.querySelector('#goods .it-card .it-main'); if (!put()) document.querySelector('#goods [data-key^="bag "]').click(); put().click(); document.querySelector('#goods header .it-close').click() })
  await pin(); await page.waitForSelector('#save:visible')
  assert.equal(await page.locator('#save').textContent(), 'Could not save')
  await picture('30-not-saved')
  await page.evaluate(() => { IDBObjectStore.prototype.put = window.realPut })
  await pin(); await saved(); assert.equal(await shown('#save'), 0)
  done.push('hard to lose')

  // ---- A whole save that these rules refuse is kept until the player asks to start again ----
  await saved()
  assert.equal(await plant(2, { v: 1, phase: 'map', party: 'none' }), 'ok')
  const raw = () => page.evaluate(async () => {
    const { storage } = await import('./sdk.js'), slot = await storage.openSlot((await (await fetch('./game.manifest.json')).json()).id, 'main')
    const found = { now: (await slot.exportRaw()).state, archived: (await slot.archived())?.state }
    slot.close()
    return found
  })
  await page.reload(); await ready()
  assert.match(await page.locator('#page').textContent(), /cannot be opened/)
  await picture('31-refused')
  assert.equal((await raw()).now.party, 'none', 'nothing is erased by itself')
  await act('renew')
  await page.waitForSelector('[data-do=classes]:visible')
  const after = await raw()
  assert.equal(after.now.phase, 'new'); assert.equal(after.archived.party, 'none', 'the old save is put aside')
  done.push('refused save')
  return { done, pictures: pictured.size, width }
}
