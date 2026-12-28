import { JSDOM } from 'jsdom'
import { expect, test, vi } from 'vitest'
import { makeRng } from '../runtime/index.js'
import { askFirst, patch } from '../ui/index.js'

const panel = () => new JSDOM('<div id="p"></div>').window.document.querySelector('#p')!
const rows = (ids: string[], price = 1) => ids.map(id => `<button data-key="${id}">${id} $${price}</button>`).join('')

test('a focused button survives a refresh, and survives a row leaving above it',()=>{
  const root = panel()
  patch(root,rows(['a','b','c']))
  const b = root.querySelector<HTMLElement>('[data-key=b]')!
  b.focus()
  patch(root,rows(['a','b','c'],2))
  patch(root,rows(['b','c'],3))
  expect(root.ownerDocument.activeElement).toBe(b)
  expect(root.querySelector('[data-key=b]')).toBe(b)
  expect(b.textContent).toBe('b $3')
})
test('typed text and kept elements are left alone',()=>{
  const root = panel()
  patch(root,'<input value="1"><canvas data-keep width="10"></canvas><p class="x" title="t">old</p>')
  const input = root.querySelector('input')!, canvas = root.querySelector('canvas')!
  input.value = 'typing'; canvas.setAttribute('width','99')
  patch(root,'<input value="2"><canvas data-keep width="10"></canvas><p class="y">new</p>')
  expect(root.querySelector('input')).toBe(input)
  expect(input.value).toBe('typing')
  expect(canvas.getAttribute('width')).toBe('99')
  expect(root.querySelector('p')!.outerHTML).toBe('<p class="y">new</p>')
})
test('any sequence of adds, removes and moves ends as if freshly rendered, keeping every surviving row',()=>{
  const rng = makeRng(7), root = panel(), all = [...'abcdefgh']
  let seen = new Map<string,Element>()
  for (let i = 0; i < 300; i++) {
    const ids = all.filter(() => rng() < .6).sort(() => rng() - .5)
    const html = (rng() < .5 ? '<h2>Shop</h2>' : 'text') + rows(ids,i) + (rng() < .5 ? '<!--note--><p>end</p>' : '')
    patch(root,html)
    const fresh = panel(); fresh.innerHTML = html
    expect(root.innerHTML).toBe(fresh.innerHTML)
    const now = new Map([...root.querySelectorAll('[data-key]')].map(el => [el.getAttribute('data-key')!,el]))
    for (const [id,el] of now) if (seen.has(id)) expect(el).toBe(seen.get(id))
    seen = now
  }
})

test('a fold and a dialog stay as the player left them', () => {
  const root = panel()
  patch(root, '<details><summary>More</summary><p>1</p></details><details open><summary>Why</summary></details><dialog>Hi</dialog>')
  const [more, why] = root.querySelectorAll('details'), dialog = root.querySelector('dialog')!
  more.open = true; why.open = false; dialog.setAttribute('open', '')
  patch(root, '<details><summary>More</summary><p>2</p></details><details open class="new"><summary>Why</summary></details><dialog>Ho</dialog>')
  expect([more.open, why.open, dialog.hasAttribute('open'), more.textContent, why.className, dialog.textContent]).toEqual([true, false, true, 'More2', 'new', 'Ho'])
  expect(root.querySelector('details')).toBe(more)
})

test('a double click cannot answer the question it just opened', () => {
  let now = 1000
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => now)
  const sure = askFirst()
  expect([sure.tap('leave'), sure.asking]).toEqual([false, 'leave'])
  now += 90
  expect([sure.tap('leave'), sure.asking]).toEqual([false, 'leave'])
  now += 500
  expect([sure.tap('restart'), sure.asking]).toEqual([false, 'restart'])
  now += 500
  expect([sure.tap('restart'), sure.asking]).toEqual([true, null])
  sure.tap('leave'); sure.clear(); now += 900
  expect(sure.tap('leave')).toBe(false)
  clock.mockRestore()
})
