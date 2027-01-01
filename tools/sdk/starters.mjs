// Plays every sample in a browser. `--skip fps` leaves some out, `--part 2/3` plays every third one, `--list` only names them. Pass --keep-going to get a list of all failures.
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
  const failures = []
  function check(name, script, ...args) {
    try { execFileSync(process.execPath, ['tools/sdk/' + script, ...args], { stdio: 'inherit' }) }
    catch (error) {
      if (!process.argv.includes('--keep-going')) throw error
      failures.push(name)
    }
  }
  for (const name of names) {
    const args = name === 'tidepool' ? [] : ['--' + name]
    if (process.argv.includes('--city-check') && /^city-(brawler|tactics|fps|tps)$/.test(name)) args.push('--city-check')
    check(name, 'browser.mjs', ...args)
  }
  if (part === parts) {
    check('recording', 'record-browser.mjs')
    check('typescript-game', 'typescript-browser.mjs')
  }
  if (failures.length) {
    console.error('Failed browser checks:', failures.join(', '))
    process.exitCode = 1
  }
}
