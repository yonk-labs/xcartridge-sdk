import type { FpsState } from '../../packages/fps-core/src/fps.js'

/** A shield, for `new Path2D(SHIELD)` on a canvas or a `<path>` in a view box of 24 by 24. It means cover, for the player and for foes. */
export const SHIELD = 'M12 1.5 21 5v6.5c0 5.2-3.7 9-9 11-5.3-2-9-5.8-9-11V5z'
const BODY = ['M12 2a2.6 2.6 0 1 1 0 5.2A2.6 2.6 0 0 1 12 2M9 8.2h6l1.2 6.6-1.7.4-.8-3.4V23h-1.6v-6h-.2v6h-1.6V11.8l-.8 3.4-1.7-.4z',
  'M10 5.5a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2M7.6 11.6h4.6l5.4 2.2-.6 1.7-4.6-1.3v2.6l5.2.5V23h-2v-3.6l-5-.3L8.4 23H3.6v-1.8h3.7z',
  'M19.4 13a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8M16.4 16l-.2 4.4h5v1.4h-7L2 22.4v-1.8l8.4-1.6z']
const WORD = ['Standing', 'Kneeling', 'Lying down']

/** A small sign that shows how the player stands and whether they are covered. Put `element` anywhere in your HUD and call `show` often enough,
 *  such as ten times a second, with what `coverNow` and `shotBlocked` say. Its colours come from the CSS variables `--stance`, `--covered` and `--open`. */
export function stanceSign(document: Document = globalThis.document) {
  const element = document.createElement('div')
  element.className = 'stance'; element.setAttribute('role', 'img')
  element.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path class="shield" fill="none" stroke-width="1.6"/><path class="body"/></svg><b></b>`
  element.style.cssText = 'display:flex;align-items:center;gap:7px'
  const [shield, body] = element.querySelectorAll('path'), word = element.querySelector('b')!
  shield.setAttribute('d', SHIELD); body.style.fill = 'var(--stance, #fff)'
  let was = ''
  return {
    element,
    show(s: FpsState, cover: 'open' | 'low' | 'wall' | null, blocked = false) {
      const p = s.player, low = p.flat ? 2 : p.duck ? 1 : 0, up = cover === 'open' && !!low && s.t < (p.peek ?? 0), is = up ? 'Head up' : cover === 'open' ? 'In the open' : cover ? 'Covered' : '', text = is + (blocked ? is ? ', shot blocked' : 'Shot blocked' : ''), now = low + text
      if (now === was) return
      was = now
      body.setAttribute('d', BODY[low]); body.setAttribute('transform', 'translate(12 12.4) scale(.58) translate(-12 -13)')
      const tone = cover && cover !== 'open' ? 'var(--covered, #5dffa8)' : cover ? 'var(--open, #ff6a5a)' : 'transparent', ink = cover ? tone : 'var(--stance, #fff)'
      shield.style.stroke = tone; shield.style.fill = cover && cover !== 'open' ? 'color-mix(in srgb, var(--covered, #5dffa8) 34%, transparent)' : 'none'
      shield.style.strokeDasharray = cover === 'open' ? '3 3' : ''
      word.textContent = text; word.style.color = ink
      element.dataset.cover = is; element.dataset.blocked = String(blocked); element.setAttribute('aria-label', WORD[low] + (text && ', ' + text.toLowerCase()))
    },
  }
}
