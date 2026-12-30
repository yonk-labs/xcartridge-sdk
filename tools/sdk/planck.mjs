// Builds the copy of Planck (Box2D in JavaScript) that the physics sample ships, because samples have no build step.
//   node tools/sdk/planck.mjs <folder of the unpacked npm package planck>
// Browsers round Math.sin, Math.cos and Math.atan2 differently, so the same crash ends differently in each. Plus, minus, times, divide
// and square root are exact everywhere. This copy uses only those, so a shot ends the same on every device.
import { readFileSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'

const EXACT = `
const quarter = 1.5707963267948966, rest = 6.123233995736766e-17
const waves = x => { // The sine and cosine of an angle, by series, after folding it into an eighth of a turn.
  const n = Math.floor(x / quarter + 0.5), a = x - n * quarter - n * rest, b = a * a
  const s = a * (1 - b / 6 * (1 - b / 20 * (1 - b / 42 * (1 - b / 72 * (1 - b / 110 * (1 - b / 156 * (1 - b / 210)))))))
  const c = 1 - b / 2 * (1 - b / 12 * (1 - b / 30 * (1 - b / 56 * (1 - b / 90 * (1 - b / 132 * (1 - b / 182 * (1 - b / 240)))))))
  return [[s, c], [c, -s], [-s, -c], [-c, s]][n - Math.floor(n / 4) * 4]
}
export const sin = x => waves(x)[0], cos = x => waves(x)[1]
export const atan2 = (y, x) => {
  if (!x && !y) return 0
  let t = Math.min(Math.abs(x), Math.abs(y)) / Math.max(Math.abs(x), Math.abs(y))
  t = t / (1 + Math.sqrt(1 + t * t)); t = t / (1 + Math.sqrt(1 + t * t)); t = t / (1 + Math.sqrt(1 + t * t)) // An eighth of the angle.
  const b = t * t; let sum = 0; for (let k = 19; k > 0; k -= 2) sum = 1 / k - b * sum
  let a = 8 * t * sum
  if (Math.abs(y) > Math.abs(x)) a = quarter - a
  if (x < 0) a = 2 * quarter - a
  return y < 0 ? -a : a
}
`
const from = process.argv[2], file = process.argv[3] ?? 'sdk/examples-physics/planck.js', { version } = JSON.parse(readFileSync(join(from, 'package.json'), 'utf8'))
const code = readFileSync(join(from, 'dist/planck.mjs'), 'utf8').replace(/\bMath\.(sin|cos|atan2)\b/g, (_, f) => 'exact_' + f)
await build({
  stdin: { contents: `import { sin as exact_sin, cos as exact_cos, atan2 as exact_atan2 } from 'exact'\n${code}\nexport { exact_sin as sin, exact_cos as cos }`, resolveDir: process.cwd() },
  plugins: [{ name: 'exact', setup(b) { b.onResolve({ filter: /^exact$/ }, () => ({ path: 'exact', namespace: 'exact' })); b.onLoad({ filter: /.*/, namespace: 'exact' }, () => ({ contents: EXACT })) } }],
  outfile: file, bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none',
  banner: { js: `// Planck ${version} with its own sine, cosine and arctangent, so every browser gets the same result. Made by tools/sdk/planck.mjs. MIT license, see planck.LICENSE.txt.` },
})
if (!process.argv[3]) copyFileSync(join(from, 'LICENSE.txt'), 'sdk/examples-physics/planck.LICENSE.txt')
