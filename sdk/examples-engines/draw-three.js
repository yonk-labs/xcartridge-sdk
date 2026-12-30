// The same garden in three.js, as a small 3D world. It reads the same numbers as draw-phaser.js and decides nothing.
import * as THREE from './three.js'
import { H, HIVE, W } from './rules.js'
import { ANGRY, INK, LAWN, PETALS, POLLEN, SKY } from './palette.js'

export const name = 'three.js'
const paint = (color, more) => new THREE.MeshLambertMaterial({ color, ...more })
const part = (shape, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(shape, material); m.position.set(x, y, z); return m }
const ball = new THREE.SphereGeometry(1, 18, 12), HIGH = 1.15 // How high everybody flies.

export async function create(host, still) {
  const renderer = new THREE.WebGLRenderer({ antialias: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.5, 80)
  host.append(renderer.domElement)
  scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 22, 46)
  scene.add(new THREE.HemisphereLight('#ffffff', '#6f9d5c', 2.1)); const sun = new THREE.DirectionalLight('#fff1cf', 2); sun.position.set(-5, 9, 4); scene.add(sun)
  const world = new THREE.Group(); world.position.set(-W / 2, 0, -H / 2); scene.add(world) // Now x and z are the meters of the rules.

  const grass = await new THREE.TextureLoader().loadAsync('./art/grass.svg'); grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(30, 30); grass.colorSpace = THREE.SRGBColorSpace
  const lawn = part(new THREE.PlaneGeometry(80, 80), paint('#ffffff', { map: grass }), W / 2, 0, H / 2); lawn.rotation.x = -Math.PI / 2; world.add(lawn)

  // Many of one thing are one draw call.
  const pose = new THREE.Object3D(), many = (shape, material, count) => { const m = new THREE.InstancedMesh(shape, material, count); m.frustumCulled = false; world.add(m); return m }
  const put = (mesh, i, x, y, z, sx, sy = sx, sz = sx, ry = 0, rx = 0) => { pose.position.set(x, y, z); pose.scale.set(sx, sy, sz); pose.rotation.set(rx, ry, 0, 'YXZ'); pose.updateMatrix(); mesh.setMatrixAt(i, pose.matrix) }
  const edge = []
  for (let x = -0.4; x < W + 0.6; x += 0.85) edge.push([x, -0.5], [x, H + 0.5])
  for (let y = 0.4; y < H; y += 0.85) edge.push([-0.5, y], [W + 0.5, y])
  const bushes = many(new THREE.IcosahedronGeometry(1, 1), paint('#2c7d5b', { flatShading: true }), edge.length)
  edge.forEach(([x, z], i) => put(bushes, i, x, 0.25, z, 0.55 + i % 3 * 0.05, 0.5 + i % 4 * 0.06, 0.55, i))

  const hive = new THREE.Group(); hive.position.set(HIVE.x, 0, HIVE.y); world.add(hive)
  ;[[1, 0.2], [0.98, 0.55], [0.84, 0.88], [0.62, 1.18], [0.34, 1.42]].forEach(([r, y], i) => { const ring = part(new THREE.TorusGeometry(r * 0.72, 0.27, 10, 26), paint(i % 2 ? '#f6bd4b' : '#e6a033'), 0, y); ring.rotation.x = Math.PI / 2; hive.add(ring) })
  const door = part(ball, paint(INK), 0, 0.42, -0.92); door.scale.set(0.27, 0.3, 0.12); hive.add(door)

  const shade = new THREE.MeshBasicMaterial({ color: '#1d4a3a', transparent: true, opacity: 0.32, depthWrite: false }), glass = paint('#e9fbff', { transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
  const dark = paint(INK), disc = new THREE.CircleGeometry(0.36, 20), pane = new THREE.CircleGeometry(0.21, 14).scale(0.8, 1.25, 1).translate(0, 0.25, 0)
  function insect(color, head, wide) {
    const all = new THREE.Group(), body = part(ball, paint(color), -0.1); body.scale.set(0.36, wide, wide); all.add(body)
    for (const x of [-0.27, -0.06]) { const stripe = part(new THREE.TorusGeometry(wide * (x < -0.2 ? 0.88 : 1), 0.045, 8, 20), dark, x); stripe.rotation.y = Math.PI / 2; all.add(stripe) }
    const face = part(ball, paint(head), 0.3); face.scale.setScalar(0.19); const sting = part(new THREE.ConeGeometry(0.05, 0.2, 8), dark, -0.52); sting.rotation.z = Math.PI / 2; all.add(face, sting)
    for (const z of [-0.09, 0.09]) { const eye = part(ball, dark, 0.43, 0.05, z); eye.scale.setScalar(0.05); all.add(eye) }
    const wings = [-1, 1].map(side => { const w = part(pane, glass, 0, wide * 0.8, side * 0.05); w.userData.side = side; all.add(w); return w })
    const shadow = part(disc, shade); shadow.rotation.x = -Math.PI / 2; world.add(all, shadow)
    return { all, wings, shadow }
  }
  const fly = (who, at, time) => {
    who.all.position.set(at.x, HIGH + Math.sin(time * 5) * 0.06, at.y); who.all.rotation.y = -at.angle; who.shadow.position.set(at.x, 0.03, at.y)
    for (const w of who.wings) w.rotation.set(w.userData.side * (1.05 + 0.4 * Math.sin(time * 60)), 0, 0.3)
  }
  const bee = insect('#ffc62e', '#ffdc6b', 0.27); bee.load = part(ball, paint(POLLEN), -0.05, -0.3); bee.all.add(bee.load)
  const ring = new THREE.TorusGeometry(0.6, 0.05, 8, 30), red = new THREE.MeshBasicMaterial({ color: ANGRY })
  const grains = Array.from({ length: 48 }, () => ({ life: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0 })), grain = many(ball, paint(POLLEN), grains.length); let next = 0
  const burst = (n, x, y, z, push) => { while (n--) { const turn = Math.random() * 6.3; Object.assign(grains[next++ % grains.length], { life: 0.8, x, y, z, vx: Math.cos(turn) * push, vz: Math.sin(turn) * push, vy: 1 + Math.random() * push * 1.6 }) } }

  let wasps, stems, petals, hearts, sizes, seen, last = 0, shake = 0, pop = 0, dust = 0
  const happened = { pick: n => burst(6, n.x, 0.8, n.y, 1), home: n => { burst(22, n.x, 1.6, n.y, 2); pop = 1 }, sting: () => { shake = still ? 0 : 1 } }
  const petal = new THREE.SphereGeometry(1, 10, 6).scale(0.17, 0.05, 0.25).translate(0, 0, 0.3)
  const home = new THREE.Vector3(), corner = new THREE.Vector3()
  renderer.compile(scene, camera)

  return {
    draw(look) {
      const time = performance.now() / 1000, dt = Math.min(0.05, time - last); last = time
      if (!wasps) {
        wasps = look.wasps.map(() => { const w = insect('#ff7a2e', '#ff9d4d', 0.2); w.ring = part(ring, red); w.ring.rotation.x = Math.PI / 2; world.add(w.ring); return w })
        const count = look.flowers.length; sizes = look.flowers.map(() => 0)
        stems = many(new THREE.CylinderGeometry(0.035, 0.05, 1, 6), paint('#2f7d4f'), count); petals = many(petal, paint('#ffffff'), count * 6); hearts = many(ball, paint(POLLEN), count)
        for (let i = 0; i < count * 6; i++) petals.setColorAt(i, new THREE.Color(PETALS[Math.floor(i / 6) % 4]))
      }
      seen ??= look.news.at(-1)?.id ?? 0
      look.flowers.forEach((f, i) => {
        const size = sizes[i] += ((f.open ? 1 : 0.2 + 0.3 * f.bud) - sizes[i]) * 0.18, tall = 0.35 + 0.3 * size
        put(stems, i, f.x, tall / 2, f.y, 1, tall, 1); put(hearts, i, f.x, tall + 0.05, f.y, 0.17 * size, 0.1 * size, 0.17 * size)
        for (let p = 0; p < 6; p++) put(petals, i * 6 + p, f.x, tall, f.y, size * 1.25, size * 1.25, size * 1.25, p * Math.PI / 3 + i, f.open ? -0.15 : -1)
      })
      stems.instanceMatrix.needsUpdate = petals.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = true
      look.wasps.forEach((w, i) => {
        const it = wasps[i]; fly(it, w, time + i)
        it.all.visible = it.shadow.visible = w.here; it.ring.visible = w.here && w.angry; it.ring.position.set(w.x, HIGH, w.y)
      })
      fly(bee, look.bee, time)
      bee.all.visible = !look.bee.stung || Math.floor(time * 11) % 2 === 0; bee.load.scale.setScalar(look.bee.load ? 0.08 + look.bee.load * 0.03 : 0.001)
      if (look.bee.load && look.bee.moving && time - dust > 0.26 - look.bee.load * 0.035) { dust = time; burst(1, look.bee.x, 0.9, look.bee.y, 0.2) }
      for (const n of look.news) if (n.id > seen) { seen = n.id; happened[n.type]?.(n) }
      grains.forEach((g, i) => { if (g.life > 0) { g.life -= dt; g.vy -= 6 * dt; g.x += g.vx * dt; g.y = Math.max(0.05, g.y + g.vy * dt); g.z += g.vz * dt } put(grain, i, g.x, g.y, g.z, g.life > 0 ? 0.09 * Math.min(1, g.life * 3) : 0.0001) })
      grain.instanceMatrix.needsUpdate = true
      pop = Math.max(0, pop - dt * 3); hive.scale.setScalar(1 + pop * 0.12)
      shake = Math.max(0, shake - dt * 4); camera.position.copy(home); camera.position.x += Math.sin(time * 70) * shake * 0.15
      renderer.render(scene, camera)
    },
    resize(width, height, ratio) {
      renderer.setPixelRatio(ratio); renderer.setSize(width, height)
      camera.aspect = width / height
      // Step back until all four corners of the garden are in the picture. On a tall screen look down more steeply.
      const tilt = Math.min(1, camera.aspect)
      for (let far = 8; far < 60; far += 0.25) {
        scene.fog.near = far * 1.1; scene.fog.far = far * 2.4
        home.set(0, far * (1 - 0.2 * tilt), far * 0.6 * tilt + 0.4); camera.position.copy(home); camera.lookAt(0, 0, 0.4); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
        if ([-1, 1].every(x => [-1, 1].every(z => { corner.set(x * (W / 2 + 0.6), 0.6, z * (H / 2 + 0.6)).project(camera); return Math.abs(corner.x) < 1 && Math.abs(corner.y) < 1 }))) break
      }
    },
    show(on) { if (on) seen = undefined },
  }
}
