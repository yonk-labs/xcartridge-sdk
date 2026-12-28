/** Validates a bug or idea report and returns it with the message trimmed, or throws. */
export function feedback(
  kind: 'bug' | 'idea',
  message: string,
  build: string,
  diagnostics?: Record<string, string | number | boolean>,
) {
  if (
    !['bug', 'idea'].includes(kind) ||
    !message.trim() ||
    message.length > 1200 ||
    !build ||
    build.length > 100
  )
    throw Error('Invalid report')
  if (
    diagnostics &&
    (Object.keys(diagnostics).length > 32 ||
      Object.values(diagnostics).some(
        (v) =>
          !(
            typeof v === 'boolean' ||
            Number.isFinite(v) ||
            (typeof v === 'string' && v.length <= 128)
          ),
      ))
  )
    throw Error('Invalid diagnostics')
  return {
    kind,
    message: message.trim(),
    build,
    ...(diagnostics ? { diagnostics: { ...diagnostics } } : {}),
  }
}
