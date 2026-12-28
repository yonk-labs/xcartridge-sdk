export type Award<T> = {
  id: string
  name: string
  goal: number
  progress: (state: T) => number
  /** False keeps the award locked, for example in free play. Progress still shows. */
  eligible?: (state: T) => boolean
}
// Only the caller settles rewards. Persist the new ledger and payout together.
export function achievements<T>(defs: readonly Award<T>[]) {
  const ids = new Set(defs.map((d) => d.id))
  if (
    ids.size !== defs.length ||
    !defs.every(
      (d) => d.id && d.name && Number.isSafeInteger(d.goal) && d.goal > 0,
    )
  )
    throw Error('Invalid awards')
  return (state: T, prior: readonly string[]) => {
    if (
      new Set(prior).size !== prior.length ||
      prior.some((id) => !ids.has(id))
    )
      throw Error('Invalid award history')
    const earned = [...prior],
      added: string[] = []
    const rows = defs.map(({ id, name, goal, progress, eligible }) => {
      const n = progress(state)
      if (!Number.isFinite(n) || n < 0) throw Error('Bad progress')
      if (n >= goal && !earned.includes(id) && (eligible?.(state) ?? true)) {
        added.push(id)
        earned.push(id)
      }
      const unlocked = earned.includes(id)
      return {
        id,
        name,
        goal,
        unlocked,
        count: unlocked ? goal : Math.min(goal, Math.floor(n)),
      }
    })
    return { earned, added, rows }
  }
}
