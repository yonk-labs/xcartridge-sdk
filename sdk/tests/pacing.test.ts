import { expect, test } from 'vitest'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { sdkCommand } from '../cli/main.js'
import { tmpTestDir } from './tmp-test-dir.js'
import { auditPacing, pacingChart, type Moment } from '../progression/index.js'

const m = (kind: string, seconds: number, more: Partial<Moment> = {}): Moment => ({ kind, seconds, ...more })
const types = (moments: Moment[], limits = {}) => auditPacing(moments, limits).issues.map(i => i.type)
// Four chapters of short, mixed play, tenser towards the end.
const good = (): Moment[] => [1, 2, 3, 4].flatMap(c => [0, 1, 2].flatMap(i => [
  m('talk', 20), m('walk', 20), m('fight', 60, { fresh: `foe ${c} ${i}`, tense: (c * 3 + i) / 15 }), m('menu', 20, { gain: true }),
]).map(x => ({ ...x, chapter: 'c' + c, goal: 'on' })))

test('an even playthrough has no issues and nothing unchecked', () => {
  const r = auditPacing(good())
  expect([r.issues, r.unchecked, r.metricGate, r.seconds]).toEqual([[], [], true, 1440])
  expect(r.longest).toMatchObject({ walk: 20, talk: 20, gain: 120, fresh: 120 })
})
test('each kind of drag is named, with where it is', () => {
  const at = (i: number, ...x: Moment[]) => { const g = good(); g.splice(i, 0, ...x.map(v => ({ goal: 'on', ...v, chapter: g[i].chapter }))); return g }
  const cases: [string, Moment[]][] = [
    ['slow-start', at(0, m('talk', 50), m('walk', 50))],
    ['long-walk', at(13, m('walk', 30), m('walk', 30))],
    ['long-talk', at(12, m('talk', 25), m('talk', 25))],
    ['no-goal', at(12, m('fight', 70, { goal: null, fresh: 'x' }))],
    ['no-gain', at(12, ...[1, 2, 3, 4, 5, 6].map(i => m('puzzle', 100, { fresh: 'p' + i })))],
    ['same-thing', at(14, ...Array.from({ length: 5 }, () => m('fight', 100, { gain: true, fresh: 'foe 1 0' })))],
    ['nothing-new', at(12, ...Array.from({ length: 10 }, (_, i) => m(i % 2 ? 'fight' : 'puzzle', 100, { gain: true })))],
    ['no-rest', at(36, m('fight', 160, { tense: 0.75, fresh: 'a', gain: true }), m('walk', 10), m('fight', 160, { tense: 0.75, fresh: 'b', gain: true }))],
    ['early-peak', at(4, m('fight', 30, { tense: 1, fresh: 'z' })).map(x => ({ ...x, tense: x.tense === 1 ? 1 : (x.tense ?? 0) * 0.8 }))],
    ['wall', at(12, ...Array.from({ length: 4 }, () => m('fight', 20, { lost: 'boss' })))],
  ]
  for (const [type, moments] of cases) expect([type, types(moments, { chapter: 9 })]).toEqual([type, [type]])
  // A later fight that is nearly as close is enough.
  expect(types(at(4, m('fight', 30, { tense: 0.85, fresh: 'z' })))).toEqual([])
  const flat = (last: number) => types([m('fight', 10, { tense: 0.5 }), m('talk', 50), m('fight', 10, { tense: last })])
  expect([flat(0.4), flat(0.3)]).toEqual([[], ['early-peak']])
  // In the order the player meets them, whatever the kind.
  expect(types([m('fight', 1), m('talk', 70), m('fight', 1), m('walk', 70)])).toEqual(['long-talk', 'long-walk'])
  const issue = auditPacing(cases[1][1]).issues[0]
  expect(issue).toMatchObject({ from: 380, to: 460, chapter: 'c2' })
})
test('a chapter far off the median is named, the first and last may be short', () => {
  const run = (...n: number[]) => types(n.flatMap((s, i) => Array.from({ length: s }, () => [m('puzzle', 10, { chapter: 'c' + i }), m('menu', 0, { chapter: 'c' + i })]).flat()), { same: 1e6 })
  expect(run(10, 10, 25, 10)).toEqual(['long-chapter'])
  expect(run(10, 4, 10, 10)).toEqual(['short-chapter'])
  expect(run(2, 10, 10, 2)).toEqual([])
})
test('losses in a row count for one place, and a win between them starts again', () => {
  const lose = m('fight', 10, { lost: 'boss' }), win = m('fight', 10)
  expect(types([lose, m('walk', 5), lose, lose, lose])).toEqual(['wall'])
  expect(types([lose, lose, lose])).toEqual([])
  expect(types([lose, lose, win, lose, lose])).toEqual([])
  expect(types([lose, lose, m('fight', 10, { lost: 'rat' }), lose, lose])).toEqual([])
})
test('what was not recorded is said, never passed', () => {
  expect(auditPacing([m('fight', 10)]).unchecked).toEqual(['goal', 'gain', 'fresh', 'tense', 'chapter'])
  // Recorded and never there is a finding.
  expect(types([m('fight', 400, { gain: false }), m('puzzle', 400, { gain: false })])).toEqual(['no-gain'])
})
test('a field recorded on some moments, or as null, is neither a pass nor a finding', () => {
  // The goal is unknown during fights and missing in every menu between them.
  expect(types(Array.from({ length: 40 }, (_, i) => i % 2 ? m('fight', 30, { fresh: 'f' + i }) : m('menu', 30, { goal: null })))).toEqual(['no-goal'])
  const nothing = auditPacing(Array.from({ length: 8 }, () => m('fight', 10, { lost: null, fresh: null })))
  expect([nothing.issues, nothing.unchecked.includes('fresh')]).toEqual([[], true])
})
test('a few steps between the same fights change nothing, a gain or a real break does', () => {
  const grind = (between: Moment) => types(Array.from({ length: 20 }, () => [m('fight', 60), between]).flat())
  expect(grind(m('walk', 5))).toEqual(['same-thing'])
  expect(grind(m('menu', 5, { gain: true })).includes('same-thing')).toBe(false)
  expect(grind(m('talk', 40))).toEqual([])
})
test('the walk home after a close fight is not part of the strain', () => {
  const hard = m('fight', 200, { tense: 0.8 }), way = m('walk', 55)
  expect(types([hard, way, way, m('menu', 5)], { walk: 200 })).not.toContain('no-rest')
  expect(types([hard, way, hard, way], { walk: 200 })).toEqual(['no-rest'])
})
test('chapters may be numbers, be visited twice or take no time', () => {
  const c = (chapter: string | number, seconds: number) => m('puzzle', seconds, { chapter })
  const twice = auditPacing([c('town', 100), c(1, 60), c('town', 200), c(2, 60), c('constructor', 60)])
  expect(twice.issues).toMatchObject([{ type: 'long-chapter', from: 0, to: 360 }])
  expect(pacingChart(twice)).toContain('1 ')
  expect(types([c(1, 0), c(2, 0), c(3, 9)])).toEqual([])
  expect(auditPacing([m('constructor', 5), m('__proto__', 5, { gain: false })]).seconds).toBe(10)
  expect(() => auditPacing([{ kind: 'walk', seconds: 1, chapter: {} } as never])).toThrow('Invalid moment 0')
})
test('a finding says which moments it covers, and the summary starts with the most common', () => {
  const r = auditPacing([m('fight', 5), m('walk', 40), m('walk', 30, { note: 'pier' }), m('fight', 5), m('talk', 70), m('fight', 5), m('walk', 70)])
  expect(r.issues.map(i => [i.type, i.first, i.last, i.notes])).toEqual([['long-walk', 1, 2, ['pier']], ['long-talk', 4, 4, []], ['long-walk', 6, 6, []]])
  expect(pacingChart(r).split('\n')[0]).toBe('3:45 in all. 2 × long-walk, 1 × long-talk')
})
test('moments without time keep their place, and a long list stays quick', () => {
  const zero = auditPacing([m('walk', 0, { note: 'a' }), m('walk', 70), m('walk', 0, { note: 'b' }), m('fight', 5, { tense: 0 }), ...Array.from({ length: 4 }, (_, i) => m('fight', 0, { lost: 'boss', tense: 1, note: 'try ' + i })), m('puzzle', 100, { note: null })])
  const found = (type: string) => { const { first, last, notes } = zero.issues.find(i => i.type === type)!; return [first, last, notes] }
  expect([found('long-walk'), found('early-peak'), found('wall')]).toEqual([[0, 2, ['a', 'b']], [7, 7, ['try 3']], [4, 7, ['try 0', 'try 3']]])
  const slow = auditPacing([m('talk', 50, { note: null }), m('walk', 45), m('fight', 1, { note: 'rat' })]).issues[0]
  expect([slow.type, slow.first, slow.last, slow.notes]).toEqual(['slow-start', 0, 1, []])
  const long = auditPacing(Array.from({ length: 40_000 }, (_, i) => i % 2 ? m('walk', 70) : m('fight', 1)))
  expect(long.issues.filter(i => i.type === 'long-walk')).toHaveLength(20_000)
}, 5000)
test('--help explains every command and runs none', () => {
  for (const command of ['new', 'plan', 'audit', 'stamp', 'guide', 'components', 'starters', 'pacing', 'difficulty']) expect(sdkCommand([command, '--help'], process.cwd()), command).toMatch(/^Usage/)
})
test('bad input is refused, and the chart shows chapters and issues', () => {
  expect(() => auditPacing([])).toThrow('No moments')
  for (const bad of [m('', 1), m('walk', -1), m('walk', NaN), m('fight', 1, { tense: 2 })]) expect(() => auditPacing([bad])).toThrow('Invalid moment 0')
  expect(() => auditPacing([m('fight', 1)], { wlak: 3 } as never)).toThrow('Invalid pacing limit: wlak')
  const chart = pacingChart(auditPacing([m('walk', 90, { chapter: 'cave' }), m('fight', 30, { chapter: 'cave' })]), 12)
  expect(chart.split('\n')[0]).toBe('2:00 in all. 1 × long-walk')
  expect(chart.split('\n')[1]).toMatch(/^cave   2:00 W{9}F{3} 0 gains/)
  expect(chart).toContain('0:00 to 1:30 long-walk in cave')
})
test('the command reads a list or a list with limits, and shows the chart', () => {
  const file = join(tmpTestDir('sdk-pacing-'), 'moments.json'), run = (data: unknown) => { writeFileSync(file, JSON.stringify(data)); return sdkCommand(['pacing', file], process.cwd()) as { metricGate: boolean; chart: string[] } }
  const moments = [m('fight', 10), m('walk', 90)]
  expect(run(moments)).toMatchObject({ metricGate: false, chart: expect.arrayContaining([expect.stringContaining('long-walk')]) })
  expect(run({ moments, limits: { walk: 100 } }).metricGate).toBe(true)
  writeFileSync(file, JSON.stringify([m('fight', 10), m('walk', 40, { note: 'pier' }), m('walk', 50, { note: 'gate' })]))
  expect(sdkCommand(['pacing', file, '--json'], process.cwd())).toMatchObject({ seconds: 100, issues: [{ first: 1, last: 2, notes: ['pier', 'gate'] }] })
  expect((sdkCommand(['pacing', file], process.cwd()) as { chart: string[] }).chart.join()).toContain('(pier to gate)')
  expect(sdkCommand(['pacing', '--help'], process.cwd())).toMatch(/^Usage/)
  expect(() => run({ nope: 1 })).toThrow(/No moments/)
})
