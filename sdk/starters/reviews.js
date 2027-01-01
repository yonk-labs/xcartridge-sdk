import { debug } from './sdk.js'

// Opt in on the title screen. Keep only the recorded game when exporting a player replay.
export function enableReviews(manifest, game, recorder, setRecorder) {
  const build = document.querySelector('meta[name=build]')?.content ?? manifest.version
  let session
  document.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-replays]')
    if (!trigger || document.querySelector('dialog[open]')) return
    const panel = document.createElement('dialog')
    panel.id = 'replays'
    panel.setAttribute('aria-label', 'Game replay')
    panel.style.cssText = 'width:min(94vw,30rem);max-height:90dvh;padding:18px;overflow:auto;border:1px solid #58738a;border-radius:16px;background:#102030;color:#f2fafc;font:16px/1.4 system-ui'
    document.body.append(panel)
    const add = (tag, text = '', parent = panel) => {
      const node = document.createElement(tag)
      node.textContent = text
      node.style.cssText = 'display:block;width:100%;margin:8px 0;min-height:0;overflow-wrap:anywhere'
      parent.append(node)
      return node
    }
    const button = (text, onclick, parent) => {
      const el = add('button', text, parent)
      el.type = 'button'
      el.style.minHeight = '44px'
      el.onclick = onclick
      return el
    }
    let runner, timeout, timer
    const stop = () => {
      runner?.terminate()
      clearTimeout(timeout)
      clearInterval(timer)
    }
    panel.onclose = () => { stop(); panel.remove() }
    add('h2', 'Game replay')
    button('Close', () => panel.close())
    const status = add('p')
    status.setAttribute('role', 'status')
    const timeline = add('div')
    function review(report) {
      stop()
      timeline.replaceChildren()
      status.textContent = 'Checking the recorded game…'
      const fail = message => { stop(); status.textContent = message }
      try {
        runner = new Worker('./review-worker.js', { type: 'module' })
        runner.onerror = () => fail('Replay could not start. Try again.')
        timeout = setTimeout(() => fail('Replay took too long.'), 60000)
        runner.onmessage = ({ data }) => {
          stop()
          if (data.error) return fail(data.error)
          const { frames, first, last, orders } = data
          status.textContent = 'Verified · Ticks ' + first + '–' + last + ' · ' + orders + ' commands'
          const now = add('b', '', timeline)
          const state = add('p', '', timeline)
          state.style.whiteSpace = 'pre-line'
          const slider = add('input', '', timeline)
          slider.type = 'range'
          slider.style.height = '44px'
          slider.setAttribute('aria-label', 'Replay timeline')
          slider.min = 0
          slider.max = frames.length - 1
          slider.value = slider.max
          const show = () => {
            const frame = frames[slider.valueAsNumber]
            now.textContent = 'Tick ' + frame.tick
            state.textContent = frame.state.join('\n')
          }
          const pause = () => { clearInterval(timer); timer = null; play.textContent = 'Play timeline' }
          const play = button('Play timeline', () => {
            if (timer) return pause()
            if (slider.value === slider.max) slider.value = 0
            show()
            play.textContent = 'Pause timeline'
            timer = setInterval(() => {
              slider.stepUp()
              show()
              if (slider.value === slider.max) pause()
            }, 450)
          }, timeline)
          slider.oninput = () => { pause(); show() }
          show()
        }
        runner.postMessage({ manifest, report, build })
      } catch { fail('Replay unavailable in this browser.') }
    }
    const log = recorder()
    const capture = log?.mode === 'debug' ? log.report() : null
    const latest = capture?.recordings.at(-1)
    if (latest?.end && latest.to > latest.start.tick) {
      const report = { ...capture, text: '', device: '', recordings: [latest] }
      review(report)
      button('Export replay', () => {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(new Blob([JSON.stringify(report)], { type: 'application/json' }))
        link.download = manifest.id + '-replay.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 10000)
      })
    } else status.textContent = log ? 'Play a game to review your moves.' : 'Recording is off. Turn it on before playing to review the result.'
    if (!log || session) {
      add('p', 'Recordings stay in this tab until you reload or stop. Exports include your starting save and moves.')
      button(session ? 'Stop and clear recording' : 'Record this session', () => {
        if (session) { session.dispose(); session = null }
        else {
          session = debug.createRecorder({ id: manifest.id, build, session: true })
          if (game()) session.attach(game())
        }
        setRecorder(session)
        panel.close()
      })
    }
    const file = add('input')
    file.type = 'file'
    file.accept = '.json,application/json'
    file.hidden = true
    file.style.display = 'none'
    file.onchange = async () => {
      const saved = file.files[0]
      if (!saved) return
      file.value = ''
      stop()
      timeline.replaceChildren()
      if (saved.size > 8 * 1024 * 1024) { status.textContent = 'Choose a file under 8 MB.'; return }
      try {
        const report = JSON.parse(await saved.text())
        if (panel.open) review(report)
      } catch { status.textContent = 'Choose a valid replay file.' }
    }
    button('Open replay file', () => file.click())
    panel.showModal()
    panel.style.display = 'block'
    panel.style.margin = 'auto'
  })
}
