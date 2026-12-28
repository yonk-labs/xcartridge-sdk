import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const starters=JSON.parse(readFileSync(new URL('../../sdk/starters.json',import.meta.url)))
for(const name of Object.keys(starters)){
  const args=name==='tidepool'?[]:['--'+name]
  execFileSync(process.execPath,['tools/sdk/browser.mjs',...args],{stdio:'inherit'})
}
execFileSync(process.execPath,['tools/sdk/record-browser.mjs'],{stdio:'inherit'})
