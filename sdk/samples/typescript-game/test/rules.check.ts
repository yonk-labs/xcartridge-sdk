// Headless rules test: no browser, no storage. Run it with `npm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Command } from '@xcartridge/contracts'
import { makeRng } from '@xcartridge/runtime'
import { replay } from '@xcartridge/testkit'
import { GOAL, manifest, night, over, type Night } from '../src/rules.js'

const commands = (...types: string[]): Command[] =>
  types.map((type, i) => ({ tick: i + 1, seq: 0, type, args: null }))

test('the same seed and commands always give the same night', () => {
  const moves = commands('cast', 'cast', 'stow', 'cast')
  const first = replay(manifest, night, 1, moves, moves.length)
  assert.deepEqual(replay(manifest, night, 1, moves, moves.length), first)
  const state = first.state as Night
  assert.equal(state.hour, 4)
  assert.equal(state.stowed, 6)
})

test('you cannot stow an empty net', () => {
  assert.throws(() => replay(manifest, night, 7, commands('stow'), 1), /illegal move/)
})

// Balance check: stowing at a sensible size beats pressing buttons without thinking.
type Player = (s: Night, turn: number, seed: number) => 'cast' | 'stow'
const stowAt = (size: number): Player => s => s.hold >= Math.min(size, GOAL - s.stowed) ? 'stow' : 'cast'
const careless: Player = (s, turn, seed) => s.hold && makeRng(seed * 101 + turn)() < 0.5 ? 'stow' : 'cast'
const greedy = stowAt(GOAL)

function winRate(player: Player) {
  let won = 0
  for (let seed = 1; seed <= 1000; seed++) {
    let s = night.init(seed)
    for (let turn = 0; !over(s); turn++) s = night.step(s, commands(player(s, turn, seed)), 0)
    if (s.stowed >= GOAL) won++
  }
  return won / 1000
}

test('a sensible player wins clearly more often than a careless or greedy one', t => {
  const sensible = winRate(stowAt(6)), random = winRate(careless), all = winRate(greedy)
  t.diagnostic(`sensible ${sensible}, careless ${random}, greedy ${all}`)
  assert.ok(sensible > 0.75)
  assert.ok(sensible - random > 0.15)
  assert.ok(sensible - all > 0.15)
})
