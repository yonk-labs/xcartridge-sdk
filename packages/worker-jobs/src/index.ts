export type Job = Readonly<{ id: number; revision: number }>

/** One gate per independent stream of replaceable requests. Keep it across scene resets. */
export function latestJob() {
  let sequence = 0
  let active: Job | undefined
  return {
    start(revision: number): Job {
      active = Object.freeze({ id: ++sequence, revision })
      return active
    },
    cancel() { active = undefined },
    accept(reply: Job, currentRevision: number): boolean {
      if (!active || active.id !== reply.id) return false
      const valid = active.revision === reply.revision && reply.revision === currentRevision
      active = undefined
      return valid
    },
  }
}
