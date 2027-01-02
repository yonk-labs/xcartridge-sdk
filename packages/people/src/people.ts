// People for a game, from an era, a role and a seed. They move by a few numbers, such as how fast they walk and how far they have come.
// three.js is handed in, never imported.
import { makeLibrary } from './library.js'
import { proneOf } from './prone.js'
import { makeArmy, type Army, type ArmyOptions } from './army.js'
export { armyPoses, type Army, type ArmyOptions } from './army.js'

/** `mainstreet` draws ready-made people like the cartoons of Main Street. Those are cartoons in every style. */
export type PeopleStyle = 'regular' | 'comic' | 'toon' | 'mainstreet'
export type PeopleQuality = 'low' | 'medium' | 'high' | 'ultra'
/** One level for everybody, or a mix: `{ all: 'low', hero: 'ultra', gang: 'medium' }`. The names are yours: put one in `quality` of whoever belongs to it. */
export type PeopleMix = PeopleQuality | { all: PeopleQuality; [group: string]: PeopleQuality }
/** Black, white, crimson and one more ink, by name or as a colour of your own. Only for people in a scene without a place view: a place in
 *  noir prints everybody in it already. */
export type PeopleNoir = 'classic' | 'steel' | 'neon' | 'pulp' | `#${string}`
export type Want = {
  /** An era of `places`, or one of the library's own: see `eras()`. */
  era?: string
  /** `civilian`, `police`, `soldier`, `thug` and so on: see `roles(era)`. */
  role?: string
  sex?: 'm' | 'f'
  seed?: number
  /** One outfit by name, or a ready-made person by name. */
  look?: string; ready?: string
  /** An animal by name instead, a horse with its rider, or a mech: see `animals()`. They move by the same numbers and wear nothing. Only a rider and a mech
   *  take a `weapon`. Without that word they have their own, and null leaves their hands empty. */
  animal?: string
  /** What a mech has on each of its hardpoints, by name or null, in the order of `animals()`. See `modules()` for what fits. */
  loadout?: (string | null)[]
  /** A character of your own instead: a GLB whose skeleton has the usual names, such as Mixamo's. It gets every move and weapon. */
  file?: string
  /** A weapon of the library in their hand. Townspeople carry none, whatever their outfit has. */
  weapon?: string | null
  /** Hats and extras of the library, by name: `['hat-pirate', 'addon-tesla']`. They fit anybody, a goose as well. One thing goes in each place. */
  wears?: string[]
  /** How fine this one is drawn: a level, which stays whatever the settings say, or a group of the mix. Without one, or with a name the mix does not
   *  have, they are drawn like `all`. Whoever the art folder does not have that fine gets the best there is. */
  quality?: PeopleQuality | (string & {})
  /** Another face for the style `toon`: `sitcom` has small eyes and a big nose, `wacky` has round eyes close together. Every seed gets one of its own.
   *  Choose a part yourself with `{ face: 'wacky', nose: 'long' }`. It is for outfits, not for ready-made people, and other styles keep the usual face. */
  toon?: 'sitcom' | 'wacky' | Record<string, unknown>
}
/** Who somebody is, as plain data for a save. Hand it back to `make` to get them again. */
export type Who = Want & { look?: string; seed: number; build?: number; tall?: number; head?: string; dye?: [number, number]; toon?: Record<string, unknown> }
/** A person who may still be on their way. Everything works before they are there, and shows once they are. */
export type LivePerson = {
  /** Put this where the person stands, in units of your scene with y up. It looks along +z until you turn it. */
  root: any
  who: Who; ready: Promise<void>
  move(m: LiveMove): void
  /** Puts a weapon of the library in their hand, or nothing. It shows when its file is there. A mech has several places: say which, from 0. */
  arm(weapon: string | null, hardpoint?: number): Promise<void>
  /** Puts on these hats and extras of the library, and takes off what is not in the list. */
  dress(wears: string[]): Promise<void>
  /** Where the end of what they hold is, in the scene: a muzzle, the point of a knife, the head of an axe, or the hand that holds a bow. The mouth of an animal. Of a mech the end of the weapon on that
   *  hardpoint. Null for empty hands, or while they are on their way. */
  muzzle(hardpoint?: number): any
  /** Holds something in the right hand. It must point along +z with its grip at 0. null puts it away. */
  hold(thing: any | null): void
  /** Wears something on the head, modelled with the neck at 0, y up and z ahead. null takes it off. */
  wear(thing: any | null): void
  /** Colours the whole person: light, or red for a moment when hit. */
  tint(r: number, g: number, b: number): void
  dispose(): void
  /** Puts a thing round the brow, over hair or hat: model it round a ring of radius 1 at height 0, with the face towards +z. */
  crown(thing: any): void
}
/** What somebody does at one moment. All but `time` can be left out. */
export type LiveMove = {
  /** Seconds, for breathing and swaying. */
  time: number
  /** How far it has walked, in units of your scene. Steps follow it, so feet do not slide. */
  walked?: number
  /** 0 stands, 1 walks, 1.6 or more runs. */
  pace?: number
  /** 0 to 1: a gun or tool is raised and pointed. `up` tilts it, in radians. */
  aim?: number; up?: number
  /** 0 to 1 through a blow or a throw, or -1. A rider strikes from the saddle and a mech from the waist, so their legs go on. */
  swing?: number
  /** 0 to 1: flinches from a hit. */
  hurt?: number
  /** 0 to 1: falls over, and stays down at 1. */
  down?: number
  /** 0 to 1: talks with its hands. */
  talk?: number
  /** Where the head turns, in radians to the left. */
  glance?: number
  /** A move asked for in `make`, such as `punch` or `knockback`. `other-punch` is the same with the other hand. */
  act?: string
  /** How far through it they are, 0 to 1. */
  at?: number
  /** Sits on something this high, in metres: 0.46 is a chair. The feet stand on the floor in front of it. */
  sit?: number
  /** 0 to 1: how far the knees are bent, for kneeling behind a wall. The feet stay where the move puts them, so this walks too. */
  kneel?: number
  /** 0 to 1: right down behind something low, on the heels with the back bent. */
  duck?: number
  /** 0 to 1: flat on the front with the gun ahead. With `pace` they crawl. The head stays where they are, the legs lie behind. */
  prone?: number
  /** 0 to 1, for somebody prone: the lower legs are up, for a wall close behind their feet. */
  shins?: number
  /** Only the arms and the back do it, or the head and neck of an animal, or a rider and not the horse. The legs go on walking or standing. */
  upper?: boolean
}
export type CrowdWant = Want & {
  count: number
  /** How often an outfit may come back, in other colours, on another build and with another face. 2 unless you say so, or more when an era has too few outfits. Fewer outfits load faster. */
  repeats?: number
}
/** Lists to deal random fighters from. A list left out is everything of its kind in the art folder, and an empty one is nothing. */
export type FighterWant = { count: number; seed?: number; bodies?: string[]; hats?: string[]; extras?: string[]; weapons?: string[] }
export type PeopleOptions = {
  THREE: any; GLTFLoader: any; renderer: any
  /** The folder `xcartridge people-art` wrote. */
  art?: string
  style?: PeopleStyle; quality?: PeopleMix; noir?: PeopleNoir | null
  /** Metres in one unit of your scene. A square of `places` is 1.2. */
  unit?: number
  /** Things of your own to hold, in the form of `weapons.json`: `{ hold: 'one', grip: [x, y], v, f }`, upright, in millimetres. */
  weapons?: Record<string, any>
  /** `mainstreet` of `people-mainstreet`, for a game with people of that era. */
  mainstreet?: (given: any) => any
}

const LEVEL = { low: 'low', medium: 'mid', high: 'mid10', ultra: 'high' } as const, STYLES = ['regular', 'comic', 'toon', 'mainstreet']
/** The library's era for an era of `places`. The drawn ones wear what their time wears. */
export const eraOf = (era: string) => /^(comic|cel|toon)$/.test(era) ? 'modern' : era.replace(/^comic/, '')
/** How people are drawn in a place of this era, with this `art` in its style. */
export const styleOf = (era: string, art?: string): PeopleStyle => { const how = art ?? (/^(comic|cel|toon|mainstreet)/.exec(era)?.[0]); return how === 'comic' || how === 'mainstreet' ? how : how ? 'toon' : 'regular' }

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v)), num = (v: number | undefined, other = 0) => Number.isFinite(v) ? v as number : other
export type Stride = { walk: number; jog: number }
/** Which moves make up one moment, how much of each, and how far through it is. The amounts add up to 1, for the arms and for the legs. */
export function mixOf(m: LiveMove, stride: Stride, long: Record<string, number> = {}): { name: string; weight: number; legs: number; at: number }[] {
  const pace = clamp(num(m.pace), 0, 2), going = Math.min(1, pace), run = clamp((pace - 1) / 0.6), down = clamp(num(m.down)), hurt = clamp(num(m.hurt)), swing = num(m.swing, -1)
  const time = num(m.time), turn = (v: number) => v - Math.floor(v), step = turn(num(m.walked) / (stride.walk + (stride.jog - stride.walk) * run))
  // Falling beats a named move, that beats a blow, a blow beats a flinch, and what is left goes on with the legs.
  const named = !down && !!m.act, over = down ? Math.min(1, down * 8) : named ? 1 : swing >= 0 && swing < 1 ? Math.min(1, swing * 8, (1 - swing) * 8) : Math.min(1, hurt * 2), rest = 1 - over, low = named && m.upper ? 1 : rest
  const talk = clamp(num(m.talk)), aim = clamp(num(m.aim)), free = 1 - aim, still = 1 - going
  return [
    { name: 'idle', weight: rest * still * (1 - talk) * free, legs: low * still * (1 - talk) * free, at: turn(time / (long.idle ?? 5)) },
    { name: 'talk', weight: rest * still * talk * free, legs: low * still * talk * free, at: turn(time / (long.talk ?? 5)) },
    // Whoever walks and aims keeps the gun up over walking legs.
    { name: 'aim', weight: rest * aim, legs: low * still * aim, at: 0 },
    { name: 'walk', weight: rest * going * (1 - run) * free, legs: low * going * (1 - run), at: step }, { name: 'jog', weight: rest * going * run * free, legs: low * going * run, at: step },
    { name: down ? 'fall' : named ? m.act! : swing >= 0 && swing < 1 ? 'attack' : 'hit', weight: over, legs: 1 - low, at: down || (named ? clamp(num(m.at)) : swing >= 0 && swing < 1 ? swing : 1 - hurt) },
  ].filter(x => x.weight > 0 || x.legs > 0)
}

/** The move whose first moment is a gun held on its mark. */
export const AIMS: Record<string, string> = { pistol: 'pistol-aim', long: 'rifle-fire' }
const BASIC = ['idle', 'talk', 'walk', 'jog', 'hit', 'fall']
/** Which moves a person of this kind needs. `people-art` copies these, whoever is asked for. */
export const movesFor = (kind = 'none') => [...BASIC, 'attack', ...AIMS[kind] ? ['aim'] : []]

const NO_HANDS = 'An animal holds and wears nothing'
const KINDS: Record<string, AnimalKind> = { horse: 'horse', prehistoric: 'dinosaur', mech: 'mech' }
export type AnimalKind = 'animal' | 'horse' | 'rider' | 'dinosaur' | 'mech'
/** One of `animals()`. */
export type AnimalAbout = {
  name: string; kind: AnimalKind; tags: string[]
  /** Metres to the top. */
  height: number
  moves: Record<string, { label: string; loop: boolean; seconds: number; strike?: number | number[] }>
  /** What a rider has in the hand unless you say otherwise. */
  weapon?: string | null
  /** The places for weapons of a mech, and what it has there unless you say otherwise. */
  hardpoints?: { label: string; weapon: string }[]
}

/** Loads the people of one art folder. Then `make` gives somebody at once, `dealt` picks a crowd, and `restyle` and `setQuality` change everybody. */
export async function loadPeople({ THREE, GLTFLoader, renderer, art = './art/people/', style = 'regular', quality = 'medium', noir = null, unit = 1.2, weapons = {}, mainstreet }: PeopleOptions) {
  const folder = art.replace(/\/?$/, '/'), lib = makeLibrary({ THREE, more: { GLTFLoader }, art: folder, mainstreet: mainstreet?.({ THREE }) })
  /** How one of them is drawn: a cartoon stays a cartoon, and an outfit of another era has no such body. */
  const artOf = (who: Who, how = style) => who.look && people.looks[who.look]?.art ? 'mainstreet' : how === 'mainstreet' && who.look ? 'toon' : how
  const load = async () => { const all = await lib.People.load(renderer, folder, { lazyTextures: true }) /* the cloth and skin pictures come with the first outfit */; Object.assign(all.weapons, weapons); for (const h of Object.values<any>(all.holds)) h.attacks ??= [h.attack] /* an art folder from before 2.0.0-alpha.30 */; all.keep = keep
    // Whoever was made and not sent away yet, crews of guns included. `dispose` needs them.
    for (const way of ['person', 'model']) { const make = all[way].bind(all); all[way] = async (...ask: unknown[]) => { const p = await make(...ask); bodies.add(p); p.addEventListener('dispose', () => bodies.delete(p)); return p } }
    return all }
  if (!STYLES.includes(style)) throw Error('style is one of ' + STYLES.join(', '))
  const inks = (n = noir) => n && (n[0] === '#' ? { palette: 'custom', accent: n } : n)
  const mixed = (q: PeopleMix) => { const all = typeof q === 'string' ? { all: q } : { ...q }; for (const level of [all.all, ...Object.values(all)]) if (!Object.hasOwn(LEVEL, level ?? '')) throw Error('quality is one of ' + Object.keys(LEVEL).join(', ')); return all as { all: PeopleQuality; [group: string]: PeopleQuality } }
  let mix = mixed(quality)
  const levelOf = ({ quality: q }: Want): PeopleQuality => !q ? mix.all : Object.hasOwn(LEVEL, q) ? q as PeopleQuality : Object.hasOwn(mix, q) ? mix[q] : mix.all, detailed = (level: PeopleQuality) => level === 'high' || level === 'ultra'
  /** A weapon is kept out of its owner's body and the floor by turning the arm a little. How much takes a search of some milliseconds for each
   *  move, so it is done once for each shape, weapon and move, between frames. Until it is known a move goes without. */
  const arms = new Map<string, any[] | null>(), asked = new Map<string, { who: Who; names: Set<string> }>()
  let searching: Promise<void> | null = null
  const bodies = new Set<any>()
  const turned = (clip: any, arm: any[]) => new THREE.AnimationClip(clip.name, clip.duration, [...clip.tracks.filter((t: any) => !arm.some(a => a.name === t.name)), ...arm])
  function keep(p: any, clip: any, weapon: any, loop: boolean, name: string) {
    if (!p.shape) return lib.clear(p, clip, weapon, loop)
    const { key, who, now } = p.shape, id = `${key} ${name}`
    if (now) { const out = lib.clear(p, clip, weapon, loop); arms.set(id, out === clip ? null : out.tracks.filter((t: any) => !clip.tracks.includes(t))) }
    else if (!arms.has(id)) { if (!asked.has(key)) asked.set(key, { who, names: new Set() }); asked.get(key)!.names.add(name); searching ??= search().catch(() => {}).finally(() => { searching = null }) }
    const arm = arms.get(id)
    return arm ? turned(clip, arm) : clip
  }
  async function search() {
    const spare = () => new Promise<unknown>(go => typeof requestIdleCallback === 'function' ? requestIdleCallback(go, { timeout: 2000 }) : setTimeout(go, 60))
    for (const [key, { who, names }] of asked) {
      asked.delete(key)
      await spare(); if (over) return
      // Whoever cannot be made again keeps the moves as they are.
      const p = await bodyOf(who).catch(() => null); if (!p) continue
      p.shape = { key, who, now: true }
      try {
        for (const name of names) {
          await spare(); if (over) break
          if (!arms.has(`${key} ${name}`)) await p.fitted(name)
          const arm = arms.get(`${key} ${name}`)
          if (arm) for (const one of alive) one.mend(key, name, arm)
        }
      } finally { p.dispose() }
    }
  }
  let people = await load()
  let extras: Promise<void> | null = null, zoo: Promise<void> | null = null, queue: Promise<unknown> = Promise.resolve(), over = false
  const alive = new Set<{ who: Who; rebuild(): Promise<void>; redraw(): void; dispose(): void; mend(key: string, name: string, arm: any[]): void }>(), strides = new Map<string, Stride>()
  const roomy = new WeakMap<object, unknown>(), unshaded = { value: new THREE.Color(1, 1, 1) }
  const score = (key: string) => { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296 }
  const fits = (w: Want) => { const era = w.era && eraOf(w.era); return Object.keys(people.looks).filter(id => { const l = people.looks[id]; return (!era || l.era === era) && (w.role ? l.role === w.role : l.role !== 'monster' || era === 'monsters') && (!w.sex || l.sex === w.sex) }) }
  const readyMade = () => extras ??= people.plugin('library').then(() => undefined, (e: Error) => { extras = null; throw e })
  const beasts = () => zoo ??= people.plugin('beasts').then(() => undefined, (cause: Error) => { zoo = null; throw Error('There are no animals in the art folder. Name them for people-art', { cause }) })

  function wearable(names: string[] = []) {
    const lost = names.find(n => !people.gear[n]); if (lost) throw Error(`Nothing to wear is called ${lost}`)
    return names
  }

  function whoIs(want: Want | Who): Who {
    const { era, role, sex, ready, file, animal, weapon, wears, seed = 1, look, quality } = want, { build, tall, head, dye, toon } = want as Who, same = { ...era && { era }, ...role && { role }, ...sex && { sex }, ...weapon && { weapon }, ...wears?.length && { wears: [...wears] }, ...quality && { quality } }
    if (animal) {
      // The list of animals comes with the first of them. Until then nobody knows which one has hands, and `bodyOf` asks again.
      const known = people.models[animal], { loadout } = want
      if (wears?.length || known && !known.rider && !known.mech && (weapon || loadout)) throw Error(NO_HANDS)
      return { animal, seed, ...weapon !== undefined && { weapon }, ...loadout && { loadout: [...loadout] }, ...quality && { quality } }
    }
    if (ready) return { ready, seed, ...same }
    if (file) return { file, seed, ...same }
    // Somebody saved whose outfit is gone turns into somebody like them.
    const known = look && people.looks[look] ? look : undefined, from = known ? { look: known, vary: build === undefined } : { era: era && eraOf(era), role, sex }
    if (look && !known && !era && !role) throw Error(`Nobody is called ${look}`)
    const cartoon = known && people.looks[known].art
    if ((cartoon || era && eraOf(era) === 'mainstreet') && !mainstreet) throw Error('Main Street people come from a module of their own: loadPeople({ ..., mainstreet })')
    // The face of a Main Street cartoon only fits one of those.
    const c = people.choose({ ...from, seed, ...toon && (cartoon || typeof toon === 'string' || toon.face) && { toon } })
    return { ...same, look: c.look, seed, build: (known && build) || c.build, tall: (known && tall) || c.tall, head: known && head && people.looks[head] ? head : c.head, ...known && dye && { dye }, ...c.toon && { toon: c.toon } }
  }

  /** What one of the animals can do. For a rider that depends on the weapon, and here it is their own. */
  function movesOf(m: any): AnimalAbout['moves'] {
    if (!m.rider) return m.clips.list
    const { list } = lib.rides({ allClips: m.clips, kind: people.weapons[m.weapon]?.hold ?? 'none' })
    // A blow in the saddle takes whole strides.
    return Object.fromEntries(Object.entries<any>(list).map(([n, { gait, ...one }]) => [n, gait ? { ...one, seconds: Number((Math.ceil((one.seconds - 0.001) / list[gait].seconds) * list[gait].seconds).toFixed(2)) } : one]))
  }

  type Acts = Map<string, { arms: any; legs: any; long: number; from: string; since?: number }>
  const start = (p: any, clip: any) => { const a = p.mixer.clipAction(clip); a.setLoop(THREE.LoopRepeat).play(); a.setEffectiveWeight(0); return a }
  /** What an animal has of its own for a move. It gallops where people jog. */
  function beastly(p: any, name: string): string {
    const { list, as } = p.clips, real = name === 'jog' ? as.run ?? 'run' : list[name] ? name : as[name] ?? (name === 'talk' ? 'idle' : undefined) // a mech has nothing to say
    if (!real) throw Error(`${p.config.name} has no move called ${name}`)
    return real
  }
  /** The moves somebody needs with what is in their hand, each in two halves, so that the arms can do one thing and the legs another. */
  async function learn(p: any, weapon: string | null, more: readonly string[]): Promise<Acts> {
    const kind = weapon && !p.beast ? people.weapons[weapon].hold : 'none', acts: Acts = new Map(), above = new Set<string>(), half = (clip: any, low: boolean) => start(p, new THREE.AnimationClip(`${clip.name} ${low ? 'legs' : 'arms'}`, clip.duration, clip.tracks.filter((t: any) => above.has(t.name.split('.')[0]) !== low)))
    // Everything over the hips is the upper half. Ready-made people have bone names of their own, so the skeleton is asked and not the name.
    // Of an animal it is the neck and the head: up to where the front legs begin. Of a rider it is the rider, and of a mech all that turns on the legs.
    const waist = p.rider ? p.bones.chest : p.mech ? p.bones.turret : null
    let top = waist ?? (p.beast ? p.bones.head : p.bones.spine_01)
    if (p.beast && !waist) while (top.parent.children.filter((b: any) => b.isBone).length < 2) top = top.parent
    top.traverse((b: any) => above.add(b.name))
    await Promise.all([...movesFor(kind), ...more].map(async name => {
      const other = name.startsWith('other-'), plain = other ? name.slice(6) : name
      // Monsters have blows of their own. A folder from before they had, or one without that move, gives them a punch.
      const blow = plain === 'attack' && kind === 'none' && [p.habits.attack].flat().find((m?: string) => m && p.about(m))
      const real = p.beast ? beastly(p, name) : name === 'aim' ? AIMS[kind] : blow || people.suit(plain, kind, weapon), clip = await p.fitted(real), own = other ? mirrored(p, clip) : clip
      // A dog that is hit shakes itself, which takes four seconds. One turn of the head is enough for a flinch.
      acts.set(name, { arms: half(own, false), legs: half(own, true), long: clip.duration, from: other ? '' : real, ...name === 'hit' && real === 'shake-off' && { since: 0.85, long: 0.6 } })
    }))
    return acts
  }
  /** The same move with left and right changed over. Both halves of a body stand alike in its first pose, so only what a move adds to that pose is turned over. */
  function mirrored(p: any, clip: any) {
    const { at } = p.root.userData, names = Object.keys(at).filter(n => p.bones[n]), side = (n: string) => n.endsWith('_l') ? n.slice(0, -1) + 'r' : n.endsWith('_r') ? n.slice(0, -1) + 'l' : n
    const rest = new Map(names.map(n => { const q = new THREE.Quaternion(); at[n].decompose(new THREE.Vector3(), q, new THREE.Vector3()); return [n, q] as const })), N = Math.max(2, Math.ceil(clip.duration * 30)), times: number[] = [], known = new Map<any, string>(names.map(n => [p.bones[n], n])), out = new Map<string, number[]>(names.map(n => [n, []])), hips: number[] = []
    const base = new THREE.Quaternion(), world = new Map<string, any>(), act = p.mixer.clipAction(clip), hip = clip.tracks.find((t: any) => t.name === p.bones.pelvis.name + '.position')?.createInterpolant(new Float32Array(3))
    act.play(); act.setEffectiveWeight(1)
    for (let i = 0; i <= N; i++) {
      const t = i / N * clip.duration; times.push(t); act.time = Math.min(t, clip.duration * 0.9999); p.mixer.update(0); p.updateMatrixWorld(true); p.root.getWorldQuaternion(base).invert()
      for (const n of names) { const q = p.bones[n].getWorldQuaternion(new THREE.Quaternion()).premultiply(base).multiply(rest.get(n)!.clone().invert()); q.set(q.x, -q.y, -q.z, q.w); world.set(side(n), q.multiply(rest.get(side(n))!)) }
      for (const n of names) { let up = p.bones[n].parent; while (up && !known.has(up)) up = up.isBone ? up.parent : null; const q = world.get(n).clone(); if (up) q.premultiply(world.get(known.get(up)!).clone().invert()); out.get(n)!.push(...q.toArray()) }
      if (hip) { const [x, y, z] = hip.evaluate(t); hips.push(-x, y, z) }
    }
    act.stop(); p.mixer.uncacheAction(clip)
    return new THREE.AnimationClip('other ' + clip.name, clip.duration, [...[...out].map(([n, v]) => new THREE.QuaternionKeyframeTrack(p.bones[n].name + '.quaternion', times, v)), ...hip ? [new THREE.VectorKeyframeTrack(p.bones.pelvis.name + '.position', times, hips)] : []])
  }

  /** Somebody of the library itself, before they have learned to move by numbers. */
  async function bodyOf(who: Who, how = style, print = noir) {
    if (who.animal) {
      await beasts(); if (!people.models[who.animal]?.beast) throw Error(`No animal is called ${who.animal}`)
      const { rider, mech, weapon: own } = people.models[who.animal], holds = [who.weapon === undefined ? own : who.weapon, ...who.loadout ?? []].filter(Boolean) as string[]
      if (!rider && !mech && (who.weapon || who.loadout)) throw Error(NO_HANDS)
      if (holds.some(n => !people.weapons[n])) await readyMade()
      const lost = holds.find(n => !people.weapons[n]); if (lost) throw Error(`No weapon is called ${lost}`)
      return people.model(who.animal, { quality: LEVEL[levelOf(who)], art: how, ...who.weapon !== undefined && { weapon: who.weapon }, ...who.loadout && { loadout: who.loadout }, ...print && { noir: inks(print) } })
    }
    // The ready-made people and the second half of the weapons come in one list, which most games never need.
    if (who.ready || who.wears || who.weapon && !people.weapons[who.weapon]) await readyMade()
    if (who.ready && (!people.models[who.ready] || people.models[who.ready].beast)) throw Error(`Nobody ready-made is called ${who.ready}`)
    const weapon = who.weapon ?? null, gear = wearable(who.wears), more = { weapon, gear, ...print && { noir: inks(print) } }
    if (weapon && !people.weapons[weapon]) throw Error(`No weapon is called ${weapon}`)
    const p = await (who.ready || who.file
      ? people.model(who.ready ?? who.file, { quality: LEVEL[levelOf(who)], art: how, ...more })
      : people.person({ look: who.look, seed: who.seed, build: who.build, tall: who.tall, head: who.head, dye: who.dye, ...who.toon && { toon: who.toon }, ...more, quality: LEVEL[levelOf(who)], art: artOf(who, how) }))
    if ((who.ready || who.file) && (how !== 'regular' || print)) await lib.drawn(p)
    return p
  }
  async function build(who: Who, more: readonly string[]) {
    const p = await bodyOf(who), weapon = who.weapon ?? null; p.shape = shapeOf(who)
    const acts = await learn(p, weapon, more).catch(e => { p.dispose(); throw e })
    // Every body has legs of its own length, so how far one round of steps goes is measured once for each.
    const key = legsOf(who)
    if (!strides.has(key)) strides.set(key, { walk: strideOf(p, acts.get('walk')!), jog: strideOf(p, acts.get('jog')!) })
    return { p, acts, stride: strides.get(key)! }
  }
  const legsOf = (who: Who) => `${who.animal ?? who.ready ?? who.file ?? who.look} ${who.tall ?? 1} ${who.weapon ? people.weapons[who.weapon].hold : ''}`
  /** What decides how a weapon goes past somebody: not their colours or their seed. */
  const shapeOf = (who: Who) => ({ who: { ...who }, key: JSON.stringify([who.animal ?? who.ready ?? who.file ?? who.look, who.build, who.tall, who.head, who.weapon]) })
  /** Metres a foot goes back under the body in one round of a move, taken while it is on the ground. */
  function strideOf(p: any, { legs: act, long, from }: { legs: any; long: number; from: string }) {
    const N = 64, feet = p.beast ? Object.keys(p.bones).filter(n => /^(front|back)_(leg|toes)_tip_[lr]$/.test(n)).map(n => p.bones[n]) : ['l', 'r'].map(n => p.bones['ball_' + n] ?? p.bones['foot_' + n]), at = Array.from({ length: N + 1 }, (_, i) => {
      act.setEffectiveWeight(1); act.time = Math.min(i / N, 0.9999) * long; p.mixer.update(0); p.updateMatrixWorld(true)
      return feet.map(f => p.worldToLocal(f.getWorldPosition(new THREE.Vector3())))
    })
    // Hoofs, claws and the feet of a mech have other names. Their moves say how fast they go.
    if (!feet.length) return Math.max(0.3, (p.clips.list[from].speed ?? 1) * long)
    const low = feet.map((_, s) => Math.min(...at.map(f => f[s].y))), speeds: number[] = []
    act.setEffectiveWeight(0)
    for (let i = 1; i <= N; i++) for (const s of feet.keys()) if (at[i][s].y < low[s] + 0.025 && at[i - 1][s].y < low[s] + 0.025) speeds.push(at[i - 1][s].z - at[i][s].z)
    // Paws brush the ground on their way forward too. So for an animal it is also how far each one goes back, for the part of the round that takes.
    const back = p.beast ? feet.reduce((sum, _, s) => { const z = at.map(f => f[s].z), going = z.filter((v, i) => i && v < z[i - 1]).length; return sum + (Math.max(...z) - Math.min(...z)) / Math.max(1, going) * N / feet.length }, 0) : 0
    return Math.max(0.3, back, speeds.sort((a, b) => a - b)[speeds.length >> 1] * N || 0)
  }

  /** Somebody, at once. They show when their files are there: `ready` tells when, or what is missing.
   *  `moves` are the names `move({ act })` may use. `headless` is for a view through their own eyes, and `'legs'` leaves only those, for a kick. */
  function make(want: Want | Who, { moves = [], headless = false }: { moves?: readonly string[]; headless?: boolean | 'legs' } = {}): LivePerson {
    const who = whoIs(want), known = new Set([...BASIC, ...moves])
    const root = new THREE.Group(), inner = new THREE.Group(), shade = { value: new THREE.Color(1, 1, 1) }
    inner.scale.setScalar(1 / unit); root.add(inner)
    let body: Awaited<ReturnType<typeof build>> | null = null, gone = false, last: LiveMove = { time: 0 }, tinted = false, held: any = null, worn: any = null, round: any = null
    const share = new Map<string, [number, number]>(), bent: [any, any][] = [], shared = new Map<any, any>(), turn = new THREE.Quaternion(), up = new THREE.Quaternion(), own = new THREE.Quaternion(), axis = new THREE.Vector3()

    /** Everybody shares one paint. Whoever is tinted gets a copy with a colour of its own on top. There is room for that colour in the
     *  shared paint too, so both are one shader. Otherwise the first tint of each skin builds one, which stops the game for a moment. */
    function room() {
      body?.p.root.traverse((m: any) => {
        const paint = m.isSkinnedMesh && !Array.isArray(m.material) ? m.material : null
        if (!paint || roomy.get(paint) === paint.onBeforeCompile) return
        const before = paint.onBeforeCompile, key = Object.hasOwn(paint, 'customProgramCacheKey') ? paint.customProgramCacheKey : (text => () => text)(paint.customProgramCacheKey())
        paint.onBeforeCompile = (s: any, r: any) => {
          before.call(paint, s, r); s.uniforms.shadeOfOne = unshaded
          // A drawn paint is made from a plain one, which may have the room already. The colour comes last, after what the drawing does to the light.
          const lines = s.fragmentShader.replace('uniform vec3 shadeOfOne;\n', '').replace('outgoingLight *= shadeOfOne;\n', '')
          s.fragmentShader = lines.replace('void main() {', 'uniform vec3 shadeOfOne;\nvoid main() {').replace('#include <opaque_fragment>', 'outgoingLight *= shadeOfOne;\n#include <opaque_fragment>')
        }
        paint.customProgramCacheKey = () => key.call(paint) + ' shade'
        roomy.set(paint, paint.onBeforeCompile)
      })
    }
    function paint(on: boolean) {
      if (!body) return
      if (!on) { for (const [m, was] of shared) { m.material.dispose(); m.material = was } shared.clear(); return }
      body.p.root.traverse((m: any) => {
        if (!m.isSkinnedMesh || shared.has(m) || Array.isArray(m.material)) return
        const was = m.material, copy = was.clone()
        copy.defines = was.defines // three.js leaves these out, and the cloth does not draw without them
        copy.onBeforeCompile = (s: any, r: any) => { was.onBeforeCompile(s, r); s.uniforms.shadeOfOne = shade }
        copy.customProgramCacheKey = () => was.customProgramCacheKey()
        shared.set(m, was); m.material = copy
      })
    }
    /** Turns a bone about an axis of the body, on top of the move. */
    const bend = (bone: any, x: number, y: number, angle: number) => swivel(bone, new THREE.Quaternion().setFromAxisAngle(axis.set(x, y, 0), angle))
    function swivel(bone: any, by: any) {
      if (!bone) return
      bent.push([bone, bone.quaternion.clone()])
      bone.parent.updateWorldMatrix(true, false); bone.parent.getWorldQuaternion(up); inner.getWorldQuaternion(own); up.premultiply(own.invert())
      turn.copy(by).premultiply(own.copy(up).invert()).multiply(up); bone.quaternion.premultiply(turn)
    }
    /** The way the gun points, seen from the body, and the end of its barrel. */
    const floor = proneOf({ THREE, inner, unit, swivel }), point = new THREE.Vector3(), way = new THREE.Vector3(), aimed = new THREE.Vector3(), none = new THREE.Quaternion()
    function barrel(gun = body?.p.held) {
      const w = gun && people.weapons[body!.p.config.weapon]
      if (!gun) return null
      const [gx, gy] = w.grip ?? [0, 0], fires = /pistol|long/.test(w.hold)
      if (w.string) return gun.userData.end ??= new THREE.Vector3(gx, gy, 0), gun // an arrow leaves where the bow is held
      if (!gun.userData.end) { let x = 0, y = 0, z = 0, n = 0; const v = new THREE.Vector3(), all: any[] = [], back = gun.matrixWorld.clone().invert(); gun.traverse((o: any) => { if (o.isMesh && o.name !== 'ink') for (let i = 0; i < o.geometry.attributes.position.count; i++) { all.push(v.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(o.matrixWorld).applyMatrix4(back).clone()); x = Math.min(x, v.x) } }); if (fires) { for (const a of all) if (a.x < x + 0.012) { y += a.y; z += a.z; n++ } gun.userData.end = new THREE.Vector3(x, y / n, z / n) } else gun.userData.end = all.reduce((far, a) => Math.hypot(a.x - gx, a.y - gy) > Math.hypot(far.x - gx, far.y - gy) ? a : far, new THREE.Vector3(gx, gy, 0)) }
      return gun
    }
    function move(m: LiveMove) {
      if (m.act && !known.has(m.act)) throw Error(`Ask for the move ${m.act} in make(who, { moves: [...] })`)
      const gap = num(m.time) - num(last.time), before = last.act
      last = m
      if (!body) return
      const { p, acts, stride } = body
      if ((p.rider || p.mech) && !m.act && !m.down && num(m.swing, -1) >= 0 && num(m.swing, -1) < 1) m = { ...m, act: 'attack', at: m.swing, upper: m.upper ?? !/rear|bash/.test(acts.get('attack')!.from) }
      for (const [bone, q] of bent.splice(0).reverse()) bone.quaternion.copy(q)
      const walked = num(m.walked) * unit / Math.max(0.01, root.scale.x), aim = acts.has('aim') ? clamp(num(m.aim)) : 0, prone = p.beast ? 0 : clamp(num(m.prone))
      const mix = mixOf({ ...m, ...prone && { pace: num(m.pace) * (1 - prone) }, walked, aim }, stride, { idle: acts.get('idle')!.long, talk: acts.get('talk')!.long }), 
        // From the saddle to the ground and back there is no way in between: it would go through the horse.
        quick = gap > 0 && gap < 0.25 && !(p.rider && (m.act === 'mount' && before !== 'mount' || before === 'dismount' && m.act !== 'dismount')) ? 1 - Math.exp(-gap * 26) : 1
      // One move runs into the next over a few frames. A jump in time shows the moment as it is.
      for (const [name, { arms, legs, long, since = 0 }] of acts) {
        const x = mix.find(o => o.name === name), was = share.get(name) ?? [0, 0], now: [number, number] = [was[0] + ((x?.weight ?? 0) - was[0]) * quick, was[1] + ((x?.legs ?? 0) - was[1]) * quick]
        share.set(name, now)
        for (const [i, act] of [arms, legs].entries()) { act.enabled = true; act.setEffectiveWeight(now[i] < 0.002 ? 0 : now[i]); if (x) act.time = since + Math.min(x.at, 0.9999) * long }
      }
      p.mixer.update(0)
      // The string of a bow follows the hand, and the arrow lies on it, as long as the move says so.
      if (p.held?.userData.bow) { const name = m.act ?? (num(m.swing, -1) >= 0 ? 'attack' : ''), shot = acts.get(name); p.move = shot?.from ?? 'idle'; p.upper = shot ? { move: shot.from, time: clamp(num(m.act ? m.at : m.swing)) * shot.long } : null }
      p.strings()
      settle(m)
      const gunner = !m.down && p.held && /pistol|long/.test(people.weapons[p.config.weapon].hold), lean = prone ? floor.lie(p.bones, prone, aim > 0.5 && gunner, walked, num(m.pace), clamp(num(m.shins))) : 0
      const glance = num(m.glance)
      // The back turns until the barrel is on the mark.
      if (aim && gunner) {
        inner.updateWorldMatrix(true, true)
        const gun = barrel()
        if (gun) {
          inner.getWorldQuaternion(own).invert(); way.set(-1, 0, 0).transformDirection(gun.matrixWorld).applyQuaternion(own)
          const a = Math.max(num(m.up), prone * 1.5 - 1.6) + lean, full = new THREE.Quaternion().setFromUnitVectors(way, aimed.set(0, Math.sin(a), Math.cos(a))), much = 2 * Math.acos(Math.min(1, Math.abs(full.w)))
          swivel(p.bones.spine_02, none.identity().slerp(full, aim * Math.min(1, 1.2 / Math.max(0.01, much))))
        }
      }
      if (prone) floor.settle(p.bones, prone)
      if (glance) bend(p.bones.head, 0, 1, glance)
      if (p.worn.length) { p.move = num(m.pace) > 0.05 ? 'walk' : 'idle'; p.stir(clamp(gap, 0, 0.25)) } // wheels turn, propellers spin
    }
    const hip = new THREE.Vector3(), knee = new THREE.Vector3(), foot = new THREE.Vector3(), goal = new THREE.Vector3(), line = new THREE.Vector3(), pole = new THREE.Vector3(), flat = new THREE.Quaternion()
    /** Brings the hips down onto a seat or towards the ground, and bends each leg so that its foot stands where it should. */
    function settle(m: LiveMove) {
      const { bones } = body!.p, seat = m.sit, deep = clamp(num(m.duck)), low = seat === undefined ? Math.max(clamp(num(m.kneel)), deep) : 0
      inner.position.y = inner.position.z = inner.rotation.x = 0
      if (seat === undefined && !low || !bones.thigh_l || !bones.calf_l || !bones.foot_l || !bones.thigh_r || !bones.calf_r || !bones.foot_r) return
      inner.updateWorldMatrix(true, true)
      // Metres from the floor under the body, x to its left and z ahead.
      const at = (bone: any, to: any) => inner.worldToLocal(to.setFromMatrixPosition(bone.matrixWorld)), size = num(root.scale.y, 1)
      const drop = seat === undefined ? (low * 0.46 + deep * 0.22) * at(bones.thigh_l, hip).y / 0.92 : Math.max(0, at(bones.thigh_l, hip).y - seat / size - 0.09)
      for (const side of ['l', 'r']) {
        const thigh = bones['thigh_' + side], calf = bones['calf_' + side], ankle = bones['foot_' + side]
        at(thigh, hip); at(calf, knee); at(ankle, foot)
        inner.getWorldQuaternion(own).invert(); ankle.getWorldQuaternion(flat).premultiply(own)
        const upper = hip.distanceTo(knee), lower = knee.distanceTo(foot)
        // The body has come down by `drop`, so the floor is that much higher.
        if (seat === undefined) goal.copy(foot); else goal.set(hip.x * 1.7, foot.y, hip.z + upper * 0.95)
        goal.y += drop
        line.subVectors(goal, hip)
        const far = Math.min(line.length(), (upper + lower) * 0.995), along = (upper * upper - lower * lower + far * far) / (2 * far), out = Math.sqrt(Math.max(0, upper * upper - along * along))
        line.normalize(); goal.copy(hip).addScaledVector(line, far)
        pole.set(side === 'l' ? deep * 0.5 : deep * -0.5, seat === undefined ? deep * 0.6 : 0.6, 1); pole.addScaledVector(line, -pole.dot(line)).normalize()
        const bent2 = pole.multiplyScalar(out).addScaledVector(line, along).add(hip).clone()
        swivel(thigh, none.setFromUnitVectors(knee.sub(hip).normalize(), way.subVectors(bent2, hip).normalize()))
        thigh.updateWorldMatrix(false, true); at(calf, knee); at(ankle, foot)
        swivel(calf, none.setFromUnitVectors(foot.sub(knee).normalize(), way.subVectors(goal, knee).normalize()))
        calf.updateWorldMatrix(false, true)
        // The sole stays flat.
        inner.getWorldQuaternion(own).invert(); ankle.getWorldQuaternion(up).premultiply(own)
        const back = flat.clone().multiply(up.clone().invert()); swivel(ankle, back)
      }
      inner.position.y = -drop / unit
      if (!deep) return
      bend(bones.spine_01, 1, 0, deep * 0.55); bend(bones.head, 1, 0, deep * -0.3)
      // Arms that hang down would go through the floor.
      inner.updateWorldMatrix(true, true)
      for (const s of ['l', 'r']) if (bones['hand_' + s] && at(bones['lowerarm_' + s], knee).y - at(bones['hand_' + s], hip).y > 0.12) { bend(bones['upperarm_' + s], 1, 0, deep * -0.35); bend(bones['lowerarm_' + s], 1, 0, deep * -1.5) }
    }
    function attach() {
      if (!body) return
      const { bones } = body.p
      if (held) { bones.grip_r.add(held); held.position.set(0, 0, 0); held.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)); held.scale.setScalar(unit) }
      if (worn) { inner.updateWorldMatrix(true, true); bones.head.add(worn); worn.position.set(0, 0, 0); worn.scale.setScalar(unit); bones.head.getWorldQuaternion(up); worn.quaternion.copy(up.invert()).multiply(inner.getWorldQuaternion(own)) }
      if (round) fit(body.p)
    }
    /** Measures the head of this very person, hair, hood and all, a little over the eyes. */
    function fit(p: any) {
      const { at } = p.root.userData, pts: number[][] = [], skins: any[] = []
      p.root.traverse((m: any) => { if (m.isSkinnedMesh) skins.push(m) })
      for (const m of skins) { const { position: P, skinIndex: I, skinWeight: W } = m.geometry.attributes, head = m.skeleton.bones.indexOf(p.bones.head)
        for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (I.getComponent(i, k) === head) w += W.getComponent(i, k); if (w > 0.6) pts.push([P.getX(i), P.getY(i), P.getZ(i)]) } }
      if (!pts.length || !at?.head) return
      const top = Math.max(...pts.map(q => q[1])), eyes = p.root.userData.eyes?.l?.[1] ?? top - 0.13, brow = Math.min(top - 0.03, eyes + 0.055)
      // A simple head has few points at that height. The band grows until it goes all the way round.
      let wide = 0, front = 0, back = 0
      for (let band = 0.02; band < 0.1; band += 0.01) {
        const ring = pts.filter(q => Math.abs(q[1] - brow) < band)
        wide = Math.max(0.01, ...ring.map(q => Math.abs(q[0]))); front = Math.max(-1, ...ring.map(q => q[2])); back = Math.min(1, ...ring.map(q => q[2]))
        if (front - back > wide * 1.8) break
      }
      const box = new THREE.Group(); box.matrixAutoUpdate = false; box.add(round)
      box.matrix.copy(at.head).invert().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, brow, (front + back) / 2), new THREE.Quaternion(), new THREE.Vector3(wide * 1.03, (wide + (front - back) / 2) / 2, (front - back) / 2 * 1.03)))
      p.bones.head.add(box)
    }
    async function arrive() {
      if (gone || over) return
      const knew = new Set(arms.keys()), next = await build(who, moves).catch(e => { if (gone || over) return null; throw e })
      if (!next || gone || over) return next?.p.dispose()
      if (body) { paint(false); held?.removeFromParent(); worn?.removeFromParent(); round?.removeFromParent(); body.p.dispose() }
      bent.length = 0; share.clear(); body = next; room(); if (tinted) paint(true)
      if (headless) for (const n of headless === 'legs' ? ['spine_01'] : ['neck_01', 'head']) next.p.bones[n]?.scale.setScalar(0.001)
      move({ ...last }); inner.add(next.p); attach()
      // What the search found while they were on the way came too early for `mend`.
      for (const { from } of [...next.acts.values()]) { const { key } = next.p.shape, id = `${key} ${from}`, arm = arms.get(id); if (arm && !knew.has(id)) me.mend(key, from, arm) }
    }
    // One at a time, with a breath between, so a street that fills up does not hold a frame.
    const inTurn = () => { const turnOf = queue.then(arrive); queue = turnOf.then(() => {}, () => {}).then(() => new Promise(done => setTimeout(done))); return turnOf }
    const me = {
      get who() { return who }, rebuild: inTurn,
      redraw() { if (!body) return; paint(false); body.p.config.noir = inks(); body.p.art(artOf(who)); room(); if (tinted) paint(true) },
      mend(key: string, name: string, arm: any[]) {
        if (body?.p.shape.key !== key) return
        for (const act of body.acts.values()) if (act.from === name) { const old = act.arms; old.stop(); act.arms = start(body.p, turned(old.getClip(), arm)); body.p.mixer.uncacheAction(old.getClip()) }
        move({ ...last })
      },
      dispose() { if (gone) return; gone = true; alive.delete(me); root.removeFromParent(); held?.removeFromParent(); worn?.removeFromParent(); round?.removeFromParent(); if (body) { paint(false); body.p.dispose(); body = null } },
    }
    alive.add(me)
    const ready = inTurn(), handless = (thing: unknown) => { if (who.animal && thing) throw Error(NO_HANDS) }; ready.catch(() => {})
    return {
      who, root, ready, move, dispose: me.dispose,
      async arm(weapon, hardpoint = 0) {
        if (who.animal) await beasts()
        const { rider, mech, weapon: first } = who.animal ? people.models[who.animal] ?? {} : {} as any
        if (who.animal && !rider && !mech) return handless(weapon)
        if (weapon && !people.weapons[weapon]) await readyMade()
        if (weapon && !people.weapons[weapon]) throw Error(`No weapon is called ${weapon}`)
        if (mech) {
          const all: (string | null)[] = who.loadout ? [...who.loadout] : mech.slots.map((s: any, i: number) => i || who.weapon === undefined ? s.weapon : who.weapon)
          if (!(hardpoint in all)) throw Error(`${who.animal} has ${all.length} hardpoints, counted from 0`)
          if (weapon && !people.weapons[weapon].mech) throw Error(`${weapon} does not fit a mech. See modules()`)
          all[hardpoint] = weapon; who.loadout = all; delete who.weapon
        } else who.weapon = weapon
        const name = mech ? who.loadout : weapon
        const arming = queue.then(async () => { if (gone || !body || (mech ? who.loadout : who.weapon) !== name) return; const { p } = body; paint(false); await (mech ? p.setLoadout(name) : p.hold(name)); p.shape = shapeOf(who); const next = await learn(p, who.weapon ?? null, moves); if (gone) return; for (const { arms, legs } of body.acts.values()) { arms.stop(); legs.stop() } body.acts = next; share.clear(); if (tinted) paint(true); move({ ...last }) })
        queue = arming.catch(() => {}); await arming
      },
      async dress(wears) {
        if (who.animal) return handless(wears.length)
        await readyMade(); who.wears = wearable(wears)
        const dressing = queue.then(async () => {
          if (gone || !body || who.wears !== wears) return
          const { p } = body, on = new Set<string>(p.worn.map((h: any) => h.userData.gear))
          paint(false)
          for (const n of on) if (!wears.includes(n)) await p.wear(n, false)
          for (const n of wears) if (!on.has(n)) await p.wear(n)
          if (!gone) { room(); if (tinted) paint(true) }
        })
        queue = dressing.catch(() => {}); await dressing
      },
      muzzle(hardpoint = 0) {
        inner.updateWorldMatrix(true, true)
        if (body?.p.mech) { const thing = body.p.modules[hardpoint], w = thing && people.weapons[body.p.config.loadout[hardpoint]]; return thing ? new THREE.Vector3(...(w.tip ??= lib.tip(thing, w))).applyMatrix4(thing.matrixWorld) : null }
        if (body?.p.mouth && !(body.p.rider && body.p.held)) return body.p.mouth.getWorldPosition(new THREE.Vector3()); const gun = barrel(); return gun ? point.copy(gun.userData.end).applyMatrix4(gun.matrixWorld).clone() : null
      },
      crown(thing) { handless(thing); round?.removeFromParent(); round = thing; if (body && round) fit(body.p) },
      hold(thing) { handless(thing); held?.removeFromParent(); held = thing; attach() }, wear(thing) { handless(thing); worn?.removeFromParent(); worn = thing; attach() },
      tint(r, g, b) { shade.value.setRGB(r, g, b); if (!tinted && (r !== 1 || g !== 1 || b !== 1)) { tinted = true; paint(true) } },
    }
  }

  /** Different people for a street or a shop. An outfit comes back only when the others are used, and then in other colours. */
  function dealt({ count, repeats = 2, ...want }: CrowdWant): Who[] {
    const seed = want.seed ?? 1, all = want.look ? [want.look] : fits(want).sort((a, b) => score(`${seed} ${b}`) - score(`${seed} ${a}`))
    if (!all.length) throw Error(`Nobody fits ${JSON.stringify(want)}`)
    const kinds = Math.min(all.length, Math.max(1, Math.ceil(count / Math.max(1, repeats))))
    return Array.from({ length: Math.max(0, count) }, (_, i) => {
      const round = Math.floor(i / kinds), look = all[i % kinds], who = whoIs({ ...want, look, seed: seed * 1000 + i })
      // Uniforms keep their colours, or nobody knows them.
      return round && !/police|soldier/.test(people.looks[look].role) ? { ...who, dye: [((round * 0.37 + score(`${seed} ${i} dye`) * 0.2) % 1), 0.8 + score(`${seed} ${i} light`) * 0.5] } : who
    })
  }
  return {
    eras: () => [...new Set(Object.values<any>(people.looks).map(l => l.era))] as string[],
    roles: (era?: string) => [...new Set(fits({ era }).map(id => people.looks[id].role))] as string[],
    looks: (want: Want = {}) => fits(want),
    async weapons() { await readyMade(); return Object.keys(people.weapons).filter(n => !people.weapons[n].mech) },
    /** The weapons for the hardpoints of a mech. They fit every mech, and nobody's hands. */
    async modules() { await beasts(); return Object.keys(people.weapons).filter(n => people.weapons[n].mech) },
    /** The ready-made people, or those with one tag: `civilian`, `soldier`, `monsters`, `werewolf`, `wasteland` and so on. */
    async readyMade(tag?: string) { await readyMade(); return Object.keys(people.models).filter(id => !people.models[id].beast && (!tag || people.models[id].tags?.includes(tag))) },
    /** The animals, riders and mechs in the art folder, and the moves each has of its own: name them in `make`. A blow lands `strike` seconds into its move, so `at` is `strike / seconds` then. */
    async animals() {
      await beasts()
      const all = Object.entries<any>(people.models).filter(([, m]) => m.beast)
      if (all.some(([, m]) => m.rider && m.weapon && !people.weapons[m.weapon])) await readyMade()
      return Object.fromEntries(all.map(([id, m]) => [id, {
        name: m.name, kind: m.rider ? 'rider' : KINDS[m.beast] ?? 'animal', tags: m.tags, height: m.height, moves: movesOf(m),
        ...m.rider && { weapon: m.weapon ?? null }, ...m.mech && { hardpoints: m.mech.slots.map((s: any) => ({ label: s.label, weapon: s.weapon })) },
      }])) as Record<string, AnimalAbout>
    },
    /** The hats and extras anybody can wear, with the place each goes to. */
    async wears() { await readyMade(); return Object.fromEntries(Object.entries<any>(people.gear).map(([id, g]) => [id, { name: g.name, on: g.on }])) as Record<string, { name: string; on: string }> },
    /** The moves that suit a weapon, best first. Or how an outfit, somebody ready-made or an animal strikes without one. `swing` makes the first. Name the others in `make`, and in `people-art`. */
    async attacks(name: string | null = null) {
      if (name && !people.weapons[name] && !people.looks[name]) await readyMade()
      if (!name || people.weapons[name]) return [...people.attacks(name)] as string[]
      if (!people.looks[name] && !people.models[name]) await beasts().catch(() => {})
      const who = people.looks[name] ?? people.models[name]
      if (!who) throw Error(`No weapon is called ${name}, and nobody either`)
      if (who.beast) return Object.entries(movesOf(who)).flatMap(([m, { strike }]) => strike === undefined ? [] : [m])
      return [...new Set([who.moves?.attack ?? []].flat().filter((m: string) => people.moves[m] || who.clips?.list[m]).concat(people.attacks(null)))] as string[]
    },
    /** Random fighters: a body, a hat, an extra and an odd weapon each. No part comes back before its list is used up. The same seed deals the same ones. */
    async fighters({ count, seed = 1, ...lists }: FighterWant): Promise<Who[]> {
      await readyMade()
      const gear = Object.keys(people.gear), hat = lists.hats ?? gear.filter(n => people.gear[n].on === 'head'), addon = lists.extras ?? gear.filter(n => people.gear[n].on !== 'head')
      const body = lists.bodies ?? Object.keys(people.models).filter(n => !people.models[n].beast), weapon = lists.weapons ?? Object.keys(people.weapons).filter(n => people.weapons[n].tags?.includes('odd'))
      if (!body.length) throw Error('There is no body to deal. Copy ready-made people with people-art')
      people.kits.mix = { body, hat, addon, weapon }
      const none = Object.fromEntries(Object.entries({ hat, addon, weapon }).filter(([, l]) => !l.length).map(([k]) => [k, null]))
      return Array.from({ length: count }, (_, n) => { const { model, look, gear: wears, weapon, seed: own } = people.kit('mix', { seed, n, ...none }); return whoIs({ ...model ? { ready: model } : { look }, wears, weapon, seed: own * 1000 + n }) })
    },
    whoIs, dealt, make,
    /** Gets a whole cast ready behind a loading screen: files, pictures and moves. `make` is quick for them afterwards.
     *  `make` brings people in one by one, so that a street stays smooth. This takes six at a time, which is more than twice as fast. */
    async prepare(cast: { who: Want | Who; moves?: readonly string[] }[]) {
      const left = [...cast]
      await Promise.all(Array.from({ length: 6 }, async () => { for (let next; !over && (next = left.shift());) await build(whoIs(next.who), next.moves ?? []).then(b => b.p.dispose(), e => { if (!over) throw e }) }))
    },
    /** Everybody with this one look, drawn together, for a battle or a big crowd. They look alike and take their poses from a list, so use `make` for whoever
     *  comes close. An army keeps the style and the level it was made with. */
    async army(want: Want | Who, how: ArmyOptions = {}): Promise<Army> {
      const who = whoIs(want), person = make(who, { moves: how.moves })
      try { await person.ready; if (over) throw Error('The people are gone: dispose was called'); const { walk, jog } = strides.get(legsOf(who))!; return makeArmy(THREE, person, { walk: walk / unit, jog: jog / unit }, how) } finally { person.dispose() }
    },
    /** For the crews of guns in `vehicles-view`: the library's own people, with the ready-made ones there. */
    async gunners() { await readyMade(); return people },
    /** For `sprite-maker`: somebody of the library itself, and what it draws with. */
    async figure(want: Want | Who, how: PeopleStyle = style, print = noir) { if (!STYLES.includes(how)) throw Error('style is one of ' + STYLES.join(', ')); return bodyOf(whoIs(want), how, print) },
    kit: { THREE, renderer, library: lib },
    /** Draws everybody in another style. `print` is noir over it, null for none, and stays as it was when you leave it out. */
    restyle(next: PeopleStyle, print = noir) { if (!STYLES.includes(next)) throw Error('style is one of ' + STYLES.join(', ')); style = next; noir = print; for (const p of alive) p.redraw() },
    /** One level for everybody, or a mix. Only those who change are made again. */
    async setQuality(next: PeopleMix) {
      const was = new Map([...alive].map(p => [p, levelOf(p.who)])); mix = mixed(next)
      await Promise.all([...alive].filter(p => levelOf(p.who) !== was.get(p)).map(p => p.rebuild()))
      // The full pictures go when nobody is left who shows them.
      if (people.richly && ![...alive].some(p => detailed(levelOf(p.who)))) { const rich = people.richly; people.rich = people.richly = null; clean(rich, takeFull(people)) }
    },

    /** Everybody goes, and every shape and picture with them. It waits for whoever is on their way, and sends the crews of guns away too. */
    async dispose() {
      over = true; for (const p of [...alive]) p.dispose()
      // The library refuses while somebody is being made, and while anybody is left.
      while (people._building) await new Promise(done => setTimeout(done, 20))
      for (const p of [...bodies]) p.dispose()
      await people.dispose()
    },
  }
}
/** The skins in full size, taken out of the library. */
const takeFull = ({ skins }: any) => [...skins.keys()].filter((k: string) => k.endsWith(' full')).map(k => { const skin = skins.get(k); skins.delete(k); return skin })
/** Gives back pictures: those everybody shares, and the skins. */
function clean(shared: any, skins: Iterable<any>) {
  shared.weave?.dispose(); shared.bits?.dispose(); shared.stubble?.dispose()
  // Pictures come as files. A cartoon's is drawn on the spot.
  for (const s of skins) Promise.resolve(s).then((m: any) => { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose() }, () => {})
}
export type People = Awaited<ReturnType<typeof loadPeople>>

/** Draws somebody on a canvas of your own, for a pack or a shop screen, with the renderer the game has already. Make a person for it
 *  alone, since a person can stand in one place only. Draw the game again afterwards, because this uses the same picture for a moment. */
export function portrait({ THREE, renderer, canvas, back = '#241a12', tall = 1.9, wide = 1.15, unit = 1.2 }: { THREE: any; renderer: any; canvas: HTMLCanvasElement; back?: string; /** Metres that fit in the picture, up and across. */ tall?: number; wide?: number; unit?: number }) {
  const known = new WeakMap<object, boolean>()
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60), stand = new THREE.Group(), key = new THREE.DirectionalLight('#fff3dd', 2.6), pen = canvas.getContext('2d')!, was = new THREE.Vector2(), color = new THREE.Color()
  key.position.set(2, 3, 4); scene.add(new THREE.HemisphereLight('#ffffff', '#8b7a66', 1.7), key, stand); scene.background = new THREE.Color(back)
  let own = false
  /** As sharp as it is shown, at most twice, also after the phone was turned. A canvas without a size in the style sheet would grow with every step, so that one keeps its own. */
  const fit = () => {
    const k = Math.min(devicePixelRatio, 2), wide = canvas.clientWidth, w = Math.round(wide * k), h = Math.round(canvas.clientHeight * k), { width, height } = canvas
    if (own || !w || !h || width === w && height === h) return
    canvas.width = w; canvas.height = h
    if (canvas.clientWidth !== wide) { own = true; canvas.width = width; canvas.height = height }
  }
  return {
    stand,
    /** `turn` is how far they have been turned, in radians. Call `person.move` first. */
    draw(person: { root: any; ready?: Promise<void> }, turn = 0) {
      if (person.root.parent !== stand) { stand.clear(); stand.add(person.root); person.root.position.set(0, 0, 0); person.root.rotation.set(0, 0, 0) }
      // The first picture of somebody takes the graphics chip a while. It gets ready beside the page, and until then the canvas stays as it is.
      if (!known.has(person)) {
        known.set(person, false)
        const done = () => { known.set(person, true) }
        Promise.resolve(person.ready).then(() => person.root.parent === stand ? renderer.compileAsync(scene, camera) : null).then(done, done)
      }
      if (!known.get(person)) return
      fit()
      const { width, height } = canvas, high = Math.max(tall, wide * height / width) / unit, buffer = renderer.getDrawingBufferSize(was), k = Math.min(1, buffer.x / width, buffer.y / height), w = Math.floor(width * k), h = Math.floor(height * k)
      if (!w || !h) return
      stand.rotation.y = turn
      camera.aspect = width / height; camera.position.set(0, high * 0.52, high / 2 / Math.tan(camera.fov * Math.PI / 360)); camera.lookAt(0, high * 0.47, 0); camera.updateProjectionMatrix()
      const ratio = renderer.getPixelRatio(), target = renderer.getRenderTarget(), tests = renderer.getScissorTest(), old = renderer.getViewport(new THREE.Vector4()), clip = renderer.getScissor(new THREE.Vector4()), alpha = renderer.getClearAlpha(), auto = renderer.autoClear; renderer.getClearColor(color)
      renderer.setRenderTarget(null); renderer.autoClear = true; renderer.setScissorTest(true); renderer.setViewport(0, 0, w / ratio, h / ratio); renderer.setScissor(0, 0, w / ratio, h / ratio)
      renderer.render(scene, camera)
      pen.drawImage(renderer.domElement, 0, buffer.y - h, w, h, 0, 0, width, height)
      renderer.setViewport(old); renderer.setScissor(clip); renderer.setScissorTest(tests); renderer.setRenderTarget(target); renderer.autoClear = auto; renderer.setClearColor(color, alpha)
    },
  }
}
