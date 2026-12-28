// Shared temp-directory helper, so tests do not leave folders behind in the OS temp dir.
//   1. afterAll at module scope: each importing test file removes its own directories when it
//      finishes. vitest stops workers with a signal, so process.on('exit') alone is not reliable.
//   2. process.once('exit') as a backstop for importers outside vitest.
// It removes only the directories it created, never those of other processes.
import { afterAll } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const created: string[] = []
let exitHooked = false

const sweep = (): void => {
  for (const d of created.splice(0)) rmSync(d, { recursive: true, force: true })
}

afterAll(sweep)

/** mkdtemp under the OS temp dir + guaranteed cleanup. Drop-in replacement for
 *  `mkdtempSync(join(tmpdir(), prefix))`. */
export const tmpTestDir = (prefix: string): string => {
  if (!exitHooked) {
    process.once('exit', sweep)
    exitHooked = true
  }
  const d = mkdtempSync(join(tmpdir(), prefix))
  created.push(d)
  return d
}
