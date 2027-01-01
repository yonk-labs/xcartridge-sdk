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
var Actor = class extends EventTarget {
  constructor(sprites, move = Object.keys(sprites.data.moves)[0]) {
    super();
    this.sprites = sprites;
    this.direction = sprites.data.directions[0];
    this.play(move);
  }
  play(move, { then = null, speed = 1, again = false } = {}) {
    const m = this.sprites.data.moves[move];
    if (!m) throw new Error(`These sheets have no ${move}, only ${Object.keys(this.sprites.data.moves).join(", ")}`);
    if (!(Number.isFinite(m.seconds) && m.seconds > 0)) throw new Error("Invalid duration for " + move + ". Expected positive seconds.");
    if (move !== this.move || again || this.done) {
      this.time = 0;
      this._run = { first: true, strikes: [m.strike].flat().filter((t) => Number.isFinite(t) && t >= 0 && t <= m.seconds).sort((a, b) => a - b) };
    }
    Object.assign(this, { move, then, speed, done: false });
    return this;
  }
  update(seconds) {
    const { move, time, _run: run } = this, m = this.sprites.data.moves[move], duration = m.seconds;
    const dt = seconds * this.speed;
    if (!dt || !Number.isFinite(dt) || this.done) return this;
    const end = time + dt;
    const epsilon = 8 * Number.EPSILON * Math.max(1, Math.abs(end));
    const loops = m.loop ? Math.floor((end + epsilon) / duration) : 0;
    if (!Number.isSafeInteger(loops)) throw new RangeError("Invalid sprite time step");
    this.time = Math.max(0, Math.min(duration, end - loops * duration));
    if (dt < 0) return this;
    const first = run.first;
    run.first = false;
    if (run.strikes.length) {
      for (let cycle = 0; cycle <= loops; cycle++) {
        for (const t of run.strikes) {
          if (!cycle && t <= time + epsilon && !(first && time === 0 && t === 0)) continue;
          if (cycle * duration + t > end + epsilon) break;
          this.dispatchEvent(Object.assign(new Event("strike"), { actor: this, move, time: t }));
          if (run !== this._run) return this;
        }
      }
    }
    if (!m.loop && end + epsilon >= duration) {
      this.time = duration;
      this.done = true;
      this.dispatchEvent(Object.assign(new Event("finished"), { actor: this, move, time: duration }));
      if (run === this._run && this.then) this.play(this.then);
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

/** The same pictures standing in a three.js scene, one by one or a whole crowd at once. */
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
    Billboard: () => Billboard,
    BillboardBatch: () => BillboardBatch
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
  var shadows = 0;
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
      this._last = {};
      this.forward = ({ type, actor, move: move2, time }) => this.dispatchEvent({ type, actor, move: move2, time });
      this.actor.addEventListener("strike", this.forward);
      this.actor.addEventListener("finished", this.forward);
      this.card = new T.Mesh(g, paint(sprites)[0]);
      this.card.frustumCulled = false;
      this.add(this.card);
      if (shadow) {
        shadows++;
        const s = this.shadow = new T.Mesh(ROUND, SHADE);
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
      const p = this.actor.picture, { k, up, card } = this, { width: W, height: H } = p.image, l = (p.flip ? -p.left - p.w : p.left) / k, r = l + p.w / k, t = -p.top / k * up, b = -(p.top + p.h) / k * up, u = p.flip ? p.x + p.w : p.x, v = p.flip ? p.x : p.x + p.w;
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
      const { position, uv } = card.geometry.attributes, last = this._last;
      if (l !== last.left || r !== last.right || t !== last.top || y !== last.bottom || z !== last.depth || near !== last.near) {
        last.left = l;
        last.right = r;
        last.top = t;
        last.bottom = y;
        last.depth = z;
        last.near = near;
        position.setXYZ(0, l, t, 0).setXYZ(1, l * near, y, z).setXYZ(2, r, t, 0).setXYZ(3, r * near, y, z);
        position.needsUpdate = true;
      }
      if (p.page !== last.page || u !== last.u || v !== last.v || p.y !== last.row || p.h !== last.rows) {
        last.page = p.page;
        last.u = u;
        last.v = v;
        last.row = p.y;
        last.rows = p.h;
        uv.setXY(0, u / W, 1 - p.y / H).setXY(1, u / W, 1 - (p.y + p.h) / H);
        uv.setXY(2, v / W, 1 - p.y / H).setXY(3, v / W, 1 - (p.y + p.h) / H);
        uv.needsUpdate = true;
      }
    }
    dispose() {
      if (this.gone) return;
      this.gone = true;
      if (this.shadow && --shadows === 0) {
        ROUND.dispose();
        SHADE.dispose();
      }
      this.actor.removeEventListener("strike", this.forward);
      this.actor.removeEventListener("finished", this.forward);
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
  function cards(material, capacity) {
    const g = new T.BufferGeometry(), indices = [];
    for (let i = 0; i < capacity * 4; i += 4) indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
    g.setIndex(indices);
    for (const [key, size] of [["position", 3], ["uv", 2]])
      g.setAttribute(key, new T.BufferAttribute(new Float32Array(capacity * 4 * size), size).setUsage(
        35048
        /* DynamicDrawUsage */
      ));
    const mesh = new T.Mesh(g, material);
    mesh.frustumCulled = false;
    return mesh;
  }
  function writeCards(mesh, list, matrix, v) {
    const { position, uv } = mesh.geometry.attributes;
    let moved = mesh.geometry.drawRange.count < list.length * 6, changed = moved;
    for (let i = 0; i < list.length; i++) {
      const b = list[i], src = b.card.geometry.attributes;
      b.card.updateMatrix();
      matrix.multiplyMatrices(b.matrix, b.card.matrix);
      for (let j = 0; j < 4; j++) {
        const k = i * 4 + j;
        v.fromBufferAttribute(src.position, j).applyMatrix4(matrix);
        if (position.getX(k) !== Math.fround(v.x) || position.getY(k) !== Math.fround(v.y) || position.getZ(k) !== Math.fround(v.z)) {
          position.setXYZ(k, v.x, v.y, v.z);
          moved = true;
        }
        if (uv.getX(k) !== src.uv.getX(j) || uv.getY(k) !== src.uv.getY(j)) {
          uv.setXY(k, src.uv.getX(j), src.uv.getY(j));
          changed = true;
        }
      }
    }
    if (moved) upload(position, list.length * 4);
    if (changed) upload(uv, list.length * 4);
    mesh.geometry.setDrawRange(0, list.length * 6);
  }
  function upload(attribute, count) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
  }
  var BillboardBatch = class extends T.Group {
    constructor() {
      super();
      this._actors = new T.Group();
      this._actors.visible = false;
      this.add(this._actors);
      this._pages = /* @__PURE__ */ new Map();
      this._sheets = /* @__PURE__ */ new WeakMap();
      this._active = /* @__PURE__ */ new Set();
      this._matrix = new T.Matrix4();
      this._point = new T.Vector3();
    }
    spawn(sprites, move, options) {
      if (this.gone) throw new Error("BillboardBatch is disposed");
      if (!(sprites instanceof import_sprite_player.Sprites)) {
        if (!this._sheets.has(sprites)) this._sheets.set(sprites, import_sprite_player.Sprites.of(sprites));
        sprites = this._sheets.get(sprites);
      }
      const b = new Billboard(sprites, move, options);
      this._actors.add(b);
      return b;
    }
    update(seconds, camera) {
      if (this.gone) return this;
      const members = this._actors.children.slice();
      for (const b of members) if (b.parent === this._actors) b.update(seconds, camera);
      if (this.gone) return this;
      const matrix = this._matrix;
      this._active.clear();
      let count = 0, moved = false;
      for (const b of members) {
        if (!b.visible || b.parent !== this._actors) continue;
        this._active.add(b.sprites);
        const material = b.card.material;
        let page = this._pages.get(material);
        if (!page) this._pages.set(material, page = { list: [], sprites: b.sprites });
        page.list.push(b);
        if (!b.shadow?.visible) continue;
        if (!this._shadows || this._shadows.instanceMatrix.count < members.length) {
          this._shadows?.removeFromParent().dispose();
          const mesh = this._shadows = new T.InstancedMesh(ROUND, SHADE, 2 ** Math.ceil(Math.log2(members.length)));
          mesh.frustumCulled = false;
          mesh.instanceMatrix.setUsage(35048);
          this.add(mesh);
        }
        const attribute = this._shadows.instanceMatrix;
        b.shadow.updateMatrix();
        matrix.multiplyMatrices(b.matrix, b.shadow.matrix);
        for (let k = 0; k < 16; k++) {
          if (attribute.array[count * 16 + k] !== Math.fround(matrix.elements[k])) {
            this._shadows.setMatrixAt(count, matrix);
            moved = true;
            break;
          }
        }
        count++;
      }
      if (this._shadows) {
        this._shadows.visible = count > 0;
        if (moved || count > this._shadows.count) upload(this._shadows.instanceMatrix, count);
        this._shadows.count = count;
      }
      for (const [material, page] of this._pages) {
        const n = page.list.length;
        if (!n) {
          page.mesh.visible = false;
          if (!this._active.has(page.sprites)) {
            page.mesh.removeFromParent().geometry.dispose();
            this._pages.delete(material);
          }
          continue;
        }
        if (!page.mesh || page.capacity < n) {
          page.mesh?.removeFromParent().geometry.dispose();
          page.capacity = 2 ** Math.ceil(Math.log2(n));
          page.mesh = cards(material, page.capacity);
          this.add(page.mesh);
        }
        page.mesh.visible = true;
        writeCards(page.mesh, page.list, matrix, this._point);
        page.list.length = 0;
      }
      return this;
    }
    dispose() {
      if (this.gone) return;
      this.gone = true;
      this.removeFromParent();
      for (const b of this._actors.children.slice()) b.dispose();
      for (const { mesh } of this._pages.values()) mesh.geometry.dispose();
      this._pages.clear();
      this._active.clear();
      this._sheets = /* @__PURE__ */ new WeakMap();
      this._shadows?.dispose();
      this._shadows = null;
      this.clear();
    }
  };
  return __toCommonJS(stdin_exports);
})();
return billboard
}
