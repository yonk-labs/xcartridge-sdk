import type { LiveMove, LivePerson, Stride } from './people.js'

/** Everybody of one look, drawn together. A hundred of them cost about as much as a few people who each move on their own. */
export type Army = {
  /** Put this in your scene. Leave it at the middle, and hand every place to `add`. */
  root: any
  /** How many stand there now. */
  readonly count: number
  /** How far somebody goes in one round of `walk`, `run` and `advance`, in units. */
  readonly rounds: Readonly<Record<string, number>>
  /** Forgets everybody. Call it first in every frame. */
  clear(): void
  /** Somebody stands here, in units of your scene with y up, turned like `root.rotation.y` of a person. `at` is how far they have walked, in units, for `walk`,
   *  `run` and `advance`, and how far through it they are, 0 to 1, for every other pose. `tint` is a colour with `r`, `g` and `b`, for a team or a hit. Returns false when the army is full. */
  add(x: number, y: number, z: number, turn: number, pose?: string, at?: number, tint?: any): boolean
  /** Hands everybody to the graphics chip. Call it after the last `add`. */
  show(): void
  dispose(): void
}
export type ArmyOptions = {
  /** How many there can be at once. 256 unless you say so. */
  room?: number
  /** Poses of your own, or instead of ours: a list of moments, played in order. */
  poses?: Readonly<Record<string, readonly LiveMove[]>>
  /** The names `act` uses in those. */
  moves?: readonly string[]
}

const row = (n: number, moment: (k: number) => LiveMove) => Array.from({ length: n }, (_, k) => moment(k / n))
const STEPS = ['walk', 'run', 'advance']
/** The poses every army has. `advance` walks with the gun up. */
export const armyPoses = ({ walk, jog }: Stride): Record<string, readonly LiveMove[]> => ({
  stand: [{ time: 0 }], aim: [{ time: 0, aim: 1 }], duck: [{ time: 0, aim: 1, duck: 1 }], prone: [{ time: 0, aim: 1, prone: 1 }],
  walk: row(8, k => ({ time: 0, pace: 1, walked: k * walk })), run: row(8, k => ({ time: 0, pace: 1.6, walked: k * jog })), advance: row(8, k => ({ time: 0, pace: 1, aim: 1, walked: k * walk })),
  attack: row(6, k => ({ time: 0, swing: k })), fall: Array.from({ length: 7 }, (_, k) => ({ time: 0, down: k / 6 })),
})

/** Directions, which turn with the bones. The last three are what a drawn person has in place of a normal, and where the pen goes. */
const WAYS = ['normal', 'tangent', 'calm', 'cel', 'rim']
/** Where each one stands comes out of a small picture. The usual way takes five more numbers for every point, and cloth in a drawn style has no room for them. */
const HEAD = `uniform highp sampler2D armyPlaces; uniform int armyFrom, armyEach; varying vec3 vArmyTint;
vec4 armyRow(int k) { int i = (armyFrom + gl_InstanceID / armyEach) * 2 + k, w = textureSize(armyPlaces, 0).x; return texelFetch(armyPlaces, ivec2(i % w, i / w), 0); }
vec3 armyTurn(vec3 v) { float a = armyRow(0).w, s = sin(a), c = cos(a); return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x); }
#include <common>`

/** Takes every pose from a living person once. `stride` is in units of the scene. */
export function makeArmy(THREE: any, person: LivePerson, stride: Stride, { room = 256, poses }: ArmyOptions = {}): Army {
  type Moment = { who: number[]; parts: { mesh: any; each: number; from: { value: number } }[] }
  const root = new THREE.Group(), frames: Record<string, Moment[]> = {}, all: Moment[] = [], rounds: Record<string, number> = { walk: stride.walk, run: stride.jog, advance: stride.walk }
  const wide = 256, rows = Math.ceil(room * 2 / wide), places = new THREE.DataTexture(new Float32Array(wide * rows * 4), wide, rows, undefined, 1015 /* FloatType. A cut-down three.js may not name it. */), told = new Float32Array(room * 8)
  /** The same paint, for many. A drawn person is drawn twice, the second time as the line round the first. */
  function painted(was: any, from: { value: number }, each: number) {
    const copy = was.clone()
    copy.defines = was.defines // three.js leaves these out
    copy.onBeforeCompile = (s: any, r: any) => {
      was.onBeforeCompile(s, r)
      Object.assign(s.uniforms, { armyPlaces: { value: places }, armyFrom: from, armyEach: { value: each } })
      s.vertexShader = s.vertexShader.replace('#include <common>', HEAD)
        .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nobjectNormal = armyTurn(objectNormal);\n#ifdef USE_TANGENT\nobjectTangent = armyTurn(objectTangent);\n#endif')
        .replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed = armyTurn(transformed) + armyRow(0).xyz; vArmyTint = armyRow(1).rgb;')
        .replace('gl_InstanceID == 1', 'gl_InstanceID % armyEach == 1').replace('vec3 out_ = rim;', 'vec3 out_ = armyTurn(rim);').replace('modelViewMatrix * vec4(0., 0., 0., 1.)', 'modelViewMatrix * vec4(armyRow(0).xyz, 1.)')
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vArmyTint;\nvoid main() {').replace('#include <opaque_fragment>', 'outgoingLight *= vArmyTint;\n#include <opaque_fragment>')
    }
    const key = was.customProgramCacheKey()
    copy.customProgramCacheKey = () => key + ' army'
    return copy
  }
  /** The same places for the shadow, which has no line round it. Only the depth of it counts, so the plainest paint will do. */
  function shade(from: { value: number }) {
    const m = new THREE.MeshBasicMaterial()
    m.onBeforeCompile = (s: any) => {
      Object.assign(s.uniforms, { armyPlaces: { value: places }, armyFrom: from, armyEach: { value: 1 } })
      s.vertexShader = s.vertexShader.replace('#include <common>', HEAD).replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed = armyTurn(transformed) + armyRow(0).xyz;')
    }
    m.customProgramCacheKey = () => 'army shade'
    return m
  }
  /** One part of the body as it is now, without its bones. Whatever does not move is the same data for every pose. */
  function still(m: any) {
    const old = m.geometry, geometry = new THREE.InstancedBufferGeometry(), at = old.attributes.position, n = at.count, each = old.isInstancedBufferGeometry ? 2 : 1, from = { value: 0 }
    const here = new THREE.Vector3(), there = new THREE.Vector3(), bones = (v: any, i: number) => (m.isSkinnedMesh ? m.applyBoneTransform(i, v) : v).applyMatrix4(m.matrixWorld)
    const points = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) m.getVertexPosition(i, here).applyMatrix4(m.matrixWorld).toArray(points, i * 3)
    for (const [name, a] of Object.entries<any>(old.attributes)) {
      if (/^skin(Index|Weight)$|^position$/.test(name)) continue
      if (!WAYS.includes(name)) { geometry.setAttribute(name, a); continue }
      const size = a.itemSize, ways = new Float32Array(n * size)
      for (let i = 0; i < n; i++) {
        // A direction goes where the bones take it: from where the point lands to where a point beside it lands. Its length stays, because the pen reads it.
        const long = there.fromBufferAttribute(a, i).length()
        there.add(here.fromBufferAttribute(at, i)); bones(there, i).sub(bones(here, i)).setLength(long).toArray(ways, i * size)
        if (size > 3) ways[i * size + 3] = a.getW(i)
      }
      geometry.setAttribute(name, new THREE.BufferAttribute(ways, size))
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(points, 3)); geometry.setIndex(old.index); for (const g of old.groups) geometry.addGroup(g.start, g.count, g.materialIndex)
    const mesh = new THREE.Mesh(geometry, Array.isArray(m.material) ? m.material.map((p: any) => painted(p, from, each)) : painted(m.material, from, each))
    // ponytail: the whole army is drawn, also what is behind the camera. One army for each part of a large map would fix that.
    mesh.visible = mesh.frustumCulled = false; mesh.renderOrder = m.renderOrder; mesh.castShadow = m.castShadow; mesh.receiveShadow = m.receiveShadow; mesh.customDepthMaterial = shade(from)
    if (each > 1) { mesh.onBeforeShadow = () => { geometry.instanceCount /= each }; mesh.onAfterShadow = () => { geometry.instanceCount *= each } }
    root.add(mesh)
    return { mesh, each, from }
  }
  for (const [name, list] of Object.entries({ ...armyPoses(stride), ...poses })) frames[name] = list.map(moment => {
    person.move(moment); person.root.updateMatrixWorld(true)
    const parts: Moment['parts'] = []
    person.root.traverseVisible((m: any) => { if (m.isMesh) parts.push(still(m)) })
    all.push({ who: [], parts })
    return all.at(-1)!
  })
  let count = 0
  return {
    root, rounds,
    get count() { return count },
    clear() { count = 0; for (const f of all) f.who.length = 0 },
    add(x, y, z, turn, pose = 'stand', at = 0, tint) {
      const list = frames[pose]
      if (!list) throw Error(`An army has no pose ${pose}. It has ${Object.keys(frames).join(', ')}`)
      if (count >= room) return false
      const round = rounds[pose], part = round && STEPS.includes(pose) ? at / round - Math.floor(at / round) : Math.min(1, Math.max(0, at))
      told.set([x, y, z, turn, tint?.r ?? 1, tint?.g ?? 1, tint?.b ?? 1, 0], count * 8)
      list[Math.min(list.length - 1, Math.floor(part * list.length))].who.push(count++)
      return true
    },
    show() {
      let from = 0
      const data = places.image.data
      for (const { who, parts } of all) {
        for (const p of parts) { p.mesh.visible = who.length > 0; p.from.value = from; p.mesh.geometry.instanceCount = who.length * p.each }
        for (const i of who) data.set(told.subarray(i * 8, i * 8 + 8), from++ * 8)
      }
      places.needsUpdate = true
    },
    dispose() {
      root.removeFromParent(); places.dispose()
      // The rest of the data belongs to the library, and others still draw with it.
      for (const { mesh } of all.flatMap(f => f.parts)) {
        const g = mesh.geometry
        g.setIndex(null); for (const name of Object.keys(g.attributes)) if (name !== 'position' && !WAYS.includes(name)) g.deleteAttribute(name)
        g.dispose(); for (const p of [mesh.material, mesh.customDepthMaterial].flat()) p.dispose()
      }
      all.length = 0; count = 0
    },
  }
}
