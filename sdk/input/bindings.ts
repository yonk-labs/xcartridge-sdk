import { connectedPad } from './index.js'

/** One thing a player can do. The best choice of keys and pad buttons goes first. */
export type Action = { label: string; keys?: readonly string[]; pad?: readonly number[]; /** The stick of a pad that does this. It cannot be changed. */ stick?: 'Left' | 'Right' }
const a = (label: string, keys: string, pad: readonly number[] = [], stick?: 'Left' | 'Right'): Action => ({ label, keys: keys ? keys.split(' ') : [], pad, stick })

/** The same thing is on the same button in every game. Keys go by their place on the keyboard (`KeyboardEvent.code`), and mouse buttons
 *  count as keys: `Mouse0` is the left one, `Mouse2` the right one, and the wheel is `WheelUp` and `WheelDown`. */
export const STANDARD = {
  up: a('Up', 'KeyW ArrowUp', [], 'Left'), down: a('Down', 'KeyS ArrowDown', [], 'Left'), left: a('Left', 'KeyA ArrowLeft', [], 'Left'), right: a('Right', 'KeyD ArrowRight', [], 'Left'),
  turnLeft: a('Turn left', 'ArrowLeft', [], 'Right'), turnRight: a('Turn right', 'ArrowRight', [], 'Right'), lookUp: a('Look up', 'PageUp', [], 'Right'), lookDown: a('Look down', 'PageDown', [], 'Right'),
  rotateLeft: a('Turn the view left', 'KeyZ BracketLeft', [], 'Right'), rotateRight: a('Turn the view right', 'KeyC BracketRight', [], 'Right'),
  nearer: a('Closer', 'Equal NumpadAdd'), further: a('Further away', 'Minus NumpadSubtract'), centre: a('Find me', 'KeyV Home'),
  use: a('Open, talk, pick up', 'KeyE Enter NumpadEnter', [0, 2]),
  jump: a('Jump', 'Space KeyW ArrowUp', [0]), dodge: a('Dodge', 'Space', [1]), run: a('Run', 'ShiftLeft ShiftRight', [10]), crouch: a('Crouch', 'KeyC', [13]), prone: a('Lie down', 'KeyZ', [14]), melee: a('Kick', 'KeyX KeyV', [11]),
  fire: a('Fire', 'Mouse0 KeyF', [7]), reload: a('Reload', 'KeyR', [2]), heal: a('Heal', 'KeyH', [12]),
  next: a('Next weapon', 'KeyQ WheelDown', [5]), previous: a('Last weapon', 'WheelUp', [4]),
  punch: a('Punch', 'KeyJ KeyZ', [2]), kick: a('Kick', 'KeyK KeyX', [3]), grab: a('Grab', 'KeyL KeyC', [1]), special: a('Special', 'KeyI KeyV', [5, 7]),
  map: a('Map', 'KeyM Tab', [8, 3]), bag: a('Bag', 'KeyB KeyI', [3]), journal: a('Journal', 'KeyJ', [8]), skills: a('Skills', 'KeyK', [6]), goal: a('Go to the goal', 'KeyG', [4]),
  endTurn: a('End the turn', 'KeyT', [2]), undo: a('Undo', 'KeyU Backspace'), cancel: a('Cancel', 'KeyX', [1]), nextUnit: a('Next one', 'Tab KeyN', [5]), lastUnit: a('One before', '', [4]),
  time: a('Start or hold time', 'Space', [2]), faster: a('Faster', 'KeyF', [5]),
  pause: a('Pause', 'Escape KeyP', [9]),
} satisfies Record<string, Action>
export type StandardAction = keyof typeof STANDARD

export type ControlOptions = {
  /** How fast looking around is: 1 is normal, from 0.4 to 2.5. */
  speed: number
  invert: boolean
  /** The stick under the right thumb, and the buttons under the left. */
  lefty: boolean
  /** How large touch buttons are: 1 is normal, from 0.8 to 1.6. */
  size: number
}
/** What the player is using. A game can hand over what `shooterControls` says. */
export type Shown = 'keys' | 'pad' | 'touch' | 'mouse' | 'drag'
export type BindingsOptions = {
  /** Where the player's changes are kept, such as the id of the game. Games with the same id share them. */
  id: string
  /** The standard actions this game has. */
  actions: readonly StandardAction[]
  /** Actions of its own, which come after the standard ones. */
  more?: Readonly<Record<string, Action>>
  /** This game's words for them, such as `{ heal: 'Drink a tonic' }`. */
  labels?: Readonly<Record<string, string>>
  /** Where changes are kept. `localStorage` unless you say so. */
  store?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
}

const PLAIN: ControlOptions = { speed: 1, invert: false, lefty: false, size: 1 }
const KEY = /^(Key[A-Z]|Digit\d|F\d{1,2}|Arrow(Up|Down|Left|Right)|Numpad\w+|Mouse[0-4]|Wheel(Up|Down)|(Shift|Control|Alt)(Left|Right)|Space|Enter|Tab|Backspace|Delete|Insert|Home|End|PageUp|PageDown|CapsLock|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Backquote|Backslash|Slash|Comma|Period|IntlBackslash|IntlRo|IntlYen)$/
/** Keys nobody can give away: Escape leaves, digits pick from a row, and the browser keeps F-keys and Control for itself. */
export const canBind = (code: string) => KEY.test(code) && !/^(Digit\d|F\d+|Control|Alt)/.test(code)
const NAMES: Record<string, string> = {
  Mouse0: 'Left mouse', Mouse1: 'Middle mouse', Mouse2: 'Right mouse', Mouse3: 'Mouse back', Mouse4: 'Mouse forward', WheelUp: 'Wheel up', WheelDown: 'Wheel down', Escape: 'Esc',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', PageUp: 'Page Up', PageDown: 'Page Down', NumpadEnter: 'Num Enter', NumpadAdd: 'Num +', NumpadSubtract: 'Num -',
  Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Backquote: '`', Backslash: '\\', Slash: '/', Comma: ',', Period: '.',
}
const STICKS = ['LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'Left stick', 'Right stick', 'Up', 'Down', 'Left', 'Right', 'Home']
/** The words on the buttons of a pad, which differ by maker. */
export function padNames(id = ''): string[] {
  if (/054c|dualshock|dualsense|playstation/i.test(id)) return ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', ...STICKS.slice(8)]
  if (/057e|nintendo|joy-con/i.test(id)) return ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '-', '+', ...STICKS.slice(6)]
  return ['A', 'B', 'X', 'Y', ...STICKS]
}

/** Which action each key, mouse button and pad button is. Hand `keys` and `pad` to `shooterControls` or `bindInput`, or ask `actionOf`
 *  in a `keydown`. Both stay the same objects when a player changes something, so whoever holds them is up to date. */
export function createBindings({ id, actions, more = {}, labels = {}, store }: BindingsOptions) {
  const list: Record<string, Action> = {}
  for (const name of actions) { if (!Object.hasOwn(STANDARD, name)) throw Error(`${name} is not a standard action. Put it in \`more\``); list[name] = STANDARD[name] }
  for (const [name, own] of Object.entries(more)) { if (Object.hasOwn(STANDARD, name)) throw Error(`${name} is a standard action already. List it in \`actions\``); list[name] = own }
  const names = Object.keys(list), keys: Record<string, string> = {}, pad: Record<number, string> = {}, options: ControlOptions = { ...PLAIN }, heard = new Set<() => void>()
  const box = store === undefined ? (() => { try { return localStorage } catch { return null } })() : store, spot = `${id}:controls`
  type Own = { keys: Record<string, string[]>; pad: Record<string, number[]>; options: Partial<ControlOptions> }
  let own: Own = { keys: {}, pad: {}, options: {} }, layout: { get(code: string): string | undefined } | null = null

  /** What a player chose comes first. Then everybody else gets their best choice, then their second. */
  function deal<T extends string | number>(into: Record<T, string>, chosen: Record<string, T[]>, wanted: (name: string) => readonly T[]) {
    for (const k of Object.keys(into)) delete into[k as T]
    const give = (k: T, name: string) => { if (!Object.hasOwn(into, k)) into[k] = name }
    // Whatever happens, there is a way out.
    if (into === keys && list.pause) give('Escape' as T, 'pause')
    for (const name of names) for (const k of chosen[name] ?? []) give(k, name)
    for (let i = 0, most = Math.max(0, ...names.map(n => wanted(n).length)); i < most; i++) for (const name of names) if (!chosen[name] && i < wanted(name).length) give(wanted(name)[i], name)
  }
  function refresh() { deal(keys, own.keys, n => list[n].keys ?? []); deal(pad, own.pad, n => list[n].pad ?? []); Object.assign(options, PLAIN, own.options) }
  const number = (v: unknown, low: number, high: number) => typeof v === 'number' && v >= low && v <= high ? v : undefined
  /** What is kept may be old, or not ours at all. Whatever makes no sense is left out, and what another game keeps there stays. */
  function read(): Own {
    let got: any = null
    try { got = JSON.parse(box?.getItem(spot) ?? 'null') } catch { /* Nobody can read it, so the standard is used. */ }
    const lists = <T>(o: any, ok: (v: unknown) => v is T) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter((e): e is [string, T[]] => Array.isArray(e[1]) && e[1].length < 9 && e[1].every(ok)))
    const o = got?.options ?? {}, speed = number(o.speed, 0.4, 2.5), size = number(o.size, 0.8, 1.6)
    return { keys: lists(got?.keys, (v): v is string => typeof v === 'string' && (canBind(v) || v === 'Escape')), pad: lists(got?.pad, (v): v is number => Number.isInteger(v) && Number(v) >= 0 && Number(v) < 17),
      options: { ...speed && { speed }, ...size && { size }, ...o.invert === true && { invert: true }, ...o.lefty === true && { lefty: true } } }
  }
  function changed() {
    refresh()
    try { if (Object.keys(own.keys).length + Object.keys(own.pad).length + Object.keys(own.options).length) box?.setItem(spot, JSON.stringify(own)); else box?.removeItem(spot) } catch { /* It still works until the page closes. */ }
    for (const go of heard) go()
  }
  // Validate that default bindings give every keyed action at least one key before merging persisted overrides,
  // so a user override saved on an older build cannot brick startup when a new action is added.
  refresh()
  for (const name of names) if (!Object.values(keys).includes(name) && list[name].keys?.length) throw Error(`${name} gets no key: ${list[name].keys!.map(k => `${k} is ${keys[k]}`).join(', ')}`)
  own = read(); refresh()

  const keysOf = (name: string) => Object.keys(keys).filter(k => keys[k] === name), padOf = (name: string) => Object.keys(pad).map(Number).filter(b => pad[b] === name)
  /** Best choice first, in the order of the player's list or the standard one. */
  const sorted = <T>(got: T[], order: readonly T[]) => got.sort((x, y) => (order.indexOf(x) + 1 || 99) - (order.indexOf(y) + 1 || 99))
  const label = (name: string) => labels[name] ?? list[name].label
  function nameOfKey(code: string) { const typed = /^(Key|Bracket|Semi|Quote|Back[qs]|Slash|Comma|Period|Minus|Equal|Intl)/.test(code) && layout?.get(code); return typed ? typed.toUpperCase() : NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ') }
  const nameOfPad = (b: number) => padNames(connectedPad()?.id)[b] ?? 'Button ' + b
  const buttons = {
    keys: (name: string) => sorted(keysOf(name), own.keys[name] ?? list[name].keys ?? []), pad: (name: string) => sorted(padOf(name), own.pad[name] ?? list[name].pad ?? []),
  }
  function button(name: string, device: Shown = 'keys'): string {
    if (!list[name]) throw Error(`This game has no action ${name}`)
    if (device === 'touch') return ''
    if (device === 'pad') { const b = buttons.pad(name)[0]; return b !== undefined ? nameOfPad(b) : list[name].stick ? list[name].stick + ' stick' : '' }
    // A mouse button is shown to a mouse the game holds, and else only when there is no key.
    const all = buttons.keys(name), k = device !== 'mouse' ? all.find(c => !/^(Mouse|Wheel)/.test(c)) ?? all[0] : all[0]
    return k === undefined ? '' : nameOfKey(k)
  }
  return {
    names, list: list as Readonly<Record<string, Action>>, keys: keys as Readonly<Record<string, string>>, pad: pad as Readonly<Record<number, string>>, options: options as Readonly<ControlOptions>, label,
    /** The keys or pad buttons of an action, best first. */
    keysOf: buttons.keys, padOf: buttons.pad, nameOfKey, nameOfPad,
    /** The button to show for an action on this device: `E`, `A`, or nothing for touch. */
    button,
    /** Fills `{use}` in a sentence with the button of that action, and `{walkSide}` and `{lookSide}` with the side of a touch screen. */
    text: (words: string, device: Shown = 'keys') => words.replace(/\{(\w+)\}/g, (_, name) => name === 'walkSide' ? options.lefty ? 'right' : 'left' : name === 'lookSide' ? options.lefty ? 'left' : 'right' : button(name, device) || label(name))
      // Four directions on one stick are said once.
      .replace(/\b(Left|Right) stick(?:(?:,| and)? \1 stick)*/g, (_, side) => `the ${side.toLowerCase()} stick`),
    /** The action of a key press, or null when it is none, or belongs to the browser, a text field or a button that has the focus. */
    actionOf(e: KeyboardEvent): string | null {
      if (e.ctrlKey || e.metaKey || e.altKey || !Object.hasOwn(keys, e.code)) return null
      const on = e.target instanceof Element ? e.target : null
      if (on?.closest('input:not([type=button]),textarea,select,[contenteditable=true]')) return null
      return /^(Space|Enter|NumpadEnter)$/.test(e.code) && on?.closest('button,a,summary') ? null : keys[e.code]
    },
    /** Gives an action a key or pad button, in place of `old` or as one more. Whoever had it loses it, and is returned. */
    set(name: string, kind: 'keys' | 'pad', to: string | number, old?: string | number): string | null {
      if (!list[name]) throw Error(`This game has no action ${name}`)
      if (kind === 'keys' ? !canBind(String(to)) : !(typeof to === 'number' && Number.isInteger(to) && to >= 0 && to < 17)) throw Error(`${to} cannot be changed`)
      const from: string | undefined = kind === 'keys' ? keys[to] : pad[to as number], mine = own[kind] as Record<string, (string | number)[]>, now = (n: string): (string | number)[] => [...buttons[kind](n)]
      const next = now(name), at = old === undefined ? -1 : next.indexOf(old)
      if (at >= 0) next[at] = to; else next.push(to)
      const deduped = [...new Set(next)]
      if (deduped.length >= 9) throw Error(`${name} cannot have more than 8 bindings`)
      if (from && from !== name) mine[from] = now(from).filter(k => k !== to)
      mine[name] = deduped
      changed()
      return from && from !== name ? from : null
    },
    /** Takes a key or pad button away. */
    unset(name: string, kind: 'keys' | 'pad', old: string | number) { if (!list[name]) throw Error(`This game has no action ${name}`); if (kind === 'keys' && old === 'Escape') return; (own[kind] as Record<string, (string | number)[]>)[name] = buttons[kind](name).filter(k => k !== old); changed() },
    /** Changes how looking around and touch buttons feel. */
    adjust(next: Partial<ControlOptions>) { const all = { ...options, ...next }; own.options = Object.fromEntries(Object.entries(all).filter(([k, v]) => v !== PLAIN[k as keyof ControlOptions])); changed() },
    /** Back to the standard. */
    reset() { own = { keys: {}, pad: {}, options: {} }; changed() },
    get changed() { return Object.keys(own.keys).length + Object.keys(own.pad).length + Object.keys(own.options).length > 0 },
    /** Calls `go` after every change, for hints on the screen. Returns a function that stops it. */
    onChange(go: () => void) { heard.add(go); return () => { heard.delete(go) } },
    /** Learns what is printed on this keyboard, where the browser tells: on a French one, KeyW says Z. */
    async learnKeyboard() { try { layout = await (navigator as any).keyboard.getLayoutMap(); for (const go of heard) go() } catch { /* The usual names stay. */ } },
  }
}
export type Bindings = ReturnType<typeof createBindings>
