/** For the city games, from the pause menu: every art style in turn, then High quality, then back to what it was. Each
 *  draws the place again while the game stands still, so the picture changes and nothing else does. */
export async function changeLooks({ page, assert, shot, screen, view }) {
  const option = key => page.locator(`[data-option=${key}]`), label = key => option(key).locator('b').textContent()
  const held = await view(), look = await label('look'), quality = await label('picture'), seen = [look]
  let last = await page.screenshot()
  const pick = async (key, until) => {
    await page.locator('#paused-settings').tap(); await screen('settings')
    for (let i = 0; i < 6; i++) { await option(key).tap(); if (!until || await label(key) === until) break }
    const now = await label(key)
    await page.locator('#settings-back').tap(); await screen('paused')
    assert.deepEqual(await view(), held, `${now}: the game stands where it stood`)
    const picture = await page.screenshot()
    assert.ok(!picture.equals(last), `${now}: the picture changed`)
    last = picture
    return now
  }
  for (;;) {
    const now = await pick('look')
    if (now === look) break
    seen.push(now); await shot('08-look-' + now.toLowerCase())
    assert.ok(seen.length < 6, 'the styles come round again')
  }
  assert.ok(seen.length >= 3, 'a choice of styles')
  await pick('picture', 'High'); await shot('08-high'); await pick('picture', quality)
  // Left from inside a building, the title still shows its own view.
  await page.locator('#leave').tap(); await titleLooks({ page, assert, screen }); await shot('08-left')
  assert.deepEqual(await view(), held, 'leaving changes nothing')
}
/** On the title, with or without a game: every art style in turn, and back to the first. Something is drawn behind it each time. */
export async function titleLooks({ page, assert, screen }) {
  const label = page.locator('[data-option=look] b'), first = await label.textContent()
  await screen('title')
  for (let now = '', i = 0; now !== first; i++) {
    let seen = 0
    for (let i = 0; i < 12 && seen <= 20; i++) { await page.waitForTimeout(500); seen = await colours(page) } // The curtain fades, slowly on a busy computer.
    assert.ok(seen > 20, `${now || first}: the title has a view behind it, ${seen} colours`)
    await page.locator('#settings-open').tap(); await screen('settings')
    await page.locator('[data-option=look]').tap(); now = await label.textContent()
    await page.locator('#settings-back').tap(); await screen('title')
    assert.equal(await label.textContent(), now, 'the style loaded')
    assert.ok(i < 6, 'the styles come round again')
  }
}
/** How many different colours there are across the middle of the screen, where a title has no words. Black has one. */
const colours = async page => page.evaluate(async data => {
  const picture = await createImageBitmap(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))])), canvas = new OffscreenCanvas(40, 20), pen = canvas.getContext('2d')
  pen.drawImage(picture, 0, picture.height * 0.36, picture.width, picture.height * 0.2, 0, 0, 40, 20)
  const { data: dots } = pen.getImageData(0, 0, 40, 20)
  return new Set(Array.from({ length: 800 }, (_, i) => `${dots[i * 4] >> 4},${dots[i * 4 + 1] >> 4},${dots[i * 4 + 2] >> 4}`)).size
}, (await page.screenshot()).toString('base64'))
