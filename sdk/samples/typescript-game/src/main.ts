// Wires the rules to the screen: runtime, saves, pause and input.
import type { Snapshot } from '@xcartridge/contracts'
import { createRuntime } from '@xcartridge/runtime'
import { loadOrRepair, openSlot, startOver, type SaveSlot } from '@xcartridge/storage'
import { mountScene } from '@xcartridge/ui'
import { manifest, night } from './rules.js'
import { draw, element } from './screen.js'

let slot: SaveSlot | null = null
let saved: Snapshot | null = null
let damaged = false
let revision = 0
let seed = 7
const create = (from?: Snapshot | null) => createRuntime(manifest, night, seed, from ?? undefined)
let game = create()
try {
  slot = await openSlot(manifest.id)
  ;({ snapshot: saved, damaged } = await loadOrRepair(slot))
  revision = saved?.revision ?? 0
  seed = saved?.seed ?? seed
  if (saved) try { game = create(saved) } catch (error) {
    if (!confirm('This save cannot be opened. Start again? The old one is kept.')) throw error
    revision = await startOver(slot, game, revision)
  }
} catch {
  slot = null // Private windows can refuse storage. The game still plays.
}

// Commits run one after another. 'conflict' means another tab saved first.
let queue = Promise.resolve()
function save() {
  let snapshot: Snapshot
  try { snapshot = game.snapshot(0) } catch { element('save').textContent = 'Could not save'; return }
  queue = queue.then(async () => {
    if (!slot) return
    const result = await slot.commit({ ...snapshot, revision: revision + 1 }, revision)
    if (result === 'ok') element('save').textContent = 'Saved · ' + ++revision
    else {
      slot = null
      element('save').textContent = 'Saved in another tab. Reload to continue there.'
    }
  }).catch(() => { element('save').textContent = 'Could not save' })
}

const redraw = () => draw(game.view(), !!game.paused)

function mount() {
  return mountScene(game, { pause: element('pause'), overlay: element('paused'), resume: element('resume') }, {
    renderFrame() {},
    release() {},
    suspend: redraw,
  }, { autoResume: true }) // No clock, so returning to the tab just continues.
}
let scene = mount()

function act(type: 'cast' | 'stow') {
  if (game.paused) return
  game.enqueue({ tick: game.tick + 1, seq: 0, type, args: null })
  if (!game.step()) return
  redraw()
  save()
}

element('cast').onclick = () => act('cast')
element('stow').onclick = () => act('stow')
element('again').onclick = () => {
  scene.dispose() // Also disposes the old runtime.
  game = createRuntime(manifest, night, ++seed)
  scene = mount()
  redraw()
  save()
}
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'KeyC') act('cast')
  if (e.code === 'KeyS') act('stow')
})
redraw()
if (damaged) element('save').textContent = 'Your save was damaged. Starting again.'
