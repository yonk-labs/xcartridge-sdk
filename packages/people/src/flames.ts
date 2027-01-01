// @ts-nocheck
// Copied by tools/sdk/import-people.mjs. Do not edit: change the original and copy it again.
/** The people builder's stream of fire. `fire.ts` is what a game uses. */
export function makeFire(__given) {
var fire = (() => {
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

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    Fire: () => Fire
  });

  // fire.js
  var T = __toESM(require_three());
  var MAX = 600;
  var NOISE = `float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1)), f.x), f.y); }`;
  function dirty(attribute, next, count) {
    for (const range of attribute.updateRanges) count += range.count / 4;
    const size = attribute.count;
    attribute.clearUpdateRanges();
    if (count >= size) attribute.addUpdateRange(0, size * 4);
    else {
      const first = (next + 1 - count + size) % size;
      const tail = Math.min(count, size - first);
      attribute.addUpdateRange(first * 4, tail * 4);
      if (tail < count) attribute.addUpdateRange(0, (count - tail) * 4);
    }
    attribute.needsUpdate = true;
  }
  var Fire = class extends T.Mesh {
    constructor({ ground = 0, colour = "#ff7a1c", flat = false, ink = "#1c0e08", colours, rise = 1.6, glow = true, most = MAX } = {}) {
      const g = new T.InstancedBufferGeometry(), hsl = new T.Color(colour).getHSL({}), shade = (h, l) => new T.Color().setHSL((hsl.h + h + 1) % 1, hsl.s, l);
      g.setAttribute("position", new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      for (const k of ["born", "go", "look"]) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(most * 4).fill(k === "born" ? -1e3 : 1), 4).setUsage(T.DynamicDrawUsage).onUpload(function() {
        this.clearUpdateRanges();
      }));
      g.instanceCount = most;
      const [hot, mid, cool] = colours ? colours.map((c) => new T.Color(c)) : [shade(0.075, 0.8), shade(0.012, Math.max(0.5, hsl.l)), shade(-0.035, 0.3)];
      super(g, new T.ShaderMaterial({
        transparent: !flat,
        depthWrite: flat,
        side: T.DoubleSide,
        defines: { ...flat && { FLAT: 1 }, ...!glow && { SMOKE: 1 } },
        ...flat ? {} : { premultipliedAlpha: true },
        uniforms: { now: { value: 0 }, ground: { value: ground }, hot: { value: hot }, mid: { value: mid }, cool: { value: cool }, rise: { value: rise }, ink: { value: new T.Color(ink) } },
        vertexShader: `attribute vec4 born, go, look; uniform float now, ground, rise; varying vec2 at; varying float age, seed, lies, deep, big, dark;
        void main() { float t = now - born.w; age = t / go.w; seed = look.y; lies = look.z; dark = look.w; at = position.xy * 2.; if (age < 0. || age > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          vec3 p = born.xyz + go.xyz * (1. - exp(-.9 * t)) / .9; float w = seed * 40., size = look.x * (lies > .5 ? 1. : mix(.16, 1., sqrt(age))); p += look.x * .5 * age * vec3(sin(w + t * 7.), .6 * sin(w * 1.7 + t * 6.), cos(w * 1.3 + t * 8.)); p.y += rise * t * t;
          if (lies > .5) { gl_Position = projectionMatrix * viewMatrix * vec4(p.x + position.x * size, ground + .02, p.z + position.y * size, 1.); return; }
          p.y = max(p.y, ground + .3 * size); vec4 m = viewMatrix * vec4(p, 1.); vec3 v = mat3(viewMatrix) * (go.xyz * exp(-.9 * t) + vec3(0., 2. * rise * t, 0.)); float fast = length(v.xy); vec2 d = fast > .01 ? v.xy / fast : vec2(0., 1.); // every flame is a tongue, drawn out along the way it goes
          m.xy += (d * position.x * (1. + .13 * min(fast, 9.)) + vec2(-d.y, d.x) * position.y) * size; deep = m.z; big = look.x; gl_Position = projectionMatrix * m; }`,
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
      this.most = most;
    }
    blow(from, dir, dt, { speed = 11, size = 1, life = 0.8, rate = 170, wide = 0.13, dark = 0 } = {}) {
      const { born, go, look } = this.geometry.attributes, r = () => Math.random() - 0.5;
      this.owed += rate * dt;
      const count = Math.floor(this.owed);
      for (; this.owed >= 1; this.owed--) {
        const i = this.next = (this.next + 1) % this.most, late = Math.random() * dt, lies = this.glow && i % 9 === 0 && from.y < this.material.uniforms.ground.value + 15, v = speed * (0.8 + 0.4 * Math.random());
        born.setXYZW(i, from.x, from.y, from.z, this.now - late);
        go.setXYZW(i, (dir.x + r() * 2 * wide) * v, (dir.y + r() * 2 * wide) * v, (dir.z + r() * 2 * wide) * v, life * (0.65 + 0.55 * Math.random()));
        look.setXYZW(i, size * (lies ? 3.2 : 0.7 + 0.6 * Math.random()), Math.random(), lies ? 1 : 0, dark * (0.7 + 0.3 * Math.random()));
      }
      if (count > 0) for (const a of [born, go, look]) dirty(a, this.next, count);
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
      dirty(this.geometry.attributes.born, this.next, this.most);
      this.end = -1;
      this.visible = false;
      return this;
    }
    dispose() {
      this.geometry.dispose();
      this.material.dispose();
    }
  };
  return __toCommonJS(stdin_exports);
})();
return fire.Fire
}
