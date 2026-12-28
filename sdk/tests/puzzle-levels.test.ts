import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { routeWins } from '../puzzle-board/index.js'
import { tmpTestDir } from './tmp-test-dir.js'

// Play the shipped files: the scaffolded game's own rules, levels and SDK bundle.
let rules: any, levels: any[]
beforeAll(async () => {
  const dir = join(tmpTestDir('sdk-levels-'), 'game')
  sdkCommand(['new', 'levels-check', dir, '--starter', 'puzzle-levels'], process.cwd())
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  rules = await import(pathToFileURL(join(dir, 'rules.js')).href)
  levels = (await import(pathToFileURL(join(dir, 'levels.js')).href)).default
})

test('every level ships a route that wins within its move limit', () => {
  expect(levels.length).toBeGreaterThanOrEqual(8)
  for (const level of levels) {
    expect(level.route.length, level.name).toBeLessThanOrEqual(level.moves)
    expect(routeWins(rules.deal(level), level.route, rules.routeRules(level)), level.name).toBe(true)
  }
})

test('a truncated route fails, and so does a limit shorter than the route', () => {
  for (const level of levels) {
    expect(routeWins(rules.deal(level), level.route.slice(0, -1), rules.routeRules(level)), level.name).toBe(false)
    const tight = { ...level, moves: level.route.length - 1 }
    expect(routeWins(rules.deal(tight), level.route, rules.routeRules(tight)), level.name).toBe(false)
  }
})

test('the levels use shapes, ice, pots, squares and combos', () => {
  const text = levels.map(l => l.rows.join('')).join('')
  for (const mark of ['#', 'i', 'o']) expect(text).toContain(mark)
  expect(levels.some(l => l.squares)).toBe(true)
  expect(levels.some(l => l.combos)).toBe(true)
})
