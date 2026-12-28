import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'

export type ReachabilityResult = {
  entry: string
  reachable: Set<string>
  unresolvedCount: number
}

// TS in this repo emits/writes `.js`-suffixed specifiers for `.ts` sources (Node ESM
// style — see packages/worldgen/src/index.ts). Map the emitted extension back to the
// real source extension when probing the filesystem.
const EXT_SWAP: Record<string, string> = { '.js': '.ts', '.mjs': '.mts', '.cjs': '.cts' }
const RESOLVE_EXTS = ['.ts', '.tsx', '.js', '.mjs', '.cjs']
const MAX_FILES = 5000

// Matches the specifier string following import/export/require/dynamic-import keywords:
//   import x from '...'   export { x } from '...'   export * from '...'
//   import('...')          require('...')           import '...' (side-effect)
// Applied AFTER stripComments() so commented-out or dead-string imports never register.
const SPECIFIER_RE =
  /\bfrom\s*['"]([^'"]+)['"]|\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)|^\s*import\s+['"]([^'"]+)['"]/gm

// Exported for genre-audit.ts (F-final): evidence text must be comment-stripped before
// pattern matching there too — a code comment (prose) is not evidence of a wired
// capability, for the same reason that doc files are excluded, just at the content level
// instead of the file-extension level.
//
// ONE left-to-right pass : string literals are matched first and kept, so
// a `//` or `/*` inside a string is not a comment; then line and block comments are dropped.
// The old two-pass version stripped block comments FIRST, so a glob in a LINE comment
// (`// data in core/data/ops/*.json`) opened a phantom block comment that swallowed every
// import up to the next `*/` — and reachability silently lost those files.
const TOKEN_RE = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|\/\/[^\n]*|\/\*[\s\S]*?\*\//g
export function stripComments(src: string): string {
  return src.replace(TOKEN_RE, (tok) => (tok.startsWith('//') || tok.startsWith('/*') ? tok.replace(/[^\n]/g, ' ') : tok))
}

function extractSpecifiers(src: string): string[] {
  const specifiers: string[] = []
  for (const match of stripComments(src).matchAll(SPECIFIER_RE)) {
    const spec = match[1] ?? match[2] ?? match[3] ?? match[4]
    if (spec) specifiers.push(spec)
  }
  return specifiers
}

function candidatesFor(pathNoExt: string): string[] {
  const ext = extname(pathNoExt)
  if (ext) {
    const candidates = [pathNoExt]
    const swapped = EXT_SWAP[ext]
    if (swapped) candidates.push(pathNoExt.slice(0, -ext.length) + swapped)
    return candidates
  }
  const candidates: string[] = []
  for (const e of RESOLVE_EXTS) candidates.push(pathNoExt + e)
  for (const e of RESOLVE_EXTS) candidates.push(join(pathNoExt, `index${e}`))
  return candidates
}

function resolveFile(basePath: string): string | null {
  for (const candidate of candidatesFor(basePath)) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

/**
 * BFS the import/export/require graph starting from `entryRelPath` (relative to
 * `root`), following only relative (`.`- or `/`-prefixed) specifiers. Bare package
 * specifiers are skipped without attempting resolution — this repo uses no bundler
 * aliasing or workspace linking (confirmed in f3-diagnosis.md), so a bare specifier
 * always names an npm dependency, never a local file. Unresolvable relative
 * specifiers are tolerated (this is an advisory audit, not a compiler) and counted.
 *
 * Returns the reached files as root-relative, lowercased, forward-slash paths —
 * matching genre-audit.ts's evidence-path convention — plus how many relative
 * specifiers could not be resolved on disk.
 */
export function reachableFiles(root: string, entryRelPath: string): ReachabilityResult {
  const absRoot = resolve(root)
  const entryAbs = resolveFile(resolve(absRoot, entryRelPath))
  const visited = new Set<string>()
  let unresolvedCount = 0
  const queue: string[] = entryAbs ? [entryAbs] : []

  while (queue.length > 0 && visited.size < MAX_FILES) {
    const file = queue.shift() as string
    if (visited.has(file)) continue
    visited.add(file)

    let raw: string
    try {
      raw = readFileSync(file, 'utf8')
    } catch {
      continue
    }

    for (const spec of extractSpecifiers(raw)) {
      if (!spec.startsWith('.') && !spec.startsWith('/')) continue // bare package specifier, never followed
      const base = spec.startsWith('/') ? join(absRoot, spec) : resolve(dirname(file), spec)
      const resolved = resolveFile(base)
      if (resolved) {
        if (!visited.has(resolved)) queue.push(resolved)
      } else {
        unresolvedCount++
      }
    }
  }

  const reachable = new Set<string>()
  for (const file of visited) reachable.add(relative(absRoot, file).replaceAll('\\', '/').toLowerCase())
  return { entry: entryRelPath, reachable, unresolvedCount }
}
