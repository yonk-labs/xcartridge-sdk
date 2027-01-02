// The vehicles page: drive or fly every one of them, shoot at another one that fires back, and take the code with you.
import { vehicles as rules, vehiclesview } from './sdk.js'
import * as THREE from './three.js'

const $ = id => document.getElementById(id), coarse = matchMedia('(pointer: coarse)').matches, { VEHICLES } = rules, UNIT = 1.2
const say = text => { $('said').textContent = text }

// ---- What is asked for. It lives in the address, so a link shows somebody else the same. ----
/** The level this page starts at. It is not copied into the code, because the reader did not choose it. */
const START = coarse ? 'low' : 'medium', kinds = Object.keys(VEHICLES)
const { AIRCRAFT } = rules, flies = kind => Object.hasOwn(AIRCRAFT, kind), rail = kind => !!VEHICLES[kind]?.rail, floats = kind => !!VEHICLES[kind]?.climb
const LISTS = { kind: [...kinds, ...Object.keys(AIRCRAFT)], other: kinds.filter(k => !rail(k)), style: ['regular', 'comic', 'toon'], noir: ['', 'classic', 'steel', 'neon', 'pulp'], quality: ['low', 'medium', 'high', 'ultra'] }
const NAMES = { kind: 'You', other: 'The other one', style: 'Style', noir: 'Print', quality: 'Quality' }, asked = { kind: 'sherman', other: 't72', style: 'regular', noir: '', quality: START }
const told = (key, v) => VEHICLES[v]?.name ?? AIRCRAFT[v]?.name ?? (v === '' ? 'In colour' : v[0].toUpperCase() + v.slice(1))
for (const [key, value] of new URLSearchParams(location.hash.slice(1))) if (LISTS[key]?.includes(value)) asked[key] = value

// ---- The field: a hill, some walls and a fence round it ----
const SIZE = 60, WALLS = [[14, -9, 3, 9], [-24, 9, 9, 3], [4, 20, 12, 3], [-20, -16, 4, 4], [24, 10, 3, 12]], HIGH = 1.7
const groundAt = (x, y) => { const r = Math.min(1, Math.hypot(x + 6, y + 20) / 15); return 3.4 * (1 - r * r) ** 2 }
const walled = (x, y) => WALLS.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h), inside = (x, y) => Math.abs(x) < SIZE / 2 && Math.abs(y) < SIZE / 2
const ground = o => !flies(o.state.kind)
const field = { groundAt: (x, y) => inside(x, y) ? groundAt(x, y) : 0, free: (x, y, v) => (v.up ?? 0) * UNIT > HIGH || inside(x, y) && !walled(x, y) && !both.some(o => o.state !== v && ground(o) && rules.covers(o.state, x, y)) }
// What flies may leave the field. Only the walls are in its way near the ground.
const airfield = { groundAt: (x, y) => inside(x, y) ? groundAt(x, y) : 0, free: (x, y) => !walled(x, y) }

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.1, 220), sun = new THREE.DirectionalLight('#fff4e4', 2.6)
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; $('view').append(renderer.domElement)
scene.background = new THREE.Color('#a9bcc6'); scene.fog = new THREE.Fog('#a9bcc6', 45, 110)
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 })
const grid = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), pen = grid.getContext('2d'); pen.fillStyle = '#a89f83'; pen.fillRect(0, 0, 128, 128); pen.fillStyle = '#9f967a'; pen.fillRect(0, 0, 64, 64); pen.fillRect(64, 64, 64, 64)
const map = Object.assign(new THREE.CanvasTexture(grid), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }); map.repeat.set(SIZE / 4, SIZE / 4)
const land = new THREE.PlaneGeometry(SIZE, SIZE, 90, 90).rotateX(-Math.PI / 2), at = land.attributes.position; for (let i = 0; i < at.count; i++) at.setY(i, groundAt(at.getX(i), at.getZ(i))); land.computeVertexNormals()
const floor = new THREE.Mesh(land, new THREE.MeshLambertMaterial({ map })), brick = new THREE.MeshLambertMaterial({ color: '#8c5f4b' }); floor.receiveShadow = true
scene.add(new THREE.HemisphereLight('#ffffff', '#8a8478', 1.6), sun, sun.target, floor)
// The land round the field, which goes along with whoever flies.
const wide = map.clone(); wide.repeat.set(300, 300); const beyond = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: wide })); beyond.position.y = -0.05; scene.add(beyond)
for (const [x, y, w, h] of [...WALLS, ...[[-1, -1, SIZE + 2, 1], [-1, SIZE, SIZE + 2, 1], [-1, 0, 1, SIZE], [SIZE, 0, 1, SIZE]].map(([a, b, w, h]) => [a - SIZE / 2, b - SIZE / 2, w, h])]) { const wall = new THREE.Mesh(new THREE.BoxGeometry(w, HIGH, h), brick); wall.position.set(x + w / 2, HIGH / 2, y + h / 2); wall.castShadow = wall.receiveShadow = true; scene.add(wall) }
const mark = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, fog: false })); mark.renderOrder = 9; scene.add(mark)

// ---- The railway, round the field. It is there for whoever picks a train. ----
const LINE = rules.makeTrack([[-44, -44], [44, -44], [44, 44], [-44, 44]].map(([x, y]) => ({ x, y })), { loop: true })
/** The cars that go with the one you picked. An engine pulls three, and a car gets an engine. */
const together = kind => VEHICLES[kind].speed ? [kind, 'coach', 'supply', 'caboose'] : ['pacific', kind, 'caboose']

// ---- The two of them ----
const view = await vehiclesview.loadVehicles({ THREE, GLTFLoader: THREE.GLTFLoader, renderer, art: './art/', unit: UNIT, style: asked.style, noir: asked.noir || null, quality: asked.quality })
const rails = view.rails(LINE); scene.add(rails.root)
const blasts = { now: null }, shotLook = new THREE.MeshBasicMaterial({ color: '#ffd59a', fog: false }), shotShape = new THREE.BoxGeometry(0.07, 0.07, 1.6)
/** `both[0]` is you. `life` goes from 1 to 0. */
let both = [], shots = [], cross = false, way = 0, busy = Promise.resolve(), moved = false
function start(i) {
  const old = both[i], kind = i ? asked.other : asked.kind, place = old && !flies(old.state.kind) && !old.train && !old.state.up ? { ...old.state, unit: UNIT } : i ? { x: 13, y: -16, yaw: 2.6, unit: UNIT } : { x: 0, y: 2, yaw: -0.7, unit: UNIT }
  // A helicopter stands on the field with its engine off. A plane has no room to take off here, so it starts in the air.
  old?.more?.forEach(m => m.look.dispose())
  if (rail(kind)) {
    const cars = together(kind), train = rules.makeTrain(cars, LINE, { at: old?.train?.at, unit: UNIT }), n = cars.indexOf(kind), looks = cars.map(k => view.make(k))
    looks.forEach((l, j) => { l.move(train.cars[j]); scene.add(l.root) }); rails.root.visible = true
    both[i] = { state: train.cars[n], look: looks[n], life: 1, train, more: cars.flatMap((_, j) => j === n ? [] : [{ state: train.cars[j], look: looks[j] }]) }
    busy = Promise.all([busy, ...looks.map(l => l.ready)]).then(() => old?.look.dispose(), e => { console.error(e); say(e.message) })
    return
  }
  if (!i) rails.root.visible = false
  const state = flies(kind) ? rules.makeAircraft(kind, { ...place, z: AIRCRAFT[kind].air === 'wing' ? 40 : undefined }, airfield) : rules.makeVehicle(kind, { ...place, z: 0 }, field), look = view.make(kind)
  look.move(state); scene.add(look.root); both[i] = { state, look, life: 1 }
  busy = Promise.all([busy, look.ready]).then(() => old?.look.dispose(), e => { console.error(e); say(e.message) })
}
function restyle() { view.restyle(asked.style, asked.noir || null); if (blasts.now) blasts.now.dispose(); blasts.now = view.blasts(); scene.add(blasts.now.root) }
function hurt(who, much) { if (who.state.wreck !== null) return; who.life = Math.max(0, who.life - much); if (!who.life) (flies(who.state.kind) ? rules.downed : rules.destroy)(who.state); lives() }
function repair() { for (const who of both) { if (flies(who.state.kind)) who.state = rules.makeAircraft(who.state.kind, { ...who.state, z: AIRCRAFT[who.state.kind].air === 'wing' ? 40 : undefined, unit: UNIT }, airfield); else rules.repair(who.state); who.life = 1 } cross = false; lives() }

/** What is first in the way from one point to another: a vehicle, a wall or the ground. */
function first(from, to, but) {
  const near = both.filter(o => o !== but && ground(o)).map(who => ({ who, part: rules.struck(who.state, from, to) })).filter(h => h.part !== null).sort((a, b) => a.part - b.part)[0]
  const stop = near?.part ?? 1, n = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) / 0.25), on = k => ({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k })
  for (let i = 1; i <= n && i / n <= stop; i++) { const p = on(i / n); if (p.z < groundAt(p.x, p.y) || p.z < HIGH && (walled(p.x, p.y) || !inside(p.x, p.y))) return { at: p } }
  return near && { at: on(near.part), who: near.who }
}
function send(who, shot) {
  if (!shot) return
  shots.push(Object.assign(shot, { who, left: 8, was: shot.from, look: new THREE.Mesh(shotShape, shotLook) })); scene.add(shots.at(-1).look)
}
const shoot = who => send(who, flies(who.state.kind) ? rules.fireAircraft(who.state) : rules.fire(who.state))
const TARGETS = [[20, -16], [21, 4], [8, 14], [-16, 14], [-22, -4], [-6, -12]]
function step(dt) {
  const [me, foe] = both, target = { x: foe.state.x, y: foe.state.y, z: foe.state.z + 1.2 }
  if (flies(me.state.kind)) {
    const up = (held.up ? 1 : 0) - (held.down ? 1 : 0)
    rules.stepAircraft(me.state, { drive: held.drive, turn: held.turn, aside: held.aside, aim: held.aim, ...up && { height: Math.min(80, me.state.height + up * 8 * dt) } }, dt, airfield)
    if (held.rocket) send(me, rules.release(me.state, 'rockets'))
    if (held.bomb) send(me, rules.release(me.state, 'bombs'))
  } else if (me.train) rules.stepTrain(me.train, LINE, { drive: held.drive, aim: held.aim }, dt)
  else rules.stepVehicle(me.state, { drive: held.drive, turn: held.turn, aim: held.aim, ...floats(me.state.kind) && { high: Math.min(40, Math.max(0, me.state.up + (held.up ? 2 : 0) - (held.down ? 2 : 0))) } }, dt, field)
  // Knocked out, the same button repairs. Not at once: a finger may still be firing.
  if (me.state.wreck !== null) { if (held.tap && me.state.wreck > 1.2) repair(); held.fire = held.tap = false }
  if (held.fire || held.tap) { held.tap = false; cross = true; shoot(both[0]) }
  // The other one goes round the field, and shoots once you have.
  const [x, y] = TARGETS[way % TARGETS.length], you = { x: me.state.x, y: me.state.y, z: me.state.z + 1 }, was = foe.state
  if (rules.stepVehicle(was, { to: { x, y }, near: 3, aim: cross && me.state.wreck === null ? you : null }, dt, field)) way++
  stuckFor = Math.abs(was.speed) + Math.abs(was.turning) < 0.05 && was.wreck === null ? stuckFor + dt : 0; if (stuckFor > 2) { way++; stuckFor = 0 }
  if (cross && me.state.wreck === null && rules.onTarget(was, you) && first({ x: was.x, y: was.y, z: was.z + 1.8 }, you, foe)?.who === me) shoot(foe)
  for (const s of shots) {
    const from = s.was; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vz -= s.fall * dt; s.left -= dt; s.was = { x: s.x, y: s.y, z: s.z }
    const hit = first(from, s, s.who); if (!hit) continue
    s.left = 0; const spot = { x: hit.at.x, y: hit.at.z, z: hit.at.y }
    if (s.boom) blasts.now.boom(spot, s.boom); else blasts.now.puff(spot)
    if (hit.who) hurt(hit.who, s.boom > 1 ? 0.4 : s.boom ? 0.12 : 0.035)
  }
  shots = shots.filter(s => s.left > 0 || void s.look.removeFromParent())
}
let stuckFor = 0

// ---- Sticks, keys and the finger that aims ----
/** `tap` is a press that was over before the next step. */
const held = { drive: 0, turn: 0, aside: 0, fire: false, tap: false, aim: null, up: false, down: false, rocket: false, bomb: false }, keys = new Set(), stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, finger = { x: 0, y: 0, on: false }
const eye = new THREE.Vector3(), ray = new THREE.Vector3()
function aimNow() {
  const k = (...names) => names.some(n => keys.has(n)) ? 1 : 0
  held.drive = stick.id === null ? k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') : -stick.dy; held.turn = stick.id === null ? k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') : stick.dx
  const kind = both[0].state.kind
  held.aside = k('KeyE') - k('KeyQ'); held.up = k('KeyR') || pressed.has('up'); held.down = k('KeyF') || pressed.has('down'); held.rocket = k('KeyV') || pressed.has('drop'); held.bomb = k('KeyB') || pressed.has('drop')
  // In reverse, the back of a tank goes where you push.
  if (held.drive < 0 && !flies(kind)) held.turn = VEHICLES[kind].wheels ? held.turn : -held.turn
  if (!finger.on) return
  const { width, height } = $('view').getBoundingClientRect(); eye.copy(camera.position); ray.set(finger.x / width * 2 - 1, 1 - finger.y / height * 2, 0.5).unproject(camera).sub(eye).normalize()
  const from = { x: eye.x, y: eye.z, z: eye.y }, to = { x: eye.x + ray.x * 90, y: eye.z + ray.z * 90, z: eye.y + ray.y * 90 }, hit = first(from, to, both[0])
  held.aim = hit?.at ?? to
}
/** Whoever picked with the mouse wants to drive next, and not to type in the list. */
let typed = false
addEventListener('keydown', () => { typed = true }, true); addEventListener('pointerdown', () => { typed = false }, true)
const free = e => !e.target.closest?.(e.code === 'Space' ? 'select, button:not(#use)' : 'select')
addEventListener('keydown', e => { if (!free(e) || e.ctrlKey || e.metaKey) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys.add(e.code); if (e.code === 'Space') held.fire = held.tap = true })
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') { held.fire = false; if (free(e)) e.preventDefault() } }); addEventListener('blur', () => { keys.clear(); held.fire = false })
const place = e => { const { left, top } = $('view').getBoundingClientRect(); return [e.clientX - left, e.clientY - top] }
$('view').onpointerdown = e => {
  $('view').setPointerCapture(e.pointerId); const [x, y] = place(e); moved = true
  if (e.pointerType !== 'mouse' && stick.id === null && x < $('view').clientWidth / 2) { Object.assign(stick, { id: e.pointerId, x, y, dx: 0, dy: 0 }); $('pad').hidden = false; Object.assign($('pad').style, { left: e.clientX + 'px', top: e.clientY + 'px' }); $('pad').style.setProperty('--x', '0px'); $('pad').style.setProperty('--y', '0px'); return }
  Object.assign(finger, { x, y, on: true }); if (e.pointerType === 'mouse') held.fire = held.tap = true
}
$('view').onpointermove = e => {
  const [x, y] = place(e)
  if (e.pointerId !== stick.id) { if (e.pointerType === 'mouse' || finger.on) Object.assign(finger, { x, y, on: true }); return }
  const dx = x - stick.x, dy = y - stick.y, far = Math.max(1, Math.hypot(dx, dy) / 44); stick.dx = dx / far / 44; stick.dy = dy / far / 44
  $('pad').style.setProperty('--x', stick.dx * 44 + 'px'); $('pad').style.setProperty('--y', stick.dy * 44 + 'px')
}
$('view').onpointerup = $('view').onpointercancel = e => { if (e.pointerId === stick.id) { stick.id = null; $('pad').hidden = true } else { if (e.pointerType !== 'mouse') finger.on = false; else held.fire = false } }
$('use').onpointerdown = e => { $('use').setPointerCapture(e.pointerId); moved = true; held.fire = held.tap = true }; $('use').onpointerup = $('use').onpointercancel = () => { held.fire = false }
$('use').onclick = e => { if (!e.detail) held.tap = true } // from the keyboard
const pressed = new Set()
for (const id of ['up', 'down', 'drop']) { $(id).onpointerdown = e => { $(id).setPointerCapture(e.pointerId); moved = true; pressed.add(id) }; $(id).onpointerup = $(id).onpointercancel = () => { pressed.delete(id) } }

// ---- Every frame ----
let last = performance.now(), rest = 0, looked = null
function draw(now = performance.now()) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; rest += dt; aimNow()
  while (rest >= 1 / 60) { step(1 / 60); rest -= 1 / 60 }
  const [me] = both, { x, y, z, yaw } = me.state, tall = camera.aspect < 0.8
  for (const { state, look } of [...both, ...me.more ?? []]) look.move(state, dt)
  for (const s of shots) { s.look.position.set(s.x, s.z, s.y); s.look.lookAt(s.x + s.vx, s.z + s.vz, s.y + s.vy) }
  blasts.now.update(dt)
  // Behind the hull and a little late, so a turn shows.
  looked = looked === null ? yaw : looked + Math.atan2(Math.sin(yaw - looked), Math.cos(yaw - looked)) * (1 - Math.exp(-2.2 * dt))
  const air = flies(me.state.kind) && AIRCRAFT[me.state.kind], big = me.train ? 12 : floats(me.state.kind) ? 9 : 0, far = (tall ? 15 : 11.5) + big + (air ? (me.state.kind === 'b17' ? 30 : 13) : 0), back = { x: x - Math.cos(looked) * far, y: y - Math.sin(looked) * far }
  camera.position.set(back.x, Math.max(z, airfield.groundAt(back.x, back.y)) + (tall ? 7.5 : 5.2) + big * 0.45 + (air ? 3 : 0), back.y); camera.lookAt(x + Math.cos(looked) * 4, z + (tall ? 0 : 1.2), y + Math.sin(looked) * 4)
  // From up there one sees further.
  scene.fog.near = air ? 120 : 45; scene.fog.far = air ? 450 : 110; if (camera.far !== (air ? 700 : 220)) { camera.far = air ? 700 : 220; camera.updateProjectionMatrix() }
  beyond.position.set(Math.round(x / 4) * 4, -0.05, Math.round(y / 4) * 4)
  for (const id of ['up', 'down']) $(id).hidden = !air && !floats(me.state.kind)
  $('use').hidden = me.state.wreck === null && !!VEHICLES[me.state.kind]?.unarmed
  $('drop').hidden = !(air && (air.rockets || air.bombs)); $('drop').textContent = air && air.rockets ? air.bombs ? 'Rockets and bombs' : 'Rockets' : 'Bombs'
  sun.position.set(x - 12, z + 24, y + 9); sun.target.position.set(x, z, y)
  mark.visible = !!held.aim && me.state.wreck === null; if (mark.visible) { mark.position.set(held.aim.x, held.aim.z, held.aim.y); mark.quaternion.copy(camera.quaternion); mark.scale.setScalar(camera.position.distanceTo(mark.position) / 16); mark.material.color.set(!air && rules.onTarget(me.state, held.aim) ? '#7dff8a' : '#ffffff') }
  $('use').style.setProperty('--load', (air ? 1 : rules.loaded(me.state)) * 100 + '%'); if ($('use').textContent !== (me.state.wreck === null ? 'Fire' : 'Repair')) $('use').textContent = me.state.wreck === null ? 'Fire' : 'Repair'
  const line = me.state.wreck !== null ? 'Knocked out' : me.state.falling ? 'Going down' : both[1].state.wreck !== null ? 'You got it' : cross ? 'It fires back' : air ? `${air.name}, ${Math.round(me.state.above * UNIT)} m up` : moved ? `${VEHICLES[me.state.kind].name}${VEHICLES[me.state.kind].unarmed ? '' : '. The other one fires once you do'}` : coarse ? 'Drive with the left thumb, aim with the right' : 'W A S D drives, the mouse aims and fires'
  if ($('where').textContent !== line) $('where').textContent = line
  renderer.render(scene, camera)
}
function lives() { $('you').value = both[0].life; $('other').value = both[1].life }
function fit() { const { clientWidth: w, clientHeight: h } = $('view'); if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix() }
addEventListener('resize', fit)

// ---- The code ----
function code() {
  if (rail(asked.kind)) return railway()
  const names = [...new Set([asked.kind, asked.other])], air = flies(asked.kind), armed = !VEHICLES[asked.kind]?.unarmed, up = floats(asked.kind), own = asked.quality === START ? '' : `, quality: '${asked.quality}'`
  $('code').textContent = `npx xcartridge vehicle-art ./art/vehicles ${names.join()}${asked.quality === 'ultra' ? ',ultra' : ''}\n\n`
    + `import { ${air ? 'makeAircraft, stepAircraft, fireAircraft' : armed ? 'makeVehicle, stepVehicle, fire' : 'makeVehicle, stepVehicle'} } from '@xcartridge/vehicles'\nimport { loadVehicles } from '@xcartridge/vehicles-view'\n\n`
    + `const vehicles = await loadVehicles({ THREE, GLTFLoader, renderer,\n  art: './art/vehicles/', style: '${asked.style}'${asked.noir && `, noir: '${asked.noir}'`}${own} })\n`
    + `const state = ${air ? 'makeAircraft' : 'makeVehicle'}('${asked.kind}', { x: 12, y: 8 })\nconst picture = vehicles.make('${asked.kind}')\nscene.add(picture.root)\n\n`
    + (air ? '// Every step of the game: the sticks, how high to fly, and a point to aim at.\nstepAircraft(state, { drive, turn, height: 20, aim }, 1 / 60, { groundAt })\nif (trigger) { const shot = fireAircraft(state); if (shot) shots.push(shot) }\n'
      : `// Every step of the game: the sticks${armed ? ', and a point to aim at' : up ? ', and how high to fly' : ''}.\nstepVehicle(state, { drive, turn${armed ? ', aim' : up ? ', high: 12' : ''} }, 1 / 60, { free, groundAt })\n${armed ? 'if (trigger) { const shot = fire(state); if (shot) shots.push(shot) }\n' : ''}`)
    + '\n// Every frame:\npicture.move(state, seconds)\n'
}
function railway() {
  const cars = together(asked.kind), own = asked.quality === START ? '' : `, quality: '${asked.quality}'`
  $('code').textContent = `npx xcartridge vehicle-art ./art/vehicles ${cars.join()}${asked.quality === 'ultra' ? ',ultra' : ''}\n\n`
    + `import { makeTrack, makeTrain, stepTrain, fire } from '@xcartridge/vehicles'\nimport { loadVehicles } from '@xcartridge/vehicles-view'\n\n`
    + `const vehicles = await loadVehicles({ THREE, GLTFLoader, renderer,\n  art: './art/vehicles/', style: '${asked.style}'${asked.noir && `, noir: '${asked.noir}'`}${own} })\n`
    + `const track = makeTrack([{ x: 0, y: 0 }, { x: 90, y: 0 }, { x: 90, y: 90 }, { x: 0, y: 90 }], { loop: true, groundAt })\nconst train = makeTrain(['${cars.join("', '")}'], track)\n`
    + `const pictures = train.cars.map(car => vehicles.make(car.kind))\nscene.add(vehicles.rails(track).root, ...pictures.map(p => p.root))\n\n`
    + `// Every step of the game: how hard the engine pulls, or a place to stop at, and a point to aim at.\nstepTrain(train, track, { drive, aim }, 1 / 60)\n`
    + `\n// Every frame:\ntrain.cars.forEach((car, i) => pictures[i].move(car, seconds))\n`
}
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('code').textContent); return say('Copied') } catch { /* no secure address: the old way below */ }
  getSelection().selectAllChildren($('code'))
  say(document.execCommand('copy') ? 'Copied' : 'The code is selected. Copy it by hand')
}

// ---- The panel ----
for (const [key, list] of Object.entries(LISTS)) {
  const label = document.createElement('label'), select = document.createElement('select')
  label.append(NAMES[key], select); select.dataset.key = key; select.append(...list.map(v => new Option(told(key, v), v))); select.value = asked[key]; $('who').append(label)
  select.onchange = () => {
    if (!typed) select.blur()
    asked[key] = select.value; say(''); history.replaceState(null, '', '#' + new URLSearchParams(Object.entries(asked).filter(([, v]) => v))); code()
    if (key === 'kind' || key === 'other') { start(Number(key === 'other')); lives() } else if (key === 'quality') busy = busy.then(() => view.setQuality(asked.quality)).catch(e => { console.error(e); say(e.message) }); else restyle()
  }
}
$('keys').textContent = coarse ? 'Left half: drag to drive or fly. Right half: touch where the gun should point.' : 'W A S D or the arrow keys drive or fly. The mouse aims, and a click or the space bar fires. In the air: R up, F down, Q and E sideways, V rockets, B bombs. A train only goes ahead and back.'
$('blow').onclick = () => hurt(both[0], 1); $('repair').onclick = repair
$('fold').onclick = () => { const folded = document.body.classList.toggle('folded'); $('fold').textContent = folded ? 'Show' : 'Hide'; $('fold').setAttribute('aria-expanded', !folded); fit() }
if (coarse && innerWidth < 760) $('fold').click()
start(0); start(1); restyle(); lives(); code(); fit(); await busy; renderer.setAnimationLoop(draw)
/** For the test. */
window.vehiclesPage = { ready: () => busy, asked, both: () => both, shots: () => shots, held, draw, renderer, camera }
