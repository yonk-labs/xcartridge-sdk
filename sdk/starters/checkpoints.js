// Used on the title screen. Keep the displayed revision fixed while the player decides.
import { storage } from './sdk.js'

export async function checkpoints({ slot, saves, revision, describe, usable }) {
  if (!slot || document.querySelector('dialog[open]')) return
  const panel = document.createElement('dialog')
  panel.id = 'checkpoints'
  panel.setAttribute('aria-label', 'Earlier saves')
  panel.style.cssText = 'width:min(92vw,30rem);max-height:86dvh;overflow:auto;padding:18px;background:#132335;color:#eff6ff;border:1px solid #628397;border-radius:16px'
  const add = (tag, text) => {
    const el = document.createElement(tag)
    el.textContent = text
    panel.append(el)
    return el
  }
  const button = (text, action) => {
    const el = add('button', text)
    el.type = 'button'
    el.style.cssText = 'width:100%;min-height:46px;margin-top:8px;white-space:normal'
    el.onclick = action
    return el
  }
  let writing = false
  panel.oncancel = e => { if (writing) e.preventDefault() }
  panel.onclose = () => panel.remove()
  const close = () => button('Cancel', () => panel.close())
  document.body.append(panel)
  add('h2', 'Earlier saves')
  const status = add('p', 'Checking saves…')
  status.setAttribute('role', 'status')
  close()
  panel.showModal()
  try {
    if (saves.dirty || saves.blocked) {
      status.textContent = 'Your current progress is not saved. Finish saving or reload before restoring.'
      return
    }
    const history = await slot.checkpoints()
    const archive = await slot.archived()
    const list = []
    for (const snap of [archive, ...history]) {
      try {
        if (!snap || !usable(snap)) continue
        const date = Number.isFinite(snap.savedAt) ? new Date(snap.savedAt).toLocaleString() : 'Date unavailable'
        const label = (snap === archive ? 'Archived · ' : '') + describe(snap.state) + ' · ' + date + ' · Save ' + snap.revision
        list.push({ snap, label })
      } catch { /* Ignore snapshots these rules cannot open. */ }
    }
    if (!panel.open) return
    status.textContent = list.length ? 'Choose a save to review.' : 'No earlier saves yet. Keep playing to create one.'
    for (const { snap, label } of list) button(label, () => {
      panel.replaceChildren()
      add('h2', 'Restore this save?')
      add('p', label)
      add('p', 'This replaces your progress since that point. Your current run becomes the archived save, replacing any previous archive.')
      panel.append(status)
      status.textContent = ''
      const cancel = close()
      cancel.focus()
      const restore = button('Restore save', async () => {
        if (writing) return
        writing = cancel.disabled = restore.disabled = true
        try {
          if (saves.dirty || saves.blocked || await storage.restoreCheckpoint(slot, snap, revision) !== 'ok') {
            status.textContent = 'The save changed. Reload before restoring.'
          } else return location.reload()
        } catch { status.textContent = 'Could not restore. Your current save is still in place.' }
        writing = cancel.disabled = restore.disabled = false
      })
    })
  } catch { status.textContent = 'Could not read earlier saves. Try again later.' }
}
