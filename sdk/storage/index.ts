import { assertSnapshot, ensure, isPlainData, natural } from '../contracts/index.js'
import type { Storage, Commit, Snapshot } from '../contracts/index.js'

export interface SaveSlot extends Storage {
  backup(): Promise<Snapshot | null>
  exportRaw(): Promise<unknown>
  /** Pass null to clear the slot and its claims. What was stored is kept for archived() either way. */
  recover(observed:unknown,replacement:Snapshot|null):Promise<Commit>
  archived():Promise<unknown>
  /** Earlier revisions, newest first. Empty unless openSlot was given a policy. */
  checkpoints(): Promise<Snapshot[]>
  /** Everything a damaged save can go back to, newest first: the checkpoints and the backup. */
  older(): Promise<Snapshot[]>
  close(): void
}
/** Opens one save slot in IndexedDB, with backup and optional checkpoints, and resolves to its load and save operations.
 *  Set `database` only to keep reading saves a game already stores under another name. */
export function openSlot(gameId: string, slot = 'main', factory: IDBFactory = indexedDB,
  options: { keep?: number; every?: number; database?: string } = {}): Promise<SaveSlot> {
  const { keep = 0, every = 10, database = 'xcartridge/' + gameId } = options
  ensure(/^[a-z][a-z0-9-]+$/.test(gameId) && /^[\w-]{1,80}$/.test(slot), 'Invalid save namespace')
  ensure(natural(keep) && keep <= 20 && natural(every) && every > 0, 'Invalid checkpoint policy')
  return new Promise((resolve,reject) => {
    const request = factory.open(database, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('saves')
      request.result.createObjectStore('claims')
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      const current = [slot, 'current']
      const backup = [slot, 'backup']
      type CheckpointKey = [string,'checkpoint',number,number]
      const checkpointKeys = (keys: IDBValidKey[]) => (keys as unknown[][])
        .filter(k => k[0] === slot && k[1] === 'checkpoint') as CheckpointKey[]
      // Damaged entries are skipped. Validate game-owned state in decode before
      // offering one, then hand it to recover at the next revision.
      const history = (withBackup: boolean) => new Promise<Snapshot[]>((done,fail) => {
        const tx = db.transaction('saves')
        const store = tx.objectStore('saves')
        const found: Snapshot[] = []
        const keys = store.getAllKeys()
        keys.onsuccess = () => {
          for (const key of checkpointKeys(keys.result).reverse()) {
            const get = store.get(key)
            get.onsuccess = () => {
              try { assertSnapshot(get.result, gameId) } catch { return }
              found.push(get.result)
            }
          }
        }
        const spare = withBackup ? store.get(backup) : undefined
        tx.onabort = () => fail(tx.error ?? Error('Read aborted'))
        tx.oncomplete = () => {
          if (spare) try {
            const last: unknown = spare.result
            assertSnapshot(last, gameId)
            // An upgrade wrote it, so it is newer than every checkpoint of its own version.
            const at = found.findIndex(s => s.saveVersion <= last.saveVersion)
            found.splice(at < 0 ? found.length : at, 0, last)
          } catch { /* no readable backup */ }
          done(found)
        }
      })
      const read = (key: string[], validate = true) => new Promise<Snapshot | null>((done,fail) => {
        const tx = db.transaction('saves')
        const get = tx.objectStore('saves').get(key)
        tx.onabort = () => fail(tx.error ?? Error('Read aborted'))
        tx.oncomplete = () => {
          try {
            if (get.result === undefined) return done(null)
            if (validate) assertSnapshot(get.result, gameId)
            done(get.result)
          } catch (error) { fail(error) }
        }
      })
      async function commit(input: Snapshot, expected: number, ids: readonly string[] = []): Promise<Commit> {
        const snapshot = structuredClone(input)
        const claims = [...ids]
        assertSnapshot(snapshot, gameId)
        ensure(natural(expected) && snapshot.revision === expected + 1, 'Expected next revision')
        ensure(claims.every(id => typeof id === 'string' && id.trim() && id.length <= 256), 'Invalid claim')
        if (new Set(claims).size !== claims.length) return 'duplicate'
        return new Promise((done, fail) => {
          // IDB serializes overlapping readwrite transactions across tabs. Never
          // await an unrelated promise between these reads and the atomic writes.
          const tx = db.transaction(['saves','claims'], 'readwrite')
          const saves = tx.objectStore('saves')
          const ledger = tx.objectStore('claims')
          let outcome: Commit = 'conflict'
          let failure: unknown
          tx.onabort = () => fail(failure ?? tx.error ?? Error('Write aborted'))
          tx.oncomplete = () => done(outcome)
          const previous = saves.get(current)
          // Keys carry the revision so a commit never loads old checkpoints.
          const history = keep ? saves.getAllKeys() : undefined
          const checks = claims.map(id => ledger.getKey([slot,id]))
          const last = checks.at(-1) ?? history ?? previous
          last.onsuccess = () => {
            try {
              const prior = previous.result
              if (prior !== undefined) assertSnapshot(prior, gameId)
              if (checks.some(req => req.result !== undefined)) { outcome = 'duplicate'; return }
              if ((prior?.revision ?? 0) !== expected) return
              if (prior) {
                ensure(snapshot.saveVersion >= prior.saveVersion, 'Save downgrade rejected')
                if (snapshot.saveVersion > prior.saveVersion) saves.put(prior, backup)
                if (history) {
                  const kept = checkpointKeys(history.result)
                  const latest = kept.at(-1)
                  // An explicit recovery can restart revisions below the last checkpoint.
                  if (!latest || prior.revision < latest[3] || prior.revision - latest[3] >= every) {
                    saves.put(prior, [slot,'checkpoint',(latest?.[2] ?? 0) + 1,prior.revision])
                    for (const old of kept.slice(0,Math.max(0,kept.length + 1 - keep))) saves.delete(old)
                  }
                }
              }
              for (const id of claims) ledger.add(snapshot.revision, [slot,id])
              saves.put(snapshot, current)
              outcome = 'ok'
            } catch (error) { failure = error; tx.abort() }
          }
        })
      }
      // Recovery is explicit and atomic. Keep the damaged record in its own
      // slot and refuse to replace a newer save or a concurrent tab's write.
      async function recover(observed:unknown,input:Snapshot|null):Promise<Commit>{
        const expected=JSON.stringify(observed)
        const next=structuredClone(input)
        if(next){
          assertSnapshot(next,gameId)
          // Only a readable save can be newer. A damaged one may have to give way to a backup of the previous version.
          ensure(!intact(observed)||observed.saveVersion<=next.saveVersion,'Newer save protected')
          ensure(next.revision===revisionOf(observed)+1,'Invalid recovery revision')
        }else ensure(!intact(observed),'Readable save protected')
        return new Promise((done,fail)=>{
          const tx=db.transaction(['saves','claims'],'readwrite'),store=tx.objectStore('saves')
          let outcome:Commit='conflict'
          const get=store.get(current)
          get.onsuccess=()=>{
            if(get.result===undefined||JSON.stringify(get.result)!==expected)return
            store.put(get.result,[slot,'damaged'])
            if(next)store.put(next,current)
            else{
              store.delete(current)
              // The next game starts without these rewards, so it must be able to earn them.
              const ledger=tx.objectStore('claims'),keys=ledger.getAllKeys()
              keys.onsuccess=()=>{for(const key of keys.result as [string,string][])if(key[0]===slot)ledger.delete(key)}
            }
            outcome='ok'
          }
          tx.onabort=()=>fail(tx.error??Error('Recovery aborted'))
          tx.oncomplete=()=>done(outcome)
        })
      }
      resolve({recover,checkpoints:()=>history(false),older:()=>history(true),archived:()=>read([slot,'damaged'],false), load: () => read(current), backup: () => read(backup), exportRaw: () => read(current,false),
        commit, close: () => db.close() })
    }
  })
}

function intact(raw: unknown): raw is Snapshot {
  try { assertSnapshot(raw, (raw as Snapshot)?.gameId); return true } catch { return false }
}
function revisionOf(raw: unknown) {
  const revision = (raw as Partial<Snapshot> | null)?.revision
  return natural(revision) ? revision : 0
}

/** Puts a fresh game over a save your rules refuse, and returns its revision. Ask the player first: the fault may be
 *  in the new build. `loaded` is the revision of the save this page loaded: it throws if another tab has saved since.
 *  The old save stays in `archived()`. Reward claims stay used. */
export async function startOver(slot: SaveSlot, fresh: { snapshot(revision: number): Snapshot }, loaded: number): Promise<number> {
  const observed = await slot.exportRaw(), revision = loaded + 1
  ensure(revisionOf(observed) === loaded, 'Save changed in another tab')
  ensure(await slot.recover(observed, fresh.snapshot(revision)) === 'ok', 'Save changed in another tab')
  return revision
}

/** Loads a save. If the stored record is damaged, puts the newest usable checkpoint or backup in its place, or
 *  clears the slot when there is none, so later saves work. The damaged record stays in `archived()`.
 *  `usable` may return false or throw, so it can be your `decode`. */
export async function loadOrRepair(slot: SaveSlot, usable: (snapshot: Snapshot) => boolean = () => true):
  Promise<{ snapshot: Snapshot | null; damaged: boolean }> {
  let failure: unknown
  try { return { snapshot: await slot.load(), damaged: false } } catch (error) { failure = error }
  const observed = await slot.exportRaw()
  // Readable after all, so the read itself failed. Leave the save alone.
  if (intact(observed)) throw failure
  const good = (await slot.older()).find(s => { try { return usable(s) } catch { return false } })
  const snapshot = good ? { ...good, revision: revisionOf(observed) + 1 } : null
  ensure(await slot.recover(observed, snapshot) === 'ok', 'Save changed in another tab')
  return { snapshot, damaged: true }
}

/** The save as text, for a file the player keeps. Null when there is nothing to export. Throws when the state is not
 *  plain data, because the file would be missing parts of it. */
export async function exportSave(slot: SaveSlot): Promise<string | null> {
  const saved = await slot.load()
  ensure(!saved || isPlainData(saved.state), 'This save holds more than plain data, so a file would lose parts of it')
  return saved && JSON.stringify(saved)
}
/** Puts an exported save into the slot and returns it. `read` gets the file's snapshot and returns it ready for this
 *  build: run `migrate` and your `decode` there, and throw to refuse it. Nothing changes when this throws. Ask the
 *  player first, because it replaces their current save. */
export async function importSave(slot: SaveSlot, text: string, read: (saved: Snapshot) => Snapshot): Promise<Snapshot> {
  let saved: unknown
  try { saved = JSON.parse(text) } catch { /* reported below */ }
  ensure(intact(saved), 'Not a save file')
  const revision = (await slot.load())?.revision ?? 0
  const snapshot = { ...read(saved), revision: revision + 1 }
  ensure(await slot.commit(snapshot, revision) === 'ok', 'Save changed in another tab')
  return snapshot
}

// Run each version step on a detached copy. Persist only after the final
// game-specific validator accepts the upgraded state.
export function migrate(source: Snapshot, version: number, steps: Record<number,(data: unknown) => unknown>,
  validate: (data: unknown) => boolean): Snapshot {
  assertSnapshot(source, source.gameId)
  ensure(natural(version) && version >= source.saveVersion, 'Cannot downgrade save')
  const next = structuredClone(source)
  while (next.saveVersion < version) {
    const fn = steps[next.saveVersion]
    ensure(typeof fn === 'function', 'Missing migration from ' + next.saveVersion)
    next.state = fn(next.state)
    next.saveVersion++
  }
  ensure(validate(next.state), 'Invalid migrated state')
  next.revision++
  assertSnapshot(next,source.gameId)
  return next
}
