// Plays Supply Line by tapping, as a person would: a base, research, orders while paused, a wall, a box round the army, a reload in the
// middle, and then the whole war against the Easy commander until its command post falls. The long waits run at high speed.
import { readFileSync } from 'node:fs'
export default async function ({ page, url, width, height = width === 390 ? 844 : 390, shot, layout, assert }) {
  const view = () => page.evaluate(() => supplyLine.view().battle), done = []
  const tap = what => page.locator(what + ':visible').first().tap(), press = (what, more = '') => tap(`[data-do=${what}]${more}`)
  const until = (test, arg, timeout = 60000) => page.waitForFunction(test, arg, { timeout }), rush = n => page.evaluate(n => supplyLine.rush(n), n)
  const panel = async () => (await page.locator('#panel').textContent()).replace(/\s+/g, ' ')
  // Everything that can be pressed is on the screen, large enough and not covered.
  const reachable = async size => assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#bar button,#tools button')].filter(b => b.offsetParent).flatMap(b => {
    const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    return r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth ? ['off screen: ' + b.textContent] : hit !== b && !b.contains(hit) ? ['covered: ' + b.textContent] : []
  })), [], size)
  /** Moves the view near a square and taps the square, never twice in one place of the screen: that would be a double tap. */
  let side = 1
  const tapSquare = async (x, y) => { side = -side; const [px, py] = await page.evaluate(([x, y, side]) => { supplyLine.look(x + side * 1.5, y); return new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok(supplyLine.spot(x, y))))) }, [x, y, side]); await page.touchscreen.tap(px, py) }
  /** A free place for a building near home, as a player would see it. The refinery goes on oil by itself. */
  const place = kind => page.evaluate(async kind => {
    const { rts } = await import('./sdk.js'), b = supplyLine.view().battle, land = supplyLine.land(), { w, h } = rts.HOUSES[kind], home = b.houses.find(h => h.side === 0 && h.kind === 'command'); if (!home) return null; let best = null, least = Infinity
    for (let y = 1; y < land.height - h; y++) for (let x = 1; x < land.width - w; x++) { const d = Math.hypot(x + w / 2 - home.x - 3, y + h / 2 - home.y - 4); if (d < least && !rts.unfit(b, land, 0, kind, x, y)) { const g = rts.groundwork(b, land, kind, x, y); if (d + g.ore * 0.1 + g.time * 0.1 < least) { least = d + g.ore * 0.1 + g.time * 0.1; best = [x + w / 2, y + h / 2] } } }
    return best
  }, kind)
  /** Open ground near a spot, with no building or squad on it. */
  const openGround = (x, y) => page.evaluate(([x, y]) => { const b = supplyLine.view().battle, land = supplyLine.land(); let best = null, least = 1e9; land.ground.forEach((g, k) => { const i = k % land.width + 0.5, j = Math.floor(k / land.width) + 0.5, d = Math.hypot(i - x, j - y); if (g !== 1 || d < 3 || d > least || !b.sides[0].seen[k] || b.houses.some(h => i > h.x - 2 && i < h.x + h.w + 2 && j > h.y - 4 && j < h.y + h.h + 2) || b.squads.some(q => Math.hypot(q.x - i, q.y - j) < 2.5)) return; least = d; best = [i, j] }); return best }, [x, y])
  const has = async (kind, n = 1) => (await view()).houses.filter(h => h.side === 0 && h.kind === kind).length >= n
  async function build(kind, at) {
    at ??= await place(kind); if (!at) return false
    await press('sheet', '[data-sheet=build]'); const b = page.locator(`[data-do=plan][data-kind=${kind}]`); await b.scrollIntoViewIfNeeded(); if (await b.isDisabled()) { await press('sheet', '[data-sheet=""]'); return false }
    // Centre the preview on the requested site, then confirm it through the same touch controls.
    await page.evaluate(([x, y]) => supplyLine.look(x, y), at)
    const n = (await view()).houses.filter(h => h.side === 0 && h.kind === kind).length; await b.tap()
    if (kind !== 'refinery') await tapSquare(...at)
    const ok = page.locator('[data-do=place]:visible'); if (await ok.count() && await ok.isEnabled()) await ok.tap()
    if (await page.locator('[data-do=unplan]:visible').count()) {
      const reason = await panel()
      await press('unplan')
      if (kind === 'barracks' && !n) console.warn('Barracks preview', at, reason)
      return false
    }
    try {
      await until(([k, before]) => supplyLine.view().battle.houses.filter(h => !h.side && h.kind === k).length > before, [kind, n], 3000)
    } catch (error) { if (error.name !== 'TimeoutError') throw error }
    return has(kind, n + 1)
  }
  const ready = (kind, n = 1, timeout = 60000) => until(([kind, n]) => supplyLine.view().battle.houses.filter(h => h.side === 0 && h.kind === kind && h.done >= 1).length >= n, [kind, n], timeout)
  const afford = goods => until(goods => { const me = supplyLine.view().battle.sides[0]; return Object.entries(goods).every(([k, n]) => me[k] >= n) }, goods)

  // ---- Title and the choice ----
  await page.route('**/beginner.js', r => r.fulfill({ contentType: 'text/javascript', body: readFileSync(new URL('./rts-head.mjs', import.meta.url), 'utf8') }))
  const replay = new URL(url)
  replay.searchParams.set('seed', '5')
  await page.goto(replay.href); await page.waitForFunction(() => window.supplyLine); await until(() => navigator.serviceWorker.controller)
  await layout(); await shot('01-title'); await press('setup'); await layout(); await shot('02-setup')
  await press('map', '[data-map="0"]'); await press('level', '[data-level=easy]'); await press('begin'); await until(() => !supplyLine.loading() && supplyLine.view().battle)
  await page.waitForTimeout(700); await layout(); await reachable('start'); await shot('03-start')
  assert.match(await panel(), /Press Build and put up a power plant/); done.push('start')

  // ---- The bar at the top with the numbers of a long war, also on the smallest phone ----
  // Once in the font of this machine, and once in a wide one, as a phone without a narrow font shows it.
  for (const w of width === 390 ? [360, 390] : [width]) for (const wide of [false, true]) {
    await page.setViewportSize({ width: w, height }); await page.evaluate(on => document.documentElement.style.setProperty('--narrow', on ? '"DejaVu Sans",Verdana,sans-serif' : ''), wide); await page.waitForTimeout(150)
    assert.deepEqual(await page.evaluate(async () => { const { goods } = await import('./screens.js'), b = structuredClone(supplyLine.view().battle), me = b.sides[0]; me.wood = 9999; me.ore = 88888; me.fuel = 9999; const box = document.querySelector('#goods'), was = box.innerHTML; box.innerHTML = goods(b).replace(/>(\d+\/\d+)</g, '>120/140<')
      const bad = [...document.querySelectorAll('#bar button')].filter(e => e.offsetParent).filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth).map(e => e.id); if (box.scrollWidth > box.clientWidth + 1) bad.push('goods'); box.innerHTML = was; return bad }), [], `the bar at ${w} wide${wide ? ', in a wide font' : ''}`)
    if (wide && w < 400) await shot('03-wide-font')
  }
  await page.evaluate(() => document.documentElement.style.removeProperty('--narrow'))

  // ---- Everything with keys alone: Tab walks the buttons, N picks idle engineers ----
  const onKey = () => page.evaluate(() => document.activeElement?.closest('button')?.dataset.do ?? '')
  await page.keyboard.press('KeyB'); await page.waitForTimeout(120); assert.equal(await onKey(), 'plan', 'the first building has the focus'); await page.keyboard.press('Tab'); assert.ok(await page.locator('#sheet').isVisible() && await onKey(), 'Tab stays among the buttons')
  const shut = async what => { await page.keyboard.press('Escape'); await page.waitForTimeout(80); assert.deepEqual(await page.evaluate(() => [document.querySelector('#paused').hidden, !document.querySelector('#sheet').offsetParent, !document.querySelector('[data-do=place]')]), [true, true, true], `Escape closes ${what} and not the game`) }
  await shut('the list'); await page.keyboard.press('KeyB'); await page.waitForTimeout(120); await page.keyboard.press('Enter'); await page.waitForTimeout(150)
  await shut('the plan'); const free = await place('power'); let tabs = 0; await page.keyboard.press('KeyB'); await page.waitForTimeout(120); while (await page.evaluate(() => document.activeElement?.dataset.kind) !== 'power' && tabs++ < 30) await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await page.waitForTimeout(120)
  await page.evaluate(([x, y]) => supplyLine.look(x, y), free); for (const way of ['ArrowRight', 'ArrowLeft']) { await page.keyboard.down(way); await page.waitForTimeout(60); await page.keyboard.up(way) }
  tabs = 0; while (await onKey() !== 'place' && tabs++ < 30) await page.keyboard.press('Tab'); assert.equal(await onKey(), 'place', 'the outline came along, and Tab gets to Build here')
  await page.keyboard.press('Enter'); await page.waitForTimeout(150); assert.ok(await has('power'), 'a power plant, by keys alone'); done.push('keys')

  // ---- The first base, by taps ----
  await press('sheet', '[data-sheet=build]'); await page.waitForTimeout(100); await layout(); await shot('04-build'); assert.ok(await page.locator('[data-do=plan][data-kind=barracks]').isDisabled(), 'barracks wait for power')
  assert.match(await page.locator('#sheet').textContent(), /Needs a power plant/); await press('sheet', '[data-sheet=""]')
  // On a slow machine the button is still there when the building is already placed. A late press does nothing.
  const late = await page.evaluate(() => { const errors = [], on = e => errors.push(e.message), b = document.createElement('button'); addEventListener('error', on); b.dataset.do = 'place'; document.querySelector('#panel').append(b); b.click(); b.remove(); removeEventListener('error', on); return errors }); assert.deepEqual(late, [], 'a late press on Build here')
  await shot('05-power'); await rush(8); await ready('power'); await afford({ wood: 140 }); assert.ok(await build('barracks'), 'barracks'); await ready('barracks'); done.push('base')

  // ---- Training, orders while paused, a box ----
  await rush(1); const hut = (await view()).houses.find(h => h.side === 0 && h.kind === 'barracks'); for (let i = 0; i < 5; i++) { await tapSquare(hut.x + hut.w / 2, hut.y + hut.h / 2); await page.waitForTimeout(250); if (/Barracks/.test(await panel())) break /* engineers who walk past are picked first */ }
  assert.match(await panel(), /Barracks/); await shot('06-barracks')
  await rush(8); await afford({ wood: 90 }); await press('train', '[data-kind=rifles]'); await until(() => supplyLine.view().battle.squads.filter(q => q.side === 0 && q.kind === 'rifles').length > 1); await rush(1)
  await page.locator('#pause').tap(); const still = (await view()).tick, squad = (await view()).squads.find(q => q.side === 0 && q.kind === 'rifles')
  await tapSquare(squad.x, squad.y); await page.waitForTimeout(250); assert.match(await panel(), /Rifles/); const spare = await openGround(squad.x, squad.y); await tapSquare(...spare); await page.waitForTimeout(150)
  let now = await view(); assert.equal(now.tick, still, 'time stands still'); assert.equal(now.squads.find(q => q.id === squad.id).order.do, 'charge', `the order was taken while paused, at ${spare}: ${await panel()} ${JSON.stringify(now.squads.filter(q => q.side === 0).map(q => [q.kind, q.x, q.y, q.order.do]))}`); await shot('07-paused'); done.push('paused orders')
  // Holding a finger still and then dragging draws a box round everybody.
  // Keep both squads still while projecting the rectangle. A moving squad can leave the box during the long press.
  await press('drop')
  const all = now.squads.filter(q => q.side === 0 && q.kind === 'rifles')
  const mid = [0, 1].map(i => all.reduce((n, q) => n + [q.x, q.y][i], 0) / all.length)
  const [cx, cy] = await page.evaluate(([x, y]) => { supplyLine.look(x, y); supplyLine.zoom(100); return new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok(supplyLine.spot(x, y))))) }, mid)
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  const low = await page.locator('#dock').evaluate(el => el.getBoundingClientRect().top - 8)
  await touch('touchStart', 12, 70); await page.waitForTimeout(450); await touch('touchMove', cx, cy); await touch('touchMove', width - 12, low)
  await page.waitForTimeout(80); await shot('08-box'); await touch('touchEnd')
  await until(() => /[23] squads/.test(document.querySelector('#panel').textContent), null, 3000)
  assert.match(await panel(), /2 squads|3 squads/, 'the box picked them'); await press('drop'); await page.locator('#pause').tap(); done.push('box')

  // ---- A reload in the middle ----
  await page.locator('#menu-open').tap(); await page.waitForTimeout(400); await layout(); await shot('09-menu'); const before = await view(); await page.reload(); await page.waitForFunction(() => window.supplyLine)
  await press('continue'); await until(() => !supplyLine.loading()); now = await view(); assert.ok(now.tick >= before.tick && now.tick < before.tick + 60, 'goes on where it was'); assert.equal(now.houses.length, before.houses.length); await page.waitForTimeout(500); await shot('10-again'); done.push('reload')

  // ---- The war ----
  // The same head as the balance check, and every order by taps. Easy is beaten four times in five, so a lost war gets one rematch on the same land.
  let seen = false, studied = false
  // What was asked for and what came of it, for a war that gets stuck.
  const tally = {}, note = (what, ok, why = '') => { const t = tally[what] ??= { asked: 0, done: 0 }; t.asked++; if (ok) t.done++; else t.why = why }
  const arrived = async (o, was) => { const v = await view(), a = o.args, mine = v.squads.filter(q => q.side === 0); return o.type === 'build' ? v.houses.some(h => h.side === 0 && h.kind === a.kind && !was.houses.some(w => w.id === h.id)) : o.type === 'train' ? v.sides[0].count.made > was.sides[0].count.made || (v.houses.find(h => h.id === a.id)?.queue.length ?? 0) > (was.houses.find(h => h.id === a.id)?.queue.length ?? 0) : o.type === 'charge' ? mine.some(q => q.order.do === 'charge' || q.order.do === 'attack') : o.type === 'study' ? !!v.sides[0].study : o.type === 'gather' || o.type === 'help' ? mine.find(q => q.id === a.ids[0])?.order.do === (o.type === 'help' ? 'build' : 'gather') : true }
  async function war() {
    await rush(1); await page.evaluate(async () => { const { rts } = await import('./sdk.js'), { beginner } = await import('./beginner.js'); window.hidden = new Set(); window.head = beginner(rts, hidden) }); const start = Date.now()
    while ((now = await view()).won === null) {
      assert.ok(Date.now() - start < 420000, `the war takes too long: minute ${(now.tick / 1200).toFixed(1)}, ${JSON.stringify(now.sides[0].count)} ${JSON.stringify(tally)}`)
      // Play at normal speed during a gesture. Accelerate only the wait between decisions.
      const o = await page.evaluate(() => {
        const command = head(supplyLine.view().battle, supplyLine.land())
        supplyLine.rush(command ? 1 : 8)
        return command
      }), a = o?.args, W = now.sides[0].seen.length && await page.evaluate(() => supplyLine.land().width)
      // Something may have died or been finished between the thought and the finger. A person shrugs and goes on.
      let late = ''
      try { if (o) await hands[o.type](a, W); else await page.waitForTimeout(120) } catch (e) { if (e.name !== 'TimeoutError') throw e; late = 'no button: ' + (e.message.match(/locator\('(.*?)'\)/)?.[1] ?? e.message.split('\n')[0]) }
      if (o) { await page.waitForTimeout(70); const ok = await arrived(o, now); if (!ok && o.type === 'gather') await page.evaluate(k => { hidden.add(k) }, a.at); note(o.type + ' ' + (a.kind ?? ''), ok, `${late} | ${(await panel()).replace(/\s+/g, ' ').slice(0, 90)} | ${JSON.stringify(a).slice(0, 90)}`) }
    }
    return now.won
  }
  const quick = what => page.locator(what + ':visible').first().tap({ timeout: 1400 }), who = async id => { const q = (await view()).squads.find(q => q.id === id); if (q) await tapSquare(q.x, q.y); return !!q }
  const hands = {
    gather: async ({ ids, at }, W) => { if (await who(ids[0])) { await tapSquare(at % W + 0.5, Math.floor(at / W) + 0.5); await quick('[data-do=drop]') } },
    help: async ({ ids, id }) => { const h = now.houses.find(h => h.id === id); if (await who(ids[0])) { await tapSquare(h.x + h.w / 2, h.y + h.h / 2); await quick('[data-do=drop]') } },
    train: async ({ id, kind }) => { const h = now.houses.find(h => h.id === id); await tapSquare(h.x + h.w / 2, h.y + h.h / 2); await page.waitForTimeout(60); await quick(`[data-do=train][data-kind=${kind}]:enabled`) },
    build: async ({ kind, x, y }) => { await build(kind, [x + rtsSize[kind].w / 2, y + rtsSize[kind].h / 2]) },
    study: async ({ tech }) => { await quick('[data-do=sheet][data-sheet=study]'); await page.waitForTimeout(60); if (!studied) { studied = true; await layout(); await shot('11-research') } await quick(`[data-do=study][data-tech=${tech}]:enabled`); if (await page.locator('#sheet:visible').count()) await quick('[data-do=sheet][data-sheet=""]') },
    charge: async ({ x, y }) => { await quick('[data-do=army]'); await page.waitForTimeout(60); await tapSquare(x, y); if (!seen && now.sides[0].known.length) { seen = true; await page.waitForTimeout(500); await layout(); await shot('12-attack') } await quick('[data-do=drop]') },
  }
  const rtsSize = await page.evaluate(async () => (await import('./sdk.js')).rts.HOUSES)
  if (await war()) { await until(() => supplyLine.screen() === 'result'); await layout(); await shot('12-lost'); assert.match(await page.locator('#page').textContent(), /Your command post fell/); done.push('lost once'); await press('again'); await until(() => !supplyLine.loading() && supplyLine.view().battle.won === null); await war() }
  assert.equal(now.won, 0, 'the player wins against Easy on seed ' + now.seed + ' ' + JSON.stringify(tally)); await rush(1); await page.waitForTimeout(500); await shot('13-won'); await until(() => supplyLine.screen() === 'result'); await layout(); await shot('14-result')
  assert.match(await page.locator('#page').textContent(), /Their command post fell/); done.push(`won in ${(now.tick / 1200).toFixed(1)} minutes`)
  await page.waitForFunction(() => document.querySelector('#save').textContent === 'Saved'); await page.reload(); await page.waitForFunction(() => window.supplyLine); assert.equal(await page.evaluate(() => supplyLine.view().record.easy.won), 1, 'the win is kept')
  return { done, seed: now.seed, tally }
}
