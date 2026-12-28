import { describe, expect, it } from 'vitest'
import { chain, type QuestGraph } from '../../quest-graph/src/index.js'
import { checkPlaces, reachableNow, routeTo, rowsNow, thingsNow, walkableNow, type StoryMap, type StoryWorld } from './story-map.js'

const town: StoryMap = { id: 'town', walls: '#~', rows: ['#######', '#..#..#', '#..#..#', '#######'], things: [
  { id: 'elder', kind: 'person', x: 1, y: 1, solid: true }, { id: 'down', kind: 'stairs', x: 2, y: 2, to: { map: 'cave', at: 'up' } },
  { id: 'smith', kind: 'person', x: 5, y: 1, solid: true, needs: { flag: 'forge' } }],
  patches: [{ x: 3, y: 2, needs: { flag: 'forge' }, rows: ['.'] }] }
const cave: StoryMap = { id: 'cave', walls: '#~', rows: ['#####', '#...#', '#####'], things: [
  { id: 'up', kind: 'stairs', x: 1, y: 1, to: { map: 'town', at: 'down' } }, { id: 'rat', kind: 'foe', x: 2, y: 1, solid: true, clears: true, needs: { not: { flag: 'rat' } } }, { id: 'hearth', kind: 'hearth', x: 3, y: 1 }] }
const world: StoryWorld = { maps: [town, cave], start: { map: 'town', x: 2, y: 1 } }
const quest: QuestGraph = { id: 'main', title: 'Light it', auto: true, steps: chain([
  { id: 'ask', title: 'Ask', at: 'town/elder' }, { id: 'fight', title: 'Fight', at: 'cave/rat', when: { flag: 'rat' } }, { id: 'light', title: 'Light', at: 'cave/hearth', sets: ['forge'] }, { id: 'thank', title: 'Thank', at: 'town/smith' }]) }

describe('story map', () => {
  it('changes an old place when the story does, without saving anything', () => {
    expect(thingsNow(town, {}).map(t => t.id)).toEqual(['elder', 'down'])
    expect(thingsNow(town, { flags: ['forge'] }).map(t => t.id)).toContain('smith')
    expect(rowsNow(town, {})[2]).toBe('#..#..#')
    expect(rowsNow(town, { flags: ['forge'] })[2]).toBe('#.....#')
    expect(town.rows[2]).toBe('#..#..#')
  })
  it('walks beside a solid thing, onto an open one, and says when there is no way', () => {
    expect(routeTo(town, {}, { x: 2, y: 1 }, { x: 1, y: 1 })).toEqual([])
    expect(routeTo(town, {}, { x: 2, y: 1 }, { x: 2, y: 2 })).toEqual([{ x: 2, y: 2 }])
    expect(routeTo(town, {}, { x: 2, y: 1 }, { x: 4, y: 1 })).toBeNull()
    expect(routeTo(town, { flags: ['forge'] }, { x: 2, y: 1 }, { x: 5, y: 1 })).toHaveLength(4)
    expect(walkableNow(town, {})({ x: 99, y: 1 })).toBe(false)
    // a foe in the corridor blocks the walk but not the check
    expect(routeTo(cave, {}, { x: 1, y: 1 }, { x: 3, y: 1 })).toBeNull()
    expect(reachableNow(world, {})).toContain('cave/hearth')
  })
  it('passes a story that can be walked', () => {
    expect(checkPlaces(world, [quest])).toEqual([])
  })
  it('names a step whose place is missing, not there yet, or walled off, and when', () => {
    const wrong = (at: string, i = 0) => checkPlaces(world, [{ ...quest, steps: quest.steps.map((s, k) => k === i ? { ...s, at } : s) }])[0]
    expect(wrong('town/nobody')).toMatchObject({ step: 'ask', message: 'town/nobody does not exist', after: [] })
    expect(wrong('town/smith', 2)).toMatchObject({ step: 'light', message: 'town/smith is not there yet', after: ['main/ask', 'main/fight'] })
    const walled = { ...world, maps: [{ ...town, patches: [] }, cave] }
    expect(checkPlaces(walled, [quest])[0]).toMatchObject({ step: 'thank', message: 'town/smith cannot be reached' })
    expect(checkPlaces({ ...world, maps: [town] }, [quest]).some(p => /leads to cave/.test(p.message))).toBe(true)
  })
  it('names a map rule that nothing can make true, when it knows the facts', () => {
    const typo = { ...world, maps: [{ ...town, patches: [{ x: 3, y: 2, needs: { all: [{ flag: 'forgee' }, { flag: 'quest:main:done' }] }, rows: ['.'] }] }, cave] }
    expect(checkPlaces(typo, [quest], {}, { facts: ['rat'] }).map(p => p.message)).toContain('town/patch 1 waits for forgee, which nothing sets')
    expect(checkPlaces(world, [quest], {}, { facts: ['rat'] })).toEqual([])
    expect(checkPlaces(world, [quest], {}, { facts: [] })[0].message).toBe('cave/rat waits for rat, which nothing sets')
  })
  it('looks at the maps down every branch', () => {
    const fork: QuestGraph = { id: 'fork', title: 'Fork', auto: true, steps: [
      { id: 'pick', title: 'Pick', choices: [{ id: 'good', next: ['a'] }, { id: 'bad', next: ['b'] }] }, { id: 'a', title: 'A', at: 'town/elder', end: 'done' }, { id: 'b', title: 'B', at: 'town/ghost', end: 'done' }] }
    expect(checkPlaces(world, [fork])).toEqual([{ quest: 'fork', step: 'b', message: 'town/ghost does not exist', after: ['fork/pick:bad'] }])
  })

  const ghost = { id: 'z', title: 'Z', at: 'town/ghost', end: 'done' }
  const seen = (steps: QuestGraph['steps'], more: Partial<QuestGraph> = {}, others: QuestGraph[] = []) => checkPlaces(world, [{ id: 'q', title: 'Q', auto: true, steps, ...more }, ...others]).map(p => p.message)
  it('walks on past what the game must supply, whatever shape the rule has', () => {
    const wanted = ['town/ghost does not exist']
    expect(seen([{ id: 'a', title: 'A', takes: { rope: 2 }, next: ['z'] }, ghost])).toEqual(wanted)
    expect(seen([ghost], { needs: { flag: 'day-two' } })).toEqual(wanted)
    expect(seen([{ id: 'a', title: 'A', sets: ['f'], next: ['b'] }, { id: 'b', title: 'B', needs: { any: [{ not: { flag: 'f' } }, { flag: 'boss' }] }, next: ['z'] }, ghost])).toEqual(wanted)
    expect(seen([{ id: 'a', title: 'A', sets: ['x'], next: ['b'] }, { id: 'b', title: 'B', choices: [{ id: 'n', needs: { not: { flag: 'x' } }, end: 'no' }, { id: 'y', next: ['c'] }] },
      { id: 'c', title: 'C', choices: [{ id: '1', end: 'e' }, { id: '2', end: 'e2' }, { id: '3', next: ['z'] }] }, ghost])).toEqual(wanted)
  })
  it('does not believe what another quest has yet to do, and says when it never got to a step', () => {
    const first = { id: 'a', title: 'A', at: 'town/elder', when: { flag: 'quest:b' }, next: ['s'] }, smith = { id: 's', title: 'S', at: 'town/smith', end: 'done' }
    const other: QuestGraph = { id: 'b', title: 'B', auto: true, steps: [{ id: 'light', title: 'Light', at: 'cave/hearth', sets: ['forge'], end: 'done' }] }
    expect(seen([first, smith], {}, [other])).toEqual([])
    expect(seen([{ id: 'a', title: 'A', needs: { all: [{ flag: 'quest:q' }] }, next: ['s'] }, smith])).toEqual(['the walk never got to this step, so its place is not checked'])
  })
})
