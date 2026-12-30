import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, test } from 'vitest'
import { sdkCommand } from '../cli/main.js'
import { PACING } from '../progression/index.js'
import * as quests from '../quests/index.js'
import { tmpTestDir } from './tmp-test-dir.js'

const root = process.cwd()
const text = (...part: string[]) => sdkCommand(['guide', ...part], root) as string
const phases = ['idea', 'fun', 'player', 'done', 'similar', 'rules', 'scope', 'feel', 'parts', 'reactions', 'build', 'check', 'ship']
const headings = (s: string) => [...s.matchAll(/^## (.*)$/gm)].map(m => m[1])

test('the template, the guide and its two parts agree on the thirteen phases', () => {
  const spec = text('spec')
  expect([...spec.split('---')[1].matchAll(/^ {2}(\w+): open$/gm)].map(m => m[1])).toEqual(phases)
  expect(headings(spec)).toEqual(phases)
  expect([...headings(text('plan')), ...headings(text('build'))]).toEqual(phases)
  expect([...text().split('## Start')[0].matchAll(/`(\w+)`/g)].map(m => m[1])).toEqual(phases)
  for (const part of ['plan', 'build']) expect(text(part).match(/\*\*Finish line:\*\*/g)).toHaveLength(headings(text(part)).length)
})

test('the story coach sends each request to parts that exist, and the guide sends people to it', () => {
  const story = text('story')
  const routes = story.split('## whose story')[0].split('\n').filter(l => l.startsWith('| "'))
  expect(routes).toHaveLength(3)
  const named = routes.flatMap(l => [...l.split('|')[2].matchAll(/`([^`]+)`/g)].map(m => m[1]))
  expect(new Set(named)).toEqual(new Set(headings(story.replace(/```md[\s\S]*?```/, ''))))
  for (const page of [[], ['plan'], ['build']]) expect(text(...page)).toMatch(/bin\.mjs" guide story`/)
})

test('the quest builder sends each request to parts that exist, and its rules name real functions', () => {
  const page = text('quests')
  const routes = page.split('## pick')[0].split('\n').filter(l => l.startsWith('| "'))
  expect(routes).toHaveLength(4)
  const named = routes.flatMap(l => [...l.split('|')[2].matchAll(/`([^`]+)`/g)].map(m => m[1]))
  expect(new Set([...named, 'pick'])).toEqual(new Set(headings(page)))
  for (const other of [[], ['plan'], ['build']]) expect(text(...other)).toMatch(/bin\.mjs" guide quests`/)
  const api = readFileSync(join(root, 'sdk/docs/quests.md'), 'utf8')
  for (const name of ['advanceQuests', 'finishStep', 'openSteps', 'chain', 'checkQuests', 'checkPlaces', 'questChart', 'stuckQuests', 'readQuestLog']) {
    expect(api).toContain(name)
    if (name !== 'checkPlaces') expect(quests).toHaveProperty(name)
  }
})

test('the pacing page sends each request to parts that exist, and explains every finding and field', () => {
  const page = text('pacing')
  const routes = page.split('## routes')[0].split('\n').filter(l => l.startsWith('| "'))
  expect(routes).toHaveLength(4)
  const named = routes.flatMap(l => [...l.split('|')[2].matchAll(/`([^`]+)`/g)].map(m => m[1]))
  expect(new Set(named)).toEqual(new Set(headings(page)))
  for (const other of [[], ['build']]) expect(text(...other)).toMatch(/bin\.mjs" guide pacing`/)
  const source = readFileSync(join(root, 'sdk/progression/pacing.ts'), 'utf8')
  const types = [...source.match(/PacingIssue = \{ type: ([^\n]+)/)![1].matchAll(/'([\w-]+)'/g)].map(m => m[1])
  expect(types).toHaveLength(12)
  for (const [limit, value] of Object.entries(PACING)) expect(page.split('\n').find(l => l.startsWith('|') && l.split('|')[1].includes('`' + limit + '`') && /^ \d/.test(l.split('|')[2])), limit).toContain('| ' + value)
  for (const type of types) expect(page.split('## read')[1]).toContain('`' + type + '`')
})

test('every command and page the guide names exists, from any folder', () => {
  const all = text() + text('plan') + text('build') + text('story') + text('quests') + text('pacing')
  expect(all).not.toMatch(/\{\{/)
  const usage = (() => { try { sdkCommand(['nope'], root); return '' } catch (e) { return String(e) } })()
  const used = [...all.matchAll(/bin\.mjs" ([a-z]+)/g)].map(m => m[1])
  expect(new Set(used)).toEqual(new Set(['guide', 'plan', 'new', 'bundle', 'starters', 'components', 'maps', 'audit', 'stamp', 'pacing', 'difficulty']))
  for (const verb of used) expect(usage).toMatch(new RegExp('[ |]' + verb + '\\b'))
  const away = tmpTestDir('sdk-guide-')
  const printed = execFileSync(process.execPath, [resolve('sdk/cli/bin.mjs'), 'guide', 'build'], { cwd: away, encoding: 'utf8' })
  expect(printed).toMatch(/^# Build, check and ship\n/)
  const bin = /node "([^"]+)" stamp/.exec(printed)![1]
  expect(existsSync(resolve(away, bin))).toBe(true)
  for (const [, page] of printed.matchAll(/`([^`]+\/docs\/[\w-]+\.md)`/g)) expect(existsSync(resolve(away, page))).toBe(true)
  expect(sdkCommand(['guide'], root, 'tool sdk')).toContain('`tool sdk guide plan`')
  expect(() => sdkCommand(['guide', 'other'], root)).toThrow(/Usage/)
})

test('a plan comes first, then new fills the same folder and leaves the plan alone', () => {
  const parent = tmpTestDir('sdk-plan-'), dir = join(parent, 'games', 'night-market')
  sdkCommand(['plan', 'night-market', dir], root)
  expect(readdirSync(dir).sort()).toEqual(['AGENTS.md', 'CLAUDE.md', 'SPEC.md'])
  const spec = readFileSync(join(dir, 'SPEC.md'), 'utf8')
  expect(spec).toMatch(/^---\ngame: night-market\nguide: 1\n/)
  expect(spec).not.toContain('2026-01-01')
  expect(readFileSync(join(dir, 'AGENTS.md'), 'utf8')).toMatch(/SPEC\.md[\s\S]*bin\.mjs" guide`/)
  expect(() => sdkCommand(['plan', 'night-market', dir], root)).toThrow(/already exists/)
  expect(() => sdkCommand(['plan', '../bad'], root)).toThrow(/Invalid game id/)

  writeFileSync(join(dir, 'SPEC.md'), 'my plan')
  writeFileSync(join(dir, 'AGENTS.md'), 'my notes')
  writeFileSync(join(dir, 'STORY.md'), 'my story')
  const made = sdkCommand(['new', 'night-market', dir, '--starter', 'management'], root)
  expect(readFileSync(join(dir, 'SPEC.md'), 'utf8')).toBe('my plan')
  expect(readFileSync(join(dir, 'AGENTS.md'), 'utf8')).toBe('my notes')
  expect(readFileSync(join(dir, 'STORY.md'), 'utf8')).toBe('my story')
  expect(existsSync(join(dir, 'game.js'))).toBe(true)
  expect(readFileSync(join(dir, 'sw.js'), 'utf8')).not.toMatch(/\.md/)
  expect(made.files).not.toContain('SPEC.md')
  expect(() => sdkCommand(['new', 'night-market', dir], root)).toThrow(/already exists/)

  const storyOnly = join(parent, 'story-only')
  mkdirSync(storyOnly)
  writeFileSync(join(storyOnly, 'STORY.md'), 'my story')
  sdkCommand(['new', 'story-only', storyOnly], root)
  expect(readFileSync(join(storyOnly, 'STORY.md'), 'utf8')).toBe('my story')

  for (const [name, files] of [['empty', []], ['notes', ['AGENTS.md']], ['mixed', ['SPEC.md', 'photo.png']]] as const) {
    const other = join(parent, name)
    mkdirSync(other)
    files.forEach(f => writeFileSync(join(other, f), 'keep'))
    expect(() => sdkCommand(['new', 'night-market', other], root)).toThrow(/already exists/)
    expect(readdirSync(other).sort()).toEqual([...files].sort())
  }
})
