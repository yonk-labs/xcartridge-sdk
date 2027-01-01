import { afterEach, expect, test, vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { updateButton, watchUpdates } from '../release/index.js'

// A service worker registration as a browser hands it out, in the state the test puts it in.
function browser(state: { waiting?: boolean; installing?: boolean }) {
  const worker = Object.assign(new EventTarget(), { state: 'installing', postMessage: vi.fn() })
  const registration = Object.assign(new EventTarget(), { waiting: state.waiting ? worker : null as unknown, installing: state.installing ? worker : null as unknown, update: async () => {} })
  vi.stubGlobal('navigator', { serviceWorker: Object.assign(new EventTarget(), { controller: {}, register: async () => registration }) })
  vi.stubGlobal('document', new EventTarget())
  const find = () => { registration.installing = worker; registration.dispatchEvent(new Event('updatefound')) }
  const install = () => { worker.state = 'installed'; registration.installing = null; registration.waiting = worker; worker.dispatchEvent(new Event('statechange')) }
  return { find, install, worker }
}
afterEach(() => { vi.unstubAllGlobals() })

test('a new version is offered once, whenever the browser found it', async () => {
  for (const [when, state] of Object.entries({ later: {}, 'before we listened': { installing: true }, 'on the last visit': { waiting: true } })) {
    const { find, install, worker } = browser(state), ready = vi.fn()
    await watchUpdates(ready)
    if (when !== 'on the last visit') {
      expect(ready, when).not.toHaveBeenCalled()
      find() // updatefound can also arrive after follow() saw the same worker.
      install()
    }
    expect(ready, when).toHaveBeenCalledTimes(1)
    ready.mock.calls[0][0]()
    expect(worker.postMessage, when).toHaveBeenCalledWith('xcartridge:update')
  }
})

test('an update stays pending if play resumes during the save', async () => {
  const { worker } = browser({ waiting: true })
  const { document } = new JSDOM('<footer></footer>').window
  vi.stubGlobal('document', document)
  vi.useFakeTimers()
  try {
    let paused = true, finish!: (value: boolean) => void
    const save = vi.fn(() => new Promise<boolean>(resolve => { finish = resolve }))
    const host = document.querySelector('footer')!
    await updateButton({ host, when: () => paused, save })
    const button = host.querySelector('button')!
    button.click()
    button.click()
    paused = false
    finish(true)
    await Promise.resolve()
    expect(save).toHaveBeenCalledTimes(1)
    expect(worker.postMessage).not.toHaveBeenCalled()
    expect(button.disabled).toBe(false)
    paused = true
    button.click()
    finish(true)
    await Promise.resolve()
    expect(worker.postMessage).toHaveBeenCalledTimes(1)
  } finally { vi.useRealTimers() }
})
