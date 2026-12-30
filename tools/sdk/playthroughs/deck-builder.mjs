// Plays Storm Deck by tapping, as a person would: the first sea up to its boss, with a reload in the middle of a fight,
// an offline reload, every kind of stop, the last boss from a saved state, and the layout at desk sizes.
export default async function ({ page, context, url, width, height, shot, layout, assert }) {
  const view = () => page.evaluate(() => window.stormDeck.view())
  const screen = () => page.evaluate(() => window.stormDeck.screen())
  const ready = () => page.waitForFunction(() => window.stormDeck)
  const idle = () => page.waitForFunction(() => !window.stormDeck.busy())
  const press = async what => { await page.locator(`[data-do="${what}"]:visible`).first().tap() }
  const saved = async () => { await idle(); assert.equal(await page.locator('#save').textContent(), 'Saved') }
  // Nothing that can be used may be off the screen, and nothing in play may need a scroll.
  const onScreen = async name => {
    // A lunging foe is wider for a moment. Loops such as the waves never end, so only one-off moves count.
    await page.waitForFunction(() => document.getAnimations().every(a => a.effect.getTiming().iterations === Infinity || a.playState !== 'running'))
    await layout()
    assert.deepEqual(await page.evaluate(() => {
      const root = document.querySelector('dialog[open]') ? [] : [...document.querySelectorAll('button,input')]
      return root.filter(el => el.offsetParent && !el.closest('.chips')).flatMap(el => {
        const r = el.getBoundingClientRect()
        return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 ? [(el.getAttribute('aria-label') ?? el.textContent).slice(0, 40)] : []
      })
    }), [], 'off screen: ' + name)
    // Card text is never cut.
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.card .face')].filter(el => el.offsetParent && el.scrollHeight > el.clientHeight + 2).map(el => el.textContent.slice(0, 40))), [], 'cut card: ' + name)
  }
  const plant = (saveVersion, state) => page.evaluate(async ([saveVersion, state]) => {
    const { storage } = await import('./sdk.js'), manifest = await (await fetch('./game.manifest.json')).json()
    const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 4, every: 12 }), revision = (await slot.load())?.revision ?? 0
    const result = await slot.commit({ gameId: manifest.id, seed: 7, tick: 40, pending: [], backlog: 0, revision: revision + 1, saveVersion, state }, revision)
    slot.close()
    return result
  }, [saveVersion, state])
  const done = []

  // ---- Title. The sample before this one used the same game id, and its save must not stop the game. ----
  await page.goto(url)
  await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  assert.equal(await plant(1, { pack: ['Gust', 'Brace'], seed: 103, hp: 36, turn: 0, room: 0, enemy: 14 }), 'ok')
  await page.reload(); await ready()
  assert.equal((await view()).phase, 'new', 'the old sample starts fresh')
  await onScreen('title'); await shot('01-title')
  await press('levels')
  await onScreen('levels'); await shot('02-levels')
  await page.locator('[data-level="1"]').tap()
  assert.equal(await screen(), 'levels', 'a locked level stays locked')
  await page.locator('#seed').fill('12')
  await page.locator('[data-level="0"]').tap()
  assert.equal((await view()).seed, 12)
  await onScreen('map'); await shot('03-map')
  // Looking at a far stop only tells about it.
  await page.locator('.stop.boss').tap()
  assert.match(await page.locator('.bar p').textContent(), /Bone Warship/)
  assert.equal((await view()).row, -1)
  await page.locator('.stop.can').first().tap(); await press('sail')
  await page.waitForTimeout(350)
  assert.equal(await screen(), 'fight')
  await onScreen('fight'); await shot('04-first-fight')
  assert.match(await page.locator('#say').textContent(), /1 of 3/)

  // One foe, one tap. The card does what it says.
  let s = await view(), hp = s.f.foes[0].hp
  const promised = Number(/Deal (\d+)/.exec(await page.locator('#hand .attack:not(.off)').first().textContent())[1])
  await page.locator('#hand .attack:not(.off)').first().tap()
  await page.waitForTimeout(130); await shot('05-hit')
  s = await view()
  assert.equal(s.f.foes[0].hp, hp - promised)
  assert.match(await page.locator('#say').textContent(), /2 of 3/)
  // Hold a card to read it. That plays nothing.
  const card = await page.locator('#hand .card').first().boundingBox()
  await page.mouse.move(card.x + 30, card.y + 50); await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up()
  await page.waitForSelector('dialog[open] .closeup'); await shot('06-read'); await press('close')
  assert.deepEqual((await view()).f, s.f, 'reading costs nothing')
  // Words, foes and piles can be looked at.
  await page.locator('.chip').first().tap(); assert.match(await page.locator('#pick').textContent(), /Stops damage/); await press('close')
  await page.locator('.foe:not(.gone)').first().tap(); assert.match(await page.locator('#pick').textContent(), /Next/); await shot('07-foe'); await press('close')
  await page.locator('[data-pile=draw]').tap(); await layout(); await shot('08-draw-pile'); await press('close')
  // A drag up plays a card too.
  const drag = await page.locator('#hand .card:not(.off)').first().boundingBox(), scene = await page.locator('#scene').boundingBox(), before = (await view()).stats.cards
  await page.mouse.move(drag.x + 30, drag.y + 40); await page.mouse.down(); await page.mouse.move(drag.x + 40, drag.y - 20, { steps: 3 }); await page.mouse.move(scene.x + scene.width / 2, scene.y + scene.height / 2, { steps: 4 })
  await shot('09-drag'); await page.mouse.up()
  assert.equal((await view()).stats.cards, before + 1, 'the drag played one card')
  assert.equal(await page.locator('.dragged').count(), 0)
  done.push('tap, hold, drag')

  // Ending early asks once, then ends.
  if (await page.locator('#hand .card:not(.off):not(.hazard)').count()) {
    const { turn } = (await view()).f
    await press('end')
    assert.match(await page.locator('#say').textContent(), /can still play/)
    assert.equal((await view()).f.turn, turn)
    await shot('10-nudge')
    await page.waitForTimeout(520)
  }
  const promise = async () => Number(/lose (\d+) hull/.exec(await page.locator('#foot .end').textContent())?.[1] ?? 0)
  const costs = await promise(), { hull } = await view()
  await press('end'); await page.waitForTimeout(120); await shot('11-foes-turn')
  assert.equal((await view()).hull, hull - costs, 'the turn cost what the button said')

  // Reload in the middle of the fight: the same fight, down to the order of the draw pile.
  await saved()
  const middle = await view()
  await page.reload(); await ready(); await onScreen('continue'); await shot('12-continue')
  await press('continue')
  assert.deepEqual(await view(), middle, 'a reload changes nothing')
  await page.locator('#pause').tap(); await page.waitForSelector('#resume:visible'); await layout(); await shot('13-menu')
  await page.locator('#resume').tap()
  await context.setOffline(true)
  await page.reload(); await ready(); await press('continue')
  assert.deepEqual(await view(), middle, 'the offline copy has the same fight')
  await context.setOffline(false)
  done.push('reload', 'offline reload')

  // ---- A careful beginner: guard when it hurts, hit otherwise. Picks by the numbers on the screen, taps like a person. ----
  const choose = () => page.evaluate(async () => {
    const F = await import('./fight.js'), s = window.stormDeck.view(), now = F.forecast(s).lost, foes = F.living(s.f)
    let best = null
    for (const id of s.f.piles.hand) if (!F.blockedBy(s, id)) for (const to of F.needsFoe(F.cardById(s, id)) ? foes.map(x => x.key) : [undefined]) {
      const card = F.spec(F.cardById(s, id)), p = F.preview(s, id, to), hit = Object.values(p.foes).reduce((n, x) => n + x.lost + Math.max(0, x.guard) * 0.3 + (x.sinks ? 9 : 0), 0)
      const extra = card.do.reduce((n, op) => n + (op.powder ?? 0) * 2.5 + (op.charge ?? 0) * 3 + (op.draw ?? 0) * 4 + (op.barbs ?? 0) * 3 + (op.fury ?? 0) * 5 + (op.power ? 9 : 0) + (op.crack ?? 0) * 4, 0)
      const score = (hit + Math.min(p.guard, now) * 2 + extra - p.hull) / Math.max(0.6, F.costOf(s, F.cardById(s, id)))
      if (score > (best?.score ?? 0.5)) best = { score, id, to, aim: F.needsFoe(F.cardById(s, id)) && foes.length > 1 }
    }
    return best
  })
  const fight = async () => {
    assert.ok(await page.locator('.foe .body').evaluateAll(all => all.every(el => getComputedStyle(el).opacity === '1')), 'every foe can be seen')
    for (let i = 0; i < 200 && (await view()).phase === 'fight'; i++) {
      await idle()
      const next = await choose()
      if (!next) { await press('end'); if (await page.locator('.end.sure').count()) { await page.waitForTimeout(520); await press('end') } }
      else {
        await page.locator(`#hand [data-id="${next.id}"]`).tap()
        if (next.aim) {
          await page.locator(`.foe[data-foe="${next.to}"]`).tap()
        }
      }
      if (i % 9 === 0 && await screen() === 'fight') { await idle(); await onScreen('in a fight') }
    }
    await idle()
  }
  const seen = new Set(), kinds = new Set()
  const stop = async () => {
    const at = await screen()
    if (!seen.has(at)) { await onScreen(at); await shot('stop-' + at) }
    seen.add(at)
    s = await view()
    if (at === 'fight') { const { kind } = s.f; await fight(); kinds.add(kind); return }
    if (at === 'map') {
      // Wants to see everything once, and a hard fight only in good shape.
      const open = await page.locator('.stop.can').evaluateAll(all => all.map(el => el.className.split(' ')[1])), rank = t => t === 'hard' ? (s.hull > s.max * 0.75 ? 1 : 9) : seen.has(t) ? 3 : 0
      const i = open.map((t, i) => i).sort((a, b) => rank(open[a]) - rank(open[b]))[0]
      // With one way on it is picked already, and a tap on a picked stop sails.
      const go = page.locator('.stop.can').nth(i)
      if (!/ look/.test(await go.getAttribute('class'))) await go.tap()
      await press('sail')
    } else if (at === 'reward') {
      if (await page.locator('.relicpick').count()) return page.locator('.relicpick').first().tap()
      await page.locator('.cards .card').first().tap(); await onScreen('reward'); await page.locator('[data-do=take].main').tap()
    } else if (at === 'chest') await page.locator('.relicpick').first().tap()
    else if (at === 'camp') {
      if (s.hull < s.max * 0.7) return press('repair')
      await press('pick'); await page.locator('dialog [data-do=picked]').first().tap(); await press('sure')
    } else if (at === 'port') {
      const buy = page.locator('.cards .card:not(.off)').first()
      if (await buy.count()) { await buy.tap(); await onScreen('port'); await page.locator('[data-do=buy].main').tap() }
      await press('leave')
    } else if (at === 'event') {
      if (await page.locator('[data-do=leave]').count()) return press('leave')
      await page.locator('.choice:not(.off)').last().tap()
      if (await page.locator('dialog[open]').count()) { await page.locator('dialog [data-do=picked]').first().tap(); await press('sure') }
    }
  }
  for (let i = 0; i < 60 && (await view()).phase !== 'over' && (await view()).sea === 0; i++) await stop()
  s = await view()
  assert.ok(kinds.has('boss'), 'the first boss was fought')
  assert.equal(s.sea, 1, 'the first sea is won by taps')
  await shot('15-second-sea')
  done.push(`sea 1 won in ${s.stats.turns} turns with ${s.relics.length} relics`, [...seen].join(' '))

  // ---- Later screens from a saved state: the rules make it, the page only loads it. ----
  const load = async (what, args = {}) => {
    await idle()
    await page.evaluate(async ([what, args]) => {
      const { voyage } = await import('./rules.js'), F = await import('./fight.js'), { storage, runtime } = await import('./sdk.js')
      const manifest = await (await fetch('./game.manifest.json')).json(), slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 4, every: 12 }), old = await slot.load()
      const game = runtime.createRuntime(manifest, voyage, 7), s = voyage.init(7)
      voyage.step(s, [{ type: 'begin', args: { level: 0, seed: 7 } }])
      const at = (sea, row) => Object.assign(s, { sea, row, lane: s.map[row].findIndex(Boolean) })
      if (what === 'foes') { at(args.sea, 7); s.phase = 'fight'; if (args.hull) s.hull = args.hull; F.startFight(s, args.ids, 'boss', runtime.makeRng(3)); for (const x of s.f.foes) if (args.hp) x.hp = args.hp }
      if (what === 'full') {
        at(0, 3); s.phase = 'fight'; s.relics = ['drum', 'map', 'coral']
        F.startFight(s, ['gulls', 'gulls', 'gulls'], 'fight', runtime.makeRng(3))
        for (const card of ['wheel', 'dice', 'hands', 'orb', 'anchor']) { const id = 'c' + s.nextId++; s.deck.push({ id, card, up: true }); s.f.piles.hand.push(id) }
        Object.assign(s.f, { powder: 3, charge: 4, guard: 7 })
      }
      if (what === 'port') { at(1, 2); s.phase = 'port'; s.coins = 90; s.offer = { cards: ['dice', 'eye', 'harp', 'tidal', 'wheel', 'hands'].map((card, i) => ({ card, up: i > 3, price: 40 + i * 15, sold: i === 1 })), relics: [{ id: 'bottle', price: 140, sold: false }, { id: 'lamp', price: 60, sold: false }], removed: false } }
      if (what === 'reward') { at(1, 3); s.phase = 'reward'; s.relics = ['sextant', 'feather']; s.offer = { kind: 'hard', coins: 33, cards: ['dice', 'anchor', 'harp', 'wheel'].map(card => ({ card, up: false })), relics: [], won: 'feather' } }
      if (what === 'relics') { at(1, 7); s.phase = 'reward'; s.offer = { kind: 'boss', coins: 63, cards: ['cat', 'bell', 'tidal'].map(card => ({ card, up: false })), relics: ['bottle', 'lamp', 'figurehead'], won: null } }
      if (what === 'event') { at(2, 1); s.phase = 'event'; s.offer = { event: args.id, result: null } }
      if (what === 'camp') { at(1, 6); s.phase = 'camp'; s.hull = 40; s.offer = null }
      if (what === 'chest') { at(2, 4); s.phase = 'chest'; s.offer = { relics: ['bottle', 'lamp'] } }
      voyage.decode(s)
      await slot.commit({ ...game.snapshot(old.revision + 1), state: s }, old.revision)
      slot.close()
    }, [what, args])
    await page.reload(); await ready(); await press('continue'); await page.waitForTimeout(300)
  }
  const scenes = [['full'], ['port'], ['reward'], ['relics'], ['chest'], ['event', { id: 'teachers' }], ['event', { id: 'wreck' }], ['foes', { sea: 1, ids: ['siren', 'jelly'] }], ['foes', { sea: 0, ids: ['warship'] }], ['foes', { sea: 2, ids: ['arm', 'kraken', 'arm'] }]]
  for (const [what, args = {}] of scenes) {
    const name = what + (args.id ?? args.ids?.at(args.ids.length > 2 ? 1 : 0) ?? '')
    await load(what, args)
    await onScreen(name); await shot('scene-' + name)
    // The upright phone run also checks a tablet and two desks.
    if (width === 390) for (const [w, h] of [[768, 1024], [1300, 871], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(60)
      await onScreen(`${name} at ${w}x${h}`); await shot(`size${w}-${name}`)
    }
    await page.setViewportSize({ width, height })
  }
  if (width === 390) for (const [w, h] of [[768, 1024], [1300, 871], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h })
    await page.locator('#pause').tap(); await press('title'); await onScreen('title'); await shot(`size${w}-title`)
    await press('levels'); await onScreen('levels'); await shot(`size${w}-levels`)
    await press('title'); await press('continue')
    await page.setViewportSize({ width, height })
  }
  done.push('sizes')

  // A camp upgrade and a purchase, from the first tap to the changed deck.
  await load('camp')
  await onScreen('camp'); await press('pick'); await layout(); await shot('camp-pick')
  await page.locator('dialog [data-do=picked]').first().tap(); await layout(); await shot('camp-upgrade'); await press('sure')
  s = await view()
  assert.equal(s.deck.filter(c => c.up).length, 1); assert.equal(s.phase, 'map'); assert.equal(s.hull, 40)
  await load('port')
  await page.locator('.cards .card:not(.off)').first().tap(); await onScreen('port, card picked'); await shot('port-pick'); await page.locator('[data-do=buy].main').tap()
  s = await view()
  assert.equal(s.coins, 50); assert.equal(s.deck.at(-1).card, 'dice')
  await saved(); await page.reload(); await ready(); await press('continue')
  assert.deepEqual(await view(), s, 'a reload changes no shelf'); await press('leave')
  assert.equal((await view()).phase, 'map')
  // With several foes a card waits for its target, and shows what each would lose.
  await load('full')
  const foes = (await view()).f.foes, cut = page.locator('#hand .attack:not(.off)').first()
  await cut.tap(); await onScreen('aim'); await shot('14-aim')
  assert.match(await page.locator('#say').textContent(), /tap a foe/); assert.match(await page.locator('.foe .health').nth(1).textContent(), / to /)
  await page.locator('.foe').nth(1).tap()
  s = await view()
  assert.ok(s.f.foes[1].hp < foes[1].hp); assert.equal(s.f.foes[0].hp, foes[0].hp, 'only the foe that was tapped is hit')
  done.push('upgrade', 'buy', 'aim')

  await load('foes', { sea: 2, ids: ['arm', 'kraken', 'arm'] })
  // Keys: pick, aim, play, end.
  s = await view()
  const slotOf = await page.locator('#hand .attack:not(.off)').first().getAttribute('data-slot')
  await page.keyboard.press(slotOf); await page.keyboard.press('ArrowRight'); await shot('16-keys')
  assert.equal(await page.locator('.foe.aim').count(), 1)
  await page.keyboard.press('Enter')
  assert.equal((await view()).stats.cards, 1)
  await page.keyboard.press('t'); await page.waitForTimeout(520); await page.keyboard.press('t')
  assert.equal((await view()).f.turn, 2)
  done.push('keys')

  // Sunk by the last boss, then the last boss sunk.
  await load('foes', { sea: 2, ids: ['arm', 'kraken', 'arm'], hull: 1 })
  assert.match(await page.locator('#foot .end').textContent(), /would sink/)
  await press('end'); if (await page.locator('.end.sure').count()) { await page.waitForTimeout(520); await press('end') }
  await page.waitForTimeout(100); await idle(); await page.waitForFunction(() => window.stormDeck.screen() === 'over')
  await onScreen('lost'); await shot('17-lost')
  assert.match(await page.locator('#page').textContent(), /sank you/)
  await load('foes', { sea: 2, ids: ['arm', 'kraken', 'arm'], hp: 1 })
  await page.locator('#hand .attack:not(.off)').first().tap(); await page.locator('.foe.kraken').tap()
  await page.waitForTimeout(120); await shot('18-last-blow')
  await page.waitForFunction(() => window.stormDeck.screen() === 'over')
  await onScreen('won'); await shot('19-won')
  assert.match(await page.locator('#page').textContent(), /Rough water is open now/)
  await press('levels'); await page.locator('[data-level="1"]').tap()
  assert.equal((await view()).level, 1, 'the next level is open')
  done.push('lost', 'won', 'next level')

  // A whole save that these rules refuse is kept until the player asks to start again.
  await saved()
  assert.equal(await plant(2, { v: 2, phase: 'map', deck: 'none' }), 'ok')
  const raw = () => page.evaluate(async () => {
    const { storage } = await import('./sdk.js'), slot = await storage.openSlot((await (await fetch('./game.manifest.json')).json()).id, 'main')
    const found = { now: (await slot.exportRaw()).state, archived: (await slot.archived())?.state }
    slot.close()
    return found
  })
  await page.reload(); await ready()
  assert.match(await page.locator('#page').textContent(), /cannot be opened/)
  await onScreen('refused'); await shot('20-refused')
  assert.equal((await raw()).now.deck, 'none', 'nothing is erased by itself')
  await press('renew')
  await page.waitForSelector('[data-do=levels]:visible')
  const after = await raw()
  assert.equal(after.now.phase, 'new'); assert.equal(after.archived.deck, 'none', 'the old save is archived')
  done.push('refused save')
  return { done }
}
