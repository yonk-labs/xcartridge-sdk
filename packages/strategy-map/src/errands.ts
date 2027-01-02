// Orders that are paid for now and take effect later: an envoy, a building, a shipment, recruits. What they cost is out of the purse from the
// start, so nobody can spend it twice while it is on its way. When it cannot take effect any more, all of it comes back.
export type Stock = Record<string, number>
export type Errand<T> = {
  order: T
  /** What was paid for it, and comes back when it is called off. */
  paid: Stock
  /** How much time it still takes. */
  left: number
}

const good = (n: number) => { if (!Number.isFinite(n) || n < 0) throw Error(`An errand costs and takes 0 or more, and not ${n}`); return n }
/** True when the purse has all of it. */
export const canPay = (purse: Stock, cost: Stock) => Object.entries(cost).every(([k, n]) => (Object.hasOwn(purse, k) ? purse[k] : 0) >= good(n))
const give = (purse: Stock, paid: Stock) => { for (const [k, n] of Object.entries(paid)) purse[k] = (Object.hasOwn(purse, k) ? purse[k] : 0) + n }

/** Pays for an order and sends it on its way. Null when the purse does not have it, and then nothing changes. */
export function commission<T>(errands: Errand<T>[], purse: Stock, order: T, cost: Stock, time: number): Errand<T> | null {
  good(time); if (!canPay(purse, cost)) return null
  for (const [k, n] of Object.entries(cost)) if (n) purse[k] -= n
  const errand = { order, paid: { ...cost }, left: time }; errands.push(errand)
  return errand
}

/** Calls one off and gives back what it cost. False when it is over already, so nothing comes back twice. Hand it the one in the list: after a
 *  save was loaded, one you kept elsewhere is only a copy. */
export function callOff<T>(errands: Errand<T>[], purse: Stock, errand: Errand<T>): boolean {
  const i = errands.indexOf(errand); if (i < 0) return false
  errands.splice(i, 1); give(purse, errand.paid)
  return true
}

/** Time goes by. Gives back the orders that take effect now, in the order they were given, and those that no longer can. The cost of those is back
 *  in the purse. `stalled` holds one up, such as an envoy on a road that is cut. `valid` is asked once an order arrives: the world may have
 *  changed since. Do not ask it whether there is money for it, because it is paid for. Do what the order does in `apply`: it runs before the next
 *  one is asked, so two that arrive together cannot both take the same plot. */
export function passTime<T>(errands: Errand<T>[], purse: Stock, time: number, { stalled, valid, apply }: { stalled?: (order: T) => boolean; valid?: (order: T) => boolean; apply?: (order: T) => void } = {}): { done: T[]; refused: T[] } {
  good(time)
  const done: T[] = [], refused: T[] = [], due = errands.filter(e => !stalled?.(e.order) && (e.left = Math.max(0, e.left - time)) < 1e-9)
  for (const e of due) {
    // One of the others may have called it off.
    if (!errands.includes(e)) continue
    const good = !valid || valid(e.order), i = errands.indexOf(e); if (i < 0) continue
    if (good) { errands.splice(i, 1); done.push(e.order); apply?.(e.order) } else { callOff(errands, purse, e); refused.push(e.order) }
  }
  return { done, refused }
}
