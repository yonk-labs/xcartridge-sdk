// Plays Stone Pass by tapping, as a person would: the first battle to a win, camp, a promotion, the second battle,
// reloads with and without a network, and the last battle from a saved state.
export default async function ({ page, context, url, shot, layout, assert }) {
  const view = () => page.evaluate(() => window.stonePass.view())
  const idle = () => page.waitForFunction(() => !window.stonePass.busy(), undefined, { timeout: 20000 })
  const tile = async c => { await page.locator(`[data-cell="${c}"]`).tap() }
  const press = async what => { await page.locator(`[data-do=${what}]:visible`).first().tap() }
  // Two quick clicks on one spot, as a double click makes.
  const twice = async what => { const button = page.locator(`[data-do=${what}]:visible`).first(); await button.scrollIntoViewIfNeeded(); const r = await button.boundingBox(); for (let i = 0; i < 2; i++) { await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(80) } }
  const ready = () => page.waitForFunction(() => window.stonePass)
  const saved = () => page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved')
  const said = () => page.locator('.say').textContent()
  const foes = s => s.b.units.filter(u => u.side === 'foe' && u.hp > 0)
  const heroes = s => s.b.units.filter(u => u.side === 'hero' && u.hp > 0 && u.actions !== undefined)
  const steps = (b, a, c) => Math.abs(a % b.w - c % b.w) + Math.abs(Math.floor(a / b.w) - Math.floor(c / b.w))
  // What the screen shows on each tile: the same words a screen reader gets.
  const labels = () => page.evaluate(() => [...document.querySelectorAll('#cells button')].map(x => x.getAttribute('aria-label')))
  const done = []

  // ---- Title and difficulty ----
  await page.goto(url)
  await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)

  // The sample before this one used the same game id. Its players still have this save, and it must not stop the game.
  const plant = (saveVersion, state) => page.evaluate(async ([saveVersion, state]) => {
    const { storage } = await import('./sdk.js'), manifest = await (await fetch('./game.manifest.json')).json()
    const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 4, every: 12 }), revision = (await slot.load())?.revision ?? 0
    const result = await slot.commit({ gameId: manifest.id, seed: 7, tick: 40, pending: [], backlog: 0, revision: revision + 1, saveVersion, state }, revision)
    slot.close()
    return result
  }, [saveVersion, state])
  assert.equal(await plant(1, { grid: { width: 6, height: 5 }, units: [], turn: 'player', round: 3, result: null }), 'ok')
  await page.reload(); await ready()
  assert.equal((await view()).phase, 'new', 'the old sample starts fresh')
  await layout(); await shot('01-title')
  await press('levels')
  await layout(); await shot('02-levels')
  await page.locator('[data-level=normal]').tap()
  await page.waitForFunction(() => window.stonePass.screen() === 'battle')
  await page.waitForTimeout(150)
  await layout(); await shot('03-first-battle')
  const box = await page.locator('#board').boundingBox()

  // ---- Teaching battle: preview, a wrong tap, move, undo, attack ----
  let s = await view()
  const archer = heroes(s).find(u => u.id === 'archer')
  await tile(archer.cell)
  assert.match(await said(), /Blue tiles/)
  await shot('04-picked')
  const blue = (await labels()).flatMap((text, c) => text.includes('can move here') ? [c] : [])
  assert.ok(blue.length > 5)
  const goal = blue.sort((a, b) => steps(s.b, a, foes(s)[1].cell) - steps(s.b, b, foes(s)[1].cell))[0]
  await tile(goal)
  assert.match(await said(), /hit/)
  await layout(); await shot('05-move-preview')
  assert.deepEqual((await view()).b.units, s.b.units, 'looking costs nothing')
  await press('cancel')
  assert.deepEqual((await view()).b.units, s.b.units, 'cancel costs nothing')
  await tile(goal); await page.waitForTimeout(300); await tile(goal); await idle()
  assert.equal(heroes(await view()).find(u => u.id === 'archer').cell, goal)
  await press('undo'); await idle()
  assert.deepEqual((await view()).b.units, s.b.units, 'undo puts it all back')
  done.push('preview', 'undo')

  // Plays one hero the way a careful beginner would: shoot if possible, else step closer and shoot.
  let usedSkill = '', shoved = false, attacks = 0, pictured = false, shielded = false
  const hint = async text => {
    const at = (await labels()).map((x, c) => ({ c, chance: Number(/(\d+)% to hit/.exec(x)?.[1] ?? 0), aim: x.includes('can aim here') }))
    return text === 'aim' ? at.filter(x => x.aim) : at.filter(x => x.chance).sort((a, b) => b.chance - a.chance)
  }
  const strike = async () => {
    const best = (await hint())[0]
    if (!best) return false
    await tile(best.c)
    assert.match(await said(), /% to hit, \d+ damage/)
    if (!pictured) { pictured = true; await layout(); await shot('06-attack-preview') }
    await press('confirm')
    if (attacks++ === 0) { await page.waitForTimeout(230); await shot('07-attack') }
    await idle()
    return true
  }
  const turn = async () => {
    for (const { id } of heroes(await view())) {
      for (let i = 0; i < 3; i++) {
        s = await view()
        const u = heroes(s).find(x => x.id === id)
        if (s.b.result || !u?.actions) break
        await tile(u.cell)
        if (!u.attacked) {
          // A skill first when it is ready and has something to hit.
          const shove = page.locator('[data-skill=shove]:visible:enabled')
          if (await shove.count()) {
            await shove.tap()
            const aim = await hint('aim')
            if (aim.length) { await tile(aim[0].c); if (!shoved) { shoved = true; usedSkill = 'shove'; await layout(); await shot('08-skill') } await press('confirm'); await idle(); continue }
            await press('cancel')
          }
          if (await strike()) continue
        }
        const watch = page.locator('[data-skill=watch]:visible:enabled')
        if (u.attacked && await watch.count()) { await watch.tap(); await press('confirm'); await idle(); usedSkill ||= 'watch'; continue }
        if (u.attacked) { await page.locator('[data-skill=brace]:visible').tap(); if (await page.locator('[data-do=confirm]:visible').count()) { await press('confirm'); await idle() } break }
        const field = foes(s).sort((a, b) => steps(s.b, a.cell, u.cell) - steps(s.b, b.cell, u.cell))[0]
        const words = await labels(), open = words.flatMap((x, c) => x.includes('can move here') ? [c] : [])
        // A tile with a shield says from whom it protects.
        const shield = words.findIndex(x => /can move here.*\d0% cover/.test(x))
        if (shield >= 0 && !shielded) { await tile(shield); assert.match(await said(), /Cover from/); await shot('10-shield'); await press('cancel'); shielded = true }
        const to = open.sort((a, b) => steps(s.b, a, field.cell) - steps(s.b, b, field.cell))[0]
        if (to === undefined || (u.id !== 'guard' && steps(s.b, to, field.cell) >= steps(s.b, u.cell, field.cell))) break
        await tile(to); await press('confirm'); await idle()
      }
    }
    if ((await view()).b.result) return
    await press('end')
    if (await page.locator('.foot button', { hasText: 'End anyway' }).count()) { await page.waitForTimeout(520); await press('end') }
  }
  await turn()
  await page.waitForTimeout(700); await shot('09-foes-move')
  await idle()
  // The view never moves on its own.
  assert.deepEqual(await page.locator('#board').boundingBox(), box, 'the board stays put')
  await press('foes'); await layout(); await shot('10-foes-reach'); await press('foes')

  // Reload in the middle of the battle: the same battle, down to the dice.
  await saved()
  const middle = await view()
  await page.reload(); await ready()
  await layout(); await shot('11-title-continue')
  await press('continue')
  assert.deepEqual(await view(), middle, 'a reload changes nothing')
  await page.locator('#pause').tap()
  await page.waitForSelector('#resume:visible')
  await layout(); await shot('12-menu')
  await page.locator('#resume').tap()
  done.push('reload')

  for (let i = 0; i < 13 && !(await view()).b.result; i++) { await turn(); await idle() }
  assert.equal((await view()).b.result, 'won', 'the teaching battle is won')
  assert.ok(usedSkill, 'a skill was used'); assert.ok(shielded, 'a tile showed its cover')
  await page.waitForTimeout(100); await shot('13-won')
  await press('next')
  await layout(); await shot('14-report')
  await press('next')
  done.push('won battle 1 in round ' + middle.b.round + '+', usedSkill)

  // ---- Camp: a promotion, the shop, the next battle ----
  assert.equal(await page.evaluate(() => window.stonePass.screen()), 'camp')
  await layout(); await shot('15-camp')
  await page.locator('[data-do=promote]').first().tap()
  await layout(); await shot('16-promote')
  await page.locator('[data-do=perk]').first().tap()
  s = await view()
  assert.equal(s.heroes.filter(h => h.rank === 1).length, 1)
  await page.locator('[data-do=about]').first().tap(); await layout(); await shot('17-skills'); await press('close')
  await page.locator('.go .main').scrollIntoViewIfNeeded()
  await page.locator('.shop').scrollIntoViewIfNeeded(); await shot('18-shop')
  const meal = page.locator('[data-item=meal]:enabled')
  if (await meal.count()) { await meal.tap(); assert.equal((await view()).buff.meal, true) }
  await press('deploy')
  s = await view()
  assert.equal(s.b.map, 'supply-cart')
  await page.waitForTimeout(150); await layout(); await shot('19-second-battle')
  await tile(foes(s)[0].cell); await layout(); await shot('20-foe-info')
  await saved()

  // ---- No network ----
  await context.setOffline(true)
  await page.reload(); await ready(); await press('continue')
  assert.deepEqual(await view(), s, 'the offline copy has the same battle')
  await tile(heroes(s)[0].cell)
  assert.ok((await labels()).some(x => x.includes('can move here')))
  await context.setOffline(false)
  done.push('offline reload')

  // ---- Later screens from a saved state: the rules make it, the page only loads it. ----
  const load = async (stage, way, more = {}) => {
    await page.evaluate(async ([stage, way, more]) => {
      const { campaign } = await import('./rules.js'), { storage, runtime } = await import('./sdk.js'), { CLASSES } = await import('./data.js')
      const manifest = await (await fetch('./game.manifest.json')).json()
      const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 4, every: 12 }), old = await slot.load()
      const game = runtime.createRuntime(manifest, campaign, 7), state = campaign.init(7)
      campaign.step(state, [{ type: 'begin', args: { level: 'normal' } }])
      Object.assign(state, { phase: 'camp', b: null, stage, way, supplies: 6, medals: 9, heroes: Object.keys(CLASSES).slice(0, stage > 2 ? 8 : 5).map((id, i) => ({ id, xp: 140, rank: 1, perks: [CLASSES[id].perks[0][i % 2]], hurt: i === 1 ? 6 : 0, dead: false, kills: i, battles: 3 })) })
      state.squad = state.heroes.slice(0, stage > 3 ? 5 : 4).map(h => h.id)
      Object.assign(state, more)
      campaign.decode(state)
      await slot.commit({ ...game.snapshot(old.revision + 1), state }, old.revision)
      slot.close()
    }, [stage, way, more])
    await page.reload(); await ready(); await press('continue')
  }
  await load(2, null)
  await layout(); await shot('21-crossroads')
  assert.ok(await page.locator('.go .main').isDisabled())
  await page.locator('[data-do=way]').first().tap()
  await press('deploy'); await page.waitForTimeout(150); await layout(); await shot('22-wolf-wood')

  await load(7, null)
  await press('deploy'); await page.waitForTimeout(150)
  s = await view()
  assert.ok(s.b.units.some(u => u.kind === 'warlord'))
  await layout(); await shot('23-boss')
  await tile(s.b.units.find(u => u.kind === 'warlord').cell); await layout(); await shot('24-boss-info')
  await turn(); await idle(); await turn(); await page.waitForTimeout(1200); await shot('25-boss-turn'); await idle()
  await layout(); await shot('26-boss-round-3')
  assert.ok((await view()).b.round >= 3)

  // Keys only: next hero, a skill, cancel, end the turn.
  await page.keyboard.press('n')
  assert.equal(await page.locator('.card.ours').count(), 1)
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter')
  await page.keyboard.press('x'); await page.keyboard.press('t'); await page.waitForTimeout(520); await page.keyboard.press('t'); await idle()
  assert.ok((await view()).b.round >= 4 || (await view()).b.result)

  // A turn or a resize in the middle of the foes' turn must not freeze anything.
  if (!(await view()).b.result) {
    const size = page.viewportSize()
    await page.keyboard.press('t'); await page.waitForTimeout(520); await page.keyboard.press('t')
    await page.setViewportSize({ width: size.height, height: size.width })
    await idle(); await page.waitForTimeout(100); await layout()
    await page.setViewportSize(size); await page.waitForTimeout(100)
  }
  if (!(await view()).b.result) {
    await page.locator('#pause').tap(); await twice('retreat'); assert.equal((await view()).phase, 'battle', 'a double click does not answer the question'); assert.ok(!(await view()).b.result); await layout(); await page.waitForTimeout(520); await press('retreat')
    await idle()
  }
  await press('next'); await layout(); await shot('27-defeat')
  done.push('old save', 'boss', 'keys', 'resize', 'retreat')

  // The last report and the ending.
  await load(8, null, { phase: 'report', report: { won: true, map: 'warlord', rounds: 9, fell: [], supplies: 5, medals: 3, clean: true, quick: true, joined: null, last: true, heroes: [{ id: 'captain', xp: 50, kills: 2, hurt: 3, dead: false }] } })
  await press('next'); await layout(); await shot('29-ending')
  assert.equal((await view()).phase, 'over')
  done.push('ending')

  // A whole save that these rules refuse is kept until the player asks to start again.
  await saved()
  assert.equal(await plant(2, { v: 1, phase: 'camp', heroes: 'none' }), 'ok')
  const raw = () => page.evaluate(async () => {
    const { storage } = await import('./sdk.js'), slot = await storage.openSlot((await (await fetch('./game.manifest.json')).json()).id, 'main')
    const found = { now: (await slot.exportRaw()).state, archived: (await slot.archived())?.state }
    slot.close()
    return found
  })
  await page.reload(); await ready()
  assert.match(await page.locator('#page').textContent(), /cannot be opened/)
  await layout(); await shot('28-refused')
  assert.equal((await raw()).now.heroes, 'none', 'nothing is erased by itself')
  await press('renew')
  await page.waitForSelector('[data-do=levels]:visible')
  const after = await raw()
  assert.equal(after.now.phase, 'new'); assert.equal(after.archived.heroes, 'none', 'the old save is archived')
  done.push('refused save')
  return { done }
}
