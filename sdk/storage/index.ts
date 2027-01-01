import { assertSnapshot, ensure, isPlainData, natural } from '../contracts/index.js'
import type { Storage, Commit, Snapshot } from '../contracts/index.js'

export interface SaveSlot extends Storage {
  readonly gameId: string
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
      const checkpointRange = typeof IDBKeyRange !== 'undefined'
        ? IDBKeyRange.bound([slot, 'checkpoint'], [slot, 'checkpoint', Infinity, Infinity])
        : undefined
      const claimRange = typeof IDBKeyRange !== 'undefined'
        ? IDBKeyRange.bound([slot, ''], [slot, []], false, true)
        : undefined
      // Damaged entries are skipped. Validate game-owned state in decode before
      // offering one, then hand it to recover at the next revision.
      const history = (withBackup: boolean) => new Promise<Snapshot[]>((done,fail) => {
        const tx = db.transaction('saves')
        const store = tx.objectStore('saves')
        const found: Snapshot[] = []
        const keys = checkpointRange ? store.getAllKeys(checkpointRange) : store.getAllKeys()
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
          const history = keep ? (checkpointRange ? saves.getAllKeys(checkpointRange) : saves.getAllKeys()) : undefined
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
            if(get.result===undefined||!sameRecord(get.result,observed))return
            store.put(get.result,[slot,'damaged'])
            if(next)store.put(next,current)
            else{
              store.delete(current)
              // The next game starts without these rewards, so it must be able to earn them.
              const ledger=tx.objectStore('claims'),keys=claimRange ? ledger.getAllKeys(claimRange) : ledger.getAllKeys()
              keys.onsuccess=()=>{for(const key of keys.result as [string,string][])if(key[0]===slot)ledger.delete(key)}
            }
            outcome='ok'
          }
          tx.onabort=()=>fail(tx.error??Error('Recovery aborted'))
          tx.oncomplete=()=>done(outcome)
        })
      }
      resolve({gameId,recover,checkpoints:()=>history(false),older:()=>history(true),archived:()=>read([slot,'damaged'],false), load: () => read(current), backup: () => read(backup), exportRaw: () => read(current,false),
        commit, close: () => db.close() })
    }
  })
}

function intact(raw: unknown): raw is Snapshot {
  try { assertSnapshot(raw, (raw as Snapshot)?.gameId); return true } catch { return false }
}
// Conservative structural equality for IDB records during recovery. Safe on BigInt, cycles, Date, RegExp, Map, Set and typed arrays;
// fails closed on unsupported host/binary objects (such as Blob) so recovery never silently overwrites a concurrent write.
function sameRecord(a: unknown, b: unknown, seenA = new Map<object, object>(), seenB = new Map<object, object>()): boolean {
  if (Object.is(a, b)) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (seenA.has(a) || seenB.has(b)) return seenA.get(a) === b && seenB.get(b) === a
  const protoA = Object.getPrototypeOf(a), protoB = Object.getPrototypeOf(b)
  if (protoA !== protoB) return false
  seenA.set(a, b); seenB.set(b, a)
  if (a instanceof Date) return Object.is(a.getTime(), (b as Date).getTime())
  if (a instanceof RegExp) return a.source === (b as RegExp).source && a.flags === (b as RegExp).flags
  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) {
    if (a.byteLength !== b.byteLength) return false
    const va = new Uint8Array(a.buffer, a.byteOffset, a.byteLength)
    const vb = new Uint8Array(b.buffer, b.byteOffset, b.byteLength)
    for (let i = 0; i < va.length; i++) if (va[i] !== vb[i]) return false
    return true
  }
  if (a instanceof ArrayBuffer && b instanceof ArrayBuffer) {
    if (a.byteLength !== b.byteLength) return false
    const va = new Uint8Array(a), vb = new Uint8Array(b)
    for (let i = 0; i < va.length; i++) if (va[i] !== vb[i]) return false
    return true
  }
  if (a instanceof Set && b instanceof Set) {
    if (a.size !== b.size) return false
    const va = [...a], vb = [...b]
    for (let i = 0; i < va.length; i++) if (!sameRecord(va[i], vb[i], seenA, seenB)) return false
    return true
  }
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) return false
    const ea = [...a.entries()], eb = [...b.entries()]
    for (let i = 0; i < ea.length; i++) {
      if (!sameRecord(ea[i][0], eb[i][0], seenA, seenB) || !sameRecord(ea[i][1], eb[i][1], seenA, seenB)) return false
    }
    return true
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) {
      if (Object.hasOwn(a, i) !== Object.hasOwn(b, i)) return false
      if (Object.hasOwn(a, i) && !sameRecord(a[i], b[i], seenA, seenB)) return false
    }
    return true
  }
  // Only compare plain objects; fail closed on unsupported structured-clone host objects (e.g. Blob, File, ImageData).
  if (protoA !== Object.prototype && protoA !== null) return false
  const ka = Object.keys(a), kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  return ka.every(k => Object.hasOwn(b, k) && sameRecord((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], seenA, seenB))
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
  // Readable after all (including a valid save from another game sharing this store), so leave it untouched.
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

/** Serialize autosaves and combine requests made during a commit into one fresh snapshot.
 * Each caller waits for the last write. The snapshot must name the next revision, and
 * saved must advance the game's revision. A conflict stops the queue until a reload.
 * Use flush before leaving a screen to wait or retry a failed save without an idle write. */
export function createSaveQueue(options: {
  slot: Pick<Storage, 'commit'> | null | undefined
  snapshot(): Snapshot
  saved(snapshot: Snapshot): void
  conflict(): void
  error(error: unknown): void
}) {
  let active: Promise<boolean> | undefined
  let dirty = false, blocked = false
  async function drain() {
    try {
      while (dirty) {
        dirty = false
        const next = options.snapshot()
        if (await options.slot!.commit(next, next.revision - 1) !== 'ok') {
          blocked = true
          dirty = false
          options.conflict()
          return false
        }
        try {
          options.saved(next)
        } catch (error) {
          // Commit already succeeded; do not re-dirty with the old revision or the next retry will conflict.
          try { options.error(error) } catch { /* ignore notification throw */ }
          return false
        }
      }
      return true
    } catch (error) {
      dirty = true
      options.error(error)
      return false
    } finally {
      active = undefined
    }
  }
  function save() {
    if (!options.slot || blocked) return Promise.resolve(false)
    dirty = true
    // Publish the promise before invoking game code, including synchronous failures.
    return active ??= Promise.resolve().then(drain)
  }
  return {
    save,
    flush: () => !options.slot ? Promise.resolve(false) : active ?? (dirty ? save() : Promise.resolve(!blocked)),
    get writing() { return !!active },
    get dirty() { return dirty || !!active },
    get blocked() { return blocked },
  }
}

/** Restore a validated checkpoint only if the revision shown to the player is still current. Archives the displaced run.
 *  Pass `upgrade` to migrate an older-version checkpoint up to the current saveVersion before committing. */
export async function restoreCheckpoint(
  slot: Pick<SaveSlot, 'exportRaw' | 'recover'>,
  snapshot: Snapshot,
  revision: number,
  upgrade?: (older: Snapshot, targetVersion: number) => Snapshot,
): Promise<Commit> {
  const current = await slot.exportRaw()
  assertSnapshot(current, snapshot.gameId)
  if (current.revision !== revision) return 'conflict'
  const prepared = snapshot.saveVersion < current.saveVersion && upgrade ? upgrade(structuredClone(snapshot), current.saveVersion) : snapshot
  ensure(prepared.saveVersion >= current.saveVersion, 'Checkpoint saveVersion is older than current save')
  return slot.recover(current, { ...prepared, savedAt: Date.now(), revision: revision + 1 })
}

/** Load outcome for `createSaveSession`. Games own all dialogs, wording and recovery choices. */
export type SaveSessionStatus = 'empty' | 'loaded' | 'repaired' | 'newer-version' | 'invalid' | 'foreign' | 'unavailable'

/** Options for `createSaveSession`. */
export type SaveSessionOptions = {
  gameId: string
  saveVersion: number
  slot?: string
  factory?: IDBFactory
  keep?: number
  every?: number
  database?: string
  /** Returns true when a snapshot's game-owned state is accepted by this build (may throw to refuse). */
  usable?: (snapshot: Snapshot) => boolean
  /** Optional migration upgrading an older checkpoint/save up to `targetVersion` before restore or validation. */
  upgrade?: (older: Snapshot, targetVersion: number) => Snapshot
  onSaved?: (snapshot: Snapshot) => void
  onConflict?: () => void
  onError?: (error: unknown) => void
}

/** Headless save lifecycle controller owning slot open/close, revision tracking, serialized writes,
 *  safe recovery states and checkpoint restoration, while leaving all UI and confirmation policy to the game. */
export async function createSaveSession(options: SaveSessionOptions) {
  const { gameId, saveVersion, slot: slotName = 'main', factory = indexedDB, keep = 0, every = 10, database, usable = () => true, upgrade } = options
  const canUse = (snap: Snapshot): boolean => {
    if (snap.gameId !== gameId || snap.saveVersion > saveVersion) return false
    try { return !!usable(snap) } catch { return false }
  }
  const prepareOlder = (snap: Snapshot): Snapshot | null => {
    if (snap.gameId !== gameId || snap.saveVersion > saveVersion) return null
    try {
      const next = snap.saveVersion < saveVersion && upgrade ? upgrade(structuredClone(snap), saveVersion) : snap
      if (next.saveVersion > saveVersion) return null
      return canUse(next) ? next : null
    } catch { return null }
  }

  let slot: SaveSlot | null = null
  let status: SaveSessionStatus = 'empty'
  let snapshot: Snapshot | null = null
  let revision = 0
  let refused: Snapshot | null = null
  let blocked = false
  /** An intact save of this game, upgraded when it is an older one. The stored one stays as it is until the next save. */
  const take = (stored: Snapshot) => {
    const ready = prepareOlder(stored)
    revision = stored.revision
    if (ready) { status = 'loaded'; snapshot = { ...ready, revision } } else { status = 'invalid'; refused = stored }
  }

  try {
    slot = await openSlot(gameId, slotName, factory, { keep, every, database })
    let raw: unknown
    try {
      const loaded = await slot.load()
      if (!loaded) {
        status = 'empty'
      } else if (loaded.saveVersion > saveVersion) {
        status = 'newer-version'
        refused = loaded
        revision = loaded.revision
        blocked = true
      } else take(loaded)
    } catch {
      raw = await slot.exportRaw()
      if (intact(raw)) {
        if (raw.gameId !== gameId) {
          status = 'foreign'
          blocked = true
        } else if (raw.saveVersion > saveVersion) {
          status = 'newer-version'
          refused = raw
          revision = raw.revision
          blocked = true
        } else take(raw) // One read failed, and the save itself is fine.
      } else {
        const repaired = await loadOrRepair(slot, s => prepareOlder(s) !== null)
        status = 'repaired'
        snapshot = repaired.snapshot && { ...prepareOlder(repaired.snapshot)!, revision: repaired.snapshot.revision }
        revision = repaired.snapshot?.revision ?? 0
      }
    }
  } catch {
    slot?.close()
    slot = null
    status = 'unavailable'
  }

  let active: Promise<boolean> | undefined
  let dirty = false
  let pendingBuilder: ((nextRevision: number) => Snapshot) | undefined

  async function drain() {
    try {
      while (dirty) {
        dirty = false
        const builder = pendingBuilder
        if (!builder || !slot) return false
        const next = builder(revision + 1)
        const outcome = await slot.commit(next, revision)
        if (outcome !== 'ok') {
          blocked = true
          dirty = false
          try { options.onConflict?.() } catch { /* ignore notification throw */ }
          return false
        }
        // Own the committed revision before calling optional UI notifications.
        revision = next.revision
        snapshot = next
        if (status === 'empty' || status === 'repaired') status = 'loaded'
        try { options.onSaved?.(next) } catch (err) { try { options.onError?.(err) } catch { /* ignore */ } }
      }
      return true
    } catch (error) {
      dirty = true
      try { options.onError?.(error) } catch { /* ignore */ }
      return false
    } finally {
      active = undefined
    }
  }

  const closed = () => !slot || blocked || status === 'invalid' || status === 'newer-version' || status === 'foreign'
  function save(buildSnapshot: (nextRevision: number) => Snapshot) {
    if (closed()) return Promise.resolve(false)
    pendingBuilder = buildSnapshot
    dirty = true
    return active ??= Promise.resolve().then(drain)
  }

  return {
    get slot() { return slot },
    get status() { return status },
    get snapshot() { return snapshot },
    get refused() { return refused },
    get revision() { return revision },
    get writing() { return !!active },
    get dirty() { return dirty || !!active },
    get blocked() { return blocked },
    save,
    flush: () => closed() ? active ?? Promise.resolve(false) : active ?? (dirty && pendingBuilder ? save(pendingBuilder) : Promise.resolve(true)),
    /** Lists earlier usable checkpoints and backups (newest first), upgraded when `upgrade` is supplied. */
    async checkpoints(): Promise<Snapshot[]> {
      if (!slot) return []
      const list = await slot.older()
      return list.map(prepareOlder).filter((s): s is Snapshot => s !== null)
    },
    /** Replaces an unreadable/refused save with a fresh one after explicit player confirmation, archiving the old record. */
    async startOver(fresh: { snapshot(nextRevision: number): Snapshot }): Promise<number> {
      ensure(slot, 'Storage unavailable')
      ensure(status !== 'newer-version', 'Newer save protected')
      ensure(status !== 'foreign', 'Foreign save protected')
      const nextRev = await startOver(slot, fresh, revision)
      revision = nextRev
      refused = null
      status = 'loaded'
      blocked = false
      snapshot = await slot.load()
      return nextRev
    },
    /** Restores a validated checkpoint if this session's revision is still current, archiving the displaced run. */
    async restore(candidate: Snapshot): Promise<Commit> {
      ensure(slot, 'Storage unavailable')
      ensure(status !== 'newer-version' && status !== 'foreign', 'Current save protected')
      if (dirty || active || blocked) return 'conflict'
      const outcome = await restoreCheckpoint(slot, candidate, revision, upgrade)
      if (outcome === 'ok') {
        revision++
        refused = null
        status = 'loaded'
        snapshot = await slot.load()
      } else {
        blocked = true
        try { options.onConflict?.() } catch { /* ignore */ }
      }
      return outcome
    },
    close() { slot?.close(); slot = null },
  }
}
