// Self-contained for Playwright page.evaluate or a CDP driver. Select the controls
// required in this state, not all buttons on every (possibly hidden) screen.
function checkControlLayout({ selector, minCount = 1, tolerance = 0, minSize = 0 }) {
  if (!selector || !Number.isInteger(minCount) || minCount < 1 || !Number.isFinite(tolerance) || tolerance < 0 || !(minSize >= 0))
    throw new Error('Expected a selector, positive minCount and nonnegative pixel tolerance and minSize')

  const violations = []
  const boxes = []
  const controls = Array.from(document.querySelectorAll(selector))
  if (controls.length < minCount)
    violations.push({ selector, reason: 'missing', expected: minCount, found: controls.length })

  for (const [index, el] of controls.entries()) {
    const control = el.id || el.getAttribute('data-action') || el.getAttribute('data-act') || selector
    const fail = (reason, detail = {}) => violations.push({ index, control, reason, ...detail })
    const rect = el.getBoundingClientRect()
    const { left, right, top, bottom, width, height } = rect
    if (!width || !height || getComputedStyle(el).visibility !== 'visible' ||
        (el.checkVisibility && !el.checkVisibility({ opacityProperty: true }))) {
      fail('hidden')
      continue
    }
    if (el.matches(':disabled') || el.closest('[aria-disabled="true"], [inert]')) fail('disabled')
    if (left < -tolerance || top < -tolerance || right > innerWidth + tolerance || bottom > innerHeight + tolerance)
      fail('outside viewport', { left, top, right, bottom })
    if (Math.min(width, height) < minSize) fail('too small', { width, height })
    const hit = document.elementFromPoint(left + width / 2, top + height / 2)
    if (!hit || !el.contains(hit)) fail('center misses control', { hit: hit?.id || hit?.tagName || null })

    for (const other of boxes) {
      if (other.el.contains(el)) continue
      const dx = Math.min(right, other.rect.right) - Math.max(left, other.rect.left)
      const dy = Math.min(bottom, other.rect.bottom) - Math.max(top, other.rect.top)
      if (dx > tolerance && dy > tolerance) fail('overlap', { otherIndex: other.index, dx, dy })
    }
    boxes.push({ index, el, rect })
  }
  return { pass: violations.length === 0, scanned: controls.length, violations }
}

module.exports = { checkControlLayout }
