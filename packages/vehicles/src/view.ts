// The picture of a vehicle, a train, a gun or an aircraft: tracks, turret, rods, legs, rotors, smoke and fire, all from the numbers of `vehicles.ts` and `aircraft.ts`. It
// decides nothing.
// three.js is handed in, never imported.
import type { AircraftName } from './aircraft.js'
import { makeEngine } from './engine.js'
import { along, type Track } from './trains.js'
import type { Vehicle, VehicleName } from './vehicles.js'

/** `mainstreet` is there so that vehicles take the same word as people. It draws them as `toon`. */
export type VehicleStyle = 'regular' | 'comic' | 'toon' | 'mainstreet'
/** `medium` and `high` are the same shapes here. */
export type VehicleQuality = 'low' | 'medium' | 'high' | 'ultra'
/** Black, white, crimson and one more ink, by name or as a colour of your own. Only for a scene without a place view: a place in noir prints
 *  everything in it already. */
export type VehicleNoir = 'classic' | 'steel' | 'neon' | 'pulp' | `#${string}`
export type VehicleOptions = {
  THREE: any; GLTFLoader: any; renderer: any
  /** The folder `xcartridge vehicle-art` wrote. */
  art?: string
  style?: VehicleStyle; quality?: VehicleQuality; noir?: VehicleNoir | null
  /** Metres in one unit of your scene, the same as for `makeVehicle`. A square of `places` is 1.2. */
  unit?: number
}
type Spot = { x: number; y: number; z: number }
/** Where an aircraft is and how it lies. An `Aircraft` is one of these. A game that moves aircraft by its own rules hands over as many of these
 *  numbers as it has: `x`, `y` over the map and `z` up, in units of the scene. Without `rev` the rotor turns, and a `wreck` that is a number shows
 *  the wreck. */
export type AircraftPose = {
  x: number; y: number; z?: number; yaw?: number; pitch?: number; bank?: number; rev?: number; wreck?: number | null
  /** Without `above`, how high over the ground, the ground is taken to be at 0. Without `gear`, the wheels are out up to 5 metres over it. */
  above?: number; gear?: number; doors?: number; speed?: number; rise?: number; turret?: number; gun?: number; shots?: number; since?: number; bombs?: number
  falling?: object | null; missiles?: number
}
/** A vehicle or an aircraft in the scene. It may still be on its way: everything works before it is there. */
export type LiveVehicle = {
  /** Add this to the scene. `move` puts it in its place. */
  root: any
  /** Tells when it shows, or which file is missing. */
  ready: Promise<void>
  /** Shows the vehicle as these numbers say. The same numbers give the same picture. `seconds` since the last frame is for smoke and fire. A shot more
   *  than last time gives a flash, and being knocked out an explosion. */
  move(state: Vehicle | AircraftPose, seconds?: number): void
  /** Where the end of the barrel is, in the scene. Null while it is on its way. */
  muzzle(): any
  /** Where a gunner stands who turns with the gun: `seat.add(person.root)`. The Humvee, the jeep and the half-track have one. */
  seat: any | null
  /** A gun gets the people who serve it: they aim it, bring the shells and fire it. `people` is what `loadPeople` gave, and its art folder has to
   *  have soldiers of the gun's time, or give `who` yourself, such as `{ look: 'west-sheriff' }`, in the order of the posts. Call it with null to
   *  send them away. Some guns have no posts, and this then throws. */
  crew(people: { gunners(): Promise<any> } | null, who?: object[]): Promise<void>
  dispose(): void
}
/** What goes off where a shell lands, in one or two draw calls for the whole scene. */
export type Blasts = {
  /** Add this to what the vehicles are in. */
  root: any
  /** An explosion. `size` is the `boom` of the shot. */
  boom(at: Spot, size?: number): void
  /** A puff of dust, for a bullet in the ground. */
  puff(at: Spot, size?: number): void
  /** Call this every frame. */
  update(seconds: number): void
  dispose(): void
}

const LEVEL = { low: 'low', medium: 'mid', high: 'mid', ultra: 'high' } as const, LEVELS = ['low', 'mid', 'high'], STYLES = ['regular', 'comic', 'toon', 'mainstreet'], HALF = Math.PI / 2, BURNS = 25
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v)), D = Math.PI / 180
const known = (style: string) => { if (!STYLES.includes(style)) throw Error('style is one of ' + STYLES.join(', ')); return style as VehicleStyle }
const levelOf = (quality: string) => { if (!Object.hasOwn(LEVEL, quality)) throw Error('quality is one of ' + Object.keys(LEVEL).join(', ')); return LEVEL[quality as VehicleQuality] }

/** Loads the list of one art folder. Then `make` gives a vehicle at once, and `restyle` and `setQuality` change all of them. */
export async function loadVehicles({ THREE, GLTFLoader, renderer, art = './art/vehicles/', style = 'regular', noir = null, quality = 'medium', unit = 1.2 }: VehicleOptions) {
  const folder = art.replace(/\/?$/, '/'), engine = makeEngine({ THREE, more: { GLTFLoader }, art: folder }), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
  known(style); levelOf(quality)
  const list = await fetch(folder + 'vehicles.json').then(r => { if (!r.ok) throw Error(`Missing file: ${r.url}`); return r.json() }) as Record<string, string[]>
  const alive = new Set<{ level(): string; rebuild(): Promise<void>; dress(): void; dispose(): void }>(), painted = new Set<any>()
  // What all aircraft share: the picture of a turning rotor, the shape of a flame, and the flat flames of the drawn styles.
  const shared = new Set<any>(), flat: Record<string, any> = {}
  const inks = () => noir && (noir[0] === '#' ? { palette: 'custom', accent: noir } : noir), look = () => ({ art: style === 'mainstreet' ? 'toon' : style, noir: inks() })

  /** Gives back the shapes and pictures of the levels nobody uses any more. */
  function drop(keep: string[]) {
    for (const [url, file] of [...engine.files]) {
      if (keep.some(q => url.endsWith(`.${q}.glb`))) continue
      engine.files.delete(url)
      file.then(({ scene, gear }: any) => { const free = (g: any, m: any) => { g.dispose(); for (const mat of [m].flat()) if (mat) { for (const p of Object.values<any>(mat)) if (p?.isTexture) p.dispose(); mat.dispose() } }; scene.traverse((o: any) => { if (o.isMesh) free(o.geometry, o.material) }); if (gear) free(gear.geometry, gear.material) }, () => {})
    }
  }

  /** A vehicle or an aircraft, at once. It shows when its files are there. `wreck: false` saves half of the download, for one that nobody can knock out. A `quality`
   *  of its own stays whatever the settings say. */
  function make(kind: VehicleName | AircraftName, { wreck = true, quality: own }: { wreck?: boolean; quality?: VehicleQuality } = {}): LiveVehicle {
    if (!Object.hasOwn(list, kind)) throw Error(`There is no ${kind} in the art folder. It has ${Object.keys(list).join(', ')}`)
    const root = new THREE.Group(), inner = new THREE.Group(), flies = Object.hasOwn(engine.AIRCRAFT, kind), piece = Object.hasOwn(engine.ARTILLERY, kind), kinds = ([[engine.Aircraft, engine.AIRCRAFT], [engine.Artillery, engine.ARTILLERY], [engine.Steam, engine.STEAM], [engine.Train, engine.TRAINS], [engine.Tank, engine.TANKS]] as [any, any][]).find(([, list]) => Object.hasOwn(list, kind))!, look0 = kinds[1][kind], seat = look0.seat ? new THREE.Group() : null
    inner.scale.setScalar(1 / unit); root.add(inner)
    // Somebody in the seat is in units of the scene, as everybody else.
    seat?.scale.setScalar(unit)
    let tank: any = null, last: Vehicle | AircraftPose | null = null, seen: { shots: number; twin?: number; dead: boolean; falls: boolean } | null = null, gone = false
    // Of an aircraft: how far its rotors have turned, how many bombs are missing from under it, and where its smoke was last.
    let spun = 0, dropped = 0, trail: any = null, sent = 0
    // Of a gun: the people round it, who they were asked to be, and how far the barrel went back.
    let crew: any = null, wanted: { people: { gunners(): Promise<any> }; who?: object[] } | null = null, crews = 0
    const frame = new THREE.Matrix4(), back = new THREE.Matrix4(), tip = new THREE.Euler()
    if (own) levelOf(own)
    /** What the settings ask for, or the best below it that the folder has. */
    const level = () => { const has = list[kind], want = LEVELS.indexOf(levelOf(own ?? quality)); return LEVELS.filter((q, i) => i <= want && has.includes(q)).at(-1) ?? has[0] }
    /** What burns stays where it is while the vehicle drives on. So it hangs in what the vehicle is in, and not on the vehicle. */
    function place(ground = root.position.y * unit) {
      root.updateWorldMatrix(true, true)
      frame.identity(); if (root.parent) frame.copy(root.parent.matrixWorld)
      frame.scale(V(1 / unit, 1 / unit, 1 / unit)); back.copy(frame).invert(); tank.blast.matrixWorld.copy(frame); tank.blast.ground = ground
    }
    const spot = (thing: any, x: number, y: number, z: number) => thing.localToWorld(V(x, y, z)).applyMatrix4(back)

    function fly(s: AircraftPose, seconds: number) {
      const up = s.z ?? 0, above = s.above ?? up, high = above * unit, dead = s.wreck != null, falls = !dead && !!s.falling, pitch = s.pitch ?? 0, speed = (s.speed ?? 0) * unit, k = look0
      root.position.set(s.x, up, s.y); root.rotation.y = HALF - (s.yaw ?? 0)
      if (!tank) return
      const { body, turret, gun, blast } = tank, rev = dead ? 0 : s.rev ?? 1
      // On the ground its tail comes down round its front wheels.
      const foot = dead || falls ? 0 : (k.foot || 0) * Math.max(0, 1 - high / 2)
      body.rotation.set(-pitch, 0, s.bank ?? 0, 'YXZ'); body.position.set(0, -Math.sin(pitch) * foot, foot * (1 - Math.cos(pitch)))
      if (tank.broken) { tank.whole.visible = !dead; tank.broken.visible = dead }
      spun += rev * seconds
      for (const p of tank.spins) { const a = (p.fast * spun) % (2 * Math.PI); p.o.rotation[p.axis] = p.axis === 'z' ? -a : a; p.d.visible = rev > 0.3; p.d.material.opacity = clamp((rev - 0.3) * 0.7, 0, 0.42) }
      const folded = 1 - clamp(s.gear ?? (high > 5 ? 0 : 1), 0, 1)
      for (const l of tank.legs) { l.o.rotation[l.axis] = l.far * D * folded * folded * (3 - 2 * folded); l.o.visible = folded < 0.97 }
      for (const d of tank.doors) d.o.rotation[d.axis] = d.far * D * (s.doors ?? 0)
      // Wings that go back when it is fast.
      for (const w of tank.wings) w.o.rotation[w.axis] = w.far * D * (high > 0.05 ? clamp((speed / k.speed - 0.55) / 0.4, 0, 1) : 0)
      const heat = dead || falls ? 0 : rev * clamp(0.25 + (s.rise ?? 0) * unit * 0.012 + Math.max(0, speed / k.speed - 0.3) * 0.7, 0.15, 1)
      for (const m of tank.flames) { m.visible = heat > 0.16; m.scale.z = heat * 5 * (seconds ? 0.9 + Math.random() * 0.2 : 1) }
      for (const m of tank.lamps) m.emissiveIntensity = dead ? 0 : rev * (0.5 + heat)
      // A gun that points ahead stays put.
      if (k.turn) { turret.rotation.set(0, -(s.turret ?? 0), 0); gun.rotation.set(-(s.gun ?? 0), 0, 0) }
      const fired = !dead && !!s.shots && (s.since ?? 1) < 0.04
      if (fired) { tank.shots = s.shots; tank.flash() }
      tank.spark.visible = fired
      if ((s.bombs ?? 0) !== dropped || (s.missiles ?? 0) !== sent) {
        dropped = s.bombs ?? 0; sent = s.missiles ?? 0; tank.arm()
        for (const [what, many] of [['bomb', dropped], ['missile', sent]] as const) {
          const hung = tank.stores.filter((q: any) => q.kind === what).length
          for (let i = 0; hung && i < (many ? (many - 1) % hung + 1 : 0); i++) tank.take(what)
        }
      }

      const hit = seen && dead && !seen.dead && s.wreck! < 1, struck = seen && falls && !seen.falls, burns = dead && s.wreck! < BURNS && seconds > 0, dusty = !dead && !falls && k.air === 'rotor' && high < 9 && rev > 0.8 && seconds > 0
      if (seen && (seen.dead || seen.falls) && !dead && !falls) blast.clear()
      seen = { shots: s.shots ?? 0, dead, falls }
      place((up - above) * unit)
      if (struck) blast.boom(spot(body, ...k.smoke as [number, number, number]), 1.1)
      if (hit) blast.boom(spot(inner, 0, 1.5, 0), 2.4)
      // A trail without gaps, however fast it falls.
      if (falls) { const now = spot(body, ...k.smoke as [number, number, number]); if (seconds > 0) for (let i = 0; i < 4; i++) blast.burn(now.clone().lerp(trail ?? now, i / 4), seconds, 1.3); trail = now } else trail = null
      if (burns) for (const [x, y, z, big] of k.burn) blast.burn(spot(body, x, y, z), seconds, big * Math.min(1, 0.35 + (BURNS - s.wreck!) / 12))
      if (dusty) { const a = Math.random() * 2 * Math.PI; blast.dust(spot(inner, Math.cos(a) * 6, 0.15 - high, Math.sin(a) * 6), seconds * 5 * (1 - high / 9), 2.2) }
      blast.update(seconds)
    }

    function move(state: Vehicle | AircraftPose, seconds = 0) {
      last = { ...state }
      if (flies) return fly(state as AircraftPose, seconds)
      const s = state as Vehicle
      root.position.set(s.x, s.z, s.y); root.rotation.y = HALF - s.yaw
      if (!tank) return
      const dead = s.wreck !== null, speed = s.speed * s.unit, { hull, turret, gun, barrel, blast } = tank, k = look0
      tank.body.quaternion.setFromEuler(tip.set(-s.tilt, 0, s.roll))
      // What a gun and a crew read off the gun itself. The builder counts to the left and in degrees.
      if (piece || crew) Object.assign(tank, { since: s.since, yaw: -s.turret / D, pitch: s.gun / D, dead, speed, target: !dead && (!!s.mark || s.since < 20), stowed: (s.set ?? 1) < 1 })
      if (piece) {
        if (tank.set !== (s.set ?? 1)) { tank.set = s.set ?? 1; tank.pose() }
        const left = s.rounds ?? k.rounds
        tank.racks.forEach((q: any, i: number) => { q.gone = i < k.rounds - left })
      }
      // With a crew the barrel comes down to be loaded.
      const low = piece && tank.dip != null && s.since < k.reload * (k.front ? 0.9 : 0.72) ? Math.min(s.gun, tank.dip * D) : s.gun
      turret.rotation.set(0, -s.turret, 0); gun.rotation.set(-low, 0, 0)
      if (tank.broken) { tank.whole.visible = !dead; tank.broken.visible = dead }
      // The barrel jumps back, and the hull rocks on its springs while the tracks stay on the ground.
      const t = s.since, out = Math.min(0.06, k.reload * 0.25), home = Math.min(0.7, k.reload * 0.6), kick = t < out ? t / out : Math.max(0, 1 - (t - out) / home) ** 2
      barrel.position.copy(tank.rest); barrel.position.z -= k.kick * kick
      const rock = t < 1.4 ? Math.sin(t * 9) * Math.exp(-t * 4) * 0.022 * k.size : 0, buzz = Math.sin(s.left * s.unit * 3.1) * 0.003 * Math.min(1, Math.abs(speed) / 3)
      // What floats leans into a bend instead.
      const lean = k.hover ? clamp(speed * s.turning * 0.012, -0.24, 0.24) : -clamp(speed * s.turning * 0.006, -0.06, 0.06)
      hull.rotation.set((k.hover ? -2.2 : 1) * s.dip + buzz - rock * Math.cos(s.turret), 0, -rock * Math.sin(s.turret) + lean)
      if (k.hover) tank.broken && (tank.broken.position.y = dead ? Math.max(0, k.hover.high - 3 * s.wreck!) : 0)
      // The gun at the other end, and the rods, legs and propellers that go with the way it went.
      const { twin } = s, goes = dead ? 0 : Math.abs(speed)
      if (twin) { tank.aft.rotation.set(0, -twin.turret, 0); tank.aftGun.rotation.set(-twin.gun, 0, 0); const t = twin.since; tank.aftBarrel.position.z = tank.rest.z - k.kick * (t < out ? t / out : Math.max(0, 1 - (t - out) / home) ** 2) }
      if (k.rail) tank.rollTo(s.left * s.unit)
      if (k.steam) { tank.wheel = s.wheel; tank.pose(s.left * s.unit) }
      if (tank.gear) { tank.run.left = s.left * s.unit; tank.run.right = s.right * s.unit; tank.wheel = s.wheel; tank.roll(tank.gear.userData.gear) }
      // The turret flies from where it was to where it lies.
      if (dead && tank.broken) {
        const { p, q } = tank.lies, far = turret.position.distanceTo(p), way = Math.min(1, s.wreck! / (0.8 + 0.22 * far))
        tank.lid.position.lerpVectors(turret.position, p, way); tank.lid.position.y += 4 * way * (1 - way) * (1.2 + 0.9 * far); tank.lid.quaternion.slerpQuaternions(turret.quaternion, q, way)
      }

      const puffs: any[] = dead || !(seconds > 0) ? [] : tank.stack ? [tank.stack] : tank.funnels ?? [], back_ = seen && twin && twin.shots > (seen.twin ?? 0), shot = seen && s.shots > seen.shots, hit = seen && dead && !seen.dead && s.wreck! < 1, burns = dead && s.wreck! < BURNS && seconds > 0, dusty = !dead && seconds > 0 && Math.abs(speed) > 1
      if (seen?.dead && !dead) blast.clear()
      const missile = seen && (s.missiles ?? 0) > sent && k.missiles
      seen = { shots: s.shots, twin: twin?.shots, dead, falls: false }
      sent = s.missiles ?? 0
      if (shot || back_ || hit || burns || dusty || missile || puffs.length) place()
      if (back_) { const at = spot(tank.aftMuzzle, 0, 0, 0); blast.flash(at, spot(tank.aftMuzzle, 0, 0, 1).sub(at).normalize(), k.size) }
      // It breathes while it stands, and works hard when it goes.
      for (const p of puffs) { const much = Math.min(1, goes / (k.rail ? 6 : k.speed)); blast.smoke.blow(spot(p, 0, 0, 0), V(0, 1, 0), seconds, k.rail ? { speed: 1.6 + 2 * much, size: 0.54 + 0.45 * much, life: 1.8, wide: 0.18, rate: 7 + 44 * much } : { speed: 1.4, size: 0.34, life: 1.48, wide: 0.15, rate: 5 + 31 * much }) }
      if (shot) {
        const [x = 0, y = 0, z = 0] = k.muzzles?.[(s.shots - 1) % k.muzzles.length] ?? [], at = spot(tank.muzzle, x, y, z), ahead = spot(tank.muzzle, x, y, z + 1).sub(at).normalize()
        if (k.rounds) blast.flash(at, ahead.clone().negate(), k.size) // a rocket's flame goes out behind
        else blast.flash(at, ahead, k.size, k.slots)
        // Black powder makes a cloud.
        if (k.powder) for (const [many, size, fast] of [[0.12, 2.6, 7], [0.2, 3.4, 3.5]]) blast.smoke.blow(at, ahead, many, { speed: fast * k.powder, size: size * k.powder, life: 4.5, rate: 110, wide: 0.32 })
        if (piece) { const high = turret.position.y + gun.position.y; tank.kicked = s.gun > 4 * D ? clamp(high / Math.sin(s.gun) - tank.behind - 0.06, 0.12, k.kick) : k.kick }
        if (crew) tank.dispatchEvent({ type: 'strike' })
      }
      if (missile) { const m = k.missiles, part = tank[m.part ?? 'turret']; part.updateWorldMatrix(true, false); const at = spot(part, ...m.at[(sent - 1) % m.at.length] as [number, number, number]); blast.flash(at, spot(part, 0, 0, 1e3).sub(at).normalize(), 0.5) }
      if (piece && !dead) tank.works(seconds)
      if (hit) blast.boom(spot(inner, 0, k.wheels ? 1 : 1.7, 0), k.bang ?? (k.wheels ? 1.6 : 2.4))
      if (burns) for (const [x, y, z, big] of k.burn) blast.burn(spot(tank.body, x, y, z), seconds, big * Math.min(1, 0.35 + (BURNS - s.wreck!) / 12))
      if (dusty && k.hover) for (const [x, z] of [[1.4, 1.9], [-1.4, 1.9], [1.4, -1.9], [-1.4, -1.9]]) blast.dust(spot(inner, x, 0.1, z), seconds * (0.12 + 0.5 * Math.abs(speed) / k.speed), 1)
      else if (dusty && tank.gear) { const { half, sides } = tank.gear.userData.gear; for (const x of [half, -half]) blast.dust(spot(inner, x, 0.15, sides[0][speed > 0 ? 'min' : 'max'].z), seconds * Math.abs(speed) / k.speed, Math.max(0.75, k.size)) }
      blast.update(seconds)
      crew?.update(seconds)
    }
    /** Brings the crew, or brings them again after the gun or its style has changed. */
    async function man() {
      const mine = ++crews
      crew?.dispose(); crew = null
      if (!tank || !wanted) return
      const next = await engine.Crew.load(tank, await wanted.people.gunners(), { who: wanted.who, ...look() })
      if (mine !== crews || gone) return next.dispose()
      crew = next
    }
    function dress(crewToo = true) {
      if (!tank) return
      const { art, noir } = look()
      // Whoever sits in it has a paint of their own.
      seat?.removeFromParent()
      for (const o of [tank.whole, tank.broken]) if (o) { engine.paint(o, art, noir); if (art !== 'regular' || noir) o.traverse((m: any) => { if (m.isMesh) painted.add(m.material) }) }
      if (seat) tank.seat.add(seat)
      tank.blast.removeFromParent(); tank.blast.dispose(); tank.add(tank.blast = new engine.Blast({ art, noir }))
      if (flies) {
        // The wreck of an aircraft has no turret to throw. What the art has there lies under the ground.
        if (tank.lid) tank.lid.visible = false
        const drawn = art !== 'regular' || !!noir
        for (const p of tank.spins) { p.d.material.color.set(drawn ? '#000000' : '#26261f'); shared.add(p.d.material.map) }
        for (const m of tank.flames) {
          shared.add(m.geometry); const glow = m.userData.glow ??= m.material, colour = noir ? '#c8102e' : '#ff8a2a'
          m.material = drawn ? flat[colour] ??= new THREE.MeshBasicMaterial({ color: colour }) : glow
          painted.add(glow)
        }
        const s = last as AircraftPose | null
        place(s ? ((s.z ?? 0) - (s.above ?? s.z ?? 0)) * unit : 0)
      } else place()
      if (crewToo && wanted) man().catch(() => {})
    }
    let turn = Promise.resolve()
    const arrive = async () => {
      if (gone) return
      const next = await kinds[0].load(kind, { quality: level(), wreck, base: folder, renderer })
      if (gone) return next.dispose()
      crew?.dispose(); crew = null
      seat?.removeFromParent(); tank?.dispose()
      tank = next; inner.add(tank); dress(false)
      seen = null; dropped = sent = 0
      if (last) move(last); else if (flies) fly({ x: root.position.x, y: root.position.z, z: root.position.y, rev: 0 }, 0); else if (tank.gear) tank.roll(tank.gear.userData.gear)
      await man()
    }
    const rebuild = () => { const mine = turn.then(arrive); turn = mine.catch(() => {}); return mine }
    const me = { level, rebuild, dress, dispose() { if (gone) return; gone = true; alive.delete(me); root.removeFromParent(); seat?.removeFromParent(); crew?.dispose(); crew = null; tank?.dispose(); tank = null } }
    alive.add(me)
    const ready = rebuild(); ready.catch(() => {})
    async function serve(people: { gunners(): Promise<any> } | null, who?: object[]) {
      if (people && !engine.Crew.posts[kind]) throw Error(`Nobody stands at the ${look0.name}. A crew serves ${Object.keys(engine.Crew.posts).join(', ')}`)
      const mine = wanted = people && { people, who }
      await ready
      // Without one of their moves they cannot come. Then nobody asks for them again.
      try { await man() } catch (e) { if (wanted === mine) wanted = null; throw e }
    }
    return { root, ready, move, seat, crew: serve, dispose: me.dispose, muzzle() { if (!tank) return null; tank.muzzle.updateWorldMatrix(true, false); return tank.muzzle.getWorldPosition(V()) } }
  }

  /** For shells and bullets that land. It keeps the style it was made with. */
  function blasts(): Blasts {
    const root = new THREE.Group(), b = new engine.Blast(look()), metres = ({ x, y, z }: Spot) => { b.ground = Math.min(b.ground, y * unit); return V(x, y, z).multiplyScalar(unit) }
    b.matrixWorldAutoUpdate = true; b.scale.setScalar(1 / unit); root.add(b)
    return { root, boom(at, size = 1) { b.boom(metres(at), size) }, puff(at, size = 0.5) { b.dust(metres(at), 0.12, size) }, update(seconds) { b.update(seconds) }, dispose() { root.removeFromParent(); b.dispose() } }
  }
  /** Rails and sleepers along a track, for as long as it is, in two draw calls. Add `root` to the scene. `sleeper` and `rail` are colours. */
  function rails(track: Track, { sleeper = '#5a4636', rail = '#8f9499' }: { sleeper?: string; rail?: string } = {}) {
    const root = new THREE.Group(), m = 1 / unit, n = Math.max(1, Math.round(track.long * unit / 0.75)), wood = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5 * m, 0.12 * m, 0.24 * m), new THREE.MeshLambertMaterial({ color: sleeper }), n), o = new THREE.Object3D()
    const on = (far: number) => { const e = 0.3 * m, end = track.loop ? Infinity : track.long, a = along(track, Math.max(track.loop ? -Infinity : 0, far - e)), b = along(track, Math.min(end, far + e)), x = b.x - a.x, y = b.y - a.y, l = Math.sqrt(x * x + y * y) || 1; return { ...along(track, far), x_: x / l, y_: y / l } }
    for (let i = 0; i < n; i++) { const p = on((i + 0.5) * track.long / n), q = on((i + 0.5) * track.long / n + 0.2); o.position.set(p.x, p.z + 0.02 * m, p.y); o.lookAt(p.x + p.x_, p.z + 0.02 * m + (q.z - p.z) * 5, p.y + p.y_); o.updateMatrix(); wood.setMatrixAt(i, o.matrix) }
    // A strip with a top and two sides for either rail, with a joint every metre, so it bends with the track.
    const at: number[] = [], index: number[] = [], steps = Math.ceil(track.long * unit), W = 0.035, side = [[-W, 0], [-W, 0.14], [W, 0.14], [W, 0]]
    for (const r of [-0.7525, 0.7525]) for (let i = 0; i <= steps; i++) {
      const p = on(i * track.long / steps), k = at.length / 3
      for (const [out, up] of side) at.push(p.x - p.y_ * (r + out) * m, p.z + (up + 0.06) * m, p.y + p.x_ * (r + out) * m)
      if (i < steps) for (let j = 0; j < 3; j++) index.push(k + j, k + j + 4, k + j + 1, k + j + 1, k + j + 4, k + j + 5)
    }
    const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); shape.setIndex(index)
    const steel = new THREE.Mesh(shape.toNonIndexed(), new THREE.MeshLambertMaterial({ color: rail, side: THREE.DoubleSide })); shape.dispose(); steel.geometry.computeVertexNormals()
    wood.receiveShadow = steel.receiveShadow = true; wood.frustumCulled = false; root.add(wood, steel)
    return { root, dispose() { root.removeFromParent(); for (const o of [wood, steel]) { o.geometry.dispose(); o.material.dispose() } wood.dispose() } }
  }
  return {
    /** The vehicles and aircraft in the art folder. */
    kinds: Object.keys(list) as (VehicleName | AircraftName)[],
    make, blasts, rails,
    /** Draws all of them in another style. `print` is noir over it, null for none, and stays as it was when you leave it out. */
    restyle(next: VehicleStyle, print = noir) { style = known(next); noir = print; for (const v of alive) v.dress() },
    /** One level for all, but for those with one of their own. */
    async setQuality(next: VehicleQuality) {
      levelOf(next); const was = new Map([...alive].map(v => [v, v.level()])); quality = next
      await Promise.all([...alive].filter(v => v.level() !== was.get(v)).map(v => v.rebuild()))
      drop([...alive].map(v => v.level()))
    },
    /** Gives everything back. */
    dispose() { for (const v of [...alive]) v.dispose(); drop([]); for (const m of [...painted, ...shared, ...Object.values(flat)]) m.dispose(); painted.clear(); shared.clear() },
  }
}
export type Vehicles = Awaited<ReturnType<typeof loadVehicles>>
