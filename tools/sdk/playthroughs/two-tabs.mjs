/** Saves the game the way a second tab would, so the save of this page is no longer the newest one. */
export const takeOver = page => page.evaluate(async () => {
  const { storage } = await import('./sdk.js'), { id } = await (await fetch('./game.manifest.json')).json()
  const slot = await storage.openSlot(id, 'main', indexedDB, { keep: 3, every: 12 })
  for (;;) { const s = await slot.load(); if (await slot.commit({ ...s, revision: s.revision + 1 }, s.revision) === 'ok') return }
})
