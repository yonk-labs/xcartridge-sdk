// Short effects over the fight. The state on screen is already the final one, so nothing here has to be waited for.
const at = (box, el) => { const r = el.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height * 0.45] }

export function createFx(scene, layer, sound) {
  let calm = false, speed = 1
  const foeEl = key => scene.querySelector(`[data-key="${key}"]`)
  function float(x, y, text, cls, delay) {
    const el = document.createElement('b')
    el.textContent = text
    el.className = 'float ' + cls
    el.style.left = x + 'px'
    el.style.top = y + 'px'
    layer.append(el)
    el.animate(calm ? [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }] : [{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-14px) scale(1.15)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-30px) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-46px)', opacity: 0 }],
      { duration: 850 * speed, delay, fill: 'both' }).finished.then(() => el.remove(), () => el.remove())
  }
  const move = (el, frames, duration, delay) => { if (el && !calm) el.animate(frames, { duration: duration * speed, delay, easing: 'ease-out' }) }
  function bolt(box, el, delay) {
    const [x, y] = at(box, el)
    let path = `M${x + 20} 0`
    for (let i = 1; i < 6; i++) path += `L${x + (i % 2 ? -1 : 1) * (24 - i * 3)} ${y * i / 6}`
    layer.insertAdjacentHTML('beforeend', `<svg class="bolt"><path d="${path}L${x} ${y}"/></svg>`)
    const svg = layer.lastElementChild
    svg.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.3, offset: 0.3 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 420 * speed, delay, fill: 'both' }).finished.then(() => svg.remove(), () => svg.remove())
  }
  return {
    style(options) { calm = options.calm; speed = options.fast ? 0.5 : 1 },
    // The next fight reuses the same elements, so a sunk foe must not leave its last frame behind.
    clear() { layer.replaceChildren(); for (const body of scene.querySelectorAll('.body')) for (const a of body.getAnimations()) if (!a.animationName) a.cancel() },
    // Everything starts within 400 ms, however long the list is.
    play(events) {
      const box = scene.getBoundingClientRect(), shown = events.filter(e => ['hit', 'strike', 'sting', 'lightning', 'guard', 'squall'].includes(e.type)), step = Math.min(110, 400 / Math.max(1, shown.length)) * speed
      let delay = 0, struck = null
      const stack = {}
      for (const e of events) {
        const el = e.foe && foeEl(e.foe), body = el?.querySelector('.body')
        if (e.type === 'lightning') sound('thunder')
        if (e.type === 'hit' && el) {
          const [x, y] = at(box, el), n = stack[e.foe] = (stack[e.foe] ?? 0) + 1
          if (e.by === 'lightning') bolt(box, el, delay)
          float(x + (n % 3 - 1) * 26, y - (n % 2) * 18, e.damage || 'blocked', e.damage ? 'hurt' : 'stop', delay)
          move(body, [{ transform: 'translateX(0)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-6px)' }, { transform: 'none' }], 200, delay)
          sound(e.damage ? 'hit' : 'block')
          delay += step
        }
        if (e.type === 'sink' && body) {
          // On the last blow the foe is still on screen. Otherwise its place is already empty.
          body.animate(calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: 'translateY(40%) rotate(8deg)', opacity: 0 }], { duration: 420 * speed, delay, fill: 'forwards' })
          sound('sink')
        }
        if (e.type === 'strike' || e.type === 'sting') {
          if (struck !== e.foe) move(body, [{ transform: 'none' }, { transform: 'translateY(16px) scale(1.08)' }, { transform: 'none' }], 260, delay)
          struck = e.foe
          float(box.width / 2 + ((stack.me = (stack.me ?? 0) + 1) % 5 - 2) * 34, box.height * 0.6, e.damage ? '-' + e.damage : 'blocked', e.damage ? 'ouch' : 'stop', delay)
          sound(e.damage ? 'ouch' : 'block')
          delay += step
        }
        if (e.type === 'squall') { float(box.width / 2, box.height * 0.5, 'storm -' + e.n, 'ouch', delay); delay += step }
        if (e.type === 'guard') { sound('guard'); float(box.width / 2, box.height * 0.6, '+' + e.n + ' Guard', 'stop', delay) }
      }
      if (events.some(e => e.type === 'strike' && e.damage > 7)) move(scene, [{ transform: 'none' }, { transform: 'translate(5px,4px)' }, { transform: 'translate(-5px,-2px)' }, { transform: 'none' }], 240, 0)
    },
    // New cards slide in. They can be tapped from the first frame.
    deal(cards) { cards.forEach((el, i) => move(el, [{ transform: 'translateY(40px)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], 180, i * 22)) },
  }
}
