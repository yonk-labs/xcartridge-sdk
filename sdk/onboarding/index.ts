export type Lesson = {
  id: string
  prompt: string
  requires?: readonly string[]
}
/** Returns helpers that give the next available lesson, mark one complete and validate saved progress. */
export function guide(steps: readonly Lesson[]) {
  const known = new Set<string>()
  for (const step of steps) {
    if (
      !step.id ||
      !step.prompt ||
      known.has(step.id) ||
      step.requires?.some((id) => !known.has(id))
    )
      throw Error('Invalid lesson sequence')
    known.add(step.id)
  }
  const available = (done: readonly string[]) =>
    steps.filter(
      (d) =>
        !done.includes(d.id) &&
        d.requires?.every((k) => done.includes(k)) !== false,
    )
  return {
    next: (done: readonly string[]) => available(done)[0],
    complete(done: readonly string[], id: string) {
      return available(done).some((d) => d.id === id)
        ? [...done, id]
        : [...done]
    },
    valid: (done: unknown): done is string[] =>
      Array.isArray(done) &&
      new Set(done).size === done.length &&
      done.every(
        (id) =>
          known.has(id) &&
          steps
            .find((s) => s.id === id)
            ?.requires?.every((k) => done.includes(k)) !== false,
      ),
  }
}
