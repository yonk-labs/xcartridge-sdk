import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { AIMS, eraOf, movesFor } from '../../packages/people/src/people.js'
import { isOurs, writeInto } from './write.js'

const source = (sdk: string) => join(sdk, '../packages/people/art')
type Entry = Record<string, any>
/** From coarse to fine, as the files are called. `medium` is the second, and everybody comes at these two. */
const LEVELS = ['low', 'mid', 'mid10', 'high'], FINER: Record<string, number> = { high: 2, ultra: 3 }
const finer = (level: string) => Object.hasOwn(FINER, level) ? FINER[level] : 0
const only = (all: Record<string, Entry>, names: Iterable<string>) => Object.fromEntries([...names].map(n => [n, all[n]]))

/** What the people of one era need: every outfit of that era, and whatever `wanted` names on top: an outfit of another era,
 *  a ready-made person, an animal, a rider or a mech with what they carry, a weapon, a hat or extra, or a move. `high` and `ultra` bring what those qualities ask for, for everybody, and
 *  `west-sheriff:ultra` the shape of one alone. The lists only name what is there, and `tris` in them only the levels that are.
 *  The era `none` brings nobody but those. `before` is what a folder has already. Names the library no longer knows are left out of it. */
export function peopleFiles(sdk: string, era: string, wanted = '', before: string[] = [], lowOnly = false): (readonly [string, Buffer | string])[] {
  const from = source(sdk), json = (f: string) => JSON.parse(readFileSync(join(from, f), 'utf8'))
  const looks = json('people/people.json'), plugin = json('library/plugin.json'), beasts = json('beasts/plugin.json'), made = json('weapons.json'), { moves, holds } = json('moves/moves.json')
  const eras = [...new Set(Object.values<Entry>(looks).map(l => l.era))], own = eraOf(era), asked = wanted.split(',').filter(Boolean)
  const all = lowOnly ? 0 : Math.max(1, ...asked.map(n => finer(n))), named = [...asked.filter(n => !finer(n)), ...before].map(n => n.split(':')), odd = named.find(parts => parts.length > 2 || !parts[0] || (parts[1] !== undefined && !finer(parts[1])))
  if (odd) throw Error(`${odd.join(':')}: write a name, and after it :high or :ultra`)
  const fine = (id: string) => Math.max(all, ...named.filter(([n]) => n === id).map(([, much]) => finer(much)))
  if (era !== 'none' && !eras.includes(own)) throw Error('Choose an era from ' + eras.join(', '))
  const has = Object.hasOwn, known = (n: string) => [looks, plugin.models, beasts.models, beasts.weapons, plugin.weapons, plugin.gear, made, moves].some(list => has(list, n)), names = [...new Set(named.map(([n]) => n))].filter(n => known(n) || !before.some(b => b.split(':')[0] === n)), lost = names.find(n => !known(n))
  if (lost) throw Error(`No outfit, ready-made person, animal, weapon, hat, extra or move is called ${lost}. The people page shows them all: xcartridge people <folder>`)
  const pick = (list: object) => names.filter(n => has(list, n)), dressed = Object.keys(looks).filter(id => looks[id].era === own || names.includes(id))
  const models = only(plugin.models, pick(plugin.models)), animals = only(beasts.models, pick(beasts.models)), gear = only(plugin.gear, pick(plugin.gear))
  // A rider brings the weapon in their hand, and a mech those on its hardpoints, as fine as the mech itself.
  const mechs = Object.entries<Entry>(animals).filter(([, m]) => m.mech), ridden = Object.values<Entry>(animals).flatMap(m => m.rider && m.weapon ? [m.weapon as string] : [])
  const modules = only(beasts.weapons, new Set([...pick(beasts.weapons), ...mechs.flatMap(([, m]) => m.mech.slots.map((s: Entry) => s.weapon))])), mechFine = Math.max(0, ...mechs.map(([id]) => fine(id)))
  const armed = (list: object) => new Set([...pick(list), ...ridden.filter(n => has(list, n))]), arms = only(plugin.weapons, armed(plugin.weapons)), weapons = only(made, armed(made))
  // The moves each hold needs, by the names the library gives them.
  // A weapon brings its own attack, and the usual one for how it is held, which a weapon of the game's own makes. A monster brings its own as well.
  const blows = (who: Entry): string[] => [who.moves?.attack ?? []].flat(), monsters = [...dressed.map(id => looks[id]), ...Object.values(models)].flatMap(who => blows(who).slice(0, 1)).filter(m => has(moves, m))
  // What only a rider holds needs no moves for somebody on foot.
  const kinds: Entry[] = [{ hold: 'none' }, ...Object.entries<Entry>({ ...arms, ...weapons }).filter(([n]) => names.includes(n)).map(([, w]) => w)], used = new Set(kinds.flatMap(({ hold, attacks = holds[hold].attacks }) => movesFor(hold).map(m => m === 'aim' ? AIMS[hold] : m === 'attack' ? attacks[0] : holds[hold][m] ?? holds.none[m] ?? m).concat(holds[hold].attacks[0])).concat(pick(moves), monsters))
  const fit = (list: Record<string, Entry>) => Object.fromEntries(Object.entries(list).map(([n, w]) => [n, w.attacks ? { ...w, attacks: w.attacks.filter((m: string) => used.has(m)) } : w]))
  const tame = (list: Record<string, Entry>) => Object.fromEntries(Object.entries(list).map(([n, who]) => [n, who.moves?.attack ? { ...who, moves: { ...who.moves, attack: blows(who).filter(m => used.has(m) || who.clips?.list[m]) } } : who]))
  const bodies = dressed.filter(id => looks[id].art !== 'mainstreet') // a cartoon is drawn in the game and has no files
  const fineOf = (id: string) => Math.max(fine(id), has(modules, id) ? mechFine : 0), levels = (f: string, id: string) => LEVELS.slice(0, fineOf(id) + 1).map(q => f.replace('{detail}', q)), pictures = (f: string, full: boolean) => [f + '.half.webp', ...full ? [f + '.webp'] : []]
  // The pictures in full size are ten times as heavy as a shape and hardly show, so they come when everybody is asked for in detail.
  const full = all > 1
  const there = (list: Record<string, Entry>) => Object.fromEntries(Object.entries(list).map(([n, w]) => [n, w.tris ? { ...w, tris: only(w.tris, LEVELS.slice(0, fineOf(n) + 1).filter(q => q in w.tris)) } : w]))
  const files = new Set([
    ...bodies.flatMap(id => [...levels(`people/${looks[id].from ?? id}.{detail}.glb`, id), ...pictures('skin/' + looks[id].skin, full)]),
    ...['cloth/cloth', 'cloth/cloth_n', 'skin/parts', 'skin/stubble'].flatMap(f => pictures(f, full)),
    ...([['library/', models], ['beasts/', animals]] as const).flatMap(([folder, list]) => Object.entries<Entry>(list).flatMap(([id, m]) => [...levels(folder + m.file, id), ...m.clips ? [folder + m.clips.file] : []])), ...Object.entries<Entry>({ ...arms, ...gear }).flatMap(([id, w]) => levels('library/' + w.file, id)), ...Object.entries<Entry>(modules).flatMap(([id, w]) => levels('beasts/' + w.file, id)),
    ...[...used].map(m => moves[m].file), 'skin/parts.json', 'moves/rest.json', 'flat.js', 'SOURCES.txt', 'LICENSE.txt',
  ])
  return [
    ['people/people.json', JSON.stringify(there(tame(only(looks, dressed))))], ['cloth/sheet.json', JSON.stringify({ ...json('cloth/sheet.json'), full })], ['weapons.json', JSON.stringify(fit(weapons))], ['moves/moves.json', JSON.stringify({ moves: only(moves, used), holds })],
    ['library/plugin.json', JSON.stringify({ ...plugin, models: there(tame(models)), weapons: there(fit(arms)), gear: there(gear) })], ...Object.keys(animals).length ? [['beasts/plugin.json', JSON.stringify({ ...beasts, models: there(animals), weapons: there(modules) })] as const] : [], ...[...files].map(f => [f, readFileSync(join(from, f))] as const),
  ]
}

/** Copies them into a game. A second run adds to what the first one brought. */
export function writePeople(sdk: string, era: string, folder: string, wanted = '') {
  const target = resolve(folder), read = (file: string) => existsSync(join(target, file)) ? JSON.parse(readFileSync(join(target, file), 'utf8')) : {}
  // Who is there, and how fine: the files tell, since the lists of an older version name levels that never came along.
  const had = (at: string, list: Record<string, Entry> = {}) => Object.entries(list).map(([n, e]) => { const file = at + (e.file ?? `people/${e.from ?? n}.{detail}.glb`), has = (q: string) => existsSync(join(target, file.replace('{detail}', q))); return n + (has('high') ? ':ultra' : has('mid10') ? ':high' : '') })
  const { models, weapons, gear } = read('library/plugin.json'), zoo = read('beasts/plugin.json'), herd = { ...zoo.models, ...zoo.weapons }, before = !isOurs(target, readFileSync(join(source(sdk), 'SOURCES.txt'))) ? []
    : [...had('', read('people/people.json')), ...Object.keys(read('weapons.json')), ...Object.keys(read('moves/moves.json').moves ?? {}), ...[models, weapons, gear].flatMap(l => had('library/', l)), ...had('beasts/', herd)]
  // Full-size pictures only come when everybody was asked for in detail. So whoever joins them comes that way too.
  const outfits = read('people/people.json')
  const meshOutfits = Object.fromEntries(Object.entries<Entry>(outfits).filter(([, e]) => e.art !== 'mainstreet'))
  const existingLevels = [...had('', meshOutfits), ...had('library/', models), ...had('beasts/', herd)]
  const everybody = before.length && existsSync(join(target, 'cloth/cloth.webp')) ? [existingLevels.length > 0 && existingLevels.every(n => n.endsWith(':ultra')) ? 'ultra' : 'high'] : []
  return { era, ...writeInto(folder, peopleFiles(sdk, era, [wanted, ...everybody].join(), before)) }
}

/** Copies the sounds of weapons and vehicles into a game, with `sounds.json`, the list that says which belongs to what. */
export function writeSounds(sdk: string, folder: string) {
  const from = join(source(sdk), 'sounds'), book = JSON.parse(readFileSync(join(from, 'sounds.json'), 'utf8')) as { sounds: Record<string, { files: string[] }> }
  const files = ['sounds.json', 'SOURCES.txt', ...new Set(Object.values(book.sounds).flatMap(s => s.files))]
  return { sounds: Object.keys(book.sounds).length, ...writeInto(folder, files.map(f => [f, readFileSync(join(from, f))] as const)) }
}
