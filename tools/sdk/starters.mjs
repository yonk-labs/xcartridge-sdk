// Plays every sample in a browser. `--skip fps` leaves some out, `--part 2/3` plays every third one, `--list` only names them.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const option = name => { const i = process.argv.indexOf('--' + name); return i < 0 ? undefined : process.argv[i + 1] ?? '' }
const starters = Object.keys(JSON.parse(readFileSync(new URL('../../sdk/starters.json', import.meta.url))))
const skip = option('skip')?.split(',') ?? [], [part, parts] = (option('part') ?? '1/1').split('/').map(Number)
for (const name of skip) if (!starters.includes(name)) throw Error('No sample called ' + name)
if (!(part >= 1 && part <= parts)) throw Error('Use --part 1/3')
const names = starters.filter(name => !skip.includes(name)).filter((_, i) => i % parts === part - 1)
console.log('Playing', names.join(', '))
if (!process.argv.includes('--list')) {
  for (const name of names) execFileSync(process.execPath, ['tools/sdk/browser.mjs', ...(name === 'tidepool' ? [] : ['--' + name])], { stdio: 'inherit' })
  if (part === parts) execFileSync(process.execPath, ['tools/sdk/record-browser.mjs'], { stdio: 'inherit' })
}
