import { describe, expect, test } from 'vitest'
import {
  advanceQuests, availableQuests, chain, checkQuests, doneSteps, emptyQuestLog, finishStep, openSteps, questChart, questFacts,
  readQuestLog, startQuest, stuckQuests, type QuestGraph, type QuestLog,
} from './index.js'

const ferry: QuestGraph<{ gold: number }> = {
  id: 'ferry', title: 'The empty ferry', steps: [
    { id: 'dock', title: 'Search the dock', at: 'pier', gives: { stub: 1 }, next: ['bank', 'crane'] },
    { id: 'bank', title: 'Ask at the bank', at: 'bank', next: ['voss'], choices: [
      { id: 'wrong', label: 'The tide took them', retry: true, reply: 'The tide was out.' },
      { id: 'right', label: 'Nobody boarded', takes: { stub: 1 }, sets: ['knows'], reward: { gold: 5 } }] },
    { id: 'crane', title: 'Open the crane shed', at: 'pier', next: ['voss'] },
    { id: 'voss', title: 'Stop Voss', at: 'shed', after: ['bank', 'crane'], choices: [
      { id: 'fight', when: { flag: 'voss-down' }, end: 'jailed', reward: { gold: 20 } },
      { id: 'talk', label: 'Show the ledger', needs: { flag: 'knows' }, end: 'turned', reward: { gold: 10 } },
      { id: 'late', when: { metric: 'day', gte: 9 }, end: 'escaped' }] },
  ],
}
const after: QuestGraph = { id: 'after', title: 'A quiet harbor', auto: true, needs: { flag: 'quest:ferry:turned' }, steps: chain([
  { id: 'walk', title: 'Walk the pier', when: { flag: 'at-pier' } }, { id: 'home', title: 'Go home' }]) }
const all = [ferry, after] as QuestGraph<{ gold: number }>[]
const go = (log: QuestLog, step: string, choice?: string, quest = 'ferry') => {
  const r = finishStep(all, log, quest, step, choice)
  if (!r.ok) throw Error(step + ' ' + r.reason)
  return r
}
const ids = (log: QuestLog) => openSteps(all, log).map(o => o.step.id)

describe('playing', () => {
  test('leads can be done in either order and join, and the log is only the path', () => {
    for (const order of [['bank', 'crane'], ['crane', 'bank']]) {
      let log = startQuest(all, emptyQuestLog(), 'ferry')!
      log = go(log, 'dock').log
      expect(ids(log)).toEqual(['bank', 'crane'])
      log = go(log, order[0], order[0] === 'bank' ? 'right' : undefined).log
      expect(ids(log)).toEqual([order[1]])
      log = go(log, order[1], order[1] === 'bank' ? 'right' : undefined).log
      expect(ids(log)).toEqual(['voss'])
      expect(questFacts(all, log).metrics['item:stub']).toBe(0)
      expect(Object.keys(log)).toEqual(['paths', 'ended'])
      expect(readQuestLog(JSON.parse(JSON.stringify(log)))).toEqual(log)
    }
  })
  test('a wrong answer, a missing item, a missing choice and a second try all change nothing', () => {
    let log = startQuest(all, emptyQuestLog(), 'ferry')!
    expect(finishStep(all, log, 'ferry', 'bank', 'right')).toMatchObject({ reason: 'not-open' })
    log = go(log, 'dock').log
    const before = JSON.stringify(log)
    expect(finishStep(all, log, 'ferry', 'bank', 'wrong')).toEqual({ ok: false, reason: 'retry', reply: 'The tide was out.' })
    expect(finishStep(all, log, 'ferry', 'bank')).toMatchObject({ reason: 'choose' })
    expect(finishStep(all, log, 'ferry', 'crane', 'nope')).toMatchObject({ reason: 'choose' })
    expect(finishStep(all, log, 'ferry', 'dock')).toMatchObject({ reason: 'not-open' })
    expect(startQuest(all, log, 'ferry')).toBeNull()
    expect(JSON.stringify(log)).toBe(before)
    const poor = [{ ...ferry, steps: ferry.steps.map(s => s.id === 'dock' ? { ...s, gives: {} } : s) }]
    expect(finishStep(poor, log, 'ferry', 'bank', 'right')).toMatchObject({ reason: 'missing', missing: [{ metric: 'item:stub', gte: 1 }] })
  })
  test('the world can take a choice: a fight won early counts, a deadline ends it, and each pays once', () => {
    let log = startQuest(all, emptyQuestLog(), 'ferry')!
    const won = { flags: ['voss-down'] }
    expect(advanceQuests(all, log, won).events).toEqual([]) // not open yet
    log = go(go(go(log, 'dock').log, 'bank', 'right').log, 'crane').log
    expect(finishStep(all, log, 'ferry', 'voss', 'fight')).toMatchObject({ reason: 'missing' })
    const r = advanceQuests(all, log, won)
    expect(r.events).toEqual([{ quest: 'ferry', step: 'voss', choice: 'fight', end: 'jailed', rewards: [{ gold: 20 }] }])
    expect(advanceQuests(all, r.log, won).events).toEqual([])
    expect(advanceQuests(all, log, { metrics: { day: 9 } }).events[0].end).toBe('escaped')
    expect(availableQuests(all, r.log)).toEqual([])
  })
  test('one ending opens the next quest, which starts itself and catches up with what is already true', () => {
    let log = startQuest(all, emptyQuestLog(), 'ferry')!
    log = go(go(go(log, 'dock').log, 'bank', 'right').log, 'crane').log
    const { log: next, events } = advanceQuests(all, go(log, 'voss', 'talk').log, { flags: ['at-pier'] })
    expect(events.map(e => [e.quest, e.step])).toEqual([['after', undefined], ['after', 'walk']])
    expect(go(next, 'home', undefined, 'after').event.end).toBe('done')
  })
  test('content added later reaches old saves, and a step that saves rely on is missed when it goes', () => {
    const log = go(startQuest(all, emptyQuestLog(), 'ferry')!, 'dock').log
    const richer = [{ ...ferry, steps: ferry.steps.map(s => s.id === 'dock' ? { ...s, gives: { stub: 1, lamp: 1 }, sets: ['new'] } : s) }]
    expect(questFacts(richer, log)).toMatchObject({ metrics: { 'item:lamp': 1 }, flags: expect.arrayContaining(['new']) })
    expect(stuckQuests(all, log)).toEqual([])
    expect(stuckQuests([{ ...ferry, steps: ferry.steps.map(s => s.id === 'dock' ? { ...s, id: 'quay' } : s), start: ['quay'] }], log)).toEqual([])
    expect(stuckQuests([{ ...ferry, start: ['dock'], steps: ferry.steps.filter(s => s.id === 'dock').map(s => ({ ...s, next: [] })) }], log)).toEqual(['ferry'])
  })
  test('a damaged log is refused', () => {
    for (const bad of [null, [], {}, { paths: { a: 1 }, ended: {} }, { paths: { a: [{ step: 1 }] }, ended: {} },
      { paths: { a: [{ step: 'x' }, { step: 'x' }] }, ended: {} }, { paths: {}, ended: { a: 'done' } }, { paths: { a: [] }, ended: { a: 1 } }])
      expect(() => readQuestLog(bad)).toThrow('Invalid quest log')
  })
})

describe('checking', () => {
  const codes = (quests: QuestGraph[], options = {}) => checkQuests(quests, options).problems.map(p => p.code + ':' + (p.step ?? ''))
  const q = (steps: QuestGraph['steps'], rest: Partial<QuestGraph> = {}): QuestGraph => ({ id: 'q', title: 'Q', steps, ...rest })
  test('a good list passes and lists its endings', () => {
    expect(checkQuests(all, { facts: ['voss-down', 'day', 'at-pier'], places: ['pier', 'bank', 'shed'] }))
      .toEqual({ ok: true, problems: [], ends: { ferry: ['escaped', 'jailed', 'turned'], after: ['done'] } })
  })
  test('finds the choice that makes the ending impossible, and the shortest way to it', () => {
    const report = checkQuests([q([
      { id: 'a', title: '', next: ['b'] },
      { id: 'b', title: '', choices: [{ id: 'keep', gives: { key: 1 }, next: ['c'] }, { id: 'sell', next: ['c'], sets: ['rich'] }] },
      { id: 'c', title: '', needs: { metric: 'item:key', gte: 1 }, end: 'done' }])])
    expect(report.problems).toEqual([expect.objectContaining({ code: 'trap', route: ['a', 'b:sell'], message: expect.stringContaining('item:key') })])
  })
  test('finds a join that waits for two routes that exclude each other', () => {
    expect(codes([q([
      { id: 'a', title: '', choices: [{ id: 'l', next: ['b'] }, { id: 'r', next: ['c'] }] },
      { id: 'b', title: '', next: ['d'] }, { id: 'c', title: '', next: ['d'] },
      { id: 'd', title: '', after: ['b', 'c'], end: 'done' }])])).toEqual(['trap:', 'unreachable:d'])
  })
  test('finds an item used twice, quests that wait for each other, and an ending nobody can reach', () => {
    expect(codes([q([{ id: 'a', title: '', gives: { key: 1 }, next: ['b'] }, { id: 'b', title: '', takes: { key: 1 }, next: ['c'] },
      { id: 'c', title: '', takes: { key: 1 }, end: 'done' }])])).toEqual(['trap:', 'unreachable:c'])
    const wait = (id: string, other: string) => ({ ...q(chain([{ id: 'x', title: '' }]), { needs: { flag: 'quest:' + other } }), id })
    expect(codes([wait('a', 'b'), wait('b', 'a')])).toEqual(['never-starts:', 'never-starts:'])
    expect(codes([q(chain([{ id: 'x', title: '' }])), wait('z', 'q:burned')])).toContain('fact:')
  })
  test('a flag only the other route sets is a trap; a flag the game sets is not', () => {
    const steps = (flag: string): QuestGraph['steps'] => [
      { id: 'a', title: '', choices: [{ id: 'l', sets: ['left'], next: ['b'] }, { id: 'r', next: ['b'] }] },
      { id: 'b', title: '', when: { flag }, end: 'done' }]
    expect(codes([q(steps('left'))])).toEqual(['trap:'])
    expect(codes([q(steps('boss'))])).toEqual([])
    expect(codes([q(steps('bos'))], { facts: ['boss'] })).toEqual(['fact:'])
    expect(codes([q([{ id: 'a', title: '', sets: ['x'], next: ['b'] }, { id: 'b', title: '', needs: { not: { flag: 'x' } }, end: 'done' }])])).toEqual(['trap:', 'unreachable:b'])
  })
  test('finds bad links, places, ids and reserved flags, and warns about empty choices and leads left open', () => {
    expect(codes([q([{ id: 'a', title: '', at: 'moon', next: ['zz'] }])], { places: ['town'] })).toEqual(['link:a', 'place:a'])
    expect(codes([q([{ id: 'a', title: '', sets: ['quest:b'], end: 'x' }, { id: 'a', title: '' }])])).toEqual(expect.arrayContaining(['id:a', 'shape:a']))
    expect(codes([q([{ id: 'a', title: '', end: 'x', choices: [{ id: 'y', label: 'Yes' }, { id: 'n', label: 'No' }] }])])).toEqual(['same-result:a'])
    expect(codes([q([{ id: 'a', title: '', next: ['b', 'c'] }, { id: 'b', title: '' }, { id: 'c', title: '', end: 'x' }])])).toEqual(['open-leads:'])
    expect(checkQuests([q([{ id: 'a', title: '', next: ['b', 'c'] }, { id: 'b', title: '' }, { id: 'c', title: '', end: 'x' }])]).ok).toBe(true)
  })
  test('the chart shows every way on', () => {
    expect(questChart(ferry)).toContain('s1 -->|"Nobody boarded"| s3')
    expect(questChart(ferry)).toContain('(["turned"])')
    expect(questChart(ferry)).not.toContain('tide')
  })

  test('lists what was done and answered, also after the end and in a save with a step that is gone', () => {
    const q: QuestGraph = { id: 'q', title: 'Q', steps: [{ id: 'a', title: 'A', next: ['b'] }, { id: 'b', title: 'B', choices: [{ id: 'yes', label: 'Yes', end: 'done' }] }] }
    const log = { paths: { q: [{ step: 'a' }, { step: 'gone' }, { step: 'b', choice: 'yes' }] }, ended: { q: 'done' } }
    expect(doneSteps(q, log).map(d => d.step.id + ':' + (d.choice?.label ?? ''))).toEqual(['a:', 'b:Yes'])
    expect(doneSteps(q, emptyQuestLog())).toEqual([])
  })

  const one = (id: string, steps: QuestGraph['steps'], more: Partial<QuestGraph> = {}): QuestGraph => ({ id, title: id, auto: true, steps, ...more })
  test('an item nobody has counts as none, for the game and the checker alike', () => {
    const quests = [one('a', [{ id: 's', title: 'S', choices: [{ id: 'take', gives: { key: 1 }, next: ['t'] }, { id: 'leave', next: ['u'] }] }, { id: 't', title: 'T', takes: { key: 1 }, end: 'in' }, { id: 'u', title: 'U', needs: { metric: 'item:key', lte: 0 }, end: 'out' }])]
    expect(checkQuests(quests, { facts: [] }).ok).toBe(true)
    let { log } = advanceQuests(quests, emptyQuestLog())
    log = (finishStep(quests, log, 'a', 's', 'leave') as { log: QuestLog }).log
    expect(finishStep(quests, log, 'a', 'u').ok).toBe(true)
  })
  test('a step and its choice cannot both spend the only key', () => {
    const quests = [one('a', [{ id: 'g', title: 'G', gives: { key: 1 }, next: ['s'] }, { id: 's', title: 'S', takes: { key: 1 }, choices: [{ id: 'x', takes: { key: 1 }, end: 'd' }] }])]
    let { log } = advanceQuests(quests, emptyQuestLog())
    log = (finishStep(quests, log, 'a', 'g') as { log: QuestLog }).log
    expect(finishStep(quests, log, 'a', 's', 'x')).toMatchObject({ ok: false, reason: 'missing' })
    expect(checkQuests(quests, { facts: [] }).problems[0]).toMatchObject({ code: 'trap' })
  })
  test('warns when another quest can end in a way that blocks a step, and stays quiet when every way out is covered', () => {
    const thief = one('thief', [{ id: 'c', title: 'C', choices: [{ id: 'free', sets: ['free'], end: 'spared' }, { id: 'jail', sets: ['jailed'], end: 'jailed' }] }])
    const warned = (quests: QuestGraph[]) => checkQuests(quests, { facts: ['boss'] }).problems.filter(p => p.code === 'other-quest').map(p => p.quest + ':' + (p.step ?? ''))
    expect(warned([thief, one('b', [{ id: 'u', title: 'U', needs: { flag: 'free' }, end: 'd' }])])).toEqual(['b:u'])
    expect(warned([thief, one('b', [{ id: 'u', title: 'U', needs: { any: [{ flag: 'free' }, { flag: 'quest:thief:jailed' }] }, end: 'd' }])])).toEqual([])
    expect(warned([thief, one('b', [{ id: 'u', title: 'U', choices: [{ id: 'x', needs: { flag: 'free' }, end: 'd' }, { id: 'y', when: { flag: 'boss' }, end: 'e' }] }])])).toEqual([])
    expect(warned([thief, one('b', [{ id: 'u', title: 'U', end: 'd' }], { needs: { flag: 'free' } })])).toEqual([])
    const key = one('a', [{ id: 'g', title: 'G', gives: { key: 1 }, end: 'd' }]), use = (id: string, n = 1) => one(id, [{ id: 'u', title: 'U', takes: { key: n }, end: 'd' }])
    expect(warned([key, use('b')])).toEqual([])
    expect(warned([key, use('b', 2)])).toEqual(['b:u'])
    expect(warned([key, use('b'), use('c')])).toEqual(['c:'])
  })
  test('a fight listed before a certain way out can still be won first', () => {
    const quests = [one('a', [{ id: 'f', title: 'F', sets: ['late'], next: ['s'] }, { id: 's', title: 'S', choices: [{ id: 'early', when: { flag: 'boss' }, end: 'won' }, { id: 'after', when: { flag: 'late' }, end: 'lost' }, { id: 'never', when: { flag: 'late' }, end: 'x' }] }])]
    expect(checkQuests(quests, { facts: ['boss'] }).problems.map(p => p.message)).toEqual(['choice "never" can never be taken'])
  })
})
