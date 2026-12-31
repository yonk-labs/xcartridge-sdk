// The picture of a vehicle: tracks, turret, recoil, smoke and fire, all from the numbers of `vehicles.ts`. It decides nothing.
// three.js is handed in, never imported.
import { makeEngine } from './engine.js'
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
/** A vehicle in the scene. It may still be on its way: everything works before it is there. */
export type LiveVehicle = {
  /** Add this to the scene. `move` puts it in its place. */
  root: any
  /** Tells when it shows, or which file is missing. */
  ready: Promise<void>
  /** Shows the vehicle as these numbers say. The same numbers give the same picture. `seconds` since the last frame is for smoke and fire. A shot more
   *  than last time gives a flash, and being knocked out an explosion. */
  move(state: Vehicle, seconds?: number): void
  /** Where the end of the barrel is, in the scene. Null while it is on its way. */
  muzzle(): any
  /** Where a gunner stands who turns with the gun: `seat.add(person.root)`. Only the Humvee has one. */
  seat: any | null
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
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v))
const known = (style: string) => { if (!STYLES.includes(style)) throw Error('style is one of ' + STYLES.join(', ')); return style as VehicleStyle }
const levelOf = (quality: string) => { if (!Object.hasOwn(LEVEL, quality)) throw Error('quality is one of ' + Object.keys(LEVEL).join(', ')); return LEVEL[quality as VehicleQuality] }

/** Loads the list of one art folder. Then `make` gives a vehicle at once, and `restyle` and `setQuality` change all of them. */
export async function loadVehicles({ THREE, GLTFLoader, renderer, art = './art/vehicles/', style = 'regular', noir = null, quality = 'medium', unit = 1.2 }: VehicleOptions) {
  const folder = art.replace(/\/?$/, '/'), engine = makeEngine({ THREE, more: { GLTFLoader }, art: folder }), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
  known(style); levelOf(quality)
  const list = await fetch(folder + 'vehicles.json').then(r => { if (!r.ok) throw Error(`Missing file: ${r.url}`); return r.json() }) as Record<string, string[]>
  const alive = new Set<{ level(): string; rebuild(): Promise<void>; dress(): void; dispose(): void }>(), painted = new Set<any>()
  const inks = () => noir && (noir[0] === '#' ? { palette: 'custom', accent: noir } : noir), look = () => ({ art: style === 'mainstreet' ? 'toon' : style, noir: inks() })

  /** Gives back the shapes and pictures of the levels nobody uses any more. */
  function drop(keep: string[]) {
    for (const [url, file] of [...engine.files]) {
      if (keep.some(q => url.endsWith(`.${q}.glb`))) continue
      engine.files.delete(url)
      file.then(({ scene, gear }: any) => { const free = (g: any, m: any) => { g.dispose(); for (const p of Object.values<any>(m)) if (p?.isTexture) p.dispose(); m.dispose() }; scene.traverse((o: any) => { if (o.isMesh) free(o.geometry, o.material) }); if (gear) free(gear.geometry, gear.material) }, () => {})
    }
  }

  /** A vehicle, at once. It shows when its files are there. `wreck: false` saves half of the download, for one that nobody can knock out. A `quality`
   *  of its own stays whatever the settings say. */
  function make(kind: VehicleName, { wreck = true, quality: own }: { wreck?: boolean; quality?: VehicleQuality } = {}): LiveVehicle {
    if (!Object.hasOwn(list, kind)) throw Error(`There is no ${kind} in the art folder. It has ${Object.keys(list).join(', ')}`)
    const root = new THREE.Group(), inner = new THREE.Group(), look0 = engine.TANKS[kind], seat = look0.seat ? new THREE.Group() : null
    inner.scale.setScalar(1 / unit); root.add(inner)
    // Somebody in the seat is in units of the scene, as everybody else.
    seat?.scale.setScalar(unit)
    let tank: any = null, last: Vehicle | null = null, seen: { shots: number; dead: boolean } | null = null, gone = false
    const frame = new THREE.Matrix4(), back = new THREE.Matrix4(), tip = new THREE.Euler()
    if (own) levelOf(own)
    /** What the settings ask for, or the best below it that the folder has. */
    const level = () => { const has = list[kind], want = LEVELS.indexOf(levelOf(own ?? quality)); return LEVELS.filter((q, i) => i <= want && has.includes(q)).at(-1) ?? has[0] }
    /** What burns stays where it is while the vehicle drives on. So it hangs in what the vehicle is in, and not on the vehicle. */
    function place() {
      root.updateWorldMatrix(true, true)
      frame.identity(); if (root.parent) frame.copy(root.parent.matrixWorld)
      frame.scale(V(1 / unit, 1 / unit, 1 / unit)); back.copy(frame).invert(); tank.blast.matrixWorld.copy(frame); tank.blast.ground = root.position.y * unit
    }
    const spot = (thing: any, x: number, y: number, z: number) => thing.localToWorld(V(x, y, z)).applyMatrix4(back)

    function move(s: Vehicle, seconds = 0) {
      last = { ...s }
      root.position.set(s.x, s.z, s.y); root.rotation.y = HALF - s.yaw
      if (!tank) return
      const dead = s.wreck !== null, speed = s.speed * s.unit, { hull, turret, gun, barrel, blast } = tank, k = look0
      tank.body.quaternion.setFromEuler(tip.set(-s.tilt, 0, s.roll))
      turret.rotation.set(0, -s.turret, 0); gun.rotation.set(-s.gun, 0, 0)
      if (tank.broken) { tank.whole.visible = !dead; tank.broken.visible = dead }
      // The barrel jumps back, and the hull rocks on its springs while the tracks stay on the ground.
      const t = s.since, out = Math.min(0.06, k.reload * 0.25), home = Math.min(0.7, k.reload * 0.6), kick = t < out ? t / out : Math.max(0, 1 - (t - out) / home) ** 2
      barrel.position.copy(tank.rest); barrel.position.z -= k.kick * kick
      const rock = t < 1.4 ? Math.sin(t * 9) * Math.exp(-t * 4) * 0.022 * k.size : 0, buzz = Math.sin(s.left * s.unit * 3.1) * 0.003 * Math.min(1, Math.abs(speed) / 3)
      hull.rotation.set(s.dip + buzz - rock * Math.cos(s.turret), 0, -rock * Math.sin(s.turret) - clamp(speed * s.turning * 0.006, -0.06, 0.06))
      if (tank.gear) { tank.run.left = s.left * s.unit; tank.run.right = s.right * s.unit; tank.wheel = s.wheel; tank.roll(tank.gear.userData.gear) }
      // The turret flies from where it was to where it lies.
      if (dead && tank.broken) {
        const { p, q } = tank.lies, far = turret.position.distanceTo(p), way = Math.min(1, s.wreck! / (0.8 + 0.22 * far))
        tank.lid.position.lerpVectors(turret.position, p, way); tank.lid.position.y += 4 * way * (1 - way) * (1.2 + 0.9 * far); tank.lid.quaternion.slerpQuaternions(turret.quaternion, q, way)
      }

      const shot = seen && s.shots > seen.shots, hit = seen && dead && !seen.dead && s.wreck! < 1, burns = dead && s.wreck! < BURNS && seconds > 0, dusty = !dead && seconds > 0 && Math.abs(speed) > 1
      if (seen?.dead && !dead) blast.clear()
      seen = { shots: s.shots, dead }
      if (shot || hit || burns || dusty) place()
      if (shot) { const at = spot(tank.muzzle, 0, 0, 0); blast.flash(at, spot(tank.muzzle, 0, 0, 1).sub(at).normalize(), k.size, k.slots) }
      if (hit) blast.boom(spot(inner, 0, k.wheels ? 1 : 1.7, 0), k.wheels ? 1.6 : 2.4)
      if (burns) for (const [x, y, z, big] of k.burn) blast.burn(spot(tank.body, x, y, z), seconds, big * Math.min(1, 0.35 + (BURNS - s.wreck!) / 12))
      if (dusty) { const { half, sides } = tank.gear.userData.gear; for (const x of [half, -half]) blast.dust(spot(inner, x, 0.15, sides[0][speed > 0 ? 'min' : 'max'].z), seconds * Math.abs(speed) / k.speed, Math.max(0.75, k.size)) }
      blast.update(seconds)
    }
    function dress() {
      if (!tank) return
      const { art, noir } = look()
      // Whoever sits in it has a paint of their own.
      seat?.removeFromParent()
      for (const o of [tank.whole, tank.broken]) if (o) { engine.paint(o, art, noir); if (art !== 'regular' || noir) o.traverse((m: any) => { if (m.isMesh) painted.add(m.material) }) }
      if (seat) tank.seat.add(seat)
      tank.blast.removeFromParent(); tank.blast.dispose(); tank.add(tank.blast = new engine.Blast({ art, noir }))
      place()
    }
    let turn = Promise.resolve()
    const arrive = async () => {
      if (gone) return
      const next = await engine.Tank.load(kind, { quality: level(), wreck, base: folder, renderer })
      if (gone) return next.dispose()
      seat?.removeFromParent(); tank?.dispose()
      tank = next; inner.add(tank); dress()
      if (last) { seen = null; move(last) } else tank.roll(tank.gear.userData.gear)
    }
    const rebuild = () => { const mine = turn.then(arrive); turn = mine.catch(() => {}); return mine }
    const me = { level, rebuild, dress, dispose() { if (gone) return; gone = true; alive.delete(me); root.removeFromParent(); seat?.removeFromParent(); tank?.dispose(); tank = null } }
    alive.add(me)
    const ready = rebuild(); ready.catch(() => {})
    return { root, ready, move, seat, dispose: me.dispose, muzzle() { if (!tank) return null; tank.muzzle.updateWorldMatrix(true, false); return tank.muzzle.getWorldPosition(V()) } }
  }

  /** For shells and bullets that land. It keeps the style it was made with. */
  function blasts(): Blasts {
    const root = new THREE.Group(), b = new engine.Blast(look()), metres = ({ x, y, z }: Spot) => { b.ground = Math.min(b.ground, y * unit); return V(x, y, z).multiplyScalar(unit) }
    b.matrixWorldAutoUpdate = true; b.scale.setScalar(1 / unit); root.add(b)
    return { root, boom(at, size = 1) { b.boom(metres(at), size) }, puff(at, size = 0.5) { b.dust(metres(at), 0.12, size) }, update(seconds) { b.update(seconds) }, dispose() { root.removeFromParent(); b.dispose() } }
  }
  return {
    /** The vehicles in the art folder. */
    kinds: Object.keys(list) as VehicleName[],
    make, blasts,
    /** Draws all of them in another style. `print` is noir over it, null for none, and stays as it was when you leave it out. */
    restyle(next: VehicleStyle, print = noir) { style = known(next); noir = print; for (const v of alive) v.dress() },
    /** One level for all, but for those with one of their own. */
    async setQuality(next: VehicleQuality) {
      levelOf(next); const was = new Map([...alive].map(v => [v, v.level()])); quality = next
      await Promise.all([...alive].filter(v => v.level() !== was.get(v)).map(v => v.rebuild()))
      drop([...alive].map(v => v.level()))
    },
    /** Gives everything back. */
    dispose() { for (const v of [...alive]) v.dispose(); drop([]); for (const m of painted) m.dispose(); painted.clear() },
  }
}
export type Vehicles = Awaited<ReturnType<typeof loadVehicles>>
