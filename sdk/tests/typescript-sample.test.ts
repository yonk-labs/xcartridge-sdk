import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { expect, test } from 'vitest'

// The sample has its own tsconfig and installs packed modules, so the main type check never sees it.
test('the TypeScript sample compiles against the current source', () => {
  const dir = join(process.cwd(), 'sdk/samples/typescript-game')
  const { config } = ts.readConfigFile(join(dir, 'tsconfig.json'), ts.sys.readFile)
  const { options } = ts.convertCompilerOptionsFromJson(config.compilerOptions, dir)
  const paths = { '@xcartridge/*': [join(process.cwd(), 'sdk/*/index.ts')] }
  const files = ['src', 'test'].flatMap(d => readdirSync(join(dir, d)).filter(f => f.endsWith('.ts')).map(f => join(dir, d, f)))
  const found = ts.getPreEmitDiagnostics(ts.createProgram(files, { ...options, paths, typeRoots: [join(process.cwd(), 'node_modules/@types')] }))
  expect(found.map(d => `${d.file?.fileName}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`)).toEqual([])
}, 60_000)
