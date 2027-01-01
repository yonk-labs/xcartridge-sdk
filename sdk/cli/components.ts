import { buildSync } from 'esbuild'
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs'
import { dirname,join,resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

type Release={version:string;modules:Record<string,{dependencies?:string[]}>}
const namespace=(name:string)=>name.replaceAll('-','')
const options={bundle:true,platform:'browser',format:'esm',target:'es2022',write:false} as const
const releaseOf=(sdk:string):Release=>JSON.parse(readFileSync(join(sdk,'release.json'),'utf8'))

// Inspect esbuild's actual runtime exports. Type-only symbols are deliberately
// omitted. No game or SDK code runs during inspection.
export function components(sdk:string,only?:string){
  const release=releaseOf(sdk)
  if(only&&!Object.hasOwn(release.modules,only))throw Error('Unknown SDK package '+only)
  const names=only?[only]:Object.keys(release.modules)
  const entryPoints=Object.fromEntries(names.map(name=>[name,resolve(sdk,name,'index.ts')]))
  const {metafile}=buildSync({...options,entryPoints,metafile:true,outdir:join(sdk,'.inspect')})
  return {version:release.version,packages:Object.fromEntries(names.map(name=>{
    const output=Object.values(metafile.outputs).find(o=>o.entryPoint&&resolve(o.entryPoint)===entryPoints[name])
    if(!output)throw Error('Missing entry point '+name)
    return [name,{namespace:namespace(name),dependencies:release.modules[name].dependencies??[],exports:output.exports.sort()}]
  }))}
}

export function sdkBundle(sdk:string,requests:string[],flat=false,minify=false){
  const release=releaseOf(sdk)
  const selected=new Map<string,Set<string>>()
  for(const request of requests){
    const [name,member,...rest]=request.split('.')
    if(!Object.hasOwn(release.modules,name)||rest.length||
      (member!==undefined&&!/^[A-Za-z_$][\w$]*$/.test(member)))throw Error('Invalid SDK component '+request)
    const exports=selected.get(name)??new Set<string>()
    exports.add(member??'*')
    selected.set(name,exports)
  }
  if(!selected.size)throw Error('Choose at least one SDK component')
  const contents=Array.from(selected,([name,members])=>{
    const alias=namespace(name)
    const path=JSON.stringify('./'+name+'/index.ts')
    if(members.has('*')){
      if(members.size>1)throw Error('Choose either all of '+name+' or individual exports')
      return 'export * '+(flat?'':'as '+alias+' ')+'from '+path
    }
    const bindings=[...members].map((key,i)=>({key,local:alias+'Member'+i}))
    const imports=bindings.map(({key,local})=>key+' as '+local).join(',')
    const props=bindings.map(({key,local})=>key+':'+local).join(',')
    return 'import { '+imports+' } from '+path+'\nexport const '+alias+' = { '+props+' }'
  }).join('\n')
  const build=buildSync({...options,minify,stdin:{contents,resolveDir:sdk},logLevel:'silent'})
  return build.outputFiles[0].text
}

// The audit command reads this line to find the bundle and its version.
export const sdkHeader=(sdk:string,requests:string[])=>'// Xcartridge SDK '+releaseOf(sdk).version+' · '+requests.join(', ')+'\n'
  +'// Copyright 2026 The Yonk. Apache-2.0: https://www.apache.org/licenses/LICENSE-2.0\n'

export function writeSdkBundle(sdk:string,path:string,selection:string){
  if(!/\.m?js$/.test(path))throw Error('Use an ESM .mjs or .js target')
  const requested=selection.split(',').map(s=>s.trim())
  const version=releaseOf(sdk).version
  const code=sdkHeader(sdk,requested)+sdkBundle(sdk,requested)
  const target=resolve(path)
  mkdirSync(dirname(target),{recursive:true})
  writeFileSync(target,code,{flag:'wx'})
  return {version,target,requested,jsBytes:gzipSync(code).length,
    namespaces:[...new Set(requested.map(key=>namespace(key.split('.')[0])))]}
}
