import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

type Files = Iterable<readonly [string, Buffer | string]>
const top = (text: Buffer | string) => String(text).split('\n')[0]
/** Whether an earlier run of the same command filled this folder: our own SOURCES.txt is in it. */
export function isOurs(folder: string, sources: Buffer | string) {
  const file = join(folder, 'SOURCES.txt')
  return existsSync(file) && top(readFileSync(file)) === top(sources)
}
/** Writes files into a folder. It never replaces a file that did not come from here: then it says which, and writes nothing. */
export function writeInto(folder: string, files: Files) {
  const target = resolve(folder), all = [...files], sources = all.find(([file]) => file === 'SOURCES.txt')?.[1]
  const other = sources && isOurs(target, sources) ? undefined : all.find(([file, data]) => existsSync(join(target, file)) && !readFileSync(join(target, file)).equals(Buffer.from(data)))
  if (other) throw Error(`${join(target, other[0])} is there already and is not from this command. Nothing was written. Choose another folder`)
  let bytes = 0
  for (const [file, data] of all) { mkdirSync(dirname(join(target, file)), { recursive: true }); writeFileSync(join(target, file), data); bytes += Buffer.byteLength(data) }
  return { target, files: all.length, bytes }
}
