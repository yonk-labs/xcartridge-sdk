import { createAudioMix, effectiveBusGain, setBusGain, type BusName } from '../../packages/audio-mix/src/audio-mix.js'
export * from '../../packages/audio-mix/src/audio-mix.js'

// 50 ms of silence, long enough for an <audio> element to report that the speakers answered.
let silentWav: string | undefined
const silence = () => {
  if (silentWav) return silentWav
  const bytes = new Uint8Array(844).fill(128), view = new DataView(bytes.buffer)
  const text = (at: number, value: string) => { for (let i = 0; i < 4; i++) bytes[at + i] = value.charCodeAt(i) }
  text(0,'RIFF'); view.setUint32(4,836,true); text(8,'WAVE'); text(12,'fmt '); view.setUint32(16,16,true)
  view.setUint16(20,1,true); view.setUint16(22,1,true); view.setUint32(24,16000,true); view.setUint32(28,16000,true)
  view.setUint16(32,1,true); view.setUint16(34,8,true); text(36,'data'); view.setUint32(40,800,true)
  return silentWav = 'data:audio/wav;base64,' + btoa(String.fromCharCode(...bytes))
}
// Opening the speakers holds the whole page until the device answers, up to 10 seconds for Bluetooth or HDMI. So where the
// browser allows it the mixer opens on a silent output, which never waits, and moves over once an <audio> element, which
// never holds the page, has been heard. A slow or refused device is tried again until it answers.
// Source: https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/setSinkId
// A game inside another site's page may not switch outputs, and would stay silent for good. Only a browser that says it
// may gets the silent start. Source: https://developer.mozilla.org/en-US/docs/Web/API/FeaturePolicy/allowsFeature
const canMove = () => 'setSinkId' in AudioContext.prototype
  && (globalThis.document as { featurePolicy?: { allowsFeature(name: string): boolean } } | undefined)?.featurePolicy?.allowsFeature('speaker-selection') === true
type Movable = AudioContext & { setSinkId(id: string): Promise<void> }
const openMixer = () => canMove()
  ? new AudioContext({ sinkId: { type: 'none' } } as AudioContextOptions) : new AudioContext()
const toSpeakers = (context: Movable, stopped: () => boolean) => new Promise<void>(done => {
  const attempt = () => {
    if (stopped()) return done()
    const probe = new Audio(silence()), at = performance.now()
    const again = () => { setTimeout(attempt,2000) }
    let heard = false
    const move = () => { if (heard) return; heard = true; if (stopped()) done(); else if (performance.now() - at > 1500) again(); else context.setSinkId('').then(done,again) }
    probe.onended = probe.onpause = probe.onerror = move // a phone call can cut it short
    probe.play().catch(move)
  }
  attempt()
})

// Call unlock from a gesture. No AudioContext during module evaluation.
export function audioBus(maxVoices = 12) {
  if (!Number.isSafeInteger(maxVoices) || maxVoices < 1) throw Error('Invalid voice limit')
  const mix = createAudioMix()
  let context: AudioContext | undefined
  let suspended = false, disposed = false, speakers: Promise<void> | undefined, speakersReady = false
  const voices = new Map<AudioScheduledSourceNode,{ node: GainNode; bus: BusName; level: number }>()
  const streams = new Map<HTMLMediaElement,{ node: GainNode; source: AudioNode; bus: BusName; level: number }>()
  const mediaSources = new WeakMap<HTMLMediaElement, AudioNode>()
  const unlockers = new Set<AbortController>()
  const held = new Set<HTMLMediaElement>()
  const clips = new Map<string,AudioBuffer>()
  const loading = new Map<string,Promise<boolean>>()
  const checkLevel = (level: number) => { if (!(level >= 0 && level <= 1)) throw Error('Invalid level') }
  function drop(source: AudioScheduledSourceNode) {
    source.disconnect()
    voices.get(source)?.node.disconnect()
    voices.delete(source)
  }
  function play(source: AudioScheduledSourceNode, bus: BusName = 'sfx', level = 1) {
    checkLevel(level)
    if (disposed || suspended || !context || context.state !== 'running' || voices.size >= maxVoices) return false
    const node = context.createGain()
    node.gain.value = effectiveBusGain(mix,bus).gain * level
    source.connect(node).connect(context.destination)
    voices.set(source,{node,bus,level})
    source.addEventListener('ended', () => drop(source), { once: true })
    try { source.start() } catch (error) { drop(source); throw error }
    return true
  }
  return {
    // Synthesize or decode ahead of the tap that needs it. Run after unlock,
    // through render-canvas warmup when there are many. Repeats are free.
    prepare(name: string, render: (context: AudioContext) => AudioBuffer) {
      if (disposed || !context) return false
      if (!clips.has(name)) clips.set(name,render(context))
      return true
    },
    /** Fetches and decodes a sound file, trying each address in turn: `['hit.ogg', 'hit.mp3']`, because older iPhones
     * cannot play Ogg. False when none worked, and then a later call tries again. Concurrent loads for the same name share one request. Run after unlock. */
    async load(name: string, urls: string | readonly string[]) {
      if (clips.has(name)) return true
      const list = [urls].flat()
      const loadKey = name + '\0' + list.join('\0')
      const active = loading.get(loadKey)
      if (active) return active
      const job = (async () => {
        for (const url of list) {
          if (disposed || !context) return false
          if (clips.has(name)) return true
          try {
            const file = await fetch(url)
            if (!file.ok) continue
            const buffer = await context.decodeAudioData(await file.arrayBuffer())
            if (disposed) return false
            clips.set(name,buffer)
            return true
          } catch { /* offline or a format this browser cannot read */ }
        }
        return false
      })().finally(() => { if (loading.get(loadKey) === job) loading.delete(loadKey) })
      loading.set(loadKey, job)
      return job
    },
    // Never renders. A clip that is not ready stays silent instead of stalling input.
    clip(name: string, bus: BusName = 'sfx', level = 1) {
      const buffer = clips.get(name)
      if (!buffer || !context) return false
      const source = context.createBufferSource()
      source.buffer = buffer
      return play(source,bus,level)
    },
    /** Starts a prepared clip in a loop and returns a handle that stops it synchronously without an `onended` race, or null if not ready. */
    loop(name: string, bus: BusName = 'music', level = 1) {
      const buffer = clips.get(name)
      if (!buffer || !context) return null
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      if (!play(source, bus, level)) return null
      let active = true
      source.addEventListener('ended', () => { active = false }, { once: true })
      return {
        source,
        get playing() { return !disposed && active },
        stop() {
          if (!active) return
          active = false
          try { source.stop() } catch { /* already stopped */ }
          drop(source)
        },
      }
    },
    /** Starts sound. Call it from every tap and key: the first opens the mixer, later ones wake it after an interruption.
     * Never holds the page while a slow device wakes. */
    async unlock() {
      if (disposed) throw Error('Audio disposed')
      context ??= openMixer()
      if (canMove()) speakers ??= toSpeakers(context as Movable,() => disposed).then(() => { speakersReady = true })
      else speakersReady = true
      if (!suspended && context.state !== 'running') await context.resume()
      // Long enough for a ready device, so the sound of the first tap is heard. A slow one joins in later.
      if (speakers && !speakersReady) {
        let timer: ReturnType<typeof setTimeout> | undefined
        try {
          await Promise.race([
            speakers.then(() => { if (!suspended && !disposed) return context?.resume() }),
            new Promise<void>(ok => { timer = setTimeout(ok, 500) }),
          ])
        } finally { clearTimeout(timer) }
      }
      return context
    },
    /** Binds capture-phase `pointerup` and `keydown` listeners that unlock and recover sound after OS interruptions. Returns a dispose function. */
    bindUnlock(onReady?: (context: AudioContext) => void, target: EventTarget = globalThis) {
      const abort = new AbortController()
      unlockers.add(abort)
      let notified = false
      const wake = () => {
        if (disposed || abort.signal.aborted) return
        if (context?.state === 'running' && speakersReady) {
          if (!notified) { notified = true; onReady?.(context) }
          return
        }
        void this.unlock().then(ctx => {
          if (disposed || abort.signal.aborted || notified) return
          notified = true
          onReady?.(ctx)
        }).catch(() => {})
      }
      for (const kind of ['pointerup', 'keydown']) target.addEventListener(kind, wake, { capture: true, signal: abort.signal })
      return () => { unlockers.delete(abort); abort.abort() }
    },
    gain(bus: BusName, value: number) {
      if (!Number.isFinite(value) || value < 0 || value > 1) throw Error('Invalid volume')
      setBusGain(mix,bus,value)
      for (const v of voices.values()) {
        v.node.gain.cancelScheduledValues(0)
        v.node.gain.value = effectiveBusGain(mix,v.bus).gain * v.level
      }
      for (const v of streams.values()) {
        v.node.gain.cancelScheduledValues(0)
        v.node.gain.value = effectiveBusGain(mix,v.bus).gain * v.level
      }
    },
    // Moves one playing sound to a new level: music under speech, or one track into another.
    fade(source: AudioScheduledSourceNode | HTMLMediaElement, level: number, seconds = 0.25) {
      checkLevel(level)
      if (!Number.isFinite(seconds) || seconds < 0) throw Error('Invalid fade')
      const voice = voices.get(source as AudioScheduledSourceNode) ?? streams.get(source as HTMLMediaElement)
      if (!voice || !context) return false
      voice.level = level
      const { gain } = voice.node, now = context.currentTime, from = gain.value
      gain.cancelScheduledValues(now)
      gain.setValueAtTime(from,now)
      gain.linearRampToValueAtTime(effectiveBusGain(mix,voice.bus).gain * level,now + seconds)
      return true
    },
    play,
    /** Puts a streamed `<audio>` track on a bus, so volume, fade and suspend reach it. iPhones ignore `element.volume`, so
     * without this a music slider does nothing there. The file has to come from the game's own address. You still call
     * `element.play()`. False before unlock. An element stays with its first bus for good: a new bus needs a new `<audio>`. */
    stream(element: HTMLMediaElement, bus: BusName = 'music', level = 1) {
      checkLevel(level)
      if (disposed || !context) return false
      let track = streams.get(element)
      if (!track) {
        const node = context.createGain()
        let source = mediaSources.get(element)
        if (!source) {
          source = context.createMediaElementSource(element)
          mediaSources.set(element, source)
        }
        source.connect(node).connect(context.destination)
        streams.set(element,track = { node, source, bus, level })
      }
      Object.assign(track,{ bus, level })
      track.node.gain.cancelScheduledValues(0)
      track.node.gain.value = effectiveBusGain(mix,bus).gain * level
      return true
    },
    /** Disconnects and removes a previously streamed `<audio>` element from this bus. */
    unstream(element: HTMLMediaElement) {
      const track = streams.get(element)
      if (!track) return false
      element.pause()
      track.source.disconnect()
      track.node.disconnect()
      streams.delete(element)
      held.delete(element)
      return true
    },
    get voices() { return voices.size },
    async suspend(value: boolean) {
      suspended = value
      if (value) { for (const element of streams.keys()) if (!element.paused) { held.add(element); element.pause() } }
      else { for (const element of held) if (!disposed) element.play().catch(() => { /* the next tap can start it */ }); held.clear() }
      if (context && !disposed) await (value ? context.suspend() : context.resume())
    },
    async dispose() {
      if (disposed) return
      disposed = true
      for (const abort of unlockers) abort.abort()
      unlockers.clear()
      clips.clear()
      loading.clear()
      for (const source of [...voices.keys()]) { try { source.stop() } catch { /* already stopped */ } drop(source) }
      for (const [element,track] of streams) { element.pause(); track.source.disconnect(); track.node.disconnect() }
      streams.clear(); held.clear()
      await context?.close()
    },
  }
}
