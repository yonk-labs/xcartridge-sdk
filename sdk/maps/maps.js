// The map table: look at a town, walk in it, open its doors, and take the code or the map with you.
// Everything it shows comes from two SDK modules: `places` makes the maps and `placesview` draws them.
import { input, places, placesview } from './sdk.js'
import * as THREE from './three.js'

const $ = id => document.getElementById(id), coarse = matchMedia('(pointer: coarse)').matches
const WORDS = { mainstreet: 'Main Street', openland: 'Open land' }, title = text => WORDS[text] ?? text[0].toUpperCase() + text.slice(1)

// ---- What is asked for. It lives in the address, so a link shows the same map to somebody else. ----
const CHOICES = {
  era: places.ERAS, setting: places.TOWN_SHAPES.settings, size: places.TOWN_SHAPES.openland.sizes, type: ['any', ...places.TOWN_SHAPES.types],
  hills: places.TOWN_SHAPES.openland.hills, bases: places.TOWN_SHAPES.openland.bases, terrain: ['any', ...places.TOWN_SHAPES.openland.terrains], water: places.TOWN_SHAPES.waters, condition: ['intact', 'wartorn'], vehicles: ['1', '0.5', '0.1', '0'],
  density: ['low', 'medium', 'high'], halls: ['closed', 'open'], flooding: places.TOWN_SHAPES.floodings,
}
// These change the picture, not the map.
const VIEWS = { light: ['day', 'sunset', 'night', 'storm', 'lightning'], quality: ['', 'high', 'medium', 'low'], plants: ['', 'lush', 'simple', 'off'] }
const LABELS = { type: 'Shape', terrain: 'Land', vehicles: 'Vehicles', density: 'Houses, trees or ruins', halls: 'Large halls', flooding: 'Trenches', bases: 'Level ground at a start', light: 'Light', plants: 'Grass and flowers' }, VEHICLES = { 1: 'All', 0.5: 'Half', 0.1: 'A few', 0: 'None' }, LIGHT = { lightning: 'Storm with lightning' }
const NAMED = { vehicles: VEHICLES, density: { low: 'Few', medium: 'Some', high: 'Many' }, halls: { open: 'Open, to walk through' }, flooding: { mixed: 'South flooded', wet: 'Both flooded' } }
// Only these places have halls, trenches or a choice of hills.
const ONLY = { halls: 'industrial', flooding: 'battlefield', hills: 'openland', bases: 'openland' }
/** What only open land has, and what every other place gets instead. */
const WILD = { size: { giant: 'huge', vast: 'huge' }, terrain: { alien: 'any' } }
const asked = { era: 'west', setting: 'town', size: 'standard', type: 'any', terrain: 'any', water: 'none', condition: 'intact', vehicles: '1', density: 'medium', hills: 'plateaus', bases: 'normal', halls: 'closed', flooding: 'dry', light: 'day', quality: '', plants: '', seed: 5, kind: 'dungeon', room: 'medium', dig: 1, look: '', lamps: '' }
for (const [key, value] of new URLSearchParams(location.hash.slice(1))) {
  if ((CHOICES[key] ?? VIEWS[key])?.includes(value)) asked[key] = value
  else if ((key === 'seed' || key === 'dig') && /^\d{1,9}$/.test(value)) asked[key] = Number(value)
  else if (key === 'kind' && places.PLACE_KINDS.includes(value)) asked.kind = value
  else if (key === 'look' && places.PLACE_LOOKS.includes(value)) asked.look = value
  else if (key === 'lamps' && places.PLACE_LIGHTS.includes(value)) asked.lamps = value
  else if (key === 'room' && ['small', 'medium', 'large'].includes(value)) asked.room = value
}
// The look, as the data a game hands to createPlaceView. A link may carry it, but never an address of a picture or a model.
const { STYLES, checkStyle, artOf } = placesview, names = { looks: places.PLACE_LOOKS, lights: places.PLACE_LIGHTS, kinds: places.PLACE_KINDS }
let style = {}
try {
  const said = new URLSearchParams(location.hash.slice(1)).get('style')
  if (said) {
    const next = Object.hasOwn(STYLES, said) ? structuredClone(STYLES[said]) : checkStyle(JSON.parse(said), names)
    delete next.models
    for (const s of Object.values(next.surfaces ?? {})) delete s.image
    style = next
  }
} catch { /* Nonsense in a link is left out. */ }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), styleName = () => Object.keys(STYLES).find(n => same(STYLES[n], style)) ?? (same(style, {}) ? '' : 'mine')
const options = () => ({ seed: asked.seed, era: asked.era, setting: asked.setting, size: asked.size, ...(asked.type !== 'any' && { type: asked.type }), ...(asked.terrain !== 'any' && { terrain: asked.terrain }), ...(asked.water !== 'none' && { water: asked.water }),
  ...(asked.condition !== 'intact' && { condition: asked.condition }), ...(asked.vehicles !== '1' && { vehicles: Number(asked.vehicles) }), ...(asked.density !== 'medium' && { density: asked.density }),
  ...(asked.setting === ONLY.halls && asked.halls === 'open' && { warehouses: true }), ...(asked.setting === ONLY.flooding && asked.flooding !== 'dry' && { flooding: asked.flooding }), ...(asked.setting === ONLY.hills && asked.hills !== 'plateaus' && { hills: asked.hills }), ...(asked.setting === ONLY.bases && asked.bases !== 'normal' && { bases: asked.bases }),
  ...(['downtown', 'city', 'street'].includes(asked.setting) && { stations: 'kerb' }) }) // what is picked here is for a new game
const light = () => asked.light === 'lightning' ? 'storm' : asked.light, noir = () => typeof style.noir === 'string' ? { ink: style.noir } : style.noir
const own = () => ({ id: 'my-place', name: title(asked.kind), place: { kind: asked.kind, size: asked.room, seed: asked.dig, ...(asked.look && { look: asked.look }), ...(asked.lamps && { light: asked.lamps }) } })

// ---- The map on the screen ----
let region = null, here = null, view = null, drawn = '', busy = Promise.resolve(), walking = false, waiting = 0, free = false, roof = false, near = null, leap = null
/** What was built, blown up or cleared away in this town, in order: with the options, all a save needs. */
let calls = []
const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, bird = { x: 0, y: 0, high: 60 }
const say = text => { $('said').textContent = text }
const map = () => places.mapAt(region, here)
/** Whether there are roofs over what you walk into, which would hide it from above. */
const covered = r => !!(r.town.factory || r.map.land || r.town.buildings.some(b => b.hall))

/** One change at a time: a second click waits for the first map to stand. */
const change = work => busy = busy.then(work).catch(error => { console.error(error); $('where').textContent = error.message })
async function show(spot) {
  // Nothing is drawn while a map is half built.
  free = false; near = leap = null; $('use').hidden = true
  here = spot
  $('where').textContent = 'Building…'
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  const quality = asked.quality || (coarse ? 'low' : 'medium'), want = [asked.light, quality, asked.plants].join()
  if (!view || drawn !== want) {
    view?.dispose()
    view = await placesview.createPlaceView($('view'), { THREE, GLTFLoader: THREE.GLTFLoader, quality, light: light(), lightning: asked.light === 'lightning', style, open: (b, r) => covered(r) && !(roof = walking) && (!r.town.buildings.includes(b) || !!r.map.land || !!b.hall), ...(asked.plants && { plants: asked.plants }) })
    drawn = want
    fit()
  }
  await view.show(region, here)
  Object.assign(eye, { x: here.x, y: here.y, z: places.groundAt(map(), here.x, here.y), yaw: places.TURN_YAW[here.turn], pitch: 0 })
  const { width, height } = map()
  Object.assign(bird, here.door === null ? { x: (here.x + width / 2) / 2, y: (here.y + height / 2) / 2, high: 46 } : { x: width / 2, y: height / 2 + 4, high: Math.max(12, Math.min(60, Math.max(width, height) * 0.8)) })
  // Rooms have a ceiling, so inside the page always walks.
  mode(here.door !== null || walking)
  panel()
  free = true
}
/** A new town from the options. */
function town() {
  if (asked.setting !== 'openland') for (const [key, other] of Object.entries(WILD)) asked[key] = other[asked[key]] ?? asked[key]
  change(async () => {
    calls = []
    try { region = places.makeRegion(options()) } catch (error) { say(error.message); return }
    say('')
    await show(region.start)
  })
}
const enter = id => change(() => { const spot = places.enterPlace(region, id); if (spot) return show(spot) })
const exit = to => change(() => show(places.takeExit(region, here, to)))
function alone() {
  change(async () => {
    region = { ...region, doors: region.doors.filter(d => d.id !== 'my-place') }
    region = places.withPlace(region, own())
    await show(places.enterPlace(region, 'my-place'))
  })
}
/** The square under a point of the screen, or null past the edge of the map. */
function under(clientX, clientY) {
  const box = field.getBoundingClientRect(), { camera } = view, { width, height, tiles } = map(), from = camera.position
  const to = new THREE.Vector3((clientX - box.left) / box.width * 2 - 1, 1 - (clientY - box.top) / box.height * 2, 0.5).unproject(camera).sub(from).normalize()
  for (let far = 0; far < 700; far += 0.2) { // The street is drawn in squares twice the size.
    const x = (from.x + to.x * far) * 2, y = (from.z + to.z * far) * 2, tile = tiles[Math.floor(y)]?.[Math.floor(x)]
    // ponytail: a rough height for whatever stands there. Ask the picture itself when a tap has to be exact.
    const tall = { [places.TILE.WALL]: 6, [places.TILE.TREE]: 4, [places.TILE.COVER]: 1.6, [places.TILE.RAMPART]: 1.6 }[tile] ?? 0
    if ((from.y + to.y * far) * 2 <= places.groundAt(map(), x, y) + tall) return x >= 0 && y >= 0 && x < width && y < height ? { x: Math.floor(x), y: Math.floor(y) } : null
  }
  return null
}
function tap(at) {
  const how = $('tap').value
  if (!how || !free || !at || here.door !== null) return
  if (how === 'fits') { $('where').textContent = places.canBuildAt(region, at.x - 1, at.y - 1, 4, 4) ? 'A house of 4 by 4 squares fits here.' : 'No house of 4 by 4 squares fits here.'; return }
  change(async () => {
    let call = ['destroyAt', at.x, at.y, how], none = how === 'blast' ? 'Nothing here breaks.' : 'There is nothing to clear here.'
    if (how === 'build') {
      const [kind, facing, team] = [...$('making').querySelectorAll('select')].map(s => s.value), [w, h] = places.buildSize(kind, Number(facing)), x = at.x - w / 2 + 1, y = at.y - h / 2 + 1 // a tap is on its middle
      if (eye.x > x - 1 && eye.x < x + w + 1 && eye.y > y - 1 && eye.y < y + h + 1) { $('where').textContent = 'You stand there yourself.'; return }
      call = ['buildAt', x, y, kind, { facing: Number(facing), team: team === '' ? null : Number(team) }]; none = `${MAKES[kind] ?? title(kind)}: no room here. It needs level grass, ${w} by ${h} squares.`
    }
    const [name, ...rest] = call, squares = places[name](region, ...rest)
    if (!squares.length) { $('where').textContent = none; return }
    calls.push(call)
    await view.redraw(squares, how === 'blast')
    if (!places.walkable(map(), eye.x, eye.y)) { const { x, y } = places.safeSpot(region, { ...here, x: eye.x, y: eye.y }); Object.assign(eye, { x, y, z: places.groundAt(map(), x, y) }) } // the bridge they stood on
    panel()
  })
}
function mode(walk) {
  walking = walk
  $('walk').setAttribute('aria-pressed', walk); $('above').setAttribute('aria-pressed', !walk)
  $('above').disabled = here.door !== null
  if (covered(region) && here.door === null && roof !== walking) restyle()
}

// ---- The panel ----
const MAKES = { command: 'Command post', motorpool: 'Motor pool', lab: 'Science lab', power: 'Power plant', tower: 'Cannon tower', keep: 'Castle keep' }
function choice(key, list, name, change, words = {}) {
  const label = document.createElement('label'), select = document.createElement('select')
  label.append(LABELS[key] ?? title(name)); select.dataset.key = key
  select.append(...list.map(v => new Option(words[v] ?? title(v), v)))
  select.value = asked[key]
  select.onchange = () => { asked[key] = select.value; change() }
  label.append(select)
  return label
}
$('town').append(...Object.entries(CHOICES).map(([key, list]) => choice(key, list, key, town, NAMED[key] ?? {})))
for (const [name, list] of [['Building', places.TOWN_SHAPES.buildable.map(k => [MAKES[k] ?? title(k), k])], ['Its front', [['Down', 0], ['Right', 1], ['Up', 2], ['Left', 3]]], ['Team', [['Red', 0], ['Blue', 1], ['Green', 2], ['Yellow', 3], ['None', '']]]]) {
  const label = document.createElement('label'), select = document.createElement('select')
  select.append(...list.map(([text, value]) => new Option(text, value))); label.append(name, select); $('making').append(label)
}
$('tap').onchange = () => { $('making').hidden = $('tap').value !== 'build' }
const redraw = () => change(() => here && show(here))
$('town').append(...Object.entries(VIEWS).map(([key, list]) => choice(key, list, key, redraw, { ...LIGHT, '': key === 'quality' ? 'Fits this device' : 'Fits the quality' })))
$('place').append(choice('kind', places.PLACE_KINDS, 'kind', panel), choice('room', ['small', 'medium', 'large'], 'size', panel),
  choice('look', ['', ...places.PLACE_LOOKS], 'look', panel, { '': 'Like its era' }), choice('lamps', ['', ...places.PLACE_LIGHTS], 'light', panel, { '': 'Like its era' }))
$('seed').onchange = () => { asked.seed = Math.min(999999999, Math.max(0, Math.floor(Number($('seed').value) || 0))); town() }
$('dice').onclick = () => { asked.seed = Math.floor(Math.random() * 1e6); town() }
$('open').onclick = alone
$('reroll').onclick = () => { asked.dig = Math.floor(Math.random() * 1e6); alone() }
$('walk').onclick = () => { mode(true); $('walk').blur() } // so the space bar jumps, and does not press it again
$('above').onclick = () => mode(false)
$('out').onclick = () => exit('out')
$('fold').onclick = () => {
  const folded = document.body.classList.toggle('folded')
  $('fold').textContent = folded ? 'Show' : 'Hide'; $('fold').setAttribute('aria-expanded', !folded)
}
const code = () => {
  const inside = here?.door === 'my-place', from = here && here.door !== null
  const used = [...new Set(calls.map(c => c[0]))].sort().join(', ')
  return `import { makeRegion${used && ', ' + used}${inside ? ', withPlace' : ''}${from ? ', enterPlace, placeAt' : ''} } from '@xcartridge/places'\n\n`
    + (inside ? 'let' : 'const') + ` region = makeRegion(${JSON.stringify(options())})\n`
    + (inside ? `region = withPlace(region, ${JSON.stringify(own())})\n` : '')
    + (used && `for (const [call, ...rest] of ${JSON.stringify(calls)}) ({ ${used} })[call](region, ...rest)\n`)
    + (from ? `const here = enterPlace(region, '${here.door}')\nconst map = placeAt(region, '${here.door}', ${here.level})\n` : '')
}
function panel() {
  const params = new URLSearchParams(Object.entries(asked).filter(([, v]) => v !== '').map(([k, v]) => [k, String(v)]))
  if (styleName()) params.set('style', styleName() === 'mine' ? JSON.stringify(style) : styleName())
  history.replaceState(null, '', '#' + params)
  $('seed').value = asked.seed
  for (const [key, setting] of Object.entries(ONLY)) document.querySelector(`[data-key="${key}"]`).parentElement.hidden = asked.setting !== setting
  for (const [key, other] of Object.entries(WILD)) { const select = document.querySelector(`[data-key="${key}"]`); select.value = asked[key]; for (const o of select.options) o.hidden = o.disabled = asked.setting !== 'openland' && o.value in other }
  $('code').textContent = code()
  if (!region || !here) return
  const inside = here.door !== null, now = map(), door = inside && places.doorOf(region, here.door)
  $('where').textContent = inside ? `${door.name === 'House' ? 'A home' : door.name}${now.levels > 1 ? `, floor ${here.level + 1} of ${now.levels}` : ''} · ${now.width} × ${now.height}` : `${title(asked.era)} ${(WORDS[asked.setting] ?? asked.setting).toLowerCase()} · ${now.width} × ${now.height} squares · ${region.doors.length} doors`
  $('out').hidden = !inside; $('taps').hidden = inside; $('making').hidden = inside || $('tap').value !== 'build'
  feel()
  $('floors').replaceChildren(...inside && now.levels > 1 ? Array.from({ length: now.levels }, (_, level) => {
    const button = document.createElement('button')
    button.type = 'button'; button.textContent = 'Floor ' + (level + 1); button.setAttribute('aria-pressed', level === here.level)
    button.onclick = () => change(() => { const m = places.placeAt(region, here.door, level); return show({ door: here.door, level, x: m.start.x + 0.5, y: m.start.y + 0.5, turn: m.start.turn }) })
    return button
  }) : [])
  $('doors').replaceChildren(...region.doors.map(d => {
    const li = document.createElement('li'), button = document.createElement('button'), note = document.createElement('small')
    button.type = 'button'; button.disabled = !d.place; button.dataset.door = d.id
    note.textContent = d.place ? `${d.place.kind}, ${d.id}` : 'locked'
    button.append(d.name === 'House' ? 'Home' : d.name, note)
    button.onclick = () => enter(d.id)
    li.append(button)
    return li
  }))
}
// ---- Look and feel ----
const SKY = { day: ['#4f8ad0', '#d4e4f0', '#ffe9c4'], sunset: ['#3c5688', '#f4b07a', '#ff9648'], night: ['#050a1a', '#1e2c4c', '#90b0ff'], storm: ['#0e1628', '#515f7c', '#b6caff'] }
/** Draws the place again in the new look. */
const restyle = () => change(async () => {
  free = false
  try { await view.restyle(structuredClone(style)); say('') } catch (error) { say(error.message) }
  panel(); free = true
})
function control(name, type, value, set, more = {}) {
  const label = document.createElement('label'), input = Object.assign(document.createElement(type === 'select' ? 'select' : 'input'), type === 'select' ? {} : { type, ...more })
  if (type === 'select') input.append(...more.list.map(v => new Option(v ? title(v) : more.none, v)))
  input.value = value
  input.dataset.style = name
  input.onchange = () => { set(type === 'range' ? Number(input.value) : input.value); restyle() }
  label.append(name, input)
  return label
}
const heading = text => Object.assign(document.createElement('h2'), { textContent: text })
let chosen = ''
function feel() {
  const inside = here.door !== null, kind = inside && map().kind, sky = style.sky ?? SKY[light()].slice(0, 2)
  $('style').replaceChildren(...[['', 'As it is'], ...Object.keys(STYLES).map(n => [n, title(n)]), ...(styleName() === 'mine' ? [['mine', 'My own']] : [])].map(([v, text]) => new Option(text, v)))
  $('style').value = styleName()
  $('outside').hidden = inside; $('inside').hidden = !inside
  const range = (min, max, step = 0.05) => ({ min, max, step })
  if (!inside) $('outside').replaceChildren(
    control('Sky', 'color', sky[0], v => { style.sky = [v, sky[1]] }), control('Horizon', 'color', sky[1], v => { style.sky = [sky[0], v] }),
    control('Sunlight', 'color', style.sun?.color ?? SKY[light()][2], v => { style.sun = { ...style.sun, color: v } }), control('Sun strength', 'range', style.sun?.power ?? 1, v => { style.sun = { ...style.sun, power: v } }, range(0, 2)),
    control('Brightness', 'range', style.brightness ?? 1, v => { style.brightness = v }, range(0.3, 2)),
    control('Crooked houses', 'range', Number(style.exaggerate ?? 0), v => { if (v) style.exaggerate = v; else delete style.exaggerate }, range(0, 1, 0.25)),
    control('How far you see', 'range', style.haze?.[1] ?? 600, v => { if (v >= 600) delete style.haze; else style.haze = [Math.round(v / 6), v] }, range(30, 600, 10)))
  else {
    const room = () => ((style.rooms ??= {})[kind] ??= {}), now = placesview.roomStyle(style, map())
    const tint = part => Array.isArray(now[part]) ? now[part][1] : now[part] ?? '#ffffff'
    const paint = (part, v) => { room()[part] = Array.isArray(now[part]) ? [now[part][0], v] : v }
    $('inside').replaceChildren(heading(`Every ${kind}`),
      control('Look', 'select', now.look ?? '', v => { if (v) room().look = v; else delete room().look }, { list: ['', ...places.PLACE_LOOKS], none: 'Like its era' }), control('Lamps', 'select', now.light ?? '', v => { if (v) room().light = v; else delete room().light }, { list: ['', ...places.PLACE_LIGHTS], none: 'Like its era' }),
      control('Lamp colour', 'color', now.lamp?.color ?? '#ffffff', v => { room().lamp = { ...room().lamp, color: v } }), control('Lamp strength', 'range', now.lamp?.power ?? 1, v => { room().lamp = { ...room().lamp, power: v } }, range(0, 2)),
      control('Walls', 'color', tint('wall'), v => paint('wall', v)), control('Floor', 'color', tint('floor'), v => paint('floor', v)))
  }
  const print = noir(), ink = more => { style.noir = { ...noir(), ...more } }
  $('print').replaceChildren(control('Print', 'select', print ? (print.ink?.[0] === '#' ? 'my own' : print.ink ?? 'classic') : '', v => { if (v) ink({ ink: v === 'my own' ? '#40c878' : v }); else delete style.noir }, { list: ['', 'classic', 'steel', 'neon', 'pulp', 'my own'], none: 'In colour' }),
    ...print ? [...print.ink?.[0] === '#' ? [control('Extra ink', 'color', print.ink, v => ink({ ink: v }))] : [],
      control('Shading', 'select', [print.dots ?? true ? 'dots' : '', print.grain ? 'grain' : ''].filter(Boolean).join(' and '), v => ink({ dots: v.includes('dots'), grain: v.includes('grain') }), { list: ['', 'dots', 'grain', 'dots and grain'], none: 'None' })] : [])
  const list = view ? view.surfaces().filter(n => [...placesview.TOWN_SURFACES, ...placesview.ROOM_SURFACES, ...placesview.PLAIN_SURFACES].includes(n)) : []
  if (!list.length) return $('surface').replaceChildren()
  if (!list.includes(chosen)) chosen = list.includes('grass') ? 'grass' : list[0]
  const raw = style.surfaces?.[chosen], it = typeof raw === 'string' ? { tint: raw } : raw ?? {}, put = more => { (style.surfaces ??= {})[chosen] = { ...it, ...more } }
  const pick = control('Surface', 'select', chosen, () => {}, { list, none: '' })
  pick.querySelector('select').onchange = e => { chosen = e.target.value; feel() }
  $('surface').replaceChildren(heading('One surface, everywhere'), pick, control('Its colour', 'color', it.tint ?? '#ffffff', v => put({ tint: v })))
  if (!placesview.PLAIN_SURFACES.includes(chosen)) $('surface').append(control('Show instead', 'select', it.use ?? '', v => { if (v) put({ use: v, paint: false }); else { put({}); delete style.surfaces[chosen].use; delete style.surfaces[chosen].paint } }, { list: ['', ...[...placesview.TOWN_SURFACES, ...placesview.ROOM_SURFACES].sort()], none: 'Itself' }),
    control('Pattern size', 'range', it.zoom ?? 1, v => put({ zoom: v }), range(0.25, 4, 0.25)))
}
$('style').onchange = () => { if ($('style').value !== 'mine') { style = structuredClone(STYLES[$('style').value] ?? {}); restyle() } }
$('plain').onclick = () => { style = {}; restyle() }
$('keep').onclick = () => {
  const { looks, surfaces } = artOf(style), extra = [...new Set([...looks, ...surfaces, ...(style.art ? [style.art] : []), ...(asked.quality === 'high' ? ['high'] : asked.plants === 'lush' ? ['lush'] : [])])]
  copy(`// npx xcartridge art ${asked.era} ./art${extra.length ? ' ' + extra.join() : ''}\nconst style = ${JSON.stringify(style, null, 2)}\nconst view = await createPlaceView(host, { THREE, GLTFLoader, art: './art/', light: '${light()}',${asked.light === 'lightning' ? ' lightning: true,' : ''}${asked.quality && ` quality: '${asked.quality}',`}${asked.plants && ` plants: '${asked.plants}',`} style })\n`, 'Copied the style, and the command for its art.')
}
async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); return say(done) } catch { /* no secure address: the old way below */ }
  const box = document.createElement('textarea')
  box.value = text; document.body.append(box); box.select()
  say(document.execCommand('copy') ? done : 'This browser does not let the page copy.')
  box.remove()
}
$('copy').onclick = () => copy($('code').textContent, 'Copied the code.')
$('text').onclick = () => copy(places.textMap(map()).join('\n'), 'Copied. # is a wall, . is floor, o is low cover, + is a door.')
$('file').onclick = () => {
  const m = map(), data = { options: options(), ...(here.door !== null && { door: here.door, level: here.level, name: m.name }), width: m.width, height: m.height, tiles: m.tiles, players: places.playerStarts(region, here), things: places.thingsIn(region, here), ...(m.deck && { deck: m.deck }), ...(here.door === null && { doors: region.doors }) }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
  link.download = `${asked.era}-${asked.seed}${here.door === null ? '' : '-' + here.door + '-' + here.level}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  say(`Saved ${link.download}.`)
}
$('check').onclick = () => {
  say('Walking to every door and every floor…')
  setTimeout(() => { const wrong = places.checkRegion(region); say(wrong.length ? wrong.slice(0, 3).join(' ') : `All ${region.doors.length} doors and every floor behind them can be reached.`) }, 30)
}

// ---- Moving about: drag, pinch and wheel from above, and a walk on foot ----
const field = $('view'), held = new Set(), stick = { id: null, x: 0, y: 0, from: null }, looks = new Map()
input.mapPointer(field, {
  pan(dx, dy) { if (!walking) { bird.x -= dx * bird.high / field.clientHeight * 1.1; bird.y -= dy * bird.high / field.clientHeight * 1.4 } },
  zoom(factor) { if (!walking) bird.high = Math.max(8, Math.min(170, bird.high / factor)) },
})
const turn = (dx, dy, k) => { eye.yaw += dx * k; eye.pitch = Math.max(-1.2, Math.min(1.2, eye.pitch - dy * k)) }
field.addEventListener('pointerdown', e => {
  if (!walking) return
  if (e.pointerType === 'touch' && e.clientX < innerWidth / 2 && stick.id === null) {
    Object.assign(stick, { id: e.pointerId, from: { x: e.clientX, y: e.clientY }, x: 0, y: 0 })
    $('pad').hidden = false; $('pad').style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--x:0px;--y:0px`
  } else looks.set(e.pointerId, { x: e.clientX, y: e.clientY })
})
field.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) {
    const dx = e.clientX - stick.from.x, dy = e.clientY - stick.from.y, k = Math.min(1, 46 / (Math.hypot(dx, dy) || 1))
    Object.assign(stick, input.stick(dx, dy, 46))
    $('pad').style.setProperty('--x', dx * k + 'px'); $('pad').style.setProperty('--y', dy * k + 'px')
  }
  const last = looks.get(e.pointerId)
  if (last) { turn(e.clientX - last.x, e.clientY - last.y, 0.005); looks.set(e.pointerId, { x: e.clientX, y: e.clientY }) }
})
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(kind, e => {
  looks.delete(e.pointerId)
  if (e.pointerId === stick.id) { Object.assign(stick, { id: null, x: 0, y: 0 }); $('pad').hidden = true }
})
// A tap is a touch that goes nowhere. A drag still looks round.
let down = null
field.addEventListener('pointerdown', e => { down = down ? { many: true } : { x: e.clientX, y: e.clientY, at: e.timeStamp } })
field.addEventListener('pointerup', e => { if (down && !down.many && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && e.timeStamp - down.at < 500) tap(under(e.clientX, e.clientY)); down = null })
field.addEventListener('pointercancel', () => { down = null })
const KEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] }, TURNS = { ArrowLeft: -1, ArrowRight: 1 }
addEventListener('keydown', e => {
  if (e.target.closest('input, select, textarea') || e.ctrlKey || e.metaKey) return
  if (near && (e.code === 'KeyE' || e.code === 'Space' && map().land && !e.target.closest('button'))) { e.preventDefault(); return use() }
  if (KEYS[e.code] || TURNS[e.code]) { e.preventDefault(); held.add(e.code) }
})
addEventListener('keyup', e => held.delete(e.code))
addEventListener('blur', () => held.clear())

function reach() {
  if (!walking) return null
  if (here.door === null) {
    const door = region.doors.find(d => d.place && Math.hypot(d.spot.x - eye.x, d.spot.y - eye.y) < 1.4)
    const over = !door && places.vault(map(), eye, Math.cos(eye.yaw), Math.sin(eye.yaw))
    if (over) return { text: over.z < eye.z ? 'Jump down' : 'Climb out', go: () => { leap = { from: { ...eye }, to: over, at: 0 } } }
    return door && { text: 'Go in: ' + (door.name === 'House' ? 'a home' : door.name), go: () => enter(door.id) }
  }
  const way = eye.z < 1 && map().exits.find(e => Math.hypot(e.x + 0.5 - eye.x, e.y + 0.5 - eye.y) < 1.5)
  return way && { text: way.to === 'out' ? 'Go outside' : way.to > here.level ? 'Go down' : 'Go up', go: () => exit(way.to) }
}
function use() { const { go } = near; near = null; $('use').hidden = true; go() }
input.onPress($('use'), () => near && use())

const fit = () => {
  if (!view) return
  view.renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2))
  view.renderer.setSize(field.clientWidth, field.clientHeight)
  view.camera.aspect = field.clientWidth / field.clientHeight
  view.camera.updateProjectionMatrix()
}
addEventListener('resize', fit)
let last = 0
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (!view || !region || !here || !free) return
  if (walking) {
    let x = stick.x, y = -stick.y
    for (const code of held) { x += KEYS[code]?.[0] ?? 0; y += KEYS[code]?.[1] ?? 0; turn((TURNS[code] ?? 0) * dt * 2, 0, 1) }
    const n = Math.max(1, Math.hypot(x, y)), speed = 4.2 * dt / n, c = Math.cos(eye.yaw), s = Math.sin(eye.yaw), ground = map()
    // A walker with a width of half a square that slides along walls, and climbs the stairs of a factory.
    const go = (px, py) => { const z = places.floorAt(ground, px, py, eye.z, 0.24); if (z !== null) Object.assign(eye, { x: px, y: py, z }) }
    if (leap) { // over the bank of a trench
      const t = leap.at = Math.min(1, leap.at + dt / 0.45), { from, to } = leap
      Object.assign(eye, { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t + 2.4 * t * (1 - t) })
      if (t === 1) { eye.z = to.z; leap = null }
    } else {
      go(eye.x + (c * y - s * x) * speed, eye.y)
      go(eye.x, eye.y + (s * y + c * x) * speed)
    }
    view.look({ ...eye, z: eye.z + 1.4 })
  } else view.look({ x: bird.x, y: bird.y + bird.high * 0.55, z: bird.high, yaw: -Math.PI / 2, pitch: -1.05 })
  if (now - waiting > 120) {
    waiting = now
    near = reach()
    $('use').hidden = !near
    if (near && $('use').textContent !== near.text) $('use').textContent = near.text
  }
  view.draw()
}
if (matchMedia('(max-width: 760px)').matches) $('fold').click()
panel()
town()
requestAnimationFrame(frame)
// For the browser test.
window.mapTable = { under, ready: () => busy, region: () => region, here: () => here, eye, bird, view: () => view, walking: () => walking, style: () => style }
