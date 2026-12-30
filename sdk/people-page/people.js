// The people page: look at everybody in the library, watch them move, and take the code or sprite sheets with you.
import { people as library, peoplemainstreet, spritemaker, sprites } from './sdk.js'
import * as THREE from './three.js'

const $ = id => document.getElementById(id), coarse = matchMedia('(pointer: coarse)').matches
const title = text => (text[0].toUpperCase() + text.slice(1)).replaceAll('-', ' '), WORDS = { mainstreet: 'Main Street', fifties: '1950s', seventies: '1970s', nineties: '1990s', '': 'Anybody', ready: 'Ready-made' }
const say = text => { $('said').textContent = text }

// ---- The stage ----
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80), sun = new THREE.DirectionalLight('#fff4e4', 2.2)
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true
scene.background = new THREE.Color('#8fa9b8'); sun.position.set(-3, 7, 5); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 })
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#8fa9b8' })); floor.receiveShadow = true
scene.add(new THREE.HemisphereLight('#ffffff', '#8a8478', 1.8), sun, floor); $('view').append(renderer.domElement)
const folk = await library.loadPeople({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/', unit: 1, quality: coarse ? 'low' : 'medium', mainstreet: peoplemainstreet.mainstreet })
const [ready, weapons, wears, { moves }] = [await folk.readyMade(), await folk.weapons(), await folk.wears(), await fetch('./art/moves/moves.json').then(r => r.json())]

// ---- What is asked for. It lives in the address, so a link shows somebody else the same person. ----
const asked = { era: 'west', role: '', look: '', weapon: '', hat: '', extra: '', style: '', noir: '', quality: coarse ? 'low' : 'medium', seed: 5, crowd: '', move: 'stand', turn: 20, height: '96', directions: '8', tilt: '30' }
const worn = head => Object.keys(wears).filter(n => head === (wears[n].on === 'head'))
const eras = [...folk.eras(), 'ready'], looksOf = () => asked.era === 'ready' ? ready : folk.looks({ era: asked.era, ...asked.role && { role: asked.role } })
const BASIC = ['stand', 'talk', 'walk', 'run', 'aim', 'attack', 'hit', 'fall', 'sit', 'kneel']
const LISTS = {
  era: () => eras, role: () => asked.era === 'ready' ? [''] : ['', ...folk.roles(asked.era), ...folk.looks({ era: asked.era, role: 'monster' }).length && asked.era !== 'monsters' ? ['monster'] : []].filter((r, i, all) => all.indexOf(r) === i),
  look: () => asked.era === 'ready' ? ready : ['', ...looksOf()], weapon: () => ['', ...weapons], hat: () => ['', ...worn(true)], extra: () => ['', ...worn(false)], noir: () => ['', 'classic', 'steel', 'neon', 'pulp'], style: () => ['', 'regular', 'comic', 'toon', 'mainstreet'], quality: () => ['low', 'medium', 'high'],
  move: () => [...BASIC, ...Object.keys(moves).filter(m => !BASIC.includes(m)).sort()], directions: () => ['8', '4', '2', '1'], height: () => ['32', '48', '64', '96', '128', '192', '256'], tilt: () => ['0', '15', '30', '45', '55'],
}
const names = () => Object.fromEntries(Object.entries(wears).map(([n, w]) => [n, w.name]))
const SAID = { style: { '': 'As the era is drawn' }, weapon: { '': 'Empty hands' }, hat: { '': 'Their own', ...names() }, extra: { '': 'None', ...names() }, noir: { '': 'In colour' }, look: { '': 'By seed' }, height: Object.fromEntries(LISTS.height().map(h => [h, h + ' pixels'])), tilt: { 0: 'From the side', 15: 'A little above', 30: 'From above', 45: 'High up', 55: 'Steep' } }
const NAMES = { look: 'Outfit', noir: 'Print', move: 'Move', directions: 'Sides', height: 'Grown-up height', tilt: 'Camera' }
for (const [key, value] of new URLSearchParams(location.hash.slice(1))) if (key === 'seed' && /^\d{1,9}$/.test(value)) asked.seed = Number(value); else if (key === 'crowd') asked.crowd = ['1', 'mix'].includes(value) ? value : ''; else if (LISTS[key]?.().includes(value)) asked[key] = value

const boxes = new Map()
function choice(key, where, change) {
  const label = document.createElement('label'), select = document.createElement('select')
  label.append(NAMES[key] ?? title(key), select); select.dataset.key = key; select.onchange = () => { asked[key] = select.value; change(key) }
  boxes.set(key, select); $(where).append(label)
}
function fill() {
  for (const [key, select] of boxes) {
    const list = LISTS[key](); if (!list.includes(asked[key])) asked[key] = list[0]
    select.replaceChildren(...list.map(v => new Option(SAID[key]?.[v] ?? WORDS[v] ?? title(v), v))); select.value = asked[key]
  }
  $('seed').value = asked.seed; $('one').setAttribute('aria-pressed', !asked.crowd); $('crowd').setAttribute('aria-pressed', asked.crowd === '1'); $('mix').setAttribute('aria-pressed', asked.crowd === 'mix')
  history.replaceState(null, '', '#' + new URLSearchParams(Object.entries(asked).filter(([k, v]) => v !== '' && k !== 'turn')))
}

// ---- Who is on the stage ----
/** Who stands there and what they do. The two change together: whoever is still here has not learned the next move. */
let cast = [], doing = 'stand', busy = Promise.resolve(), sheets = null, actor = null, began = 0
const styleNow = () => asked.style || (asked.era === 'ready' ? 'regular' : library.styleOf(asked.era)), own = (move = asked.move) => BASIC.includes(move) ? [] : [move]
const want = () => ({ ...asked.era === 'ready' ? { ready: asked.look } : { era: asked.era, ...asked.role && { role: asked.role }, ...asked.look && { look: asked.look } }, seed: asked.seed, ...asked.weapon && { weapon: asked.weapon }, ...wearing().length && { wears: wearing() } }), wearing = () => [asked.hat, asked.extra].filter(Boolean)
const change = work => busy = busy.then(work).catch(e => { console.error(e); say(e.message) })
function show() {
  fill(); code()
  return change(async () => {
    say(''); $('where').textContent = 'On their way…'
    folk.restyle(asked.crowd === 'mix' ? asked.style || 'regular' : styleNow(), asked.noir || null)
    const list = asked.crowd === 'mix' ? await folk.fighters({ count: 12, seed: asked.seed }) : asked.crowd ? asked.era === 'ready' ? Array.from({ length: 12 }, (_, i) => ({ ready: ready[(ready.indexOf(asked.look) + i) % ready.length], seed: i })) : folk.dealt({ ...want(), count: 12 }) : [folk.whoIs(want())]
    const move = asked.move, next = list.map(w => folk.make(asked.crowd === 'mix' ? w : { ...w, weapon: asked.weapon || null, wears: wearing() }, { moves: own(move) }))
    try { await Promise.all(next.map(p => p.ready)) } catch (e) { next.forEach(p => p.dispose()); throw e }
    cast.forEach(p => p.dispose()); cast = next; doing = move; began = performance.now()
    cast.forEach((p, i) => { const n = cast.length > 1 ? 6 : 1; const row = Math.floor(i / n), at = (i + row * 2) % n + row * 0.5; p.root.position.set((at - (n - 0.5) / 2) * 0.95, 0, -row * 1.3); scene.add(p.root) })
    const names = [...new Set(cast.map(p => title((p.who.ready ?? p.who.look).replace(asked.era + '-', ''))))]
    $('where').textContent = asked.crowd === 'mix' ? '12 random fighters' : names.length > 1 ? `${cast.length} people, ${names.length} outfits` : names[0]
    fit()
  })
}
function fit() {
  const { clientWidth: w, clientHeight: h } = $('view'); if (!w || !h) return
  renderer.setSize(w, h); camera.aspect = w / h
  const wide = cast.length > 1 ? 6.2 : 1.7, high = cast.length > 1 ? 2.9 : 2.35, far = Math.max(high, wide / camera.aspect) / 2 / Math.tan(camera.fov * Math.PI / 360)
  camera.position.set(0, 1.35 + (cast.length > 1 ? 0.9 : 0), far + 0.6); camera.lookAt(0, 0.92, 0); camera.updateProjectionMatrix()
}
addEventListener('resize', fit)
function moment(t) {
  const m = doing, round = long => (t % long) / long, once = Math.min(1, round(1.8) * 1.5), act = own(m)[0]
  return { time: t, ...m === 'walk' && { walked: t * 1.3, pace: 1 }, ...m === 'run' && { walked: t * 3, pace: 1.6 }, ...m === 'talk' && { talk: 1 }, ...m === 'aim' && { aim: 1 }, ...m === 'attack' && { swing: round(1.6) < 0.7 ? round(1.6) / 0.7 : -1 },
    ...m === 'hit' && { hurt: Math.max(0, 1 - round(1.4) * 2) }, ...m === 'fall' && { down: once }, ...m === 'sit' && { sit: 0.46 }, ...m === 'kneel' && { kneel: 1 }, ...act && { act, at: moves[act].loop ? round(1.4) : once } }
}
let last = performance.now()
function draw(now = performance.now()) {
  const t = (now - began) / 1000, dt = Math.min(0.1, (now - last) / 1000); last = now
  for (const [i, p] of cast.entries()) { p.root.rotation.y = asked.turn * Math.PI / 180; p.move(moment(t + (cast.length > 1 ? i * 0.37 : 0))) }
  renderer.render(scene, camera)
  if (actor) play(dt)
}

// ---- Sprite sheets ----
let gone = 0
function play(dt) {
  const canvas = $('played'), x = canvas.getContext('2d'), list = Object.keys(sheets.data.moves), sides = sheets.data.directions
  gone += dt; if (gone > 1.6) { gone = 0; const n = sides.indexOf(actor.direction) + 1; if (n >= sides.length) actor.play(list[(list.indexOf(actor.move) + 1) % list.length]); actor.turn({ down: 0, 'down-right': 45, right: 90, 'up-right': 135, up: 180, 'up-left': 225, left: 270, 'down-left': 315 }[sides[n % sides.length]]) }
  if (actor.done) actor.play(actor.move, { again: true })
  actor.update(dt); x.clearRect(0, 0, canvas.width, canvas.height); x.imageSmoothingEnabled = false
  actor.draw(x, canvas.width / 2, canvas.height - 34, Math.max(1, Math.floor(150 / sheets.data.height)))
  x.fillStyle = '#16232c'; x.font = '13px system-ui, sans-serif'; x.fillText(`${sheets.data.moves[actor.move].label}, ${actor.direction}`, 8, 18)
}
function forget() { sheets = actor = null; $('played').hidden = true; $('save').disabled = true }
$('make').onclick = () => { say('Drawing every side…'); change(async () => {
  forget()
  sheets = await spritemaker.makeSheets(folk, cast[0].who, { moves: $('moves').value.split(',').map(m => m.trim()).filter(Boolean), directions: Number(asked.directions), height: Number(asked.height), tilt: Number(asked.tilt), toward: asked.tilt === '0' ? 20 : 0, style: styleNow(), noir: asked.noir || null })
  actor = sprites.Sprites.of(sheets).spawn(); gone = 0; $('played').hidden = false; $('save').disabled = false; fit()
  const n = Object.values(sheets.data.moves).reduce((sum, m) => sum + Object.values(m.frames).reduce((k, f) => k + f.length, 0), 0), images = Object.values(sheets.images)
  say(`${n} pictures on ${images.length === 1 ? 'one image' : images.length + ' images'}, ${images[0].width} × ${images[0].height}`)
}) }
$('save').onclick = () => change(async () => {
  // The licence goes along with the pictures.
  const text = new Uint8Array(await (await fetch('./art/SOURCES.txt')).arrayBuffer()), link = document.createElement('a')
  link.href = URL.createObjectURL(await spritemaker.zipSheets(folk, sheets, { 'SOURCES.txt': text })); link.download = `${cast[0].who.ready ?? cast[0].who.look}-sprites.zip`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 5000)
})

// ---- The code ----
function code() {
  if (asked.crowd === 'mix') return $('code').textContent = `// Name the people, hats, extras and weapons you want. The game deals from what is in the folder.\nnpx xcartridge people-art modern ./art/townspeople \\\n  goose,modern-hoodie,hat-pirate,addon-tesla,plunger\n\nconst people = await loadPeople({ THREE, GLTFLoader, renderer,\n  art: './art/townspeople/' })\nfor (const who of await people.fighters({ count: 12, seed: ${asked.seed} }))\n  scene.add(people.make(who).root)\n`
  const main = asked.era === 'mainstreet', extra = [...asked.era === 'ready' ? [asked.look] : [], ...asked.weapon ? [asked.weapon] : [], ...wearing(), ...own()], era = asked.era === 'ready' ? 'modern' : asked.era, act = own()[0], json = o => JSON.stringify(o)
  $('code').textContent = `npx xcartridge people-art ${era} ./art/townspeople${extra.length ? ' ' + extra.join() : ''}\n\n`
    + `import { loadPeople } from '@xcartridge/people'\n${main ? "import { mainstreet } from '@xcartridge/people-mainstreet'\n" : ''}\n`
    + `const people = await loadPeople({ THREE, GLTFLoader, renderer,\n  art: './art/townspeople/', style: '${styleNow()}'${asked.noir && `, noir: '${asked.noir}'`}${main ? ', mainstreet' : ''} })\n`
    + (asked.crowd && asked.era !== 'ready' ? `const crowd = people.dealt(${json({ ...want(), count: 12 })})\n  .map(who => people.make(who))\n` : `const person = people.make(${json(want())}${act ? `,\n  { moves: ['${act}'] }` : ''})\nscene.add(person.root)\n`)
}
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('code').textContent); return say('Copied') } catch { /* no secure address: the old way below */ }
  getSelection().selectAllChildren($('code'))
  say(document.execCommand('copy') ? 'Copied' : 'The code is selected. Copy it by hand')
}

// ---- The panel ----
for (const key of ['era', 'role', 'look', 'weapon', 'hat', 'extra', 'style', 'noir', 'quality']) choice(key, 'who', async k => { forget(); if (k === 'era') { asked.role = ''; asked.look = '' } if (k === 'role') asked.look = ''; if (k === 'quality') await change(() => folk.setQuality(asked.quality)); show() })
choice('move', 'doing', show)
for (const key of ['directions', 'height', 'tilt']) choice(key, 'sheet', () => { forget(); fill() })
$('moves').onchange = forget
$('seed').onchange = () => { asked.seed = Math.min(999999999, Math.max(0, Math.floor(Number($('seed').value) || 0))); forget(); show() }
$('dice').onclick = () => { asked.seed = Math.floor(Math.random() * 1e6); if (asked.era === 'ready') asked.look = ready[Math.floor(Math.random() * ready.length)]; else asked.look = ''; forget(); show() }
$('one').onclick = () => { asked.crowd = ''; show() }; $('crowd').onclick = () => { asked.crowd = '1'; show() }; $('mix').onclick = () => { asked.crowd = 'mix'; show() }
$('turn').oninput = () => { asked.turn = Number($('turn').value) }
let hold = null
$('view').onpointerdown = e => { hold = { x: e.clientX, turn: asked.turn }; $('view').setPointerCapture(e.pointerId) }
$('view').onpointermove = e => { if (hold) { asked.turn = ((hold.turn + (e.clientX - hold.x) * 0.7 + 180) % 360 + 360) % 360 - 180; $('turn').value = asked.turn } }
$('view').onpointerup = $('view').onpointercancel = () => { hold = null }
$('fold').onclick = () => { const folded = document.body.classList.toggle('folded'); $('fold').textContent = folded ? 'Show' : 'Hide'; $('fold').setAttribute('aria-expanded', !folded); fit() }
if (asked.quality !== (coarse ? 'low' : 'medium')) await folk.setQuality(asked.quality)
if (coarse && innerWidth < 760) $('fold').click()
await show(); renderer.setAnimationLoop(draw)
/** For the test. */
window.peoplePage = { ready: () => busy, asked, cast: () => cast, sheets: () => sheets, draw, renderer }
