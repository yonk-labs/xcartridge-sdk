/** Lying on the front with a gun ahead, and crawling. It is made in code from whatever pose the bones are in, so every body can do it and
 *  no move of the library is needed. In the space of the body: y runs from the feet to the head and z out of the chest. */
export type Bones = Record<string, any>
type Tools = { THREE: any; inner: any; unit: number; swivel(bone: any, by: any): void }

const LIFT = 0.26, HALF = Math.PI / 2
/** How thick a body is round a bone, in metres, so that nothing goes through the floor. */
const THICK: [string, number][] = [['pelvis', 0.12], ['spine_03', 0.13], ['calf_l', 0.07], ['calf_r', 0.07], ['ball_l', 0.03], ['ball_r', 0.03], ['lowerarm_l', 0.05], ['lowerarm_r', 0.05], ['hand_l', 0.05], ['hand_r', 0.05]]

export function proneOf({ THREE, inner, unit, swivel }: Tools) {
  const v = () => new THREE.Vector3(), q = new THREE.Quaternion(), none = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)
  const about = (axis: any, angle: number) => q.setFromAxisAngle(axis, angle).clone(), at = (bone: any) => inner.worldToLocal(v().setFromMatrixPosition(bone.matrixWorld))
  const facing = (bone: any) => bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(inner.getWorldQuaternion(new THREE.Quaternion()).invert())
  /** Bends an arm at the elbow until the hand is at `to`, held like `held`. */
  function reach(upper: any, lower: any, hand: any, to: any, held: any, pole: any) {
    const a = at(upper), b = at(lower), c = at(hand), long = a.distanceTo(b), short = b.distanceTo(c), line = to.clone().sub(a), far = Math.min(line.length(), (long + short) * 0.995)
    line.normalize()
    const along = (long * long - short * short + far * far) / (2 * far), out = Math.sqrt(Math.max(0, long * long - along * along))
    const elbow = pole.clone().addScaledVector(line, -pole.dot(line)).normalize().multiplyScalar(out).addScaledVector(line, along)
    swivel(upper, q.setFromUnitVectors(b.clone().sub(a).normalize(), elbow.clone().normalize()).clone()); upper.updateWorldMatrix(false, true)
    const from = at(lower); swivel(lower, q.setFromUnitVectors(at(hand).sub(from).normalize(), a.clone().addScaledVector(line, far).sub(from).normalize()).clone()); lower.updateWorldMatrix(false, true)
    swivel(hand, held.clone().multiply(facing(hand).invert()))
  }
  return {
    /** Lays the body down by `much`, 0 to 1, and returns how far it leans over. `crawl` is how far they went, `pace` how fast, and
     *  `shins` how far the lower legs are up. */
    lie(b: Bones, much: number, aims: boolean, crawl: number, pace: number, shins = 0) {
      inner.updateWorldMatrix(true, true)
      const lean = much * (HALF - 0.05), up = much * LIFT, arms = b.upperarm_l && b.lowerarm_l && b.hand_l && b.upperarm_r && b.hand_r
      const right = arms && facing(b.hand_r).invert(), grip = arms && at(b.hand_l).sub(at(b.hand_r)).applyQuaternion(right), held = arms && right.clone().multiply(facing(b.hand_l))
      for (const s of ['spine_01', 'spine_02']) swivel(b[s], about(X, -up / 2))
      swivel(b.neck_01, about(X, (up - lean) * 0.45)); swivel(b.head, about(X, (up - lean) * 0.4))
      inner.updateWorldMatrix(true, true)
      if (arms && aims) {
        // What the arms did in front of the chest they now do over the head. The left hand stays on the gun.
        for (const s of ['r', 'l']) swivel(b['upperarm_' + s], about(X, up - lean))
        inner.updateWorldMatrix(true, true)
        const now = facing(b.hand_r)
        reach(b.upperarm_l, b.lowerarm_l, b.hand_l, grip.applyQuaternion(now).add(at(b.hand_r)), now.clone().multiply(held), v().set(0.5, -0.2, 1))
      } else if (arms) for (const s of ['r', 'l']) { swivel(b['upperarm_' + s], about(X, -2.3 * much)); swivel(b['lowerarm_' + s], about(X, -0.5 * much)) }
      // The legs lie straight behind. In a crawl each knee in turn comes up beside the body.
      for (const [s, side] of [['l', 1], ['r', -1]] as const) {
        const thigh = b['thigh_' + s], calf = b['calf_' + s], foot = b['foot_' + s], pull = Math.min(1, pace * 3) * Math.max(0, Math.sin(crawl * 5 + (side > 0 ? 0 : Math.PI)))
        if (!thigh || !calf || !foot) continue
        const turn = (bone: any, next: any, x: number, z: number) => { swivel(bone, none.clone().slerp(q.setFromUnitVectors(at(next).sub(at(bone)).normalize(), v().set(side * x, -1, z).normalize()), much)); bone.updateWorldMatrix(false, true) }
        turn(thigh, calf, 0.1 + pull * 1.5, 0.06); turn(calf, foot, 0.05 - pull * 0.5, -3 * shins)
        swivel(foot, about(X, much * 1.15).multiply(about(Y, side * much * 0.5)))
      }
      inner.rotation.x = lean
      return lean
    },
    /** Puts the lowest part on the floor and the head over the place where they are. */
    settle(b: Bones, much: number) {
      inner.position.y = inner.position.z = 0; inner.updateWorldMatrix(true, true)
      const from = inner.parent, high = (bone: any) => from.worldToLocal(v().setFromMatrixPosition(bone.matrixWorld))
      let low = 9
      for (const [name, thick] of THICK) if (b[name]) low = Math.min(low, high(b[name]).y - thick * much / unit)
      inner.position.y = -low; inner.position.z = -high(b.head).z * much
    },
  }
}
