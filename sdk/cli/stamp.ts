import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const mark = /<meta name="build" content="[^"]*">\n?/g
const isPage = (path: string) => path === './' || path.endsWith('.html')
const sha = (data: string | Buffer) => createHash('sha256').update(data)

/** Gives the finished files of a game a new build ID, so players get the update, and lists their
 *  hashes in sw.js, so a half-finished deploy is never saved as the offline copy. Run it last. */
export function stamp(folder: string) {
  const root = resolve(folder), workerPath = join(root, 'sw.js')
  if (!existsSync(workerPath)) throw Error('No sw.js in ' + root)
  const worker = readFileSync(workerPath, 'utf8')
  const cache = worker.match(/^const cache = self\.registration\.scope \+ "(.+)\/[^/"]+"$/m)
  const listed = worker.match(/^const files = (\[[^\]]*\])$/m)
  if (!cache || !listed || !/^const hashes = \{.*\}$/m.test(worker))
    throw Error('This sw.js is older or changed by hand. Copy sw.js from a new game, then set its cache name and files')
  let files: string[]
  try { files = JSON.parse(listed[1]) } catch { throw Error('The files list in sw.js must be JSON: double quotes and no trailing comma') }
  const disk = (path: string) => path === './' ? 'index.html' : path
  const missing = files.filter(path => !existsSync(join(root, disk(path))))
  if (missing.length) throw Error('Listed in sw.js but missing: ' + missing.join(', '))

  const pages = new Map<string, string>()
  const hashes: Record<string, string> = {}
  const all = createHash('sha256')
  for (const path of [...files].sort()) {
    if (isPage(path)) {
      const html = readFileSync(join(root, disk(path)), 'utf8').replace(mark, '')
      if (!html.includes('</head>')) throw Error(disk(path) + ' needs a </head> tag for its build ID')
      pages.set(disk(path), html)
      all.update(path + '\0' + sha(html).digest('hex'))
    } else {
      hashes[path] = 'sha256-' + sha(readFileSync(join(root, path))).digest('base64')
      all.update(path + '\0' + hashes[path])
    }
  }
  const build = all.digest('hex').slice(0, 16)
  for (const [path, html] of pages)
    writeFileSync(join(root, path), html.replace('</head>', () => `<meta name="build" content="${build}">\n</head>`))
  writeFileSync(workerPath, worker
    .replace(cache[0], () => `const cache = self.registration.scope + ${JSON.stringify(cache[1] + '/' + build)}`)
    .replace(/^const hashes = \{.*\}$/m, () => 'const hashes = ' + JSON.stringify(hashes)))
  const known = new Set(files.map(disk))
  const notOffline = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name).slice(root.length + 1).replaceAll('\\', '/'))
    .filter(path => !known.has(path) && path !== 'sw.js' && !path.endsWith('.md') && !/(^|\/)(\.|node_modules\/)/.test(path))
  return { build, files: files.length, notOffline }
}
