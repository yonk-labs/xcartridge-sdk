// The 3D picture of a region from `place-maps`, for a game that draws every frame. It only reads the rules.
// Everything handed in is in small squares (1.2 m), on the street and inside. Map x and y become scene x and z.
import { makeEngine } from './engine.js'
import { groundAt, mapAt, placeAt, walkable, PLACE_KINDS, PLACE_LIGHTS, PLACE_LOOKS, type Building, type PlaceMap, type Region, type Spot, type Town } from '../../place-maps/src/places.js'
import { makeFollow, type FollowOptions } from './follow.js'
import { checkStyle, noirParts, ROOM_SURFACES, roomParts, roomStyle, type PlaceStyle, type SurfaceStyle } from './style.js'

export type PlaceQuality = 'high' | 'medium' | 'low'
export type PlacePlants = 'lush' | 'simple' | 'off'
/** The light over the streets. `storm` has dark clouds of its own. */
export type PlaceSky = 'day' | 'sunset' | 'night' | 'storm'
/** The parts of three.js the view needs. Pass the whole library, or a cut-down copy that has them. */
export type ViewOptions = {
  THREE: any; GLTFLoader: any
  /** Where the art folder is served, ending in a slash. */
  art?: string
  /** `low` is for phones: no shadows, fewer goods on the shelves and a shorter view. `high` is for desktops: surfaces with relief and
   *  full models. It needs more art: `xcartridge art <era> <folder> high`. */
  quality?: PlaceQuality
  /** Grass and flowers on the street. `lush` has curved blades and flowers, and needs `lush` or `high` art. Left out, it follows the
   *  quality: lush on high, simple on medium, off on low and in drawn towns. */
  plants?: PlacePlants
  light?: PlaceSky
  /** Lightning now and then in a storm. It is off unless you ask, because bright flashes hurt some players, so give it a switch in the
   *  menu. It also stays off for whoever asked their device for less motion. */
  lightning?: boolean
  /** Your own look: sky, haze, colours, surfaces, lamps and models. Start from one of STYLES. */
  style?: PlaceStyle
  /** Leaves houses out of the picture, for a camera from the side or from above. The rules still have them. Their size is in small squares.
   *  In the setting `factory` it is asked about the hall, and leaves out its roof and upper walls. On a battlefield, in a forest
   *  and with open halls all roofs go as soon as it leaves out one of those you can walk into. */
  open?: (house: Building, region: Region) => boolean
}
/** Where the camera is, in small squares and radians. A yaw of 0 looks right along the map, a quarter turn looks down it. */
export type Eye = { x: number; y: number; z: number; yaw: number; pitch: number }
export type PlaceView = {
  scene: any; camera: any; renderer: any
  /** Put your people and things in here, in small squares with y up. It stays when the map changes. */
  actors: any
  /** Shows the map someone at `spot` is on. It builds only when that is another map, and says whether it did. */
  show(region: Region, spot: Pick<Spot, 'door' | 'level'>): Promise<boolean>
  /** Shows what `destroyAt`, `buildAt` or `updateAt` changed: hand it the squares that returned, from one call or from several. With `falling`, what was
   *  destroyed comes down in pieces. The camera stays where it is, and only the parts that changed are drawn again. For somebody inside, it is drawn
   *  when they come out. After loading a save, `show` first, then repeat the calls and hand all their squares to one `redraw`. The other way round, a
   *  field can have another crop than before. */
  redraw(squares: [number, number][], falling?: boolean): Promise<void>
  /** Changes the style and draws the place again. It takes as long as a door. */
  restyle(style: PlaceStyle): Promise<void>
  /** Changes the quality, for a settings menu, and draws the place again. Without `plants` those follow the quality. */
  setQuality(quality: PlaceQuality, plants?: PlacePlants): Promise<void>
  /** Changes the light over the streets, and draws the place again. Rooms have a light of their own. `lightning` alone changes at once. */
  setLight(light: PlaceSky, lightning?: boolean): Promise<void>
  /** The names of the surfaces in the picture, for a style. */
  surfaces(): string[]
  /** Puts the camera at an eye. */
  look(eye: Eye): void
  /** Puts the camera over someone's shoulder, once a frame. It comes closer in a tight room, takes the shoulder with more space, stays
   *  under door frames, and cuts away what would hide them. Returns where it is, so a game can shake it with `look`. */
  follow(who: { x: number; y: number; z?: number }, yaw: number, options?: FollowOptions): Eye & { back: number }
  /** The light at a point as red, green and blue, for the colour of whoever stands there. */
  lightAt(x: number, y: number): [number, number, number]
  /** A colour for `person.tint` that tells friend from foe in a noir place too: a foe is printed in crimson, and nobody else is. In every
   *  other style it is the colour you gave. */
  inked(tint: readonly [number, number, number], foe?: boolean): [number, number, number]
  /** Says which doors inside stand open, 0 to 1, by square. Without it a door opens for whoever is near the camera. */
  doors(open: ((x: number, y: number) => number) | null): void
  draw(): void
  /** Gets the graphics chip ready for everything that is in the picture now, while the page goes on, and draws it once. Call it behind a curtain, after `show`,
   *  after the people and things of the place are in `actors`, and after the last change to lights and materials. Without it the first frame does that work, and can stop for seconds. */
  prepare(): Promise<void>
  dispose(): void
}

/** Makes the view inside `host`, an element with a size. */
export async function createPlaceView(host: HTMLElement, { THREE, GLTFLoader, art = './art/', quality = 'medium', plants, light = 'day', lightning = false, style: first = {}, open: leaveOut }: ViewOptions): Promise<PlaceView> {
  const valid = (s: PlaceStyle) => checkStyle(s, { looks: PLACE_LOOKS, lights: PLACE_LIGHTS, kinds: PLACE_KINDS })
  let style = valid(first)
  const mine: Record<string, string> = { ...style.models }
  const engine: any = makeEngine({ THREE, GLTFLoader, art, mine }), world = await engine.setup(host)
  engine.noir(noirParts(style))
  const { scene, camera, renderer, sun, hemi } = world, actors = new THREE.Group()
  scene.add(actors, camera)
  camera.fov = 70
  camera.rotation.order = 'YXZ'
  // Asking the chip whether every shader is right holds the page. That is for whoever makes the game, not for players.
  renderer.debug.checkShaderErrors = /^(localhost|127\.|$)/.test(location.hostname)
  let stage: any = null
  let last: Pick<Spot, 'door' | 'level'> | null = null, here = '', of: Region | null = null, map: PlaceMap | null = null, region: Region, street: any = null, open: ((x: number, y: number) => number) | null = null
  const trail = makeFollow({ THREE, camera, renderer, look: eye => view.look(eye) })
  const scale = () => map ? 1 : 0.5 // the town is drawn in squares twice the size

  const flashes = (on: boolean) => engine.lightning(on && lightning && light === 'storm' && !matchMedia('(prefers-reduced-motion: reduce)').matches)

  // Going inside keeps the town in memory, so stepping back out costs nothing.
  const keep = () => ({ group: world.group, size: world.size, background: scene.background, environment: scene.environment, comic: world.comic, drawing: world.look, glow: scene.environmentIntensity,
    fog: [scene.fog.color.clone(), scene.fog.near, scene.fog.far], sun: [sun.color.clone(), sun.intensity, sun.castShadow], hemi: [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity], far: camera.far })
  function drop(group: any) {
    if (!group) return
    scene.remove(group)
    group.traverse((o: any) => { if (o.isMesh && !o.userData.shared) o.geometry.dispose(); o.dispose?.() })
  }
  function back() {
    drop(world.group)
    const s = street
    scene.add(world.group = s.group)
    Object.assign(world, { size: s.size, comic: s.comic, look: s.drawing })
    Object.assign(scene, { background: s.background, environment: s.environment, environmentIntensity: s.glow })
    scene.fog.color.copy(s.fog[0]); scene.fog.near = s.fog[1]; scene.fog.far = s.fog[2]
    sun.color.copy(s.sun[0]); sun.intensity = s.sun[1]; sun.castShadow = s.sun[2]
    hemi.color.copy(s.hemi[0]); hemi.groundColor.copy(s.hemi[1]); hemi.intensity = s.hemi[2]
    camera.far = s.far
    street = null
    flashes(true)
  }
  // ---- The style ----
  // A surface's own colour and picture, to go back to. Rooms copy the street's surfaces, so those are bare while a room is made.
  const bare = new Map<any, { colour: any; map?: any; painted?: boolean }>(), pictures = new Map<string, any>()
  const wish = (name: string): SurfaceStyle | null => { const s = style.surfaces && Object.hasOwn(style.surfaces, name) ? style.surfaces[name] : null; return typeof s === 'string' ? { tint: s } : s }
  const pictureOf = (s: SurfaceStyle) => s.image ?? (s.use && `${art}${ROOM_SURFACES.includes(s.use) ? 'library' : 'textures'}/${s.use}/color.jpg`)
  const pictureKey = (s: SurfaceStyle) => `${pictureOf(s)} ${s.zoom ?? 1}`
  async function loadPictures() {
    await Promise.all(Object.keys(style.surfaces ?? {}).map(async name => {
      const s = wish(name)!, url = pictureOf(s)
      if (!url || pictures.has(pictureKey(s))) return
      const t = await new THREE.TextureLoader().loadAsync(url).catch(() => { throw Error(`${url} is missing.${s.image ? '' : ` Copy it with: xcartridge art <era> <folder> ${s.use}`}`) })
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy()
      t.repeat.setScalar(1 / (s.zoom ?? 1))
      pictures.set(pictureKey(s), t)
    }))
  }
  /** Every surface in the picture, with its name. */
  function used() {
    const names = new Map<any, string>([...world.materials].map(([name, m]: any) => [m, name])), out = new Map<any, string>()
    world.group?.traverse((o: any) => { const m = o.isMesh && o.material, name = m && (names.get(m) ?? m.name); if (name && !/^Material/.test(name)) out.set(m, name) })
    return out
  }
  function strip() {
    for (const [m, was] of bare) if (m.isShaderMaterial) m.uniforms.paint.value.copy(was.colour); else { m.color.copy(was.colour); if (m.map !== was.map || m.vertexColors !== was.painted) { m.map = was.map; m.vertexColors = was.painted; m.needsUpdate = true } }
    bare.clear()
  }
  function dress() {
    for (const [m, name] of used()) {
      const s = wish(name)
      if (!s || bare.has(m)) continue
      if (m.isShaderMaterial) { // a drawn room: it keeps its drawing and takes the tint, as a printer would
        bare.set(m, { colour: m.uniforms.paint.value.clone() })
        if (s.tint) m.uniforms.paint.value.multiply(new THREE.Vector3(...new THREE.Color(s.tint).convertLinearToSRGB().toArray()))
        continue
      }
      bare.set(m, { colour: m.color.clone(), map: m.map, painted: m.vertexColors })
      if (pictureOf(s)) { m.map = pictures.get(pictureKey(s)); m.color.set('#ffffff'); m.needsUpdate = true }
      if (s.paint === false) { m.vertexColors = false; m.needsUpdate = true }
      if (s.tint) m.color.multiply(new THREE.Color(s.tint))
    }
  }
  function daylight() {
    const { sky, haze, sun: day, shade } = style, f = region.town.width / 72
    if (sky) {
      scene.background = engine.sky(THREE, ...sky)
      scene.environment = engine.environment(THREE, renderer, ...sky)
      scene.fog.color.set(sky[1])
    }
    scene.fog.near = haze ? haze[0] / 2 : 130 * f; scene.fog.far = haze ? haze[1] / 2 : 330 * f
    camera.far = haze ? Math.min(500 * f, haze[1] / 2 + 5) : 500 * f // Nothing past the haze is drawn.
    if (day?.color) sun.color.set(day.color)
    sun.intensity *= day?.power ?? 1
    if (day?.height !== undefined) sun.position.y = Math.tan(day.height * Math.PI / 180) * 97 * f
    if (shade?.sky) hemi.color.set(shade.sky)
    if (shade?.ground) hemi.groundColor.set(shade.ground)
    hemi.intensity *= shade?.power ?? 1
  }
  // The land goes on past the last square, out to where the haze hides it.
  function land() {
    const { town } = region, { dry, tint } = engine.landOf(town), wide = 900, drawn = engine.ground({ ...town, art: style.art }), material = world.materials.get(drawn ?? (dry ? 'dirt' : 'grass')), tile = dry ? 4 : 5
    const plane = new THREE.PlaneGeometry(wide, wide, 1, 1).rotateX(-Math.PI / 2), uv = plane.attributes.uv, at = plane.attributes.position
    const x0 = town.width / 2, z0 = town.height / 2, colour = tint && !drawn ? new THREE.Color(tint[0]).lerp(new THREE.Color(tint[1]), 0.5) : new THREE.Color(drawn ? '#ffffff' : dry ? '#dfbb85' : '#cfdea4')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getX(i) + x0) / tile, (at.getZ(i) + z0) / tile)
    plane.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).map((_, i) => colour.toArray()[i % 3]), 3))
    const mesh = new THREE.Mesh(plane, material)
    mesh.position.set(x0, region.map.land ? -1.48 : -0.62, z0) // below the floor of a trench
    mesh.receiveShadow = false
    world.group.add(mesh)
    return world.dress(mesh) // A town without a meadow has not fetched its picture.
  }
  // The ways underground: a manhole in the street, or a timber frame over steps in open ground.
  function hatches() {
    const box = (group: any, colour: string, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9 }))
      m.position.set(x, y + h / 2, z); m.rotation.x = tilt; m.castShadow = true
      group.add(m)
    }
    for (const d of region.doors) if (d.hatch) {
      const g = new THREE.Group()
      g.position.set(d.tile[0] + 0.5, groundAt(region.map, d.spot.x, d.spot.y) / 2, d.tile[1] + 0.5)
      if (d.place?.kind === 'sewer') {
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 20), new THREE.MeshStandardMaterial({ color: '#3c4044', metalness: 0.5, roughness: 0.6 }))
        lid.position.y = 0.055
        g.add(lid)
        for (const o of [-0.16, 0, 0.16]) box(g, '#23262a', 0, 0.068, o, 0.4, 0.008, 0.045)
      } else {
        box(g, '#0a0908', 0, 0.012, 0.06, 0.72, 0.01, 0.94)
        for (const [i, dark] of ['#6c5a48', '#4a3e32', '#2c251e'].entries()) box(g, dark, 0, 0.022, 0.42 - i * 0.2, 0.68, 0.006, 0.13)
        for (const x of [-0.42, 0.42]) { box(g, '#5c4430', x, 0, -0.42, 0.13, 1.12, 0.13); box(g, '#6a6660', x, 0, 0.05, 0.12, 0.09, 1) }
        box(g, '#6a4e36', 0, 1.08, -0.42, 1.16, 0.15, 0.17)
        box(g, '#14100c', 0, 0, -0.47, 0.76, 1.08, 0.03)
        box(g, '#ffca70', 0.42, 0.74, -0.32, 0.08, 0.13, 0.08)
      }
      world.group.add(g)
    }
  }

  // ---- One place at a time ----
  // Loads take turns, and each turn builds the newest wish. Two at once would leave one on top of the other, or a room half black.
  let line: Promise<unknown> = Promise.resolve(), wanted: { next: Region; spot: Pick<Spot, 'door' | 'level'> } | null = null, stale = false
  /** What was destroyed outside while the picture is of a room. */
  let owed: [number, number][] = []
  function queue(still = () => true): Promise<boolean> {
    const turn = line.then(() => wanted && still() ? build(wanted.next, wanted.spot) : false)
    line = turn.catch(() => {})
    return turn
  }
  async function build(next: Region, spot: Pick<Spot, 'door' | 'level'>): Promise<boolean> {
    if (stale) { // a new style or quality: nothing that stands is of use
      if (street) { drop(street.group); street = null }
      of = null; here = ''; map = null; stale = false
    }
    const key = spot.door === null ? 'street' : `${spot.door}/${spot.level}`
    if (of?.town === next.town && here === key) { region = next; return false }
    // A region with one more place in it still has the same streets, so they stay.
    const fresh = of?.town !== next.town, was = here
    here = '' // until this one stands. When a file is missing, the next call starts anew.
    if (fresh && street) { drop(street.group); street = null }
    region = next; last = { door: spot.door, level: spot.level }
    await loadPictures()
    renderer.toneMappingExposure = style.brightness ?? 1
    strip()
    if (spot.door === null) {
      if (street) { back(); if (owed.length) await world.redraw(owed) }
      else {
        // Another town, or the room a game was opened in. The engine's own cleaning knows neither rooms nor hatches.
        drop(world.group); world.group = null
        const hall = next.town.factory
        let roofless = !!hall && !!leaveOut?.({ name: 'Factory', kind: 'factory', landmark: true, floors: 1, x: hall.left * 2, y: hall.front * 2, w: (hall.right - hall.left + 1) * 2, h: (hall.back - hall.front + 1) * 2, door: [hall.left * 2, hall.bay * 2] }, next)
        const drawing: Town & { art?: string; open?: Set<Building> } = { ...next.town, get before() { return next.town.before }, get placed() { return next.town.placed }, get pads() { return next.town.pads }, art: style.art, ...(leaveOut && { open: new Set(next.town.buildings.filter(b => leaveOut({ ...b, x: b.x * 2, y: b.y * 2, w: b.w * 2, h: b.h * 2, door: [b.door[0] * 2, b.door[1] * 2] }, next))) }) }
        // Those you walk into keep their walls and floor, and lose the roof.
        for (const b of drawing.open ?? []) if (next.map.land || b.hall) { roofless = true; drawing.open!.delete(b) }
        await engine.show3d(host, drawing, !roofless, light, quality, plants ?? (engine.artOf(drawing) ? 'off' : { high: 'lush', medium: 'simple', low: 'off' }[quality]), 0, Number(style.exaggerate ?? 0))
        await land()
        hatches()
        daylight()
        flashes(true)
        sun.castShadow = quality !== 'low'
      }
      owed = []
      map = null
      engine.freeRoom()
    } else {
      const inside = placeAt(next, spot.door, spot.level)
      flashes(false)
      if (!map && !fresh && was) { street = keep(); scene.remove(world.group); world.group = null }
      else if (!map) { drop(world.group); world.group = null } // the room's builder only clears up after its own rooms
      const room = roomStyle(style, inside), surface = inside.look ?? room.look, lamps = inside.light ?? room.light
      await engine.show(host, { ...inside, surface, light: lamps, ...(style.art && { art: style.art }) }, { quality, ...roomParts(room, engine.look(inside.kind, inside.era, { surface, light: lamps, name: inside.name })) })
      map = inside
      // The room's own light is stored in it and ignores this one. It gives the people in the room their shape.
      hemi.color.set('#ffffff'); hemi.groundColor.set('#6a625c'); hemi.intensity = 2.4
      engine.stage({ x: map.start.x + 0.5, z: map.start.y + 0.5 })
    }
    if (!world.comic && !style.noir) engine.freeStreet()
    dress()
    trail.reset()
    of = next; here = key
    actors.scale.setScalar(scale())
    return true
  }
  const view: PlaceView = {
    scene, camera, renderer, actors,
    show(next, spot) {
      const mine = wanted = { next, spot }
      return queue(() => wanted === mine)
    },
    redraw(squares, falling = false) {
      const turn = line.then(async () => {
        if (!squares.length || !of) return
        if (map) { owed.push(...squares); return }
        await world.redraw(squares, falling)
        dress(); trail.reset(true)
      })
      line = turn.catch(() => {})
      return turn
    },
    async restyle(next) {
      style = valid(next)
      for (const name of Object.keys(mine)) delete mine[name]
      Object.assign(mine, style.models)
      engine.noir(noirParts(style))
      stale = true
      await queue()
    },
    async setQuality(next, growth) {
      quality = next; plants = growth; stale = true
      await queue()
    },
    async setLight(next, flash = lightning) {
      lightning = flash
      if (next === light) { if (!map && here) flashes(true); return }
      light = next; stale = true
      await queue()
    },
    surfaces: () => [...new Set(used().values())].sort(),
    look({ x, y, z, yaw, pitch }) {
      const s = scale(), flat = Math.cos(pitch)
      camera.near = 0.09 * s
      camera.position.set(x * s, z * s, y * s)
      camera.lookAt((x + Math.cos(yaw) * flat) * s, (z + Math.sin(pitch)) * s, (y + Math.sin(yaw) * flat) * s)
      camera.updateProjectionMatrix()
      if (map) engine.swing({ x, z: y, y: map.deck && z > map.deck.height ? z : 0, open }) // nobody on a catwalk opens the doors under it
    },
    follow: (who, yaw, options) => trail.follow(region, last!, who, yaw, options),
    inked: ([r, g, b], foe = false) => !style.noir ? [r, g, b] : foe ? [r * 1.7, g * 0.3, b * 0.3] : [r * 0.6, g, b],
    lightAt(x, y) {
      if (!map) return [1, 1, 1]
      const out = [0, 0, 0, 0, 0, 0, 0, 0, 0]
      engine.shown().light(x, 1, y, 0, 0, 0, out, 0)
      return [0, 1, 2].map(i => Math.min(1.4, out[i] * 0.9 + out[i + 3] * 0.55)) as [number, number, number]
    },
    doors(next) { open = next },
    // A drawn look takes several passes. `renderer.info` adds them up, so it tells what the whole frame cost.
    async prepare() {
      // The drawn looks draw into a picture of their own first, and what goes there is made ready in another way. On a street that is
      // everything. Indoors it is the room alone, and everybody in it is drawn straight onto the screen afterwards. Noir prints them all.
      const inside = !!map && !!(style.art ?? map.art), lights = (o: any) => o.isLight
      // Three.js compiles synchronously at the start of compileAsync before awaiting shader link completion,
      // so restore scene.children and the previous render target immediately instead of holding mutated state across await.
      const ready = async (filter: ((o: any) => boolean) | null, off: boolean) => {
        if (!world.group) return
        const all = scene.children, prevTarget = renderer.getRenderTarget?.() ?? null
        let pending: Promise<unknown>
        if (filter) scene.children = all.filter(filter)
        if (off) renderer.setRenderTarget(stage ??= new THREE.WebGLRenderTarget(1, 1))
        try { pending = renderer.compileAsync(scene, camera) } finally { scene.children = all; if (off) renderer.setRenderTarget(prevTarget) }
        await pending
      }
      if (style.noir) await ready(null, true)
      else if (inside) {
        await ready((o: any) => o === world.group || lights(o), true)
        await ready((o: any) => o !== world.group, false)
      } else await ready(null, !map && world.comic)
      if (!world.group) return
      view.draw() // The passes have a few programs of their own, and pictures go to the chip when they are first drawn.
      // Touches made while the page was busy arrive all at once afterwards. They belong to what was there before, so they come in behind the curtain.
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    },
    draw() { renderer.info.autoReset = false; renderer.info.reset(); if (map) renderer.render(scene, camera); else world.paint() },
    dispose() { flashes(false); drop(world.group); world.group = null; if (street) drop(street.group); stage?.dispose(); world.unwatch(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove() },
  }
  return view
}
