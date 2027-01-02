// @ts-nocheck
// Copied by tools/sdk/import-people.mjs. Do not edit: change the original and copy it again.
// With fflate (MIT, Copyright 2023 Arjun Barrett), which writes the zip.
/** The people builder's sprite sheets. `sprite-maker.ts` is what a page uses. */
export function makeSheets(__given) {
var sheets = (() => {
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

  // handed:__given.library
  var require_given = __commonJS({
    "handed:__given.library"(exports, module) {
      module.exports = __given.library;
    }
  });

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    atlas: () => atlas,
    pack: () => pack,
    sheets: () => sheets
  });

  // vfx.js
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
    for (let i2 = 0; i2 < geometries.length; ++i2) {
      const geometry = geometries[i2];
      let attributesCount = 0;
      let morphAttributesCount = 0;
      if (isIndexed !== (geometry.index !== null)) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i2 + ". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.");
        return null;
      }
      for (const name in geometry.attributes) {
        if (!attributesUsed.has(name)) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i2 + '. All geometries must have compatible attributes; make sure "' + name + '" attribute exists among all geometries, or in none of them.');
          return null;
        }
        if (attributes[name] === void 0) attributes[name] = [];
        attributes[name].push(geometry.attributes[name]);
        attributesCount++;
      }
      if (attributesCount !== attributesUsed.size) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i2 + ". Make sure all geometries have the same number of attributes.");
        return null;
      }
      if (morphTargetsRelative !== geometry.morphTargetsRelative) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i2 + ". .morphTargetsRelative must be consistent throughout all geometries.");
        return null;
      }
      for (const name in geometry.morphAttributes) {
        if (!morphAttributesUsed.has(name)) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i2 + ".  .morphAttributes must be consistent throughout all geometries.");
          return null;
        }
        if (geometry.morphAttributes[name].length !== geometries[0].morphAttributes[name].length) {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i2 + '. All geometries must have the same number of morph targets for the "' + name + '" morph attribute.');
          return null;
        }
        if (morphAttributes[name] === void 0) morphAttributes[name] = [];
        morphAttributes[name].push(geometry.morphAttributes[name]);
        morphAttributesCount++;
      }
      if (morphAttributesCount !== morphAttributesUsed.size) {
        console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i2 + ". Make sure all geometries have the same number of morph attributes.");
        return null;
      }
      if (useGroups) {
        let count;
        if (isIndexed) {
          count = geometry.index.count;
        } else if (geometry.attributes.position !== void 0) {
          count = geometry.attributes.position.count;
        } else {
          console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i2 + ". The geometry must have either an index or a position attribute");
          return null;
        }
        mergedGeometry.addGroup(offset, count, i2);
        offset += count;
      }
    }
    if (isIndexed) {
      let indexOffset = 0;
      const mergedIndex = [];
      for (let i2 = 0; i2 < geometries.length; ++i2) {
        const index = geometries[i2].index;
        for (let j = 0; j < index.count; ++j) {
          mergedIndex.push(index.getX(j) + indexOffset);
        }
        indexOffset += geometries[i2].attributes.position.count;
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
      for (let i2 = 0; i2 < numMorphTargets; ++i2) {
        const morphAttributesToMerge = [];
        for (let j = 0; j < morphAttributes[name].length; ++j) {
          morphAttributesToMerge.push(morphAttributes[name][j][i2]);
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
    for (let i2 = 0; i2 < attributes.length; ++i2) {
      const attribute = attributes[i2];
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
    for (let i2 = 0; i2 < attributes.length; ++i2) {
      const attribute = attributes[i2];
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

  // vfx.js
  var import_people = __toESM(require_given());
  var forward = new T.Vector3(0, 0, 1);
  var hidden = 1e-4;
  function firearm(w) {
    return ["long", "pistol"].includes(w?.hold) && !["arrow", "note", "puff", "self"].includes(w.shot?.look);
  }
  function gunSize(w) {
    return w.mech ? 0.86 : w.hold === "pistol" ? 0.31 : 0.53;
  }
  function shapes() {
    const rays = [];
    for (let i2 = 0; i2 < 13; ++i2) {
      const a = i2 * 2.4, r = i2 ? 0.14 + i2 % 5 * 0.054 : 0;
      const end = new T.Vector3(r * Math.cos(a), r * Math.sin(a), i2 ? 0.23 + i2 % 4 * 0.17 : 1);
      const h = end.length();
      const ray = new T.ConeGeometry(i2 ? 0.02 + i2 % 3 * 0.024 : 0.14, h, 6).translate(0, h / 2, 0);
      const colors = [];
      for (let j = 0; j < ray.attributes.position.count; j++)
        colors.push(...ray.attributes.position.getY(j) > 0.1 ? [1, 0.035, 1e-3] : [1, 0.86, 0.31]);
      ray.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      rays.push(
        ray.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), end.normalize()))
      );
    }
    const smoke = [
      [0.2, 0, 0, 0],
      [0.17, 0.12, 0.09, 0.18],
      [0.19, -0.08, 0.06, 0.28]
    ].map(([r, x2, y, z]) => new T.IcosahedronGeometry(r, 1).translate(x2, y, z));
    return [
      new T.Mesh(
        mergeGeometries(rays),
        new T.MeshStandardMaterial({
          name: "powderFlash",
          vertexColors: true,
          emissive: new T.Color(1, 0.082, 1e-3)
        })
      ),
      new T.Mesh(
        mergeGeometries(smoke),
        new T.MeshStandardMaterial({
          name: "powderSmoke",
          color: 10525588,
          transparent: true,
          opacity: 0.28,
          depthWrite: false
        })
      )
    ];
  }
  var MuzzleEffects = class {
    parts = [];
    add(clip, parent, strikes, size, offset = [0, 0, 0], axis = [0, 0, 1]) {
      if (!parent) return;
      const shots = [strikes].flat().filter((t) => Number.isFinite(t) && t >= 0 && t < clip.duration);
      if (!shots.length) return;
      this.templates ??= shapes();
      const group = new T.Group();
      group.name = "muzzleFX" + this.parts.length;
      group.position.set(offset[0] ?? 0, offset[1] ?? 0, offset[2] ?? 0);
      group.quaternion.setFromUnitVectors(forward, new T.Vector3(...axis).normalize());
      parent.add(group);
      const scale = parent.getWorldScale(new T.Vector3());
      group.scale.set(size / Math.abs(scale.x), size / Math.abs(scale.y), size / Math.abs(scale.z));
      const [flash, smoke] = this.templates.map((o) => o.clone());
      group.add(flash, smoke);
      const bindings = [];
      const track = (mesh, key, times, values) => {
        const tr = new T.VectorKeyframeTrack(mesh.name + "." + key, times, values);
        clip.tracks.push(tr);
        bindings.push([mesh[key], tr.createInterpolant()]);
      };
      const end = clip.duration;
      for (const [mesh, kind, curve] of [
        [
          flash,
          "Flash",
          [
            [0, 1],
            [0.045, 0.91],
            [0.105, 0.42],
            [0.15, 0]
          ]
        ],
        [
          smoke,
          "Smoke",
          [
            [0, 0],
            [0.18, 0.91],
            [0.41, 1.25],
            [0.74, 0.7],
            [0.97, 0]
          ]
        ]
      ]) {
        let key = function(t, s, age) {
          if (t <= times.at(-1) || t >= end) return;
          times.push(t);
          scales.push(...Array(3).fill(Math.max(hidden, s)));
          positions.push(0, 0.64 * age, 0.73 * Math.sqrt(age));
        };
        mesh.name = group.name + kind;
        mesh.scale.setScalar(hidden);
        const times = [0], scales = [hidden, hidden, hidden], positions = [0, 0, 0];
        shots.forEach((at, i2) => {
          const stop = Math.min(end, (shots[i2 + 1] ?? end) - 0.02);
          const span = Math.min(1, Math.max(1e-3, stop - at) / curve.at(-1)[0]);
          key(at - 0.018, 0, 0);
          for (const [age, s] of curve) key(at + age * span, s, age * span);
        });
        times.push(end);
        scales.push(hidden, hidden, hidden);
        track(mesh, "scale", times, scales);
        if (mesh === smoke) track(mesh, "position", times, [...positions, 0, 0, 0]);
      }
      this.parts.push({ clip, group, bindings });
    }
    weapon(clip, object, w, strikes) {
      if (!object || !firearm(w)) return;
      object.updateWorldMatrix(true, true);
      this.add(clip, object, strikes, gunSize(w), w.tip ?? (0, import_people.tip)(object, w), w.mech ? [0, 0, 1] : [-1, 0, 0]);
    }
    person(clip, figure, move, copies) {
      const about = figure.about(move);
      if (about?.how !== "shoot") return;
      const parts = figure.mech && move !== "fire" ? figure.modules : [figure.held];
      parts.forEach((held, i2) => {
        const weapon = figure.mech ? figure.config.loadout[i2] : figure.config.weapon;
        this.weapon(clip, copies ? copies.get(held) : held, figure.people.weapons[weapon], about.strike);
      });
    }
    vehicle(clip, root, spec, at) {
      const muzzle = root.getObjectByName("muzzle");
      for (const offset of spec.muzzles || [[0, 0, 0]])
        this.add(clip, muzzle, at, spec.size || 0.6, offset, spec.rounds ? [0, 0, -1] : [0, 0, 1]);
      this.add(clip, root.getObjectByName("aftMuzzle"), at, spec.size);
    }
    sample(clip, t) {
      for (const { clip: other, group, bindings } of this.parts) {
        group.visible = clip === other;
        if (group.visible) for (const [target, curve] of bindings) target.fromArray(curve.evaluate(t));
      }
    }
    dispose() {
      for (const { group } of this.parts) group.removeFromParent();
      for (const mesh of this.templates || []) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
  };
  var armed = (s) => !!(s.kick || s.rolls || s.rounds || s.air && s.shot);

  // sprites.js
  var T2 = __toESM(require_three());
  var import_art = __toESM(require_given());

  // three/examples/jsm/libs/fflate.module.js
  var u8 = Uint8Array;
  var u16 = Uint16Array;
  var i32 = Int32Array;
  var fleb = new u8([
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    2,
    2,
    2,
    2,
    3,
    3,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    0,
    /* unused */
    0,
    0,
    /* impossible */
    0
  ]);
  var fdeb = new u8([
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13,
    /* unused */
    0,
    0
  ]);
  var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var freb = function(eb, start) {
    var b = new u16(31);
    for (var i2 = 0; i2 < 31; ++i2) {
      b[i2] = start += 1 << eb[i2 - 1];
    }
    var r = new i32(b[30]);
    for (var i2 = 1; i2 < 30; ++i2) {
      for (var j = b[i2]; j < b[i2 + 1]; ++j) {
        r[j] = j - b[i2] << 5 | i2;
      }
    }
    return { b, r };
  };
  var _a = freb(fleb, 2);
  var fl = _a.b;
  var revfl = _a.r;
  fl[28] = 258, revfl[258] = 28;
  var _b = freb(fdeb, 0);
  var fd = _b.b;
  var revfd = _b.r;
  var rev = new u16(32768);
  for (i = 0; i < 32768; ++i) {
    x = (i & 43690) >> 1 | (i & 21845) << 1;
    x = (x & 52428) >> 2 | (x & 13107) << 2;
    x = (x & 61680) >> 4 | (x & 3855) << 4;
    rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
  }
  var x;
  var i;
  var hMap = (function(cd, mb, r) {
    var s = cd.length;
    var i2 = 0;
    var l = new u16(mb);
    for (; i2 < s; ++i2) {
      if (cd[i2])
        ++l[cd[i2] - 1];
    }
    var le = new u16(mb);
    for (i2 = 1; i2 < mb; ++i2) {
      le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
    }
    var co;
    if (r) {
      co = new u16(1 << mb);
      var rvb = 15 - mb;
      for (i2 = 0; i2 < s; ++i2) {
        if (cd[i2]) {
          var sv = i2 << 4 | cd[i2];
          var r_1 = mb - cd[i2];
          var v = le[cd[i2] - 1]++ << r_1;
          for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
            co[rev[v] >> rvb] = sv;
          }
        }
      }
    } else {
      co = new u16(s);
      for (i2 = 0; i2 < s; ++i2) {
        if (cd[i2]) {
          co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
        }
      }
    }
    return co;
  });
  var flt = new u8(288);
  for (i = 0; i < 144; ++i)
    flt[i] = 8;
  var i;
  for (i = 144; i < 256; ++i)
    flt[i] = 9;
  var i;
  for (i = 256; i < 280; ++i)
    flt[i] = 7;
  var i;
  for (i = 280; i < 288; ++i)
    flt[i] = 8;
  var i;
  var fdt = new u8(32);
  for (i = 0; i < 32; ++i)
    fdt[i] = 5;
  var i;
  var flm = /* @__PURE__ */ hMap(flt, 9, 0);
  var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
  var shft = function(p) {
    return (p + 7) / 8 | 0;
  };
  var slc = function(v, s, e) {
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    return new u8(v.subarray(s, e));
  };
  var ec = [
    "unexpected EOF",
    "invalid block type",
    "invalid length/literal",
    "invalid distance",
    "stream finished",
    "no stream handler",
    ,
    // determined by compression function
    "no callback",
    "invalid UTF-8 data",
    "extra field too long",
    "date not in range 1980-2099",
    "filename too long",
    "stream finishing",
    "invalid zip data"
    // determined by unknown compression method
  ];
  var err = function(ind, msg, nt) {
    var e = new Error(msg || ec[ind]);
    e.code = ind;
    if (Error.captureStackTrace)
      Error.captureStackTrace(e, err);
    if (!nt)
      throw e;
    return e;
  };
  var wbits = function(d, p, v) {
    v <<= p & 7;
    var o = p / 8 | 0;
    d[o] |= v;
    d[o + 1] |= v >> 8;
  };
  var wbits16 = function(d, p, v) {
    v <<= p & 7;
    var o = p / 8 | 0;
    d[o] |= v;
    d[o + 1] |= v >> 8;
    d[o + 2] |= v >> 16;
  };
  var hTree = function(d, mb) {
    var t = [];
    for (var i2 = 0; i2 < d.length; ++i2) {
      if (d[i2])
        t.push({ s: i2, f: d[i2] });
    }
    var s = t.length;
    var t2 = t.slice();
    if (!s)
      return { t: et, l: 0 };
    if (s == 1) {
      var v = new u8(t[0].s + 1);
      v[t[0].s] = 1;
      return { t: v, l: 1 };
    }
    t.sort(function(a, b) {
      return a.f - b.f;
    });
    t.push({ s: -1, f: 25001 });
    var l = t[0], r = t[1], i0 = 0, i1 = 1, i22 = 2;
    t[0] = { s: -1, f: l.f + r.f, l, r };
    while (i1 != s - 1) {
      l = t[t[i0].f < t[i22].f ? i0++ : i22++];
      r = t[i0 != i1 && t[i0].f < t[i22].f ? i0++ : i22++];
      t[i1++] = { s: -1, f: l.f + r.f, l, r };
    }
    var maxSym = t2[0].s;
    for (var i2 = 1; i2 < s; ++i2) {
      if (t2[i2].s > maxSym)
        maxSym = t2[i2].s;
    }
    var tr = new u16(maxSym + 1);
    var mbt = ln(t[i1 - 1], tr, 0);
    if (mbt > mb) {
      var i2 = 0, dt = 0;
      var lft = mbt - mb, cst = 1 << lft;
      t2.sort(function(a, b) {
        return tr[b.s] - tr[a.s] || a.f - b.f;
      });
      for (; i2 < s; ++i2) {
        var i2_1 = t2[i2].s;
        if (tr[i2_1] > mb) {
          dt += cst - (1 << mbt - tr[i2_1]);
          tr[i2_1] = mb;
        } else
          break;
      }
      dt >>= lft;
      while (dt > 0) {
        var i2_2 = t2[i2].s;
        if (tr[i2_2] < mb)
          dt -= 1 << mb - tr[i2_2]++ - 1;
        else
          ++i2;
      }
      for (; i2 >= 0 && dt; --i2) {
        var i2_3 = t2[i2].s;
        if (tr[i2_3] == mb) {
          --tr[i2_3];
          ++dt;
        }
      }
      mbt = mb;
    }
    return { t: new u8(tr), l: mbt };
  };
  var ln = function(n, l, d) {
    return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
  };
  var lc = function(c) {
    var s = c.length;
    while (s && !c[--s])
      ;
    var cl = new u16(++s);
    var cli = 0, cln = c[0], cls = 1;
    var w = function(v) {
      cl[cli++] = v;
    };
    for (var i2 = 1; i2 <= s; ++i2) {
      if (c[i2] == cln && i2 != s)
        ++cls;
      else {
        if (!cln && cls > 2) {
          for (; cls > 138; cls -= 138)
            w(32754);
          if (cls > 2) {
            w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
            cls = 0;
          }
        } else if (cls > 3) {
          w(cln), --cls;
          for (; cls > 6; cls -= 6)
            w(8304);
          if (cls > 2)
            w(cls - 3 << 5 | 8208), cls = 0;
        }
        while (cls--)
          w(cln);
        cls = 1;
        cln = c[i2];
      }
    }
    return { c: cl.subarray(0, cli), n: s };
  };
  var clen = function(cf, cl) {
    var l = 0;
    for (var i2 = 0; i2 < cl.length; ++i2)
      l += cf[i2] * cl[i2];
    return l;
  };
  var wfblk = function(out, pos, dat) {
    var s = dat.length;
    var o = shft(pos + 2);
    out[o] = s & 255;
    out[o + 1] = s >> 8;
    out[o + 2] = out[o] ^ 255;
    out[o + 3] = out[o + 1] ^ 255;
    for (var i2 = 0; i2 < s; ++i2)
      out[o + i2 + 4] = dat[i2];
    return (o + 4 + s) * 8;
  };
  var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
    wbits(out, p++, final);
    ++lf[256];
    var _a2 = hTree(lf, 15), dlt = _a2.t, mlb = _a2.l;
    var _b2 = hTree(df, 15), ddt = _b2.t, mdb = _b2.l;
    var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
    var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
    var lcfreq = new u16(19);
    for (var i2 = 0; i2 < lclt.length; ++i2)
      ++lcfreq[lclt[i2] & 31];
    for (var i2 = 0; i2 < lcdt.length; ++i2)
      ++lcfreq[lcdt[i2] & 31];
    var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
    var nlcc = 19;
    for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
      ;
    var flen = bl + 5 << 3;
    var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
    var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
    if (bs >= 0 && flen <= ftlen && flen <= dtlen)
      return wfblk(out, p, dat.subarray(bs, bs + bl));
    var lm, ll, dm, dl;
    wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
    if (dtlen < ftlen) {
      lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
      var llm = hMap(lct, mlcb, 0);
      wbits(out, p, nlc - 257);
      wbits(out, p + 5, ndc - 1);
      wbits(out, p + 10, nlcc - 4);
      p += 14;
      for (var i2 = 0; i2 < nlcc; ++i2)
        wbits(out, p + 3 * i2, lct[clim[i2]]);
      p += 3 * nlcc;
      var lcts = [lclt, lcdt];
      for (var it = 0; it < 2; ++it) {
        var clct = lcts[it];
        for (var i2 = 0; i2 < clct.length; ++i2) {
          var len = clct[i2] & 31;
          wbits(out, p, llm[len]), p += lct[len];
          if (len > 15)
            wbits(out, p, clct[i2] >> 5 & 127), p += clct[i2] >> 12;
        }
      }
    } else {
      lm = flm, ll = flt, dm = fdm, dl = fdt;
    }
    for (var i2 = 0; i2 < li; ++i2) {
      var sym = syms[i2];
      if (sym > 255) {
        var len = sym >> 18 & 31;
        wbits16(out, p, lm[len + 257]), p += ll[len + 257];
        if (len > 7)
          wbits(out, p, sym >> 23 & 31), p += fleb[len];
        var dst = sym & 31;
        wbits16(out, p, dm[dst]), p += dl[dst];
        if (dst > 3)
          wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
      } else {
        wbits16(out, p, lm[sym]), p += ll[sym];
      }
    }
    wbits16(out, p, lm[256]);
    return p + ll[256];
  };
  var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
  var et = /* @__PURE__ */ new u8(0);
  var dflt = function(dat, lvl, plvl, pre, post, st) {
    var s = st.z || dat.length;
    var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
    var w = o.subarray(pre, o.length - post);
    var lst = st.l;
    var pos = (st.r || 0) & 7;
    if (lvl) {
      if (pos)
        w[0] = st.r >> 3;
      var opt = deo[lvl - 1];
      var n = opt >> 13, c = opt & 8191;
      var msk_1 = (1 << plvl) - 1;
      var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
      var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
      var hsh = function(i3) {
        return (dat[i3] ^ dat[i3 + 1] << bs1_1 ^ dat[i3 + 2] << bs2_1) & msk_1;
      };
      var syms = new i32(25e3);
      var lf = new u16(288), df = new u16(32);
      var lc_1 = 0, eb = 0, i2 = st.i || 0, li = 0, wi = st.w || 0, bs = 0;
      for (; i2 + 2 < s; ++i2) {
        var hv = hsh(i2);
        var imod = i2 & 32767, pimod = head[hv];
        prev[imod] = pimod;
        head[hv] = imod;
        if (wi <= i2) {
          var rem = s - i2;
          if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
            pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i2 - bs, pos);
            li = lc_1 = eb = 0, bs = i2;
            for (var j = 0; j < 286; ++j)
              lf[j] = 0;
            for (var j = 0; j < 30; ++j)
              df[j] = 0;
          }
          var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
          if (rem > 2 && hv == hsh(i2 - dif)) {
            var maxn = Math.min(n, rem) - 1;
            var maxd = Math.min(32767, i2);
            var ml = Math.min(258, rem);
            while (dif <= maxd && --ch_1 && imod != pimod) {
              if (dat[i2 + l] == dat[i2 + l - dif]) {
                var nl = 0;
                for (; nl < ml && dat[i2 + nl] == dat[i2 + nl - dif]; ++nl)
                  ;
                if (nl > l) {
                  l = nl, d = dif;
                  if (nl > maxn)
                    break;
                  var mmd = Math.min(dif, nl - 2);
                  var md = 0;
                  for (var j = 0; j < mmd; ++j) {
                    var ti = i2 - dif + j & 32767;
                    var pti = prev[ti];
                    var cd = ti - pti & 32767;
                    if (cd > md)
                      md = cd, pimod = ti;
                  }
                }
              }
              imod = pimod, pimod = prev[imod];
              dif += imod - pimod & 32767;
            }
          }
          if (d) {
            syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
            var lin = revfl[l] & 31, din = revfd[d] & 31;
            eb += fleb[lin] + fdeb[din];
            ++lf[257 + lin];
            ++df[din];
            wi = i2 + l;
            ++lc_1;
          } else {
            syms[li++] = dat[i2];
            ++lf[dat[i2]];
          }
        }
      }
      for (i2 = Math.max(i2, wi); i2 < s; ++i2) {
        syms[li++] = dat[i2];
        ++lf[dat[i2]];
      }
      pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i2 - bs, pos);
      if (!lst) {
        st.r = pos & 7 | w[pos / 8 | 0] << 3;
        pos -= 7;
        st.h = head, st.p = prev, st.i = i2, st.w = wi;
      }
    } else {
      for (var i2 = st.w || 0; i2 < s + lst; i2 += 65535) {
        var e = i2 + 65535;
        if (e >= s) {
          w[pos / 8 | 0] = lst;
          e = s;
        }
        pos = wfblk(w, pos + 1, dat.subarray(i2, e));
      }
      st.i = s;
    }
    return slc(o, 0, pre + shft(pos) + post);
  };
  var crct = /* @__PURE__ */ (function() {
    var t = new Int32Array(256);
    for (var i2 = 0; i2 < 256; ++i2) {
      var c = i2, k = 9;
      while (--k)
        c = (c & 1 && -306674912) ^ c >>> 1;
      t[i2] = c;
    }
    return t;
  })();
  var crc = function() {
    var c = -1;
    return {
      p: function(d) {
        var cr = c;
        for (var i2 = 0; i2 < d.length; ++i2)
          cr = crct[cr & 255 ^ d[i2]] ^ cr >>> 8;
        c = cr;
      },
      d: function() {
        return ~c;
      }
    };
  };
  var dopt = function(dat, opt, pre, post, st) {
    if (!st) {
      st = { l: 1 };
      if (opt.dictionary) {
        var dict = opt.dictionary.subarray(-32768);
        var newDat = new u8(dict.length + dat.length);
        newDat.set(dict);
        newDat.set(dat, dict.length);
        dat = newDat;
        st.w = dict.length;
      }
    }
    return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
  };
  var mrg = function(a, b) {
    var o = {};
    for (var k in a)
      o[k] = a[k];
    for (var k in b)
      o[k] = b[k];
    return o;
  };
  var wbytes = function(d, b, v) {
    for (; v; ++b)
      d[b] = v, v >>>= 8;
  };
  function deflateSync(data, opts) {
    return dopt(data, opts || {}, 0, 0);
  }
  var fltn = function(d, p, t, o) {
    for (var k in d) {
      var val = d[k], n = p + k, op = o;
      if (Array.isArray(val))
        op = mrg(o, val[1]), val = val[0];
      if (ArrayBuffer.isView(val))
        t[n] = [val, op];
      else {
        t[n += "/"] = [new u8(0), op];
        fltn(val, n, t, o);
      }
    }
  };
  var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
  var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
  var tds = 0;
  try {
    td.decode(et, { stream: true });
    tds = 1;
  } catch (e) {
  }
  function strToU8(str, latin1) {
    if (latin1) {
      var ar_1 = new u8(str.length);
      for (var i2 = 0; i2 < str.length; ++i2)
        ar_1[i2] = str.charCodeAt(i2);
      return ar_1;
    }
    if (te)
      return te.encode(str);
    var l = str.length;
    var ar = new u8(str.length + (str.length >> 1));
    var ai = 0;
    var w = function(v) {
      ar[ai++] = v;
    };
    for (var i2 = 0; i2 < l; ++i2) {
      if (ai + 5 > ar.length) {
        var n = new u8(ai + 8 + (l - i2 << 1));
        n.set(ar);
        ar = n;
      }
      var c = str.charCodeAt(i2);
      if (c < 128 || latin1)
        w(c);
      else if (c < 2048)
        w(192 | c >> 6), w(128 | c & 63);
      else if (c > 55295 && c < 57344)
        c = 65536 + (c & 1023 << 10) | str.charCodeAt(++i2) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
      else
        w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
    }
    return slc(ar, 0, ai);
  }
  var exfl = function(ex) {
    var le = 0;
    if (ex) {
      for (var k in ex) {
        var l = ex[k].length;
        if (l > 65535)
          err(9);
        le += l + 4;
      }
    }
    return le;
  };
  var wzh = function(d, b, f, fn, u, c, ce, co) {
    var fl2 = fn.length, ex = f.extra, col = co && co.length;
    var exl = exfl(ex);
    wbytes(d, b, ce != null ? 33639248 : 67324752), b += 4;
    if (ce != null)
      d[b++] = 20, d[b++] = f.os;
    d[b] = 20, b += 2;
    d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
    d[b++] = f.compression & 255, d[b++] = f.compression >> 8;
    var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
    if (y < 0 || y > 119)
      err(10);
    wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
    if (c != -1) {
      wbytes(d, b, f.crc);
      wbytes(d, b + 4, c < 0 ? -c - 2 : c);
      wbytes(d, b + 8, f.size);
    }
    wbytes(d, b + 12, fl2);
    wbytes(d, b + 14, exl), b += 16;
    if (ce != null) {
      wbytes(d, b, col);
      wbytes(d, b + 6, f.attrs);
      wbytes(d, b + 10, ce), b += 14;
    }
    d.set(fn, b);
    b += fl2;
    if (exl) {
      for (var k in ex) {
        var exf = ex[k], l = exf.length;
        wbytes(d, b, +k);
        wbytes(d, b + 2, l);
        d.set(exf, b + 4), b += 4 + l;
      }
    }
    if (col)
      d.set(co, b), b += col;
    return b;
  };
  var wzf = function(o, b, c, d, e) {
    wbytes(o, b, 101010256);
    wbytes(o, b + 8, c);
    wbytes(o, b + 10, c);
    wbytes(o, b + 12, d);
    wbytes(o, b + 16, e);
  };
  function zipSync(data, opts) {
    if (!opts)
      opts = {};
    var r = {};
    var files = [];
    fltn(data, "", r, opts);
    var o = 0;
    var tot = 0;
    for (var fn in r) {
      var _a2 = r[fn], file = _a2[0], p = _a2[1];
      var compression = p.level == 0 ? 0 : 8;
      var f = strToU8(fn), s = f.length;
      var com = p.comment, m = com && strToU8(com), ms = m && m.length;
      var exl = exfl(p.extra);
      if (s > 65535)
        err(11);
      var d = compression ? deflateSync(file, p) : file, l = d.length;
      var c = crc();
      c.p(file);
      files.push(mrg(p, {
        size: file.length,
        crc: c.d(),
        c: d,
        f,
        m,
        u: s != fn.length || m && com.length != ms,
        o,
        compression
      }));
      o += 30 + s + exl + l;
      tot += 76 + 2 * (s + exl) + (ms || 0) + l;
    }
    var out = new u8(tot + 22), oe = o, cdl = tot - o;
    for (var i2 = 0; i2 < files.length; ++i2) {
      var f = files[i2];
      wzh(out, f.o, f, f.f, f.u, f.c.length);
      var badd = 30 + f.f.length + exfl(f.extra);
      out.set(f.c, f.o + badd);
      wzh(out, o, f, f.f, f.u, f.c.length, f.o, f.m), o += 16 + badd + (f.m ? f.m.length : 0);
    }
    wzf(out, o, files.length, cdl, oe);
    return out;
  }

  // sprites.js
  var FACING = { 8: ["down", "down-right", "right", "up-right", "up", "up-left", "left", "down-left"], 4: ["down", "right", "up", "left"], 2: ["right", "left"], 1: ["right"] };
  var TURN = { down: 0, "down-right": 45, right: 90, "up-right": 135, up: 180, "up-left": 225, left: 270, "down-left": 315 };
  var OTHER = { left: "right", "up-left": "up-right", "down-left": "down-right" };
  var ADULT = 1.8;
  var GAP = 2;
  var WIDTH = 2048;
  var TALL = 4096;
  function vehicleMoves(v) {
    if (v.actions) return v.actions;
    const s = v.spec, actions = { idle: { label: "Idle", duration: 1, still: true, loop: true } };
    if (s.air) actions.fly = { label: "Fly", duration: 1, loop: true };
    else {
      if (s.steam) {
        const id = s.dirigible ? "fly" : s.walker ? "walk" : "drive";
        actions[id] = { label: id[0].toUpperCase() + id.slice(1), duration: 1, loop: true };
      } else if (s.rail || s.speed && (v.gear?.userData.gear?.wheels.length || s.hover))
        actions.drive = { label: "Drive", duration: 1, loop: true };
      if (v.folds?.length) {
        actions.deploy = { label: "Deploy", duration: s.fold.time, loop: false };
        actions.pack = { label: "Pack", duration: s.fold.time, loop: false };
      }
    }
    if (armed(s)) actions.fire = {
      label: "Fire",
      duration: s.rolls ? s.reload * 0.42 : Math.max(0.6, s.run ? s.run + 0.2 : Math.min(1, s.reload)),
      loop: false,
      strike: 0.05
    };
    actions.wreck = { label: "Wreck", duration: 1, still: true, loop: true };
    return actions;
  }
  function vehiclePose(v, move, t, duration, vfx) {
    if (v.actions) return v.sample(move, t);
    const phase = t / duration, angle = phase * 2 * Math.PI, s = v.spec;
    v.whole.visible = move !== "wreck";
    if (v.broken) v.broken.visible = !v.whole.visible;
    if (!v.whole.visible) return;
    if (s.air) {
      const flying = move === "fly" || move === "fire";
      const tilt = flying ? 0 : -(s.sit || 0) * Math.PI / 180, foot = s.foot || 0;
      v.body.rotation.x = tilt;
      v.body.position.set(0, Math.sin(tilt) * foot, foot * (1 - Math.cos(tilt)));
      for (const p of v.spins) {
        p.o.rotation[p.axis] = flying ? angle * (p.axis === "z" ? -1 : 1) : 0;
        p.d.visible = false;
      }
      for (const leg of v.legs) leg.o.visible = !flying;
      for (const m of v.flames) {
        m.visible = flying && vfx;
        m.scale.z = 2 + 0.35 * Math.sin(3 * angle);
      }
      return;
    }
    const drive = move === "drive", gear = v.gear?.userData.gear;
    v.since = move === "fire" && t >= 0.05 ? t - 0.05 : 1e3;
    v.kicked = s.kick;
    v.time = drive ? angle / 1.7 : 0;
    v.rolled = v.whole.position.z = 0;
    v.run.left = v.run.right = drive && gear ? angle * (s.cog || gear.wheels[0].r) : 0;
    if (v.folds?.length) {
      v.set = drive ? 0 : move === "deploy" ? phase : move === "pack" ? 1 - phase : 1;
      v.pose();
    }
    if (s.rail) v.rollTo(drive ? angle * v.radius : 0);
    if (gear) v.roll(gear);
    v.update(0);
    if (s.steam) v.pose(["drive", "walk", "fly"].includes(move) ? phase * v.stride : 0, true);
    if (s.hover) v.whole.position.y = s.hover.high + (drive ? 0.06 * Math.sin(angle) : 0);
  }
  async function sheets(renderer, figure, options = {}) {
    if (!figure.isVehicle) return bake(renderer, figure, options);
    const { moves = ["idle"] } = options;
    const copy = await figure.constructor.load(figure.kind, {
      ...figure.config,
      ...options.vfx != null && { vfx: options.vfx },
      base: figure.assetBase,
      wreck: moves.includes("wreck")
    });
    try {
      if (copy.blast) copy.blast.visible = false;
      return await bake(renderer, copy, { height: 48, sharp: 2, shadow: false, ...options, moves });
    } finally {
      copy.dispose();
    }
  }
  async function bake(renderer, figure, { vfx = false, moves = ["idle", "walk", "attack"], directions = 8, height = 96, tilt = 30, toward = 0, mirror = false, fps = 12, most = 24, shadow = true, sharp = 3, layout = "packed", type = "png" } = {}) {
    if (!Object.hasOwn(FACING, directions)) throw new Error("directions must be 8, 4, 2 or 1");
    if (!["packed", "grid"].includes(layout)) throw new Error("layout must be 'packed' or 'grid'");
    if (!(height >= 16 && height <= 512)) throw new Error("height must be from 16 to 512 pixels");
    if (!moves.length) throw new Error("Name at least one move");
    if (!renderer.getContextAttributes().alpha) throw new Error("Make the renderer with { alpha: true }, or the background cannot be see-through");
    const all = FACING[directions], faces = mirror ? all.filter((f) => !OTHER[f]) : all, angle = (f) => (TURN[f] - (f === "right" ? toward : f === "left" ? -toward : 0)) * Math.PI / 180, slope = tilt * Math.PI / 180, ppm = height / (ADULT * Math.cos(slope));
    if (!Number.isInteger(most) || most < 1 || !Number.isFinite(fps) || fps <= 0 || !Number.isFinite(sharp) || sharp <= 0 || !Number.isFinite(tilt) || Math.abs(tilt) >= 90) throw new Error("Use positive fps, sharp and whole frame counts, and a tilt between -90 and 90 degrees");
    const vehicle = figure.isVehicle && vehicleMoves(figure);
    const mixer = vehicle ? null : new T2.AnimationMixer(figure.root), scene = new T2.Scene(), spin = new T2.Group();
    const clips = [];
    for (const m of new Set(moves)) {
      if (vehicle) {
        if (!Object.hasOwn(vehicle, m)) throw new Error("Unavailable vehicle move " + m + " for " + figure.kind);
        clips.push({ m, move: m, c: vehicle[m] });
        continue;
      }
      const move = figure.suit(m), c = await figure.fitted(move);
      if (!(c.duration >= 1e-3)) throw new Error("No playable duration for " + m);
      clips.push({ m, move, c, a: mixer.clipAction(c) });
    }
    await (0, import_art.drawn)(figure);
    const home = figure.parent, was = {
      p: figure.position.clone(),
      q: figure.quaternion.clone(),
      mixer: figure.mixer,
      now: figure.now,
      move: figure.move,
      clock: figure.clock,
      y: figure.root?.position.y,
      upper: figure.upper,
      visible: figure.held?.visible,
      gear: (figure.worn || []).map((h) => [h, h.userData.angle, h.children[0].rotation.clone()])
    };
    if (was.upper) {
      figure._restoreUpper();
      figure.upper = null;
    }
    if (!vehicle) figure.mixer = mixer;
    spin.add(figure);
    scene.add(spin);
    figure.position.set(0, 0, 0);
    figure.quaternion.identity();
    scene.environment = home?.environment || home?.parent?.environment || null;
    scene.environmentIntensity = 0.55;
    if (!scene.environment) scene.add(new T2.HemisphereLight(16777215, 9077880, 1.6));
    const sun = new T2.DirectionalLight(16774372, 2.3);
    sun.position.set(-2.2, 4.5, 3.2);
    scene.add(sun);
    const blob = new T2.Mesh(new T2.CircleGeometry(0.34, 32), new T2.MeshBasicMaterial({ color: 0, transparent: true, opacity: figure.config?.noir ? 1 : 0.32, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 4e-3;
    blob.visible = shadow;
    scene.add(blob);
    const dir = new T2.Vector3(0, Math.sin(slope), Math.cos(slope)), up = new T2.Vector3(0, dir.z, -dir.y), v = new T2.Vector3(), plan = [];
    const fx = new MuzzleEffects();
    const old = { size: renderer.getSize(new T2.Vector2()), ratio: renderer.getPixelRatio(), alpha: renderer.getClearAlpha(), colour: renderer.getClearColor(new T2.Color()), shadows: renderer.shadowMap.enabled }, ink = [import_art.line.share.value, import_art.line.most.value];
    try {
      for (const { m, move, c, a } of clips) {
        const about = vehicle ? c : figure.about(move) || {}, loop = about.loop ?? true;
        const n = about.still ? 1 : Math.min(most, Math.max(8, Math.round(c.duration * fps)));
        const times = Array.from({ length: n }, (_, i2) => loop || n < 2 ? i2 / n * c.duration : i2 / (n - 1) * c.duration * 0.9999);
        const effects = new T2.AnimationClip(m, c.duration, []);
        if (vfx && !vehicle) fx.person(effects, figure, move);
        if (vfx && vehicle && !figure.actions && move === "fire")
          fx.vehicle(effects, figure.whole, figure.spec, about.strike);
        if (n > 2 && vfx && (effects.tracks.length || figure.spec?.volley && move === "fire")) {
          const step = c.duration / (loop ? n : n - 1);
          const used = /* @__PURE__ */ new Set();
          for (const at2 of [about.strike].flat()) {
            if (!Number.isFinite(at2) || at2 >= c.duration) continue;
            const frame = Math.min(n - 2, Math.max(1, Math.round(at2 / step)));
            if (used.has(frame) || times.some((t) => t >= at2 && t <= at2 + 0.065)) continue;
            if (at2 + 0.015 < times[frame + 1]) times[frame] = at2 + 0.015;
            used.add(frame);
          }
        }
        plan.push({ m, move, c, a, effects, loop, n, strike: about.strike, label: about.label || m, box: new T2.Box2(), times });
      }
      let current;
      const pose = (p) => {
        current = p;
        if (vehicle) return;
        figure.now = p.a.setLoop(T2.LoopRepeat);
        figure.move = p.move;
      };
      const sample = (t) => {
        if (vehicle) vehiclePose(figure, current.move, t, current.c.duration, vfx);
        else figure.pose(t);
        fx.sample(current.effects, t);
        scene.updateMatrixWorld(true);
      };
      const each = (fn) => {
        for (const p of plan) {
          pose(p);
          for (const f of faces) {
            spin.rotation.y = angle(f);
            for (let i2 = 0; i2 < p.n; i2++) {
              sample(p.times[i2]);
              fn(p, f, i2);
            }
          }
        }
      };
      const solid = [], collect = (o) => {
        if (o.isMesh) solid.push(o);
      };
      if (!vehicle) figure.traverse(collect);
      const facing = faces.map((f) => [Math.sin(angle(f)), Math.cos(angle(f))]), at = new T2.Vector2();
      spin.rotation.y = 0;
      for (const p of plan) {
        pose(p);
        for (const t of p.times) {
          sample(t);
          if (vehicle) {
            solid.length = 0;
            figure.traverseVisible(collect);
          }
          for (const o of solid) {
            if (o.isSkinnedMesh) o.skeleton.update();
            const n = o.geometry.attributes.position.count, step = vehicle ? 1 : Math.max(1, Math.floor(n / 2500));
            for (let j = 0; j < n; j += step) {
              o.getVertexPosition(j, v).applyMatrix4(o.matrixWorld);
              for (const [s, c] of facing) p.box.expandByPoint(at.set((v.x * c + v.z * s) * ppm, -(v.y * up.y + (v.z * c - v.x * s) * up.z) * ppm));
            }
          }
        }
      }
      const whole = new T2.Box2();
      for (const { box } of plan) {
        if (shadow) for (const s of [-0.36, 0.36]) box.expandByPoint(new T2.Vector2(s * ppm, s * dir.y * ppm));
        box.expandByScalar(3 + height * 0.05);
        box.min.floor();
        box.max.ceil();
        whole.union(box);
      }
      if (whole.isEmpty() || ![whole.min.x, whole.max.x, whole.min.y, whole.max.y].every(Number.isFinite))
        throw new Error("No finite visible geometry for sprite export");
      const distance = vehicle ? 100 : 30;
      const W = whole.max.x - whole.min.x, H = whole.max.y - whole.min.y, cam = new T2.OrthographicCamera(whole.min.x / ppm, whole.max.x / ppm, -whole.min.y / ppm, -whole.max.y / ppm, 0.1, distance * 2);
      cam.position.copy(dir).multiplyScalar(distance);
      cam.lookAt(0, 0, 0);
      cam.updateMatrixWorld(true);
      const max = renderer.capabilities.maxTextureSize;
      if (Math.max(W, H) * sharp > max) throw new Error("Sprite render exceeds " + max + " pixels. Reduce height or sharp.");
      renderer.setPixelRatio(1);
      renderer.setSize(W * sharp, H * sharp, false);
      renderer.setClearColor(0, 0);
      renderer.shadowMap.enabled = false;
      import_art.line.share.value = 9;
      import_art.line.most.value = Math.max(ink[1], 1 / ppm / (0, import_art.wide)(figure.config?.noir && figure.config.art === "regular" ? "comic" : figure.config?.art));
      const canvas = (w, h) => {
        if (w > max || h > max || w * h > 67108864) throw new Error("Sprite page " + w + " \xD7 " + h + " is too large. Reduce height or frames, or use packed layout.");
        return Object.assign(document.createElement("canvas"), { width: w, height: h });
      };
      let pageWidth = Math.max(Math.min(max, WIDTH), W);
      const pageHeight = Math.max(Math.min(max, TALL), H);
      for (const p of plan) {
        const w = p.box.max.x - p.box.min.x + GAP, h = p.box.max.y - p.box.min.y + GAP;
        const rows = Math.max(1, Math.floor((pageHeight + GAP) / h));
        const want = Math.ceil(p.n / rows) * w - GAP;
        if (want <= Math.min(max, 4096)) pageWidth = Math.max(pageWidth, want);
      }
      const shot = canvas(W, H), x2 = shot.getContext("2d", { willReadFrequently: true }), pages = [], cut = [], images = {}, notes = {};
      x2.imageSmoothingQuality = "high";
      let X = 0, Y = 0, row = 0, pen;
      const page = () => {
        pages.push(canvas(pageWidth, pageHeight));
        pen = pages.at(-1).getContext("2d");
        X = Y = row = 0;
      };
      for (const p of plan) {
        const w = p.box.max.x - p.box.min.x, h = p.box.max.y - p.box.min.y;
        notes[p.m] = { label: p.label, ...p.strike != null && { strike: p.strike }, seconds: +p.c.duration.toFixed(3), fps: +(p.n / p.c.duration).toFixed(2), loop: p.loop, ...layout === "grid" && { cell: [w, h], feet: [-p.box.min.x, -p.box.min.y] }, frames: Object.fromEntries(faces.map((f) => [f, []])) };
        if (layout === "grid") pages.push(canvas(w * p.n, h * faces.length));
      }
      each((p, f, i2) => {
        const id = `${p.m} ${f} ${i2}`, sx = p.box.min.x - whole.min.x, sy = p.box.min.y - whole.min.y, ex = p.box.max.x - whole.min.x - 1, ey = p.box.max.y - whole.min.y - 1;
        let l, t, r, b, out;
        for (let go = 0; go < 4; go++) {
          renderer.render(scene, cam);
          x2.clearRect(0, 0, W, H);
          x2.drawImage(renderer.domElement, 0, 0, W, H);
          const d = x2.getImageData(0, 0, W, H).data;
          l = W;
          t = H;
          r = b = -1;
          for (let y = 0, k = 3; y < H; y++) for (let q = 0; q < W; q++, k += 4) if (d[k] > 8) {
            if (q < l) l = q;
            if (q > r) r = q;
            if (y < t) t = y;
            b = y;
          }
          out = r >= 0 && (l <= sx || t <= sy || r >= ex || b >= ey);
          if (!out && r >= 0) break;
        }
        if (r < 0) {
          cut.push(`${id} empty`);
          l = t = r = b = 0;
        } else if (out) cut.push(id);
        if (layout === "grid") {
          const [w2, h2] = notes[p.m].cell, k = plan.indexOf(p), at2 = [i2 * w2, faces.indexOf(f) * h2];
          pages[k].getContext("2d").drawImage(shot, sx, sy, w2, h2, ...at2, w2, h2);
          return notes[p.m].frames[f].push([k, ...at2, w2, h2, p.box.min.x, p.box.min.y]);
        }
        const w = r - l + 1, h = b - t + 1;
        if (!pages.length) page();
        if (i2 === 0 && pages.at(-1).used) {
          const fw = ex - sx + 1, fh = ey - sy + 1;
          const cols = Math.floor((pageWidth + GAP) / (fw + GAP));
          const rows = Math.ceil(p.n / cols);
          const here = Math.floor((pageWidth - X + GAP) / (fw + GAP));
          const bottom = Y + Math.max(row, fh) + Math.ceil(Math.max(0, p.n - here) / cols) * (fh + GAP);
          if (bottom > pageHeight && rows * (fh + GAP) - GAP <= pageHeight) page();
        }
        if (X + w > pageWidth) {
          X = 0;
          Y += row + GAP;
          row = 0;
        }
        if (Y + h > pageHeight) page();
        pen.drawImage(shot, l, t, w, h, X, Y, w, h);
        notes[p.m].frames[f].push([pages.length - 1, X, Y, w, h, l + whole.min.x, t + whole.min.y]);
        X += w + GAP;
        row = Math.max(row, h);
        pages.at(-1).used = [Math.max(pages.at(-1).used?.[0] || 0, X - GAP), Y + row];
      });
      const names = pages.map((c, k) => {
        let out = c;
        if (c.used) {
          out = Object.assign(document.createElement("canvas"), { width: c.used[0], height: c.used[1] });
          out.getContext("2d").drawImage(c, 0, 0);
        }
        const n = `${layout === "grid" ? plan[k].m : "sheet-" + k}.${type}`;
        images[n] = out;
        return n;
      });
      const split = [];
      for (const [move, note] of Object.entries(notes)) for (const [f, frames] of Object.entries(note.frames)) {
        if (frames[0][0] !== frames.at(-1)[0]) split.push(move + "/" + f);
      }
      return { images, cut, split, data: { about: "moves.<move>.frames.<direction> lists the pictures: [image, x, y, width, height, left, top]. left and top are where its corner goes, in pixels from the feet.", height, pixelsPerMetre: +ppm.toFixed(3), tilt, directions: all, ...mirror && { mirror: Object.fromEntries(all.filter((f) => OTHER[f]).map((f) => [f, OTHER[f]])) }, layout, images: names, moves: notes, ...vehicle ? { vehicle: { kind: figure.kind, ...structuredClone(figure.config) } } : { person: structuredClone(figure.config) } } };
    } finally {
      fx.dispose();
      [import_art.line.share.value, import_art.line.most.value] = ink;
      renderer.setPixelRatio(old.ratio);
      renderer.setSize(old.size.x, old.size.y, false);
      renderer.setClearColor(old.colour, old.alpha);
      renderer.shadowMap.enabled = old.shadows;
      blob.geometry.dispose();
      blob.material.dispose();
      spin.remove(figure);
      figure.position.copy(was.p);
      figure.quaternion.copy(was.q);
      home?.add(figure);
      if (!vehicle) {
        mixer.stopAllAction();
        figure.mixer = was.mixer;
        figure.now = was.now;
        figure.move = was.move;
        figure.clock = was.clock;
        figure.root.position.y = was.y;
        for (const [h, angle2, rotation] of was.gear) {
          h.userData.angle = angle2;
          h.children[0].rotation.copy(rotation);
        }
        if (was.gear.length) figure.stir(0);
        if (was.upper) {
          figure.upper = was.upper;
          figure._applyUpper();
        }
        figure.strings();
        if (figure.held) figure.held.visible = was.visible;
        figure.updateWorldMatrix(true, true);
      }
    }
  }
  function atlas(data, page, size) {
    const frames = {}, animations = {};
    for (const [m, a] of Object.entries(data.moves)) for (const [f, list] of Object.entries(a.frames)) {
      const L = list.map((q, i2) => [`${m}/${f}/${i2}`, q]).filter(([, q]) => q[0] === page);
      if (L.length === list.length) animations[`${m}/${f}`] = L.map((q) => q[0]);
      for (const [n, [, x2, y, w, h, l, t]] of L) {
        const o = { x: -l / w, y: -t / h };
        frames[n] = { frame: { x: x2, y, w, h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, pivot: o, anchor: o };
      }
    }
    return { frames, animations, meta: { image: data.images[page], format: "RGBA8888", size: { w: size[0], h: size[1] }, scale: "1" } };
  }
  var HOWTO = (d) => {
    const [m] = Object.keys(d.moves), one = d.images[0], f = d.directions[0], a = d.moves[m];
    return `Every picture is placed by the feet: put the feet where the person stands.

2D canvas, with the sprites module of Xcartridge:
  import { Sprites } from '@xcartridge/sprites';
  const p = (await Sprites.load('sprites.json')).spawn('${m}');
  p.face(dx, dy);  p.update(seconds);  p.draw(ctx, x, y);

2.5D in three.js:
  import { Sprites, billboards } from '@xcartridge/sprites';
  const Billboard = billboards(THREE), p = new Billboard(await Sprites.load('sprites.json'));  scene.add(p);
  p.rotation.y = heading;  p.update(seconds, camera);
${d.layout === "grid" ? `
Phaser 3, one image a move:
${Object.entries(d.moves).map(([k, q]) => `  this.load.spritesheet('${k}', '${d.images[Object.values(q.frames)[0][0][0]]}', { frameWidth: ${q.cell[0]}, frameHeight: ${q.cell[1]} });   // feet at ${q.feet.join(", ")}`).join("\n")}
  Rows, from the top: ${Object.keys(a.frames).join(", ")}. Pictures in a row: ${Object.entries(d.moves).map(([k, q]) => `${k} ${Object.values(q.frames)[0].length}`).join(", ")}.
` : d.images.length > 1 ? `
Phaser 3 and PixiJS with multiple pages
Load all of the following atlases, in order.
${d.images.map((n) => n.replace(/\.\w+$/, ".json")).join("\n")}

Read sprites.json for animations that cross pages. For example, for ${m}/${f},
the first number of each frame is the zero-based atlas index.
  const frames = data.moves['${m}'].frames['${f}'].map(([page], i) => ({
    key: 'page-' + page, frame: '${m}/${f}/' + i
  }));
Use these frames with Phaser after loading the atlases with keys page-0, page-1 and so on.
In PixiJS, with the loaded sheets in the same order, use
  const textures = frames.map(({key, frame}) => sheets[Number(key.slice(5))].textures[frame]);
  const sprite = new AnimatedSprite(textures);
  sprite.updateAnchor = true;
  sprite.animationSpeed = ${(a.fps / 60).toFixed(3)};
  sprite.play();
` : `
Phaser 3:
  this.load.atlas('person', '${one}', '${one.replace(/\.\w+$/, ".json")}');
  this.anims.create({ key: '${m}/${f}', frames: this.anims.generateFrameNames('person', { prefix: '${m}/${f}/', end: ${a.frames[f].length - 1} }), frameRate: ${a.fps}, repeat: ${a.loop ? -1 : 0} });

PixiJS:
  const sheet = await Assets.load('${one.replace(/\.\w+$/, ".json")}');
  const p = new AnimatedSprite(sheet.animations['${m}/${f}']);  p.animationSpeed = ${(a.fps / 60).toFixed(3)};  p.updateAnchor = true;  p.play();
`}${d.mirror ? `
Left-hand directions are not drawn: flip the right-hand ones (${Object.entries(d.mirror).map(([l, r]) => `${l} = ${r}`).join(", ")}).
` : ""}`;
  };
  async function pack(s, extra = {}) {
    const text = (o) => strToU8(typeof o === "string" ? o : JSON.stringify(o)), files = {}, data = { ...s.data, images: [...s.data.images] };
    for (const [k, n] of s.data.images.entries()) {
      const c = s.images[n], b = await new Promise((r) => c.toBlob(r, n.endsWith("webp") ? "image/webp" : "image/png", 0.92)), name = data.images[k] = b?.type === "image/png" ? n.replace(/\.webp$/, ".png") : n;
      if (!b) throw new Error("Could not encode " + n + ". Try smaller sheets.");
      files[name] = [new Uint8Array(await b.arrayBuffer()), { level: 0 }];
    }
    if (data.layout === "packed") data.images.forEach((n, k) => {
      const c = s.images[s.data.images[k]];
      files[n.replace(/\.\w+$/, ".json")] = text(atlas(data, k, [c.width, c.height]));
    });
    return new Blob([zipSync({ "sprites.json": text(data), "how-to-use.txt": text(HOWTO(data)), ...files, ...extra })], { type: "application/zip" });
  }
  return __toCommonJS(stdin_exports);
})();
return sheets
}
