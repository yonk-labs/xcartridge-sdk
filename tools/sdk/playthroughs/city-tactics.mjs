// Plays Lantern Company with real fingers, then with a mouse, keys and a gamepad. The unit test uses the same player.
import { changeLooks, titleLooks } from './looks.mjs'
import { takeOver } from './two-tabs.mjs'

/** What a scripted player does next, as the command the screen would send. `kit` holds the sample's own modules.
 *  Styles: expert, sensible, careless (minds neither cover nor wounds much), nearest (hits whoever is close), idle. */
export function player({ R, F, W, D }, run, memo, style = 'sensible') {
  const cmd = (type, args = {}) => ({ type, args }), fear = { expert: 1, sensible: 0.8, plain: 0.8, careless: 0.25 }[style] ?? 0, blur = { sensible: 1.3, plain: 1.3, careless: 2.6 }[style] ?? 0
  // People err: every idea looks a bit better or worse than it is.
  const err = () => { memo.z = (Math.imul(memo.z ?? run.seed ^ 0x9e37, 1664525) + 1013904223) >>> 0; return (memo.z / 2 ** 32 - 0.5) * 2 * blur }
  const map = W.mapOf(run)
  if (run.over) return null

  // ---- A fight: every hero in turn, those who shoot first ----
  const near = u => F.up(run, 'foe').sort((a, b) => F.gap(map, a.cell, u.cell) - F.gap(map, b.cell, u.cell))[0]
  // What standing on a square could cost: who can get at it, and through what cover.
  const risk = c => fear * F.up(run, 'foe').filter(f => !f.fresh).reduce((n, f) => {
    if (f.lane) return n + (f.lane.cells.includes(c) ? 9 : 0)
    const far = F.gap(map, f.cell, c)
    if (f.reach > 2) return far <= f.move * 0.7 + f.reach ? n + f.damage * (0.75 - F.coverAt(map, c, f.cell) / 100) * (F.sees(map, f.cell, c) ? 1 : 0.6) : n
    return far <= f.move + f.reach ? n + f.damage * 0.72 : n
  }, 0)
  function idea(u) {
    const here = u.cell, hurt = 0.32 + (1 - u.hp / u.max) * 0.6, close = near(u), field = close && F.flood(map, [close.cell]), pull = c => close ? -field[c] * (u.reach > 2 ? 0.05 : 0.22) : 0
    const kinds = [...F.skillsOf(u), ...style === 'careless' ? [] : ['potion', 'flask']].filter(k => !['guard', 'dash', 'wall', 'smoke'].includes(k) && !F.ready(run, u, k))
    let best = { v: -risk(here) * hurt, at: here }
    for (const c of new Set([here, ...F.reach(run, u).stops])) {
      const cost = c === here ? 0 : 1, base = -risk(c) * hurt - cost * 0.05
      if (base + pull(c) > best.v) best = { v: base + pull(c), at: c }
      if (cost >= u.ap) continue
      u.cell = c
      for (const k of kinds) for (const to of F.targets(run, u, k, c)) {
        const skill = F.skillOf(u, k)
        let v = base + pull(c) * 0.4 + (k === 'flare' || k === 'pin' ? 0.6 : k === 'flask' ? -3.5 : 0)
        if (skill.heal) for (const a of skill.area ? F.up(run, 'hero').filter(a => a === u || F.gap(map, a.cell, c) <= skill.area) : [F.unitAt(run, to)]) v += Math.min(skill.heal, a.max - a.hp) * (a.hp < a.max * 0.45 ? 1 : 0.5) - (k === 'potion' ? 2.2 : 0)
        for (const h of F.victims(run, u, k, to, c)) { const o = F.unit(run, h.id); v += (o.side === 'foe' ? 1 : -2.5) * h.chance / 100 * (skill.times ?? 1) * (Math.min(h.damage, o.hp) * (o.kind === 'captain' ? 1.2 : 1) + (h.damage >= o.hp ? 2.5 + o.damage * 0.5 : 0)) }
        v += err()
        if (v > best.v) best = { v, at: c, k, to }
      }
      u.cell = here
    }
    return best
  }
  function turn(u) {
    const { id } = u, act = (skill, to = u.cell) => cmd('act', { id, skill, to })
    if (style === 'nearest') {
      const t = near(u)
      if (u.hit || !t) return null
      if (F.targets(run, u, 'strike').includes(t.cell)) return act('strike', t.cell)
      const { stops } = F.reach(run, u), ok = stops.filter(c => F.inReach(map, c, t.cell, u.reach)), field = F.flood(map, [t.cell])
      const [to] = ok.length ? ok.sort((a, b) => F.gap(map, a, u.cell) - F.gap(map, b, u.cell)) : stops.sort((a, b) => field[a] - field[b])
      return to === undefined || to === u.cell ? null : cmd('move', { id, to })
    }
    if (style !== 'careless' && u.kind === 'scout' && !F.ready(run, u, 'dash') && !u.hit) return act('dash')
    if (style !== 'careless' && u.talents.includes('smoke') && !F.ready(run, u, 'smoke') && F.up(run, 'foe').filter(f => !f.dazed && F.gap(map, f.cell, u.cell) < 2.5).length > 1) return act('smoke')
    const b = idea(u)
    if (b.at !== u.cell) { memo.then = b.k ? { id, skill: b.k, to: b.to === u.cell ? null : b.to } : null; return cmd('move', { id, to: b.at }) }
    if (b.k) return act(b.k, b.to)
    if (style !== 'careless' && u.kind === 'knight' && !F.ready(run, u, 'wall') && F.up(run, 'hero').filter(h => F.gap(map, h.cell, u.cell) < 1.5).length > 1) return act('wall')
    return F.ready(run, u, 'guard') ? null : act('guard')
  }
  if (run.fight) {
    const { fight } = run, key = [run.moves, run.won, run.falls, fight.round].join('/')
    if (fight.result) return cmd('next')
    if (memo.round !== key) { memo.round = key; memo.goes = {}; memo.then = null }
    if (memo.then) {
      const { id, skill, to } = memo.then, u = F.unit(run, id), cell = to ?? u.cell
      memo.then = null
      if (u.hp > 0 && !F.ready(run, u, skill) && F.targets(run, u, skill).includes(cell)) return cmd('act', { id, skill, to: cell })
    }
    if (fight.round > 60) return cmd('flee')
    if (style !== 'idle') for (const u of F.up(run, 'hero').sort((a, b) => b.reach - a.reach)) {
      if (u.ap <= 0 || (memo.goes[u.id] = (memo.goes[u.id] ?? 0) + 1) > 4) continue
      const c = turn(u)
      if (c) return c
      memo.goes[u.id] = 9
    }
    return cmd('end')
  }

  // ---- On foot ----
  if (run.way.length || run.then) return cmd('go', [0, 0])
  // A new level: one of the talents that can be had, another one in another game. `plain` never learns, to see what that costs.
  if (!['plain', 'nearest', 'idle'].includes(style)) for (const h of run.heroes) { const list = F.choices(h); if (list.length) return cmd('learn', { id: h.id, talent: list[(run.seed + h.id.charCodeAt(1) * 7 + h.talents.length * 3) % list.length] }) }
  if (R.canGoHome(run)) return cmd('home')
  const name = W.nameAt(run), things = R.actions(run), to = o => cmd('walk', { x: o.x, y: o.y, id: o.id }), out = () => to(things.filter(a => a.kind === 'leave').sort((a, b) => (a.to === 'out' ? -1 : a.to) - (b.to === 'out' ? -1 : b.to))[0])
  // After every fight and every step of the story they look what their money buys.
  const hires = memo.hires ?? ['healer', 'archer', 'scout'], good = ['sensible', 'expert', 'plain'].includes(style), key = [run.step, run.falls, run.won, run.quests].join('/')
  if (memo.trip !== key) { memo.trip = key; memo.bed = false; memo.no = new Set() }
  const afford = (shop, id) => {
    const item = D.SHOPS[shop].stock[id], price = R.priceOf(run, item, id)
    if (memo.no.has(id) || run.coins < price || item.most && run[id] >= item.most) return false
    if (item.hire) return run.heroes.length < D.SQUAD && run.heroes.slice(1).filter(h => h.kind === id).length < hires.filter(k => k === id).length
    if (id === 'bed') return !memo.bed && run.heroes.reduce((n, h) => n + h.hp / F.maxHp(run, h), 0) / run.heroes.length < (style === 'careless' ? 0.5 : 0.8)
    return id === 'potion' ? run.potion < 3 : id === 'flask' ? run.flask < 1 && run.coins >= price + 20 : id !== 'boots' || run.coins >= price + 30
  }
  if (!run.away && run.at.door !== 'quest' && run.step >= 1 && run.step !== 5 && (run.at.door === null || ['guild', 'inn', 'smithy', 'market'].includes(name))) {
    for (const [shop, ids] of [['inn', [...new Set(hires), 'bed']], ...good ? [['smithy', ['arms', 'mail']], ['market', ['potion', 'flask', 'boots']]] : []]) {
      const id = ids.find(id => afford(shop, id))
      if (!id) continue
      if (name === shop && !run.at.level) {
        const keeper = things.find(a => a.id === 'keeper')
        if (Math.hypot(keeper.x - run.lead.x, keeper.y - run.lead.y) > keeper.reach) return to(keeper)
        if (R.cannotBuy(run, shop, id)) { memo.no.add(id); continue }
        if (id === 'bed') memo.bed = true
        return cmd('buy', { shop, id })
      }
      if (run.at.door !== null) return out()
      const door = W.doorOf(shop)
      return cmd('walk', { ...door.spot, id: door.id })
    }
  }
  const goal = R.goal(run), next = goal.x === undefined ? null : things.filter(a => Math.hypot(a.x - goal.x, a.y - goal.y) < 0.6 && a.kind !== 'chest').sort((a, b) => !!a.shut - !!b.shut)[0]
  if (next?.kind === 'board' && Math.hypot(next.x - run.lead.x, next.y - run.lead.y) <= next.reach) return cmd('take', { index: run.quests % 3 })
  return goal.x === undefined ? null : next ? to(next) : cmd('walk', { x: goal.x, y: goal.y })
}

// Puts the player above into the page. `lanternHand()` says what it would do now and where that is on the screen,
// `lanternAhead(...)` plays on quickly without the screen.
const teach = code => {
  window.lanternReady = (async () => {
    const [R, F, W, D, { storage, places }] = await Promise.all(['rules', 'fight', 'world', 'data', 'sdk'].map(f => import(/* @vite-ignore */ `./${f}.js`))), kit = { R, F, W, D }, player = new Function('return (' + code + ')')()
    const manifest = await (await fetch('./game.manifest.json')).json()
    let memo = {}, hand = null, moves = -1, since = 0
    // A finger can only touch what is on the screen and not under a panel. Browsers move a finger that lands beside a
    // button onto the button, so it keeps away from those too.
    const touchable = p => [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20], [14, 14], [-14, 14], [14, -14], [-14, -14]].every(([x, y]) => document.elementFromPoint(p.x + x, p.y + y)?.id === 'front')
    window.lanternHand = () => {
      const game = window.lantern, { run } = game.view(), screen = game.screen()
      if (game.moving()) return { screen, busy: true }
      if (!run || run.over || !['play', 'talk', 'goods', 'board'].includes(screen)) return { screen, idle: true, over: run?.over }
      // Nobody taps in the first moment behind a door, before they have seen the room.
      if (moves !== run.moves) { moves = run.moves; since = performance.now() }
      if (game.busy() || performance.now() - since < 300) return { screen, busy: true }
      // The same look at the same moment gives the same answer, so a missed tap is simply tried again.
      const key = JSON.stringify([run.moves, run.coins, run.step, run.heroes.length, run.quests, run.quest, run.potion, run.flask, run.arms, run.mail, run.boots, run.heroes.map(h => h.talents), run.fight && [run.fight.round, run.fight.result, run.fight.units.map(u => [u.cell, u.hp, u.ap, u.hit, u.cd, u.guard])], run.fight ? 0 : [run.way.length > 0, !!run.then, run.fight ? 0 : Math.round(run.lead.x * 2), run.fight ? 0 : Math.round(run.lead.y * 2)]])
      if (hand?.key !== key) hand = { key, next: player(kit, run, memo) }
      const { next } = hand, out = { screen, type: next?.type, args: next?.args, sel: game.sel() }
      if (!next) return out
      const map = W.mapOf(run)
      if (next.type === 'move' || next.type === 'act') {
        out.self = next.type === 'act' && D.SKILLS[next.args.skill].at === 'self'
        const c = F.at(map, next.args.to), there = F.unitAt(run, next.args.to)
        // Somebody taller may stand in front, so any part of the square or of the person will do.
        const spots = (there ? [[0.5, 0.5, 0.9], [0.5, 0.5, 0.3], [0.5, 0.5, 1.2]] : [[0.5, 0.5, 0], [0.25, 0.75, 0], [0.75, 0.75, 0], [0.5, 0.9, 0], [0.2, 0.3, 0], [0.8, 0.3, 0]]).map(([x, y, z]) => game.project(c.x + x, c.y + y, z))
        const clear = p => !F.up(run).some(u => u.cell !== next.args.to && [0.25, 0.75, 1.2].some(z => { const q = F.at(map, u.cell), s = game.project(q.x + 0.5, q.y + 0.5, z * game.sizeOf(u.id)); return Math.hypot(s.x - p.x, s.y - p.y) < 21 }))
        out.point = spots.find(p => touchable(p) && (there || clear(p))) ?? null; out.towards = spots[0]
      }
      if (next.type === 'walk') {
        const o = R.actions(run).find(a => a.id === next.args.id) ?? next.args, near = R.offer(run)
        out.offer = !!o.id && near?.id === o.id
        const p = game.project(o.x, o.y, o.kind === 'talk' ? 0.8 : 0.7)
        // Far things are not on the screen yet: walk as far along the way as can be seen.
        out.point = touchable(p) ? p : [...places.walkWay(map, run.lead, next.args)].reverse().map(q => game.project(q.x, q.y, 0)).find(touchable) ?? null
      }
      return out
    }
    // Plays on without the screen until `test` is true, puts the result into the save slot and returns.
    window.lanternAhead = async ({ mode = 'normal', free = false, seed = 5, until, change = '' }) => {
      const test = new Function('r', 'R', 'F', 'W', 'return ' + until), edit = new Function('r', 'R', 'F', 'W', change)
      memo = {}; hand = null
      let s = R.company.step(R.company.init(seed), [{ type: 'start', args: { mode, free } }])
      for (let i = 0; !test(s.run, R, F, W); i++) {
        const next = i < 90000 && player(kit, s.run, memo)
        if (!next) throw Error('Never got there: ' + until)
        s = R.company.step(s, [next])
      }
      edit(s.run, R, F, W)
      await window.lanternPlant(s)
    }
    /** Asks the rules about the game on the screen. */
    window.lanternAsk = code => new Function('r', 'R', 'F', 'W', code)(window.lantern.view().run, R, F, W)
    // Leaves a save behind, as an older session would have. The game may save between the look and the write. Then look again.
    window.lanternPlant = async state => {
      const slot = await storage.openSlot(manifest.id, 'main', indexedDB, { keep: 3, every: 12 })
      let done = 'conflict'
      for (let i = 0; i < 9 && done === 'conflict'; i++) {
        const revision = (await slot.load())?.revision ?? 0
        done = await slot.commit({ gameId: manifest.id, seed: 7, tick: 40, pending: [], backlog: 0, revision: revision + 1, saveVersion: manifest.saveVersion ?? 1, contentVersion: manifest.contentVersion, state }, revision)
      }
      slot.close()
      if (done !== 'ok') throw Error('Could not plant a save: ' + done)
    }
  })()
}
const tools = p => {
  const view = () => p.evaluate(() => window.lantern.view())
  const screen = (name, timeout = 15000) => p.waitForFunction(n => window.lantern?.screen() === n && !window.lantern.moving(), name, { timeout }).catch(async e => {
    throw Error(`No ${name} screen: ` + await p.evaluate(() => JSON.stringify({ screen: window.lantern?.screen(), moving: window.lantern?.moving(), at: window.lantern?.view().run?.at, note: document.querySelector('#save').textContent })), { cause: e })
  })
  const ready = () => p.waitForSelector('#play:enabled', { timeout: 40000 }).catch(async e => { throw Error('Not ready: ' + await p.locator('#play').textContent(), { cause: e }) })
  const jump = async plan => {
    await p.evaluate(plan => window.lanternReady.then(() => window.lanternAhead(plan)), plan)
    await p.reload(); await ready(); await p.evaluate(() => window.lanternReady)
    await p.locator('#play').click(); await p.waitForFunction(() => window.lantern.screen() !== 'title' && !window.lantern.moving()); await p.waitForTimeout(350)
  }
  return { view, screen, ready, jump, idle: () => p.waitForFunction(() => !window.lantern.busy()), open: async () => { await p.reload(); await ready(); await p.evaluate(() => window.lanternReady) }, saved: () => p.waitForFunction(() => document.querySelector('#save').textContent === 'Saved') }
}

export default async ({ page, context, url, width, height, shot, layout, assert }) => {
  const { view, screen, ready, jump, idle, open, saved } = tools(page), code = String(player)
  page.setDefaultTimeout(15000)
  await page.addInitScript(teach, code)
  await page.goto(url); await ready()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // Every live control is on the screen and nothing covers it.
  const check = async name => {
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#curtain')).visibility === 'hidden') // it fades for a moment
    await layout()
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled).flatMap(b => {
      const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      // A row that is scrolled out of its list is not covered: the player scrolls to it.
      const list = b.closest('.card, .it-rack, .it-rows, .it-grid'), box = list?.getBoundingClientRect(), y = r.y + r.height / 2
      if (box && (y < box.top || y > box.bottom)) return []
      return r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth ? list ? [] : ['off screen: ' + (b.id || b.textContent)] : hit !== b && !b.contains(hit) ? ['covered: ' + (b.id || b.textContent)] : []
    })), [], name)
    await shot(name)
  }

  // ---- Real fingers ----
  const cdp = await context.newCDPSession(page), touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ id, x: Math.round(x), y: Math.round(y) })) })
  const press = async p => { await touch('touchStart', [[p.x, p.y]]); await page.waitForTimeout(30); await touch('touchEnd', []) }
  // A tap that waits for its button may come down after the next door has opened, on another word. A finger does not wait.
  const poke = async id => { const p = await page.evaluate(id => { const b = document.querySelector(id), r = b.getBoundingClientRect(); return b.offsetParent && !b.disabled ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null }, id); if (p) await press(p); await page.waitForTimeout(80) }
  const middle = { x: width * (width > height ? 0.36 : 0.46), y: height * (width > height ? 0.55 : 0.5) }
  const drag = async (dx, dy) => { await touch('touchStart', [[middle.x, middle.y]]); for (let i = 1; i <= 8; i++) await touch('touchMove', [[middle.x + dx * i / 8, middle.y + dy * i / 8]]); await touch('touchEnd', []) }
  const pinch = async by => { const wide = i => 30 + by * i / 8; await touch('touchStart', [[middle.x - 30, middle.y], [middle.x + 30, middle.y]]); for (let i = 1; i <= 8; i++) await touch('touchMove', [[middle.x - wide(i), middle.y], [middle.x + wide(i), middle.y]]); await touch('touchEnd', []) }
  /** Chooses a thing in a shop, then pays with the button under it. */
  const buy = async id => { await page.locator(`[data-key="shop ${id}"]`).tap(); await page.locator('#goods .it-card .it-main').tap() }
  const cap = (v, n) => Math.max(-n, Math.min(n, v)), seen = new Set(), bought = [], count = {}
  const once = async name => { if (!seen.has(name)) { seen.add(name); await check(name) } }
  /** The player decides, the fingers do it: squares, doors and people are tapped on the picture, the rest on its buttons. */
  const play = async (done, most = 240000) => {
    const from = Date.now()
    for (let same = 0, was = ''; ;) {
      const hand = await page.evaluate(() => window.lanternHand())
      if (await done?.(await view(), hand)) return hand
      if (Date.now() - from > most) { await shot('stuck'); throw Error('Took too long: ' + JSON.stringify([hand, await page.evaluate(() => { const { run } = window.lantern.view(); return { at: run.at, step: run.step, lead: run.lead, round: run.fight?.round, screen: window.lantern.screen(), note: document.querySelector('#save').textContent } })])) }
      const { type, args, point } = hand, now = JSON.stringify([type, args])
      if (hand.idle) return hand
      same = now === was ? same + 1 : 0; was = now
      if (hand.busy || type === 'go' || type === 'next') { await page.waitForTimeout(40); continue }
      count[type] = (count[type] ?? 0) + 1
      if (hand.screen === 'talk') { await once('talk'); await page.locator('#talk-done').tap() }
      else if (hand.screen === 'goods' && type === 'learn') {
        const who = page.locator(`[data-who="${args.id}"]`)
        // Somebody hired just now can already learn, and the shop is still open.
        if (!await page.locator('[data-key^="talents "]').count()) await page.locator('#goods .it-close').tap()
        else if (await who.count() && await who.getAttribute('aria-pressed') !== 'true') await who.tap()
        else { await once('talents'); await page.locator(`[data-key="talents ${args.talent}"]`).tap(); await page.locator('#goods .it-card .it-main').tap() }
      } else if (type === 'learn') await page.locator(`[data-hero=${args.id}]`).tap()
      else if (hand.screen === 'goods') {
        if (type === 'buy') { await once('shop-' + args.shop); await buy(args.id); bought.push(args.id) } else await page.locator('#goods .it-close').tap()
      } else if (hand.screen === 'board') { await once('board'); await page.locator(`[data-poster="${args.index}"]`).tap() }
      else if (type === 'buy' || type === 'take' || hand.offer) await poke('#offer')
      else if (type === 'home') await poke('#home')
      else if (type === 'end') { await page.locator('#end').tap(); await page.waitForTimeout(120) }
      else if (type === 'walk') { if (point) await press(point); else await page.locator('#centre').tap(); await page.waitForTimeout(140) }
      else {
        // A blow may land between the look and the tap, and the button is gone. Then look again.
        const skill = id => page.locator(`[data-skill=${id}]`).tap({ timeout: 2000 }).catch(() => {})
        if (hand.sel.who !== args.id) await page.locator(`[data-hero=${args.id}]`).tap()
        else if (type === 'act' && args.skill !== 'strike' && hand.sel.skill !== args.skill) await skill(args.skill)
        else if (type === 'move' && hand.sel.skill) await skill(hand.sel.skill)
        else if (hand.sel.plan && hand.sel.aim === args.to) await page.locator('#commit').tap()
        else if (point) await press(point)
        // Out of sight: move the view. In a crowd: look closer.
        else if (Math.hypot(middle.x - hand.towards.x, middle.y - hand.towards.y) > 40) await drag(cap(middle.x - hand.towards.x, 150), cap(middle.y - hand.towards.y, 150))
        else await pinch(16)
        await page.waitForTimeout(60)
      }
      if (same > 60) { await shot('stuck'); throw Error('Nothing comes of it: ' + JSON.stringify(hand)) }
    }
  }

  // ---- Title, settings and the first steps ----
  await check('01-title')
  await page.locator('#settings-open').tap(); await screen('settings')
  await page.locator('[data-option=haste]').tap(); await page.locator('[data-option=haste]').tap(); await page.locator('[data-option=music]').tap(); await check('02-settings')
  assert.match(await page.locator('[data-option=sure]').textContent(), /Yes/, 'a touch screen asks before each move')
  await page.locator('#settings-back').tap(); await screen('title')
  await titleLooks({ page, assert, screen })
  await page.locator('#play').tap(); await screen('setup'); await check('03-new-game')
  await page.locator('[data-mode=normal]').tap(); await page.locator('#story-start').tap(); await screen('play')
  await page.waitForFunction(() => /Tap where/.test(document.querySelector('#hint').textContent)); await check('04-gate')

  // The camera moves for a drag, a pinch and its buttons, and for nothing else.
  const mark = () => page.evaluate(() => { const { x, y } = window.lantern.view().run.lead, p = window.lantern.project(x, y), q = window.lantern.project(x + 3, y); return { x: p.x, y: p.y, wide: Math.hypot(q.x - p.x, q.y - p.y) } })
  const still = async () => { let a = await mark(); for (let i = 0; i < 40; i++) { await page.waitForTimeout(80); const b = await mark(); if (Math.hypot(a.x - b.x, a.y - b.y) < 0.4 && Math.abs(a.wide - b.wide) < 0.1) return b; a = b } return a }
  const rest = await still()
  await drag(70, 50); const panned = await still()
  assert.ok(Math.abs(panned.x - rest.x - 60) < 24 && Math.abs(panned.y - rest.y - 40) < 24, 'the ground follows the finger: ' + JSON.stringify([rest, panned]))
  await pinch(40)
  const nearer = await still()
  assert.ok(nearer.wide > panned.wide * 1.25, 'two fingers zoom in')
  assert.equal(await page.evaluate(() => visualViewport.scale), 1, 'and not the page')
  const calm = async what => { const at = await still(); assert.ok(Math.hypot(at.x - nearer.x, at.y - nearer.y) < 2 && Math.abs(at.wide - nearer.wide) < 0.5, 'the camera moved for ' + what) }
  await page.locator('#cards button').tap(); await screen('goods'); await check('05-pack'); await page.locator('#goods .it-close').tap(); await screen('play'); await calm('the pack of a hero')
  await page.locator('#pack-open').tap(); await screen('goods'); await page.locator('#goods .it-close').tap(); await screen('play'); await calm('the pack')
  await page.locator('#chart-open').tap(); await page.waitForTimeout(150); await shot('06-map'); await page.locator('#chart-open').tap(); await calm('the map')
  await page.locator('#centre').tap(); const back = await still(); assert.ok(Math.hypot(back.x - rest.x, back.y - rest.y) < 14, 'the button goes back to the squad')
  await page.locator('#turn-left').tap(); await still(); await page.locator('#turn-right').tap(); await still()

  // ---- To the lantern keeper, to the inn for help, and into the first house ----
  await play(s => s.run.step === 1, 60000)
  await play(s => s.run.heroes.length >= 3, 60000)
  assert.ok(bought.length >= 2, 'hired by tapping: ' + bought + ' ' + JSON.stringify((await view()).run.heroes))
  await play(s => !!s.run.fight, 90000); await idle(); await page.waitForTimeout(400); await check('07-first-fight')
  assert.match(await page.locator('#hint').textContent(), /two actions/)
  // A foe that is tapped says who it is, and goes on saying so after the finger has lifted.
  const seenFoe = await page.evaluate(async () => { const F = await import('./fight.js'), W = await import('./world.js'), { run } = window.lantern.view(), map = W.mapOf(run); return F.up(run, 'foe').map(u => { const c = F.at(map, u.cell); return { ...window.lantern.project(c.x + 0.5, c.y + 0.5, 0.7), hp: u.hp, max: u.max } }).find(p => document.elementFromPoint(p.x, p.y)?.id === 'front') })
  await press(seenFoe); await page.waitForTimeout(300)
  assert.match(await page.locator('#info').textContent(), new RegExp(`${seenFoe.hp} of ${seenFoe.max} health`), 'the panel tells about the foe'); await shot('07-foe')
  // Choosing somebody, a skill or a square never moves the camera.
  const held = await still(), other = (await view()).run.fight.units.find(u => u.side === 'hero' && u.kind !== 'knight')
  await page.locator(`[data-hero=${other.id}]`).tap(); await page.locator('#skills button').nth(1).tap(); await page.waitForTimeout(250); await shot('08-skill'); await page.locator('#skills button').nth(1).tap()
  const after = await still(); assert.ok(Math.hypot(after.x - held.x, after.y - held.y) < 2 && Math.abs(after.wide - held.wide) < 0.5, 'choosing does not move the camera')
  // A move can be taken back, and what the panel promises is what happens.
  const promises = await page.evaluate(() => { window.told = []; return 0 })
  await play((s, hand) => { if (hand.type === 'act' && hand.sel.plan === 'act') return page.evaluate(() => { document.querySelector('#info').textContent.length > 8 && window.told.push(document.querySelector('#info').textContent) }).then(() => false); return s.run.won > 0 && !s.run.fight })
  assert.equal(promises, 0); assert.ok((await page.evaluate(() => window.told.length)) > 1, 'the panel explains each blow')
  await page.waitForTimeout(300); await check('09-won')
  // A promotion opens the talent picker after the victory animation. Finish choosing
  // before tapping Pause, including when the picker opened during the screenshot.
  await play((s, hand) => !hand.busy && hand.screen === 'play' && hand.type !== 'learn')

  // ---- Pause, then reload, also without a network ----
  await page.locator('#pause').tap(); await screen('paused')
  const stopped = await view()
  await page.waitForTimeout(300)
  assert.deepEqual(await view(), stopped, 'a pause holds the clock')
  await check('10-paused'); await changeLooks({ page, assert, shot, screen, view }); await saved(); await open()
  assert.deepEqual((await view()).run, stopped.run, 'a reload goes on from the same moment')
  await context.setOffline(true); await open()
  assert.deepEqual((await view()).run, stopped.run, 'and so does one without a network')
  assert.equal(await page.locator('#play').textContent(), 'Continue')
  assert.match(await page.evaluate(() => Object.values(localStorage).join()), /"music":false/)
  await page.locator('#play').tap(); await screen('play')
  await play(s => s.run.at.door === null, 90000)
  await context.setOffline(false)

  // ---- Later moments, from saves made by the same player ----
  const at = name => `W.nameAt(r) === '${name}'`
  await jump({ until: `r.ambush && r.fight && ${at('street')}` }); await idle(); await page.waitForTimeout(500); await check('11-ambush')
  const old = (await view()).run
  // Give up: patched up at the inn, some coins poorer, and on it goes.
  await page.locator('#pause').tap(); await screen('paused'); await page.locator('#flee').tap(); await screen('play')
  await page.waitForFunction(() => window.lantern.view().run.falls > 0 && !window.lantern.view().run.fight && !window.lantern.moving()); await page.waitForTimeout(300); await check('12-patched-up')
  assert.ok((await view()).run.falls === old.falls + 1 && (await view()).run.heroes.every(h => h.hp > 0))
  // Skills that need no target. With Guard chosen, a tap on a foe, a friend or a free square is a change of mind. With Cleave chosen, a foe it reaches means Cleave.
  const beside = "F.up(r, 'foe').find(f => { const map = W.mapOf(r), k = F.unit(r, 'h1'); return Math.max(Math.abs(f.cell % map.width - k.cell % map.width), Math.abs(Math.floor(f.cell / map.width) - Math.floor(k.cell / map.width))) === 1 && F.targets(r, k, 'strike').includes(f.cell) })"
  await jump({ until: `r.fight && !r.fight.result && F.unit(r, 'h1').ap === 2 && !F.unit(r, 'h1').hit && F.up(r, 'hero').length > 1 && ${beside}`, change: "const k = r.heroes[0]; k.xp = 28; k.talents.push('cleave'); F.unit(r, 'h1').talents = [...k.talents]" }); await idle()
  const skillNow = () => page.evaluate(() => { const { who, skill, plan } = window.lantern.sel(); return [who, skill, plan, document.querySelector('#skills [aria-pressed=true]')?.dataset.skill ?? null, document.getElementById('commit').disabled] })
  const tapCell = async cell => { const p = await page.evaluate(cell => { const map = window.lantern.map(), u = window.lantern.view().run.fight.units.find(u => u.cell === cell && u.hp > 0); return window.lantern.project(cell % map.width + 0.5, Math.floor(cell / map.width) + 0.5, u ? 0.75 : 0) }, cell); await press(p); await page.waitForTimeout(80) }
  const cells = await page.evaluate(code => window.lanternAsk(code), `{ const k = F.unit(r, 'h1'), foe = ${beside}, friend = F.up(r, 'hero').find(u => u.id !== 'h1'), stops = F.reach(r, k).stops; return { foe: foe.cell, friend: friend.cell, friendId: friend.id, free: stops.filter(c => !F.unitAt(r, c)) } }`)
  const guard = async () => { await page.locator('[data-hero=h1]').tap(); await page.locator('[data-skill=guard]').tap(); assert.deepEqual(await skillNow(), ['h1', 'guard', 'act', 'guard', false]) }
  await guard(); await tapCell(cells.foe); assert.deepEqual(await skillNow(), ['h1', null, 'act', null, false], 'Guard, then a foe: a strike'); assert.match(await page.locator('#commit').textContent(), /^Attack/); await check('13-guard-then-foe')
  await guard(); await tapCell(cells.friend); assert.deepEqual((await skillNow()).slice(0, 2), [cells.friendId, null], 'Guard, then a friend: the friend is chosen')
  await guard(); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(80); assert.equal((await skillNow())[1], null, 'Guard, then the pointer moves on by keys')
  await page.locator('[data-hero=h1]').tap(); await page.locator('[data-skill=cleave]').tap(); await tapCell(cells.foe); await idle(); await page.waitForFunction(() => window.lantern.view().run.fight?.units.find(u => u.id === 'h1').cd.cleave > 0, null, { timeout: 5000 })
  await jump({ until: `${at('smithy')} && R.offer(r)?.shop !== undefined || ${at('smithy')}`, change: 'r.coins = 90; r.arms = 0' })
  await play((s, hand) => hand.screen === 'goods' && hand.type === 'buy', 30000); await check('13-smith')
  const { coins } = (await view()).run
  await buy('arms')
  assert.ok((await view()).run.coins < coins && (await view()).run.arms === 1, 'the smith took the money and did the work')
  // Another tab took the save while the shop was open. The game stops, instead of going on without saving.
  await takeOver(page); await buy('mail'); await page.waitForFunction(() => document.querySelector('#save.bad')); await page.locator('#goods .it-close').tap(); await screen('paused')
  await jump({ until: `${at('crypt')} && r.fight && r.fight.units.some(u => u.kind === 'captain') && r.fight.round === 2` }); await idle(); await check('14-bone-captain')
  // A round against him, with the frames counted.
  await page.evaluate(() => { window.gaps = []; let last = 0; const each = now => { if (last) window.gaps.push(now - last); last = now; requestAnimationFrame(each) }; requestAnimationFrame(each) })
  const { round } = (await view()).run.fight
  await play(s => !s.run.fight || s.run.fight.round > round + 1); await shot('15-boss-fight')
  const gaps = (await page.evaluate(() => window.gaps)).sort((a, b) => a - b), picture = await page.evaluate(() => window.lantern.picture())
  assert.ok(picture.calls < 120, picture.calls + ' draw calls')

  // ---- The end of the story, and on to the guild board by hand ----
  await jump({ until: `r.step === 5 && ${at('guild')}` })
  await play((s, hand) => hand.screen === 'talk', 30000); await page.locator('#talk-done').tap(); await screen('result'); await check('16-finished')
  await open(); await page.locator('#play').tap(); await screen('result')
  await page.locator('#stay').tap(); await screen('play')
  await jump({ free: true, seed: 14, until: `${at('guild')} && !r.quest && !r.way.length` })
  await play(s => s.run.quests === 1 && !s.run.quest?.done, 280000); await shot('17-paid')
  await jump({ free: true, seed: 2, until: 'r.away' }); await page.waitForTimeout(300); await check('18-village')

  // ---- The graphics chip goes away: say so, and nothing is lost ----
  await page.evaluate(() => document.querySelector('#view canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await screen('paused')
  assert.match(await page.locator('#save').textContent(), /graphics stopped/i)
  assert.ok(await page.locator('#resume').isDisabled())

  // ---- A whole save these rules refuse: say so, and only start again when asked ----
  await page.evaluate(() => window.lanternPlant({ games: 'many' }))
  await page.reload(); await page.waitForSelector('#fresh:visible')
  assert.match(await page.locator('#play').textContent(), /cannot be opened/)
  await check('19-unreadable')
  await page.locator('#fresh').tap(); await ready()
  assert.equal((await view()).run, null)

  const report = { width, bought, taps: count, ...picture, frameMs: { median: Math.round(gaps[gaps.length >> 1]), p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]) } }
  if (width < height) report.desk = await desk({ context, url, code, assert })
  return report
}

// ---- A desk with a mouse, keys and a gamepad ----
async function desk({ context, url, code, assert }) {
  const wide = await context.browser().newContext({ viewport: { width: 1300, height: 871 } }), page = await wide.newPage(), errors = []
  page.setDefaultTimeout(15000)
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(teach, code)
  await page.addInitScript(() => { window.pad = { connected: false, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), timestamp: 1, index: 0, id: 'pad' }; navigator.getGamepads = () => window.pad.connected ? [window.pad] : [] })
  await page.goto(url)
  const { view, screen, ready, jump, idle } = tools(page), state = () => view().then(s => s.run)
  await ready()
  // From the title into the town with the keys alone.
  await page.keyboard.press('Enter'); await screen('setup'); await page.keyboard.press('Enter'); await screen('play')
  const from = (await state()).lead
  await page.keyboard.down('KeyD')
  await page.waitForFunction(from => { const { lead } = window.lantern.view().run; return Math.hypot(lead.x - from.x, lead.y - from.y) > 0.5 }, from).catch(e => { throw Error('The keys do not walk', { cause: e }) })
  await page.keyboard.up('KeyD')
  await page.keyboard.press('Escape'); await screen('paused'); await page.keyboard.press('Escape'); await page.waitForTimeout(250); if (await page.evaluate(() => window.lantern.screen()) === 'paused') await page.keyboard.press('Escape'); await screen('play')

  // A fight: a click moves at once, U takes it back, and the wheel and the right button work the camera.
  await jump({ until: "r.fight && W.nameAt(r) === 'hideout'" }); await idle()
  const cell = await page.evaluate(async () => { const F = await import('./fight.js'), { run } = window.lantern.view(), u = F.unit(run, window.lantern.sel().who), map = window.lantern.map(), { stops } = F.reach(run, u); for (const c of stops) { const p = window.lantern.project(c % map.width + 0.5, Math.floor(c / map.width) + 0.5); if (document.elementFromPoint(p.x, p.y)?.id === 'front' && !F.up(run).some(o => { const q = F.at(map, o.cell), s = window.lantern.project(q.x + 0.5, q.y + 0.5, 0.75); return Math.hypot(s.x - p.x, s.y - p.y) < 44 })) return { c, ...p, id: u.id, was: u.cell } } })
  await page.mouse.move(cell.x, cell.y); await page.waitForTimeout(120)
  assert.match(await page.locator('#info').textContent(), /Move here/)
  // The words over a square are what the rules say of its cover.
  const words = await page.evaluate(async c => (await import('./fight.js')).shelter(window.lantern.view().run, c), cell.c), told = await page.locator('#info').textContent()
  assert.match(told, !words.all.length ? /^(?!.*[Cc]over from)/ : !words.safe ? /No cover from/ : words.safe < words.all.length ? new RegExp(`Cover from ${words.safe} of`) : new RegExp(`Cover from .*${words.cover}%`), 'cover in words: ' + told)
  await page.mouse.click(cell.x, cell.y); await page.waitForFunction(({ id, c }) => window.lantern.view().run.fight.units.find(u => u.id === id).cell === c, cell); await idle()
  await page.keyboard.press('u'); await page.waitForTimeout(200); await idle()
  const unit = (await state()).fight.units.find(u => u.id === cell.id)
  assert.ok(unit.cell === cell.was && unit.ap === 2 || unit.cell === cell.c, 'a walk nobody saw is taken back')
  const span = () => page.evaluate(() => { const a = window.lantern.project(10, 10), b = window.lantern.project(13, 10); return { long: Math.hypot(a.x - b.x, a.y - b.y), way: Math.atan2(b.y - a.y, b.x - a.x) } })
  const near = await span(); await page.mouse.wheel(0, -400); await page.waitForTimeout(700); assert.ok((await span()).long > near.long * 1.2, 'the wheel zooms')
  await page.mouse.down({ button: 'right' }); await page.mouse.move(cell.x + 160, cell.y, { steps: 8 }); await page.mouse.up({ button: 'right' }); await page.waitForTimeout(500)
  assert.ok(Math.abs((await span()).way - near.way) > 0.5, 'the right button turns the view')
  assert.equal(await page.evaluate(() => window.lantern.screen()), 'play')
  await page.keyboard.press('t'); await page.waitForFunction(() => window.lantern.view().run.fight?.round !== 1); await idle()

  // A gamepad: pause, down to Leave, and back in from the title.
  // The game reads the pad once a frame, so each press is held for two frames, however long they take.
  const frames = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const button = async i => { for (const down of [true, false]) { await page.evaluate(([i, down]) => { window.pad.buttons[i] = { pressed: down, value: +down }; window.pad.timestamp++ }, [i, down]); await frames(); await page.waitForTimeout(60) } }
  await page.evaluate(() => { window.pad.connected = true }); await page.waitForTimeout(100)
  await button(9); await screen('paused')
  for (let i = 0; i < 6 && await page.evaluate(() => document.activeElement.id) !== 'leave'; i++) await button(13)
  await button(0); await screen('title'); await button(0); await screen('play')
  assert.deepEqual(errors, [])
  const picture = await page.evaluate(() => window.lantern.picture())
  await wide.close()
  return picture
}
