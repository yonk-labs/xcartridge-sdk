import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const { version, modules } = JSON.parse(readFileSync('sdk/release.json','utf8'))
const out = resolve('dist/xcartridge-sdk')
// The licence files sit at the root of the public repository.
const legal = existsSync('sdk/public/LICENSE') ? 'sdk/public/' : './'
const scratch = mkdtempSync(join(tmpdir(),'xcartridge-'))
const checksums = []
try {
  const compiled = join(scratch,'modules')
  execFileSync(process.execPath,['node_modules/typescript/bin/tsc','-p','sdk/tsconfig.build.json','--outDir',compiled],{stdio:'inherit'})
  mkdirSync(out,{recursive:true})
  // Tarballs of an older version would break the documented *.tgz install.
  for (const f of readdirSync(out)) if (f.endsWith('.tgz')) rmSync(join(out,f))
  for (const [name, spec] of Object.entries(modules)) {
    const pkg = join(scratch,name)
    const dir = join(pkg,'sdk',name)
    mkdirSync(dir,{recursive:true})
    const dependencies = {}
    for (const ext of ['js','d.ts']) {
      let source = readFileSync(join(compiled,'sdk',name,'index.'+ext),'utf8')
      for (const dep of spec.dependencies ?? []) {
        dependencies['@xcartridge/'+dep] = modules[dep].version ?? version
        source = source.replaceAll('../'+dep+'/index.js','@xcartridge/'+dep)
      }
      if (source.includes("/index.js'") && !source.includes('../../packages/')) throw Error('Undeclared import in '+name)
      writeFileSync(join(dir,'index.'+ext),source)
      // A module may keep part of its code in files beside index.ts.
      for (const f of readdirSync(join(compiled,'sdk',name))) if (f.endsWith('.'+ext) && !f.startsWith('index.') && (ext !== 'js' || !f.endsWith('.d.ts'))) cpSync(join(compiled,'sdk',name,f),join(dir,f))
      for (const seed of spec.seeds ?? []) {
        const file = 'packages/'+seed+'.'+ext
        cpSync(join(compiled,file),join(pkg,file))
      }
    }
    const entry = './sdk/'+name+'/index'
    const metadata = { name:'@xcartridge/'+name, version:spec.version ?? version, type:'module', license:'Apache-2.0',
      sideEffects:false, exports:{'.':{types:entry+'.d.ts', import:entry+'.js'}}, dependencies }
    writeFileSync(join(pkg,'package.json'),JSON.stringify(metadata,null,2))
    for (const f of ['LICENSE','NOTICE']) cpSync(legal+f,join(pkg,f))
    cpSync('sdk/README.md',join(pkg,'README.md'))
    const file = execFileSync('npm',['pack','--ignore-scripts','--silent','--pack-destination',out],{cwd:pkg,encoding:'utf8'}).trim()
    const data = readFileSync(join(out,file))
    checksums.push(createHash('sha256').update(data).digest('hex')+'  '+file)
    console.log(file, data.length, 'bytes')
  }
  writeFileSync(join(out,'SHA256SUMS'),checksums.join('\n')+'\n')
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
    execFileSync(process.execPath,['sdk/cli/bin.mjs','new',id,join(bundle,id),'--starter',name])
  }
  const archive = releaseName+'.tar.gz'
  execFileSync('tar',['-czf',join('dist',archive),'-C',scratch,releaseName])
  const digest = createHash('sha256').update(readFileSync(join('dist',archive))).digest('hex')
  writeFileSync(join('dist',archive+'.sha256'),digest+'  '+archive+'\n')
  console.log('Verified SDK archive',archive)
} finally { rmSync(scratch,{recursive:true,force:true}) }
