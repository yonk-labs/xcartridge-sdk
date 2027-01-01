// Change pixel cost only after a sustained trend, and rarely: a new size stops the game for a moment. Apply resize at a
// frame boundary. A screen shows when a frame was late, never how much room was left, so nothing here climbs past the
// budget to find out. If the lowest ratio is no faster, the screen itself is slow (30 Hz to save power, or 50 Hz). That
// pace then counts as healthy and sharpness comes back. Anything well below that pace still lowers the ratio.
export function resolutionController(maxDpr = 2, windowSize = 45, { least = 1, pixels = Infinity, slowFrames = 0 }: {
  /** The lowest ratio it may go to. Below 1 a picture is softer than the screen, which a drawn 3D scene can stand. */
  least?: number
  /** About how many pixels to draw at most, unless `least` needs more. Give `ratio` the size of the canvas too, and a large window gets a lower ratio. */
  pixels?: number
  /** Optional shorter response to consecutive frames slower than 15 FPS. Zero uses only the normal window. */
  slowFrames?: number
} = {}) {
  if (!Number.isFinite(maxDpr) || maxDpr < 1 || !Number.isSafeInteger(windowSize) || windowSize < 1 || !(least > 0 && least <= 1) || !(pixels > 0) || !Number.isSafeInteger(slowFrames) || slowFrames < 0)
    throw Error('Invalid resolution policy')
  const cap = Math.min(2,maxDpr)
  let dpr = cap, top = cap, slow = 0, frames = 0, sum = 0, healthy = 0, late = 0, before = 0, pace = 0, wait = 3, climbed = false, lowered = false
  return {
    /** The ratio to use on a screen of this pixel ratio. `area` is the width times the height of the canvas in CSS pixels. */
    ratio(device: number, area?: number) {
      const sharp = Math.max(1,device)
      if (area && area > 0) {
        const most = Math.min(cap,sharp,Math.max(least,Math.floor(Math.sqrt(pixels / area) * 4) / 4))
        // Another window, another ceiling. Whoever had to come down stays down.
        if (most !== top) { dpr = lowered ? Math.min(dpr,most) : most; top = most }
      }
      return Math.min(dpr,sharp)
    },
    sample(ms: number) {
      if (!Number.isFinite(ms) || ms <= 0) return false
      // One long stall, such as coming back to the tab, is not a trend.
      sum += Math.min(ms,50)
      frames++
      slow = ms > 1000 / 15 ? slow + 1 : 0
      // At five FPS a 45-frame window takes nine seconds. Count only consecutive stalls.
      const urgent = slowFrames > 0 && slow >= slowFrames && dpr > least
      if (frames < windowSize && !urgent) return false
      const mean = urgent ? 50 : sum / frames
      if (urgent) slow = 0
      const prev = dpr
      frames = sum = 0
      if (mean < 17.2) pace = 0
      healthy = mean < Math.max(17.2,pace * 1.05) ? healthy+1 : 0
      late = mean > Math.max(18.5,pace * 1.15) ? late+1 : 0
      // A few late frames, such as after a door, pass. Two stretches of them do not, and one that is far too slow does not either.
      if (late > 1 || late && mean > Math.max(25,pace * 1.3)) {
        if (dpr >= top) before = mean
        if (dpr > least) {
          dpr = Math.max(least,dpr-.25); lowered = true
          // A step up that did not last is tried again later and later, so fights and calm in turn do not change the picture every time.
          if (climbed) wait = Math.min(wait * 4,400)
          climbed = false
        }
        // No screen is slower than about 24 Hz, so anything above that is the device.
        else if (cap > 1 && mean < 42 && mean > before * .95) { pace = mean; dpr = top; lowered = false }
        late = 0
      }
      if (healthy >= wait) { healthy = 0; if (dpr < top) { dpr = Math.min(top,dpr+.25); climbed = true; lowered = dpr < top } }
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
/** Limit animation behind a menu while input still runs every frame. In reduced motion
 *  draw once. Call invalidate after a resize, a scene change or new art arriving. */
export function menuAnimation(fps = 20) {
  const due = idlePolicy(fps)
  let dirty = true, wasStill = false
  return {
    invalidate() { dirty = true },
    draw(now: number, still: boolean) {
      const changed = dirty || still !== wasStill
      dirty = false
      wasStill = still
      return still ? changed : due(now, false, changed)
    },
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
