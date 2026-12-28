// The whole game, with no DOM. The screen and the tests both use this.
import type { Command, GameModule, Manifest } from '@xcartridge/contracts'
import { makeRng } from '@xcartridge/runtime'

export const manifest: Manifest = {
  id: 'night-catch', version: '0.1.0', saveVersion: 1,
  renderer: 'dom', offline: false,
  scheduler: 'turn', // Time moves only when the player decides.
  budgets: { initialJsKB: 100, maxDpr: 2 },
}
export const HOURS = 15, GOAL = 20

export type Night = {
  hour: number
  hold: number    // Caught, but a squall can still take it.
  stowed: number  // Safe.
  luck: number    // Random generator state, so a restored game draws the same fish.
  last: number | null // Fish in the last cast. 0 is a squall, null is a stow.
}

export const over = (s: Readonly<Night>) => s.stowed >= GOAL || s.hour >= HOURS

export const night: GameModule<Night, Night> = {
  init: seed => ({ hour: 0, hold: 0, stowed: 0, luck: seed, last: null }),
  legal: (s, c) => !over(s) && (c.type === 'cast' || (c.type === 'stow' && s.hold > 0)),
  step(s, [command]: readonly Command[]) {
    if (command.type === 'stow') {
      return { ...s, hour: s.hour + 1, stowed: s.stowed + s.hold, hold: 0, last: null }
    }
    const rng = makeRng(s.luck)
    const fish = rng() < 1 / 6 ? 0 : 1 + Math.floor(rng() * 5)
    return { ...s, hour: s.hour + 1, hold: fish ? s.hold + fish : 0, last: fish, luck: rng.state() }
  },
  project: s => ({ ...s }),
  encode: s => s,
  decode(raw) {
    const s = raw as Night
    if (!s || ![s.hour, s.hold, s.stowed, s.luck].every(Number.isSafeInteger)) throw Error('Unreadable save')
    return { ...s }
  },
}
