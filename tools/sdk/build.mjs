import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join, normalize, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const { version, modules } = JSON.parse(readFileSync('sdk/release.json','utf8'))
const out = resolve('dist/xcartridge-sdk')
// The licence files sit at the root of the public repository.
const legal = existsSync('sdk/public/LICENSE') ? 'sdk/public/' : './'
const scratch = mkdtempSync(join(tmpdir(),'xcartridge-'))
const checksums = []

// Rewrite relative module specifiers using TypeScript's AST so both SDK files and copied seed
// files resolve cross-package imports to declared @xcartridge/<dep> package exports cleanly.
function rewriteSpecifiers(source, relPath, pkgName, spec) {
  const ownSeeds = new Set(spec.seeds ?? [])
  const deps = new Set(spec.dependencies ?? [])
  const depSeedMap = new Map()
  for (const dep of deps) {
    for (const [subpath, seed] of Object.entries(modules[dep]?.seedExports ?? {})) {
      const target = '@xcartridge/' + dep + (subpath === '.' ? '' : subpath.slice(1))
      if (depSeedMap.has(seed)) throw Error(`Ambiguous seed export for ${seed} in ${pkgName}`)
      depSeedMap.set(seed, target)
    }
  }
  const kind = relPath.endsWith('.d.ts') ? ts.ScriptKind.TS : ts.ScriptKind.JS
  const sf = ts.createSourceFile(relPath, source, ts.ScriptTarget.ES2022, false, kind)
  const replacements = []
  const inspectSpecifier = (lit) => {
    if (!lit || !ts.isStringLiteral(lit)) return
    const text = lit.text
    if (!text.startsWith('.')) return
    const resolved = normalize(join(dirname(relPath), text)).replaceAll('\\', '/')
    const base = resolved.replace(/\.(js|d\.ts|ts)$/, '')
    if (base.startsWith(`sdk/${pkgName}/`)) return
    if (base.startsWith('packages/') && ownSeeds.has(base.slice('packages/'.length))) return
    let mapped
    const sdkMatch = /^sdk\/([a-z0-9-]+)\/index$/.exec(base)
    if (sdkMatch && deps.has(sdkMatch[1])) mapped = '@xcartridge/' + sdkMatch[1]
    else if (base.startsWith('packages/') && depSeedMap.has(base.slice('packages/'.length))) mapped = depSeedMap.get(base.slice('packages/'.length))
    else throw Error(`Undeclared cross-package import "${text}" (${resolved}) in ${pkgName}/${relPath}`)
    // Replace only the string contents inside quotes so quote style stays intact.
    replacements.push({ start: lit.getStart(sf) + 1, end: lit.getEnd() - 1, value: mapped })
  }
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) inspectSpecifier(node.moduleSpecifier)
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) inspectSpecifier(node.argument.literal)
    else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0])) inspectSpecifier(node.arguments[0])
    ts.forEachChild(node, visit)
  }
  visit(sf)
  if (!replacements.length) return source
  replacements.sort((a, b) => b.start - a.start)
  let outText = source
  for (const r of replacements) outText = outText.slice(0, r.start) + r.value + outText.slice(r.end)
  return outText
}

try {
  const compiled = join(scratch,'modules')
  execFileSync(process.execPath,['node_modules/typescript/bin/tsc','-p','sdk/tsconfig.build.json','--outDir',compiled],{stdio:'inherit'})
  mkdirSync(out,{recursive:true})
  // Tarballs of an older version would break the documented *.tgz install.
  for (const f of readdirSync(out)) if (f.endsWith('.tgz')) rmSync(join(out,f))
  const tarballs = new Map()
  for (const [name, spec] of Object.entries(modules)) {
    const pkg = join(scratch,name)
    const dir = join(pkg,'sdk',name)
    mkdirSync(dir,{recursive:true})
    const dependencies = {}
    for (const dep of spec.dependencies ?? []) dependencies['@xcartridge/'+dep] = modules[dep].version ?? version
    for (const ext of ['js','d.ts']) {
      // A module may keep part of its code in files beside index.ts.
      for (const f of readdirSync(join(compiled,'sdk',name))) if (f.endsWith('.'+ext)) {
        const rel = `sdk/${name}/${f}`
        const source = rewriteSpecifiers(readFileSync(join(compiled,rel),'utf8'), rel, name, spec)
        writeFileSync(join(dir,f),source)
      }
      for (const seed of spec.seeds ?? []) {
        const rel = `packages/${seed}.${ext}`
        const source = rewriteSpecifiers(readFileSync(join(compiled,rel),'utf8'), rel, name, spec)
        mkdirSync(dirname(join(pkg,rel)),{recursive:true})
        writeFileSync(join(pkg,rel),source)
      }
    }
    const entry = './sdk/'+name+'/index'
    const exportsMap = { '.': { types: entry+'.d.ts', import: entry+'.js' } }
    for (const [subpath, seed] of Object.entries(spec.seedExports ?? {})) {
      exportsMap[subpath] = { types: './packages/'+seed+'.d.ts', import: './packages/'+seed+'.js' }
    }
    const metadata = { name:'@xcartridge/'+name, version:spec.version ?? version, type:'module', license:'Apache-2.0',
      sideEffects:false, exports: exportsMap, dependencies }
    writeFileSync(join(pkg,'package.json'),JSON.stringify(metadata,null,2))
    for (const f of ['LICENSE','NOTICE']) cpSync(legal+f,join(pkg,f))
    cpSync('sdk/README.md',join(pkg,'README.md'))
    const file = execFileSync('npm',['pack','--ignore-scripts','--silent','--pack-destination',out],{cwd:pkg,encoding:'utf8'}).trim()
    tarballs.set(name, join(out, file))
    const data = readFileSync(join(out,file))
    checksums.push(createHash('sha256').update(data).digest('hex')+'  '+file)
    console.log(file, data.length, 'bytes')
  }
  writeFileSync(join(out,'SHA256SUMS'),checksums.join('\n')+'\n')

  // Verify isolated dependency-closure installs for packages that share owned seeds via dependencies.
  const closure = (name, seen = new Set()) => {
    if (seen.has(name)) return seen
    seen.add(name)
    for (const dep of modules[name].dependencies ?? []) closure(dep, seen)
    return seen
  }
  for (const [name, checkCode] of [
    ['places-view', `
      import * as places from '@xcartridge/places'
      import * as placesView from '@xcartridge/places-view'
      const r = places.makeRegion({ seed: 5, era: 'west', size: 'small' })
      const d = r.doors.find(x => x.place)
      if (!d) throw Error('Expected interior door')
      const floor = places.placeAt(r, d.id, 0)
      if (!floor) throw Error('Expected floor')
      const custom = places.withPlace(r, { id: 'custom-room', name: 'Custom', floors: [floor] })
      if (places.placeAt(custom, 'custom-room', 0)?.width !== floor.width) throw Error('Custom place identity')
      if (typeof placesView.createPlaceView !== 'function') throw Error('places-view export')
    `],
    ['vehicles-view', `
      import * as vehicles from '@xcartridge/vehicles'
      import * as vehiclesView from '@xcartridge/vehicles-view'
      if (!vehicles.VEHICLES.m1a1 || typeof vehiclesView.loadVehicles !== 'function') throw Error('vehicles-view closure')
    `],
    ['sprite-maker', `
      import * as people from '@xcartridge/people'
      import * as sprites from '@xcartridge/sprites'
      import * as maker from '@xcartridge/sprite-maker'
      if (typeof people.loadPeople !== 'function' || typeof sprites.Sprites?.load !== 'function' || typeof maker.photoBooth !== 'function') throw Error('sprite-maker closure')
    `],
  ]) {
    const iso = join(scratch, 'iso-' + name)
    mkdirSync(iso)
    writeFileSync(join(iso, 'package.json'), '{"type":"module","private":true}')
    const needed = [...closure(name)].map(n => tarballs.get(n))
    execFileSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', ...needed], { cwd: iso, stdio: 'inherit' })
    for (const f of ['check.mjs', 'check.mts']) writeFileSync(join(iso, f), checkCode)
    execFileSync(process.execPath, ['check.mjs'], { cwd: iso, stdio: 'inherit' })
    execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '--strict', '--target', 'es2022', '--module', 'nodenext',
      '--noEmit', join(iso, 'check.mts')], { stdio: 'inherit' })
  }

  // A real offline, outside-workspace consumer exercises runtime and declaration resolution.
  const consumer = join(scratch,'consumer')
  mkdirSync(consumer)
  writeFileSync(join(consumer,'package.json'),'{"type":"module","private":true}')
  execFileSync('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund',
    ...checksums.map(row => join(out,row.split('  ')[1]))],{cwd:consumer,stdio:'inherit'})
  const probe = Object.keys(modules).map((name,i) => "import * as api"+i+" from '@xcartridge/"+name+"'\nif (!Object.keys(api"+i+").length) throw Error('"+name+"')").join('\n')
  const source = probe+`
import {dispatchFleet} from '@xcartridge/logistics'
import {roundRobin,playRound} from '@xcartridge/sports'
import {construct,newGrid} from '@xcartridge/city'
import {traceRoute} from '@xcartridge/puzzle-board'
import {emptyInventory, transact} from '@xcartridge/inventory'
const dispatch = dispatchFleet([{distance:6,demand:5,fare:4,handling:2}],
  [{speed:3,capacity:3,runningCost:3,upkeep:4}],[{line:0,model:0}],16)
if (dispatch.profit!==10 || dispatch.remaining[0]!==0) throw Error('Logistics consumer')
const round = playRound(roundRobin(['one','two','three','four']),{round:0,results:[]},
  ()=>({homeScore:1,awayScore:0}))
if(round?.played.length!==2)throw Error('Sports consumer')
if(!construct({grid:newGrid(3,3),cash:3},{x:1,y:1},{type:'road',cost:2}).ok)throw Error('City consumer')
if(!traceRoute([0,0],2,[[1,3]],{cell:0,port:3},{cell:1,port:1}).won)throw Error('Route consumer')
import {skillTree} from '@xcartridge/progression'
const got = transact({capacity:1,catalog:{ore:{name:'Ore'}}},emptyInventory(),{type:'grant',key:'ore'})
const tree = skillTree([{id:'smelt',mods:[]}])
if (!got.ok || got.state.items.length!==1 || !tree.learn({level:1,earned:1,owner:'hero',taken:[]},'smelt')) throw Error('RPG consumer')
`
  // Run it as plain JavaScript, since Node 22 cannot run .mts, and type check the same text.
  for (const f of ['probe.mjs','probe.mts']) writeFileSync(join(consumer,f),source)
  execFileSync(process.execPath,['probe.mjs'],{cwd:consumer,stdio:'inherit'})
  execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--strict','--target','es2022','--module','nodenext',
    '--noEmit',join(consumer,'probe.mts')],{stdio:'inherit'})
  const releaseName = 'xcartridge-sdk-'+version
  const bundle = join(scratch,releaseName)
  const packages = join(bundle,'packages')
  mkdirSync(packages,{recursive:true})
  for (const row of checksums) {
    const name = row.split('  ')[1]
    cpSync(join(out,name),join(packages,name))
  }
  cpSync(join(out,'SHA256SUMS'),join(packages,'SHA256SUMS'))
  cpSync('sdk/README.md',join(bundle,'README.md'))
  cpSync('sdk/docs',join(bundle,'docs'),{recursive:true})
  for (const f of ['LICENSE','NOTICE']) cpSync(legal+f,join(bundle,f))
  cpSync('sdk/release.json',join(bundle,'release.json'))
  cpSync('sdk/starters.json',join(bundle,'starters.json'))
  cpSync('sdk/gallery.html',join(bundle,'index.html'))
  writeFileSync(join(bundle,'components.json'),execFileSync(process.execPath,['sdk/cli/bin.mjs','components']))
  for(const [name,{id}] of Object.entries(JSON.parse(readFileSync('sdk/starters.json','utf8')))){
    execFileSync(process.execPath,['sdk/cli/bin.mjs','new',id,join(bundle,id),'--starter',name],{env:{...process.env,XCARTRIDGE_COMMAND:'xcartridge'}})
  }
  const archive = releaseName+'.tar.gz'
  execFileSync('tar',['-czf',join('dist',archive),'-C',scratch,releaseName])
  const digest = createHash('sha256').update(readFileSync(join('dist',archive))).digest('hex')
  writeFileSync(join('dist',archive+'.sha256'),digest+'  '+archive+'\n')
  console.log('Verified SDK archive',archive)
} finally { rmSync(scratch,{recursive:true,force:true}) }
