// A photo booth for a three.js scene: sprites of buildings, trees, vehicles or anything else, all from one angle, for a 2D game.
// Places are x to the right, y towards us and z up, in the units of `origin`.

/** A picture, and where its top left corner goes: in pixels from the spot it belongs to. */
export type Picture = { canvas: HTMLCanvasElement; left: number; top: number }
export type Area = { x: number; y: number; w: number; h: number; /** How high the tallest thing in it is. */ up: number; /** What lies lower than 0. */ down?: number }
type Shot = Area & { colour: ImageData; depth: ImageData | null; W: number; H: number; left: number; top: number }

/** Capture sprites from a three.js scene at a fixed angle for use in a 2D game. */
export function photoBooth({ THREE, renderer, scene, origin = scene, pixels = 24, tilt = 48, finer = 3 }: {
  THREE: any; renderer: any; scene: any
  /** Whose coordinates you count in, such as `view.actors` of a place. */
  origin?: any
  /** Pixels for one unit. */
  pixels?: number
  /** How far the camera looks down, in degrees. */
  tilt?: number
  /** Draws this many times larger first, for smooth edges. */
  finer?: number
}) {
  const a = tilt * Math.PI / 180, sin = Math.sin(a), cos = Math.cos(a), camera = new THREE.OrthographicCamera(), P = pixels, point = new THREE.Vector3()
  // Height above everything, in two bytes, to see what is new in a picture and what is only its shadow.
  const deep = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying float h;\nvoid main() {\n#include <begin_vertex>\n#include <skinbase_vertex>\n#include <skinning_vertex>\nvec4 w = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nw = instanceMatrix * w;\n#endif\nw = modelMatrix * w; h = w.y; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying float h; void main() { float v = clamp((h + 20.) / 80., 0., .9999); gl_FragColor = vec4(floor(v * 256.) / 255., floor(fract(v * 256.) * 256.) / 255., 0., 1.); }' })
  /** Where a spot is on the screen, in pixels. A 2D game needs the same sum: x * pixels, and y * pixels * sin(tilt) - z * pixels * cos(tilt). */
  const at = (x: number, y: number, z = 0): [number, number] => [x * P, y * P * sin - z * P * cos]
  const sheetOf = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
  const penOf = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!

  /** One picture of an area, without the sky. */
  function shoot(area: Area, height = true): Shot {
    const w = Math.ceil(area.w * P), top = Math.floor(area.y * P * sin - area.up * P * cos), h = Math.ceil((area.y + area.h) * P * sin + (area.down ?? 0) * P * cos) - top
    origin.updateWorldMatrix(true, false)
    const s = origin.matrixWorld.getMaxScaleOnAxis(), far = 400
    Object.assign(camera, { left: -w / 2 / P * s, right: w / 2 / P * s, top: h / 2 / P * s, bottom: -h / 2 / P * s, near: 0.1, far: far * 2 })
    const mid = origin.localToWorld(point.set(area.x + area.w / 2, 0, (top + h / 2) / P / sin))
    camera.position.set(mid.x, mid.y + far * sin, mid.z + far * cos); camera.up.set(0, 1, 0); camera.lookAt(mid.x, mid.y, mid.z); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
    const was = { back: scene.background, fog: scene.fog, over: scene.overrideMaterial, size: renderer.getSize(new THREE.Vector2()), ratio: renderer.getPixelRatio(), clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() }
    const grab = () => { renderer.render(scene, camera); const c = sheetOf(w * finer, h * finer), pen = penOf(c); pen.drawImage(renderer.domElement, 0, 0); return pen.getImageData(0, 0, c.width, c.height) }
    try {
      scene.background = scene.fog = null; renderer.setPixelRatio(1); renderer.setClearColor(0, 0); renderer.setSize(w * finer, h * finer, false)
      const colour = grab(); let depth: ImageData | null = null
      if (height) { scene.overrideMaterial = deep; depth = grab() }
      return { ...area, colour, depth, W: w, H: h, left: area.x * P, top }
    } finally {
      scene.overrideMaterial = was.over; scene.background = was.back; scene.fog = was.fog; renderer.setPixelRatio(was.ratio); renderer.setSize(was.size.x, was.size.y, false); renderer.setClearColor(was.clear, was.alpha)
    }
  }
  /** A picture at its own size, with its corner counted from `from`. */
  function print(shot: Shot, from: [number, number, number?] = [0, 0, 0]): Picture {
    const big = sheetOf(shot.colour.width, shot.colour.height); penOf(big).putImageData(shot.colour, 0, 0)
    const canvas = sheetOf(shot.W, shot.H), pen = penOf(canvas), [x, y] = at(...from); pen.imageSmoothingQuality = 'high'; pen.drawImage(big, 0, 0, shot.W, shot.H)
    return { canvas, left: shot.left - x, top: shot.top - y }
  }
  /** What is in `after` and was not in `before`: the thing itself, and its shadow as see-through black. Both have to be of the same area. */
  function cut(after: Shot, before: Shot, from?: [number, number, number?]): Picture {
    const a = after.colour.data, b = before.colour.data, da = after.depth!.data, db = before.depth!.data
    for (let i = 0; i < a.length; i += 4) {
      if (Math.abs((da[i]! - db[i]!) * 256 + da[i + 1]! - db[i + 1]!) >= 12 || da[i + 3] !== db[i + 3]) continue
      const lit = a[i]! + a[i + 1]! + a[i + 2]!, was = b[i]! + b[i + 1]! + b[i + 2]!, dark = was ? 1 - lit / was : 0
      // The same height with another colour is paint on the ground, such as a floor. It stays.
      if (dark < -0.12) continue
      a[i] = a[i + 1] = a[i + 2] = 0; a[i + 3] = dark > 0.06 ? Math.min(190, dark * 255) : 0
    }
    return print(after, from)
  }
  /** Pictures of one thing that stands at the origin, from `turns` sides: the first faces east, the next ones turn clockwise as we see it. Everything else has to be out of the scene. */
  function round(object: any, turns: number, area: Area, count = turns): Picture[] {
    const was = object.rotation.y, out: Picture[] = []
    for (let i = 0; i < count; i++) { object.rotation.y = was - i / turns * Math.PI * 2; object.updateMatrixWorld(true); out.push(print(shoot(area, false))) }
    object.rotation.y = was
    return out
  }
  return { at, shoot, print, cut, round, /** Releases GPU materials owned by the booth. */ dispose() { deep.dispose() } }
}
export type Packed = { image: HTMLCanvasElement; /** Of each picture: x, y, width and height on the image, then where its corner goes from its spot. */ frames: Record<string, [number, number, number, number, number, number]> }
/** Puts pictures on one image, each without its empty edges. */
export function packPictures(pictures: Record<string, Picture>, wide = 2048): Packed {
  const cut = Object.entries(pictures).map(([name, { canvas, left, top }]) => {
    const { width, height } = canvas, d = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height).data; let x0 = width, y0 = height, x1 = 0, y1 = 0
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (d[(y * width + x) * 4 + 3]! > 6) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1 }
    return x1 ? { name, canvas, x: x0, y: y0, w: x1 - x0, h: y1 - y0, left: left + x0, top: top + y0 } : { name, canvas, x: 0, y: 0, w: 1, h: 1, left: 0, top: 0 }
  }).sort((a, b) => b.h - a.h || b.w - a.w)
  // Rows, from the tallest down. `wide` grows when one picture is wider.
  const W = Math.max(wide, ...cut.map(c => c.w + 2)), frames: Packed['frames'] = {}, spots: [typeof cut[number], number, number][] = []; let x = 0, y = 0, row = 0, used = 0
  for (const c of cut) { if (x + c.w + 1 > W) { x = 0; y += row + 1; row = 0 } spots.push([c, x, y]); frames[c.name] = [x, y, c.w, c.h, Math.round(c.left * 10) / 10, Math.round(c.top * 10) / 10]; x += c.w + 1; used = Math.max(used, x); row = Math.max(row, c.h) }
  const image = document.createElement('canvas'); image.width = used; image.height = y + row; const pen = image.getContext('2d')!
  for (const [c, x, y] of spots) pen.drawImage(c.canvas, c.x, c.y, c.w, c.h, x, y, c.w, c.h)
  return { image, frames }
}
