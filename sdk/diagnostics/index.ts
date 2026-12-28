export type Metric = 'frame' | 'sim' | 'input' | 'pause' | 'hud' | 'heap' | 'dropped' | 'voices'
/** Creates a fixed-size timing recorder whose export returns totals, p50, p95 and max for each metric. */
export function diagnostics(capacity = 2048) {
  if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 100000) throw Error('Invalid ring capacity')
  const buffers = new Map<Metric,{ count: number; values: number[] }>()
  return {
    sample(name: Metric, ms: number) {
      if (!Number.isFinite(ms) || ms < 0) throw Error('Invalid measurement')
      const ring = buffers.get(name) ?? { count: 0, values: [] as number[] }
      ring.values[ring.count++ % capacity] = ms
      buffers.set(name,ring)
    },
    export() {
      return Object.fromEntries([...buffers].map(([name,ring]) => {
        const sorted = ring.values.slice().sort((a,b) => a-b)
        const quantile = (p: number) => sorted[Math.ceil(sorted.length*p)-1]
        return [name,{ total: ring.count, retained: sorted.length, p50: quantile(.5), p95: quantile(.95), max: quantile(1) }]
      }))
    },
  }
}
// Tap to visible result, unlike timing the handler. Pass event.timeStamp, which
// starts at the touch and so includes any wait for a busy main thread. The timer
// after the frame callback lands once that frame's layout and paint have run.
// Frame callbacks stop in a hidden page, so those samples are dropped.
export function afterPaint(startMs: number, done: (ms: number) => void) {
  requestAnimationFrame(() => setTimeout(() => {
    const ms = performance.now() - startMs
    if (ms >= 0 && ms < 10000) done(ms)
  },0))
}
