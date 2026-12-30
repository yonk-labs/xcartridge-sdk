// Finds a winning answer for every level of the physics sample, and says how hard each one is.
//   node tools/sdk/physics-levels.mjs            check the stored answers and report
//   node tools/sdk/physics-levels.mjs --write    look for the shortest answers and store them in levels.js
//   node tools/sdk/physics-levels.mjs --level 3  one level only
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const folder = new URL('../../sdk/examples-physics/', import.meta.url), { farm, bird, starsFor } = await import(new URL('rules.js', folder)), { LEVELS } = await import(new URL('levels.js', folder))

export const open = level => farm.step({ ...farm.init(), open: LEVELS.length - 1 }, [{ type: 'start', args: level }])
/** Fires one shot and waits until everything lies still. */
export function shoot(s, [angle, power, tap]) {
  s = farm.step(structuredClone(s), [{ type: 'fire', args: [angle, power] }])
  while (s.shot) s = farm.step(s, tap && s.shot.t === tap ? [{ type: 'tap', args: null }] : [])
  return s
}
const crows = s => s.pieces.filter(p => bird(p.k)).length
/** Every aim worth a try. A melon is also tapped at three moments. */
const aims = melon => { const all = []; for (let a = 50; a <= 700; a += 50) for (let p = 400; p <= 1000; p += 100) for (const t of melon ? [0, 25, 45, 65] : [0]) all.push(t ? [a, p, t] : [a, p]); return all }
/** What a good player sees: fewer crows first, then the king's bruises. */
const worth = s => crows(s) * 100 - s.pieces.reduce((n, p) => n + (p.k === 'king' ? p.hurt : 0), 0)
/** How many of 25 aims close to an answer win too, from 0 to 1. A finger never hits an exact number, nor an exact moment. */
export function forgiving(level, answer) {
  let wins = 0
  for (const da of [-8, -4, 0, 4, 8]) for (const dp of [-16, -8, 0, 8, 16]) {
    let s = open(level)
    for (const [a, p, ...t] of answer) if (!s.end) s = shoot(s, [Math.max(0, a + da), Math.max(0, Math.min(1000, p + dp)), ...t.map(t => t + da / 2)])
    if (s.end === 'won') wins++
  }
  return wins / 25
}
/** The shortest answer, and the most forgiving one of that length. It keeps the most promising farms after each shot, and tries every aim from each. */
export function solve(level, wide = 6) {
  let farms = [{ s: open(level), shots: [] }]
  while (farms.length) {
    const next = [], found = []
    for (const { s, shots } of farms) for (const aim of aims(s.left[0] === 'm')) { const after = shoot(s, aim); if (after.end === 'won') found.push([...shots, aim]); else if (!after.end) next.push({ s: after, shots: [...shots, aim] }) }
    if (found.length) return found.slice(0, 60).map(answer => ({ answer, near: forgiving(level, answer) })).sort((a, b) => b.near - a.near)[0].answer
    farms = next.sort((a, b) => worth(a.s) - worth(b.s)).slice(0, wide)
  }
  return null
}
/** Plays like a person: thinks of `ideas` aims, takes the best, and lets go a little off. */
export function person(level, random, ideas = 14, shake = 25) {
  let s = open(level)
  while (!s.end) {
    const list = aims(s.left[0] === 'm'), best = Array.from({ length: ideas }, () => list[Math.floor(random() * list.length)]).map(aim => ({ aim, w: worth(shoot(s, aim)) })).sort((a, b) => a.w - b.w)[0].aim
    const off = () => Math.round((random() + random() - 1) * shake)
    s = shoot(s, [Math.max(0, Math.min(850, best[0] + off())), Math.max(0, Math.min(1000, best[1] + off() * 2)), ...best.slice(2)])
  }
  return s.end === 'won' ? starsFor(s.left.length) : 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.argv.indexOf('--level'), file = fileURLToPath(new URL('levels.js', folder)), write = process.argv.includes('--write'); let text = readFileSync(file, 'utf8')
  for (let i = only > 0 ? process.argv[only + 1] - 1 : 0; i < (only > 0 ? process.argv[only + 1] : LEVELS.length); i++) {
    const t = Date.now(), answer = write ? solve(i) : LEVELS[i].answer; let seed = 7
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, stars = Array.from({ length: 24 }, () => person(i, random)), wins = stars.filter(Boolean).length
    console.log(String(i + 1), LEVELS[i].name.padEnd(18), answer ? `answer in ${answer.length} of ${LEVELS[i].shots.length}, ${Math.round(forgiving(i, answer) * 100)}% of close aims win` : 'NO ANSWER', `| a person wins ${Math.round(wins / 24 * 100)}%, three stars ${Math.round(stars.filter(n => n === 3).length / 24 * 100)}% | ${Date.now() - t} ms`)
    if (write && answer) text = text.replace(new RegExp(`(name: '${LEVELS[i].name}',)( answer: \\[\\[.*?\\]\\],)?`), `$1 answer: ${JSON.stringify(answer).replaceAll(',', ', ')},`)
  }
  if (write) writeFileSync(file, text)
}
