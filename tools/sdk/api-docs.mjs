// Writes sdk/docs/api.md from the source, so the reference cannot drift.
// Run with --check in CI to fail when it is stale.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const { version, modules } = JSON.parse(readFileSync('sdk/release.json', 'utf8'))
const files = Object.keys(modules).map(name => `sdk/${name}/index.ts`)
const program = ts.createProgram(files, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, strict: true, noEmit: true, skipLibCheck: true })
const checker = program.getTypeChecker()
const flat = s => s.replace(/\s+/g, ' ').trim()
// The first sentence of a JSDoc block or of the line comment directly above.
function note(symbol, node) {
  let text = ts.displayPartsToString(symbol.getDocumentationComment(checker))
  if (!text) {
    const top = ts.isVariableDeclaration(node) ? node.parent.parent : node
    const source = node.getSourceFile().text
    const ranges = ts.getLeadingCommentRanges(source, top.pos) ?? []
    const rows = []
    for (const r of ranges.toReversed()) {
      if (r.kind !== ts.SyntaxKind.SingleLineCommentTrivia || source.slice(r.end, rows.length ? rows[0].pos : top.getStart()).split('\n').length > 2) break
      rows.unshift(r)
    }
    text = rows.map(r => source.slice(r.pos + 2, r.end).trim()).join(' ')
  }
  return flat(text).match(/^.*?[.!?](?=\s|$)/)?.[0] ?? flat(text)
}
// TypeScript assigns internal names like __0 to destructured parameters.
function parameterName(parameter) {
  const decl = parameter.valueDeclaration
  const name = decl?.name && ts.isBindingPattern(decl.name)
    ? (ts.isArrayBindingPattern(decl.name) ? 'values' : 'options')
    : parameter.name
  return name + (decl?.questionToken || decl?.initializer ? '?' : '')
}
const rows = []
let undocumented = 0
for (const name of Object.keys(modules)) {
  const module = checker.getSymbolAtLocation(program.getSourceFile(`sdk/${name}/index.ts`))
  const values = [], types = []
  for (let symbol of checker.getExportsOfModule(module)) {
    const label = symbol.name // `export * as x` resolves to a module whose own name is a file path
    if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
    const node = symbol.valueDeclaration ?? symbol.declarations[0]
    const doc = note(symbol, node)
    if (symbol.flags & ts.SymbolFlags.Value) {
      const type = checker.getTypeOfSymbolAtLocation(symbol, node)
      const signature = type.getCallSignatures()[0]
      const generics = signature?.typeParameters?.length ? `<${signature.typeParameters.map(t => checker.typeToString(t)).join(', ')}>` : ''
      const text = signature
        ? `${label}${generics}(${signature.parameters.map(parameterName).join(', ')})`
        : symbol.flags & ts.SymbolFlags.Class ? `class ${label}` : label
      if (!doc) undocumented++
      values.push(`| \`${text.replaceAll('|', '\\|')}\` | ${doc.replaceAll('|', '\\|')} |`)
    } else types.push(`\`${label}\``)
  }
  const needs = modules[name].dependencies?.map(d => `\`${d}\``).join(', ')
  rows.push(`## ${name}\n\n\`import { … } from '@xcartridge/${name}'\`${needs ? ` · needs ${needs}` : ''}\n\n| Export | What it does |\n| --- | --- |\n${values.sort().join('\n')}\n${types.length ? `\nTypes: ${types.sort().join(', ')}\n` : ''}`)
}
const page = `# API reference\n\nGenerated from the source for SDK ${version} by \`node tools/sdk/api-docs.mjs\`. Do not edit by hand.\nFull parameter types ship as \`.d.ts\` files with every package.\n\n${Object.keys(modules).map(n => `[${n}](#${n})`).join(' · ')}\n\n${rows.join('\n')}`
const out = 'sdk/docs/api.md'
if (process.argv.includes('--check')) {
  if (!existsSync(out) || readFileSync(out, 'utf8') !== page) { console.error('sdk/docs/api.md is stale. Run node tools/sdk/api-docs.mjs.'); process.exit(1) }
} else writeFileSync(out, page)
console.log(`${Object.keys(modules).length} modules, ${undocumented} exports without a description`)
