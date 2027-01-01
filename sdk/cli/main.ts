import { assessDifficulty } from '../opponents/index.js'
import { auditCampaign, auditPacing, pacingChart } from '../progression/index.js'
import { sdkAudit } from './audit.js'
import { artFiles, writeArt, writeMaps, writePeoplePage } from './maps.js'
import { iconFiles, writeIcons } from './icons.js'
import { peopleFiles, writePeople, writeSounds } from './people.js'
import { stamp } from './stamp.js'
import { vehicleFiles, writeVehicles, writeVehiclesPage } from './vehicles.js'
import { components,sdkBundle,sdkHeader,writeSdkBundle } from './components.js'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { parseManifest } from '../contracts/index.js'
import { deviceMatrix } from '../testkit/index.js'

const usage = 'guide [plan|build|story|quests|pacing|spec] | plan <id> [target] | new <id> [target] [--starter name] [--with-baker] | starters | components [package] | bundle <new.mjs> <package[.export],...> | audit <game> | stamp <game> | maps <folder> | art <era> <folder> [look,...] | people <folder> | people-art <era> <folder> [name,...] | sound-art <folder> | vehicles <folder> | vehicle-art <folder> <name,...> | item-art <folder> [name,...] | check <manifest.json> | progression <trace.json> | pacing <moments.json> [--json] | difficulty <trials.json> | gate <runs.json> <gameId> <buildHash> | info'
const json = (path:string) => JSON.parse(readFileSync(path,'utf8'))
const guides:Record<string,string> = {guide:'GUIDE.md',plan:'plan.md',build:'build.md',story:'story.md',quests:'quests.md',pacing:'pacing.md',spec:'SPEC.template.md'}
const planning = ['SPEC.md','STORY.md','AGENTS.md','CLAUDE.md']
/** `command` is what a generated game tells its next editor to type. By default it is this checkout's path. */
export function sdkCommand(args: string[], root:string, command?:string, formerNames:string[]=[]) {
  const sdk = join(root,'sdk')
  const help = `Usage: ${command ?? 'xcartridge'} ${usage}`
  if (args.includes('--help')) return help
  const bin = (from:string) => command ?? 'node '+JSON.stringify(relative(from,join(sdk,'cli/bin.mjs')).replaceAll('\\','/'))
  // For whoever edits the game next, whether it has a plan, code or both.
  const notes = (target:string):Record<string,string> => ({
    'AGENTS.md':readFileSync(join(sdk,'starters/AGENTS.md'),'utf8').replaceAll('{{sdk}}',bin(target)),
    'CLAUDE.md':'@AGENTS.md\n',
  })
  if(args[0]==='guide'&&args.length<=2){
    const file=guides[args[1]??'guide']
    if(!file)throw Error(help)
    return readFileSync(join(sdk,'guide',file),'utf8').replaceAll('{{sdk}}',bin('.'))
      .replaceAll('{{docs}}',relative('.',join(sdk,'docs')).replaceAll('\\','/')+'/')
  }
  if(args[0]==='plan'&&args[1]&&args.length<=3&&!args.some(v=>v.startsWith('--'))){
    const [,id,folder]=args,target=resolve(folder??id)
    if(!/^[a-z][a-z0-9-]+$/.test(id))throw Error('Invalid game id')
    if(existsSync(target))throw Error('Folder already exists: '+target+'. If it holds a game, see "Start or resume" in the guide.')
    const spec=readFileSync(join(sdk,'guide/SPEC.template.md'),'utf8').replace('game: my-game','game: '+id)
      .replace(/^updated: .*$/m,'updated: '+new Date().toISOString().slice(0,10)).replace('# My game','# '+id)
    const files={'SPEC.md':spec,...notes(target)}
    mkdirSync(target,{recursive:true})
    for(const [name,data] of Object.entries(files))writeFileSync(join(target,name),data,{flag:'wx'})
    return {target,files:Object.keys(files),next:'Fill in SPEC.md phase by phase with the guide'}
  }
  if(args[0]==='components'&&args.length<=2)return components(sdk,args[1])
  if(args[0]==='bundle'&&args.length===3)return writeSdkBundle(sdk,args[1],args[2])
  if(args[0]==='audit'&&args.length<=2)return sdkAudit(args[1]??'.',sdk,formerNames)
  if(args[0]==='stamp'&&args.length===2)return stamp(args[1])
  if(args[0]==='maps'&&args.length===2)return writeMaps(sdk,args[1])
  if(args[0]==='people'&&args.length===2)return writePeoplePage(sdk,args[1])
  if(args[0]==='art'&&(args.length===3||args.length===4))return writeArt(sdk,args[1],args[2],args[3])
  if(args[0]==='people-art'&&(args.length===3||args.length===4))return writePeople(sdk,args[1],args[2],args[3])
  if(args[0]==='sound-art'&&args.length===2)return writeSounds(sdk,args[1])
  if(args[0]==='vehicles'&&args.length===2)return writeVehiclesPage(sdk,args[1])
  if(args[0]==='vehicle-art'&&args.length===3)return writeVehicles(sdk,args[1],args[2])
  if(args[0]==='item-art'&&(args.length===2||args.length===3))return writeIcons(sdk,args[1],args[2])
  const starters = json(join(sdk,'starters.json'))
  if (args[0]==='starters') return starters
  let starter='tidepool'
  const withBaker=args[0]==='new' && args.includes('--with-baker')
  if(withBaker) args=args.filter(v=>v!=='--with-baker')
  if(args[0]==='new'){
    const flags=args.filter(v=>v.startsWith('--'))
    if(flags.length>1) throw Error(help)
    if(flags.length){
      const index=args.indexOf(flags[0])
      const named=flags[0]==='--starter'
      starter=named?args[index+1]:flags[0].slice(2)
      if(!Object.hasOwn(starters,starter)) throw Error('Choose a starter from '+Object.keys(starters).join(', '))
      args=args.filter((_,i)=>i!==index && !(named && i===index+1))
    }
  }
  if(withBaker && starter!=='rts') throw Error('--with-baker requires --rts')
  const full = args[0] === 'pacing' && args.includes('--json')
  if (full) args = args.filter(a => a !== '--json')
  const [op,path,id,hash] = args
  if(op==="difficulty"&&path&&args.length===2)return assessDifficulty(json(path))
  if (op === "progression" && path && args.length===2) return auditCampaign(json(path))
  if (op === 'pacing' && path && args.length===2) {
    const file = json(path), report = auditPacing(Array.isArray(file) ? file : file?.moments, file?.limits)
    return full ? report : {metricGate:report.metricGate, chart:pacingChart(report).split('\n')}
  }
  if (op === 'info') return json(join(sdk,'release.json'))
  if (op === 'check' && path && args.length === 2) return parseManifest(json(path))
  if (op === 'gate' && path && id && hash && args.length === 4) {
    const issues = deviceMatrix(json(path),id,hash)
    return { metricGate: !issues.length, issues, scope:'Recorded device metrics only. Verify provenance and gameplay separately.' }
  }
  if (op !== 'new' || !path || id?.startsWith('--') || args.length > 3) throw Error(help)
  const target = resolve(id ?? path)
  // A folder made by `plan` may already hold the plan. Nothing in it is replaced.
  const planned = existsSync(target) ? readdirSync(target) : []
  if (existsSync(target) && !((planned.includes('SPEC.md')||planned.includes('STORY.md')) && planned.every(f=>planning.includes(f))))
    throw Error('SDK target already exists: ' + target)
  const {modules,description,id:example,art,people,vehicles,icons,...profile}=starters[starter] as {modules:string[],description:string,id:string,saveVersion?:number,art?:Record<string,string>,people?:string,vehicles?:string,icons?:string}
  const manifest = parseManifest({id:path,version:'0.1.0',saveVersion:1,offline:true,
    budgets:{initialJsKB:350,maxDpr:2},...profile})
  const files: Record<string,string|Buffer> = {'game.manifest.json': JSON.stringify(manifest,null,2)+'\n'}
  const flat=starter==='tidepool'
  // Samples with their own folder bring their own screen. The rest share starters/shell.js.
  // The third and fourth are a sample that shares its rules and screens with another one, and what it takes from there.
  const own:Record<string,[string,string[]?,string?,string[]?]> = {
    'rts-2d':['examples-rts-2d',undefined,'examples-rts',['index.html','style.css','data.js','field.js','missions.js','rules.js','screens.js','sound.js','game.js']],
    tidepool:['examples',['index.html','game.js','style.css','hint.js']],
    'puzzle-levels':['examples-puzzle-levels',['index.html','game.js','rules.js','levels.js','style.css']],
    // Full games with art. Everything in the folder ships.
    platformer:['examples-platformer'],engines:['examples-engines'],physics:['examples-physics'],rts:['examples-rts'],'retro-fps':['examples-retro-fps'],fps:['examples-fps'],'sports-sim':['examples-sports'],tactics:['examples-tactics'],rpg:['examples-rpg'],'city-fps':['examples-city-fps'],'city-tps':['examples-city-tps'],'city-brawler':['examples-city-brawler'],'city-tactics':['examples-city-tactics'],
    'tower-defense':['examples-tower-defense'],'deck-builder':['examples-deck'],management:['examples-management'],
  }
  const [folder,assets,other,shared=[]] = own[starter] ?? ['starters',['index.html','game.js','style.css','shell.js']]
  const shipped = assets ?? readdirSync(join(sdk,folder),{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
    .map(f=>relative(join(sdk,folder),join(f.parentPath,f.name)).replaceAll('\\','/')).sort()
  const compact=starter==='rts' && !withBaker
  if(starter==='rts'){
    const dir=join(sdk,'examples-rts-2d')
    files['flat.js']=readFileSync(join(dir,'draw.js'),'utf8')
    files['lands.js']=readFileSync(join(dir,'lands.js'),'utf8')
    for(const file of readdirSync(join(dir,'art')).sort()) if(file!=='title.webp') files['art/'+file]=readFileSync(join(dir,'art',file))
  }
  for(const file of [...shared,...shipped]){
    if(compact && (file==='bake.html' || file==='bake.js')) continue
    const source=join(sdk,shared.includes(file)?other!:folder,folder==='starters' && file==='game.js'?starter+'.js':file)
    files[file]=/\.(webp|png|jpg|glb|mp3|ogg|woff2)$/.test(file)?readFileSync(source):readFileSync(source,'utf8')
  }
  const reviews = ['sports-sim','tactics','rts','rts-2d'].includes(starter)
  if (reviews) for (const name of ['reviews.js','review-worker.js']) files[name] = readFileSync(join(sdk,'starters',name),'utf8')
  if (starter === 'rpg' || starter === 'sports-sim') files['checkpoints.js'] = readFileSync(join(sdk,'starters/checkpoints.js'),'utf8')
  // The art of its eras is the shared one, so a sample never has an old copy of it.
  for(const [era,looks] of Object.entries(art??{}))for(const [file,data] of artFiles(sdk,era,looks))files['art/'+file]=data
  // Its townspeople: an era, then more by name.
  if(people){const [era,...more]=people.split(',');for(const [file,data] of peopleFiles(sdk,era,more.join(','),[],compact))files['art/townspeople/'+file]=data}
  if(vehicles)for(const [file,data] of vehicleFiles(sdk,vehicles,{},compact))files['art/vehicles/'+file]=data
  if(icons)for(const [file,data] of iconFiles(sdk,icons))files['art/icons/'+file]=data
  files['sdk.js'] = sdkHeader(sdk,modules)+sdkBundle(sdk,modules,flat,true)
  // Hash binary assets directly. Stringifying a town's models expands every byte to decimal text.
  const worker = readFileSync(join(sdk,'examples/sw.js'),'utf8')
    .replace('const staged = false', 'const staged = ' + folder.startsWith('examples-city-'))
  const buildHash = createHash('sha256').update(worker)
  for (const [name,data] of Object.entries(files)) buildHash.update(JSON.stringify([name,Buffer.byteLength(data)])).update(data)
  const build = buildHash.digest('hex').slice(0,16)
  // A generated game can export a replay before its first deploy. Stamp replaces this identity after edits.
  if (reviews) files['index.html'] = String(files['index.html']).replace('</head>', '<meta name="build" content="'+build+'">\n</head>')
  files['sw.js'] = worker
    .replace('__CACHE__',JSON.stringify('xcartridge/'+manifest.id+'/'+build))
    .replace('__FILES__',JSON.stringify(['./',...Object.keys(files)]))
  const sizes = Object.entries(files).map(([key,data])=>({key,bytes:gzipSync(data).length}))
  const playableBytes = sizes.reduce((sum,row)=>sum+row.bytes,0)
  const jsBytes = sizes.filter(row=>row.key.endsWith('.js')).reduce((sum,row)=>sum+row.bytes,0)
  if (jsBytes > manifest.budgets.initialJsKB*1000) throw Error('Starter exceeds its JavaScript budget')
  // Added after sw.js so players never download them.
  for (const [name,data] of Object.entries(notes(target))) if (!planned.includes(name)) files[name] = data
  if (!planned.length) mkdirSync(target, { recursive: true })
  for (const [name,data] of Object.entries(files)) {
    mkdirSync(dirname(join(target,name)),{recursive:true})
    writeFileSync(join(target,name),data,{flag:'wx'})
  }
  return { starter, example, description, target, build, jsBytes, playableBytes, files:Object.keys(files) }
}
