import { describe, expect, it } from 'vitest'
import { acquire, buildModifiers, canAcquire, emptyBuild } from './build.js'
import type { BuildSource } from './types.js'

const defs: BuildSource[] = [
  { id: 'ember', kind: 'relic', tags: ['fire'], mods: [{ stat: 'atk', op: 'add', value: 2 }] },
  { id: 'scorch', kind: 'card', tags: ['fire'], mods: [{ stat: 'atk', op: 'mul', value: 2 }] },
  { id: 'ring', kind: 'relic', tags: ['ice'], mods: [{ stat: 'def', op: 'add', value: 1 }], maxStacks: 2 },
]

describe('build state', () => {
  it('starts empty', () => {
    expect(emptyBuild()).toEqual({ acquired: [], stacks: {} })
  })

  it('acquires a source and counts the stack', () => {
    const s = acquire(emptyBuild(), 'ember', defs)
    expect(s).toEqual({ acquired: ['ember'], stacks: { ember: 1 } })
  })

  it('does not mutate the input state', () => {
    const before = emptyBuild()
    acquire(before, 'ember', defs)
    expect(before).toEqual({ acquired: [], stacks: {} })
  })

  it('preserves acquisition order across kinds', () => {
    let s = emptyBuild()
    for (const id of ['scorch', 'ember', 'scorch']) s = acquire(s, id, defs)
    expect(s.acquired).toEqual(['scorch', 'ember', 'scorch'])
    expect(s.stacks).toEqual({ scorch: 2, ember: 1 })
  })

  it('refuses to exceed maxStacks and reports it via canAcquire', () => {
    let s = emptyBuild()
    s = acquire(s, 'ring', defs)
    s = acquire(s, 'ring', defs)
    expect(canAcquire(s, 'ring', defs)).toBe(false)
    expect(acquire(s, 'ring', defs)).toBe(s)
  })

  it('treats an absent maxStacks as unlimited', () => {
    let s = emptyBuild()
    for (let i = 0; i < 5; i++) s = acquire(s, 'ember', defs)
    expect(canAcquire(s, 'ember', defs)).toBe(true)
    expect(s.stacks.ember).toBe(5)
  })

  it('throws on an unknown source id', () => {
    expect(() => acquire(emptyBuild(), 'nope', defs)).toThrow('builds: unknown source "nope"')
  })

  it('emits modifier sources in acquisition order for composeEffects', () => {
    let s = emptyBuild()
    s = acquire(s, 'ember', defs)
    s = acquire(s, 'scorch', defs)
    expect(buildModifiers(defs, s)).toEqual([
      { source: 'ember', mods: [{ stat: 'atk', op: 'add', value: 2 }] },
      { source: 'scorch', mods: [{ stat: 'atk', op: 'mul', value: 2 }] },
    ])
  })
})
