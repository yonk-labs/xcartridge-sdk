import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { reachableFiles, stripComments } from './import-graph.js'
import { components } from './components.js'

// Does the game run ON the SDK, or beside it? `sdk check` validates a manifest, which an
// independent engine can also have. A capability fails only when the game drives the raw browser
// API itself and never calls the SDK entry point for it. Not using a feature at all is fine.
const capabilities: { name: string; entry: string[]; raw: RegExp }[] = [
  { name: 'runtime', entry: ['createRuntime'], raw: /\brequestAnimationFrame\s*\(/ },
  { name: 'storage', entry: ['openSlot'], raw: /\bindexedDB\s*\.\s*open\s*\(|\blocalStorage\s*\.\s*setItem\s*\(/ },
  { name: 'input', entry: ['bindInput', 'createBindings', 'shooterControls', 'standardPad', 'stick', 'TapLatch'], raw: /\bgetGamepads\s*\(|addEventListener\s*\(\s*['"]keyup/ },
  { name: 'audio', entry: ['audioBus', 'createAudioMix', 'playSfx'], raw: /\bnew\s+(?:window\.)?(?:webkit)?AudioContext\b/ },
]
const script = /\.[cm]?[jt]sx?$/
const testFile = /(^|\/)(__tests__|tests?|qa|e2e)\/|\.(test|spec)\.[^/]+$/
const skip = /^(node_modules|vendor|coverage|art|assets|dist.*|build|out|.*[_-]kit|xc-review|review-evidence)$/i
// Scaffolds made before bundles had a header still carry esbuild's module path comments.
const unlabelled = /^\/\/ (?:.*\/)?(?:runtime|storage|contracts)\/index\.ts$/m
const importRe = /\bimport\s+(type\s+)?(?:\*\s*as\s+([\w$]+)|\{([^}]*)\})\s*from\s*['"]([^'"]+)['"]/g

function walk(root: string, dir = ''): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap(e => {
    const path = dir ? dir + '/' + e.name : e.name
    if (e.name.startsWith('.') || e.isSymbolicLink()) return []
    if (e.isDirectory()) return skip.test(e.name) ? [] : walk(root, path)
    return e.isFile() && script.test(e.name) && !e.name.includes('.d.') && statSync(join(root, path)).size < 2 << 20 ? [path] : []
  })
}
const lineOf = (code: string, index: number) => code.slice(0, index).split('\n').length
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Finds `${...}` inside plain quotes, including quotes nested in a template, which a regex cannot. */
export function templateLeaks(code: string) {
  const found: { index: number; text: string }[] = []
  const open: string[] = []
  for (let i = 0; i < code.length; i++) {
    const c = code[i], rest = code.slice(i, i + 2)
    if (c === '\\') i++
    else if (open.at(-1) === '`') {
      if (c === '`') open.pop()
      else if (rest === '${') { open.push('{'); i++ }
    } else if (rest === '//') { i = code.indexOf('\n', i); if (i < 0) break }
    else if (rest === '/*') { i = code.indexOf('*/', i + 2) + 1; if (!i) break }
    else if (c === '/' && /(?:^|[(,=:[!&|?{};+\n]|\breturn|=>)\s*$/.test(code.slice(Math.max(0, i - 12), i))) {
      const regex = /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\//.exec(code.slice(i, i + 2000))
      if (regex) i += regex[0].length - 1
    } else if (c === "'" || c === '"') {
      let end = i + 1
      while (end < code.length && code[end] !== c && code[end] !== '\n') end += code[end] === '\\' ? 2 : 1
      const text = code.slice(i + 1, end)
      if (/\$\{[^}]*\}/.test(text)) found.push({ index: i, text: text.slice(0, 80) })
      i = end
    } else if (c === '`' || c === '{') open.push(c)
    else if (c === '}') open.pop()
  }
  // Losing its place means the finds cannot be trusted.
  return open.length ? [] : found
}

export function sdkAudit(game: string, sdk: string, formerNames: string[] = []) {
  const names = ['xcartridge', ...formerNames].map(escape).join('|')
  const header = new RegExp(`^// (?:${names}) SDK (\\S+) · `, 'i')
  const scope = new RegExp(`^@(?:${names})/([\\w-]+)$`)
  const root = resolve(game)
  const { version, packages } = components(sdk)
  const byNamespace = new Map(Object.values(packages).map(p => [p.namespace, new Set(p.exports)]))
  const review: string[] = []

  const all = walk(root).filter(f => !testFile.test(f))
  const text = new Map(all.map(f => [f, readFileSync(join(root, f), 'utf8')]))
  const bundles = new Set(all.filter(f => header.test(text.get(f)!) || unlabelled.test(text.get(f)!)))

  // Only code the page loads counts, so an unused adapter file cannot buy a pass.
  const folder = ['', 'ui/'].find(d => existsSync(join(root, d, 'index.html'))) ?? ''
  const page = join(root, folder, 'index.html')
  const entries = existsSync(page)
    ? [...readFileSync(page, 'utf8').matchAll(/<script\b[^>]*\bsrc=["']([^"':]+)["']/gi)].map(m => folder + m[1].replace(/^\.?\//, '').replace(/\?.*/, ''))
      // Some projects build ui/main.ts into ui/game.js. The source is what counts.
      .map(f => folder && f === 'ui/game.js' && existsSync(join(root, 'ui/main.ts')) ? 'ui/main.ts' : f)
    : []
  const loaded = new Set(entries.flatMap(e => [...reachableFiles(root, e).reachable]))
  let source = all.filter(f => loaded.has(f.toLowerCase()) && !bundles.has(f))
  if (!source.length) {
    source = all.filter(f => !bundles.has(f) && !/(^|\/)(scripts|tools|server)\/|\.config\.|(^|\/)(sw|build)\.[cm]?[jt]s$/.test(f))
    review.push('No page entry resolved from index.html. Audited all source files, including any that never load.')
  }
  if (!source.length) throw Error('No game source found in ' + root)

  const importsSdk = (f: string) => [...stripComments(text.get(f)!).matchAll(importRe)].some(m => scope.test(m[4]))
  const unloaded = all.find(f => !source.includes(f) && !bundles.has(f) && importsSdk(f))
  if (unloaded && !source.some(importsSdk))
    review.push(`${unloaded} imports the SDK, but index.html does not load it. If the page loads a built file, this result is about the build. Audit a copy whose index.html loads the source.`)

  const calls = new Map<string, string[]>()
  const raw = new Map<string, string[]>()
  const push = (map: Map<string, string[]>, key: string, value: string) => map.set(key, [...(map.get(key) ?? []), value])
  for (const file of source) {
    const code = stripComments(text.get(file)!)
    // Blank out imports, keeping offsets, so a binding is never its own call site.
    const body = code.replace(importRe, s => s.replace(/[^\n]/g, ' '))
    const find = (local: string, name: string) => {
      const hit = new RegExp('(?<![\\w$.])' + escape(local) + '\\s*(?:<[^()]*>)?\\s*\\(').exec(body)
      if (hit) push(calls, name, file + ':' + lineOf(body, hit.index))
    }
    for (const [, typeOnly, star, named, from] of code.matchAll(importRe)) {
      const pkg = scope.exec(from)?.[1]
      const base = from.startsWith('.') ? relative(root, resolve(root, file, '..', from)).replaceAll('\\', '/') : ''
      if (typeOnly || (!pkg && !bundles.has(base))) continue
      if (star) {
        // import * as kit: kit.openSlot() from a package, kit.storage.openSlot() from a bundle.
        for (const { entry } of capabilities) for (const name of entry) {
          find(star + '.' + name, name)
          for (const [ns, names] of byNamespace) if (names.has(name)) find(star + '.' + ns + '.' + name, name)
        }
        continue
      }
      for (const part of named.split(',').map(s => s.trim()).filter(s => s && !s.startsWith('type '))) {
        const [name, local = name] = part.split(/\s+as\s+/)
        if (!pkg && byNamespace.has(name)) for (const member of byNamespace.get(name)!) find(local + '.' + member, member)
        else find(local, name)
      }
    }
    for (const { name, raw: pattern } of capabilities)
      for (const m of body.matchAll(new RegExp(pattern.source, 'g'))) push(raw, name, file + ':' + lineOf(body, m.index))
  }

  const exceptionsFile = join(root, 'sdk-exceptions.json')
  const exceptions: Record<string, unknown> = existsSync(exceptionsFile) ? JSON.parse(readFileSync(exceptionsFile, 'utf8')) : {}
  for (const [key, reason] of Object.entries(exceptions)) {
    if (!capabilities.some(c => c.name === key)) throw Error('Unknown capability in sdk-exceptions.json: ' + key)
    if (typeof reason !== 'string' || reason.trim().length < 15) throw Error('Write a real reason for the ' + key + ' exception')
  }
  const rows = capabilities.map(({ name, entry }) => {
    const sdkCalls = entry.flatMap(e => (calls.get(e) ?? []).map(at => e + ' ' + at))
    const rawApi = raw.get(name) ?? []
    const status = sdkCalls.length ? 'integrated' : !rawApi.length ? 'unused' : exceptions[name] ? 'exception' : 'hand-rolled'
    return { name, status, sdkCalls, rawApi, ...(status === 'exception' ? { reason: exceptions[name] } : {}) }
  })

  const pkgFile = join(root, 'package.json')
  const pkgJson = existsSync(pkgFile) ? JSON.parse(readFileSync(pkgFile, 'utf8')) : {}
  const sdkVersions = [...new Set([
    ...[...bundles].map(f => header.exec(text.get(f)!)?.[1] ?? 'unlabelled'),
    ...Object.entries<string>({ ...pkgJson.dependencies, ...pkgJson.devDependencies }).filter(([k]) => Object.hasOwn(packages, scope.exec(k)?.[1] ?? ''))
      .map(([, v]) => /(\d+\.\d+\.\d+(?:-[a-z]+\.\d+)?)/.exec(v)?.[1] ?? v).filter(v => !v.startsWith('0.')),
  ])].sort()
  if (!sdkVersions.length) review.push('No Xcartridge SDK found in package.json or as a labelled bundle.')
  for (const v of sdkVersions) if (v !== version) review.push(`Built on SDK ${v}. The current SDK is ${version}.`)
  for (const [file, code] of text) {
    const at = stripComments(code).search(/\bcaches\s*\.\s*delete\s*\(/)
    if (at >= 0 && !/\.startsWith\s*\(/.test(code))
      review.push(`${file}:${lineOf(code, at)} deletes caches without a game prefix. On a shared origin that clears other games.`)
  }
  for (const file of source) for (const { index, text: label } of templateLeaks(text.get(file)!))
    review.push(`${file}:${lineOf(text.get(file)!, index)} has \${...} in plain quotes. The player would see the code: ${label}`)
  const failures = rows.filter(r => r.status === 'hand-rolled').map(r => r.name)
  return { root, conforms: !failures.length, failures, sdkVersions, currentSdk: version, sourceFiles: source.length, capabilities: rows, review,
    scope: 'Static call sites only. Behaviour, save safety and device performance need their own tests.' }
}
