// @ts-nocheck
// Copied by tools/sdk/import-people.mjs. Do not edit: change the original and copy it again.
// sprite-player.js
var Sprites = class _Sprites {
  // the pictures of one person, shared by everybody who looks like them
  constructor(data, images) {
    this.data = data;
    this.images = images;
  }
  static of(s) {
    return new _Sprites(s.data, s.data.images.map((n) => s.images[n]));
  }
  // straight from sheets(), with no files
  static async load(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    const data = await r.json(), base = new URL(url, document.baseURI);
    return new _Sprites(data, await Promise.all(data.images.map(async (n) => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.src = new URL(n, base);
      await i.decode();
      return i;
    })));
  }
  spawn(move) {
    return new Actor(this, move);
  }
};
var ANGLE = { down: 0, "down-right": 45, right: 90, "up-right": 135, up: 180, "up-left": 225, left: 270, "down-left": 315 };
var Actor = class {
  constructor(sprites, move = Object.keys(sprites.data.moves)[0]) {
    this.sprites = sprites;
    this.direction = sprites.data.directions[0];
    this.play(move);
  }
  play(move, { then = null, speed = 1, again = false } = {}) {
    const m = this.sprites.data.moves[move];
    if (!m) throw new Error(`These sheets have no ${move}, only ${Object.keys(this.sprites.data.moves).join(", ")}`);
    if (move !== this.move || again || this.done) this.time = 0;
    Object.assign(this, { move, then, speed, done: false });
    return this;
  }
  // a move that does not loop stops on its last picture, or goes on to `then`
  update(seconds) {
    const m = this.sprites.data.moves[this.move];
    this.time += seconds * this.speed;
    if (m.loop) this.time = (this.time % m.seconds + m.seconds) % m.seconds;
    else if (this.time < 0) this.time = 0;
    else if (this.time >= m.seconds) {
      this.time = m.seconds;
      this.done = true;
      if (this.then) this.play(this.then);
    }
    return this;
  }
  turn(degrees) {
    let best = 999;
    for (const d of this.sprites.data.directions) {
      const a = Math.abs(((degrees - ANGLE[d]) % 360 + 540) % 360 - 180) - (d === this.direction ? 4 : 0);
      if (a < best) {
        best = a;
        this.next = d;
      }
    }
    this.direction = this.next;
    return this;
  }
  // 0 faces us, 90 to the right. It holds on to the old direction a little, so nobody flickers between two
  face(x, y) {
    return x || y ? this.turn(Math.atan2(x, y) * 180 / Math.PI) : this;
  }
  // the way they go on the screen, y down
  get picture() {
    const { data, images } = this.sprites, m = data.moves[this.move], to = data.mirror?.[this.direction], L = m.frames[to || this.direction], [k, x, y, w, h, left, top] = L[Math.min(L.length - 1, Math.floor(this.time / m.seconds * L.length + 1e-6))];
    return { image: images[k], page: k, x, y, w, h, left, top, flip: !!to };
  }
  draw(ctx, x, y, scale = 1) {
    const p = this.picture;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(p.flip ? -scale : scale, scale);
    ctx.drawImage(p.image, p.x, p.y, p.w, p.h, p.left, p.top, p.w, p.h);
    ctx.restore();
    return this;
  }
};
export {
  Actor,
  Sprites
};

/** The same pictures standing in a three.js scene. */
export function makeBillboard(__given) {
var billboard = (() => {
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

  // handed:__given.player
  var require_given = __commonJS({
    "handed:__given.player"(exports, module) {
      module.exports = __given.player;
    }
  });

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    Billboard: () => Billboard
  });

  // billboard.js
  var T = __toESM(require_three());
  var import_sprite_player = __toESM(require_given());
  var ROUND = new T.CircleGeometry(0.34, 24).rotateX(-Math.PI / 2);
  var SHADE = new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false });
  var paints = /* @__PURE__ */ new WeakMap();
  var at = new T.Vector3();
  var eye = new T.Vector3();
  var q = new T.Quaternion();
  var way = new T.Vector3();
  var paint = (s) => {
    if (!paints.has(s)) paints.set(s, s.images.map((i) => {
      const map = new T.Texture(i);
      map.colorSpace = T.SRGBColorSpace;
      map.needsUpdate = true;
      return new T.MeshBasicMaterial({ map, alphaTest: 0.4, alphaToCoverage: true, toneMapped: false });
    }));
    return paints.get(s);
  };
  var Billboard = class extends T.Group {
    constructor(sprites, move, { shadow = true } = {}) {
      super();
      if (!(sprites instanceof import_sprite_player.Sprites)) sprites = import_sprite_player.Sprites.of(sprites);
      this.actor = sprites.spawn(move);
      this.sprites = sprites;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array(12), 3));
      g.setAttribute("uv", new T.BufferAttribute(new Float32Array(8), 2));
      g.setIndex([0, 1, 2, 2, 1, 3]);
      this.card = new T.Mesh(g, paint(sprites)[0]);
      this.card.frustumCulled = false;
      this.add(this.card);
      if (shadow) {
        const s = new T.Mesh(ROUND, SHADE);
        s.position.y = 0.015;
        this.add(s);
      }
      const { tilt, pixelsPerMetre: k } = sprites.data;
      this.k = k;
      this.up = 1 / Math.cos(tilt * Math.PI / 180);
      this.show();
    }
    play(move, o) {
      this.actor.play(move, o);
      return this;
    }
    get move() {
      return this.actor.move;
    }
    get done() {
      return this.actor.done;
    }
    update(seconds, camera) {
      this.actor.update(seconds);
      this.updateWorldMatrix(true, false);
      at.setFromMatrixPosition(this.matrixWorld);
      const flat = camera.isOrthographicCamera;
      flat ? camera.getWorldDirection(eye).negate() : eye.setFromMatrixPosition(camera.matrixWorld).sub(at).divide(this.getWorldScale(way));
      way.set(0, 0, 1).applyQuaternion(this.getWorldQuaternion(q));
      const to = Math.atan2(eye.x, eye.z), heading = Math.atan2(way.x, way.z);
      this.card.rotation.y = to - heading;
      this.actor.turn((heading - to) * 180 / Math.PI);
      this.show(Math.hypot(eye.x, eye.z), eye.y, flat);
      return this;
    }
    show(ez = 0, ey = 0, flat) {
      const p = this.actor.picture, { k, up, card } = this, { width: W, height: H } = p.image, l = (p.flip ? -p.left - p.w : p.left) / k, r = l + p.w / k, t = -p.top / k * up, b = -(p.top + p.h) / k * up, [u, v] = p.flip ? [p.x + p.w, p.x] : [p.x, p.x + p.w];
      card.material = paint(this.sprites)[p.page];
      let near = 1, y = b, z = 0;
      if (b < 0.01 && ey > 0.05) {
        if (flat) {
          const go = Math.min(1, (0.01 - b) / ey);
          y = b + ey * go;
          z = ez * go;
        } else {
          near = Math.max((ey - 0.01) / (ey - b), 1 - Math.min(0.5, 1 / Math.hypot(ez, ey)));
          y = ey + (b - ey) * near;
          z = ez * (1 - near);
        }
      }
      card.geometry.attributes.position.set([l, t, 0, l * near, y, z, r, t, 0, r * near, y, z]).needsUpdate = true;
      card.geometry.attributes.uv.set([u / W, 1 - p.y / H, u / W, 1 - (p.y + p.h) / H, v / W, 1 - p.y / H, v / W, 1 - (p.y + p.h) / H]).needsUpdate = true;
    }
    dispose() {
      this.removeFromParent();
      this.card.geometry.dispose();
    }
    static free(sprites) {
      for (const m of paints.get(sprites) || []) {
        m.map.dispose();
        m.dispose();
      }
      paints.delete(sprites);
    }
    // when nobody uses these pictures any more
  };
  return __toCommonJS(stdin_exports);
})();
return billboard.Billboard
}
