// @ts-nocheck
// Copied by tools/sdk/import-vehicles.mjs. Do not edit: change the original and copy it again.
// With parts of three.js (MIT, Copyright 2010-2026 three.js authors) and meshoptimizer's decoder (MIT, Copyright 2016-2026 Arseny Kapoulkine).
/** The builder's own code for the picture of a vehicle. `view.ts` is what a game uses. */
export function makeEngine(__given) {
var vehicles = (() => {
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
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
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

  // given:three/addons/loaders/GLTFLoader.js
  var require_GLTFLoader = __commonJS({
    "given:three/addons/loaders/GLTFLoader.js"(exports, module) {
      module.exports = __given.more;
    }
  });

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    Blast: () => Blast,
    TANKS: () => TANKS,
    Tank: () => Tank,
    drawn: () => drawn,
    files: () => files,
    paint: () => paint
  });

  // tank.js
  var T4 = __toESM(require_three());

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

  // art.js
  var T = __toESM(require_three());

  // flat.js
  function comic(im, { holes, most = 1024 }) {
    const k = Math.min(1, most / Math.max(im.width, im.height)), W = Math.max(1, im.width * k | 0), H = Math.max(1, im.height * k | 0), N = W * H, u = Math.max(W, H) / 1024, x = new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true });
    x.drawImage(im, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    const Y = new Float32Array(N), C = [0, 1, 2, 3].map(() => new Float32Array(N));
    for (let i = 0; i < N; i++) {
      const r2 = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], y = Y[i] = 0.3 * r2 + 0.59 * g + 0.11 * b, w = (y + 12) ** 2;
      C[0][i] = r2 * w;
      C[1][i] = g * w;
      C[2][i] = b * w;
      C[3][i] = w;
    }
    const hue = [0, 2].map((c) => {
      const o = new Float32Array(N);
      for (let i = 0; i < N; i++) o[i] = 110 * (d[i * 4 + c] - Y[i]) / (Y[i] + 28);
      return o;
    }), cross = (step) => {
      const o = new Float32Array(N);
      for (let i = step; i < N; i++) {
        const h = Math.abs(hue[0][i] - hue[0][i - step]) + Math.abs(hue[1][i] - hue[1][i - step]);
        o[i] = 1 + 1.1 * Math.max(0, Math.abs(Y[i] - Y[i - step]) - 7) + 5 * Math.max(0, h - 1.6);
      }
      return o;
    }, across = cross(1), down = cross(W);
    for (let n = 0; n < 3; n++) {
      const a = -Math.SQRT2 / (48 * u * Math.sqrt(3) * 2 ** (2 - n) / Math.sqrt(63)), V3 = new Float32Array(N);
      for (let i = 0; i < N; i++) V3[i] = Math.exp(a * across[i]);
      for (const c of C) for (let y = 0; y < H; y++) {
        const o = y * W;
        for (let i = o + 1; i < o + W; i++) c[i] += V3[i] * (c[i - 1] - c[i]);
        for (let i = o + W - 2; i >= o; i--) c[i] += V3[i + 1] * (c[i + 1] - c[i]);
      }
      for (let i = 0; i < N; i++) V3[i] = Math.exp(a * down[i]);
      for (const c of C) {
        for (let i = W; i < N; i++) c[i] += V3[i] * (c[i - W] - c[i]);
        for (let i = N - W - 1; i >= 0; i--) c[i] += V3[i + W] * (c[i + W] - c[i]);
      }
    }
    const blur = (v, R) => {
      const t = new Float32Array(N), o = new Float32Array(N), n = 2 * R + 1;
      for (let y = 0; y < H; y++) {
        const a = y * W;
        let s2 = v[a] * R;
        for (let q = 0; q <= R; q++) s2 += v[a + Math.min(W - 1, q)];
        for (let q = 0; q < W; q++) {
          t[a + q] = s2 / n;
          s2 += v[a + Math.min(W - 1, q + R + 1)] - v[a + Math.max(0, q - R)];
        }
      }
      const s = new Float32Array(W);
      for (let q = -R; q <= R; q++) {
        const a = Math.min(H - 1, Math.max(0, q)) * W;
        for (let i = 0; i < W; i++) s[i] += t[a + i];
      }
      for (let y = 0; y < H; y++) {
        const a = Math.min(H - 1, y + R + 1) * W, b = Math.max(0, y - R) * W;
        for (let i = 0; i < W; i++) {
          o[y * W + i] = s[i] / n;
          s[i] += t[a + i] - t[b + i];
        }
      }
      return o;
    };
    const fine = u > 0.4 ? blur(Y, 1) : Y, soft = blur(blur(Y, Math.max(1, Math.round(2 * u))), Math.max(1, Math.round(2 * u))), wide = blur(blur(Y, Math.round(5 * u) || 1), Math.round(5 * u) || 1), pen = new Float32Array(N), out = new Uint8Array(N * 4), ramp = (v, a, b) => {
      v = Math.min(1, Math.max(0, (v - a) / (b - a)));
      return v * v * (3 - 2 * v);
    };
    for (let i = 0; i < N; i++) pen[i] = (fine[i] + 9) / (wide[i] + 9);
    const seen = new Uint8Array(N), least = 26 * u * u;
    for (let i = 0; i < N; i++) if (pen[i] < 0.8 && !seen[i]) {
      const S = [i];
      seen[i] = 1;
      for (let q = 0; q < S.length; q++) for (const j of [S[q] - 1, S[q] + 1, S[q] - W, S[q] + W]) if (j >= 0 && j < N && !seen[j] && pen[j] < 0.8) {
        seen[j] = 1;
        S.push(j);
      }
      if (S.length < least) for (const j of S) pen[j] = 1;
    }
    for (let i = 0; i < N; i++) {
      const w = C[3][i], f = [C[0][i] / w, C[1][i] / w, C[2][i] / w], y = 0.3 * f[0] + 0.59 * f[1] + 0.11 * f[2], tone = Math.log2(y + 14) * 2.1, flat = (2 ** ((Math.floor(tone) + ramp(tone % 1, 0.44, 0.56) + 0.1) / 2.1) - 14) / (y + 0.01), dark = 1 - ramp((soft[i] + 8) / (y + 8), 0.6, 0.68);
      for (let j = 0; j < 3; j++) out[i * 4 + j] = Math.min(255, Math.max(0, f[j] * flat) * (1 - dark * [0.42, 0.46, 0.36][j]));
      out[i * 4 + 3] = holes ? d[i * 4 + 3] : 255 * Math.min(1, Math.max(0, 0.5 + (pen[i] - 0.77) * 1.6));
    }
    return { data: out, width: W, height: H };
  }
  var PAINTS = 14;
  function toon(im, { holes, face, flipY }) {
    const k = Math.min(1, 512 / Math.max(im.width, im.height)), W = Math.max(1, im.width * k | 0), H = Math.max(1, im.height * k | 0), N = W * H, x = new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true });
    x.drawImage(im, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, F = [0, 1, 2].map(() => new Float32Array(N)), Y = new Float32Array(N);
    const blur = (v, R, o = new Float32Array(N)) => {
      const t = new Float32Array(N), n = 2 * R + 1;
      for (let y = 0; y < H; y++) {
        const a = y * W;
        let s = v[a] * R;
        for (let q = 0; q <= R; q++) s += v[a + Math.min(W - 1, q)];
        for (let q = 0; q < W; q++) {
          t[a + q] = s / n;
          s += v[a + Math.min(W - 1, q + R + 1)] - v[a + Math.max(0, q - R)];
        }
      }
      for (let q = 0; q < W; q++) {
        let s = t[q] * R;
        for (let y = 0; y <= R; y++) s += t[Math.min(H - 1, y) * W + q];
        for (let y = 0; y < H; y++) {
          o[y * W + q] = s / n;
          s += t[Math.min(H - 1, y + R + 1) * W + q] - t[Math.max(0, y - R) * W + q];
        }
      }
      return o;
    };
    for (let i = 0; i < N; i++) {
      const r2 = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], y = Y[i] = 0.3 * r2 + 0.59 * g + 0.11 * b;
      F[0][i] = 110 * (r2 - y) / (y + 28);
      F[1][i] = 110 * (b - y) / (y + 28);
      F[2][i] = 13 * Math.log2(y + 14);
    }
    const S = [];
    for (let i = 0; i < N; i += Math.max(1, N / 5e3 | 0)) S.push([F[0][i], F[1][i], F[2][i], i]);
    const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    let P = [S[S.length >> 1]];
    const D = S.map((s) => far(s, P[0]));
    while (P.length < PAINTS) {
      let b = 0;
      for (let i = 1; i < S.length; i++) if (D[i] > D[b]) b = i;
      if (D[b] < 110) break;
      P.push(S[b]);
      for (let i = 0; i < S.length; i++) D[i] = Math.min(D[i], far(S[i], S[b]));
    }
    const pick = (f2) => {
      let b = 0, e = 1e9;
      for (let c = 0; c < P.length; c++) {
        const q = far(f2, P[c]);
        if (q < e) {
          e = q;
          b = c;
        }
      }
      return b;
    };
    for (let n = 0; n < 7; n++) {
      const M = P.map(() => [0, 0, 0, 0]);
      for (const f2 of S) {
        const m = M[pick(f2)];
        m[0] += f2[0];
        m[1] += f2[1];
        m[2] += f2[2];
        m[3]++;
      }
      P = P.map((p, c) => M[c][3] ? M[c].slice(0, 3).map((v) => v / M[c][3]) : p);
    }
    const who = new Uint8Array(N), f = [0, 0, 0], tint = P.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < N; i++) {
      f[0] = F[0][i];
      f[1] = F[1][i];
      f[2] = F[2][i];
      const c = who[i] = pick(f), w = (Y[i] + 6) ** 2, t = tint[c];
      t[0] += d[i * 4] * w;
      t[1] += d[i * 4 + 1] * w;
      t[2] += d[i * 4 + 2] * w;
      t[3] += w;
    }
    const share = P.map((_, c) => {
      const v = new Float32Array(N);
      for (let i = 0; i < N; i++) v[i] = who[i] === c ? 1 : 0;
      return blur(blur(v, 2), 2);
    }), fine = blur(Y, 1), wide = blur(blur(Y, 4), 4), line2 = new Float32Array(N);
    for (let i = 0; i < N; i++) line2[i] = (fine[i] + 9) / (wide[i] + 9) < 0.62 ? 1 : 0;
    const seen = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (line2[i] && !seen[i]) {
      const q = [i];
      seen[i] = 1;
      for (let n = 0; n < q.length; n++) for (const j of [q[n] - 1, q[n] + 1, q[n] - W, q[n] + W]) if (j >= 0 && j < N && line2[j] && !seen[j]) {
        seen[j] = 1;
        q.push(j);
      }
      if (q.length < 14) for (const j of q) line2[j] = 0;
    }
    const pen = blur(line2, 1);
    const U = 2 * W, V3 = 2 * H, out = new Uint8Array(U * V3 * 4), kind = new Uint8Array(U * V3), paint2 = tint.map((t) => t.slice(0, 3).map((v) => v / (t[3] || 1)));
    for (let y = 0; y < V3; y++) for (let x2 = 0; x2 < U; x2++) {
      const a = Math.min(W - 1, Math.max(0, x2 - 1) >> 1), b = Math.min(H - 1, Math.max(0, y - 1) >> 1), a1 = Math.min(W - 1, a + 1), b1 = Math.min(H - 1, b + 1), u = x2 & 1 ? 0.25 : 0.75, v = y & 1 ? 0.25 : 0.75, i = b * W + a, j = b * W + a1, m = b1 * W + a, n = b1 * W + a1, mix = (z) => (z[i] * (1 - u) + z[j] * u) * (1 - v) + (z[m] * (1 - u) + z[n] * u) * v;
      let best = 0, top = -1;
      for (let c = 0; c < P.length; c++) {
        const z = share[c];
        if (z[i] + z[n] + z[j] + z[m] <= top) continue;
        const e = mix(z);
        if (e > top) {
          top = e;
          best = c;
        }
      }
      const o = (y * U + x2) * 4;
      kind[y * U + x2] = best;
      for (let q = 0; q < 3; q++) out[o + q] = paint2[best][q];
      out[o + 3] = holes ? d[i * 4 + 3] : 255 * Math.min(1, Math.max(0, 0.5 - (mix(pen) - 0.42) * 1.4));
    }
    if (face) {
      const m = new OffscreenCanvas(U, V3).getContext("2d", { willReadFrequently: true });
      for (const [a, b, c, mouth] of face) {
        m.fillStyle = m.strokeStyle = mouth ? "#ff0" : "#f00";
        m.beginPath();
        for (const [q, w] of [a, b, c]) m.lineTo(q * U, (flipY ? 1 - w : w) * V3);
        m.closePath();
        m.fill();
        m.stroke();
      }
      const M = m.getImageData(0, 0, U, V3).data;
      let x0 = U, x1 = 0, y0 = V3, y1 = 0;
      const votes = P.map(() => 0);
      for (let y = 0; y < V3; y++) for (let x2 = 0; x2 < U; x2++) if (M[(y * U + x2) * 4] > 99) {
        x0 = Math.min(x0, x2);
        x1 = Math.max(x1, x2);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        votes[who[Math.min(H - 1, y >> 1) * W + Math.min(W - 1, x2 >> 1)]] += 1;
      }
      const skin = votes.map((v, c) => [v * Math.min(1, (0.3 * paint2[c][0] + 0.59 * paint2[c][1] + 0.11 * paint2[c][2]) / 130) ** 2, c]).sort((a, b) => b[0] - a[0])[0][1], other = P.map((p) => (p[0] - P[skin][0]) ** 2 + (p[1] - P[skin][1]) ** 2 + 2.5 * (p[2] - P[skin][2]) ** 2 > 420);
      const lit = [];
      for (let y = y0; y <= y1; y += 2) for (let x2 = x0; x2 <= x1; x2 += 2) {
        const i = (y >> 1) * W + (x2 >> 1);
        if (M[(y * U + x2) * 4] > 99 && far([F[0][i], F[1][i], 0], [P[skin][0], P[skin][1], 0]) < 420) lit.push([Y[i], i]);
      }
      lit.sort((a, b) => a[0] - b[0]);
      const some = lit.slice(lit.length * 0.6 | 0, lit.length * 0.9 | 0);
      if (some.length > 20) {
        paint2[skin] = [0, 1, 2].map((q) => some.reduce((s, [, i]) => s + d[i * 4 + q], 0) / some.length);
        for (let i = 0; i < U * V3; i++) if (kind[i] === skin) for (let q = 0; q < 3; q++) out[i * 4 + q] = paint2[skin][q];
      }
      if (x1 > x0) {
        const w = x1 - x0 + 1, h = y1 - y0 + 1, c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
        c.drawImage(im, x0 / U * im.width, y0 / V3 * im.height, w / U * im.width, h / V3 * im.height, 0, 0, w, h);
        const e = c.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) L[i] = 0.3 * e[i * 4] + 0.59 * e[i * 4 + 1] + 0.11 * e[i * 4 + 2];
        const all = Math.min(26, Math.max(9, Math.round(0.5 * (face.per || 0.02) * U))), hop = Math.max(2, all / 6 | 0), mean = (x2, y, R, f2) => {
          let a = 0, n = 0;
          for (let v = Math.max(0, y - R); v <= Math.min(h - 1, y + R); v += R > 3 ? hop : 1) for (let u = Math.max(0, x2 - R); u <= Math.min(w - 1, x2 + R); u += R > 3 ? hop : 1) if (R < 4 || M[((v + y0) * U + u + x0) * 4] > 99) {
            a += f2(v * w + u);
            n++;
          }
          return a / (n || 1);
        };
        const base_ = (o) => other[kind[o]] ? kind[o] : skin, depths = [];
        for (let y = 0; y < h; y += 2) for (let x2 = 0; x2 < w; x2 += 2) {
          const o = (y + y0) * U + x2 + x0;
          if (M[o * 4] > 99 && base_(o) === skin) depths.push((mean(x2, y, 1, (i) => L[i]) + 9) / (mean(x2, y, all, (i) => L[i]) + 9));
        }
        depths.sort((a, b) => a - b);
        const ink = Math.min(0.86, Math.max(0.72, depths[depths.length * 0.06 | 0] || 0));
        for (let y = 0; y < h; y++) for (let x2 = 0; x2 < w; x2++) {
          const o = ((y + y0) * U + x2 + x0) * 4;
          if (M[o] < 100) continue;
          const l = mean(x2, y, 1, (i) => L[i]), wide2 = mean(x2, y, all, (i) => L[i]), q = [0, 1, 2].map((j) => mean(x2, y, 1, (i) => e[i * 4 + j])), red = 110 * (q[0] - l) / (l + 28), blue = 110 * (q[2] - l) / (l + 28), lips = M[o + 1] > 99 && red > P[skin][0] + 9 && l > 32, base = base_(o / 4), sure = base === skin && far([red, blue, 0], [P[skin][0], P[skin][1], 0]) > 420, white = base === skin && l > wide2 * 1.16 && red < P[skin][0] * 0.55;
          const from = white ? q.map((v) => Math.min(255, v * 1.25 + 20)) : lips && base === skin ? paint2[skin].map((v, j) => v * [0.86, 0.5, 0.5][j]) : sure ? q : paint2[base];
          for (let j = 0; j < 3; j++) out[o + j] = from[j];
          out[o + 3] = 255 * Math.min(1, Math.max(0, 0.5 + ((l + 9) / (wide2 + 9) - (lips ? 0.5 : base === skin ? ink : 0.58)) * 2));
        }
      }
    }
    return { data: out, width: U, height: V3 };
  }
  if (typeof WorkerGlobalScope !== "undefined") onmessage = ({ data: { id, art, im, how } }) => {
    try {
      const o = (art === "toon" ? toon : comic)(im, how);
      im.close?.();
      postMessage({ id, ...o }, [o.data.buffer]);
    } catch (e) {
      postMessage({ id, error: String(e) });
    }
  };

  // art.js
  var ARTS = ["regular", "comic", "toon", "mainstreet"];
  var line = { share: { value: 21e-4 }, most: { value: 42e-4 } };
  var LOOK = {
    // how wide the outline is, how much heavier it gets underneath, and what happens to the flat paint. key: 1 facing the sun, -1 facing away. seen: 0 in a cast shadow
    comic: { ink: 526092, wide: 1.75, lean: 0.6, code: `
    float near_ = 1. - smoothstep(.0016, .0024, metre), body = SKIN, stroke = abs(fract(dot(spot, vec2(.8, -.6)) / 6.5) - .5) * 2., edge = mix(.42, .1, body), band = mix(.3, .16, body);
    float shaded = max(max(cut(edge - key), 1. - seen), sideNose), r = clamp((edge + band - key) / band, 0., 1.) * .6, dots = near_ * (1. - step(.999, 1. - r)) * (1. - smoothstep(r - .16, r + .16, length(fract(mat2(.7071, -.7071, .7071, .7071) * spot / 5.5) - .5))); // dots carry the shadow's edge into the light, as in print
    float black = cut(mix(.06, -.6, body) + .55 * (1. - body) * (1. - smoothstep(.02, .09, bright(paint))) - 1.35 * max(facing - .3, 0.) + near_ * .34 * (stroke - .5) - key); // solid blacks, feathered with tapering pen strokes
    vec3 low = shadow(paint); paint = mix(paint, low, max(shaded, dots)); paint = mix(paint, INK, black * (1. - eye) * (1. - inner)); // no solid black on a face
    paint = mix(paint, mix(min(paint * 1.3 + .1, vec3(1.)), vec3(1.), smoothstep(.3, .7, metal)), gloss * (1. - shaded)); paint = mix(paint, INK, (1. - eye) * (1. - smoothstep(.8, 1.8, facing / (fwidth(facing) + 1e-4))) * step(facing, .4) * near_ * (1. - inner)); paint = mix(paint, INK, pen * (1. - eye)); paint *= 1. - .62 * inkNose;` },
    toon: { ink: 1182224, wide: 1.5, lean: 0, code: `
    float shaded = max(cut(mix(.3, .1, SKIN) - key), sideNose); paint = mix(paint, mix(paint, shadow(paint), .8), shaded * (1. - eye)); paint = mix(paint, min(paint * 1.5 + .22, vec3(1.)), gloss * (1. - shaded)); paint = mix(paint, INK, pen * (1. - eye)); paint *= 1. - .55 * inkNose;` },
    mainstreet: { ink: 2432026, wide: 4, lean: 0.25, code: `
    float dim = smoothstep(-.12, .12, .06 - key); paint = mix(paint, paint * vec3(.8, .7, .68), dim * .6); paint = mix(paint, INK, pen);` }
    // flat paint: every highlight and line is already on the picture
  };
  var NOIR = { classic: null, steel: "#6a7685", neon: "#00d8eb", pulp: "#e8ac1f" };
  function noirOf(n) {
    if (!n) return null;
    const { palette = "classic", accent, dots = true, grain = false } = typeof n === "string" ? { palette: n } : n;
    if (palette !== "custom" && !(palette in NOIR)) throw new Error(`noir must be one of ${[...Object.keys(NOIR), "custom"].join(", ")}`);
    const ink = palette === "custom" ? accent || "#9a70ff" : NOIR[palette];
    if (ink && !/^#[0-9a-f]{6}$/i.test(ink)) throw new Error("accent must be a colour like #9a70ff");
    return { palette, ...palette === "custom" && { accent: ink }, dots: !!dots, grain: !!grain, ink };
  }
  var PRINT = `
    float near_ = 1. - smoothstep(.0016, .0024, metre); vec3 q_ = pow(clamp(paint, 0., 1.), vec3(1. / 2.2)); float tone = dot(q_, vec3(.299, .587, .114)), top_ = max(q_.r, max(q_.g, q_.b)), low_ = min(q_.r, min(q_.g, q_.b)), full = (top_ - low_) / max(top_, .001), gap = max(top_ - low_, .001);
    float hue = q_.r >= top_ ? (q_.g - q_.b) / gap : q_.g >= top_ ? 2. + (q_.b - q_.r) / gap : 4. + (q_.r - q_.g) / gap, flesh = max(SKIN > .9 ? 1. : 0., inkSkin.r > 0. ? 1. - smoothstep(.12, .2, length(q_ / max(top_, .001) - inkSkin)) : inner); // hue: 0 red, 2 green, 4 blue
    float need = mix(mix(1.08, -.12, smoothstep(.27, .84, tone)), tone < .17 ? 1.1 : mix(.6, .1, smoothstep(.16, .7, tone)), flesh), light = seen > .5 ? key : min(key, -.3); // how much light it takes to come out white: a white shirt hardly any, a black coat more than there is
    need += grain * (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) * .5; float black = cut(need - light), rim = cut(.34 - facing);
    float r_ = clamp((need + .34 - light) / .34, 0., 1.) * .62 * (1. - flesh * .35) * near_ * dots * step(tone, .97); black = max(black, step(.2, r_) * (1. - smoothstep(r_ - .16, r_ + .16, length(fract(mat2(.7071, -.7071, .7071, .7071) * spot / 5.5) - .5)))); // dots carry the shadow into the light
    float red = step(mix(.24, .13, step(.8, full)), q_.r) * step(mix(.62, .5, smoothstep(.5, .7, q_.r)), full) * step(abs(hue), .2) * (1. - eye) * (1. - flesh * step(-.08, hue - inkSkinHue * .5)), other = spotInk * step(.28, full) * step(.16, tone) * step(min(abs(hue - inkHue), 6. - abs(hue - inkHue)), .95) * step(hue < -.6 || hue > .6 ? 0. : 1., step(-.6, inkHue) * step(inkHue, .6)) * (1. - flesh) * (1. - red);
    vec3 dark = mix(INK, inkFour, steelInk * cut(light - need + .5) * step(.14, tone) * step(.5, seen)); paint = mix(vec3(1.), dark, black);
    float deep = cut(mix(.42, .02, smoothstep(.1, .42, top_)) - light); paint = mix(paint, mix(CRIMSON, INK, deep), red); paint = mix(paint, mix(inkFour, INK, deep), other);
    float dull = max(black, 0.) * (1. - max(red, other)); paint = mix(paint, vec3(1.), max(rim * cut(light - .12), gloss) * dull * (1. - flesh)); paint = mix(paint, inkFour, spotInk * rim * cut(-.1 - key) * (1. - flesh)); // a hard white edge where the light catches, and the fourth ink as a lamp behind
    paint = mix(paint, vec3(step(.5, tone)), eye); paint = mix(paint, mix(INK, vec3(1.), PENLIGHT * dull * step(.05, light)), pen * (1. - eye)); paint = mix(paint, INK, step(.5, inkNose)); if (bright(totalEmissiveRadiance) > .06) paint = CRIMSON;`;
  var TOOLS = `float cut(float v) { float w = max(fwidth(v), 1e-4) * .75; return smoothstep(-w, w, v); }
  float bright(vec3 c) { return dot(c, vec3(.3, .59, .11)); } float eye = 0.;
  float rich(vec3 c) { float m = max(c.r, max(c.g, c.b)); return (m - min(c.r, min(c.g, c.b))) / max(m, .001); }
  vec3 vivid(vec3 c) { float l = bright(c); float h = (c.g - c.b) / max(c.r - c.b, .001), tan_ = smoothstep(.08, .2, h) * (1. - smoothstep(.44, .54, h)) * step(c.g, c.r) * step(c.b, c.g); c = max(mix(vec3(l), c, 1. + mix(BOLD, TAN, tan_) * smoothstep(.08, .3, rich(c))), 0.); return c * min(GAIN, 1. / max(max(c.r, max(c.g, c.b)), .001)); }
  vec3 shadow(vec3 c) { return c * mix(mix(vec3(.48, .5, .82), vec3(.42, .5, .66), smoothstep(.05, .5, rich(c))), vec3(.64, .4, .5), smoothstep(.06, .32, (c.r - c.g) / max(c.r, .001))); } // greys, greens and blues go cool, skin and leather go deep and warm`;
  var FLAT = [
    ["texture(weave, vec3(vU, floor(vKind.x + .5)))", "drawnCloth()", `vec4 drawnCloth() { if (vWhat > 2.5) { eye = 1.; return vec4(1. / 1.12, 0., .5, .5); } vec3 p = vec3(vU, floor(vKind.x + .5)); float fine = max(length(dFdx(vU)), length(dFdy(vU))), k = clamp(.04 + fine * 30., .04, .5); vec4 w = texture(weave, p, 1.5 * (1. - smoothstep(.002, .005, fine))); return vec4(mix(.62, .9, smoothstep(.7 - k * .4, .7 + k * .4, w.r)), smoothstep(.5 - k, .5 + k, w.g), .5, .5); }`],
    ["texture2D(tone, at)", "drawnSkin(at)", `vec4 drawnSkin(vec2 at) { vec3 flat_ = min(textureLod(tone, vec2(.3, .6), 4.).rgb * 1.12, 1.), w = texture2D(tone, at, 2.5).rgb; if (vNose.z > .5 && vNose.z < 1.5) return vec4(flat_, 1.); vec2 m = (at - vec2(.4028, .4965)) / vec2(.0195, .031); float dark = cut(.36 - bright(w) / bright(flat_)); // brow to mouth sits in the same place on every skin
    vec3 c = mix(flat_, flat_ * .22, dark); c = mix(c, flat_ * LIPS, cut(1. - length(m))); return vec4(mix(c, flat_ * vec3(.2, .08, .1), cut(.075 - abs(m.x + .08 + m.y * m.y * .25)) * step(abs(m.y), 1.05)), 1.); }`],
    ["texture2D(stub, at).r", "drawnStub(at)", `float drawnStub(vec2 at) { return .5 * cut(texture2D(stub, at, 4.).r - .22); }`],
    ["texture(bits, vec3(vU, floor(vKind.x + .5)))", "drawnPart()", `vec4 drawnPart() { vec3 p = vec3(vU, floor(vKind.x + .5)); if (vC2.x < .5) { vec4 w = texture(bits, p); float m = max(w.r, max(w.g, w.b)), s = (m - min(w.r, min(w.g, w.b))) / max(m, .01); eye = 1.; return vec4(m < .22 ? vec3(.03) : mix(vec3(.98), min(w.rgb * 1.5, 1.), cut(s - .3)), w.a); }
    vec4 w = texture(bits, p, 2.6); return vec4(vec3(mix(1.02, 1.32, cut(dot(w.rgb, vec3(.299, .587, .114)) * vKind.z - .8)) / vKind.z), w.a); }`]
  ];
  var simplify = (s, face) => {
    let f = s.fragmentShader, add = "";
    for (const [from, to, code] of FLAT) if (f.includes(from) && !(face && /tone|stub/.test(from))) {
      f = f.replace(from, to);
      add += code + "\n";
    }
    s.fragmentShader = f.replace("void main() {", add + "void main() {");
  };
  var drawings = { comic: /* @__PURE__ */ new WeakMap(), toon: /* @__PURE__ */ new WeakMap(), mainstreet: /* @__PURE__ */ new WeakMap() };
  var crew = [];
  var jobs = /* @__PURE__ */ new Map();
  var busy = /* @__PURE__ */ new WeakMap();
  var last = 0;
  async function redraw(art, im, how) {
    const here = () => (art === "comic" ? comic : toon)(im, how);
    let to;
    try {
      const n = last % Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
      to = crew[n] ??= Object.assign(new Worker(new URL(__given.art + "flat.js", document.baseURI), { type: "module" }), { onmessage: ({ data }) => {
        jobs.get(data.id)(data);
        jobs.delete(data.id);
      }, onerror: () => {
        for (const f of jobs.values()) f({ error: "no worker" });
        jobs.clear();
      } });
    } catch {
      return here();
    }
    const id = ++last, copy = await createImageBitmap(im, { premultiplyAlpha: "none", colorSpaceConversion: "none" }), got = await new Promise((done) => {
      jobs.set(id, done);
      to.postMessage({ id, art: art === "comic" ? art : "toon", im: copy, how }, [copy]);
    });
    return got.error ? here() : got;
  }
  function flatten(tex, holes, art = "comic", face = null) {
    const im = tex?.image;
    if (!im?.width || tex.isCompressedTexture || typeof OffscreenCanvas === "undefined") return Promise.resolve(tex);
    const got = drawings[art].get(tex.source);
    if (got) return got;
    const p = redraw(art, im, { holes, face, flipY: tex.flipY }).then(({ data, width, height }) => {
      const t = new T.DataTexture(data, width, height);
      for (const k of ["flipY", "wrapS", "wrapT", "channel", "colorSpace", "anisotropy"]) t[k] = tex[k];
      t.offset.copy(tex.offset);
      t.repeat.copy(tex.repeat);
      t.rotation = tex.rotation;
      t.magFilter = T.LinearFilter;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.needsUpdate = true;
      tex.addEventListener("dispose", () => t.dispose());
      return t;
    }).catch(() => tex);
    drawings[art].set(tex.source, p);
    return p;
  }
  var drawn = (object) => {
    const l = [];
    object.traverse((m) => m.isMesh && [m.material].flat().forEach((x) => busy.has(x) && l.push(busy.get(x))));
    return Promise.all(l);
  };
  function noseOn(g, eyes) {
    const p = g.attributes.position, n = g.attributes.normal, N = p.count, out = new Float32Array(N * 3);
    g.setAttribute("nose", new T.BufferAttribute(out, 3));
    if (g.userData.plain) {
      for (let i = 0; i < N; i++) out[i * 3 + 2] = g.userData.plain[i];
      return null;
    }
    if (!eyes?.nose || !eyes.wide) return null;
    const [X, Y, Z] = eyes.nose, w = eyes.wide, u = (i) => (p.getX(i) - X) / w, v = (i) => (p.getY(i) - Y) / w, q = (i) => (p.getZ(i) - Z) / w;
    if (eyes.guess) {
      for (let i = 0; i < N; i++) if (Math.abs(u(i)) < 2.5 && v(i) > -2.6 && v(i) < 2.2 && q(i) > -3) {
        out[i * 3] = u(i);
        out[i * 3 + 1] = v(i);
        out[i * 3 + 2] = 2;
      }
      return null;
    }
    let top = -0.2, lip = -0.2, foot = -0.5;
    for (let i = 0; i < N; i++) {
      if (Math.abs(u(i)) > 0.22 || q(i) > 0.1 || q(i) < -2 || n.getZ(i) < 0.2 * Math.hypot(n.getX(i), n.getY(i), n.getZ(i))) continue;
      if (v(i) > 0.8 && v(i) < 1.45) top = Math.min(top, q(i));
      if (v(i) < -0.3 && v(i) > -0.75) {
        if (q(i) < lip) {
          lip = q(i);
          foot = v(i);
        }
      }
    }
    const near = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = u(i), b = v(i), c = q(i);
      if (Math.abs(a) > 2.5 || b < -2.6 || b > 2.2 || c < -3 || c > 0.3) continue;
      const t = Math.min(1, Math.max(0, (b + 0.45) / 1.55));
      out[i * 3] = a;
      out[i * 3 + 1] = b < 0 ? b * 0.5 / -foot : b;
      out[i * 3 + 2] = 3 + c - (lip + (top - lip) * t) + a * a * 0.12;
      near[i] = Math.max(0, 1 - Math.max(Math.abs(a) / 1.1, Math.abs(b + 0.15) / 0.6) ** 4);
    }
    return near;
  }
  function ready(g, eyes) {
    if (g.attributes.calm || !g.attributes.normal) return;
    const p = g.attributes.position, n = g.attributes.normal, N = p.count, ix = g.index, at = /* @__PURE__ */ new Map(), who = new Uint32Array(N);
    let W = 0;
    g.computeBoundingBox();
    const f = 2e4 / (g.boundingBox.getSize(new T.Vector3()).length() || 1);
    for (let i = 0; i < N; i++) {
      const k = `${Math.round(p.getX(i) * f)},${Math.round(p.getY(i) * f)},${Math.round(p.getZ(i) * f)}`;
      let w = at.get(k);
      if (w === void 0) at.set(k, w = W++);
      who[i] = w;
    }
    let a = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      a[i * 3] = n.getX(i);
      a[i * 3 + 1] = n.getY(i);
      a[i * 3 + 2] = n.getZ(i);
    }
    const even = (v) => {
      for (let i = 0; i < v.length; i += 3) {
        const l = Math.hypot(v[i], v[i + 1], v[i + 2]) || 1;
        v[i] /= l;
        v[i + 1] /= l;
        v[i + 2] /= l;
      }
      return v;
    };
    even(a);
    const nose = noseOn(g, eyes), own = nose && a.slice();
    const E = ix ? ix.count : N, id = (i) => ix ? ix.getX(i) : i, sum = new Float32Array(W * 3), many = new Uint16Array(W), out = new Float32Array(N * 3), away = new Float32Array(W * 4), sides = /* @__PURE__ */ new Map(), P = [p.getX.bind(p), p.getY.bind(p), p.getZ.bind(p)];
    for (let i = 0; i < N; i++) {
      many[who[i]]++;
      for (let j = 0; j < 3; j++) sum[who[i] * 3 + j] += a[i * 3 + j];
    }
    for (let t = 0; t < E; t += 3) for (let q = 0; q < 3; q++) {
      const i = id(t + q), j = id(t + (q + 1) % 3), u = who[i], v = who[j], d = P.map((f2) => f2(i) - f2(j));
      for (let c = 0; c < 3; c++) {
        away[u * 4 + c] += d[c];
        away[v * 4 + c] -= d[c];
      }
      const l = Math.hypot(...d);
      away[u * 4 + 3] += l;
      away[v * 4 + 3] += l;
      const k = u < v ? u * W + v : v * W + u;
      sides.set(k, (sides.get(k) || 0) + 1);
    }
    const dents = /* @__PURE__ */ new Map(), clamp01 = (v) => Math.max(0, Math.min(1, v)), hem = new Uint8Array(W), join = new Uint8Array(W);
    if (g.userData.drawn || g.userData.pen) sides.clear();
    if (g.userData.join) for (let i = 0; i < N; i++) join[who[i]] = g.attributes.kind.getX(i) < 0.5 && Math.abs(p.getY(i) - g.userData.join) < 0.07;
    for (const [k, n2] of sides) if (n2 === 1 && !(join[k % W] && join[k / W | 0])) hem[k % W] = hem[k / W | 0] = 1;
    for (let i = 0; i < N; i++) {
      const w = who[i], n2 = Math.hypot(sum[w * 3], sum[w * 3 + 1], sum[w * 3 + 2]) || 1, thin = n2 < 0.3 * many[w], L = Math.hypot(away[w * 4], away[w * 4 + 1], away[w * 4 + 2]), edge = (thin || hem[w]) && L > 0.2 * away[w * 4 + 3], dent = g.userData.drawn ? clamp01(1 + 7 * (0.1 + (away[w * 4] * sum[w * 3] + away[w * 4 + 1] * sum[w * 3 + 1] + away[w * 4 + 2] * sum[w * 3 + 2]) / n2 / (away[w * 4 + 3] || 1))) : 1;
      if (dent < 1) dents.set(i, dent);
      for (let j = 0; j < 3; j++) out[i * 3 + j] = (thin ? edge ? 0 : a[i * 3 + j] : sum[w * 3 + j] / n2) + (edge ? away[w * 4 + j] / L : 0);
    }
    even(out);
    for (const [i, d] of dents) for (let j = 0; j < 3; j++) out[i * 3 + j] *= d;
    if (g.userData.pen) out.forEach((v, i) => out[i] = v * g.userData.pen);
    const rimmed = new Float32Array(N);
    for (let i = 0; i < N; i++) rimmed[i] = hem[who[i]];
    if (g.userData.brim) rimmed.set(g.userData.brim[1], g.userData.brim[0]);
    g.setAttribute("hem", new T.BufferAttribute(rimmed, 1));
    if (eyes?.nose && eyes.wide) for (let i = 0; i < N; i++) {
      const [X, Y, Z] = eyes.nose, w = eyes.wide;
      if (Math.abs(p.getX(i) - X) < 1.9 * w && p.getY(i) > Y - 0.7 * w && p.getY(i) < Y + 1.8 * w && p.getZ(i) > Z - 2.4 * w) for (let j = 0; j < 3; j++) out[i * 3 + j] *= 0.3;
    }
    if (eyes?.l) {
      for (let i = 0; i < N; i++) for (const c of [eyes.l, eyes.r]) if (Math.hypot(p.getX(i) - c[0], p.getY(i) - c[1], p.getZ(i) - c[2]) < eyes.wide * 0.95) for (let j = 0; j < 3; j++) out[i * 3 + j] *= 0.35;
    }
    if (g.userData.plain) {
      const { from, all } = g.userData.pens;
      for (let i = 0; i < N; i++) {
        const k = i < from ? g.userData.plain[i] ? 0 : 1 : all[i - from];
        if (i >= from) {
          out[i * 3] = n.getX(i);
          out[i * 3 + 1] = n.getY(i);
          out[i * 3 + 2] = n.getZ(i);
        }
        for (let j = 0; j < 3; j++) out[i * 3 + j] *= k;
        if (i >= from || g.userData.plain[i]) rimmed[i] = 0;
      }
    }
    for (let r2 = Math.min(7, Math.round(Math.sqrt(N / 900))); r2 > 0; r2--) {
      const b = a.slice();
      for (let t = 0; t < E; t += 3) for (let q = 0; q < 3; q++) {
        const i = id(t + q) * 3, j = id(t + (q + 1) % 3) * 3;
        if (a[i] * a[j] + a[i + 1] * a[j + 1] + a[i + 2] * a[j + 2] > 0.6) for (let c = 0; c < 3; c++) {
          b[i + c] += a[j + c];
          b[j + c] += a[i + c];
        }
      }
      a = even(b);
    }
    if (nose) {
      for (let i = 0; i < N * 3; i++) a[i] += (own[i] - a[i]) * nose[i / 3 | 0];
      even(a);
    }
    g.setAttribute("calm", new T.BufferAttribute(a, 3));
    if (g.userData.bare) out.fill(0, g.userData.bare[0] * 3, g.userData.bare[1] * 3);
    g.setAttribute("rim", new T.BufferAttribute(out, 3));
  }
  var made = /* @__PURE__ */ new WeakMap();
  var was = /* @__PURE__ */ new WeakMap();
  var remember = (base, key, make) => {
    let m = made.get(base);
    if (!m) made.set(base, m = {});
    return m[key] ??= make();
  };
  var LIGHT = `{ vec3 sunWay = normalize(vec3(-.4, .7, .6)), paint = vivid(diffuseColor.rgb); float sun = 0., sky = bright(ambientLightColor), bare = max(bright(diffuseColor.rgb), .004);
  #if NUM_DIR_LIGHTS > 0
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float l = bright(directionalLights[i].color); if (l > sun) { sun = l; sunWay = directionalLights[i].direction; } }
  #endif
  #if NUM_HEMI_LIGHTS > 0
    for (int i = 0; i < NUM_HEMI_LIGHTS; i++) sky += bright(hemisphereLights[i].skyColor + hemisphereLights[i].groundColor) * .5;
  #endif
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
    sky += bright(getIBLIrradiance((viewMatrix * vec4(0., .7, .7, 0.)).xyz));
  #endif
  float direct = bright(reflectedLight.directDiffuse) / bare * PI, key = dot(normal, sunWay), facing = abs(dot(normal, normalize(vViewPosition))), hit = max(key, 0.) * sun; // only the sun decides what is lit; everything else sets how bright the page is
  float seen = sun > 0. && key > .08 ? cut(direct / max(hit, .001) - .45) : 1., level = clamp(pow((sky + sun * .8 + max(direct - hit, 0.)) / 1.8, .5), .28, 1.), metre = max(length(dFdx(vRest)), length(dFdy(vRest))), pen = 0., side_ = fwidth(vHem); if (side_ > 1e-5 && eye < .5) pen = 1. - smoothstep(-.5, .5, (1. - vHem) / side_ - clamp(HEM / metre, .6, 3.)); pen *= min(1., HEM / metre / .6); // thinner than a pixel: fainter, not wider. Hems, collars, cuffs and belts, the same width whatever the triangle
  float inkNose = 0., sideNose = 0., quiet = 0., inner = 0.; if (vNose.z > 1.5) { float a = vNose.x, b = vNose.y, out_ = vNose.z - 3., px = length(fwidth(vNose.xy)), skin_ = smoothstep(.05, .2, (paint.r - paint.b) / max(paint.r, .01)) * smoothstep(.12, .3, paint.r), far = 1. - smoothstep(.1, .22, px);
    sideNose = skin_ * far * cut(out_ - .1) * cut(-.24 - .25 * a * a - b) * cut(.5 - abs(a)); // a nose is hardly drawn: a little shade under the tip, two small soft nostrils, and nothing else
    float hole = 1. - length((vec2(abs(a) - .25, b + .33 + (abs(a) - .25) * .35)) / vec2(.13, .055)); inkNose = skin_ * far * cut(hole) * cut(out_ - .07);
    quiet = (1. - smoothstep(.5, .7, abs(a))) * smoothstep(-.6, -.45, b) * (1. - smoothstep(.45, .7, b)); inner = skin_ * (1. - smoothstep(1.9, 2.4, abs(a))) * smoothstep(-2.5, -2.1, b) * (1. - smoothstep(1.7, 2.1, b)); }
  float gloss = (1. - eye) * smoothstep(.2, .5, metal + step(roughnessFactor, .385) * .5) * cut(dot(normal, normalize(sunWay + normalize(vViewPosition))) - .972); vec2 ndc = vClip.xy / vClip.w, spot = (ndc - vAnchor) / max(vec2(dFdx(ndc.x), dFdy(ndc.y)), 1e-6); // the pattern is printed on the page, and moves along with its person
`;
  var FAR = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide };
  var styled = (base, art, face, own, noir, flesh) => remember(base, art + JSON.stringify(noir), () => {
    const m = base.clone(), L = LOOK[art], c = new T.Color(noir ? 0 : L.ink), four = new T.Color(noir?.ink || 0), hsl = four.getHSL({}, T.SRGBColorSpace), ours = /^skin/.test(base.name);
    m.toneMapped = false;
    m.envMapIntensity = 1;
    m.shadowSide = base.shadowSide ?? FAR[base.side];
    m.side = T.DoubleSide;
    if (m.map) own === "toon" && art !== "comic" || busy.set(m, flatten(base.map, base.alphaTest > 0, own ? "comic" : art, own ? null : face?.()).then((t) => m.map = t));
    m.onBeforeCompile = (s, r2) => {
      s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", "");
      base.onBeforeCompile(s, r2);
      simplify(s, ours && art === "mainstreet");
      Object.assign(s.uniforms, { inkShare: line.share, inkMost: line.most }, noir && { inkFour: { value: four }, inkSkin: { value: new T.Vector3(...flesh?.slice(0, 3) || [0, 0, 0]) }, inkSkinHue: { value: flesh?.[3] || 0.35 }, inkHue: { value: hsl.h > 0.9 ? hsl.h * 6 - 6 : hsl.h * 6 }, steelInk: { value: +(!!noir.ink && hsl.s < 0.2) }, spotInk: { value: +(!!noir.ink && hsl.s >= 0.2) }, dots: { value: +noir.dots }, grain: { value: +noir.grain } });
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute vec3 ${art === "comic" ? "calm" : "cel"}; attribute float hem; attribute vec3 nose, rim; uniform float inkShare, inkMost; varying float vHem, vHull; varying vec3 vRest, vNose, vNoseX; varying vec4 vClip; varying vec2 vAnchor;`).replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = " + (art === "comic" ? "calm" : "cel") + ";").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position; vHem = hem; vNose = nose; { vec3 x_ = vec3(1., 0., 0.);\n#ifdef USE_SKINNING\n x_ = (bindMatrixInverse * (boneMatX * skinWeight.x + boneMatY * skinWeight.y + boneMatZ * skinWeight.z + boneMatW * skinWeight.w) * bindMatrix * vec4(x_, 0.)).xyz;\n#endif\n vNoseX = normalMatrix * x_; }").replace("#include <project_vertex>", `#include <project_vertex>
vHull = 0.;
#ifndef USE_INSTANCING
  if (gl_InstanceID == 1) { vHull = 1.; vec3 out_ = rim;
#ifdef USE_SKINNING
 out_ = (bindMatrixInverse * (boneMatX * skinWeight.x + boneMatY * skinWeight.y + boneMatZ * skinWeight.z + boneMatW * skinWeight.w) * bindMatrix * vec4(out_, 0.)).xyz;
#endif
    float pen_ = length(rim); out_ = normalize(normalMatrix * out_ + 1e-9); float metres_ = 2. * gl_Position.w / projectionMatrix[1][1]; mvPosition.xyz += out_ * pen_ * (1. + ${L.lean.toFixed(3)} * dot(out_, vec3(.35, -.85, 0.))) * ${L.wide.toFixed(3)} * min(inkMost, inkShare * metres_); gl_Position = projectionMatrix * mvPosition; }
#endif
vClip = gl_Position; vec4 home_ = projectionMatrix * modelViewMatrix * vec4(0., 0., 0., 1.); vAnchor = home_.w > .01 ? home_.xy / home_.w : vec2(0.);`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
#define HEM ${art === "mainstreet" ? ".0055" : ".0032"}
${ours ? "#define WHAT\nvarying float vWhat;" : ""}
#define BODY (vHull < .5)
#define SKIN ${ours ? "float(vWhat < .5)" : base.map ? ".7" : "0."}
#define GAIN ${art === "toon" ? "1.45" : art === "mainstreet" ? "1.1" : "1.2"}
#define BOLD ${ours && art === "mainstreet" ? ".08" : ours ? "(vWhat < .5 ? -.22 : .16)" : base.map ? art === "toon" ? ".25" : ".15" : ".16"}
#define TAN ${!ours && base.map ? art === "toon" ? "-.3" : "-.15" : "BOLD"}
#define LIPS ${/_female/.test(base.name) ? "vec3(.82, .3, .38)" : "vec3(.78, .5, .5)"}
#define INK vec3(${c.toArray().map((n) => n.toFixed(4))})
${noir ? `#define CRIMSON vec3(${new T.Color("#dc143c").toArray().map((n) => n.toFixed(5))})
#define PENLIGHT ${base.map ? "0." : "1."}
uniform vec3 inkFour, inkSkin; uniform float inkSkinHue, inkHue, steelInk, spotInk, dots, grain;
` : ""}varying float vHem, vHull; varying vec3 vRest, vNose, vNoseX; varying vec4 vClip; varying vec2 vAnchor;
${TOOLS}`).replace("#include <clipping_planes_fragment>", `if (vHull > .5 ? gl_FrontFacing : ${base.side === T.FrontSide} && !gl_FrontFacing) discard;
#include <clipping_planes_fragment>`).replace("#include <alphahash_fragment>", "#include <alphahash_fragment>\nif (vHull > .5) { gl_FragColor = vec4(INK, " + (base.alphaTest > 0 ? "diffuseColor.a" : "1.") + ");\n#include <colorspace_fragment>\n#include <fog_fragment>\nreturn; }").replace("#include <lights_fragment_maps>", "").replace("#include <lights_physical_fragment>", "float metal = metalnessFactor; metalnessFactor = 0.;\n#include <lights_physical_fragment>").replace("#include <opaque_fragment>", `${LIGHT}${base.map && !(base.alphaTest > 0) ? "pen = max(pen, cut(.5 - diffuseColor.a)); " : ""}pen *= 1. - quiet; ${noir ? PRINT : L.code}
outgoingLight = ${noir ? "paint" : "paint * level + totalEmissiveRadiance"}; }
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => [art, !!noir, ours, !!base.map, /_female/.test(base.name), base.side, base.customProgramCacheKey()].join();
    return m;
  });
  var twins = /* @__PURE__ */ new WeakMap();
  var twice = (g) => {
    let t = twins.get(g);
    if (!t) {
      t = Object.assign(new T.InstancedBufferGeometry(), { index: g.index, attributes: g.attributes, groups: g.groups, userData: g.userData, instanceCount: 2 });
      g.addEventListener("dispose", () => t.dispose());
      twins.set(g, t);
    }
    return t;
  };
  var one = (...a) => a[4].instanceCount = 1;
  var two = (...a) => a[4].instanceCount = 2;
  function rounded(g, eyes) {
    if (g.attributes.cel || !g.attributes.normal) return;
    const p = g.attributes.position, n = g.attributes.normal, N = p.count, ix = g.index, E = ix ? ix.count : N, at = /* @__PURE__ */ new Map(), who = new Uint32Array(N), X = [];
    let W = 0;
    g.computeBoundingBox();
    const f = 2e4 / (g.boundingBox.getSize(new T.Vector3()).length() || 1);
    for (let i = 0; i < N; i++) {
      const k = `${Math.round(p.getX(i) * f)},${Math.round(p.getY(i) * f)},${Math.round(p.getZ(i) * f)}`;
      let w = at.get(k);
      if (w === void 0) {
        at.set(k, w = W++);
        X.push(p.getX(i), p.getY(i), p.getZ(i));
      }
      who[i] = w;
    }
    let a = new Float32Array(W * 3);
    const first = new Float32Array(W * 3), even = (v) => {
      for (let i = 0; i < v.length; i += 3) {
        const l = Math.hypot(v[i], v[i + 1], v[i + 2]) || 1;
        v[i] /= l;
        v[i + 1] /= l;
        v[i + 2] /= l;
      }
      return v;
    };
    for (let i = 0; i < N; i++) {
      const w = who[i] * 3, q = [n.getX(i), n.getY(i), n.getZ(i)], l = Math.hypot(...q) || 1, back = first[w] * q[0] + first[w + 1] * q[1] + first[w + 2] * q[2] < -0.2 * l;
      for (let j = 0; j < 3; j++) {
        if (!first[w] && !first[w + 1] && !first[w + 2] || j && a[w] === first[w] && !back && first[w + j] === 0) first[w + j] = q[j] / l;
        if (!back) a[w + j] += q[j] / l;
      }
    }
    even(a);
    if (eyes?.nose && eyes.wide) {
      const w = eyes.wide, [x0, y0, z0] = eyes.nose, C = [x0, y0 + 0.5 * w, z0 - 3.4 * w];
      for (let i = 0; i < W; i++) {
        const d = [0, 1, 2].map((j) => X[i * 3 + j] - C[j]), l = Math.hypot(...d), k = 0.9 * Math.min(1, Math.max(0, (5 - l / w) / 0.9)) * Math.min(1, Math.max(0, d[2] / w + 0.8)) * Math.min(1, Math.max(0, (d[1] / w + (g.userData.plain ? 5 : 3.4)) / 0.8));
        if (k) for (let j = 0; j < 3; j++) a[i * 3 + j] += (d[j] * (j === 1 ? 0.6 : 1) / l - a[i * 3 + j]) * k;
      }
      even(a);
    }
    const sides = /* @__PURE__ */ new Set();
    let long = 0;
    for (let t = 0; t < E; t += 3) for (let q = 0; q < 3; q++) {
      const i = who[ix ? ix.getX(t + q) : t + q], j = who[ix ? ix.getX(t + (q + 1) % 3) : t + (q + 1) % 3];
      if (i !== j) sides.add(i < j ? i * W + j : j * W + i);
    }
    const L = Uint32Array.from([...sides].flatMap((k) => [k / W | 0, k % W]));
    for (let e = 0; e < L.length; e += 2) long += Math.hypot(X[L[e] * 3] - X[L[e + 1] * 3], X[L[e] * 3 + 1] - X[L[e + 1] * 3 + 1], X[L[e] * 3 + 2] - X[L[e + 1] * 3 + 2]) / (L.length / 2);
    for (let r2 = Math.min(24, Math.max(3, Math.round(1.6 * (0.05 / (long || 1)) ** 2))); r2 > 0; r2--) {
      const b = a.slice();
      for (let e = 0; e < L.length; e += 2) {
        const i = L[e] * 3, j = L[e + 1] * 3;
        if (a[i] * a[j] + a[i + 1] * a[j + 1] + a[i + 2] * a[j + 2] > 0.3) for (let c = 0; c < 3; c++) {
          b[i + c] += a[j + c];
          b[j + c] += a[i + c];
        }
      }
      a = even(b);
    }
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const w = who[i] * 3, back = a[w] * n.getX(i) + a[w + 1] * n.getY(i) + a[w + 2] * n.getZ(i) < -0.5 * Math.hypot(n.getX(i), n.getY(i), n.getZ(i));
      for (let j = 0; j < 3; j++) out[i * 3 + j] = back ? -a[w + j] : a[w + j];
    }
    g.setAttribute("cel", new T.BufferAttribute(out, 3));
  }
  function faceOf(list, { eyes, rest }) {
    if (eyes?.nose && eyes.wide) return eyes;
    const h = rest?.head?.p, y = rest?.neck_01?.p.y;
    if (!h || !y) return eyes;
    const wide = 0.021 * y, nose = [h.x, h.y + 1.6 * wide, -9];
    for (const m of list) {
      const p = m.geometry.attributes.position;
      if (m.isSkinnedMesh) {
        for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - h.x) < wide && Math.abs(p.getY(i) - nose[1]) < 2 * wide) nose[2] = Math.max(nose[2], p.getZ(i));
      }
    }
    return nose[2] > -9 ? { ...eyes, nose, wide, guess: true } : eyes;
  }
  function faceOn(g, { nose, wide } = {}, map) {
    const p = g.attributes.position, uv = g.attributes.uv, ix = g.index, out = [];
    let U = 0, A = 0;
    if (!uv || !nose) return null;
    const area = ([a, b, c]) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
    for (let t = 0; t < (ix || p).count; t += 3) {
      const v = [0, 1, 2].map((q) => ix ? ix.getX(t + q) : t + q), x = (i) => Math.abs(p.getX(i) - nose[0]) / wide, y = (i) => (p.getY(i) - nose[1]) / wide;
      const mid = (f) => (f(v[0]) + f(v[1]) + f(v[2])) / 3;
      if (mid(x) > 2.6 || Math.abs(mid(y)) > 2.6 || !v.every((i) => x(i) < 3.6 && Math.abs(y(i)) < 3.6 && p.getZ(i) > nose[2] - 3 * wide)) continue;
      const to = v.map((i) => [uv.getX(i) * map.repeat.x + map.offset.x, uv.getY(i) * map.repeat.y + map.offset.y]);
      U += area(to);
      A += area(v.map((i) => [(p.getX(i) - nose[0]) / wide, y(i)]));
      out.push([...to, v.every((i) => x(i) < 1.5 && y(i) < -0.2 && y(i) > -2)]);
    }
    out.per = Math.sqrt(U / (A || 1));
    return out;
  }
  var skins = /* @__PURE__ */ new WeakMap();
  function skinOf(g, { nose, wide } = {}, map) {
    const im = map.image, src = map.source;
    if (skins.has(src)) return skins.get(src);
    let out = null;
    const p = g.attributes.position, uv = g.attributes.uv;
    if (!nose || !uv || !im?.width) return null;
    try {
      const N = 256, x = new OffscreenCanvas(N, N).getContext("2d", { willReadFrequently: true }), got = [];
      x.drawImage(im, 0, 0, N, N);
      const d = x.getImageData(0, 0, N, N).data, at = (v) => Math.min(N - 1, Math.max(0, Math.floor((v - Math.floor(v)) * N)));
      for (let i = 0; i < p.count; i++) {
        const a = Math.abs(p.getX(i) - nose[0]) / wide, b = (p.getY(i) - nose[1]) / wide;
        if (a > 0.5 && a < 2 && b > -1 && b < 0.6 && p.getZ(i) > nose[2] - 2.2 * wide) {
          const v = uv.getY(i) * map.repeat.y + map.offset.y, k = (at(map.flipY ? 1 - v : v) * N + at(uv.getX(i) * map.repeat.x + map.offset.x)) * 4;
          got.push([d[k], d[k + 1], d[k + 2]]);
        }
      }
      got.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
      const [r2, G, B] = got[got.length >> 1] || [0, 0, 0], full = (r2 - Math.min(G, B)) / (r2 || 1), hue = (G - B) / (r2 - Math.min(G, B) || 1);
      if (r2 > 30 && r2 >= G && r2 >= B && full > 0.1 && full < 0.8 && hue > 0.05 && hue < 0.85 && (full < 0.7 || hue > 0.25)) out = [1, G / r2, B / r2, hue];
    } catch {
    }
    skins.set(src, out);
    return out;
  }
  function paint(object, style = "regular", over = null) {
    const art = over && style === "regular" ? "comic" : style, noir = noirOf(over);
    if (!ARTS.includes(art)) throw new Error(`art must be one of ${ARTS.join(", ")}`);
    const list = [];
    object.traverse((m) => m.isMesh && list.push(m));
    const face = art === "regular" || object.userData.cartoon ? null : faceOf(list, object.userData);
    for (const m of list) {
      const base = was.get(m) || { material: m.material, geometry: m.geometry };
      was.set(m, base);
      const l = [base.material].flat(), g = base.geometry, on = art !== "regular" && l.some((b) => b.isMeshStandardMaterial);
      m.material = base.material;
      m.geometry = g;
      delete m.onBeforeShadow;
      delete m.onAfterShadow;
      if (!on) continue;
      if (object.userData.pen) g.userData.pen = object.userData.pen;
      ready(g, face);
      if (art !== "comic") rounded(g, face);
      const each = (b) => b.isMeshStandardMaterial ? styled(b, art, art !== "comic" && object.userData.bones && b.map ? () => faceOn(g, face || void 0, b.map) : null, object.userData.drawn, noir, noir && b.map && skinOf(g, face || void 0, b.map)) : b;
      m.material = Array.isArray(base.material) ? l.map(each) : each(l[0]);
      if (!m.isInstancedMesh && !g.isInstancedBufferGeometry) {
        m.geometry = twice(g);
        m.onBeforeShadow = one;
        m.onAfterShadow = two;
      }
    }
    return object;
  }

  // blast.js
  var T3 = __toESM(require_three());

  // fire.js
  var T2 = __toESM(require_three());
  var MAX = 600;
  var NOISE = `float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1)), f.x), f.y); }`;
  var Fire = class extends T2.Mesh {
    constructor({ ground = 0, colour = "#ff7a1c", flat = false, ink = "#1c0e08", colours, rise = 1.6, glow = true } = {}) {
      const g = new T2.InstancedBufferGeometry(), hsl = new T2.Color(colour).getHSL({}), shade = (h, l) => new T2.Color().setHSL((hsl.h + h + 1) % 1, hsl.s, l);
      g.setAttribute("position", new T2.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      for (const k of ["born", "go", "look"]) g.setAttribute(k, new T2.InstancedBufferAttribute(new Float32Array(MAX * 4).fill(k === "born" ? -1e3 : 1), 4).setUsage(T2.DynamicDrawUsage));
      g.instanceCount = MAX;
      const [hot, mid, cool] = colours ? colours.map((c) => new T2.Color(c)) : [shade(0.075, 0.8), shade(0.012, Math.max(0.5, hsl.l)), shade(-0.035, 0.3)];
      super(g, new T2.ShaderMaterial({
        transparent: !flat,
        depthWrite: flat,
        side: T2.DoubleSide,
        defines: { ...flat && { FLAT: 1 }, ...!glow && { SMOKE: 1 } },
        ...flat ? {} : { premultipliedAlpha: true },
        uniforms: { now: { value: 0 }, ground: { value: ground }, hot: { value: hot }, mid: { value: mid }, cool: { value: cool }, rise: { value: rise }, ink: { value: new T2.Color(ink) } },
        vertexShader: `attribute vec4 born, go, look; uniform float now, ground, rise; varying vec2 at; varying float age, seed, lies, deep, big, dark;
        void main() { float t = now - born.w; age = t / go.w; seed = look.y; lies = look.z; dark = look.w; at = position.xy * 2.; if (age < 0. || age > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          vec3 p = born.xyz + go.xyz * (1. - exp(-.9 * t)) / .9; float w = seed * 40., size = look.x * (lies > .5 ? 1. : mix(.16, 1., sqrt(age))); p += look.x * .5 * age * vec3(sin(w + t * 7.), .6 * sin(w * 1.7 + t * 6.), cos(w * 1.3 + t * 8.)); p.y += rise * t * t;
          if (lies > .5) { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p.x + position.x * size, ground + .02, p.z + position.y * size, 1.); return; }
          p.y = max(p.y, ground + .3 * size); vec4 m = viewMatrix * modelMatrix * vec4(p, 1.); float unit_ = length(modelMatrix[0].xyz); vec3 v = mat3(viewMatrix) * (go.xyz * exp(-.9 * t) + vec3(0., 2. * rise * t, 0.)); float fast = length(v.xy); vec2 d = fast > .01 ? v.xy / fast : vec2(0., 1.); // every flame is a tongue, drawn out along the way it goes
          m.xy += (d * position.x * (1. + .13 * min(fast, 9.)) + vec2(-d.y, d.x) * position.y) * size * unit_; deep = m.z; big = look.x * unit_; gl_Position = projectionMatrix * m; }`,
        fragmentShader: `uniform mat4 projectionMatrix; uniform float now; uniform vec3 hot, mid, cool, ink; varying vec2 at; varying float age, seed, lies, deep, big, dark; ${NOISE}
        void main() { float r = length(at * vec2(1., 1. + .45 * at.x)), n = .65 * cloud(at * 1.8 + seed * 31. - vec2(0., now * 2.)) + .35 * cloud(at * 4.3 - seed * 17. + now * 1.5);
          #ifdef FLAT
            float body = 1. - r - .75 * n - .55 * age * age, h = body + .3 * (1. - age); if (lies > .5 || body < .05) discard; float layer = body < .12 ? 0. : h > .5 ? 3. : h > .27 ? 2. : 1.; gl_FragColor = vec4(layer < .5 ? ink : dark > .5 ? (layer > 2.5 ? mid : cool) : layer > 2.5 ? hot : layer > 1.5 ? mid : cool, 1.);
            float z = deep + layer * .42 * big; gl_FragDepth = .5 + .5 * (projectionMatrix[2][2] * z + projectionMatrix[3][2]) / (projectionMatrix[2][3] * z + projectionMatrix[3][3]); // the hotter, the nearer: so flames melt together, and only the whole fire has an ink line, not every tongue of it
          #else
            #ifdef SMOKE
            float body = clamp(1.05 - r - .6 * n, 0., 1.), a = smoothstep(0., .55, body) * smoothstep(0., .08, age) * pow(1. - age, 1.3) * .8; vec3 c = mix(mix(mid, hot, clamp(.5 + 1.1 * (.5 - n), 0., 1.)), cool, dark); gl_FragColor = vec4(c * a, a);
            #else
            if (lies > .5) { float g = pow(max(0., 1. - r), 2.) * sin(3.14 * age); gl_FragColor = vec4(mid * g * .22, 0.); }
            else { float body = clamp(1. - r - .75 * n * (.45 + age), 0., 1.), h = body * 1.7 * (1. - .7 * age), a = smoothstep(0., .5, body) * (1. - smoothstep(.4, 1., age)); vec3 c = mix(mix(cool, mid, .35), mid, smoothstep(.05, .4, h)); c = mix(c, hot, smoothstep(.35, .95, h)); gl_FragColor = vec4(c * a * .4, a * mix(.45, .12, smoothstep(.1, .7, h))); } // mostly light added to light, so that where flames lie over each other it is hottest
            #endif
          #endif
          #ifndef FLAT // printed colours stay as they are
          #include <tonemapping_fragment>
          #endif
          #include <colorspace_fragment>
        }`
      }));
      this.frustumCulled = false;
      this.renderOrder = 5;
      this.next = 0;
      this.owed = 0;
      this.glow = glow;
      this.now = 0;
      this.end = -1;
      this.visible = false;
      this.name = "fire";
    }
    blow(from, dir, dt, { speed = 11, size = 1, life = 0.8, rate = 170, wide = 0.13, dark = 0 } = {}) {
      const { born, go, look } = this.geometry.attributes, r2 = () => Math.random() - 0.5;
      this.owed += rate * dt;
      for (; this.owed >= 1; this.owed--) {
        const i = this.next = (this.next + 1) % MAX, late = Math.random() * dt, lies = this.glow && i % 9 === 0, v = speed * (0.8 + 0.4 * Math.random());
        born.setXYZW(i, from.x, from.y, from.z, this.now - late);
        go.setXYZW(i, (dir.x + r2() * 2 * wide) * v, (dir.y + r2() * 2 * wide) * v, (dir.z + r2() * 2 * wide) * v, life * (0.65 + 0.55 * Math.random()));
        look.setXYZW(i, size * (lies ? 3.2 : 0.7 + 0.6 * Math.random()), Math.random(), lies ? 1 : 0, dark * (0.7 + 0.3 * Math.random()));
      }
      for (const a of [born, go, look]) a.needsUpdate = true;
      this.end = this.now + life * 1.2;
      this.visible = true;
      return this;
    }
    update(dt) {
      this.now += dt;
      this.material.uniforms.now.value = this.now;
      if (this.now > this.end) {
        this.visible = false;
        this.owed = 0;
      }
      return this;
    }
    clear() {
      this.geometry.attributes.born.array.fill(-1e3);
      this.geometry.attributes.born.needsUpdate = true;
      this.end = -1;
      this.visible = false;
      return this;
    }
    dispose() {
      this.geometry.dispose();
      this.material.dispose();
    }
  };

  // blast.js
  var V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z);
  var UP = V(0, 1, 0);
  var r = (a = 1) => (Math.random() - 0.5) * 2 * a;
  var CHUNKS = 28;
  var Blast = class _Blast extends T3.Group {
    constructor({ ground = 0, art = "regular", noir = null } = {}) {
      super();
      const n = noirOf(noir), flat = art !== "regular" || !!n;
      this.level = ground;
      this.name = "blast";
      this.matrixWorldAutoUpdate = false;
      this.flames = new Fire({ ground, flat, ...n && { colours: ["#ffffff", "#c8102e", n.ink || "#5a0714"], ink: "#000000" } });
      this.smoke = new Fire({ ground, flat, rise: 0.32, glow: false, colours: n ? ["#ffffff", "#ffffff", "#000000"] : flat ? ["#d9d4c8", "#a8a297", "#6d685f"] : ["#b9b2a6", "#7d766c", "#161412"], ...n && { ink: "#000000" } });
      this.smoke.renderOrder = 4;
      this.bits = new T3.InstancedMesh(new T3.ConeGeometry(0.5, 0.75, 3), new T3.MeshStandardMaterial({ color: n ? "#000000" : "#2b2621", roughness: 1 }), CHUNKS);
      this.bits.frustumCulled = false;
      this.bits.visible = false;
      this.fly = Array.from({ length: CHUNKS }, () => ({ at: V(), v: V(), turn: new T3.Euler(), size: 0, left: 0 }));
      this.next = 0;
      this.add(this.flames, this.smoke, this.bits);
    }
    flash(at, dir, size = 1, brake = false) {
      this.flames.blow(at, dir, 0.05, { speed: 30 * size, size: 1.25 * size, life: 0.15, rate: 700, wide: 0.07 });
      const thin = Math.min(1, size) ** 2;
      this.smoke.blow(at, dir, 0.06, { speed: 9 * size, size: 1.7 * size, life: 1.7 * Math.min(1, size + 0.15), rate: 420 * thin, wide: 0.2 });
      if (brake) {
        const s = V().crossVectors(UP, dir).normalize();
        for (const k of [1, -1]) {
          const d = V().copy(s).multiplyScalar(k).addScaledVector(dir, -0.35);
          this.flames.blow(at, d, 0.04, { speed: 15 * size, size: 0.9 * size, life: 0.13, rate: 400, wide: 0.1 });
          this.smoke.blow(at, d, 0.05, { speed: 6 * size, size: 1.3 * size, life: 1.4 * Math.min(1, size + 0.15), rate: 220 * thin, wide: 0.2 });
        }
      }
      if (at.y - this.ground < 3 * size) for (let i = 0; i < 6; i++) this.smoke.blow(V(at.x + dir.x * 1.5 * size, this.ground + 0.1, at.z + dir.z * 1.5 * size), V(dir.x * 0.4 + r(), 0.12, dir.z * 0.4 + r()), 0.02, { speed: 3.4 * size, size: 1.3 * size, life: 1.5, rate: 120 });
      return this;
    }
    // dust jumps up under it
    boom(at, size = 1) {
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * 6.283 + r(0.2), up = 0.25 + Math.random() * 1.1, d = V(Math.cos(a), up, Math.sin(a)).normalize();
        this.flames.blow(at, d, 0.02, { speed: 7.5 * size, size: 1.5 * size, life: 0.5, rate: 260, wide: 0.2 });
        this.smoke.blow(at, d, 0.02, { speed: 4 * size, size: 2.7 * size, life: 2.6, rate: 130, wide: 0.25, dark: 0.75 });
      }
      this.smoke.blow(at, UP, 0.1, { speed: 5 * size, size: 2.8 * size, life: 3.2, rate: 130, wide: 0.25, dark: 0.9 });
      for (let i = 0; i < 12; i++) {
        const b = this.fly[this.next = (this.next + 1) % CHUNKS];
        b.at.copy(at);
        b.v.set(r(5), 3.5 + Math.random() * 5.5, r(5)).multiplyScalar(Math.sqrt(size));
        b.turn.set(r(3), r(3), r(3));
        b.size = (0.07 + Math.random() * 0.16) * Math.sqrt(size);
        b.left = 2.2;
      }
      this.bits.visible = true;
      return this;
    }
    burn(at, dt, size = 1) {
      this.flames.blow(at, UP, dt, { speed: 1.5 * size, size: 0.95 * size, life: 0.75, rate: 34, wide: 0.3 });
      this.smoke.blow(V(at.x, at.y + 0.7 * size, at.z), V(0.12, 1, 0.05), dt, { speed: 2.4 * size, size: 2.5 * size, life: 4.5, rate: 13, wide: 0.14, dark: 1 });
      return this;
    }
    // call it each frame, for as long as it should burn
    update(dt) {
      this.flames.update(dt);
      this.smoke.update(dt);
      if (!this.bits.visible) return this;
      let any = false;
      const o = _Blast.dummy ??= new T3.Object3D();
      this.fly.forEach((b, i) => {
        if (b.left > 0) {
          b.left -= dt;
          any = true;
          b.v.y -= 9.8 * dt;
          b.at.addScaledVector(b.v, dt);
          if (b.at.y < this.ground + b.size * 0.3) {
            b.at.y = this.ground + b.size * 0.3;
            b.v.set(b.v.x * 0.4, -b.v.y * 0.3, b.v.z * 0.4);
            b.turn.set(b.turn.x * 0.4, b.turn.y * 0.4, b.turn.z * 0.4);
          }
        }
        o.position.copy(b.at);
        o.rotation.set(b.turn.x * b.left * 3, b.turn.y * b.left * 3, b.turn.z * b.left * 3);
        o.scale.setScalar(b.left > 0 ? b.size * Math.min(1, b.left * 3) : 0);
        o.updateMatrix();
        this.bits.setMatrixAt(i, o.matrix);
      });
      this.bits.instanceMatrix.needsUpdate = true;
      this.bits.visible = any;
      return this;
    }
    clear() {
      this.flames.clear();
      this.smoke.clear();
      for (const b of this.fly) b.left = 0;
      this.bits.visible = false;
      return this;
    }
    dust(at, dt, size = 1) {
      this.smoke.blow(at, V(r(0.6), 0.1, r(0.6)), dt, { speed: 1.1 * size, size: 2.3 * size, life: 1.1, rate: 20, wide: 0.6, dark: 0.3 });
      return this;
    }
    // behind wheels and tracks, each frame while they roll
    get ground() {
      return this.level;
    }
    set ground(y) {
      this.level = y;
      for (const f of [this.flames, this.smoke]) f.material.uniforms.ground.value = y;
    }
    dispose() {
      this.flames.dispose();
      this.smoke.dispose();
      this.bits.geometry.dispose();
      this.bits.material.dispose();
      this.bits.dispose();
    }
  };

  // tank.js
  var import_GLTFLoader = __toESM(require_GLTFLoader());

  // three/examples/jsm/libs/meshopt_decoder.module.js
  var MeshoptDecoder = (function() {
    var wasm_base = "b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuixkbeeeddddillviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WboY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbrl79IV9Rbwq:VZkdbk:XYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz:jjjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbh5dnawTmbaxa8Acd4fRbbh5kcbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz:jjjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:kjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q:G:cjbfcj:G:cjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bwar9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfcbaicdfa8J9c8N1:NfghRbbag9cjjjjjw:dg8J9qE86bbarcVfcbaha8J9c8M1:NfghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fcbaha8J9c8N1:NfgiRbbag9cjjjjjw:dg8J9qE86bbarc96fcbaia8J9c8M1:NfgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbw83bwarai8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbaocl4h8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E94aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z:jjjjb8AazazcjdfaAcufad2fadz:jjjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:ysezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:kjjjb8Aav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk:4ioiue99dud99dud99dnaeTmbcbhiabhlindndnal8Uebgv:YgoJ:ji:1Salcof8UebgrciVgw:Y:vgDNJbbbZJbbb:;avcu9kEMgq:lJbbb9p9DTmbaq:Ohkxekcjjjj94hkkalclf8Uebhvalcdf8UebhxalarcefciGcetfak87ebdndnax:YgqaDNJbbbZJbbb:;axcu9kEMgm:lJbbb9p9DTmbam:Ohxxekcjjjj94hxkabaiarciGgkfcd7cetfax87ebdndnav:YgmaDNJbbbZJbbb:;avcu9kEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkalarcufciGcetfav87ebdndnawaw2:ZgPaPMaoaoN:taqaqN:tamamN:tgoJbbbbaoJbbbb9GE:raDNJbbbZMgD:lJbbb9p9DTmbaD:Ohrxekcjjjj94hrkalakcetfar87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk:Tvirud99eudndnadcl9hmbaeTmeindndnabRbbgiabcefgl8Sbbgvabcdfgo8Sbbgrf9R:YJbbuJabcifgwRbbgdce4adVgDcd4aDVgDcl4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax86bbdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao86bbdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai86bbdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad86bbabclfhbaecufgembxdkkaeTmbindndnab8Vebgiabcdfgl8Uebgvabclfgo8Uebgrf9R:YJbFu9habcofgw8Vebgdce4adVgDcd4aDVgDcl4aDVgDcw4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax87ebdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao87ebdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai87ebdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad87ebabcwfhbaecufgembkkk9teiucbcbyd:K:G:cjbgeabcifc98GfgbBd:K:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk83dbcj:Gdk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:K:Gdkl8W:qbb";
    var wasm_simd = "b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuixkbbebeeddddilve9Weeeviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WbwY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbDl79IV9Rbqq:W9Dklbzik94evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaeai86b:q:W:cjbaecitab8Piw83i:q:G:cjbaecefgecjd9hmbkk:JBl8Aud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaialfgxar9RhodnadTgmmbavaoad;8qbbkaicefhPcj;abad9Uc;WFbGcjdadca0EhsdndndnadTmbaoadfhzcbhHinaeaH9nmdaxaP9RaD6miabaHad2fhOaPaDfhAasaeaH9RaHasfae6EgCcsfgocl4cifcd4hXavcj;cbfaoc9WGgQcetfhLavcj;cbfaQci2fhKavcj;cbfaQfhYcbh8Aaoc;ab6hEincbh3dnawTmbaPa8Acd4fRbbh3kcbh5avcj;cbfh8Eindndndndna3a5cet4ciGgoc9:fPdebdkaxaA9RaQ6mwdnaQTmbavcj;cbfa5aQ2faAaQ;8qbbkaAaCfhAxdkaQTmeavcj;cbfa5aQ2fcbaQ;8kbxekaxaA9RaX6moaoclVcbawEhraAaXfhocbhidnaEmbaxao9Rc;Gb6mbcbhlina8EalfhidndndndndndnaAalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiczfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaicafaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaoclffaqRb:q:W:cjbfhoxikaic8Wfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaocwffaqRb:q:W:cjbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitpbi:q:G:cjbaiRb:q:W:cjbgipsaoRbegqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqRb:q:W:cjbfhokalc;abfhialcjefaQ0meaihlaxao9Rc;Fb0mbkkdnaiaQ9pmbaici4hlinaxao9RcK6mwa8EaifhqdndndndndndnaAaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaoclffagRb:q:W:cjbfhoxikaqaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaocwffagRb:q:W:cjbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpkbbahaocdffagRb:q:W:cjbfhokalcdfhlaiczfgiaQ6mbkkaohAaoTmoka8EaQfh8Ea5cefg5cl9hmbkdndndndnawTmbaza8Acd4fRbbglciGPlbedwbkaQTmdavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep9Ta8Fpxeeeeeeeeeeeeeeeegap9op9Hp9rg8Fa8Jp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ugap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp9Ugap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp9Ugap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9AbbbaladfhlaoczfgoaQ6mbxikkaQTmeavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep:nea8Fpxebebebebebebebebgap9op:bep9rg8Fa8Jp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oegap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp:oegap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp:oegap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9AbbbaladfhlaoczfgoaQ6mbxdkkaQTmbcbhocbalcl4gl9Rc8FGhiavcjdfa8Afhrava8Afpbdbhainaravcj;cbfaofpblbg8JaYaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaLaofpblbg8MaKaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Faap9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8LaypmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9AbbbaradfhraoczfgoaQ6mbkka8Aclfg8Aad6mbkdnaCad2goTmbaOavcjdfao;8qbbkdnammbavavcjdfaCcufad2fad;8qbbkaCaHfhHc9:hoaAhPaAmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdasaeao9Raoasfae6Eaofgoae6mbkaial9RhPkcbc99axaP9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbkNsezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk;Toio97eue97aec98Ghedndnadcl9hmbaeTmecbhdinababpbbbgicKp:RecKp:Sep;6eglaicwp:RecKp:Sep;6ealp;Geaiczp:RecKp:Sep;6egvp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgwp9op9rp;Keglpxbb;:9cbb;:9cbb;:9cbb;:9calalp;Meaoaop;Meavaravawp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFbbbFbbbFbbbFbbbp9oaipxbbbFbbbFbbbFbbbFp9op9qalavp;Mearp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaoavp;Mearp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgDaDpbbbgipxbbbbbbFFbbbbbbFFgwp9oabpbbbgoaipmbediwDqkzHOAKY8AEgvczp:Reczp:Sep;6eglaoaipmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eavczp:Sep;6egvp;Gealp;Gep;Kep;Legipxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgqp9op9rp;Keglpxb;:FSb;:FSb;:FSb;:FSalalp;Meaiaip;Meavaravaqp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbp9oaiavp;Mearp;Keczp:Rep9qgialavp;Mearp;KepxFFbbFFbbFFbbFFbbp9oglpmwDKYqk8AExm35Ps8E8Fp9qpkbbabaoawp9oaialpmbezHdiOAlvCXorQLp9qpkbbabcafhbadclfgdae6mbkkk;2ileue97euo97dnaec98GgiTmbcbheinabcKfpx:ji:1S:ji:1S:ji:1S:ji:1SabpbbbglabczfgvpbbbgopmlvorxmPsCXQL358E8Fgrczp:Segwpxibbbibbbibbbibbbp9qp;6egDp;NegqaDaDp;MegDaDp;KealaopmbediwDqkzHOAKY8AEgDczp:Reczp:Sep;6eglalp;MeaDczp:Sep;6egoaop;Mearczp:Reczp:Sep;6egrarp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jep;Mepxbbn0bbn0bbn0bbn0gDp;KepxFFbbFFbbFFbbFFbbgkp9oaqaop;MeaDp;Keczp:Rep9qgoaqalp;MeaDp;Keakp9oaqarp;MeaDp;Keczp:Rep9qgDpmwDKYqk8AExm35Ps8E8Fglp5eawclp:RegqpEi:T:j83ibavalp5baqpEd:T:j83ibabcwfaoaDpmbezHdiOAlvCXorQLgDp5eaqpEe:T:j83ibabaDp5baqpEb:T:j83ibabcafhbaeclfgeai6mbkkkuee97dnadcd4ae2c98GgeTmbcbhdinababpbbbgicwp:Recwp:Sep;6eaicep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbabczfhbadclfgdae6mbkkk:Sodw97euaec98Ghedndnadcl9hmbaeTmecbhdinabpxbbuJbbuJbbuJbbuJabpbbbgicKp:TeglaicYp:Tep9qgvcdp:Teavp9qgvclp:Teavp9qgop;6ep;Negvaicwp:RecKp:SegraipxFbbbFbbbFbbbFbbbgwp9ogDp:Uep;6ep;Mepxbbn0bbn0bbn0bbn0gqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9oavaDarp:Xeaiczp:RecKp:Segip:Uep;6ep;Meaqp;Keawp9op9qavaDaraip:Uep:Xep;6ep;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qavaoalcep:Rep9oalpxebbbebbbebbbebbbp9op9qp;6ep;Meaqp;KecKp:Rep9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgkpxbFu9hbFu9hbFu9hbFu9habpbbbglakpbbbgrpmlvorxmPsCXQL358E8Fgvczp:TegqavcHp:Tep9qgicdp:Teaip9qgiclp:Teaip9qgicwp:Teaip9qgop;6ep;NegialarpmbediwDqkzHOAKY8AEgDpxFFbbFFbbFFbbFFbbglp9ograDczp:Segwp:Ueavczp:Reczp:SegDp:Xep;6ep;Mepxbbn0bbn0bbn0bbn0gvp;Kealp9oaiarawaDp:Uep:Xep;6ep;Meavp;Keczp:Rep9qgwaiaoaqcep:Rep9oaqpxebbbebbbebbbebbbp9op9qp;6ep;Meavp;Keczp:ReaiaDarp:Uep;6ep;Meavp;Kealp9op9qgipmwDKYqk8AExm35Ps8E8FpkbbabawaipmbezHdiOAlvCXorQLpkbbabcafhbadclfgdae6mbkkk9teiucbcbydj:G:cjbgeabcifc98GfgbBdj:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkxebcj:Gdklz:zbb";
    var detector = new Uint8Array([
      0,
      97,
      115,
      109,
      1,
      0,
      0,
      0,
      1,
      4,
      1,
      96,
      0,
      0,
      3,
      3,
      2,
      0,
      0,
      5,
      3,
      1,
      0,
      1,
      12,
      1,
      0,
      10,
      22,
      2,
      12,
      0,
      65,
      0,
      65,
      0,
      65,
      0,
      252,
      10,
      0,
      0,
      11,
      7,
      0,
      65,
      0,
      253,
      15,
      26,
      11
    ]);
    var wasmpack = new Uint8Array([
      32,
      0,
      65,
      2,
      1,
      106,
      34,
      33,
      3,
      128,
      11,
      4,
      13,
      64,
      6,
      253,
      10,
      7,
      15,
      116,
      127,
      5,
      8,
      12,
      40,
      16,
      19,
      54,
      20,
      9,
      27,
      255,
      113,
      17,
      42,
      67,
      24,
      23,
      146,
      148,
      18,
      14,
      22,
      45,
      70,
      69,
      56,
      114,
      101,
      21,
      25,
      63,
      75,
      136,
      108,
      28,
      118,
      29,
      73,
      115
    ]);
    if (typeof WebAssembly !== "object") {
      return {
        supported: false
      };
    }
    var wasm = WebAssembly.validate(detector) ? unpack(wasm_simd) : unpack(wasm_base);
    var instance;
    var ready2 = WebAssembly.instantiate(wasm, {}).then(function(result) {
      instance = result.instance;
      instance.exports.__wasm_call_ctors();
    });
    function unpack(data) {
      var result = new Uint8Array(data.length);
      for (var i = 0; i < data.length; ++i) {
        var ch = data.charCodeAt(i);
        result[i] = ch > 96 ? ch - 97 : ch > 64 ? ch - 39 : ch + 4;
      }
      var write = 0;
      for (var i = 0; i < data.length; ++i) {
        result[write++] = result[i] < 60 ? wasmpack[result[i]] : (result[i] - 60) * 64 + result[++i];
      }
      return result.buffer.slice(0, write);
    }
    function decode(instance2, fun, target, count, size, source, filter) {
      var sbrk = instance2.exports.sbrk;
      var count4 = count + 3 & ~3;
      var tp = sbrk(count4 * size);
      var sp = sbrk(source.length);
      var heap = new Uint8Array(instance2.exports.memory.buffer);
      heap.set(source, sp);
      var res = fun(tp, count, size, sp, source.length);
      if (res == 0 && filter) {
        filter(tp, count4, size);
      }
      target.set(heap.subarray(tp, tp + count * size));
      sbrk(tp - sbrk(0));
      if (res != 0) {
        throw new Error("Malformed buffer data: " + res);
      }
    }
    var filters = {
      NONE: "",
      OCTAHEDRAL: "meshopt_decodeFilterOct",
      QUATERNION: "meshopt_decodeFilterQuat",
      EXPONENTIAL: "meshopt_decodeFilterExp",
      COLOR: "meshopt_decodeFilterColor"
    };
    var decoders = {
      ATTRIBUTES: "meshopt_decodeVertexBuffer",
      TRIANGLES: "meshopt_decodeIndexBuffer",
      INDICES: "meshopt_decodeIndexSequence"
    };
    var workers = [];
    var requestId = 0;
    function createWorker(url) {
      var worker = {
        object: new Worker(url),
        pending: 0,
        requests: {}
      };
      worker.object.onmessage = function(event) {
        var data = event.data;
        worker.pending -= data.count;
        worker.requests[data.id][data.action](data.value);
        delete worker.requests[data.id];
      };
      return worker;
    }
    function initWorkers(count) {
      var source = "self.ready = WebAssembly.instantiate(new Uint8Array([" + new Uint8Array(wasm) + "]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = " + workerProcess.name + ";" + decode.toString() + workerProcess.toString();
      var blob = new Blob([source], { type: "text/javascript" });
      var url = URL.createObjectURL(blob);
      for (var i = workers.length; i < count; ++i) {
        workers[i] = createWorker(url);
      }
      for (var i = count; i < workers.length; ++i) {
        workers[i].object.postMessage({});
      }
      workers.length = count;
      URL.revokeObjectURL(url);
    }
    function decodeWorker(count, size, source, mode, filter) {
      var worker = workers[0];
      for (var i = 1; i < workers.length; ++i) {
        if (workers[i].pending < worker.pending) {
          worker = workers[i];
        }
      }
      return new Promise(function(resolve, reject) {
        var data = new Uint8Array(source);
        var id = ++requestId;
        worker.pending += count;
        worker.requests[id] = { resolve, reject };
        worker.object.postMessage({ id, count, size, source: data, mode, filter }, [data.buffer]);
      });
    }
    function workerProcess(event) {
      var data = event.data;
      self.ready.then(function(instance2) {
        if (!data.id) {
          return self.close();
        }
        try {
          var target = new Uint8Array(data.count * data.size);
          decode(instance2, instance2.exports[data.mode], target, data.count, data.size, data.source, instance2.exports[data.filter]);
          self.postMessage({ id: data.id, count: data.count, action: "resolve", value: target }, [target.buffer]);
        } catch (error) {
          self.postMessage({ id: data.id, count: data.count, action: "reject", value: error });
        }
      });
    }
    return {
      ready: ready2,
      supported: true,
      useWorkers: function(count) {
        initWorkers(count);
      },
      decodeVertexBuffer: function(target, count, size, source, filter) {
        decode(instance, instance.exports.meshopt_decodeVertexBuffer, target, count, size, source, instance.exports[filters[filter]]);
      },
      decodeIndexBuffer: function(target, count, size, source) {
        decode(instance, instance.exports.meshopt_decodeIndexBuffer, target, count, size, source);
      },
      decodeIndexSequence: function(target, count, size, source) {
        decode(instance, instance.exports.meshopt_decodeIndexSequence, target, count, size, source);
      },
      decodeGltfBuffer: function(target, count, size, source, mode, filter) {
        decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
      },
      decodeGltfBufferAsync: function(count, size, source, mode, filter) {
        if (workers.length > 0) {
          return decodeWorker(count, size, source, decoders[mode], filters[filter]);
        }
        return ready2.then(function() {
          var target = new Uint8Array(count * size);
          decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
          return target;
        });
      }
    };
  })();

  // tank.js
  var read = (url) => new import_GLTFLoader.GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).catch((cause) => {
    throw new Error(`Missing file: ${url}`, { cause });
  });
  var V2 = (x = 0, y = 0, z = 0) => new T4.Vector3(x, y, z);
  var DEG = Math.PI / 180;
  var HERE = "";
  var gun = (speed, size, boom, more) => ({ look: "shell", speed, drop: 0.15, size, range: 400, colour: "#ffcf8a", boom, ...more });
  var TANKS = {
    sherman: { name: "Sherman M4A3", side: "american", speed: 11.6, back: 3, power: 2.4, brake: 5, steer: 32, cog: 0.3145, turn: 24, lift: 9, down: -10, up: 25, reload: 3.5, kick: 0.3, size: 1, shot: gun(110, 0.55, 1.5, { drop: 0.2 }), burn: [[0, 1.95, -1.9, 1.15], [-0.2, 2.3, 0.2, 0.9]] },
    panther: { name: "Panther Ausf. G", side: "german", speed: 12.8, back: 3, power: 2.6, brake: 5, steer: 30, cog: 0.4058, turn: 18, lift: 7, down: -8, up: 18, reload: 4.5, kick: 0.42, size: 1.1, slots: true, shot: gun(150, 0.6, 1.7), burn: [[0, 1.95, -1.9, 1.15], [0.2, 2.3, 0.2, 0.9]] },
    t72: { name: "T-72", side: "soviet", speed: 16.7, back: 1.2, power: 2.8, brake: 5, steer: 32, cog: 0.305, turn: 18, lift: 6, down: -6, up: 14, reload: 7, kick: 0.34, size: 1.25, shot: gun(170, 0.7, 1.9), burn: [[0, 1.6, -2.3, 1.1], [0, 1.5, 0.3, 1.3]] },
    m1a1: { name: "M1A1 Abrams", side: "american", speed: 18.5, back: 11, power: 3.6, brake: 6, steer: 38, cog: 0.34, turn: 40, lift: 20, down: -10, up: 20, reload: 6, kick: 0.32, size: 1.25, shot: gun(170, 0.7, 1.9), burn: [[0, 1.65, -2.6, 1.2], [-0.6, 2.5, -1.3, 0.9]] },
    bradley: { name: "M2 Bradley", side: "american", speed: 17, back: 4, power: 3, brake: 6, steer: 38, cog: 0.268, turn: 60, lift: 60, down: -9, up: 59, auto: true, reload: 0.3, kick: 0.07, size: 0.42, shot: gun(170, 1.8, 0.35, { look: "streak", drop: 0.1, colour: "#ff9a4a" }), burn: [[-0.7, 1.75, 1.6, 1.05], [-0.26, 2.3, -0.1, 0.85]] },
    bmp2: { name: "BMP-2", side: "soviet", speed: 18, back: 3, power: 3.2, brake: 6, steer: 40, cog: 0.262, turn: 30, lift: 35, down: -5, up: 74, auto: true, reload: 0.2, kick: 0.08, size: 0.45, slots: true, shot: gun(165, 1.8, 0.4, { look: "streak", drop: 0.1, colour: "#9dff8a" }), burn: [[-0.6, 1.45, 1.1, 1], [0, 1.5, 0, 1]] },
    humvee: { name: "Humvee with a .50", side: "american", speed: 27, back: 6, power: 4.2, brake: 8, wheels: { base: 3.3, lock: 33 }, seat: [0.12, -0.93, -0.48], turn: 110, lift: 90, down: -20, up: 50, auto: true, reload: 0.12, kick: 0.03, size: 0.26, shot: { look: "streak", speed: 180, drop: 0.1, size: 1.4, range: 400, colour: "#ffb45a" }, burn: [[0, 1.05, 1.5, 0.85], [0, 1.6, -0.4, 0.7]] }
  };
  var files = /* @__PURE__ */ new Map();
  var LEVEL = { high: "high", mid10: "mid", mid: "mid", low: "low" };
  function gather(scene) {
    scene.updateMatrixWorld(true);
    const parts = [];
    scene.traverse((o) => {
      if (/^(link|road|behind|idler|drive|tyre)-\d+$/.test(o.name)) parts.push(o);
    });
    if (!parts.length) return null;
    parts.sort((a, b) => a.name < b.name ? -1 : 1);
    let material;
    const shapes = parts.map((o, i) => {
      let m;
      o.traverse((c) => {
        if (c.isMesh) m = c;
      });
      material ??= m.material.clone();
      const g = new T4.BufferGeometry().setIndex(m.geometry.index), n = m.geometry.attributes.position.count;
      for (const k of ["position", "normal", "uv"]) {
        const a = m.geometry.attributes[k], f = new Float32Array(n * a.itemSize);
        for (let v = 0; v < n; v++) for (let c = 0; c < a.itemSize; c++) f[v * a.itemSize + c] = a.getComponent(v, c);
        g.setAttribute(k, new T4.BufferAttribute(f, a.itemSize));
      }
      const bone = new Uint16Array(n * 4), much = new Float32Array(n * 4);
      for (let v = 0; v < n; v++) {
        bone[v * 4] = i;
        much[v * 4] = 1;
      }
      g.setAttribute("skinIndex", new T4.BufferAttribute(bone, 4)).setAttribute("skinWeight", new T4.BufferAttribute(much, 4)).applyMatrix4(m.matrixWorld).computeBoundingBox();
      return g;
    });
    const gear = { geometry: mergeGeometries(shapes), material, inverse: parts.map((o) => o.matrixWorld.clone().invert()), wheels: [], tracks: { left: [], right: [] }, sides: [new T4.Box3(), new T4.Box3()] };
    parts.forEach((o, i) => {
      const at = V2().setFromMatrixPosition(o.matrixWorld), side = at.x > 0 ? "left" : "right", e = o.matrixWorld.elements, kind = o.name.split("-")[0];
      gear.sides[+(at.x > 0)].union(shapes[i].boundingBox);
      if (kind === "link") gear.tracks[side].push({ i, at, dy: e[9], dz: e[10] });
      else gear.wheels.push({ i, at, side, kind, r: shapes[i].boundingBox.max.y - at.y, rest: new T4.Matrix4().extractRotation(o.matrixWorld) });
      o.removeFromParent();
    });
    const L = gear.tracks.left;
    gear.pitch = Math.max(0, ...L.map((l, k) => l.at.distanceTo(L[(k + 1) % L.length].at)));
    gear.half = Math.abs((L[0] || gear.wheels[0]).at.x);
    return gear;
  }
  var Tank = class _Tank extends T4.Group {
    static async load(kind, { quality = "mid10", art = "regular", noir = null, wreck = true, destroyed = false, ground = 0, base = HERE, renderer = null } = {}) {
      if (!TANKS[kind]) throw new Error(`No tank called ${kind}. There are ${Object.keys(TANKS).join(" and ")}`);
      if (!LEVEL[quality]) throw new Error(`quality must be one of ${Object.keys(LEVEL).join(", ")}`);
      const get = async (state) => {
        const url = `${base}${kind}-${state}.${LEVEL[quality]}.glb`;
        if (!files.has(url)) files.set(url, read(url).then((f) => ({ scene: f.scene, gear: gather(f.scene) })).catch((e) => {
          files.delete(url);
          throw e;
        }));
        const { scene, gear } = await files.get(url), o = scene.clone();
        if (gear) {
          const bones = gear.inverse.map((m2) => {
            const b = new T4.Bone();
            b.matrixWorld.copy(m2).invert();
            return b;
          }), m = new T4.SkinnedMesh(gear.geometry, gear.material);
          m.bindMode = "detached";
          m.bind(new T4.Skeleton(bones, gear.inverse), new T4.Matrix4());
          m.name = "gear";
          m.userData.gear = gear;
          m.raycast = (r2, hits) => {
            const back = m.matrixWorld.clone().invert(), here = r2.ray.clone().applyMatrix4(back);
            for (const b of gear.sides) {
              const p = here.intersectBox(b, V2());
              if (!p) continue;
              p.applyMatrix4(m.matrixWorld);
              const distance = r2.ray.origin.distanceTo(p);
              if (distance >= r2.near && distance <= r2.far) hits.push({ distance, point: p, object: m });
            }
          };
          o.add(m);
        }
        o.traverse((m) => {
          if (m.isMesh) {
            m.castShadow = m.receiveShadow = true;
            if (renderer) {
              for (const t of ["map", "normalMap", "roughnessMap"]) if (m.material[t]) renderer.initTexture(m.material[t]);
            }
          }
        });
        return o;
      };
      const [whole, broken] = await Promise.all([get("whole"), wreck || destroyed ? get("wreck") : null]);
      return new _Tank(kind, whole, broken, { quality, art, noir, ground, destroyed });
    }
    constructor(kind, whole, broken, { quality, art, noir, ground, destroyed }) {
      super();
      const s = this.spec = TANKS[kind];
      this.kind = kind;
      this.config = { art, noir, quality };
      this.name = kind;
      this.whole = whole;
      this.broken = broken;
      this.body = new T4.Group();
      this.add(this.body);
      this.body.add(whole);
      if (broken) {
        this.body.add(broken);
        broken.visible = false;
      }
      [this.hull, this.turret, this.gun, this.barrel, this.muzzle, this.gear] = ["hull", "turret", "gun", "barrel", "muzzle", "gear"].map((n) => whole.getObjectByName(n));
      this.yaw = this.pitch = 0;
      this.since = 1e3;
      this.target = null;
      this.fire_ = 0;
      if (s.seat) {
        this.seat = new T4.Object3D();
        this.seat.position.set(...s.seat);
        this.turret.add(this.seat);
      }
      this.thrown = 0;
      this.rest = this.barrel.position.clone();
      this.ground = typeof ground === "function" ? ground : null;
      this.sticks = [0, 0];
      this.speed = this.swing = this.lean = this.wheel = 0;
      this.run = { left: 0, right: 0 };
      this.way = null;
      this.blast = new Blast({ ground: this.ground ? 0 : ground, art, noir });
      this.add(this.blast);
      this.dead = false;
      if (broken) {
        const t = this.lid = broken.getObjectByName("turret");
        this.lies = { p: t.position.clone(), q: t.quaternion.clone() };
      }
      if (art !== "regular" || noir) {
        for (const o of [whole, broken]) if (o) paint(o, art === "mainstreet" ? "toon" : art, noir);
      }
      if (destroyed) {
        this.destroy({ bang: false });
      }
    }
    roll({ wheels, tracks, pitch }) {
      const bones = this.gear.skeleton.bones;
      for (const w of wheels) {
        const m = bones[w.i].matrixWorld.makeRotationX(this.run[w.side] / (w.kind === "drive" ? this.spec.cog : w.r)).multiply(w.rest);
        if (w.kind === "tyre" && w.at.z > 0) m.premultiply(new T4.Matrix4().makeRotationY(-this.wheel));
        m.setPosition(w.at);
      }
      for (const side of ["left", "right"]) {
        const L = tracks[side], n = L.length, by = (-this.run[side] / pitch % n + n) % n, skip = Math.floor(by), t = by - skip;
        L.forEach((l, k) => {
          const a = L[(k + skip) % n], b = L[(k + skip + 1) % n], dy = a.dy + (b.dy - a.dy) * t, dz = a.dz + (b.dz - a.dz) * t, d = Math.hypot(dy, dz) || 1;
          bones[l.i].matrixWorld.set(1, 0, 0, a.at.x, 0, dz / d, dy / d, a.at.y + (b.at.y - a.at.y) * t, 0, -dy / d, dz / d, a.at.z + (b.at.z - a.at.z) * t, 0, 0, 0, 1);
        });
      }
    }
    // each link moves on towards the place of the next one
    dispose() {
      this.removeFromParent();
      this.gear?.skeleton.dispose();
      for (const o of [this.whole, this.broken]) if (o) paint(o);
      this.blast.dispose();
    }
    // the shapes and pictures stay for the next one
  };
  return __toCommonJS(stdin_exports);
})();
return vehicles
}
