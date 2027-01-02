// The people page: look at everybody in the library, watch them move, and take the code or sprite sheets with you.
import { people as library, peoplefire, peoplemainstreet, spritemaker, sprites } from './sdk.js'
import * as THREE from './three.js'

const $ = id => document.getElementById(id), coarse = matchMedia('(pointer: coarse)').matches
const title = text => (text[0].toUpperCase() + text.slice(1)).replaceAll('-', ' '), WORDS = { wwii: 'Second World War', mainstreet: 'Main Street', fifties: '1950s', seventies: '1970s', nineties: '1990s', muhi: 'Hungary 1241', waterloo: 'Waterloo 1815', '': 'Anybody', ready: 'Ready-made', animals: 'Animals and mechs' }
const say = text => { $('said').textContent = text }

// ---- The stage ----
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80), sun = new THREE.DirectionalLight('#fff4e4', 2.2)
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true
scene.background = new THREE.Color('#8fa9b8'); sun.position.set(-3, 7, 5); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 })
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#8fa9b8' })); floor.receiveShadow = true
scene.add(new THREE.HemisphereLight('#ffffff', '#8a8478', 1.8), sun, floor); $('view').append(renderer.domElement)
/** The level this page starts at. It is not copied into the code, because the reader did not choose it. */
const START = coarse ? 'low' : 'medium'
const folk = await library.loadPeople({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/', unit: 1, quality: START, mainstreet: peoplemainstreet.mainstreet })
const [ready, weapons, wears, animals, modules, { moves }, { models }] = [await folk.readyMade(), await folk.weapons(), await folk.wears(), await folk.animals(), await folk.modules(), ...await Promise.all(['moves/moves', 'library/plugin'].map(f => fetch(`./art/${f}.json`).then(r => r.json())))]

// ---- What is asked for. It lives in the address, so a link shows somebody else the same person. ----
const asked = { era: 'west', role: '', look: '', hardpoint: '0', weapon: '', mounts: '', hat: '', extra: '', style: '', face: '', noir: '', quality: START, seed: 5, crowd: '', move: 'stand', turn: 20, height: '96', directions: '8', tilt: '30' }
const worn = head => Object.keys(wears).filter(n => head === (wears[n].on === 'head'))
const eras = [...folk.eras(), 'ready', 'animals'], beast = () => asked.era === 'animals', byName = () => beast() || asked.era === 'ready', tags = [...new Set(ready.flatMap(id => models[id].tags))].sort()
const looksOf = () => beast() ? Object.keys(animals).filter(id => !asked.role || animals[id].kind === asked.role) : asked.era === 'ready' ? ready.filter(id => !asked.role || models[id].tags.includes(asked.role)) : folk.looks({ era: asked.era, ...asked.role && { role: asked.role } })
const BASIC = ['stand', 'talk', 'walk', 'run', 'aim', 'attack', 'hit', 'fall', 'sit', 'kneel'], basic = () => beast() ? BASIC.filter(m => !/aim|sit|kneel/.test(m)) : BASIC, acts = () => rider() ? ridden() : beast() ? animals[asked.look].moves : moves, handy = list => () => beast() ? [''] : ['', ...list]
// A rider keeps their own weapon until another is chosen. A mech has one for each hardpoint: `mounts` lists them once one of them changed.
const rider = () => beast() && animals[asked.look]?.kind === 'rider', mech = () => beast() && animals[asked.look]?.hardpoints, mounts = () => { const own = asked.mounts.split(','); return mech().map((h, i) => own[i] === 'none' ? null : own[i] || h.weapon) }
/** What a rider can do with any weapon, and with the one they came with. */
const ridden = () => Object.fromEntries(Object.entries(animals[asked.look].moves).filter(([m]) => !asked.weapon || (asked.weapon === 'none' ? !/slash|thrust|fire|shoot|attack/.test(m) : !/^(slash|thrust|fire|shoot)$/.test(m))))
const LISTS = {
  era: () => eras, role: () => beast() ? ['', 'animal', 'horse', 'rider', 'dinosaur', 'mech'] : asked.era === 'ready' ? ['', ...tags] : ['', ...folk.roles(asked.era), ...folk.looks({ era: asked.era, role: 'monster' }).length && asked.era !== 'monsters' ? ['monster'] : []].filter((r, i, all) => all.indexOf(r) === i),
  look: () => byName() ? looksOf() : ['', ...looksOf()], hardpoint: () => mech() ? mech().map((_, i) => String(i)) : ['0'], weapon: () => mech() ? ['none', ...modules] : rider() ? ['', 'none', ...weapons] : handy(weapons)(), hat: handy(worn(true)), extra: handy(worn(false)), noir: () => ['', 'classic', 'steel', 'neon', 'pulp'], style: () => ['', 'regular', 'comic', 'toon', 'mainstreet'], quality: () => ['low', 'medium', 'high', 'ultra'],
  face: () => styleNow() === 'toon' && !byName() ? ['', 'sitcom', 'wacky'] : [''], // made-up faces are for our outfits, drawn as a toon
  move: () => [...basic(), ...Object.keys(acts()).filter(m => !basic().includes(m)).sort()], directions: () => ['8', '4', '2', '1'], height: () => ['32', '48', '64', '96', '128', '192', '256'], tilt: () => ['0', '15', '30', '45', '55'],
}
const names = () => Object.fromEntries(Object.entries(wears).map(([n, w]) => [n, w.name]))
const SAID = { style: { '': 'As the era is drawn' }, get role() { return beast() ? { '': 'All of them', animal: 'Dogs, cats and a dragon', horse: 'Horses', rider: 'Riders', dinosaur: 'Dinosaurs', mech: 'Mechs' } : {} }, get hardpoint() { return mech() ? mech().map(h => h.label) : ['None'] }, get weapon() { return rider() ? { '': 'Their own', none: 'Empty hands' } : mech() ? { none: 'Nothing' } : { '': 'Empty hands' } }, hat: { '': 'Their own', ...names() }, extra: { '': 'None', ...names() }, noir: { '': 'In colour' }, face: { '': 'Their own' }, get look() { return beast() ? Object.fromEntries(Object.entries(animals).map(([id, a]) => [id, a.name])) : { '': 'By seed' } }, height: Object.fromEntries(LISTS.height().map(h => [h, h + ' pixels'])), tilt: { 0: 'From the side', 15: 'A little above', 30: 'From above', 45: 'High up', 55: 'Steep' } }
const NAMES = { look: 'Outfit', noir: 'Print', move: 'Move', directions: 'Sides', height: 'Grown-up height', tilt: 'Camera' }
for (const [key, value] of new URLSearchParams(location.hash.slice(1))) if (key === 'seed' && /^\d{1,9}$/.test(value)) asked.seed = Number(value); else if (key === 'crowd') asked.crowd = ['1', 'mix'].includes(value) ? value : ''; else if (key === 'mounts') asked.mounts = value.split(',').map(w => w === 'none' || modules.includes(w) ? w : '').join(); else if (LISTS[key]?.().includes(value)) asked[key] = value

const boxes = new Map()
function choice(key, where, change) {
  const label = document.createElement('label'), select = document.createElement('select')
  label.append(NAMES[key] ?? title(key), select); select.dataset.key = key; select.onchange = () => { asked[key] = select.value; change(key) }
  boxes.set(key, select); $(where).append(label)
}
function fill() {
  if (!beast()) asked.mounts = ''
  for (const [key, select] of boxes) {
    if (key === 'weapon' && mech()) asked.weapon = mounts()[asked.hardpoint] ?? 'none'
    const list = LISTS[key](); if (!list.includes(asked[key])) asked[key] = list[0]
    select.replaceChildren(...list.map(v => new Option(SAID[key]?.[v] ?? WORDS[v] ?? title(v), v))); select.value = asked[key]; select.disabled = list.length < 2 // nothing to choose for an animal
  }
  $('seed').value = asked.seed; $('one').setAttribute('aria-pressed', !asked.crowd); $('crowd').setAttribute('aria-pressed', asked.crowd === '1'); $('mix').setAttribute('aria-pressed', asked.crowd === 'mix')
  history.replaceState(null, '', '#' + new URLSearchParams(Object.entries(asked).filter(([k, v]) => v !== '' && k !== 'turn' && !(mech() ? k === 'weapon' : k === 'hardpoint'))))
}

// ---- Who is on the stage ----
/** Who stands there and what they do. The two change together: whoever is still here has not learned the next move. */
let cast = [], doing = { move: 'stand' }, fire = null, busy = Promise.resolve(), sheets = null, actor = null, began = 0
const styleNow = () => asked.style || (byName() ? 'regular' : library.styleOf(asked.era)), own = () => basic().includes(asked.move) ? [] : [asked.move]
const want = () => beast() ? { animal: asked.look, ...rider() && asked.weapon && { weapon: asked.weapon === 'none' ? null : asked.weapon }, ...mech() && asked.mounts && { loadout: mounts() } } : ({ ...asked.era === 'ready' ? { ready: asked.look } : { era: asked.era, ...asked.role && { role: asked.role }, ...asked.look && { look: asked.look } }, seed: asked.seed, ...asked.face && { toon: asked.face }, ...asked.weapon && { weapon: asked.weapon }, ...wearing().length && { wears: wearing() } }), wearing = () => [asked.hat, asked.extra].filter(Boolean)
const change = work => busy = busy.then(work).catch(e => { console.error(e); say(e.message) })
function show() {
  fill(); code()
  return change(async () => {
    say(''); $('where').textContent = 'On their way…'
    folk.restyle(asked.crowd === 'mix' ? asked.style || 'regular' : styleNow(), asked.noir || null)
    const list = asked.crowd === 'mix' ? await folk.fighters({ count: 12, seed: asked.seed }) : asked.crowd ? beast() ? Array(12).fill(folk.whoIs(want())) : asked.era === 'ready' ? Array.from({ length: 12 }, (_, i) => ({ ready: looksOf()[(looksOf().indexOf(asked.look) + i) % looksOf().length], seed: i })) : folk.dealt({ ...want(), count: 12 }) : [folk.whoIs(want())]
    // Animals walk and run at their own speed here, so those are moves like any other. How long each move takes is in their list.
    const move = asked.move, [act] = beast() && /walk|run/.test(move) ? [move === 'run' ? 'jog' : move] : own(), told = beast() ? acts()[move === 'fall' ? 'death' : act] ?? {} : acts()[act] ?? {}, soon = { move, act, loop: act === 'jog' || told.loop, long: act === 'jog' ? acts().run?.seconds ?? acts().walk.seconds : told.seconds, burns: act === 'fire-breath' }
    const next = list.map(w => folk.make(asked.crowd === 'mix' || beast() ? w : { ...w, weapon: asked.weapon || null, wears: wearing() }, { moves: own() }))
    try { await Promise.all(next.map(p => p.ready)) } catch (e) { next.forEach(p => p.dispose()); throw e }
    cast.forEach(p => p.dispose()); cast = next; doing = soon; began = performance.now()
    if (fire) { fire.removeFromParent(); fire.dispose(); fire = null }
    if (doing.burns) scene.add(fire = new (peoplefire.flames(THREE))({ flat: styleNow() !== 'regular' || !!asked.noir, ...asked.noir && { colours: ['#ffffff', '#c8102e', '#5a0714'], ink: '#000000' } }))
    cast.forEach((p, i) => { const n = cast.length > 1 ? 6 : 1; const row = Math.floor(i / n), at = (i + row * 2) % n + row * 0.5; p.root.position.set((at - (n > 1 ? 2.75 : 0)) * 0.95, 0, -row * 1.3); scene.add(p.root) })
    const names = [...new Set(cast.map(p => title((p.who.animal ?? p.who.ready ?? p.who.look).replace(asked.era + '-', ''))))]
    $('where').textContent = asked.crowd === 'mix' ? '12 random fighters' : names.length > 1 ? `${cast.length} people, ${names.length} outfits` : cast.length > 1 ? `${cast.length} × ${names[0]}` : names[0]
    fit()
  })
}
function fit() {
  const { clientWidth: w, clientHeight: h } = $('view'); if (!w || !h) return
  renderer.setSize(w, h); camera.aspect = w / h
  const wide = cast.length > 1 ? 6.2 : 1.7, high = cast.length > 1 ? 2.9 : 2.35, far = Math.max(high, wide / camera.aspect) / 2 / Math.tan(camera.fov * Math.PI / 360)
  camera.position.set(0, 1.35 + (cast.length > 1 ? 0.9 : 0), far + 0.6); camera.lookAt(0, 0.92, 0); camera.updateProjectionMatrix()
  // A dragon or a pair of wings comes out smaller here, and a cat bigger, so that all of it is in the picture.
  const at = new THREE.Vector3(), room = cast.length > 1 ? 0.55 : Math.max(high * camera.aspect, wide) / 2.2
  for (const p of cast) {
    let top = 0, reach = 0
    p.root.scale.setScalar(1)
    for (let i = 0; i < 8; i++) { p.move(moment(i / 4)); p.root.updateMatrixWorld(true); p.root.traverse(b => { if (b.isBone) { at.setFromMatrixPosition(b.matrixWorld).sub(p.root.position); top = Math.max(top, at.y); reach = Math.max(reach, Math.hypot(at.x, at.z)) } }) }
    if (p.who.animal) { const { height, kind } = animals[p.who.animal]; top = Math.max(top, height * 1.06); if (kind === 'mech') reach *= 1.5 } // armour and weapons go on past the last bone
    if (p.who.animal || cast.length === 1 && top > 2.1) p.root.scale.setScalar(Math.min(p.who.animal ? 2.5 : 1, 2 / top, room / reach))
  }
}
addEventListener('resize', fit)
function moment(t) {
  const { move: m, act, loop, long } = doing, round = long => (t % long) / long, once = long ? Math.min(1, round(long + 0.6) * (long + 0.6) / long) : Math.min(1, round(1.8) * 1.5)
  if (act) return { time: t, act, at: loop ? round(long ?? 1.4) : once }
  return { time: t, ...m === 'walk' && { walked: t * 1.3, pace: 1 }, ...m === 'run' && { walked: t * 3, pace: 1.6 }, ...m === 'talk' && { talk: 1 }, ...m === 'aim' && { aim: 1 }, ...m === 'attack' && { swing: round(1.6) < 0.7 ? round(1.6) / 0.7 : -1 },
    ...m === 'hit' && { hurt: Math.max(0, 1 - round(1.4) * 2) }, ...m === 'fall' && { down: once }, ...m === 'sit' && { sit: 0.46 }, ...m === 'kneel' && { kneel: 1 } }
}
/** The fire of a dragon goes ahead and a little down. */
function breathe(p, dt) {
  const turn = p.root.rotation.y, down = 0.25, size = p.root.scale.x
  fire.blow(p.muzzle(), { x: Math.sin(turn) * Math.cos(down), y: -Math.sin(down), z: Math.cos(turn) * Math.cos(down) }, dt, { size: 1.25 * size, speed: 11 * size, life: 0.9 })
}
let last = performance.now()
function draw(now = performance.now()) {
  const t = (now - began) / 1000, dt = Math.min(0.1, (now - last) / 1000); last = now
  for (const [i, p] of cast.entries()) { p.root.rotation.y = asked.turn * Math.PI / 180; const m = moment(t + (cast.length > 1 ? i * 0.37 : 0)); p.move(m); if (fire && m.at > 0.1 && m.at < 0.4) breathe(p, dt) }
  fire?.update(dt)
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
  link.href = URL.createObjectURL(await spritemaker.zipSheets(folk, sheets, { 'SOURCES.txt': text })); link.download = `${cast[0].who.animal ?? cast[0].who.ready ?? cast[0].who.look}-sprites.zip`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 5000)
})

// ---- The code ----
function code() {
  if (asked.crowd === 'mix') return $('code').textContent = `// Name the people, hats, extras and weapons you want. The game deals from what is in the folder.\nnpx xcartridge people-art modern ./art/townspeople \\\n  goose,modern-hoodie,hat-pirate,addon-tesla,plunger\n\nconst people = await loadPeople({ THREE, GLTFLoader, renderer,\n  art: './art/townspeople/' })\nfor (const who of await people.fighters({ count: 12, seed: ${asked.seed} }))\n  scene.add(people.make(who).root)\n`
  // Somebody alone brings their own finer shape. A crowd needs it of everybody.
  const main = asked.era === 'mainstreet', level = asked.quality, finer = level === 'high' || level === 'ultra', alone = finer && !main && (!asked.crowd || byName()), fine = name => alone ? `${name}:${level}` : name
  const extra = [...byName() || alone ? [fine(byName() ? asked.look : folk.whoIs(want()).look)] : [], ...mech() ? [...new Set(asked.mounts.split(','))].filter(w => w && w !== 'none' && !mech().some(h => h.weapon === w)) : asked.weapon && asked.weapon !== 'none' ? [fine(asked.weapon)] : [], ...wearing().map(fine), ...beast() ? [] : own(), ...finer && !alone ? [level] : []], era = byName() ? 'modern' : asked.era, act = own()[0], json = o => JSON.stringify(o)
  $('code').textContent = `npx xcartridge people-art ${era} ./art/townspeople${extra.length ? ' ' + extra.join() : ''}\n\n`
    + `import { loadPeople } from '@xcartridge/people'\n${main ? "import { mainstreet } from '@xcartridge/people-mainstreet'\n" : ''}\n`
    + `const people = await loadPeople({ THREE, GLTFLoader, renderer,\n  art: './art/townspeople/', style: '${styleNow()}'${asked.noir && `, noir: '${asked.noir}'`}${level === START || alone ? '' : `, quality: '${level}'`}${main ? ', mainstreet' : ''} })\n`
    + (asked.crowd && !byName() ? `const crowd = people.dealt(${json({ ...want(), count: 12 })})\n  .map(who => people.make(who))\n` : `const person = people.make(${json({ ...want(), ...alone && { quality: level } })}${act ? `,\n  { moves: ['${act}'] }` : ''})\nscene.add(person.root)\n`)
    + (act === 'fire-breath' ? `\n// Its fire: import { flames } from '@xcartridge/people-fire'\nconst fire = new (flames(THREE))()\nscene.add(fire)\n// Every frame, and blow while the move is at 0.1 to 0.4:\nfire.blow(person.muzzle(), way, seconds, { size: 1.25 })\nfire.update(seconds)\n` : '')
}
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('code').textContent); return say('Copied') } catch { /* no secure address: the old way below */ }
  getSelection().selectAllChildren($('code'))
  say(document.execCommand('copy') ? 'Copied' : 'The code is selected. Copy it by hand')
}

// ---- The panel ----
for (const key of ['era', 'role', 'look', 'hardpoint', 'weapon', 'hat', 'extra', 'style', 'face', 'noir', 'quality']) choice(key, 'who', async k => {
  forget(); if (k === 'era') { asked.role = ''; asked.look = '' } if (k === 'role') asked.look = ''
  if (beast() && /era|role|look/.test(k)) { asked.mounts = asked.weapon = ''; asked.hardpoint = '0' }
  if (k === 'weapon' && mech()) { const all = mech().map((_, i) => asked.mounts.split(',')[i] ?? ''); all[asked.hardpoint] = asked.weapon; asked.mounts = all.join() }
   if (k === 'quality') await change(() => folk.setQuality(asked.quality))
  show()
})
choice('move', 'doing', show)
for (const key of ['directions', 'height', 'tilt']) choice(key, 'sheet', () => { forget(); fill() })
$('moves').onchange = forget
$('seed').onchange = () => { asked.seed = Math.min(999999999, Math.max(0, Math.floor(Number($('seed').value) || 0))); forget(); show() }
$('dice').onclick = () => { asked.seed = Math.floor(Math.random() * 1e6); if (byName()) asked.look = looksOf()[Math.floor(Math.random() * looksOf().length)]; else asked.look = ''; forget(); show() }
$('one').onclick = () => { asked.crowd = ''; show() }; $('crowd').onclick = () => { asked.crowd = '1'; show() }; $('mix').onclick = () => { asked.crowd = 'mix'; show() }
$('turn').oninput = () => { asked.turn = Number($('turn').value) }
let hold = null
$('view').onpointerdown = e => { hold = { x: e.clientX, turn: asked.turn }; $('view').setPointerCapture(e.pointerId) }
$('view').onpointermove = e => { if (hold) { asked.turn = ((hold.turn + (e.clientX - hold.x) * 0.7 + 180) % 360 + 360) % 360 - 180; $('turn').value = asked.turn } }
$('view').onpointerup = $('view').onpointercancel = () => { hold = null }
$('fold').onclick = () => { const folded = document.body.classList.toggle('folded'); $('fold').textContent = folded ? 'Show' : 'Hide'; $('fold').setAttribute('aria-expanded', !folded); fit() }
if (asked.quality !== START) await folk.setQuality(asked.quality)
if (coarse && innerWidth < 760) $('fold').click()
await show(); renderer.setAnimationLoop(draw)
/** For the test. */
window.peoplePage = { ready: () => busy, asked, cast: () => cast, sheets: () => sheets, fire: () => fire, draw, renderer }
