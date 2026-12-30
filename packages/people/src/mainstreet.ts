// @ts-nocheck
// Copied by tools/sdk/import-people.mjs. Do not edit: change the original and copy it again.
// With parts of three.js (MIT, Copyright 2010-2026 three.js authors).
/** The cartoon people of Main Street. Hand this to `loadPeople` in a game that has them. */
export function mainstreet(__given) {
var town = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __export = (target, all2) => {
    for (var name in all2)
      __defProp(target, name, { get: all2[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // given:three
  var require_three = __commonJS({
    "given:three"(exports, module) {
      module.exports = __given.THREE;
    }
  });

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    WEAR: () => WEAR,
    cartoon: () => cartoon_exports,
    townsfolk: () => townsfolk
  });

  // cartoon.js
  var cartoon_exports = {};
  __export(cartoon_exports, {
    BOWL: () => BOWL,
    DYE: () => DYE,
    GLASS: () => GLASS,
    HAIRDOS: () => HAIRDOS,
    HAND: () => HAND,
    INK: () => INK,
    Kit: () => Kit,
    MOODS: () => MOODS,
    PAGE: () => PAGE,
    SIZE: () => SIZE,
    TALL: () => TALL,
    clamp: () => clamp,
    curve: () => curve,
    finish: () => finish,
    fists: () => fists,
    head: () => head,
    joints: () => joints,
    mix: () => mix,
    picture: () => picture,
    shape: () => shape,
    spot: () => spot,
    step: () => step,
    traits: () => traits
  });
  var T = __toESM(require_three());

  // three/examples/jsm/utils/BufferGeometryUtils.js
  var import_three = __toESM(require_three());
  function mergeGeometries(geometries, useGroups = false) {
    const isIndexed = geometries[0].index !== null;
    const attributesUsed = new Set(Object.keys(geometries[0].attributes));
    const morphAttributesUsed = new Set(Object.keys(geometries[0].morphAttributes));
    const attributes = {};
    const morphAttributes = {};
    const morphTargetsRelative = geometries[0].morphTargetsRelative;
    const mergedGeometry = new import_three.BufferGeometry();
    mergedGeometry.morphTargetsRelative = morphTargetsRelative;
    let offset = 0;
    for (let i = 0; i < geometries.length; ++i) {
      const geometry = geometries[i];
      let attributesCount = 0;
      let morphAttributesCount = 0;
      if (isIndexed !== (geometry.index !== null)) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.");
        return null;
      }
      for (const name in geometry.attributes) {
        if (!attributesUsed.has(name)) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + '. All geometries must have compatible attributes; make sure "' + name + '" attribute exists among all geometries, or in none of them.');
          return null;
        }
        if (attributes[name] === void 0) attributes[name] = [];
        attributes[name].push(geometry.attributes[name]);
        attributesCount++;
      }
      if (attributesCount !== attributesUsed.size) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". Make sure all geometries have the same number of attributes.");
        return null;
      }
      if (morphTargetsRelative !== geometry.morphTargetsRelative) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". .morphTargetsRelative must be consistent throughout all geometries.");
        return null;
      }
      for (const name in geometry.morphAttributes) {
        if (!morphAttributesUsed.has(name)) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ".  .morphAttributes must be consistent throughout all geometries.");
          return null;
        }
        if (geometry.morphAttributes[name].length !== geometries[0].morphAttributes[name].length) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + '. All geometries must have the same number of morph targets for the "' + name + '" morph attribute.');
          return null;
        }
        if (morphAttributes[name] === void 0) morphAttributes[name] = [];
        morphAttributes[name].push(geometry.morphAttributes[name]);
        morphAttributesCount++;
      }
      if (morphAttributesCount !== morphAttributesUsed.size) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". Make sure all geometries have the same number of morph attributes.");
        return null;
      }
      if (useGroups) {
        let count;
        if (isIndexed) {
          count = geometry.index.count;
        } else if (geometry.attributes.position !== void 0) {
          count = geometry.attributes.position.count;
        } else {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". The geometry must have either an index or a position attribute");
          return null;
        }
        mergedGeometry.addGroup(offset, count, i);
        offset += count;
      }
    }
    if (isIndexed) {
      let indexOffset = 0;
      const mergedIndex = [];
      for (let i = 0; i < geometries.length; ++i) {
        const index = geometries[i].index;
        for (let j = 0; j < index.count; ++j) {
          mergedIndex.push(index.getX(j) + indexOffset);
        }
        indexOffset += geometries[i].attributes.position.count;
      }
      mergedGeometry.setIndex(mergedIndex);
    }
    for (const name in attributes) {
      const mergedAttribute = mergeAttributes(attributes[name]);
      if (!mergedAttribute) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + name + " attribute.");
        return null;
      }
      mergedGeometry.setAttribute(name, mergedAttribute);
    }
    for (const name in morphAttributes) {
      const numMorphTargets = morphAttributes[name][0].length;
      if (numMorphTargets === 0) continue;
      mergedGeometry.morphAttributes = mergedGeometry.morphAttributes || {};
      mergedGeometry.morphAttributes[name] = [];
      for (let i = 0; i < numMorphTargets; ++i) {
        const morphAttributesToMerge = [];
        for (let j = 0; j < morphAttributes[name].length; ++j) {
          morphAttributesToMerge.push(morphAttributes[name][j][i]);
        }
        const mergedMorphAttribute = mergeAttributes(morphAttributesToMerge);
        if (!mergedMorphAttribute) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + name + " morphAttribute.");
          return null;
        }
        mergedGeometry.morphAttributes[name].push(mergedMorphAttribute);
      }
    }
    return mergedGeometry;
  }
  function mergeAttributes(attributes) {
    let TypedArray;
    let itemSize;
    let normalized;
    let gpuType = -1;
    let arrayLength = 0;
    for (let i = 0; i < attributes.length; ++i) {
      const attribute = attributes[i];
      if (TypedArray === void 0) TypedArray = attribute.array.constructor;
      if (TypedArray !== attribute.array.constructor) {
        console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.");
        return null;
      }
      if (itemSize === void 0) itemSize = attribute.itemSize;
      if (itemSize !== attribute.itemSize) {
        console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.");
        return null;
      }
      if (normalized === void 0) normalized = attribute.normalized;
      if (normalized !== attribute.normalized) {
        console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.");
        return null;
      }
      if (gpuType === -1) gpuType = attribute.gpuType;
      if (gpuType !== attribute.gpuType) {
        console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.");
        return null;
      }
      arrayLength += attribute.count * itemSize;
    }
    const array = new TypedArray(arrayLength);
    const result = new import_three.BufferAttribute(array, itemSize, normalized);
    let offset = 0;
    for (let i = 0; i < attributes.length; ++i) {
      const attribute = attributes[i];
      if (attribute.isInterleavedBufferAttribute) {
        const tupleOffset = offset / itemSize;
        for (let j = 0, l = attribute.count; j < l; j++) {
          for (let c = 0; c < itemSize; c++) {
            const value = attribute.getComponent(j, c);
            result.setComponent(j + tupleOffset, c, value);
          }
        }
      } else {
        array.set(attribute.array, offset);
      }
      offset += attribute.count * itemSize;
    }
    if (gpuType !== void 0) {
      result.gpuType = gpuType;
    }
    return result;
  }

  // cartoon.js
  var V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  var TAU = Math.PI * 2;
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var mix = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  var step = (a, b, v) => {
    v = clamp((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  var INK = "#251c1a";
  var HAND = 0.82;
  var TALL = 1.16;
  var FINE = { high: { n: 32, k: 4, cell: 0.017, fist: 85e-4 }, mid10: { n: 19, k: 2, cell: 0.0265, fist: 0.0135 }, mid: { n: 14, k: 1, cell: 0.038, fist: 0.021 }, low: { n: 7, k: 1, cell: 0.085, fist: 0.045 } };
  var PAGE = { face: [0, 0, 1, 1], top: [0, 1, 1, 0.47], low: [0, 1.47, 1, 0.3], sleeve: [0, 1.77, 0.5, 0.17], leg: [0.5, 1.77, 0.5, 0.17], plain: [0, 1.94, 1, 0.06], hair: [0, 2, 0.5, 0.5], nape: [0.5, 2, 0.5, 0.5], tall: 2.5 };
  var spot = ([x, y, w, h], u, v) => [x + w * clamp(u, 3e-3, 0.997), (y + clamp(h * v, 0.012, h - 0.012)) / PAGE.tall];
  var PLANE = 0.72;
  var U = (x) => x / PLANE + 0.5;
  var W = (y) => 1 - (y + 0.072) / PLANE;
  var SPAN = { top: [0.67, 0.2], low: [0.42, 0.03], sleeve: [0, 0.27], leg: [0.34, 0.02] };
  var SWING = 0.36;
  function shape(t) {
    const f = t.fat || 0, up = Math.max(0, f), g = t.girl, k = t.kid ? 1 : 0;
    return { up, leg: k * -0.045, body: k * -0.03 - (k ? 0.045 : 0), S: (g ? 0.098 : 0.122) + 0.08 * up + (t.strong || 0) * 0.035, C: (g ? 0.1 : 0.124) + 0.115 * up + (t.strong || 0) * 0.03 - 0.01 * Math.max(0, -f), W: (g ? 0.077 : 0.117) + 0.185 * up - 0.014 * Math.max(0, -f), H: (g ? 0.106 : 0.12) + 0.125 * up - 8e-3 * Math.max(0, -f), arm: 1 + 0.25 * up + (t.strong || 0) * 0.35, limb: 1 + 0.32 * up };
  }
  function joints(src, parent, t) {
    const s = shape(t), P = {}, put = (n, x, y, z = 0) => P[n] = V(x, y, z), l = s.leg, b = s.body, lx = (t.girl ? 0.052 : 0.064) + 0.03 * s.up, dir = (a, c) => src[c].p.clone().sub(src[a].p).normalize();
    put("root", 0, 0);
    put("pelvis", 0, 0.31 + l);
    put("spine_01", 0, 0.355 + l, 0.65 * s.W);
    put("spine_02", 0, 0.41 + l + b * 0.3, 0.65 * s.W);
    put("spine_03", 0, 0.47 + l + b * 0.6, 0.65 * s.C);
    put("neck_01", 0, 0.628 + b);
    put("head", 0, 0.655 + b);
    for (const [q, m] of [["l", 1], ["r", -1]]) {
      put("clavicle_" + q, 0.02 * m, 0.57 + b);
      const a = put("upperarm_" + q, m * (s.S - 0.012), 0.562 + b), D = V(Math.cos(SWING) * m, Math.sin(SWING), 0), up = 0.118, low = 0.108;
      P["lowerarm_" + q] = a.clone().addScaledVector(D, up);
      P["hand_" + q] = a.clone().addScaledVector(D, up + low);
      const turn = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), SWING * m);
      for (const f of ["index", "middle", "ring", "pinky", "thumb"]) for (const i of [1, 2, 3]) {
        const n = `${f}_0${i}_${q}`;
        if (src[n]) P[n] = src[n].p.clone().sub(src["hand_" + q].p).multiplyScalar(HAND).applyQuaternion(turn).add(P["hand_" + q]);
      }
      const h = put("thigh_" + q, m * lx, 0.295 + l), knee = P["calf_" + q] = h.clone().addScaledVector(dir("thigh_" + q, "calf_" + q), 0.115 + l * 0.5), foot = P["foot_" + q] = knee.clone().addScaledVector(dir("calf_" + q, "foot_" + q), knee.y - 0.066);
      P["ball_" + q] = foot.clone().addScaledVector(dir("foot_" + q, "ball_" + q), 0.095);
    }
    return Object.fromEntries(Object.keys(src).map((n) => [n, { p: P[n], q: src[n].q.clone(), parent: parent[n] }]));
  }
  var curve = (P, k) => {
    if (k < 2) return P;
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
      for (let j = 0; j < k; j++) {
        const t = j / k;
        out.push(b.map((_, m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3)));
      }
    }
    out.push(P.at(-1));
    return out;
  };
  var bend = (c, e) => Math.sign(c) * Math.abs(c) ** (2 / e);
  var Kit = class {
    constructor(names, rest, t, quality) {
      Object.assign(this, { names, rest, t, ...FINE[quality], s: shape(t), out: [], colours: [], stops: {} });
      this.base = rest.neck_01.p.y - 0.628;
      this.floor = this.s.leg;
    }
    Y(y) {
      return y <= 0.07 ? y : y < 0.31 ? 0.07 + (y - 0.07) * (0.24 + this.floor) / 0.24 : y + mix(this.floor, this.base, (y - 0.31) / 0.24);
    }
    // heights are written for a grown-up. A child's body is shorter
    dye(c) {
      let i = this.colours.indexOf(c);
      if (i < 0) i = this.colours.push(c) - 1;
      if (i > 15) throw new Error("A person can wear 16 plain colours at most");
      return spot(PAGE.plain, (i + 0.5) / 16, 0.5);
    }
    add(pos, nor, uv, ix, tie2, rough = 0.9) {
      const n = pos.length / 3, g = new T.BufferGeometry(), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), kd = new Float32Array(n * 4), one = new Float32Array(n * 3).fill(1);
      for (let i = 0; i < n; i++) {
        const w = typeof tie2 === "string" ? [[tie2, 1]] : tie2(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
        let sum = 0;
        for (const [, v] of w) sum += v;
        w.forEach(([b, v], j) => {
          si[i * 4 + j] = this.names.indexOf(b);
          sw[i * 4 + j] = v / sum;
        });
        kd.set([0, rough, 1, 0], i * 4);
      }
      for (const [k, a, s] of [["position", new Float32Array(pos), 3], ["normal", new Float32Array(nor), 3], ["uv", new Float32Array(uv), 2], ["skinIndex", si, 4], ["skinWeight", sw, 4], ["c1", one, 3], ["c2", one.slice(), 3], ["kind", kd, 4]]) g.setAttribute(k, new T.BufferAttribute(a, s));
      g.setIndex(ix);
      this.out.push(g);
      return g;
    }
    sheet(n, rows, at, paint, tie2, rough) {
      const N = n + 1, pos = [], nor = [], uv = [], ix = [], P = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i <= n; i++) P.push(at(i / n, j));
      const c = [0, 0, 0];
      for (const p of P) for (let k = 0; k < 3; k++) c[k] += p[k] / P.length;
      const flat = typeof paint === "string" && this.dye(paint);
      let out = 0;
      const get = (i, j) => P[clamp(j, 0, rows - 1) * N + (i + n) % n], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], NN = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i <= n; i++) {
        let d = cross(sub(get(i + 1, j), get(i - 1, j)), sub(get(i, j + 1), get(i, j - 1)));
        if (Math.hypot(...d) < 1e-7) {
          const q = j < rows / 2 ? j + 1 : j - 1;
          d = [0, 0, 0];
          for (let m = 0; m < n; m++) {
            const e = cross(sub(get(m + 1, q), get(m - 1, q)), sub(get(m, q + 1), get(m, q - 1)));
            for (let k = 0; k < 3; k++) d[k] += e[k];
          }
        }
        const l = Math.hypot(...d) || 1;
        NN.push(d.map((v) => v / l));
      }
      P.forEach((p, k) => {
        const e = NN[k];
        out += e[0] * (p[0] - c[0]) + e[1] * (p[1] - c[1]) + e[2] * (p[2] - c[2]);
      });
      const f = out < 0 ? -1 : 1;
      P.forEach((p, k) => {
        pos.push(...p);
        nor.push(...NN[k].map((v) => v * f));
        uv.push(...flat || paint(k % N / n, k / N | 0, p));
      });
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n; i++) {
        const a = j * N + i, b = a + 1, d = a + N, e = d + 1;
        f > 0 ? ix.push(a, b, d, b, e, d) : ix.push(a, d, b, b, d, e);
      }
      return this.add(pos, nor, uv, ix, tie2, rough);
    }
    // rings one above the other. rows: [height, half width, half depth, how far forward]. sharp: leave the corners in
    stack(rows, paint, tie2, { e = 2.3, sharp, n = this.n, wave, x = 0, tip, rough } = {}) {
      rows = rows.map(([y, w, d, z = 0]) => [y, w, d, z]);
      const R = sharp ? rows : curve(rows, this.k), at = (u, j) => {
        const a = (u - 0.25) * TAU, [y, w, d, z = 0] = R[j], k = wave ? wave(u, y) : 1, p = [x + bend(Math.cos(a), e) * w * k * -1, this.Y(y), z - bend(Math.sin(a), e) * d * k * -1];
        return tip ? tip(p) : p;
      };
      return this.sheet(n, R.length, at, typeof paint === "string" ? paint : (u, j, p) => paint(u, R[j][0], p), tie2, rough);
    }
    // u runs from the middle of the back, round by their right hand, to the front at a half
    tube(A, D, rows, paint, tie2, { n = Math.max(7, this.n * 0.6 | 0), sharp } = {}) {
      const R = sharp ? rows : curve(rows, this.k), B = V(0, 0, 1), C = D.clone().cross(B).normalize(), F = C.clone().cross(D).normalize();
      return this.sheet(n, R.length, (u, j) => {
        const a = (u - 0.5) * TAU, [s, r, q = r] = R[j];
        return V().copy(A).addScaledVector(D, s).addScaledVector(F, Math.cos(a) * r).addScaledVector(C, Math.sin(a) * q).toArray();
      }, typeof paint === "string" ? paint : (u, j) => paint(u, R[j][0]), tie2);
    }
    ball([x, y, z], [a, b, c], paint, tie2, { e = 2, n = Math.max(7, this.n * 0.55 | 0), turn, rough } = {}) {
      const m = Math.max(5, n * 0.7 | 0), M = turn && new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn)), v = V();
      return this.sheet(n, m, (u, j) => {
        const p = (j / (m - 1) - 0.5) * Math.PI, q = (u - 0.25) * TAU, r = j && j < m - 1 ? bend(Math.cos(p), e) : 0;
        v.set(-bend(Math.cos(q), e) * r * a, bend(Math.sin(p), e) * b, bend(Math.sin(q), e) * r * c);
        if (M) v.applyMatrix4(M);
        return [x + v.x, y + v.y, z + v.z];
      }, paint, tie2, rough);
    }
    net(g, at, paint, tie2, rough, side) {
      if (side) g = parted(g, side);
      const P = g.attributes.position, N = g.attributes.normal, pos = [], nor = [], uv = [], v = V(), w = V(), flat = typeof paint === "string" && this.dye(paint), T3 = new T.Matrix3().getNormalMatrix(at), ix = [...g.index.array];
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i);
        const q = flat || paint(v.x, v.y, v.z, N.getX(i), N.getZ(i), g.userData.side?.[i]);
        v.applyMatrix4(at);
        w.fromBufferAttribute(N, i).applyMatrix3(T3).normalize();
        pos.push(v.x, v.y, v.z);
        nor.push(w.x, w.y, w.z);
        uv.push(...q);
      }
      if (at.determinant() < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
      return this.add(pos, nor, uv, ix, tie2, rough);
    }
  };
  var egg = (c, r) => (p) => {
    const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.hypot(x, y, z);
    return k * (k - 1) / (Math.hypot(x / r[0], y / r[1], z / r[2]) || 1);
  };
  var melt = (k, ...f) => (p) => {
    let a = f[0](p);
    for (let i = 1; i < f.length; i++) {
      const b = f[i](p), h = Math.max(k - Math.abs(a - b), 0) / k;
      a = Math.min(a, b) - h * h * k / 4;
    }
    return a;
  };
  var both = (a, b) => (p) => Math.max(a(p), b(p));
  var twin = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]);
  var skull = (g = 0) => melt(0.12, egg([0, 0.3, 0], [0.243 + g, 0.245 + g, 0.24 + g]), egg([0, 0.172, 0.01], [0.274 + g, 0.176 + g, 0.232 + g]));
  var line = (front, side, back, sweep = 0) => (p) => (p[2] > 0.02 ? mix(side, front + sweep * p[0], (p[2] - 0.02) / 0.12) : mix(side, back, -p[2] / 0.16)) - p[1];
  var cap = (g, f, s, b, w) => (p) => {
    const a = skull(g)(p), c = line(f, s, b, w)(p), h = Math.max(0.03 - Math.abs(a - c), 0) / 0.03;
    return Math.max(a, c) + h * h * 75e-4;
  };
  var rbox = (c, b, r) => (p) => {
    const q = [0, 1, 2].map((i) => Math.abs(p[i] - c[i]) - b[i] + r);
    return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - r;
  };
  var SKULLS = {
    // heads that are not round. Any shape will do, as long as every bit of it can be seen from its middle
    flat: rbox([0, 0.25, 0], [0.25, 0.25, 0.215], 0.085),
    robot: rbox([0, 0.25, 0], [0.262, 0.222, 0.2], 0.03),
    alien: melt(0.1, egg([0, 0.41, 0], [0.262, 0.165, 0.2]), egg([0, 0.17, 0.02], [0.13, 0.2, 0.16])),
    lizard: melt(0.09, egg([0, 0.3, -0.01], [0.225, 0.2, 0.215]), egg([0, 0.155, 0.05], [0.3, 0.135, 0.245]), twin(egg([0.095, 0.425, 0.09], [0.085, 0.09, 0.085]))),
    wolf: melt(0.07, egg([0, 0.3, 0], [0.243, 0.235, 0.235]), egg([0, 0.17, 0], [0.262, 0.165, 0.225]), egg([0, 0.125, 0.2], [0.125, 0.085, 0.105]), twin(egg([0.285, 0.14, -0.03], [0.045, 0.1, 0.07]))),
    bone: melt(0.07, egg([0, 0.325, -0.01], [0.265, 0.22, 0.245]), egg([0, 0.11, 0.045], [0.17, 0.125, 0.18])),
    pumpkin: (p) => egg([0, 0.25, 0], [0.315, 0.262, 0.285])(p) - 0.014 * Math.cos(Math.atan2(p[0], p[2]) * 9) * step(0.02, 0.12, Math.hypot(p[0], p[2]))
  };
  var ring = (n, f) => Array.from({ length: n }, (_, i) => f(i * 2.39996, 1 - i / (n - 1) * 1.05)).filter(Boolean);
  var HAIRDOS = {
    crop: melt(0.05, cap(0.024, 0.425, 0.265, 0.08, 0.06), egg([-0.02, 0.495, 0.05], [0.2, 0.075, 0.18])),
    side: melt(0.05, cap(0.026, 0.43, 0.25, 0.06, -0.14), egg([0.07, 0.52, 0.08], [0.195, 0.08, 0.17]), egg([-0.15, 0.49, 0.06], [0.1, 0.07, 0.16])),
    slick: melt(0.05, cap(0.022, 0.445, 0.25, 0.06), egg([0.02, 0.545, 0.1], [0.2, 0.085, 0.15]), egg([0, 0.5, -0.07], [0.225, 0.1, 0.19])),
    quiff: melt(0.05, cap(0.026, 0.44, 0.24, 0.05), egg([-0.02, 0.59, 0.14], [0.2, 0.1, 0.13]), egg([-0.12, 0.64, 0.11], [0.12, 0.085, 0.11]), egg([0.02, 0.52, -0.05], [0.245, 0.11, 0.2]), egg([-0.055, 0.425, 0.245], [0.026, 0.03, 0.016])),
    mop: melt(0.04, cap(0.032, 0.43, 0.22, 0.04), egg([-0.11, 0.465, 0.18], [0.12, 0.065, 0.08]), egg([0.1, 0.47, 0.18], [0.12, 0.06, 0.08]), egg([0.03, 0.575, 0.02], [0.11, 0.075, 0.1]), egg([-0.1, 0.55, 0], [0.1, 0.07, 0.1]), twin(egg([0.262, 0.3, 0.03], [0.04, 0.08, 0.08]))),
    bald: both(melt(0.03, skull(0.026), twin(egg([0.255, 0.3, -0.05], [0.045, 0.085, 0.1]))), (p) => Math.max(p[1] - 0.385, 0.12 - p[1], p[2] - 0.03)),
    ponytail: melt(0.035, cap(0.028, 0.44, 0.24, 0.05, -0.12), egg([0.08, 0.485, 0.17], [0.18, 0.075, 0.1]), egg([-0.14, 0.47, 0.15], [0.09, 0.065, 0.08]), egg([0.1, 0.58, -0.1], [0.09, 0.07, 0.08]), egg([0.2, 0.64, -0.15], [0.1, 0.085, 0.085]), egg([0.3, 0.57, -0.17], [0.09, 0.11, 0.08]), egg([0.345, 0.43, -0.17], [0.075, 0.12, 0.07]), egg([0.39, 0.33, -0.16], [0.055, 0.045, 0.05]), twin(egg([0.272, 0.2, -0.03], [0.045, 0.07, 0.06]))),
    bob: melt(0.05, cap(0.036, 0.445, 0.2, 0.06, -0.14), egg([0.08, 0.52, 0.13], [0.2, 0.09, 0.13]), egg([-0.15, 0.49, 0.13], [0.11, 0.08, 0.1]), twin(egg([0.275, 0.25, -0.03], [0.075, 0.15, 0.12])), twin(egg([0.335, 0.135, -0.01], [0.07, 0.05, 0.075])), egg([0, 0.13, -0.19], [0.24, 0.13, 0.1])),
    long: melt(0.05, cap(0.036, 0.445, 0.12, -0.05, 0.12), egg([-0.06, 0.52, 0.13], [0.2, 0.08, 0.13]), egg([0.15, 0.49, 0.13], [0.1, 0.07, 0.1]), twin(egg([0.275, 0.14, -0.06], [0.07, 0.22, 0.11])), egg([0, 0.06, -0.18], [0.25, 0.25, 0.1])),
    bun: melt(0.035, cap(0.03, 0.435, 0.25, 0.06), egg([0.03, 0.5, 0.11], [0.2, 0.08, 0.14]), egg([0, 0.52, -0.04], [0.22, 0.09, 0.18]), egg([0, 0.625, -0.02], [0.135, 0.085, 0.125])),
    beehive: melt(0.012, cap(0.036, 0.43, 0.24, 0.06), egg([0, 0.5, 0.01], [0.25, 0.1, 0.235]), egg([0, 0.625, 0], [0.165, 0.062, 0.16])),
    curls: melt(0.03, cap(0.032, 0.43, 0.2, 0.04), ...ring(22, (a, y) => {
      const r = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * r, z = Math.sin(a) * r;
      return z > 0.45 && y < 0.5 ? null : egg([x * 0.27, 0.3 + y * 0.28, z * 0.25], [0.085, 0.085, 0.085]);
    })),
    rollers: melt(0.03, cap(0.03, 0.44, 0.2, 0.04), egg([0, 0.5, 0.06], [0.21, 0.07, 0.17])),
    slab: melt(0.03, rbox([0, 0.5, 0], [0.268, 0.055, 0.235], 0.03), rbox([0, 0.4, -0.115], [0.268, 0.15, 0.13], 0.04)),
    widow: melt(0.05, (p) => {
      const a = skull(0.024)(p), c = line(0.475 - 0.1 * Math.max(0, 1 - Math.abs(p[0]) / 0.1), 0.22, 0.05)(p);
      return Math.max(a, c);
    }, egg([0, 0.52, -0.04], [0.215, 0.07, 0.19])),
    ruff: melt(0.03, (p) => {
      const a = skull(0.05)(p), c = (1 - Math.hypot(p[0] / 0.222, (p[1] - 0.24) / 0.212)) * 0.21 - 0.5 * step(0.06, -0.04, p[2]), h = Math.max(0.05 - Math.abs(a - c), 0) / 0.05;
      return Math.max(a, c) + h * h * 0.0125;
    }, ...[-2, -1, 0, 1, 2].map((i) => egg([i * 0.075, 0.56 - i * i * 0.014, 0.07], [0.06, 0.06, 0.08])), ...[...Array(9)].map((_, i) => egg([(i - 4) * 0.066, 0.035 + (i - 4) ** 2 * 85e-4, 0.13], [0.045, 0.06, 0.06]))),
    brain: melt(8e-3, ...[-1, 1].flatMap((s) => [[0.07, 0.5, 0.1], [0.15, 0.47, 0.1], [0.07, 0.54, -0.02], [0.16, 0.51, -0.03], [0.21, 0.44, 0], [0.07, 0.5, -0.13], [0.16, 0.46, -0.12]].map(([x, y, z]) => egg([s * x, y, z], [0.068, 0.068, 0.078])))),
    wisps: melt(0.03, both(skull(0.022), (p) => Math.max(p[1] - 0.43, 0.2 - p[1], p[2] - 0.06)), egg([-0.1, 0.5, 0.06], [0.07, 0.03, 0.05]), egg([-0.17, 0.46, 0.02], [0.07, 0.06, 0.06])),
    shag: melt(0.04, cap(0.03, 0.42, 0.2, 0.03), egg([-0.09, 0.54, 0.1], [0.11, 0.08, 0.1]), egg([0.06, 0.56, 0.08], [0.12, 0.08, 0.1]), egg([0.15, 0.5, 0.04], [0.09, 0.07, 0.1]), egg([-0.02, 0.59, 0], [0.12, 0.07, 0.12]))
  };
  var BELOW = { crop: "crop", side: "crop", slick: "crop", quiff: "crop", mop: "mop", bun: "nape", beehive: "nape", ponytail: "nape", rollers: "nape" };
  var TUCK = { nape: melt(0.03, cap(0.026, 0.44, 0.2, 0.05), egg([0, 0.14, -0.22], [0.1, 0.08, 0.06])) };
  var under = (h) => {
    const n = BELOW[h] || h, f = TUCK[n] || HAIRDOS[n];
    return both(f, (p) => p[1] - 0.455);
  };
  var BEARDS = { full: melt(0.03, both(melt(0.05, skull(0.03), egg([0, 0.03, 0.14], [0.17, 0.12, 0.13])), (p) => Math.max(p[1] - mix(0.27, 0.17, (p[2] - 0.02) / 0.16), -0.1 - p[2])), egg([0, 0.03, 0.18], [0.1, 0.08, 0.08])), goatee: egg([0, 0.03, 0.222], [0.042, 0.048, 0.03]) };
  function mesh(f, lo, hi, cell) {
    const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell)), X = n[0] + 1, Y = n[1] + 1, Z = n[2] + 1, val = new Float32Array(X * Y * Z), at = (i, j, k) => (k * Y + j) * X + i, pos = [], ix = [], id = new Int32Array(X * Y * Z).fill(-1);
    for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) val[at(i, j, k)] = f([lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell]);
    const EDGE = [];
    for (const a of [0, 1]) for (const b of [0, 1]) EDGE.push([0, a, b, 1, 0, 0], [a, 0, b, 0, 1, 0], [a, b, 0, 0, 0, 1]);
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
      let c = 0, x = 0, y = 0, z = 0;
      for (const [a, b, d, da, db, dd] of EDGE) {
        const u = val[at(i + a, j + b, k + d)], v = val[at(i + a + da, j + b + db, k + d + dd)];
        if (u < 0 === v < 0) continue;
        const t = u / (u - v);
        c++;
        x += a + da * t;
        y += b + db * t;
        z += d + dd * t;
      }
      if (c) {
        id[at(i, j, k)] = pos.length / 3;
        pos.push(lo[0] + (i + x / c) * cell, lo[1] + (j + y / c) * cell, lo[2] + (k + z / c) * cell);
      }
    }
    const quad = (a, b, c, d, flip) => flip ? ix.push(a, c, b, a, d, c) : ix.push(a, b, c, a, c, d);
    for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) {
      const v = val[at(i, j, k)] < 0;
      if (v !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
      if (v !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
      if (v !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v);
    }
    const h = cell / 5, slope = (p) => [0, 1, 2].map((a) => {
      const q = [...p], w = [...p];
      q[a] += h;
      w[a] -= h;
      return (f(q) - f(w)) / (2 * h);
    }), N = [];
    for (let i = 0; i < pos.length; i += 3) {
      let p = [pos[i], pos[i + 1], pos[i + 2]], d;
      for (let r = 0; r < 3; r++) {
        d = slope(p);
        const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1, m = clamp(f(p) / l2, -cell * 0.4, cell * 0.4);
        p = p.map((v, a) => v - d[a] * m);
      }
      d = slope(p);
      const l = Math.hypot(...d) || 1;
      for (let j = 0; j < 3; j++) {
        pos[i + j] = p[j];
        N.push(d[j] / l);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
    g.setIndex(ix);
    return g;
  }
  var parted = (g, side) => g.userData.cut ??= (() => {
    const p = g.attributes.position, m = g.attributes.normal, ix = g.index.array, at = /* @__PURE__ */ new Map(), from = [], sides = [], index = [];
    for (let i = 0; i < ix.length; i += 3) {
      const v = [ix[i], ix[i + 1], ix[i + 2]], n = [0, 1, 2].map((c) => v.reduce((s, q) => s + m.getComponent(q, c), 0) / 3), y = v.reduce((s, q) => s + p.getY(q), 0) / 3, k = side(n, y);
      for (const q of v) {
        const id = q * 4 + k;
        if (!at.has(id)) {
          at.set(id, from.length);
          from.push(q);
          sides.push(k);
        }
        index.push(at.get(id));
      }
    }
    const o = new T.BufferGeometry();
    for (const n of ["position", "normal"]) o.setAttribute(n, new T.Float32BufferAttribute(from.flatMap((v) => [0, 1, 2].map((c) => g.attributes[n].getComponent(v, c))), 3));
    o.setIndex(index);
    o.userData.side = sides;
    return o;
  })();
  var without = (g, f) => {
    const p = g.attributes.position, ix = g.index.array, keep = [];
    const inside = Array.from({ length: p.count }, (_, i) => f([p.getX(i), p.getY(i), p.getZ(i)]) < 0);
    for (let i = 0; i < ix.length; i += 3) if (!(inside[ix[i]] && inside[ix[i + 1]] && inside[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    const at = /* @__PURE__ */ new Map(), out = new T.BufferGeometry(), index = keep.map((v) => at.get(v) ?? (at.set(v, at.size), at.size - 1)), K = [...at.keys()];
    for (const n of ["position", "normal"]) out.setAttribute(n, new T.Float32BufferAttribute(K.flatMap((v) => [0, 1, 2].map((c) => g.attributes[n].getComponent(v, c))), 3));
    out.setIndex(index);
    return out;
  };
  var EARS = {
    // anything but round ones
    wolf: (K, put, s, x, t) => {
      const D = V(s * 0.42, 1, -0.05).normalize(), o = put([s * 0.205, 0.455, 0.02]);
      K.tube(V(...o), D, [[-0.05, 0.07, 0.04], [0.05, 0.078, 0.042], [0.13, 0.055, 0.028], [0.2, 0.018, 0.01], [0.215, 3e-3]].map(([a, r, q]) => [a, q || r, r]), t.dye, "head");
      K.tube(V(o[0], o[1], o[2] + 0.024), D, [[0.02, 0.014, 0.036], [0.07, 0.016, 0.045], [0.14, 0.011, 0.028], [0.175, 2e-3]].map(([a, r, q]) => [a, r, q || r]), "#f0a08c", "head");
    },
    fin: (K, put, s, x, t) => {
      const o = put([s * (x - 0.03), 0.235, -0.02]);
      for (const [a, l] of [[0.75, 0.13], [0.2, 0.15], [-0.4, 0.12]]) K.tube(V(...o), V(s * Math.cos(a), Math.sin(a), -0.15).normalize(), [[-0.02, 0.012, 0.04], [0.05, 0.012, 0.05], [l - 0.03, 9e-3, 0.03], [l, 2e-3, 3e-3]], t.skin, "head");
    },
    pointy: (K, put, s, x, t) => {
      const o = put([s * (x - 0.02), 0.225, -0.015]);
      K.tube(V(...o), V(s * 0.8, 0.75, -0.1).normalize(), [[-0.03, 0.02, 0.04], [0.02, 0.024, 0.055], [0.07, 0.018, 0.038], [0.125, 2e-3, 3e-3]], t.skin, "head");
    },
    dial: (K, put, s, x, t) => {
      K.ball(put([s * x, 0.25, -0.01]), [0.03, 0.062, 0.062], t.lamp || "#d84131", "head", { e: 5 });
      K.ball(put([s * (x + 0.034), 0.25, -0.01]), [0.02, 0.035, 0.035], t.lamp || "#d84131", "head", { e: 4 });
    }
  };
  var SIZE = 0.94;
  var kept = /* @__PURE__ */ new Map();
  var once = (k, f) => {
    if (!kept.has(k)) kept.set(k, f());
    return kept.get(k);
  };
  var LO = [-0.46, -0.2, -0.36];
  var HI = [0.5, 0.8, 0.36];
  function head(K, { hat, quality }) {
    const { t } = K, o = K.rest.head.p, from = () => K.out.reduce((s, g) => s + g.attributes.position.count, 0), wide = t.wide, big = SIZE * (t.fat > 0 ? 1 + 0.06 * t.fat : 1), S = SKULLS[t.head] || skull(), out = (x, y, z, dx, dz) => {
      let r2 = 0.4;
      for (let i = 0; i < 14; i++) r2 -= S([x + dx * r2, y, z + dz * r2]);
      return r2;
    }, front = t.head ? (y) => out(0, y, 0, 0, 1) : () => 0.24, side = t.head ? out(0, 0.235, -0.015, 1, 0) + 0.012 : 0.283, at = new T.Matrix4().makeTranslation(o.x, o.y, o.z).multiply(new T.Matrix4().makeScale(wide * big, t.tall * SIZE, wide * SIZE)), v = V(), put = (p) => v.set(...p).applyMatrix4(at).toArray(), locks = t.hair !== "none" && (hat ? under(t.hair) : HAIRDOS[t.hair]);
    const n = K.n + 8, m = Math.max(9, n * 0.6 | 0), C = [0, 0.24, 0];
    K.sheet(n, m, (u, j) => {
      const p = (j / (m - 1) - 0.5) * Math.PI, q = (u - 0.25) * TAU, c = j && j < m - 1 ? Math.cos(p) : 0, d = [-Math.cos(q) * c, Math.sin(p), Math.sin(q) * c];
      let r2 = 0.25;
      for (let i = 0; i < 9; i++) r2 -= S(C.map((a, k) => a + d[k] * r2));
      return put(C.map((a, k) => a + d[k] * r2));
    }, (u, j, p) => {
      const x = (p[0] - o.x) / (wide * big), y = (p[1] - o.y) / (t.tall * SIZE);
      return p[2] > 0.01 ? spot(PAGE.face, U(x), W(y)) : spot(PAGE.face, x > 0 ? 0.985 : 0.015, clamp(W(y), 0.18, 0.86));
    }, "head");
    const r = t.nose, first = from();
    if (r) K.ball(put([0, 0.205, front(0.205)]), [0.034 * r, 0.029 * r, 0.036 * r], t.snout || t.skin, "head");
    K.bare = [first, from()];
    for (const s of t.ears === "none" ? [] : [-1, 1]) {
      if (EARS[t.ears]) {
        EARS[t.ears](K, put, s, side, t);
        continue;
      }
      K.ball(put([s * side, 0.235, -0.015]), [0.05, 0.066, 0.03], (u, j, p) => {
        const [x, y] = [(p[0] - put([s * side, 0, 0])[0]) / 0.05 * s, (p[1] - put([0, 0.235, 0])[1]) / 0.066];
        return spot(PAGE.face, 0.93 + x * 0.055, 0.09 + -y * 0.075);
      }, "head", { turn: [0, -s * 0.35, 0] });
    }
    const grown = (g, id) => K.net(g, at, (x, y, z, nx, nz, k) => spot(PAGE[k ? "nape" : "hair"], 0.5 + x / 0.96, 1 - (y + 0.16) / 0.96), "head", 0.35, (n2) => +(n2[2] < -0.2)), deep = (p) => S(p) + K.cell * 0.5;
    if (locks) grown(once(`hair ${t.hair} ${t.head} ${quality} ${!!hat}`, () => without(mesh(locks, LO, HI, t.hair === "ruff" ? Math.min(K.cell, 0.052) : K.cell), deep)));
    if (t.beard) K.net(once(`beard ${t.beard} ${quality}`, () => without(mesh(BEARDS[t.beard], LO, HI, K.cell * 0.85), deep)), at, (x, y, z, nx, nz, k) => k ? K.dye(t.whiskers || t.dye) : spot(PAGE.face, U(x), W(y)), "head", 0.6, (n2) => +(n2[2] < 0.1));
    if (t.hair === "rollers" && !hat) for (const [x, y, z, a] of [[0, 0.56, 0.1, 0], [-0.13, 0.53, 0.12, 0.45], [0.13, 0.53, 0.12, -0.45], [-0.235, 0.43, 0.06, 1.1], [0.235, 0.43, 0.06, -1.1], [-0.275, 0.31, 0.01, 1.45], [0.275, 0.31, 0.01, -1.45], [-0.27, 0.19, -0.03, 1.7], [0.27, 0.19, -0.03, -1.7], [0, 0.54, -0.1, 0], [-0.15, 0.47, -0.15, 0.6], [0.15, 0.47, -0.15, -0.6]]) K.ball(put([x, y, z]), [0.062, 0.046, 0.05], "#f29ab4", "head", { e: 3.2, turn: [0, 0, a] });
    if (t.stalks) for (const s of [-1, 1]) {
      K.tube(V(...put([s * 0.11, 0.47, 0])), V(s * 0.32, 1, 0).normalize(), [[0, 0.024], [0.05, 0.014], [0.11, 9e-3]], t.stalks, "head");
      K.ball(put([s * 0.158, 0.635, 0]), [0.028, 0.028, 0.028], t.stalks, "head", { rough: 0.4 });
    }
    if (t.bolts) for (const s of [-1, 1]) {
      K.ball(put([s * (side - 0.02), 0.03, -0.01]), [0.07, 0.017, 0.017], "#a7abb4", "head", { rough: 0.4 });
      K.ball(put([s * (side + 0.05), 0.03, -0.01]), [0.014, 0.034, 0.034], "#a7abb4", "head", { e: 5, rough: 0.4 });
    }
    if (t.bow && !hat) {
      const [x, y, z] = t.hair === "ponytail" ? [0.09, 0.615, -0.02] : [0, 0.58, 0.1];
      for (const s of [-1, 1]) K.ball(put([x + s * 0.058, y + 0.012, z]), [0.055, 0.04, 0.026], t.bow, "head", { turn: [0, 0, s * 0.45] });
      K.ball(put([x, y, z + 0.012]), [0.022, 0.024, 0.024], t.bow, "head");
    }
    if (t.earrings) for (const s of [-1, 1]) K.ball(put([s * 0.3, 0.155, 0.012]), [0.018, 0.018, 0.018], t.earrings, "head", { rough: 0.3 });
    K.put = put;
  }
  var FIST = melt(9e-3, egg([-0.02, 0, -6e-3], [0.054, 0.056, 0.044]), ...[0.043, 0.0145, -0.0145, -0.042].map((y, i) => egg([0.03 - i * 3e-3, y, 6e-3], [0.044, 0.0185, 0.046])), egg([4e-3, 0.056, 0.03], [0.05, 0.022, 0.026]), egg([-0.07, 0, -8e-3], [0.05, 0.036, 0.034]));
  var CREASE = [0.02, 0.885, 0.15, 0.1];
  var THUMB = [0.02, 0.02, 0.15, 0.12];
  function fists(K, quality, glove) {
    const geo = once("fist " + quality, () => mesh(FIST, [-0.14, -0.09, -0.08], [0.1, 0.1, 0.08], K.fist));
    for (const s of "lr") {
      const h = K.rest["hand_" + s].p, F = K.rest["middle_01_" + s].p.clone().sub(h).normalize(), up = K.rest["index_01_" + s].p.clone().sub(K.rest["pinky_01_" + s].p);
      up.addScaledVector(F, -up.dot(F)).normalize();
      const Z = up.clone().cross(F).multiplyScalar(s === "l" ? -1 : 1);
      K.net(geo, new T.Matrix4().makeBasis(F, up, Z).scale(V(HAND, HAND, HAND)).setPosition(h.clone().addScaledVector(F, 0.085 * HAND).addScaledVector(Z, 0.03 * HAND)), glove || ((x, y, z, nx, nz, k) => {
        if (k) return [THUMB[0] + THUMB[2] * clamp((x + 0.09) / 0.18, 0, 1), (THUMB[1] + THUMB[3] * clamp((z + 0.06) / 0.14, 0, 1)) / PAGE.tall];
        const f = clamp((nx * 0.8 + nz * 0.5) / 0.5, 0, 1);
        return [CREASE[0] + CREASE[2] * clamp((y + 0.062) / 0.124, 0, 1), (CREASE[1] + CREASE[3] * (1 - f)) / PAGE.tall];
      }), "hand_" + s, 0.9, (n, y) => +(n[1] > 0.62 && y > 0));
    }
  }
  var SKIN = { caucasian: ["#ffd8b8", "#ffdfc4", "#fbcfa8"], african: ["#b0713f", "#95592f", "#c4854f"], asian: ["#fcd8ac", "#f8cb98", "#ffe0ba"] };
  var IRIS = { blue: "#4a9ccc", green: "#4f9a58" };
  var DYE = { black: "#2a2426", brown: "#6b3f22", light: "#b0703a", blond: "#fbc53a", red: "#d8662c", grey: "#bdb7af", white: "#f4efe2", pink: "#f277b4", green: "#3f9a4d" };
  var MOODS = ["grin", "smile", "teeth", "oh", "frown", "mean", "jack", "skull", "grille"];
  function traits(look, l, chance, vary, o = {}) {
    const pick = (list, what) => list[Math.floor(chance(what) * list.length)], girl = l.sex === "f", race = vary && chance("race") < 0.4 ? chance("race") < 0.25 ? "african" : "asian" : look.toon?.race || "caucasian";
    const t = { girl, old: l.age > 0.74, kid: false, skin: pick(SKIN[race], "skin"), hair: "crop", mood: pick(["grin", "smile", "teeth"], "mood"), iris: girl ? IRIS[l.eye] : null, freckles: vary && chance("freckles") < 0.2 && race === "caucasian", wide: mix(0.97, 1.04, chance("wide")), tall: mix(0.97, 1.03, chance("tall")), eyes: mix(0.96, 1.06, chance("eyes")), nose: mix(0.9, 1.2, chance("nose")) * (girl ? 0.72 : 1), brow: mix(0.85, 1.15, chance("brow")), ...look.toon, ...o };
    if (t.hair !== "none" && !HAIRDOS[t.hair]) throw new Error(`toon.hair must be none or one of ${Object.keys(HAIRDOS).join(", ")}`);
    if (!MOODS.includes(t.mood)) throw new Error(`toon.mood must be one of ${MOODS.join(", ")}`);
    return t;
  }
  var Pen = class {
    // draws on one strip of the picture in metres, as seen from in front: x to their left, y up
    constructor(x, rect, size, [a, b], half) {
      Object.assign(this, { x, rect, size, a, b, half });
    }
    // half(y): how wide the body is there
    at([x, y]) {
      const [X, Y, w, h] = this.rect, k = clamp(x / this.half(y), -0.999, 0.999), a = Math.asin(Math.sign(k) * Math.abs(k) ** 1.15);
      return [(X + w * (0.5 + a / TAU)) * this.size, (Y + h * (y - this.a) / (this.b - this.a)) * this.size];
    }
    px(m) {
      return m * this.rect[2] * this.size / (TAU * this.half((this.a + this.b) / 2) * 0.92);
    }
    path(P, shut) {
      const { x } = this, q = [];
      for (let i = 0; i < P.length - (shut ? 0 : 1); i++) {
        const a = P[i], b = P[(i + 1) % P.length];
        for (let k = 0; k < 6; k++) q.push(this.at([mix(a[0], b[0], k / 6), mix(a[1], b[1], k / 6)]));
      }
      if (!shut) q.push(this.at(P.at(-1)));
      x.beginPath();
      q.forEach((p, i) => x[i ? "lineTo" : "moveTo"](...p));
      if (shut) x.closePath();
      return this;
    }
    line(P, w = 55e-4, c = INK) {
      this.path(P);
      Object.assign(this.x, { lineWidth: this.px(w), strokeStyle: c, lineCap: "round", lineJoin: "round" });
      this.x.stroke();
      return this;
    }
    poly(P, c, w = 55e-4) {
      this.path(P, true);
      this.x.fillStyle = c;
      this.x.fill();
      if (w) {
        Object.assign(this.x, { lineWidth: this.px(w), strokeStyle: INK, lineJoin: "round" });
        this.x.stroke();
      }
      return this;
    }
    round(x, y, r, c, w = 45e-4, q = 1, n = 18) {
      return this.poly(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r * q]), c, w);
    }
    star(x, y, r, c, n = 5, k = 0.45) {
      return this.poly(Array.from({ length: n * 2 }, (_, i) => [x + Math.sin(i / n * Math.PI) * r * (i % 2 ? k : 1), y + Math.cos(i / n * Math.PI) * r * (i % 2 ? k : 1)]), c, 4e-3);
    }
    shield(x, y, r, c) {
      return this.poly([[x - r * 0.8, y + r * 0.8], [x, y + r * 1.1], [x + r * 0.8, y + r * 0.8], [x + r * 0.75, y - r * 0.2], [x, y - r * 1.15], [x - r * 0.75, y - r * 0.2]], c, 45e-4);
    }
    box(x, y, w, h, c, l) {
      return this.poly([[x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2], [x - w / 2, y - h / 2]], c, l);
    }
    band(y, h, c, w = 55e-4) {
      const { x, size, rect: [X, , W_] } = this, a = this.at([0, y])[1], b = this.at([0, y - h])[1];
      x.fillStyle = c;
      x.fillRect(X * size, a, W_ * size, b - a);
      if (w) {
        x.fillStyle = INK;
        for (const k of [a, b]) x.fillRect(X * size, k - this.px(w) / 2, W_ * size, this.px(w));
      }
      return this;
    }
    // all the way round
  };
  function pattern(x, [X, Y, w, h], size, m, sx, sy) {
    const [kind, a, b, c] = m.includes("|") ? m.split("|") : ["plain", m];
    x.save();
    x.beginPath();
    x.rect(X * size, Y * size, w * size, h * size);
    x.clip();
    x.translate(X * size, Y * size);
    x.fillStyle = a;
    x.fillRect(0, 0, w * size, h * size);
    const Wd = w / sx, Hd = h / sy, turns = (d) => Wd / Math.max(1, Math.round(Wd / d));
    x.scale(sx * size, sy * size);
    const V_ = (d, t, col, o = 0) => {
      x.fillStyle = col;
      d = turns(d);
      for (let i = -d; i < Wd + d; i += d) x.fillRect(i + d * o - t / 2, 0, t, Hd);
    }, H_ = (d, t, col, o = 0) => {
      x.fillStyle = col;
      for (let i = 0; i < Hd + d; i += d) x.fillRect(0, i + d * o - t / 2, Wd, t);
    }, D_ = (d, f) => {
      const e = turns(d);
      let r = 0;
      for (let y = d * 0.3; y < Hd + d; y += d * 0.82, r++) for (let i = -e; i < Wd + e; i += e) f(i + r % 2 * e / 2, y);
    };
    if (kind === "stripe") V_(0.045, 0.021, b);
    else if (kind === "pin") V_(0.034, 45e-4, b);
    else if (kind === "hoops") H_(0.056, 0.028, b, 0.5);
    else if (kind === "check") {
      x.globalAlpha = 0.75;
      V_(0.036, 0.018, b);
      H_(0.036, 0.018, b);
    } else if (kind === "plaid") {
      x.globalAlpha = 0.55;
      V_(0.056, 0.024, b);
      H_(0.056, 0.024, b);
      x.globalAlpha = 0.85;
      V_(0.056, 5e-3, c || INK, 0.5);
      H_(0.056, 5e-3, c || INK, 0.5);
    } else if (kind === "dots") D_(0.046, (i, y) => {
      x.fillStyle = b;
      x.beginPath();
      x.arc(i, y, 0.0125, 0, 7);
      x.fill();
    });
    else if (kind === "wraps") {
      x.strokeStyle = b;
      x.lineWidth = 45e-4;
      for (let i = 0, y = 8e-3; y < Hd + 0.03; y += 0.031, i++) {
        x.beginPath();
        for (let k = 0; k <= 24; k++) x[k ? "lineTo" : "moveTo"](Wd * k / 24, y + Math.sin(k / 24 * TAU + i * 2.1) * 0.011);
        x.stroke();
      }
    } else if (kind === "fur") D_(0.05, (i, y) => {
      x.strokeStyle = b;
      x.lineWidth = 45e-4;
      x.lineCap = "round";
      x.beginPath();
      x.moveTo(i - 9e-3, y - 6e-3);
      x.lineTo(i, y + 9e-3);
      x.lineTo(i + 8e-3, y - 8e-3);
      x.stroke();
    });
    else if (kind === "scales") D_(0.044, (i, y) => {
      x.strokeStyle = b;
      x.lineWidth = 4e-3;
      x.beginPath();
      x.arc(i, y, 0.012, 0.3, 2.84);
      x.stroke();
    });
    else if (kind === "quilt") {
      x.strokeStyle = b;
      x.lineWidth = 42e-4;
      const d = turns(0.06);
      for (let i = -Hd * 2; i < Wd + Hd * 2; i += d) for (const s of [-1, 1]) {
        x.beginPath();
        x.moveTo(i, 0);
        x.lineTo(i + s * Hd, Hd);
        x.stroke();
      }
    } else if (kind === "flower") D_(0.068, (i, y) => {
      x.fillStyle = b;
      for (let k = 0; k < 5; k++) {
        x.beginPath();
        x.arc(i + Math.cos(k * TAU / 5) * 0.011, y + Math.sin(k * TAU / 5) * 0.011, 85e-4, 0, 7);
        x.fill();
      }
      x.fillStyle = c || "#ffba2e";
      x.beginPath();
      x.arc(i, y, 62e-4, 0, 7);
      x.fill();
    });
    x.restore();
  }
  function picture(t, wear, K, size) {
    const c = new OffscreenCanvas(size, Math.ceil(size * PAGE.tall)), x = c.getContext("2d");
    x.fillStyle = t.skin;
    x.fillRect(0, 0, c.width, c.height);
    face(x, t, size);
    const s = K.s, half = { top: (y) => K.wide?.top?.(y) || s.C, low: (y) => K.wide?.low?.(y) || s.H, sleeve: () => 0.05 * s.arm, leg: () => 0.06 * s.limb };
    for (const k of ["top", "low", "sleeve", "leg"]) {
      const r = PAGE[k], [a, b] = SPAN[k], w = wear[k], m = K.paint?.[k] || w?.m;
      if (!m) continue;
      const round = TAU * half[k]((a + b) / 2) * 0.92;
      pattern(x, r, size, m, r[2] / round, r[3] / Math.abs(b - a));
      const P = new Pen(x, r, size, [a, b], half[k]);
      x.save();
      x.beginPath();
      x.rect(r[0] * size, r[1] * size, r[2] * size, r[3] * size);
      x.clip();
      for (const f of K.lines?.[k] || []) f(P);
      w?.art?.(P, K);
      x.restore();
    }
    K.colours.forEach((col, i) => {
      x.fillStyle = col;
      x.fillRect(Math.floor(i / 16 * size), PAGE.plain[1] * size, Math.ceil(size / 16), Math.ceil(PAGE.plain[3] * size));
    });
    for (const k of ["hair", "nape"]) {
      const [X, Y, w, h] = PAGE[k];
      x.fillStyle = t.dye;
      x.fillRect(X * size, Y * size, w * size, h * size);
      if (t.hair !== "none") strands(x, t, k, size);
    }
    return c;
  }
  function strands(x, t, side, size) {
    const [X, Y] = PAGE[side], u = 0.5 / 0.96 * size, P = (a, b) => [X * size + (0.48 + a) * u, Y * size + (0.96 - b - 0.16) * u], dark = t.dye === DYE.black, col = dark ? "#6d6670" : "#" + new T.Color(t.dye).multiplyScalar(0.36).getHexString(), stroke = (a, b, c, w = 6e-3) => {
      x.beginPath();
      x.moveTo(...P(...a));
      x.quadraticCurveTo(...P(...b), ...P(...c));
      x.lineWidth = w * u;
      x.strokeStyle = col;
      x.stroke();
    };
    x.save();
    x.beginPath();
    x.rect(X * size, Y * size, 0.5 * size, 0.5 * size);
    x.clip();
    x.lineCap = "round";
    if (side === "nape") {
      for (let i = -2; i <= 2; i++) stroke([i * 0.06, 0.49], [i * 0.108, 0.36], [i * 0.1, 0.17], 5e-3);
      x.restore();
      return;
    }
    const S = { crop: [[-0.12, 0.44, -0.1, 0.5, -0.04, 0.54], [0.02, 0.44, 0.03, 0.5, 0.07, 0.54], [0.12, 0.43, 0.14, 0.48, 0.15, 0.51]], side: [[-0.14, 0.45, -0.15, 0.5, -0.11, 0.545], [-0.04, 0.44, 0.04, 0.52, 0.15, 0.53], [-0.05, 0.47, 0.03, 0.56, 0.13, 0.565], [0.06, 0.44, 0.13, 0.49, 0.2, 0.48]], slick: [[-0.13, 0.47, -0.12, 0.55, -0.04, 0.6], [-0.05, 0.47, -0.03, 0.55, 0.05, 0.6], [0.04, 0.47, 0.07, 0.54, 0.13, 0.58], [0.12, 0.46, 0.16, 0.5, 0.19, 0.52]], quiff: [[-0.16, 0.5, -0.2, 0.62, -0.12, 0.69], [-0.08, 0.5, -0.1, 0.62, -0.01, 0.66], [0, 0.5, 0.01, 0.6, 0.08, 0.63], [0.08, 0.49, 0.12, 0.55, 0.17, 0.56]], mop: [[-0.16, 0.43, -0.13, 0.5, -0.06, 0.53], [-0.05, 0.43, -0.01, 0.5, 0.04, 0.55], [0.08, 0.43, 0.09, 0.49, 0.06, 0.56], [0.17, 0.43, 0.17, 0.48, 0.13, 0.52]], bald: [], ponytail: [[-0.16, 0.45, -0.1, 0.5, 0.02, 0.53], [-0.02, 0.44, 0.06, 0.51, 0.11, 0.56], [0.1, 0.44, 0.14, 0.5, 0.13, 0.56], [0.2, 0.66, 0.3, 0.62, 0.33, 0.46], [0.17, 0.62, 0.26, 0.58, 0.3, 0.44]], bob: [[-0.17, 0.45, -0.13, 0.52, -0.05, 0.55], [-0.08, 0.45, 0.02, 0.55, 0.14, 0.54], [0, 0.45, 0.09, 0.52, 0.19, 0.49], [-0.27, 0.34, -0.29, 0.24, -0.32, 0.15], [0.27, 0.34, 0.29, 0.24, 0.32, 0.15]], long: [[0.17, 0.45, 0.13, 0.52, 0.05, 0.55], [0.08, 0.45, -0.02, 0.55, -0.14, 0.54], [-0.27, 0.34, -0.29, 0.2, -0.28, 0], [0.27, 0.34, 0.29, 0.2, 0.28, 0]], bun: [[-0.13, 0.44, -0.1, 0.5, -0.05, 0.54], [-0.02, 0.44, 0.05, 0.51, 0.13, 0.53], [0.08, 0.44, 0.14, 0.48, 0.19, 0.48], [-0.08, 0.59, -0.06, 0.65, -0.01, 0.69], [0.02, 0.58, 0.06, 0.63, 0.07, 0.67]], beehive: [[-0.17, 0.42, -0.19, 0.5, -0.13, 0.56], [-0.08, 0.41, -0.09, 0.5, -0.05, 0.57], [0.01, 0.41, 0.01, 0.5, 0.01, 0.57], [0.1, 0.41, 0.11, 0.5, 0.07, 0.57], [0.18, 0.42, 0.19, 0.5, 0.14, 0.56], [-0.09, 0.59, -0.09, 0.63, -0.06, 0.67], [0, 0.58, 0.01, 0.63, 0, 0.68], [0.09, 0.59, 0.09, 0.63, 0.06, 0.67]], curls: [], brain: [[0, 0.57, 0.012, 0.5, 0, 0.43], ...[-1, 1].flatMap((s) => [[s * 0.03, 0.52, s * 0.09, 0.56, s * 0.1, 0.5], [s * 0.1, 0.5, s * 0.04, 0.46, s * 0.1, 0.44], [s * 0.13, 0.55, s * 0.19, 0.53, s * 0.15, 0.48], [s * 0.16, 0.46, s * 0.22, 0.5, s * 0.24, 0.44], [s * 0.05, 0.57, s * 0.08, 0.6, s * 0.13, 0.57]])], ruff: [[-0.2, 0.42, -0.22, 0.46, -0.19, 0.5], [0.2, 0.42, 0.22, 0.46, 0.19, 0.5], [-0.1, 0.5, -0.1, 0.55, -0.05, 0.57], [0.1, 0.5, 0.1, 0.55, 0.05, 0.57], [-0.26, 0.2, -0.29, 0.16, -0.27, 0.1], [0.26, 0.2, 0.29, 0.16, 0.27, 0.1], [-0.13, 0.02, -0.12, -0.03, -0.08, -0.05], [0.13, 0.02, 0.12, -0.03, 0.08, -0.05]], shag: [[-0.16, 0.45, -0.16, 0.52, -0.1, 0.57], [-0.05, 0.45, -0.03, 0.53, 0.03, 0.58], [0.06, 0.45, 0.09, 0.52, 0.15, 0.54]], rollers: [[-0.1, 0.45, -0.08, 0.5, -0.05, 0.53], [0.1, 0.45, 0.08, 0.5, 0.05, 0.53]] }[t.hair] || [];
    for (const [a, b, c, d, e, f] of S) stroke([a, b], [c, d], [e, f]);
    x.restore();
  }
  var MARKS = {
    // things drawn on a face, under the eyes and mouth
    wraps: ({ path, ink }) => {
      for (const [a, b, c] of [[0.52, 0.5, 0.53], [0.47, 0.455, 0.44], [0.4, 0.42, 0.395], [0.35, 0.345, 0.37], [0.23, 0.215, 0.235], [0.165, 0.18, 0.15], [0.02, 0.035, 0.015], [-0.03, -0.02, -0.035]]) {
        path([-0.32, a], [0, b, 0.32, c]);
        ink(52e-4, "#8d7a58");
      }
      path([-0.3, 0.3], [-0.18, 0.33, -0.1, 0.42]);
      ink(52e-4, "#8d7a58");
      path([0.3, 0.1], [0.2, 0.06, 0.1, 0.02]);
      ink(52e-4, "#8d7a58");
    },
    stitch: ({ path, ink }) => {
      path([-0.19, 0.425], [-0.12, 0.405]);
      ink(55e-4);
      for (const a of [0, 1, 2]) {
        path([-0.183 + a * 0.024, 0.438 - a * 7e-3], [-0.176 + a * 0.024, 0.404 - a * 7e-3]);
        ink(45e-4);
      }
    },
    fringe: ({ path, fill, t }) => {
      path([-0.33, 0.56], ...Array.from({ length: 13 }, (_, i) => [-0.27 + i * 0.045, i % 2 ? 0.47 : 0.405 + i % 4 * 8e-3]), [0.33, 0.56]);
      fill(t.dye);
    },
    muzzle: ({ oval, fill, t }) => {
      oval(0, 0.1, 0.3, 0.125);
      fill(t.pale);
    },
    mask: ({ path, fill, t }) => {
      path([0, 0.36], [0.05, 0.4, 0.11, 0.375], [0.19, 0.34, 0.17, 0.24], [0.24, 0.17, 0.2, 0.08], [0.12, -0.06, 0, -0.06], [-0.12, -0.06, -0.2, 0.08], [-0.24, 0.17, -0.17, 0.24], [-0.19, 0.34, -0.11, 0.375], [-0.05, 0.4, 0, 0.36]);
      fill(t.pale);
    },
    nostrils: ({ oval, fill, both_ }) => both_((s) => {
      oval(s * 0.022, 0.2, 75e-4, 0.0105, s * 0.5);
      fill(INK);
    }),
    scales: ({ x, X, Y, u, fill, low }) => {
      for (const [a, b, r] of [[-0.2, 0.38, 0.013], [-0.235, 0.33, 0.01], [0.2, 0.39, 0.011], [0.235, 0.34, 0.013], [0, 0.44, 0.012], [0.03, 0.465, 9e-3], [-0.035, 0.47, 0.01], [0.265, 0.22, 0.01], [-0.265, 0.23, 0.012], [-0.16, 0.42, 8e-3]]) {
        x.beginPath();
        x.ellipse(X(a), Y(b), r * u, r * 0.8 * u, 0, 0, 7);
        x.globalAlpha = 0.55;
        fill(low);
        x.globalAlpha = 1;
      }
    },
    ribs: ({ path, ink }) => {
      for (const s of [-1, 1]) for (const a of [0.09, 0.19, 0.27]) {
        path([s * a * 0.5, 0.52], [s * a * 1.25, 0.25, s * a * 0.5, -0.03]);
        ink(5e-3, "#a84a10");
      }
    },
    triangle: ({ path, fill, ink, t }) => {
      path([0, 0.245], [0.034, 0.185], [-0.034, 0.185], [0, 0.245]);
      fill(t.beak || INK);
      ink(55e-4);
    },
    hollow: ({ path, fill }) => {
      path([0, 0.225], [0.036, 0.185, 0.024, 0.168], [0.01, 0.168, 0, 0.184], [-0.01, 0.168, -0.024, 0.168], [-0.036, 0.185, 0, 0.225]);
      fill(INK);
    },
    seams: ({ path, ink }) => {
      path([0, 0.56], [0.012, 0.4, 0, 0.34]);
      ink(5e-3);
      for (const y of [0.37, 0.41, 0.45, 0.49]) {
        path([-0.014, y], [0.018, y + 6e-3]);
        ink(45e-4);
      }
      path([0.17, 0.1], [0.22, 0.07, 0.23, 0.02]);
      ink(5e-3);
      for (const [a, b] of [[0.178, 0.085], [0.205, 0.06], [0.215, 0.035]]) {
        path([a - 8e-3, b - 0.012], [a + 0.012, b + 0.01]);
        ink(45e-4);
      }
    },
    diamonds: ({ path, fill, both_ }) => both_((s) => {
      path([s * 0.085, 0.43], [s * 0.115, 0.29], [s * 0.085, 0.15], [s * 0.055, 0.29], [s * 0.085, 0.43]);
      fill("#5fb4d8");
    }),
    lips: ({ path, fill, ink }) => {
      path([-0.17, 0.19], [0, 0.09, 0.17, 0.19], [0.15, 0.015, 0, 0.012], [-0.15, 0.015, -0.17, 0.19]);
      fill("#d8332a");
      ink(55e-4);
    },
    rivets: ({ oval, fill, ink }) => {
      for (const a of [-0.22, 0.22]) for (const b of [0.06, 0.44]) {
        oval(a, b, 0.0105, 0.0105);
        fill("#c9ced8");
        ink(45e-4);
      }
    },
    rot: ({ oval, fill, ink, path }) => {
      path([0.1, 0.5], [0.13, 0.43, 0.18, 0.44], [0.24, 0.42, 0.22, 0.5], [0.16, 0.53, 0.1, 0.5]);
      fill("#e8909a");
      ink(5e-3);
      oval(-0.2, 0.1, 0.018, 0.012);
      fill("#8fa07c");
      oval(0.215, 0.12, 0.013, 0.01);
      fill("#8fa07c");
    },
    wart: ({ oval, fill, ink }) => {
      oval(0.115, 0.1, 9e-3, 9e-3);
      fill("#5b9a34");
      ink(4e-3);
    }
  };
  function face(x, t, size) {
    const u = size / PLANE, X = (v) => U(v) * size, Y = (v) => W(v) * size, tan = new T.Color(t.skin), blush = t.cheek || "#" + tan.clone().lerp(new T.Color("#f0503a"), 0.42).getHexString(), low = "#" + tan.clone().multiplyScalar(0.6).getHexString(), fill = (c) => {
      x.fillStyle = c;
      x.fill();
    }, ink = (w2 = 65e-4, c = INK) => {
      x.lineWidth = w2 * u;
      x.strokeStyle = c;
      x.stroke();
    }, oval = (a, b, r, s, turn = 0) => {
      x.beginPath();
      x.ellipse(X(a), Y(b), r * u, s * u, turn, 0, 7);
    }, path = (...P) => {
      x.beginPath();
      for (const p of P) p.length === 2 ? x[p === P[0] ? "moveTo" : "lineTo"](X(p[0]), Y(p[1])) : p.length === 4 ? x.quadraticCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3])) : x.bezierCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3]), X(p[4]), Y(p[5]));
    };
    x.lineCap = x.lineJoin = "round";
    const { mood, girl, old } = t, E = t.eyes, ex = 0.085, ey = 0.285, er = 0.042 * E, eh = 0.055 * E, both_ = (f) => {
      f(-1);
      f(1);
    };
    if (t.beard === "full") {
      path([-0.31, 0.3], [-0.24, 0.235, -0.12, 0.185], [-0.06, 0.2, 0, 0.2], [0.06, 0.2, 0.12, 0.185], [0.24, 0.235, 0.31, 0.3], [0.3, 0.05], [0.232, 0.015], [0.232, -0.07], [-0.232, -0.07], [-0.232, 0.015], [-0.3, 0.05]);
      fill(t.whiskers || t.dye);
    } else if (t.beard) {
      path([-0.036, 0.058], [0, 0.07, 0.036, 0.058], [0.06, 0.02, 0.05, -0.07], [-0.05, -0.07], [-0.06, 0.02, -0.036, 0.058]);
      fill(t.whiskers || t.dye);
    }
    for (const y of [-0.029, 0, 0.0285]) {
      const a = (CREASE[0] + CREASE[2] * (y + 0.062) / 0.124) * size;
      x.beginPath();
      x.moveTo(a, CREASE[1] * size);
      x.lineTo(a, (CREASE[1] + CREASE[3] * 0.62) * size);
      ink(62e-4);
    }
    {
      const q = (a, b) => [(THUMB[0] + THUMB[2] * (a + 0.09) / 0.18) * size, (THUMB[1] + THUMB[3] * (b + 0.06) / 0.14) * size];
      x.beginPath();
      x.moveTo(...q(-0.03, 2e-3));
      x.quadraticCurveTo(...q(0.03, -2e-3), ...q(0.052, 0.02));
      x.quadraticCurveTo(...q(0.06, 0.038), ...q(0.04, 0.05));
      ink(62e-4);
    }
    {
      const a = 0.93 * size, b = 0.09 * size, r = 0.03 * size;
      x.beginPath();
      x.arc(a, b, r * 0.85, -2.2, 1.5);
      ink(7e-3, low);
      x.beginPath();
      x.moveTo(a - r * 0.5, b);
      x.quadraticCurveTo(a + r * 0.5, b - r * 0.4, a + r * 0.2, b + r * 0.5);
      ink(6e-3, low);
    }
    if (t.cheeks !== false && t.beard !== "full") both_((s) => {
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
        const d = Math.hypot(i, j) / 6;
        if (d > 1) continue;
        x.beginPath();
        x.arc(X(s * 0.178 + (i + (j & 1) / 2) * 82e-4), Y(0.168 + j * 71e-4), 36e-4 * u * (1.08 - d * 0.6), 0, 7);
        fill(blush);
      }
    });
    for (const m of t.marks || []) MARKS[m]({ x, X, Y, u, t, fill, ink, oval, path, both_, low, tan });
    if (t.freckles) both_((s) => {
      for (const [a, b] of [[0.15, 0.205], [0.175, 0.19], [0.2, 0.205], [0.16, 0.175]]) {
        x.beginPath();
        x.arc(X(s * a), Y(b), 48e-4 * u, 0, 7);
        fill(low);
      }
    });
    if (t.mask) {
      path([-0.3, 0.32], [-0.16, 0.39, 0, 0.345], [0.16, 0.39, 0.3, 0.32], [0.31, 0.26, 0.2, 0.2], [0.09, 0.19, 0, 0.25], [-0.09, 0.19, -0.2, 0.2], [-0.31, 0.26, -0.3, 0.32]);
      fill("#2a2426");
    }
    if (t.rings) both_((s) => {
      oval(s * ex, ey - 4e-3, er * (t.rings[1] || 1.4), eh * (t.rings[1] || 1.4) * 0.95);
      fill(t.rings[0]);
      if (t.rings[2]) ink(68e-4);
    });
    if (t.third) {
      oval(0, 0.425, er * 0.9, er * 0.9);
      fill(t.white || "#fffefa");
      ink(68e-4);
      oval(0, 0.423, 0.017, 0.02);
      fill(INK);
      oval(7e-3, 0.432, 6e-3, 8e-3);
      fill("#fff");
    }
    if (!t.shades) both_((s) => {
      const px = s * ex - s * 7e-3, py = ey - 3e-3;
      oval(s * ex, ey, er, eh);
      fill(t.white || "#fffefa");
      x.save();
      x.clip();
      if (t.iris) {
        oval(px, py, 0.031 * E, 0.041 * E);
        fill(t.iris);
        ink(45e-4);
      }
      oval(px, py, (t.iris ? 0.02 : 0.024) * E, (t.iris ? 0.029 : 0.036) * E);
      fill(INK);
      oval(px + 9e-3, py + 0.016, 88e-4, 0.0115);
      fill("#fff");
      if (mood === "mean") {
        path([s * (ex - 0.07), ey + 0.012], [s * (ex + 0.07), ey + 0.044], [s * (ex + 0.07), ey + 0.1], [s * (ex - 0.07), ey + 0.1]);
        fill(t.mask ? "#2a2426" : t.skin);
        path([s * (ex - 0.07), ey + 0.012], [s * (ex + 0.07), ey + 0.044]);
        ink(9e-3);
      }
      x.restore();
      oval(s * ex, ey, er, eh);
      if (mood !== "mean") ink(68e-4);
      else {
        x.beginPath();
        x.ellipse(X(s * ex), Y(ey), er * u, eh * u, 0, s > 0 ? -0.55 : 0, s > 0 ? Math.PI : Math.PI + 0.55);
        ink(68e-4);
      }
      if (girl) {
        x.beginPath();
        x.ellipse(X(s * ex), Y(ey), er * u, eh * u, 0, s > 0 ? -2.3 : -2.75, s > 0 ? -0.4 : -0.85);
        ink(0.0105);
        for (const [a, l] of [[0.38, 0.022], [0.78, 0.024], [1.18, 0.02]]) {
          const q = [s * (ex + Math.cos(a) * er), ey + Math.sin(a) * eh];
          path(q, [q[0] + s * l * 0.55, q[1] + l * 0.3, q[0] + s * Math.cos(a * 0.8) * l, q[1] + Math.sin(a) * l + 4e-3]);
          ink(62e-4);
        }
      }
    });
    const dark = t.mask ? null : girl ? "#" + new T.Color(t.dye).multiplyScalar(0.35).getHexString() : ["#bdb7af", "#f4efe2"].includes(t.dye) ? "#9b958d" : t.dye === DYE.blond ? "#a8751c" : t.dye === DYE.black ? INK : t.dye;
    if (dark && t.brow) both_((s) => {
      const [a, b, c] = mood === "mean" ? [-0.012, 0.012, 0.02] : mood === "frown" ? [0.014, 6e-3, -0.014] : mood === "oh" ? [0.014, 0.026, 0.012] : [0, 0.014, -4e-3], h = (girl ? 55e-4 : 0.0125) * t.brow, y = ey + 0.082;
      path([s * (ex - 0.04), y + a - h * 0.4], [s * (ex - 5e-3), y + b + 0.022 + h, s * (ex + 0.046), y + c], [s * (ex - 2e-3), y + b + 0.012 - h, s * (ex - 0.04), y + a - h * 0.4]);
      fill(dark);
      ink(35e-4, dark);
    });
    if (t.nose) {
      const r = t.nose;
      x.beginPath();
      x.ellipse(X(0), Y(0.205), 0.034 * r * u, 0.029 * r * u, 0, -0.55, Math.PI + 0.75);
      ink(girl ? 52e-4 : 68e-4);
    }
    const w = girl ? 0.086 : 0.098, top = [[-w, 0.15], [0, 0.114, w, 0.15]], corner = (w2, y) => both_((s) => {
      path([s * (w2 - 2e-3), y - 0.011], [s * (w2 + 0.011), y + 1e-3, s * (w2 + 9e-3), y + 0.013]);
      ink(6e-3);
    }), chin = (y) => {
      path([-0.02, y], [0, y - 9e-3, 0.02, y]);
      ink(45e-4, low);
    };
    if (mood === "grin") {
      const m = () => path(...top, [w * 0.86, 0.046, 0, 0.04], [-w * 0.86, 0.046, -w, 0.15]);
      m();
      fill("#4a1216");
      x.save();
      x.clip();
      oval(0, 0.05, 0.048, 0.031);
      fill("#f0503f");
      path([-0.12, 0.2], [0.12, 0.2], [w * 0.93, 0.124], [0, 0.09, -w * 0.93, 0.124]);
      fill("#fffefa");
      if (t.fangs) {
        path([-0.12, 0.2], [0.12, 0.2], [w * 0.93, 0.124], [0, 0.09, -w * 0.93, 0.124]);
        fill("#4a1216");
        for (const [a, l] of t.fangs > 1 ? [[-0.07, 0.03], [-0.036, 0.034], [0, 0.034], [0.036, 0.034], [0.07, 0.03]] : [[-0.052, 0.046], [0.052, 0.046]]) {
          const y = 0.125 - 0.018 * (1 - (a / w) ** 2);
          path([a - 0.019, y + 0.012], [a + 0.019, y + 0.012], [a, y - l]);
          fill("#fffefa");
          ink(4e-3);
        }
      }
      x.restore();
      m();
      ink(68e-4);
      if (girl) {
        path(...top);
        ink(85e-4, "#d8382e");
      }
      corner(w, 0.15);
      chin(0.018);
    } else if (mood === "teeth") {
      const m = () => path([-0.094, 0.148], [0, 0.108, 0.094, 0.148], [0.074, 0.062, 0, 0.06], [-0.074, 0.062, -0.094, 0.148]);
      m();
      fill("#fffefa");
      ink(68e-4);
      if (girl) {
        path([-0.094, 0.148], [0, 0.108, 0.094, 0.148]);
        ink(95e-4, "#d8382e");
      }
      corner(0.094, 0.148);
      chin(0.032);
    } else if (mood === "jack") {
      path([-0.19, 0.165], [-0.12, 0.125], [-0.1, 0.145], [-0.07, 0.108], [-0.035, 0.1], [-0.035, 0.13], [0.035, 0.13], [0.035, 0.1], [0.07, 0.108], [0.1, 0.145], [0.12, 0.125], [0.19, 0.165], [0.16, 0.07, 0.075, 0.03], [0.07, 0.062], [0.02, 0.058], [0.02, 0.022], [-0.075, 0.03], [-0.16, 0.07, -0.19, 0.165]);
      fill("#2a1a14");
      ink(68e-4);
    } else if (mood === "skull") {
      path([-0.115, 0.118], [0, 0.088, 0.115, 0.118], [0.11, 0.03, 0, 0.018], [-0.11, 0.03, -0.115, 0.118]);
      fill("#fffefa");
      ink(68e-4);
      path([-0.112, 0.07], [0, 0.046, 0.112, 0.07]);
      ink(55e-4);
      for (const a of [-0.075, -0.038, 0, 0.038, 0.075]) {
        path([a, 0.104], [a * 0.95, 0.03]);
        ink(45e-4);
      }
    } else if (mood === "grille") {
      path([-0.115, 0.125], [0.115, 0.125], [0.115, 0.06], [-0.115, 0.06], [-0.115, 0.125]);
      fill("#fffefa");
      ink(85e-4);
      for (let i = -3; i <= 3; i++) {
        path([i * 0.029, 0.125], [i * 0.029, 0.06]);
        ink(6e-3);
      }
    } else if (mood === "smile") {
      path([-0.082, 0.13], [0, 0.068, 0.082, 0.13]);
      ink(girl ? 95e-4 : 75e-4, girl ? "#d8382e" : INK);
      corner(0.082, 0.13);
      chin(0.05);
    } else if (mood === "oh") {
      oval(0, 0.1, 0.021, 0.025);
      fill("#4a1216");
      ink(girl ? 9e-3 : 65e-4, girl ? "#d8382e" : INK);
      chin(0.048);
    } else if (mood === "mean") {
      path([-0.07, 0.108], [0.01, 0.078, 0.082, 0.132]);
      ink(78e-4);
      corner(0.082, 0.132);
      chin(0.05);
    } else {
      path([-0.05, 0.09], [0, 0.116, 0.05, 0.09]);
      ink(75e-4);
      chin(0.05);
    }
    if (old) {
      both_((s) => {
        path([s * 0.052, 0.19], [s * 0.108, 0.182, s * 0.122, 0.15]);
        ink(4e-3, low);
        path([s * (ex - 0.025), ey - eh - 0.012], [s * ex, ey - eh - 0.02, s * (ex + 0.03), ey - eh - 8e-3]);
        ink(4e-3, low);
      });
      for (const y of [0.42, 0.438]) {
        path([-0.055, y], [0, y + 9e-3, 0.055, y]);
        ink(4e-3, low);
      }
    }
    if (t.stubble && !t.beard) for (let i = 0; i < 80; i++) {
      const a = i * 2.4, r = Math.sqrt(i / 80), px = Math.cos(a) * r * 0.18, py = 0.07 + Math.sin(a) * r * 0.075;
      if (py > 0.06 && Math.abs(px) < 0.1) continue;
      x.beginPath();
      x.arc(X(px), Y(py), 26e-4 * u, 0, 7);
      fill(low);
    }
    if (t.moustache) {
      const hair = t.whiskers || t.dye;
      t.moustache === "thin" ? path([0, 0.166], [0.05, 0.182, 0.078, 0.15], [0.045, 0.16, 0, 0.152], [-0.045, 0.16, -0.078, 0.15], [-0.05, 0.182, 0, 0.166]) : t.moustache === "brush" ? path([0, 0.188], [0.055, 0.192, 0.088, 0.146], [0.045, 0.15, 0, 0.142], [-0.045, 0.15, -0.088, 0.146], [-0.055, 0.192, 0, 0.188]) : path([0, 0.18], [0.04, 0.2, 0.075, 0.168], [0.11, 0.14, 0.138, 0.178], [0.15, 0.128, 0.1, 0.122], [0.045, 0.118, 0, 0.148], [-0.045, 0.118, -0.1, 0.122], [-0.15, 0.128, -0.138, 0.178], [-0.11, 0.14, -0.075, 0.168], [-0.04, 0.2, 0, 0.18]);
      fill(hair);
      ink(5e-3);
    }
    if (t.glasses || t.shades) {
      const cat = t.glasses === "cat";
      both_((s) => {
        cat ? path([s * 0.02, 0.335], [s * 0.09, 0.345, s * 0.172, 0.375], [s * 0.165, 0.235, s * 0.088, 0.222], [s * 0.022, 0.225, s * 0.02, 0.335]) : t.shades ? path([s * 0.016, 0.34], [s * 0.09, 0.352, s * 0.168, 0.34], [s * 0.165, 0.228, s * 0.092, 0.224], [s * 0.022, 0.226, s * 0.016, 0.34]) : oval(s * ex, ey - 2e-3, 0.065, 0.065);
        if (t.glasses === "goggles") {
          fill("#8fd0e4");
          path([s * 0.06 + 0.012, 0.312], [s * 0.06 - 0.012, 0.262], [s * 0.06 + 6e-3, 0.262], [s * 0.06 + 0.03, 0.312]);
          fill("#e4f7fb");
          oval(s * ex, ey - 2e-3, 0.068, 0.066);
          ink(0.0125);
        } else if (t.shades) {
          fill("#1f1b20");
          path([s * 0.09 + 0.014, 0.325], [s * 0.09 - 0.014, 0.284], [s * 0.09 + 3e-3, 0.284], [s * 0.09 - 0.012, 0.246], [s * 0.09 + 0.024, 0.294], [s * 0.09 + 6e-3, 0.294], [s * 0.09 + 0.028, 0.325]);
          fill("#fffefa");
        } else ink(cat ? 0.012 : 0.0105);
        path([s * (cat || t.shades ? 0.165 : 0.15), 0.312], [s * 0.29, 0.325]);
        ink(0.0105);
      });
      path([-0.02, 0.302], [0, 0.314, 0.02, 0.302]);
      ink(0.0105);
    }
  }
  function finish(K) {
    const g = mergeGeometries(K.out);
    g.userData = { bare: K.bare, drawn: true };
    return g;
  }
  var GLASS = new T.MeshBasicMaterial({ color: "#d4eef7", transparent: true, opacity: 0.13, depthWrite: false });
  GLASS.name = "glass";
  GLASS.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vN, vE;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvN = normalize(normalMatrix * normal); vE = isPerspectiveMatrix(projectionMatrix) ? -mvPosition.xyz : vec3(0., 0., 1.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vN, vE;").replace("#include <opaque_fragment>", "#include <opaque_fragment>\n{ vec3 n_ = normalize(vN); float f_ = dot(n_, normalize(vE)); float e_ = fwidth(f_) + .001; float k_ = length(n_.xy - vec2(-.1, .02)), a_ = atan(n_.y - .02, -n_.x - .1); gl_FragColor = mix(gl_FragColor, vec4(1., 1., 1., .8), smoothstep(.05, .035, abs(k_ - .68)) * smoothstep(.0, .06, a_ - .25) * smoothstep(.0, .06, 1.25 - a_) * step(n_.x, 0.)); gl_FragColor = mix(vec4(.019, .012, .01, 1.), gl_FragColor, smoothstep(.27 - e_, .27 + e_, f_)); }");
  };
  var BOWL = new T.SphereGeometry(1, 28, 18);

  // mainstreet.js
  var T2 = __toESM(require_three());
  var V2 = (x = 0, y = 0, z = 0) => new T2.Vector3(x, y, z);
  var TAU2 = Math.PI * 2;
  var SPAN2 = { top: [0.67, 0.2], low: [0.42, 0.03], sleeve: [0, 0.27], leg: [0.34, 0.02] };
  var WHITE = "#fffaf0";
  var CREAM = "#fbeccb";
  var BLACK = "#2a2426";
  var NAVY = "#28477f";
  var BLUE = "#3f7fb8";
  var DENIM = "#4a7fa8";
  var RED = "#d84131";
  var TEAL = "#248886";
  var GOLD = "#ffba2e";
  var BROWN = "#7d4526";
  var LEATHER = "#a8622f";
  var PINK = "#f28aa6";
  var OLIVE = "#75804a";
  var KHAKI = "#c5ad78";
  var PALE = "#7a727c";
  function outline(K) {
    const { S, C, W: W2, H, up } = K.s, g = K.t.girl, d = (w, k, z = 0) => [w, w * (k + 0.1 * up), z];
    const L = curve(g ? [[0.67, ...d(0.036, 1)], [0.645, ...d(0.042, 1)], [0.625, ...d(0.066, 0.85)], [0.602, ...d(S * 0.93, 0.68)], [0.575, ...d(S, 0.76, 4e-3)], [0.53, ...d(C, 0.88, 0.012)], [0.47, ...d(mix(C, W2, 0.75), 0.86, 8e-3)], [0.42, ...d(W2, 0.86, 4e-3 + 0.02 * up)], [0.375, ...d(mix(W2, H, 0.62), 0.84, 0.012 * up)], [0.32, ...d(H, 0.84)], [0.28, ...d(H * 0.95, 0.84)], [0.25, ...d(H * 0.68, 0.9)], [0.238, ...d(H * 0.3, 1)]] : [[0.67, ...d(0.046, 1)], [0.645, ...d(0.052, 1)], [0.625, ...d(0.082, 0.85)], [0.602, ...d(S * 0.92, 0.68)], [0.575, ...d(S * 1.01, 0.72)], [0.52, ...d(C, 0.78, 4e-3)], [0.455, ...d(mix(C, W2, 0.55), 0.82, 4e-3 + 0.014 * up)], [0.39, ...d(W2, 0.84, 0.024 * up)], [0.34, ...d(mix(W2, H, 0.7), 0.84, 0.012 * up)], [0.3, ...d(H, 0.82)], [0.27, ...d(H * 0.92, 0.84)], [0.247, ...d(H * 0.62, 0.95)], [0.236, ...d(H * 0.25, 1)]], 5);
    return (y) => {
      let i = L.findIndex((r) => r[0] <= y);
      if (i < 0) i = L.length - 1;
      if (!i) return L[0].slice(1);
      const a = L[i - 1], b = L[i], t = (a[0] - y) / (a[0] - b[0] || 1);
      return [1, 2, 3].map((k) => mix(a[k], b[k], t));
    };
  }
  var between = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
  function dress(K, w, { hat, quality }) {
    const { rest, s, t } = K, at = outline(K), J = (n) => rest[n].p, wide = (y, off2 = 0) => {
      const [a2, b, z] = at(y);
      return [y, a2 + off2, b + off2, z];
    }, back = ["pelvis", "spine_01", "spine_02", "spine_03"], ys = back.map((n) => J(n).y), rows = { high: 9, mid10: 7, mid: 5, low: 4 }[quality];
    const turns = [ys[0] - 0.1, ys[1] + 0.01, ys[2] + 0.03, ys[3] + 0.1];
    const trunk = (x, y) => {
      if (y <= turns[0]) return [["pelvis", 1]];
      for (let i = 1; i < 4; i++) if (y < turns[i]) {
        const k = (y - turns[i - 1]) / (turns[i] - turns[i - 1]);
        return [[back[i - 1], 1 - k], [back[i], k]];
      }
      return [["spine_03", 1]];
    }, hipY = J("thigh_l").y;
    const loose = (x, y) => {
      const k = 0.92 * step(hipY + 0.05, hipY - 0.05, y), l = step(-0.075, 0.075, x);
      return [...trunk(x, y).map(([b, v]) => [b, v * (1 - k)]), ["thigh_l", k * l], ["thigh_r", k * (1 - l)]].filter((q) => q[1] > 1e-3).slice(0, 4);
    };
    const strip = (k, a2 = SPAN2[k]) => (u, y) => spot(PAGE[k], u, (y - a2[0]) / (a2[1] - a2[0])), top = w.top, low = w.low, knee = J("calf_l").y, L1 = 0.118, L2 = 0.108, wrist = L1 + L2;
    K.wide = {};
    K.lines = {};
    const line2 = (k, f) => (K.lines[k] ??= []).push(f);
    if (w.body) {
      const both3 = (f) => {
        f("l", 1);
        f("r", -1);
      };
      w.body(K, { J, trunk, both: both3, L1, L2, knee, t });
      fists(K, quality, w.glove);
      head(K, { hat: !!(hat && w.hat) && !w.hat.open, quality });
      if (hat) w.hat?.(K, w);
      return;
    }
    const legs = w.legs || {}, bare = legs.bare, R = (t.girl ? 0.046 : 0.057) * s.limb, lx = J("thigh_l").x, both2 = (f) => {
      f("l", 1);
      f("r", -1);
    }, leg = (q) => (x, y) => {
      const k = step(knee + 0.035, knee - 0.035, y), f = step(0.07, 0.045, y) * 0.5;
      return [["thigh_" + q, (1 - k) * (1 - f)], ["calf_" + q, k * (1 - f)], ["foot_" + q, f]].filter((v) => v[1] > 1e-3);
    }, drift = (y) => mix(J("foot_l").z, 0, (y - 0.07) / 0.2);
    const column = (q, m, P, paint, o) => K.stack(P.map(([y, r]) => [y, r, r, drift(y)]), paint, leg(q), { x: lx * m, e: 2, n: Math.max(7, K.n * 0.55 | 0), ...o }), hem = legs.hem ?? 0.052;
    if (legs.m) {
      const full = hem < 0.1, P = full ? [[0.345, 0.015], [0.335, 0.04], [0.312, lx], [0.25, lx + 2e-3], [0.18, R * 0.99], [0.11, R * 0.93], [hem, R * (legs.bell || 0.96)], [hem - 1e-3, R * 0.7]] : [[0.345, 0.015], [0.335, 0.04], [0.312, lx], [0.25, lx + 4e-3], [hem, R * 1.18], [hem - 1e-3, R * 0.8]];
      both2((q, m) => column(q, m, P, strip("leg")));
      K.stack([...between(legs.waist ?? 0.4, 0.25, rows).map((y) => wide(y, 5e-3)), wide(0.238, 0), [0.234, 0.01, 0.01]], strip("low"), trunk);
      if (!low) {
        K.paint = { low: legs.m };
        K.wide.low = (y) => wide(y, 5e-3)[1];
        if (!legs.ink) line2("low", (d) => d.line([[0, 0.37], [0, 0.245]], 45e-4));
        if (legs.pockets !== false) both2((q, m) => line2("low", (d) => d.line([[m * 0.06, 0.375], [m * 0.085, 0.335], [m * 0.12, 0.325]], 4e-3, legs.ink)));
      }
      if (legs.cuff) both2((q, m) => K.stack([[hem + 0.036, R * 0.9], [hem + 0.036, R * 1.12], [hem - 2e-3, R * 1.12], [hem - 2e-3, R * 0.8]].map(([y, r]) => [y, r, r, drift(y)]), legs.cuff, leg(q), { x: lx * m, e: 2, sharp: true, n: Math.max(7, K.n * 0.55 | 0) }));
    }
    if (!legs.m || hem > 0.1) {
      const r = (t.girl ? 0.034 : 0.04) * s.limb;
      both2((q, m) => {
        column(q, m, [[0.32, r * 1.15], [0.22, r * 1.1], [0.17, r], [0.12, r * 1.08], [0.04, r * 0.8]], bare || t.skin);
        if (w.sock) {
          const [c, y, trim] = w.sock;
          column(q, m, [[y - 0.01, r], [y, r * 1.2], [y - 0.02, r * 1.24], [y - 0.035, r * 1.2], [y - 0.04, r * 1.12], [0.04, r * 0.95]], c, { sharp: quality === "low" });
          if (trim) column(q, m, [[y - 6e-3, r * 1.2], [y - 6e-3, r * 1.29], [y - 0.02, r * 1.29], [y - 0.02, r * 1.2]], trim, { sharp: true });
        }
      });
    }
    {
      const { c = BLACK, kind = "shoe", sole, toe } = w.shoe || {}, heel = kind === "heel", boot = kind === "boot", big = heel ? 0.72 : t.girl ? 0.84 : t.kid ? 0.95 : 1, up = heel ? 0.022 : 0, m = { high: 13, mid10: 10, mid: 8, low: 7 }[quality], n = Math.max(8, K.n * 0.6 | 0), prof = (P, v) => {
        const i = Math.min(P.length - 2, v * (P.length - 1) | 0);
        return mix(P[i], P[i + 1], v * (P.length - 1) - i);
      };
      both2((q, side) => {
        const f = J("foot_" + q), a2 = side * (heel ? 0.3 : 0.42), put = (x, y, z) => [f.x + (x * Math.cos(a2) + z * Math.sin(a2)), y, f.z + (z * Math.cos(a2) - x * Math.sin(a2))], tie2 = (x, y, z) => {
          const k = 0.6 * step(0.05, 0.09, z - f.z);
          return [["foot_" + q, 1 - k], ["ball_" + q, k]];
        };
        const upper = (c2, W0, H0, z0, z1, grow, lift = 0) => K.sheet(n, m, (u, j) => {
          const v = (1 - Math.cos(j / (m - 1) * Math.PI)) / 2, an = u * TAU2, W1 = prof(W0, v) * big + grow * (j && j < m - 1), H1 = prof(H0, v) * big, x = Math.cos(an), y = Math.sin(an);
          return put(-Math.sign(x) * Math.abs(x) ** 0.85 * W1, lift + 0.013 + Math.max(0, up * (1 - v) + H1 * (0.5 + 0.5 * Math.sign(y) * Math.abs(y) ** 0.8)), mix(z0, z1, v) * big);
        }, c2, tie2, 0.4);
        if (heel) {
          upper(c, [0, 0.036, 0.038, 0.04, 0.044, 0.04, 0.02, 0], [0.02, 0.058, 0.05, 0.036, 0.034, 0.032, 0.024, 8e-3], -0.05, 0.14, 0);
          K.ball(put(0, 0.03, -0.03), [0.013, 0.018, 0.013], c, "foot_" + q, { e: 4, n: 7 });
        } else {
          upper(c, [0, 0.042, 0.05, 0.05, 0.055, 0.06, 0.058, 0.042, 0], [0.03, 0.07, 0.08, 0.074, 0.064, 0.06, 0.056, 0.044, 0.02], -0.058, 0.128, 0, 4e-3);
          if (sole) upper(sole, [0, 0.046, 0.054, 0.054, 0.059, 0.064, 0.062, 0.046, 0], [0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016, 0.016], -0.063, 0.134, 0);
          if (toe) upper(toe, [0, 0.03, 0.052, 0.06, 0.064, 0.062, 0.048, 0], [0.02, 0.05, 0.062, 0.064, 0.061, 0.05, 0.04, 0.015], 0.055, 0.131, 0, 4e-3);
        }
        if (boot) {
          const r = Math.max(R * 0.92, 0.045) * 1.1;
          column(q, side, [[w.shoe.top ?? 0.16, r * 0.8], [w.shoe.top ?? 0.16, r * 1.06], [(w.shoe.top ?? 0.16) - 0.022, r * 1.06], [0.09, r * 0.94], [0.04, r * 0.9]], c, { sharp: true });
        }
        if (kind === "skate") for (const z of [-0.03, 0.075]) for (const x of [-0.03, 0.03]) K.ball(put(x, 0.022, z), [0.013, 0.018, 0.018], RED, "foot_" + q, { n: 7 });
      });
    }
    const off = top.off ?? 4e-3, end = top.hem ?? 0.372, open = end < 0.36;
    K.wide.top = (y) => wide(y, off)[1];
    K.stack([...between(0.665, 0.58, 5).map((y) => wide(y, off * step(0.655, 0.6, y))), ...between(0.575, end, rows).map((y) => wide(y, off)), wide(end - 1e-3, off - 0.012), wide(end + 0.012, off - 0.022)], strip("top"), trunk);
    if (open) line2("top", (d) => d.band(end + 25e-4, 5e-3, top.ink || INK, 0));
    const len = (top.sleeve ?? 1) * (wrist + 6e-3), a = s.arm, skin = top.bare || t.skin;
    both2((q, m) => {
      const A = J("upperarm_" + q), D = J("lowerarm_" + q).clone().sub(A).normalize(), tie2 = (x, y, z) => {
        const v = (x - A.x) * D.x + (y - A.y) * D.y + (z - A.z) * D.z, k = step(L1 - 0.04, L1 + 0.04, v);
        return [["upperarm_" + q, 1 - k], ["lowerarm_" + q, k]].filter((e) => e[1] > 1e-3);
      }, thin = t.girl ? 0.82 : 1, r = 0.036 * a * thin;
      if (len < 0.2) K.tube(A, D, [[-0.045, 4e-3], [-0.036, r * 0.9], [0, r * 1.15], [0.06, r * 1.1], [L1, r], [wrist - 0.03, r * 0.92], [wrist + 0.01, r * 0.7]], skin, tie2);
      if (len > 0.02) {
        const p = top.puff || 0, R_ = 0.051 * a * thin;
        K.tube(A, D, [[-0.052, 4e-3], [-0.044, R_ * 0.62], [-0.018, R_ * (1 + p * 0.3)], [0.02, R_ * (1.08 + p)], ...len > 0.1 ? [[len * 0.5, R_ * 1.04]] : [], [len - 8e-3, R_ * (len > 0.1 ? 0.84 + (top.bell || 0) : 1.05 + p * 0.4)], [len, R_ * (len > 0.1 ? 0.82 + (top.bell || 0) : 1 + p * 0.2)], [len, R_ * 0.55]], strip("sleeve"), tie2);
        if (top.cuff) K.tube(A, D, [[len - (top.deep || 0.026), R_ * 0.8], [len - (top.deep || 0.026), R_ * (len > 0.1 ? 0.98 : 1.16 + p * 0.4)], [len + 3e-3, R_ * (len > 0.1 ? 0.98 : 1.16 + p * 0.4)], [len + 3e-3, R_ * 0.6]], top.cuff, tie2, { sharp: true });
      }
    });
    fists(K, quality, w.glove);
    if (low) {
      const y0 = low.waist ?? 0.41, y1 = low.hem ?? 0.2, o = low.off ?? 8e-3, fl = low.flare ?? 0.02, P = between(y0, y1, rows + 1).map((y) => {
        const [, a2, b, z] = wide(Math.max(y, 0.3), o), k = clamp((y0 - y) / (y0 - y1), 0, 1), g = fl * k ** (low.bow ?? 0.8);
        return [y, a2 + g, b + g * 0.9, z * (1 - k)];
      }), last = P.at(-1);
      K.wide.low = (y) => {
        const i = P.findIndex((p) => p[0] <= y);
        if (i < 1) return P[i < 0 ? P.length - 1 : 0][1];
        return mix(P[i - 1][1], P[i][1], (P[i - 1][0] - y) / (P[i - 1][0] - P[i][0]));
      };
      K.stack([...P, [y1 - 1e-3, last[1] - 0.012, last[2] - 0.012, last[3]], [y1 + 0.03, last[1] - 0.03, last[2] - 0.03, last[3]]], strip("low"), loose, { sharp: true, n: low.pleats ? Math.max(K.n, low.pleats * (K.n > 20 ? 4 : 2)) : K.n, e: 2.15, wave: low.pleats && ((u, y) => 1 + (low.deep ?? 0.035) * step(y0, y1, y) * Math.cos((u + 0.5) * TAU2 * low.pleats)) });
      line2("low", (d) => d.band(y1 + 25e-4, 5e-3, low.ink || INK, 0));
      if (low.pleats) line2("low", (d) => {
        const h = K.wide.low((y0 + y1) / 2);
        for (let i = 1; i < low.pleats; i++) {
          const u = (i + 0.5) / low.pleats - 0.5, X = d.rect[2] * d.size, f = (y) => [d.rect[0] * d.size + X * (0.5 + u), d.at([0, y])[1]];
          d.x.beginPath();
          d.x.moveTo(...f(mix(y0, y1, 0.3)));
          d.x.lineTo(...f(y1));
          d.x.lineWidth = d.px(42e-4);
          d.x.strokeStyle = low.ink || INK;
          d.x.stroke();
        }
      });
    }
    if (w.belt) {
      const [c, buckle, y = 0.388, h = 0.036, o = 6e-3] = w.belt, g = Math.max(off, legs.m ? 5e-3 : 0, low && !low.coat ? low.off ?? 8e-3 : 0) + o;
      K.stack([wide(y + h / 2, g - 0.014), wide(y + h / 2, g), wide(y, g + 1e-3), wide(y - h / 2, g), wide(y - h / 2, g - 0.014)], c, trunk, { sharp: true });
      if (buckle) {
        const [, , d, z] = wide(y, g), Y = K.Y(y);
        K.ball([0, Y, z + d], [0.025, 0.021, 8e-3], buckle, trunk, { e: 6 });
        K.ball([0, Y, z + d + 3e-3], [0.014, 0.011, 8e-3], c, trunk, { e: 6 });
      }
    }
    const front = (y, o = off) => {
      const [, , d, z] = wide(y, o);
      return z + d;
    }, U2 = { front, wide, trunk, both: both2, J, lx, box: (p, r, c, tie2 = trunk, o) => K.ball([p[0], K.Y(p[1]), p[2]], r, c, tie2, { e: 6, ...o }), ball: (p, r, c, tie2 = trunk, o) => K.ball([p[0], K.Y(p[1]), p[2]], r, c, tie2, o) };
    if (w.neck) K.stack([[0.67, 0.05, 0.05], [0.655, 0.066, 0.062, 4e-3], [0.632, 0.07, 0.066, 6e-3], [0.612, 0.062, 0.06, 6e-3]], w.neck, "spine_03");
    w.more?.(K, U2);
    head(K, { hat: !!(hat && w.hat) && !w.hat.open, quality });
    if (hat) w.hat?.(K, w);
  }
  var bow = (c, y = 0.612, k = 1) => (K, u) => {
    const z = u.front(y - 0.02) + 8e-3;
    for (const s of [-1, 1]) K.ball([s * 0.034 * k, K.Y(y), z], [0.034 * k, 0.024 * k, 0.014], c, "spine_03", { turn: [0, 0, s * 0.22], e: 2.6 });
    K.ball([0, K.Y(y), z + 8e-3], [0.013 * k, 0.015 * k, 0.012], c, "spine_03");
  };
  var scarf = (c, ends) => (K, u) => {
    K.stack([[0.652, 0.055, 0.055, 4e-3], [0.636, 0.088, 0.078, 6e-3], [0.614, 0.1, 0.082, 8e-3], [0.6, 0.08, 0.068, 6e-3]], c, "spine_03");
    const z = u.front(0.59) + 0.012;
    K.ball([0, K.Y(0.598), z], [0.018, 0.018, 0.014], c, "spine_03");
    if (ends) for (const s of [-1, 1]) K.ball([s * 0.024, K.Y(0.555), z - 4e-3], [0.02, 0.042, 0.01], c, "spine_03", { turn: [0, 0, s * 0.4], e: 2.4 });
  };
  var beads = (c) => (K, u) => {
    for (let i = -3; i <= 3; i++) K.ball([i * 0.017, K.Y(0.604 - 0.012 * Math.cos(i / 3)), u.front(0.602) - Math.abs(i) * 6e-3 + 4e-3], [0.01, 0.01, 0.01], c, "spine_03", { n: 7 });
  };
  var bag = (c, papers) => (K, u) => {
    const x = u.wide(0.3, 0)[1] + 0.035, z = 0.055, tie2 = "pelvis";
    if (papers) for (const [a, b] of [[-0.02, 0.05], [0.012, 0.058]]) u.box([x + a, 0.295 + b, z - 8e-3], [0.034, 0.03, 0.01], WHITE, tie2, { turn: [0, 0.3, a * 6] });
    u.box([x, 0.285, z], [0.066, 0.056, 0.032], c, tie2, { turn: [0, 0.35, 0] });
    u.box([x + 8e-3, 0.305, z + 0.012], [0.068, 0.034, 0.028], c, tie2, { turn: [0, 0.35, 0] });
  };
  var holster = (K, u) => {
    const x = u.wide(0.33, 0.01)[1];
    u.box([-x, 0.325, 0.01], [0.018, 0.05, 0.03], BROWN, "pelvis");
  };
  var all = (...f) => (K, u) => f.forEach((g) => g(K, u));
  var epaulettes = (c) => (K, u) => u.both((q, m) => K.ball([m * (K.s.S - 4e-3), K.Y(0.606), 0], [0.048, 0.018, 0.046], c, "clavicle_" + q));
  var collar = (d, c, k = 1, y = 0.612) => {
    for (const s of [-1, 1]) d.poly([[0, y], [s * 0.055, y + 0.02], [s * 0.068 * k, y - 0.012], [s * 0.03 * k, y - 0.036 * k]], c);
  };
  var peter = (d, c) => {
    for (const s of [-1, 1]) d.poly([[0, 0.606], [s * 0.03, 0.622], [s * 0.075, 0.615], [s * 0.078, 0.59], [s * 0.05, 0.572], [s * 0.014, 0.58]], c);
  };
  var tie = (d, c, end = 0.43) => d.poly([[-0.011, 0.592], [0.011, 0.592], [0.021, end + 0.03], [0, end], [-0.021, end + 0.03]], c, 45e-4).poly([[-0.017, 0.615], [0.017, 0.615], [0.011, 0.59], [-0.011, 0.59]], c, 45e-4);
  var buttons = (d, ys, c = INK, r = 85e-4, x = 0) => ys.forEach((y) => d.round(x, y, r, c, 35e-4));
  var pocket = (d, x, y, w = 0.05, h = 0.05, c, l = INK) => {
    if (c) d.box(x, y, w, h, c, 0);
    d.line([[x - w / 2, y + h / 2], [x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], 45e-4, l);
  };
  var flap = (d, x, y, w = 0.056, l = INK) => d.line([[x - w / 2, y], [x + w / 2, y + 4e-3]], 6e-3, l);
  var lapels = ({ shirt = WHITE, neck = NAVY, vest, lapel, v = 0.44, end = 0.3, ink = INK, dots = [0.415, 0.37], dot = INK, knot = true }) => (d) => {
    d.poly([[-0.075, 0.63], [0.075, 0.63], [4e-3, v - 0.012], [-4e-3, v - 0.012]], shirt, 0);
    if (vest) {
      d.poly([[-0.06, 0.56], [0, 0.5], [0.06, 0.56], [0.012, v - 0.015], [-0.012, v - 0.015]], vest, 45e-4);
    }
    if (neck) tie(d, neck, vest ? 0.5 : v + 6e-3);
    if (knot) collar(d, shirt, 0.72);
    for (const s of [-1, 1]) d.poly([[s * 0.056, 0.632], [s * 0.096, 0.588], [s * 0.066, 0.567], [s * 0.088, 0.552], [s * 3e-3, v - 0.01], [s * 0.026, 0.53]], lapel, 55e-4).line([[s * 0.096, 0.588], [s * 0.066, 0.567], [s * 0.088, 0.552]], 5e-3, ink).line([[s * 0.088, 0.552], [s * 3e-3, v - 0.01], [s * 0.056, 0.632]], 55e-4, ink);
    d.line([[0, v - 0.01], [2e-3, end + 0.03], [0.012, end]], 55e-4, ink);
    buttons(d, dots, dot, 85e-4, 0.012);
  };
  var suit = (m, o = {}) => ({ top: { m, off: 0.012, hem: 0.295, cuff: o.shirt || WHITE, deep: 0.012, ink: o.ink, art: (d, K) => {
    lapels({ lapel: o.lapel || m.split("|")[1] || m, ...o })(d);
    for (const s of [-1, 1]) flap(d, s * 0.072, 0.345, 0.055, o.ink);
    if (o.square) d.poly([[0.05, 0.53], [0.058, 0.546], [0.068, 0.534], [0.078, 0.548], [0.088, 0.53]], o.square, 4e-3);
    o.extra?.(d, K);
  } }, legs: { m: o.legs || m, ink: o.ink } });
  var labcoat = (c, o) => ({ top: { m: c, off: 0.013, hem: 0.37, art: (d) => {
    lapels({ lapel: c, end: 0.36, dots: [0.405], dot: "#d8d2c4", ...o })(d);
    o.extra?.(d);
  } }, low: { m: c, waist: 0.392, hem: 0.135, flare: 0.036, off: 0.014, coat: true, art: (d) => {
    d.poly([[6e-3, 0.135], [-0.034, 0.1], [0.046, 0.1]], o.legs, 0).line([[0, 0.42], [6e-3, 0.15], [0.016, 0.13]]);
    buttons(d, [0.35, 0.29, 0.235], "#d8d2c4", 85e-4, 0.016);
    for (const s of [-1, 1]) pocket(d, s * 0.082, 0.285, 0.062, 0.06);
  } }, legs: { m: o.legs, waist: 0.34, pockets: false } });
  var biker = (d, shirt = WHITE) => {
    d.poly([[-0.07, 0.635], [0.07, 0.635], [0.05, 0.3], [-0.05, 0.3]], shirt, 0).line([[-0.045, 0.61], [0, 0.592], [0.045, 0.61]], 45e-4);
    for (const s of [-1, 1]) {
      d.poly([[s * 0.05, 0.635], [s * 0.112, 0.6], [s * 0.1, 0.555], [s * 0.06, 0.5], [s * 0.042, 0.54]], BLACK, 0).line([[s * 0.05, 0.62], [s * 0.042, 0.54], [s * 0.06, 0.5], [s * 0.1, 0.555], [s * 0.112, 0.6], [s * 0.066, 0.59]], 45e-4, PALE).line([[s * 0.06, 0.5], [s * 0.05, 0.3]], 6e-3, "#c9c5cc").line([[s * 0.078, 0.44], [s * 0.108, 0.475]], 65e-4, "#c9c5cc");
      d.round(s * 0.1, 0.59, 5e-3, "#c9c5cc", 0).round(s * 0.078, 0.52, 5e-3, "#c9c5cc", 0);
    }
  };
  var braces = (d, c, x = 0.06, y = 0.4, gold = GOLD) => {
    for (const s of [-1, 1]) d.poly([[s * (x - 0.013), 0.635], [s * (x + 0.013), 0.635], [s * (x + 0.013), y], [s * (x - 0.013), y]], c, 5e-3);
    if (gold) for (const s of [-1, 1]) d.round(s * x, y + 8e-3, 0.012, gold, 45e-4);
  };
  var bib = (d, c, y = 0.53) => {
    braces(d, c, 0.058, y, 0);
    d.poly([[-0.075, y], [0.075, y], [0.092, 0.36], [-0.092, 0.36]], c);
    pocket(d, 0, 0.475, 0.072, 0.056);
    d.line([[-0.036, 0.488], [0.036, 0.488]], 45e-4);
    for (const s of [-1, 1]) d.round(s * 0.058, y - 8e-3, 0.012, GOLD, 45e-4);
  };
  var strap = (d, c) => {
    d.poly([[-0.082, 0.625], [-0.058, 0.635], [0.13, 0.37], [0.105, 0.36]], c, 5e-3);
  };
  var pens = (d, c) => {
    [[0.062, RED], [0.074, "#8fcf5a"]].forEach(([x, k]) => d.box(x, 0.555, 8e-3, 0.034, k, 35e-4));
    pocket(d, 0.07, 0.52, 0.048, 0.05, c);
  };
  var UP = 8e-3;
  var crown = (K, rows, c, { tip = (p) => p, ax = 1, az = 1, lean = [0, 0], y0 = 0.43, x = 0, z = 0, n = K.n, sharp } = {}) => {
    const M = new T2.Matrix4().makeTranslation(x, y0 + UP, z).multiply(new T2.Matrix4().makeRotationFromEuler(new T2.Euler(lean[0], 0, lean[1]))), v = V2(), R = sharp ? rows : curve(rows, K.k);
    return K.sheet(n, R.length, (u, j) => {
      const a = (u - 0.25) * TAU2, [r, y] = R[j];
      v.set(...tip([-Math.cos(a) * r * ax, y - y0, Math.sin(a) * r * az])).applyMatrix4(M);
      return K.put(v.toArray());
    }, typeof c === "string" ? c : (u, j) => c(u, R[j][1]), "head");
  };
  var knob = (K, p, r, c, o) => K.ball(K.put([p[0], p[1] + UP, p[2]]), r.map((v) => v * SIZE), c, "head", o);
  var visor = (K, c, { y = 0.425, z = 0.2, w = 0.185, d = 0.105, dip = 0.32 } = {}) => knob(K, [0, y, z], [w, 0.012, d], c, { turn: [dip, 0, 0], e: 2.3, n: Math.max(9, K.n * 0.8 | 0) });
  var dome = (a, b, y0, y1) => [0, 0.25, 0.5, 0.72, 0.9, 1].map((k) => [a * Math.sqrt(1 - k ** 2.3) + (k ? 0 : b), mix(y0, y1, k)]);
  var peaked = (c, badge, { band = BLACK, tall = 0.035, trim } = {}) => (K) => {
    crown(K, [[0.25, 0.405], [0.268, 0.408], [0.27, 0.43], [0.268, 0.46], [0.25, 0.462]], band, { sharp: true });
    crown(K, [[0.25, 0.452], [0.278, 0.462], [0.318, 0.505], [0.322, 0.53], [0.29, 0.552], [0.16, 0.566], [0, 0.568]], c, { tip: ([x, y, z]) => [x, y + tall * step(0, 0.3, z) * step(0.02, 0.1, y) - 0.012 * step(0, -0.3, z), z] });
    visor(K, BLACK);
    if (trim) crown(K, [[0.262, 0.452], [0.274, 0.452], [0.274, 0.464], [0.262, 0.464]], trim, { sharp: true });
    if (badge) knob(K, [0, 0.515 + tall * 0.62, 0.316], [0.036, 0.038, 0.014], badge, { e: 3, turn: [0.3, 0, 0] });
  };
  var brimmed = (c, { band = BLACK, brim = 0.35, tall = 0.62, curl = 0.02, dip = 0.012, base = 0.25, top = 0.2, pinch = 0.03, lean = [0, 0], flat } = {}) => (K) => {
    const tip = ([x, y, z]) => {
      const r = Math.hypot(x, z), k = step(0.24, brim, r);
      return [x, y + k * (curl * (x / brim) ** 2 * 4 - dip * step(0, 1, z / brim) - dip * 0.4), z];
    };
    crown(K, [[0.21, 0.432], [0.262, 0.428], [mix(0.262, brim, 0.5), 0.426], [brim, 0.43], [brim + 4e-3, 0.437], [brim, 0.444], [mix(0.262, brim, 0.5), 0.441], [0.25, 0.444], [0.21, 0.446]], c, { tip, lean, sharp: true, n: K.n + 4 });
    crown(K, [[base, 0.435], [base * 0.995, 0.47], [mix(base, top, 0.5), 0.54], [top, tall - 0.02], [top * 0.72, tall], [top * 0.3, tall - pinch * 0.7], [0, tall - pinch]], c, { lean, tip: flat ? void 0 : ([x, y, z]) => [x * (1 - 0.16 * step(0.06, 0.17, y) * step(-0.05, 0.2, z)), y, z] });
    if (band) crown(K, [[base * 0.97, 0.442], [base + 9e-3, 0.443], [base + 6e-3, 0.482], [base * 0.95, 0.484]], band, { sharp: true, lean });
  };
  var HATS = {
    tophat: brimmed(BLACK, { band: "#6b6570", brim: 0.325, tall: 0.735, base: 0.225, top: 0.238, pinch: 2e-3, curl: 0.028, flat: true }),
    cowboy: brimmed("#9a5a30", { brim: 0.365, tall: 0.635, curl: 0.03, dip: 0.03, top: 0.19, pinch: 0.05 }),
    fedora: brimmed("#a88450", { brim: 0.335, tall: 0.625, curl: 0.014, dip: 0.026, top: 0.185, pinch: 0.05 }),
    scout: brimmed("#8a8450", { band: BROWN, brim: 0.35, tall: 0.65, curl: 4e-3, dip: 4e-3, top: 0.11, pinch: 4e-3 }),
    police: peaked(NAVY, GOLD, { tall: 0.05, trim: GOLD }),
    mail: peaked(BLUE, GOLD, { tall: 0.03 }),
    milk: peaked(WHITE, RED, { band: NAVY, tall: 0.02 }),
    hard: (K) => {
      crown(K, [[0.24, 0.418], [0.318, 0.412], [0.322, 0.42], [0.288, 0.43], ...dome(0.284, 0, 0.44, 0.625)], "#ffc62e");
      knob(K, [0, 0.425, 0.24], [0.17, 0.01, 0.085], "#ffc62e", { turn: [0.15, 0, 0] });
      for (const x of [-0.075, 0, 0.075]) K.sheet(7, 8, (u, j) => {
        const a = mix(-0.95, 1.25, j / 7), q = u * TAU2, r = 0.021, R_ = 0.19 * Math.sqrt(Math.max(0.01, 1 - (x / 0.284) ** 2));
        return K.put([x + Math.cos(q) * r, 0.436 + Math.cos(a) * (R_ + 4e-3 + Math.sin(q) * 0.012), Math.sin(a) * (R_ + 0.092 + Math.sin(q) * 0.012)]);
      }, "#ffc62e", "head");
    },
    paper: (c = WHITE, trim = RED) => Object.assign((K) => {
      const on = { ax: 1.05, az: 0.6, z: 0.1, lean: [0.16, 0], y0: 0.545 }, up = 0.045;
      crown(K, [[0.15, 0.505], [0.172, 0.506], [0.182, 0.59], [0.176, 0.598], [0.16, 0.588], [0, 0.57]].map(([r, y]) => [r, y + up]), c, { ...on, sharp: true });
      crown(K, [[0.16, 0.53], [0.1795, 0.53], [0.1815, 0.553], [0.16, 0.553]].map(([r, y]) => [r, y + up]), trim, { ...on, sharp: true });
    }, { open: true }),
    beret: (K) => {
      crown(K, [[0.235, 0.425], [0.258, 0.43], [0.292, 0.46], [0.302, 0.49], [0.27, 0.525], [0.14, 0.55], [0, 0.553]], BLACK, { lean: [0.02, 0.22] });
      knob(K, [-0.09, 0.562, 0], [0.012, 0.024, 0.012], BLACK);
    },
    flat: (K) => {
      crown(K, [[0.235, 0.418], [0.262, 0.424], [0.284, 0.452], [0.282, 0.486], [0.24, 0.522], [0.12, 0.546], [0, 0.55]], "#8f6a42", { z: 0.014, lean: [0.05, 0] });
      visor(K, "#8f6a42", { y: 0.432, z: 0.215, w: 0.165, d: 0.085, dip: 0.2 });
      knob(K, [0, 0.553, 0.012], [0.02, 0.012, 0.02], "#6b4a2a");
    },
    thugcap: (K) => {
      crown(K, [[0.235, 0.418], [0.262, 0.424], [0.28, 0.452], [0.276, 0.48], [0.24, 0.512], [0.12, 0.534], [0, 0.538]], "#6a666e", { z: 0.014, lean: [0.05, 0] });
      visor(K, "#6a666e", { y: 0.432, z: 0.215, w: 0.165, d: 0.08, dip: 0.2 });
    },
    propeller: (K) => {
      crown(K, [[0.24, 0.412], ...dome(0.272, 0, 0.418, 0.6)], (u, y) => spot(PAGE.low, u, 0.5));
      visor(K, RED, { y: 0.425, z: 0.225, w: 0.16, d: 0.1, dip: 0.18 });
      knob(K, [0, 0.625, 0], [9e-3, 0.034, 9e-3], RED);
      knob(K, [0, 0.61, 0], [0.022, 0.014, 0.022], RED);
      for (const s of [-1, 1]) knob(K, [s * 0.075, 0.66, 0], [0.075, 7e-3, 0.024], GOLD, { turn: [s * 0.3, 0, 0] });
    },
    sou: (K) => {
      crown(K, [[0.24, 0.44], [0.27, 0.435], [0.335, 0.395], [0.34, 0.4], [0.275, 0.452], ...dome(0.262, 0, 0.455, 0.615)], "#ffc62e", { tip: ([x, y, z]) => [x, y - 0.07 * step(0.02, -0.3, z) * step(0.27, 0.335, Math.hypot(x, z)), z] });
    },
    sailor: (K) => crown(K, [[0.2, 0.425], [0.236, 0.43], [0.262, 0.5], [0.255, 0.508], [0.236, 0.492], [0.21, 0.52], [0.1, 0.55], [0, 0.555]], WHITE, { lean: [-0.04, -0.1], y0: 0.46 }),
    shako: (K) => {
      crown(K, [[0.22, 0.43], [0.238, 0.432], [0.252, 0.6], [0.246, 0.608], [0, 0.61]], WHITE, { sharp: true });
      crown(K, [[0.22, 0.432], [0.246, 0.433], [0.248, 0.458], [0.22, 0.458]], GOLD, { sharp: true });
      visor(K, BLACK, { y: 0.432, z: 0.2, w: 0.16, d: 0.085 });
      knob(K, [0, 0.53, 0.246], [0.034, 0.044, 0.012], GOLD, { e: 2.6 });
      knob(K, [0, 0.665, 0.17], [0.036, 0.062, 0.036], WHITE);
    },
    helmet: (K) => crown(K, [[0.24, 0.405], [0.292, 0.398], [0.3, 0.404], [0.288, 0.43], ...dome(0.28, 0, 0.44, 0.625)], OLIVE),
    bandana: (K) => {
      crown(K, [[0.24, 0.415], [0.27, 0.418], ...dome(0.268, 0, 0.43, 0.572)], BLACK);
      for (const [x, y, a] of [[0.31, 0.46, 0.7], [0.32, 0.39, -0.5]]) knob(K, [x, y, -0.06], [0.05, 0.024, 0.014], BLACK, { turn: [0, 0, a] });
      knob(K, [0.272, 0.43, -0.05], [0.022, 0.022, 0.02], BLACK);
    },
    beanie: (K) => {
      crown(K, [[0.24, 0.478], ...dome(0.262, 0, 0.48, 0.672)], BLACK);
      knob(K, [0, 0.674, 0], [0.05, 0.02, 0.05], BLACK);
      crown(K, [[0.24, 0.412], [0.276, 0.414], [0.282, 0.445], [0.276, 0.485], [0.24, 0.487]], BLACK);
    },
    headscarf: Object.assign((K) => {
      crown(K, [[0.25, 0.4], [0.276, 0.402], [0.276, 0.452], [0.25, 0.454]], PINK, { lean: [-0.42, 0], sharp: true, ax: 1.03, az: 1.1 });
      for (const s of [-1, 1]) knob(K, [s * 0.065, 0.625, 0.09], [0.062, 0.036, 0.02], PINK, { turn: [0, 0, s * 0.6] });
      knob(K, [0, 0.59, 0.1], [0.026, 0.026, 0.024], PINK);
    }, { open: true })
  };
  var shoe = (c, o) => ({ c, ...o });
  var pants = (m, o) => ({ m, ...o });
  var WEAR = {
    "plaid-salesman": { ...suit("plaid|#c8623a|#7a3a24|#f0c050", { neck: NAVY, lapel: "#c8623a", square: WHITE }) },
    mayor: { ...suit(BLACK, { neck: BLACK, vest: "#8d8890", ink: PALE, extra: (d) => {
      d.poly([[-0.12, 0.61], [-0.075, 0.632], [0.17, 0.37], [0.135, 0.32]], RED).round(0.092, 0.5, 0.026, GOLD, 5e-3).star(0.092, 0.5, 0.018, WHITE);
    } }), hat: HATS.tophat },
    banker: { ...suit("pin|#8a8d98|#c9ccd4", { neck: RED, lapel: "#8a8d98", square: WHITE }) },
    barber: { top: { m: WHITE, hem: 0.345, off: 9e-3, cuff: null, art: (d) => {
      const c = d;
      for (let i = -7; i <= 7; i++) if (i % 2) c.poly([[i * 0.0145 - 73e-4, 0.6], [i * 0.0145 + 73e-4, 0.6], [i * 0.0145 + 73e-4, 0.33], [i * 0.0145 - 73e-4, 0.33]], RED, 0);
      c.poly([[-0.055, 0.64], [0.055, 0.64], [0, 0.5]], WHITE, 0).line([[-0.062, 0.632], [0, 0.497], [0.062, 0.632]]).line([[0, 0.497], [0, 0.33]]);
      buttons(c, [0.47, 0.43, 0.39], BLACK);
      for (const s of [-1, 1]) c.line([[s * 0.112, 0.6], [s * 0.1, 0.54], [s * 0.118, 0.44]], 55e-4);
    } }, legs: pants(BLACK, { ink: PALE }), more: bow(BLACK) },
    doctor: { ...labcoat(WHITE, { shirt: "#a9d0e6", neck: BLACK, legs: BLACK, extra: (d) => pens(d, BLUE) }) },
    scientist: { toon: { glasses: "goggles", shades: false }, ...labcoat(WHITE, { shirt: "#ee8a34", neck: BLACK, legs: BLACK, extra: (d) => pocket(d, 0.07, 0.52, 0.048, 0.05) }), glove: "#6ab84e", shoe: shoe("#7d559f", { kind: "boot", top: 0.13 }) },
    mailman: { ...suit(BLUE, { neck: BLACK, lapel: BLUE, dot: GOLD, extra: (d) => {
      d.box(0.07, 0.545, 0.05, 0.014, GOLD, 4e-3);
      strap(d, LEATHER);
    } }), hat: HATS.mail, more: bag(LEATHER, true) },
    milkman: { top: { m: "pin|#fffaf0|#8ab8d8", off: 0.01, hem: 0.3, cuff: WHITE, deep: 0.014, art: (d) => {
      collar(d, WHITE);
      d.line([[0, 0.575], [0, 0.3]]);
      buttons(d, [0.52, 0.46, 0.4, 0.34], NAVY);
      pocket(d, 0.068, 0.5, 0.05, 0.05, WHITE);
    } }, legs: pants(WHITE), more: bow(BLACK), hat: HATS.milk },
    "construction-worker": { top: { m: "plaid|#e0502f|#8a2a20|#ffba2e", sleeve: 0.62, cuff: "#e0502f", art: (d) => {
      collar(d, "#e0502f");
      d.line([[0, 0.58], [0, 0.5]]);
      bib(d, DENIM);
    } }, legs: pants(DENIM, { waist: 0.42, cuff: "#7fa9c6" }), shoe: shoe(LEATHER, { sole: "#4a2c1a" }), hat: HATS.hard },
    fisherman: { top: { m: "#ffc62e", art: (d) => {
      collar(d, "#ffc62e");
      bib(d, "#4d7048", 0.545);
    } }, legs: pants("#4d7048", { waist: 0.43, bell: 0.9 }), shoe: shoe("#3d5c3a", { kind: "boot", top: 0.165, sole: "#263a26" }), hat: HATS.sou },
    "rock-singer": { ...suit("#e0a92e", { neck: BLACK, lapel: BLACK, legs: BLACK }), legs: pants(BLACK, { ink: PALE }) },
    beatnik: { top: { m: BLACK, hem: 0.335, off: 8e-3, ink: PALE }, neck: BLACK, legs: pants("#94806c"), hat: HATS.beret, more: (K, u) => {
      const z = u.front(0.5) + 8e-3;
      K.ball([0, K.Y(0.5), z], [0.024, 0.024, 7e-3], GOLD, "spine_03");
    } },
    cowboy: { top: { m: "#b5703c", hem: 0.325, off: 0.012, cuff: "#b5703c", art: (d) => {
      d.poly([[-0.05, 0.64], [0.05, 0.64], [0, 0.5]], CREAM, 0).line([[0, 0.5], [0, 0.32]]);
      for (const s of [-1, 1]) {
        d.line([[s * 0.055, 0.635], [0, 0.5]]);
        flap(d, s * 0.068, 0.505, 0.05);
        d.line([[s * 0.044, 0.505], [s * 0.068, 0.488], [s * 0.092, 0.507]], 45e-4);
      }
      buttons(d, [0.46, 0.41, 0.36], CREAM);
      d.star(0.07, 0.55, 0.024, GOLD);
    } }, legs: pants(BLACK, { ink: PALE }), belt: [BROWN, GOLD, 0.372, 0.036, -4e-3], more: all(scarf(WHITE, true), holster), shoe: shoe(BROWN, { kind: "boot", top: 0.13 }), hat: HATS.cowboy },
    grandpa: { top: { m: "#aeb4bd", art: (d) => {
      collar(d, WHITE, 0.8);
      braces(d, "#6e7480", 0.066, 0.39, 0);
      d.line([[0, 0.58], [0, 0.38]]);
    } }, legs: pants(BLACK, { ink: PALE }), more: all(bow(RED, 0.606, 1.15), (K, u) => {
      const z = u.front(0.47) + 0.03;
      u.box([0, 0.47, z], [0.07, 0.044, 0.03], "#8d9299", "spine_03");
      u.box([-0.04, 0.518, z], [0.018, 9e-3, 0.014], "#5d626a", "spine_03");
      K.ball([0, K.Y(0.468), z + 0.03], [0.034, 0.034, 0.016], "#5d626a", "spine_03", { e: 3 });
      K.ball([0, K.Y(0.468), z + 0.042], [0.021, 0.021, 0.01], "#a9dcec", "spine_03");
    }) },
    "polka-dot-girl": { top: { m: "dots|#2a2426|#fffaf0", sleeve: 0.3, puff: 0.45, art: (d) => peter(d, WHITE) }, low: { m: "dots|#2a2426|#fffaf0", hem: 0.165, flare: 0.062, ink: PALE }, belt: [BLACK, null, 0.405, 0.024], shoe: shoe(BLACK, { kind: "heel" }) },
    secretary: { top: { m: "#34303a", cuff: WHITE, deep: 0.014, art: (d) => {
      peter(d, WHITE);
      buttons(d, [0.555], WHITE, 7e-3);
    } }, low: { m: "#34303a", hem: 0.15, flare: 8e-3, ink: PALE }, belt: [TEAL, GOLD, 0.41, 0.028], shoe: shoe(BLACK, { kind: "heel" }) },
    housewife: { toon: { dye: "#fbc53a" }, top: { m: "quilt|#f6a5b8|#e07a94", off: 0.012, hem: 0.36, bell: 0.18, cuff: "#e98aa2", art: (d) => {
      d.poly([[-0.045, 0.64], [0.045, 0.64], [0, 0.5]], WHITE, 0);
      for (const s of [-1, 1]) d.poly([[s * 0.05, 0.635], [s * 0.085, 0.59], [s * 0.06, 0.53], [0, 0.465], [s * 0.02, 0.53]], "#e98aa2");
      d.line([[0, 0.465], [0, 0.36]]);
    } }, low: { m: "quilt|#f6a5b8|#e07a94", waist: 0.4, hem: 0.125, flare: 0.05, off: 0.014, art: (d) => {
      d.line([[0, 0.42], [0.012, 0.125]]);
      for (const s of [-1, 1]) pocket(d, s * 0.085, 0.285, 0.06, 0.056);
    } }, belt: ["#e07a94", null, 0.405, 0.03], more: (K, u) => bow("#e07a94", 0.405, 0.95)(K, { front: () => u.front(0.405, 0.012) }), shoe: shoe(PINK) },
    schoolteacher: { top: { m: "#a9adb8", off: 0.01, hem: 0.335, cuff: "#8b909d", deep: 0.018, art: (d) => {
      d.poly([[-0.045, 0.64], [0.045, 0.64], [0, 0.53]], WHITE, 0);
      collar(d, WHITE, 0.85);
      d.line([[-0.05, 0.6], [0, 0.525], [0.05, 0.6]]).line([[0, 0.525], [0, 0.33]]);
      buttons(d, [0.49, 0.45, 0.41, 0.37], WHITE, 75e-4, 8e-3);
      flap(d, -0.062, 0.4, 0.042);
      flap(d, 0.066, 0.4, 0.042);
    } }, low: { m: "#4b4853", waist: 0.38, hem: 0.14, flare: 6e-3, ink: PALE }, shoe: shoe(BLACK, { kind: "heel" }) },
    "poodle-skirt-girl": { top: { m: WHITE, sleeve: 0.33, puff: 0.2, cuff: WHITE, art: (d) => {
      d.line([[0, 0.575], [0, 0.42]]);
      buttons(d, [0.535, 0.485], WHITE, 65e-4);
    } }, low: { m: "#f58fae", hem: 0.145, flare: 0.155, bow: 1, pleats: 8, deep: 0.03, art: (d) => {
      const p = (x, y, r) => d.round(x, y, r, WHITE, 45e-4), c = "#fff";
      d.line([[0.03, 0.3], [-0.02, 0.27], [-0.05, 0.32], [-0.02, 0.36], [-0.045, 0.4]], 4e-3);
      for (const x of [0.058, 0.108]) d.poly([[x - 8e-3, 0.25], [x + 8e-3, 0.25], [x + 8e-3, 0.19], [x - 8e-3, 0.19]], WHITE, 45e-4);
      p(0.058, 0.19, 0.015);
      p(0.108, 0.19, 0.015);
      d.line([[0.122, 0.25], [0.142, 0.285]], 6e-3);
      p(0.144, 0.29, 0.015);
      p(0.082, 0.243, 0.03);
      p(0.112, 0.236, 0.024);
      d.poly([[0, 0.294], [0.044, 0.306], [0.044, 0.276], [4e-3, 0.28]], WHITE, 45e-4);
      p(0.05, 0.272, 0.02);
      p(0.05, 0.306, 0.022);
      d.round(0.028, 0.294, 42e-4, INK, 0).round(2e-3, 0.287, 5e-3, INK, 0);
      d.line([[0.036, 0.262], [0.064, 0.258]], 8e-3, RED);
    } }, belt: [BLACK, GOLD, 0.41, 0.032], sock: [WHITE, 0.105], shoe: shoe(WHITE, { sole: BLACK, toe: BLACK }), more: scarf(PINK, true) },
    carhop: { top: { m: "#e23b34", sleeve: 0.3, puff: 0.2, cuff: WHITE, art: (d) => {
      peter(d, WHITE);
      d.line([[0, 0.575], [0, 0.42]]);
      buttons(d, [0.535, 0.485], WHITE);
      d.box(0.064, 0.53, 0.044, 0.017, WHITE, 4e-3);
    } }, low: { m: "#e23b34", hem: 0.175, flare: 0.085, art: (d) => {
      d.poly([[-0.062, 0.42], [0.062, 0.42], [0.085, 0.3], [0.07, 0.235], [0.035, 0.212], [0, 0.206], [-0.035, 0.212], [-0.07, 0.235], [-0.085, 0.3]], WHITE).line([[-0.062, 0.27], [-0.04, 0.243], [0, 0.232], [0.04, 0.243], [0.062, 0.27]], 35e-4);
    } }, belt: [WHITE, null, 0.41, 0.026], sock: [WHITE, 0.12, RED], shoe: shoe(WHITE, { kind: "skate", sole: "#c9c5cc" }), hat: HATS.paper(WHITE, RED) },
    nurse: { top: { m: WHITE, sleeve: 0.34, puff: 0.1, cuff: WHITE, art: (d) => {
      collar(d, WHITE);
      d.line([[0, 0.575], [0, 0.4]]);
      buttons(d, [0.53, 0.475], "#8cc4da");
      pocket(d, 0.064, 0.52, 0.04, 0.04);
    } }, low: { m: WHITE, hem: 0.15, flare: 0.04, art: (d) => {
      d.line([[0, 0.42], [0, 0.15]]);
      for (const s of [-1, 1]) pocket(d, s * 0.07, 0.32, 0.048, 0.044);
      buttons(d, [0.35, 0.29, 0.23], "#8cc4da");
    } }, belt: ["#8cc4da", null, 0.41, 0.026], shoe: shoe(WHITE, { sole: "#b8b2a6" }), hat: HATS.paper(WHITE, "#8cc4da") },
    grandma: { top: { m: "#9477b4", off: 0.013, hem: 0.335, cuff: WHITE, deep: 0.014, art: (d) => {
      d.poly([[-0.03, 0.62], [0.03, 0.62], [0.024, 0.33], [-0.024, 0.33]], WHITE, 0);
      for (const s of [-1, 1]) d.line([[s * 0.03, 0.62], [s * 0.024, 0.33]]);
      buttons(d, [0.53, 0.47], WHITE, 7e-3);
      peter(d, WHITE);
      flap(d, -0.082, 0.39, 0.044);
      flap(d, 0.082, 0.39, 0.044);
    } }, low: { m: "#34303a", waist: 0.38, hem: 0.13, flare: 0.012, ink: PALE }, bare: "#ecd2b4", shoe: shoe(BLACK) },
    paperboy: { top: { m: CREAM, cuff: CREAM, art: (d) => {
      collar(d, CREAM);
      tie(d, NAVY, 0.47);
      d.line([[0, 0.47], [0, 0.37]], 4e-3);
      strap(d, "#dcc48f");
    } }, legs: pants("#6b4a30", { hem: 0.175 }), belt: [BLACK, GOLD, 0.385, 0.03], sock: [WHITE, 0.125], more: bag("#e2cc98", true), hat: HATS.flat },
    "propeller-kid": { top: { m: "hoops|#fffaf0|#d84131", sleeve: 0.36, cuff: "#d84131", deep: 0.012, art: (d) => braces(d, DENIM, 0.058, 0.4) }, legs: pants(DENIM, { hem: 0.16 }), sock: [WHITE, 0.11], hat: Object.assign((K, w) => {
      K.paint = { ...K.paint, low: "plain|" + DENIM };
      HATS.propeller(K);
    }, {}), panels: true },
    scout: { top: { m: KHAKI, sleeve: 0.42, cuff: KHAKI, art: (d) => {
      d.line([[0, 0.58], [0, 0.38]]);
      for (const s of [-1, 1]) {
        pocket(d, s * 0.064, 0.5, 0.048, 0.046);
        d.line([[s * 0.04, 0.512], [s * 0.064, 0.5], [s * 0.088, 0.512]], 4e-3);
      }
      buttons(d, [0.45, 0.41], "#8a6a3a", 7e-3);
      strap(d, LEATHER);
    } }, legs: pants("#66733e", { hem: 0.165 }), belt: [BROWN, GOLD, 0.385, 0.032], sock: ["#8c9560", 0.135], shoe: shoe(BROWN), more: all(scarf(RED, true), (K, u) => {
      const x = u.wide(0.3)[1] + 0.03;
      u.ball([x, 0.285, 0.05], [0.044, 0.05, 0.026], "#5f6b39", "pelvis");
      u.ball([x, 0.34, 0.05], [0.014, 0.014, 0.014], "#8d9299", "pelvis");
    }), hat: HATS.scout },
    majorette: { top: { m: "#d8362f", cuff: WHITE, off: 6e-3, art: (d) => {
      for (let i = 0; i < 4; i++) {
        const y = 0.56 - i * 0.042;
        d.line([[-0.05, y], [0.05, y]], 9e-3, GOLD);
        for (const s of [-1, 1]) d.round(s * 0.052, y, 8e-3, GOLD, 3e-3);
      }
      d.line([[0, 0.6], [0, 0.4]], 4e-3);
    } }, low: { m: WHITE, waist: 0.4, hem: 0.235, flare: 0.1, bow: 1, pleats: 11, deep: 0.035, art: (d) => d.band(0.262, 0.012, RED, 0) }, belt: [GOLD, null, 0.4, 0.022], shoe: shoe(WHITE, { kind: "boot", top: 0.165, sole: "#c9c5cc" }), neck: GOLD, more: epaulettes(GOLD), hat: HATS.shako },
    "hula-hoop-girl": { top: { m: "flower|#3f8fd0|#fffaf0", sleeve: 0, art: (d) => {
      peter(d, WHITE);
    } }, low: { m: "flower|#3f8fd0|#fffaf0", hem: 0.165, flare: 0.1, pleats: 7 }, belt: ["#2f74b0", null, 0.41, 0.024], sock: [WHITE, 0.1], shoe: shoe(BLACK) },
    soldier: { top: { m: OLIVE, hem: 0.3, off: 0.012, cuff: OLIVE, art: (d) => {
      collar(d, OLIVE);
      d.line([[0, 0.575], [0, 0.3]]);
      buttons(d, [0.53, 0.47], GOLD);
      for (const s of [-1, 1]) {
        pocket(d, s * 0.066, 0.5, 0.052, 0.052);
        d.line([[s * 0.04, 0.513], [s * 0.066, 0.5], [s * 0.092, 0.513]], 45e-4);
        flap(d, s * 0.075, 0.34, 0.054);
      }
    } }, legs: pants(OLIVE), belt: ["#c9b57a", GOLD, 0.4, 0.036, 4e-3], shoe: shoe("#5d3a22", { kind: "boot", top: 0.125, sole: "#2f1d12" }), hat: HATS.helmet },
    sailor: { top: { m: WHITE, hem: 0.345, off: 9e-3, cuff: NAVY, deep: 0.022, art: (d) => {
      d.poly([[-0.07, 0.64], [0.07, 0.64], [0, 0.5]], "#cfe2f0", 0);
      for (const s of [-1, 1]) d.poly([[s * 0.05, 0.64], [s * 0.105, 0.6], [s * 0.1, 0.56], [0, 0.478], [s * 0.012, 0.52]], NAVY).line([[s * 0.093, 0.598], [s * 0.088, 0.566], [s * 0.012, 0.497]], 4e-3, WHITE);
      d.poly([[-0.014, 0.49], [0.014, 0.49], [0.03, 0.4], [0, 0.425], [-0.03, 0.4]], BLACK);
    } }, legs: pants(WHITE, { bell: 1.22 }), hat: HATS.sailor },
    "police-officer": { top: { m: NAVY, off: 8e-3, art: (d) => {
      collar(d, NAVY);
      d.line([[0, 0.58], [0, 0.37]]);
      buttons(d, [0.55, 0.5, 0.45], GOLD);
      d.shield(0.072, 0.52, 0.032, GOLD);
      pocket(d, -0.07, 0.5, 0.054, 0.05);
      d.line([[-0.097, 0.513], [-0.07, 0.5], [-0.043, 0.513]], 45e-4);
    } }, legs: pants(NAVY), belt: [BLACK, GOLD, 0.388, 0.042], more: holster, hat: HATS.police },
    detective: { top: { m: "#bd9558", off: 0.015, hem: 0.37, cuff: "#a57f45", art: (d) => lapels({ lapel: "#bd9558", shirt: "#dfe6d4", neck: "#3c5a54", end: 0.36, dots: [0.41], dot: BROWN })(d) }, low: { m: "#bd9558", waist: 0.392, hem: 0.115, flare: 0.046, off: 0.016, coat: true, art: (d) => {
      d.poly([[6e-3, 0.13], [-0.03, 0.09], [0.044, 0.09]], BLACK, 0).line([[0, 0.42], [6e-3, 0.14], [0.016, 0.11]]);
      buttons(d, [0.33, 0.27], BROWN, 95e-4, 0.018);
      for (const s of [-1, 1]) d.line([[s * 0.075, 0.32], [s * 0.1, 0.275]], 75e-4);
    } }, legs: pants(BLACK, { waist: 0.34, pockets: false }), belt: ["#a57f45", BROWN, 0.392, 0.034], hat: HATS.fedora },
    greaser: { toon: { mood: "grin" }, top: { m: BLACK, off: 0.012, hem: 0.325, cuff: BLACK, ink: PALE, art: (d) => biker(d) }, legs: pants("#3f6f96", { cuff: "#93b6cf" }), belt: [BLACK, "#d8d4da", 0.37, 0.036, -4e-3], shoe: shoe(BLACK, { sole: WHITE, toe: WHITE }) },
    biker: { top: { m: BLACK, sleeve: 0, off: 0.012, hem: 0.34, ink: PALE, art: (d) => biker(d) }, legs: pants("#3f6f96", { cuff: "#93b6cf" }), belt: [BLACK, "#d8d4da", 0.37, 0.04, -2e-3], shoe: shoe(BLACK, { kind: "boot", top: 0.1 }), hat: HATS.bandana },
    "biker-lady": { top: { m: BLACK, off: 0.01, hem: 0.36, cuff: BLACK, ink: PALE, art: (d) => biker(d) }, legs: pants("#4a7fa8", { cuff: "#93b6cf" }), belt: [BLACK, "#d8d4da", 0.378, 0.034, 0], shoe: shoe(BLACK, { kind: "boot", top: 0.1 }), hat: HATS.headscarf },
    bandit: { top: { m: "hoops|#fffaf0|#2a2426", hem: 0.335, off: 8e-3 }, legs: pants(BLACK, { ink: PALE }), hat: HATS.beanie },
    thug: { toon: { mood: "smile", strong: 1, brow: 1.35 }, top: { m: BLACK, sleeve: 0.42, off: 4e-3, ink: PALE, art: (d) => {
      d.line([[-0.09, 0.53], [-0.05, 0.505], [-4e-3, 0.525], [4e-3, 0.525], [0.05, 0.505], [0.09, 0.53]], 45e-4, PALE).line([[0, 0.525], [0, 0.49]], 45e-4, PALE);
    } }, legs: pants("#3f6f96", { cuff: "#93b6cf" }), belt: [BROWN, "#d8d4da", 0.385, 0.04], shoe: shoe(BLACK), hat: HATS.thugcap }
  };
  function townsfolk(src, parent, t, id, { quality, hat }) {
    const w = WEAR[id.replace("mainstreet-", "")];
    if (!w) throw new Error(`${id} has no Main Street clothes. Give them some in mainstreet.js`);
    const rest = joints(src, parent, t), K = new Kit(Object.keys(src), rest, t, quality);
    K.wear = { top: w.top, low: w.low || w.legs, sleeve: { m: w.top?.sleeves || w.top?.m, art: w.top?.arm }, leg: w.legs || {} };
    if (w.bare) w.legs = { ...w.legs, bare: w.bare };
    dress(K, w, { hat, quality });
    if (w.panels && hat) {
      (K.lines.low ??= []).push((d) => {
        const [X, Y, W2, H] = d.rect.map((v) => v * d.size);
        ["#d84131", "#ffba2e", "#3f7fb8", "#d84131", "#ffba2e", "#3f7fb8"].forEach((c, i) => {
          d.x.fillStyle = c;
          d.x.fillRect(X + W2 * i / 6, Y + H * 0.46, W2 / 6 + 1, H * 0.08);
          d.x.fillStyle = INK;
          d.x.fillRect(X + W2 * i / 6 - d.size * 2e-3, Y + H * 0.46, d.size * 4e-3, H * 0.08);
        });
      });
    }
    return { rest, K, glass: hat && w.glass, geometry: finish(K), draw: (size) => picture(t, K.wear, K, size) };
  }

  // mainstreet-monsters.js
  var GAUZE = "wraps|#f3e6c4|#a08c64";
  var LINEN = "#f3e6c4";
  var STEEL = "#a3a9b5";
  var BONE = "#fbf0d2";
  var TIN = "#c3c8d2";
  var LIZARD = "#7cb53c";
  var STRAW = "#efc04a";
  var SUIT = "#c4c8d2";
  var tail = (c, k = 1) => (K) => {
    const P = [[0, 0.33, -0.07, 0.06], [0.03, 0.25, -0.13, 0.052], [0.1, 0.18, -0.17, 0.042], [0.18, 0.15, -0.17, 0.032], [0.25, 0.18, -0.15, 0.022], [0.29, 0.235, -0.13, 0.011], [0.297, 0.255, -0.127, 2e-3]], n = Math.max(7, K.n * 0.5 | 0);
    K.sheet(n, P.length, (u, j) => {
      const [x, y, z, r] = P[j], a = u * TAU2, q = P[Math.min(j + 1, 6)], p = P[Math.max(j - 1, 0)], D = V2(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), A = V2(0, 0, 1).cross(D).normalize(), B = D.clone().cross(A);
      return [x * k + (A.x * Math.cos(a) + B.x * Math.sin(a)) * r, K.Y(y) + (A.y * Math.cos(a) + B.y * Math.sin(a)) * r, z + (A.z * Math.cos(a) + B.z * Math.sin(a)) * r];
    }, c, "pelvis");
  };
  var cape = (out, inside, hem = 0.13) => (K, u) => {
    const rows = [[0.7, 0.2, 0.15], [0.655, 0.15, 0.12], [0.61, 0.13, 0.1], [0.55, 0.165, 0.13], [0.42, 0.19, 0.15], [0.28, 0.215, 0.175], [hem, 0.24, 0.2]], n = K.n + 6, tie2 = (x, y) => y > K.Y(0.56) ? [["spine_03", 1]] : y > K.Y(0.4) ? [["spine_03", step(K.Y(0.4), K.Y(0.56), y)], ["pelvis", 1 - step(K.Y(0.4), K.Y(0.56), y)]] : [["pelvis", 1]], shell = (c, a, b) => K.sheet(n, rows.length, (q, j) => {
      const [y, w, d] = rows[j], wide = j < 2 ? 2.35 : 1.85, t = q < 0.5 ? mix(-wide, wide, q * 2) : mix(wide, -wide, q * 2 - 1), g = q < 0.5 ? a : b;
      return [Math.sin(t) * (w + g), K.Y(y), -Math.cos(t) * (d + g) - 0.012];
    }, c, tie2);
    shell(out, 8e-3, 2e-3);
    shell(inside, 1e-3, -5e-3);
  };
  var collarRing = (c = TIN) => (K) => K.stack([[0.7, 0.16, 0.15], [0.7, 0.205, 0.195], [0.665, 0.215, 0.205], [0.63, 0.2, 0.19], [0.625, 0.13, 0.12]], c, "spine_03", { sharp: true, e: 2 });
  var bowl = { at: 0.26, r: 0.37 };
  var spacesuit = (c, trim, o = {}) => ({ top: { m: c, off: 0.014, hem: 0.36, cuff: trim, deep: 0.03, art: (d) => {
    for (const s of [-1, 1]) d.line([[s * 0.05, 0.6], [s * 0.06, 0.42]], 45e-4);
    o.art?.(d);
  } }, legs: pants(c, { cuff: trim }), belt: [o.belt || BROWN, GOLD, 0.388, 0.04], shoe: shoe(trim, { kind: "boot", top: 0.13 }), glove: trim, more: all(collarRing(o.ring || trim), ...o.more || []), glass: bowl });
  var rags = (d, y, c, skin) => {
    for (let i = -8; i <= 8; i++) d.poly([[i * 0.03 - 0.017, y - 4e-3], [i * 0.03, y + 0.03 + i % 3 * 6e-3], [i * 0.03 + 0.017, y - 4e-3]], skin, 45e-4);
  };
  var patch = (d, x, y, c, r = 0.026) => {
    d.poly([[x - r, y + r], [x + r * 0.9, y + r * 1.1], [x + r, y - r], [x - r * 1.1, y - r * 0.8]], c, 5e-3);
    for (const s of [-1, 1]) d.line([[x + s * r * 0.8, y + r * 1.3], [x + s * r * 0.8, y + r * 0.6]], 4e-3).line([[x + s * r * 0.8, y - r * 0.6], [x + s * r * 0.8, y - r * 1.3]], 4e-3);
  };
  var lower = (hat, d) => (K) => {
    const { put } = K;
    K.put = ([x, y, z]) => put([x, y - d, z]);
    hat(K);
    K.put = put;
  };
  var farmer = (plaid, o = {}) => ({ top: { m: plaid, cuff: o.cuff, deep: 0.045, art: (d) => {
    collar(d, plaid.split("|")[1]);
    bib(d, DENIM);
  } }, legs: pants(DENIM, { waist: 0.42, cuff: o.cuff || "#7fa9c6" }), ...o });
  function bones(K, { J, trunk, both: both2, L1, L2, knee }) {
    const c = BONE, dot = (p, r, tie2, e) => K.ball(p, Array.isArray(r) ? r : [r, r, r], c, tie2, { e }), rod = (a, b, r, tie2) => {
      const D = b.clone().sub(a), l = D.length();
      K.tube(a, D.normalize(), [[-8e-3, r * 1.1], [8e-3, r * 1.7], [0.032, r], [l - 0.032, r], [l - 8e-3, r * 1.6], [l + 8e-3, r * 1.1]], c, tie2);
    };
    K.stack([[0.66, 0.024, 0.024], [0.6, 0.022, 0.022], [0.5, 0.024, 0.024, -0.03], [0.4, 0.026, 0.026, -0.03], [0.33, 0.03, 0.03, -0.01]], c, trunk, { n: 8 });
    for (const [y, w, d] of [[0.575, 0.098, 0.062], [0.538, 0.112, 0.078], [0.5, 0.11, 0.08], [0.463, 0.092, 0.07]]) K.stack([[y + 0.012, w - 0.014, d - 0.014], [y + 0.012, w, d], [y - 0.012, w + 2e-3, d + 2e-3], [y - 0.012, w - 0.014, d - 0.014], [y + 0.012, w - 0.014, d - 0.014]], c, trunk, { sharp: true, tip: (p) => [p[0], p[1] - 0.018 * step(-0.05, 0.08, p[2]), p[2]] });
    dot([0, K.Y(0.52), 0.078], [0.017, 0.06, 0.012], trunk, 3);
    both2((q, m) => {
      dot([m * 0.052, K.Y(0.345), -4e-3], [0.058, 0.044, 0.036], "pelvis");
      const s = J("upperarm_" + q), e = J("lowerarm_" + q), h = J("hand_" + q), t = J("thigh_" + q), k = J("calf_" + q), f = J("foot_" + q);
      rod(V2(m * 0.012, s.y + 0.012, 0.045), s, 0.011, "clavicle_" + q);
      rod(s, e, 0.0165, "upperarm_" + q);
      rod(e, h.clone().lerp(e, 0.08), 0.0155, "lowerarm_" + q);
      rod(t, k, 0.02, "thigh_" + q);
      rod(k, f, 0.018, "calf_" + q);
      dot([k.x, k.y, k.z + 0.012], [0.026, 0.024, 0.02], "calf_" + q);
      for (const a of [-0.024, 0, 0.024]) K.ball([f.x + m * 0.022 + a, 0.02, f.z + 0.06], [0.013, 0.016, 0.075], c, "foot_" + q, { turn: [0, m * 0.35, 0] });
      dot([f.x, 0.028, f.z - 0.01], [0.036, 0.028, 0.036], "foot_" + q);
    });
    dot([0, K.Y(0.32), 0.012], [0.03, 0.026, 0.03], "pelvis");
  }
  function tin(K, { J, trunk, both: both2, L1, L2, t }) {
    const box = (p, r, c, tie2, e = 9) => K.ball([p[0], K.Y(p[1]), p[2]], r, c, tie2, { e, rough: 0.45, n: K.n > 9 ? 16 : 8 }), pipe = (a, b, r, tie2) => {
      const D = b.clone().sub(a), l = D.length();
      K.tube(a, D.normalize(), [[-0.01, r * 0.8], [-0.01, r], [l * 0.3, r], [l * 0.3, r * 1.18], [l * 0.5, r * 1.18], [l * 0.5, r], [l + 0.012, r], [l + 0.012, r * 0.8]], STEEL, tie2, { sharp: true });
    };
    K.stack([[0.67, 0.05, 0.05], [0.6, 0.05, 0.05]], "#7f8592", "spine_03");
    box([0, 0.475, 0], [0.142, 0.128, 0.098], STEEL, "spine_02");
    box([0, 0.335, 0], [0.118, 0.024, 0.08], "#7f8592", "pelvis");
    box([0, 0.49, 0.098], [0.112, 0.085, 8e-3], TIN, "spine_02");
    K.ball([-0.045, K.Y(0.525), 0.105], [0.05, 0.036, 8e-3], "#fff1c0", "spine_02", { e: 2.6 });
    K.ball([-0.036, K.Y(0.525), 0.112], [4e-3, 0.028, 5e-3], RED, "spine_02", { turn: [0, 0, -0.6] });
    for (const [x, y, c] of [[0.045, 0.54, RED], [0.08, 0.54, GOLD], [0.045, 0.505, GOLD], [0.08, 0.505, RED], [-0.07, 0.448, RED], [-0.035, 0.448, RED], [0, 0.448, GOLD]]) K.ball([x, K.Y(y), 0.106], [0.0135, 0.0135, 0.01], c, "spine_02", { rough: 0.3 });
    for (const x of [-1, 1]) for (const y of [0.38, 0.575]) K.ball([x * 0.122, K.Y(y), 0.095], [9e-3, 9e-3, 8e-3], "#7f8592", "spine_02");
    both2((q, m) => {
      const s = J("upperarm_" + q), e = J("lowerarm_" + q), h = J("hand_" + q), a = J("thigh_" + q), k = J("calf_" + q), f = J("foot_" + q);
      K.ball([s.x + m * 0.012, s.y, s.z], [0.046, 0.046, 0.046], "#7f8592", "upperarm_" + q);
      pipe(s, e, 0.032, "upperarm_" + q);
      pipe(e, h, 0.034, "lowerarm_" + q);
      pipe(a, k, 0.046, "thigh_" + q);
      pipe(k, V2(f.x, 0.05, f.z), 0.046, "calf_" + q);
      K.ball([f.x + m * 0.012, 0.034, f.z + 0.03], [0.062, 0.036, 0.092], RED, "foot_" + q, { e: 7, n: 14, rough: 0.45 });
    });
  }
  function tee(K) {
    knob(K, [0, 0.53, 0], [0.03, 0.02, 0.03], "#7f8592");
    knob(K, [0, 0.575, 0], [8e-3, 0.05, 8e-3], "#7f8592");
    knob(K, [0, 0.64, 0], [0.028, 0.028, 0.028], RED);
  }
  var nemes = (K) => {
    const stripe = (r, y) => Math.floor(y / 0.052) % 2 ? "#2f6fb0" : GOLD, W2 = K.n + 6;
    for (let i = 0; i < 9; i++) {
      const y0 = 0.09 + i * 0.052, y1 = y0 + 0.054, r = (y) => 0.3 * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (y - 0.3) / 0.275) ** 2)) + 0.085 * step(0.3, 0.08, y), front = (y) => y > 0.4 ? 1 : 0;
      for (const [a, b] of [[y0, y1]]) K.sheet(W2, 4, (u, j) => {
        const y = [a, a, b, b][j], q = [0.03, 0, 0, 0.03][j], R = r(y) - q, t = (u - 0.25) * TAU2, x = -Math.cos(t) * R, z = Math.sin(t) * R * 0.92;
        return K.put([x, y, front(y) ? z : Math.min(z, 0.06)]);
      }, i % 2 ? "#2f6fb0" : GOLD, "head");
    }
    crown(K, [[0.27, 0.388], [0.292, 0.388], [0.292, 0.425], [0.27, 0.425]], GOLD, { sharp: true });
    K.ball(K.put([0, 0.49, 0.285]), [0.024, 0.055, 0.024], GOLD, "head");
    K.ball(K.put([0, 0.53, 0.31]), [0.036, 0.034, 0.022], GOLD, "head");
    for (const s of [-1, 1]) K.ball(K.put([s * 0.013, 0.54, 0.332]), [6e-3, 6e-3, 5e-3], RED, "head");
  };
  var witchhat = (K) => {
    crown(K, [[0.2, 0.42], [0.27, 0.415], [0.41, 0.405], [0.415, 0.412], [0.41, 0.42], [0.27, 0.432], [0.2, 0.436]], BLACK, { sharp: true, lean: [-0.06, 0] });
    crown(K, [[0.252, 0.425], [0.235, 0.5], [0.185, 0.6], [0.13, 0.7], [0.08, 0.79], [0.04, 0.85], [0, 0.87]], BLACK, { lean: [-0.06, 0], tip: ([x, y, z]) => [x + 0.1 * step(0.2, 0.46, y) ** 2, y - 0.05 * step(0.3, 0.46, y), z] });
    crown(K, [[0.24, 0.43], [0.262, 0.432], [0.25, 0.49], [0.23, 0.49]], "#7d559f", { sharp: true, lean: [-0.06, 0] });
    knob(K, [0, 0.468, 0.262], [0.042, 0.036, 0.012], GOLD, { e: 6 });
    knob(K, [0, 0.468, 0.268], [0.024, 0.02, 0.012], "#7d559f", { e: 6 });
  };
  var strawhat = (c, band, brim = 0.4) => brimmed(c, { band, brim, tall: 0.6, curl: 4e-3, dip: 0.03, base: 0.25, top: 0.21, pinch: 0.01, flat: true });
  var daisy = (x, y, z, c = WHITE) => (K) => {
    for (let i = 0; i < 5; i++) knob(K, [x + Math.cos(i * TAU2 / 5) * 0.034, y + Math.sin(i * TAU2 / 5) * 0.034, z], [0.024, 0.024, 0.012], c);
    knob(K, [x, y, z + 0.01], [0.018, 0.018, 0.012], GOLD);
  };
  var ruffle = (K) => {
    K.stack([[0.655, 0.07, 0.07], [0.64, 0.16, 0.145], [0.618, 0.175, 0.16], [0.605, 0.07, 0.07]], WHITE, "spine_03", { sharp: true, n: Math.max(16, K.n * 2), wave: (u, y) => 1 + 0.05 * Math.cos(u * TAU2 * 12) });
  };
  Object.assign(WEAR, {
    frankenstein: { ...suit(BLACK, { neck: null, knot: false, shirt: "#6d6a72", ink: PALE, dot: PALE }) },
    vampire: { ...suit(BLACK, { neck: null, knot: true, ink: PALE, vest: "#4b4650", dot: PALE }), more: all(bow(BLACK), cape(BLACK, RED), (K, u) => {
      K.ball([0, K.Y(0.575), u.front(0.575) + 0.012], [0.013, 0.013, 8e-3], GOLD, "spine_03");
    }) },
    mummy: { top: { m: GAUZE, off: 4e-3 }, legs: pants(GAUZE, { pockets: false }), shoe: shoe(LINEN), more: (K, u) => {
      K.ball([u.wide(0.36)[1] + 5e-3, K.Y(0.31), 0.03], [0.012, 0.055, 0.02], LINEN, "pelvis", { turn: [0, 0, 0.2] });
    } },
    "pharaoh-mummy": { top: { m: GAUZE, off: 4e-3 }, legs: pants(GAUZE, { pockets: false }), shoe: shoe(LINEN), more: (K) => {
      for (const [y, r, c] of [[0.63, 0.085, GOLD], [0.617, 0.11, "#2f6fb0"], [0.603, 0.132, GOLD], [0.588, 0.15, "#2f6fb0"]]) K.stack([[y + 0.012, r - 0.03, r * 0.8 - 0.02], [y + 6e-3, r, r * 0.84], [y - 0.01, r + 0.012, r * 0.84 + 0.012], [y - 0.014, r - 0.02, r * 0.7]], c, "spine_03", { sharp: true });
    }, hat: nemes },
    "werewolf-teen": { top: { m: RED, sleeves: WHITE, off: 0.015, hem: 0.345, cuff: RED, deep: 0.03, art: (d) => {
      d.poly([[-0.045, 0.64], [0.045, 0.64], [0, 0.56]], WHITE, 0).line([[0, 0.56], [0, 0.35]]);
      buttons(d, [0.53, 0.48, 0.43], WHITE);
      d.band(0.372, 0.024, RED);
      d.band(0.364, 6e-3, WHITE, 0);
      d.line([[0.046, 0.545], [0.056, 0.5], [0.067, 0.53], [0.078, 0.5], [0.088, 0.545]], 95e-4, WHITE);
      for (const s of [-1, 1]) d.line([[s * 0.085, 0.44], [s * 0.062, 0.4]], 8e-3, WHITE);
    } }, legs: pants(DENIM, { cuff: "#93b6cf" }), shoe: shoe(BLACK, { sole: WHITE, toe: WHITE }), more: (K) => K.stack([[0.65, 0.075, 0.072], [0.632, 0.09, 0.085], [0.615, 0.086, 0.08]], RED, "spine_03") },
    "zombie-man": { top: { m: "plaid|#c8493a|#7a2a22|#e8d49a", hem: 0.335, off: 0.01, sleeve: 0.55, art: (d) => {
      collar(d, "#c8493a");
      d.line([[0, 0.58], [0, 0.34]]);
      buttons(d, [0.53, 0.47], WHITE);
      pocket(d, 0.07, 0.52, 0.05, 0.05);
      rags(d, 0.335, 0, "#46708f");
      patch(d, -0.075, 0.42, "#a9bf98", 0.02);
    } }, legs: pants("#46708f", { hem: 0.085, art: (d) => {
      d.poly([[-0.03, 0.2], [0.02, 0.215], [0.03, 0.165], [-0.02, 0.16]], "#a9bf98", 5e-3);
    } }), belt: null, shoe: shoe(BLACK) },
    "zombie-housewife": { top: { m: "dots|#cf3b30|#fff1dc", sleeve: 0.3, puff: 0.3, art: (d) => {
      peter(d, WHITE);
      patch(d, 0.07, 0.5, "#a9bf98", 0.016);
    } }, low: { m: "dots|#cf3b30|#fff1dc", hem: 0.155, flare: 0.075, art: (d) => {
      d.poly([[-0.06, 0.42], [0.06, 0.42], [0.085, 0.3], [0.06, 0.24], [0.02, 0.262], [-0.02, 0.232], [-0.07, 0.25], [-0.085, 0.3]], "#efe3c6", 5e-3);
      patch(d, 0.02, 0.33, "#b9ab86", 0.018);
      rags(d, 0.157, 0, "#a9bf98");
    } }, belt: ["#efe3c6", null, 0.41, 0.026], shoe: shoe(BLACK, { kind: "heel" }) },
    skeleton: { body: bones, glove: BONE },
    witch: { top: { m: BLACK, cuff: WHITE, deep: 0.02, ink: PALE, art: (d) => {
      peter(d, WHITE);
      d.line([[-0.1, 0.59], [0.08, 0.42]], 0.013, LEATHER).line([[0.1, 0.59], [-0.08, 0.42]], 0.013, LEATHER);
      d.round(0, 0.5, 0.013, GOLD);
    } }, low: { m: BLACK, hem: 0.14, flare: 0.055, ink: PALE }, belt: [BROWN, GOLD, 0.405, 0.028], shoe: shoe(BLACK, { kind: "heel" }), hat: witchhat },
    ghost: { top: { m: WHITE, off: 0.02, bell: 0.5, hem: 0.4 }, low: { m: WHITE, waist: 0.6, hem: 0.15, flare: 0.1, bow: 1.1, off: 0.02, pleats: 7, deep: 0.045, ink: "#b9b2a4" }, legs: { bare: WHITE }, shoe: shoe(RED, { sole: WHITE, toe: WHITE }), sock: [WHITE, 0.1], more: (K) => K.stack([[0.8, 0.2, 0.17], [0.72, 0.205, 0.175], [0.65, 0.175, 0.15], [0.59, 0.165, 0.13], [0.54, 0.15, 0.115]], WHITE, (x, y) => {
      const k = step(K.Y(0.6), K.Y(0.72), y);
      return [["head", k], ["spine_03", 1 - k]].filter((q) => q[1] > 1e-3);
    }), hat: (K) => {
      crown(K, [[0.24, 0.43], ...dome(0.268, 0, 0.432, 0.6)], RED, { lean: [0.03, 0.1] });
      visor(K, RED, { y: 0.435, z: 0.24, w: 0.165, d: 0.13, dip: 0.12 });
      knob(K, [-0.03, 0.61, 0], [0.022, 0.012, 0.022], WHITE);
    } },
    martian: spacesuit(SUIT, "#9ea4b2", { art: (d) => {
      d.box(0, 0.5, 0.1, 0.07, WHITE);
      d.round(-0.026, 0.51, 0.012, GOLD).round(4e-3, 0.51, 0.012, RED);
      d.line([[-0.035, 0.482], [0.034, 0.482]], 6e-3);
      d.round(0.032, 0.512, 9e-3, BLUE);
    } }),
    "red-martian": spacesuit("#2c7d78", "#ffc62e", { belt: LEATHER, art: (d) => {
      d.round(0, 0.5, 0.036, GOLD).round(0, 0.5, 0.022, "#ffe08a");
    } }),
    "brain-dome": { ...suit("stripe|#a9b0c4|#7583a6", { neck: RED, lapel: "#a9b0c4" }), more: collarRing(STEEL), glass: { at: 0.32, r: 0.4 } },
    "three-eyed-alien": { ...suit("pin|#7a4a30|#f0dcb0", { neck: null, shirt: "#a9d0e6", lapel: "#7a4a30" }), more: bow(NAVY), hat: (K) => {
      crown(K, [[0.2, 0.52], [0.27, 0.516], [0.34, 0.52], [0.35, 0.54], [0.335, 0.54], [0.27, 0.532], [0.2, 0.534]], BLACK, { sharp: true, tip: ([x, y, z]) => [x, y + 0.03 * (x / 0.34) ** 2, z] });
      crown(K, [[0.235, 0.525], [0.245, 0.56], [0.24, 0.64], [0.19, 0.7], [0.1, 0.725], [0, 0.73]], BLACK);
      crown(K, [[0.24, 0.53], [0.25, 0.53], [0.252, 0.57], [0.24, 0.57]], PALE, { sharp: true });
    } },
    "tin-robot": { body: tin, glove: STEEL, hat: tee },
    "swamp-lady": { top: { m: "flower|#5aa9dc|#fffaf0", sleeve: 0, art: (d) => {
      d.poly([[-0.06, 0.64], [0.06, 0.64], [0.045, 0.585], [0, 0.57], [-0.045, 0.585]], "#6f9f3e", 0).line([[-0.045, 0.585], [0, 0.57], [0.045, 0.585]]);
    } }, low: { m: "flower|#5aa9dc|#fffaf0", hem: 0.19, flare: 0.085 }, belt: ["#2f74b0", null, 0.41, 0.024], more: beads(WHITE), shoe: shoe("#2f74b0", { kind: "heel" }), hat: (K) => {
      strawhat("#e9c06a", "#3f8fd0")(K);
      daisy(0.1, 0.49, 0.262)(K);
    } },
    "lizard-mailman": { ...suit(BLUE, { neck: BLACK, lapel: BLUE, dot: GOLD, extra: (d) => strap(d, LEATHER) }), hat: HATS.mail, more: all(bag(LEATHER, true), tail(LIZARD, -1)) },
    "lizard-cook": { top: { m: WHITE, sleeve: 0.5, off: 0.01, hem: 0.35, art: (d) => {
      collar(d, WHITE);
      d.line([[0, 0.575], [0, 0.4]]);
      buttons(d, [0.53, 0.47], "#c9c5cc");
      pocket(d, 0.068, 0.51, 0.05, 0.05);
    } }, low: { m: WHITE, waist: 0.4, hem: 0.19, flare: 0.03, off: 0.016, coat: true, art: (d) => {
      d.poly([[0.07, 0.4], [0.115, 0.4], [0.12, 0.27], [0.075, 0.27]], WHITE);
      d.line([[0.078, 0.3], [0.116, 0.3]], 6e-3, RED).line([[0.077, 0.287], [0.117, 0.287]], 6e-3, RED);
    } }, legs: pants(BLACK, { ink: PALE }), belt: [WHITE, null, 0.4, 0.024], hat: Object.assign(lower(HATS.paper(WHITE, RED), 0.055), { open: true }), more: tail(LIZARD) },
    "lizard-businessman": { ...suit("#8a5230", { neck: RED, lapel: "#8a5230", square: WHITE }), hat: brimmed("#6e4326", { brim: 0.345, tall: 0.635, curl: 0.014, dip: 0.026, top: 0.19, pinch: 0.05 }), more: tail(LIZARD) },
    "lizard-lady": { top: { m: "flower|#f5cf3a|#fffaf0", sleeve: 0.28, puff: 0.15 }, low: { m: "flower|#f5cf3a|#fffaf0", hem: 0.16, flare: 0.105, pleats: 7 }, belt: [GOLD, null, 0.41, 0.026], more: all(beads(WHITE), tail(LIZARD)), shoe: shoe(BLACK, { kind: "heel" }), hat: (K) => {
      crown(K, [[0.235, 0.43], [0.27, 0.432], [0.29, 0.47], [0.27, 0.53], [0.14, 0.56], [0, 0.565]], "#f5cf3a");
      daisy(0.13, 0.485, 0.24, GOLD)(K);
    } },
    scarecrow: farmer("plaid|#cf4f2c|#7a3a24|#ffba2e", { cuff: STRAW, glove: "#d9a860", shoe: shoe(BLACK), hat: (K) => {
      strawhat("#a87a3e", BLACK, 0.37)(K);
      for (const [x, y, z, a] of [[0.3, 0.46, 0.1, -0.7], [-0.31, 0.455, 0.05, 0.8], [0.05, 0.61, 0.02, -0.3], [-0.08, 0.6, 0.03, 0.5], [0.24, 0.45, 0.24, -1]]) for (const b of [-0.25, 0, 0.25]) knob(K, [x + b * 0.05, y, z], [8e-3, 0.045, 8e-3], STRAW, { turn: [0, 0, a + b] });
    }, legs: pants(DENIM, { waist: 0.42, cuff: STRAW, art: (d) => {
      d.poly([[-0.03, 0.24], [0.02, 0.245], [0.022, 0.195], [-0.028, 0.19]], "#e8813a", 5e-3);
    } }) }),
    "pumpkin-head": farmer("plaid|#c8493a|#6a7a34|#ffba2e", { glove: "#5f8f3a", shoe: shoe("#7a4a2a", { sole: "#4a2c1a" }), hat: Object.assign((K) => {
      crown(K, [[0.07, 0.46], [0.055, 0.5], [0.042, 0.56], [0.05, 0.61], [0.03, 0.635], [0, 0.636]], "#5f8f3a", { tip: ([x, y, z]) => [x + 0.09 * step(0.05, 0.2, y), y, z] });
      for (const [x, y, a] of [[-0.1, 0.515, 0.5], [0.13, 0.52, -0.2]]) knob(K, [x, y, 0.03], [0.06, 0.012, 0.034], "#5f8f3a", { turn: [0.3, 0, a], e: 2.6 });
    }, { open: true }) }),
    yeti: { top: { m: "fur|#fffaf0|#b9c4cf", off: 8e-3, hem: 0.365 }, legs: pants("fur|#fffaf0|#b9c4cf", { waist: 0.43, pockets: false, ink: "#b9c4cf", bell: 1.15 }), glove: "#6fb3dc", shoe: shoe("#6fb3dc"), neck: WHITE },
    "evil-clown": { top: { m: "dots|#ffc845|#e8632c", off: 0.02, hem: 0.37, bell: 0.25, cuff: WHITE, deep: 0.03, art: (d) => {
      d.line([[0, 0.58], [0, 0.37]], 45e-4);
    } }, legs: pants("dots|#ffc845|#e8632c", { bell: 1.25, cuff: WHITE, pockets: false }), glove: WHITE, shoe: shoe(RED), more: all(ruffle, (K, u) => {
      for (const y of [0.55, 0.475, 0.4]) K.ball([0, K.Y(y), u.front(y, 0.02) + 8e-3], [0.03, 0.03, 0.022], RED, y > 0.5 ? "spine_03" : "spine_01");
    }), hat: (K) => {
      crown(K, [[0.15, 0.5], [0.19, 0.5], [0.195, 0.51], [0.15, 0.516]], RED, { sharp: true });
      crown(K, [[0.145, 0.505], [0.12, 0.6], [0.06, 0.68], [0, 0.69]], RED);
      crown(K, [[0.14, 0.515], [0.15, 0.516], [0.142, 0.55], [0.13, 0.55]], GOLD, { sharp: true });
      knob(K, [0, 0.72, 0], [0.045, 0.045, 0.045], GOLD);
    } }
  });
  return __toCommonJS(stdin_exports);
})();
return town
}
