import { describe, expect, it } from 'vitest'
import { createDraftRoom, currentDraftSlot, draftPlayer, editDraftQueue, chooseDraftPlayer, transferDraftSlot } from './draft-room.js'
import type { Player } from './types.js'

const pool: Player[] = [
  { id: 'g1', name: 'Guard 1', age: 20, rating: 90, potential: 95, position: 'G' },
  { id: 'g2', name: 'Guard 2', age: 20, rating: 80, potential: 90, position: 'G' },
  { id: 'c1', name: 'Center 1', age: 20, rating: 70, potential: 85, position: 'C' },
  { id: 'c2', name: 'Center 2', age: 20, rating: 60, potential: 80, position: 'C' },
  { id: 'g3', name: 'Guard 3', age: 20, rating: 50, potential: 75, position: 'G' },
  { id: 'g4', name: 'Guard 4', age: 20, rating: 40, potential: 70, position: 'G' },
]
const room = () => createDraftRoom(['a', 'b'], pool, { rounds: 3, minimums: { G: 1, C: 1 } })
const take = (r: ReturnType<typeof room>, id: string) => {
  const result = draftPlayer(r, currentDraftSlot(r)!.owner, id, currentDraftSlot(r)!.id)
  if (!result.ok) throw new Error(result.reason)
  return result.value
}

describe('draft rooms', () => {
  it('creates snake and linear orders and rejects impossible supply before drafting', () => {
    expect(room().order.map(s => s.owner)).toEqual(['a', 'b', 'b', 'a', 'a', 'b'])
    expect(createDraftRoom(['a', 'b'], pool, { rounds: 2, mode: 'linear' }).order.map(s => s.owner)).toEqual(['a', 'b', 'a', 'b'])
    expect(() => createDraftRoom(['a', 'b'], pool.filter(p => p.id !== 'c2'), { rounds: 2, minimums: { C: 1 } })).toThrow(/supply/)
    expect(() => createDraftRoom(['a', 'a'], pool, { rounds: 1 })).toThrow()
    expect(() => createDraftRoom(['a', 'b'], pool, { rounds: NaN })).toThrow()
  })

  it('guards turn, stale pick, duplicate player and other teams positional supply without mutation', () => {
    const initial = room(), before = JSON.stringify(initial)
    expect(draftPlayer(initial, 'b', 'g1', initial.order[0].id)).toMatchObject({ ok: false, reason: 'NOT ON THE CLOCK' })
    expect(draftPlayer(initial, 'a', 'g1', 'old-slot')).toMatchObject({ ok: false, reason: 'STALE DRAFT PICK' })
    expect(JSON.stringify(initial)).toBe(before)
    let r = take(initial, 'c1')
    r = take(r, 'g1'); r = take(r, 'g2')
    // A already owns a center; the only remaining one must stay for B.
    expect(draftPlayer(r, 'a', 'c2', r.order[r.cursor].id)).toMatchObject({ ok: false, reason: 'POSITION SUPPLY RESERVED' })
    expect(draftPlayer(r, 'a', 'c1', r.order[r.cursor].id)).toMatchObject({ ok: false, reason: 'PLAYER NOT AVAILABLE' })
    r = take(r, 'g3'); r = take(r, 'g4')
    expect(chooseDraftPlayer(r)).toBe('c2')
  })

  it('persists queues, prunes every queue after a pick, and resumes exactly after JSON round-trip', () => {
    let r = room()
    const a = editDraftQueue(r, 'a', ['c2', 'g1'])
    const b = a.ok && editDraftQueue(a.value, 'b', ['c2'])
    if (!b || !b.ok) throw new Error('queue failed')
    r = take(b.value, 'c2')
    expect(r.queues).toEqual({ a: ['g1'], b: [] })
    const finish = (start: typeof r) => {
      while (currentDraftSlot(start)) start = take(start, chooseDraftPlayer(start)!)
      return start
    }
    const done = finish(r)
    expect(finish(JSON.parse(JSON.stringify(r)))).toEqual(done)
    expect(done.status).toBe('complete')
    expect(new Set(done.selections.map(s => s.playerId)).size).toBe(6)
    for (const team of ['a', 'b']) {
      expect(done.selections.filter(s => s.teamId === team).map(s => pool.find(p => p.id === s.playerId)!.position)).toContain('C')
    }
    expect(draftPlayer(done, 'a', 'g1', 'old')).toMatchObject({ ok: false, reason: 'DRAFT COMPLETE' })
  })

  it('uses stable traded slot ownership and refuses transfers that strand minimums', () => {
    const r = room(), slot = r.order[0]
    const traded = transferDraftSlot(r, slot.id, 'b')
    expect(traded.ok).toBe(true)
    if (!traded.ok) return
    expect(traded.value.order[0]).toMatchObject({ originalTeam: 'a', owner: 'b', id: slot.id })
    expect(transferDraftSlot(traded.value, r.order[3].id, 'b')).toMatchObject({ ok: false, reason: 'ROSTER MINIMUMS BLOCK TRANSFER' })
    const picked = take(traded.value, 'g1')
    expect(transferDraftSlot(picked, slot.id, 'a')).toMatchObject({ ok: false, reason: 'PICK ALREADY USED' })
  })
})
