// The picture sheets. Every sheet is a grid of equal cells, so a picture is a sheet name and a cell number.
export const SHEETS = { cast: [256, 384, 6], folk: [256, 384, 6], foes: [320, 320, 8], bosses: [512, 512, 2], drake: [960, 560, 1], props: [192, 192, 8], houses: [384, 384, 3], items: [96, 96, 8] }
const ROWS = { foes: 2, props: 3, items: 4 }
const TILES = ['grass', 'road', 'cellar', 'works', 'deep', 'heart', 'wall', 'water']
const load = src => { const img = new Image(); img.src = src; return img }
export const sheets = Object.fromEntries(Object.keys(SHEETS).map(k => [k, load(`./art/${k}.webp`)]))
export const tiles = Object.fromEntries(TILES.map(k => [k, load(`./art/tile-${k}.webp`)]))
export const artReady = Promise.all([...Object.values(sheets), ...Object.values(tiles)].map(img => img.decode().catch(() => {})))

// A cell made dark, for a lamp or a window without a fire. Made once and kept.
const unlit = new Map()
function dark(sheet, cell) {
  const key = sheet + cell, [w, h, across] = SHEETS[sheet]
  if (!unlit.has(key)) {
    const c = document.createElement('canvas'), p = c.getContext('2d')
    c.width = w; c.height = h
    p.drawImage(sheets[sheet], cell % across * w, Math.floor(cell / across) * h, w, h, 0, 0, w, h)
    p.globalCompositeOperation = 'source-atop'
    p.fillStyle = 'rgba(16,22,38,.68)'; p.fillRect(0, 0, w, h)
    unlit.set(key, c)
  }
  return unlit.get(key)
}

/** Draws one cell with its feet at x, y. */
export function sprite(g, [sheet, cell], x, y, height, { flip = false, alpha = 1, lit = true } = {}) {
  const [w, h, across] = SHEETS[sheet], width = height * w / h
  g.save()
  g.globalAlpha *= alpha
  g.translate(x, y)
  if (flip) g.scale(-1, 1)
  if (lit) g.drawImage(sheets[sheet], cell % across * w, Math.floor(cell / across) * h, w, h, -width / 2, -height, width, height)
  else if (sheets[sheet].complete) g.drawImage(dark(sheet, cell), -width / 2, -height, width, height)
  g.restore()
}
/** The same cell as an HTML element, `size` pixels high. It is decoration, so screen readers skip it. */
export function picture([sheet, cell], size, cls = '') {
  const [w, h, across] = SHEETS[sheet], k = size / h
  return `<i aria-hidden="true" class="pic ${cls}" style="width:${w * k}px;height:${size}px;background:url(./art/${sheet}.webp) ${-(cell % across) * w * k}px ${-Math.floor(cell / across) * size}px/${across * w * k}px ${(ROWS[sheet] ?? 1) * size}px"></i>`
}
/** The same cell as a CSS background that fills any square, for the item screens. `head` shows the upper part only. */
export const cellOf = ([sheet, cell], head = false) => {
  const [w, h, across] = SHEETS[sheet], rows = ROWS[sheet] ?? 1, k = head ? 2.2 : 1, x = cell % across, y = Math.floor(cell / across), tall = h / w * k
  return `url(./art/${sheet}.webp) ${(x * k + (k - 1) / 2) / (across * k - 1) * 100}% ${(y * tall + (head ? 0.08 * k : 0)) / (rows * tall - 1 || 1) * 100}%/${across * k * 100}% ${rows * tall * 100}% no-repeat`
}
/** One cell as a picture of its own. */
export function still([sheet, cell]) {
  const [w, h, across] = SHEETS[sheet], c = document.createElement('canvas')
  c.width = w; c.height = h
  void artReady.then(() => c.getContext('2d').drawImage(sheets[sheet], cell % across * w, Math.floor(cell / across) * h, w, h, 0, 0, w, h))
  return c
}
/** A round picture for lists: the head and shoulders of a person, or all of a foe. */
export const face = (art, size) => `<i aria-hidden="true" class="face ${art[0]}" style="width:${size}px;height:${size}px">${picture(art, size * ({ cast: 2.3, folk: 2.3, drake: 1.5 }[art[0]] ?? 1))}</i>`
