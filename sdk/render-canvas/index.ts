// Change pixel cost only after a sustained trend. Apply resize at a frame boundary. If the lowest
// ratio is no faster, the screen itself is slow (30 Hz to save power, or 50 Hz). That pace then counts as
// healthy and sharpness comes back. Anything well below that pace still lowers the ratio.
export function resolutionController(maxDpr = 2, windowSize = 45, { least = 1, pixels = Infinity }: {
  /** The lowest ratio it may go to. Below 1 a picture is softer than the screen, which a drawn 3D scene can stand. */
  least?: number
  /** About how many pixels to start with. Give `ratio` the size of the canvas too, and a large window starts lower instead of slow. */
  pixels?: number
} = {}) {
  if (!Number.isFinite(maxDpr) || maxDpr < 1 || !Number.isSafeInteger(windowSize) || windowSize < 1 || !(least > 0 && least <= 1) || !(pixels > 0))
    throw Error('Invalid resolution policy')
  const cap = Math.min(2,maxDpr)
  let dpr = cap, top = cap, frames = 0, sum = 0, healthy = 0, before = 0, pace = 0, started = false, raised = false, wait = 3
  return {
    /** The ratio to use on a screen of this pixel ratio. `area` is the width times the height of the canvas in CSS pixels. */
    ratio(device: number, area?: number) {
      if (!started && area && area > 0) { started = true; top = dpr = Math.min(dpr,Math.max(1,device),Math.max(least,Math.floor(Math.sqrt(pixels / area) * 4) / 4)) }
      return Math.min(dpr,Math.max(1,device))
    },
    sample(ms: number) {
      if (!Number.isFinite(ms) || ms <= 0) return false
      // One long stall, such as coming back to the tab, is not a trend.
      sum += Math.min(ms,50)
      if (++frames < windowSize) return false
      const mean = sum / frames
      const prev = dpr
      frames = sum = 0
      if (mean < 17.2) pace = 0
      healthy = mean < Math.max(17.2,pace * 1.05) ? healthy+1 : 0
      if (mean > Math.max(18.5,pace * 1.15)) {
        if (dpr >= top) before = mean
        // A step up that did not hold is tried again later and later, not every few seconds.
        if (raised) wait = Math.min(wait * 4,200)
        if (dpr > least) dpr = Math.max(least,dpr-.25)
        // No screen is slower than about 24 Hz, so anything above that is the device.
        else if (cap > 1 && mean < 42 && mean > before * .95) { pace = mean; dpr = top }
      }
      if (healthy >= wait) { dpr = Math.min(cap,dpr+.25); healthy = 0 }
      raised = dpr > prev
      return dpr !== prev
    },
  }
}
// Skip identical frames. Changes and gameplay draw at once. While paused or
// behind a dialog, ambient animation drops to idleFps, or stops at zero.
export function idlePolicy(idleFps = 0) {
  if (!Number.isFinite(idleFps) || idleFps < 0 || idleFps > 60) throw Error('Invalid idle rate')
  let last = -Infinity
  return (nowMs: number, active: boolean, dirty = false) => {
    if (!active && !dirty && !(idleFps && nowMs - last >= 1000 / idleFps - 1)) return false
    last = nowMs
    return true
  }
}
/** Moves a centred label up until it covers none already in `taken`, adds it there and returns its y. Start with an
 *  empty `taken` for each frame or burst. */
export function stackLabel(taken: { x: number; y: number; width: number }[], label: { x: number; y: number; width: number }, height: number) {
  if (!(height > 0) || ![label.x, label.y, label.width].every(Number.isFinite)) throw Error('Invalid label')
  let y = label.y
  while (taken.some(t => Math.abs(t.x - label.x) < (t.width + label.width) / 2 && Math.abs(t.y - y) < height)) y -= height
  taken.push({ ...label, y })
  return y
}
/** Returns the value between `a` and `b` at `alpha`, clamped to 0..1. */
export const interpolate = (a: number,b: number,alpha: number) => a + (b-a) * Math.min(1,Math.max(0,alpha))
export type Variant = { url: string; width: number; height: number; hash: string }
/** Picks the smallest allowed image variant at least as wide as the target, else the widest, and returns it with an absolute URL. */
export function assetVariant(variants: readonly Variant[], targetWidth: number, origins: readonly string[], base: string) {
  const available = variants.filter(v => v.width > 0 && v.height > 0 && v.hash &&
    origins.includes(new URL(v.url,base).origin)).sort((a,b) => a.width-b.width)
  const chosen = available.find(v => v.width >= targetWidth) ?? available.at(-1)
  if (!chosen) throw Error('No allowed variant')
  return { ...chosen, url: new URL(chosen.url,base).href }
}
/** Runs `prepare` on every item, yielding to the event loop whenever the time budget is used, until done or aborted. */
export async function warmup<T>(items: Iterable<T>, prepare: (item:T) => void, signal: AbortSignal, budgetMs = 4) {
  let start = performance.now()
  for (const item of items) {
    signal.throwIfAborted()
    prepare(item)
    if (performance.now() - start >= budgetMs) {
      await new Promise<void>(resolve => setTimeout(resolve,0))
      start = performance.now()
    }
  }
}

// Frame one screen axis in CSS pixels. Apply offset to the camera projection,
// then use marker for an edge pointer if the target cannot fit beside the player.
export function frameObjective(player:number,target:number,min:number,max:number,targetInset=0) {
  if (![player,target,min,max,targetInset].every(Number.isFinite) || max < min || targetInset < 0)
    throw Error('Invalid objective viewport')
  const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v))
  // Extra space for the capture radius. If the entire circle cannot fit,
  // keep the real center visible before falling back to a beacon.
  const pad=Math.min(targetInset,(max-min)/2)
  const requested=clamp(target,min+pad,max-pad)-target
  const offset=clamp(requested,min-player,max-player)
  const marker=clamp(target+offset,min,max)
  return {offset, marker, clipped: Math.abs(target+offset-marker)>0.01}
}
