// Pacing is about order and gaps, which totals hide. A scripted player writes down what a person would live through,
// one moment after the other, and `auditPacing` names the stretches worth a look.

/** One moment of a playthrough. `seconds` is what it takes a person, never how long the script ran. */
export type Moment = {
  /** What the player does: walk, wait, talk, menu, fight, puzzle, or a word of your own. */
  kind: string
  seconds: number
  chapter?: string | number
  /** What the screen tells the player to do next. null means it says nothing. Left out, it is unknown here. */
  goal?: string | null
  /** True when the player got something they can use: a level, gear, a recipe, enough money for a choice. */
  gain?: boolean
  /** A foe, place, rule, tool or person met here. Only the first time counts. */
  fresh?: string | null
  /** The name of the fight or puzzle that was lost here. */
  lost?: string | null
  /** How close it was, from 0 (safe) to 1 (nearly lost). */
  tense?: number
  /** Your own name for the spot, such as a room or a fight. Findings repeat the first and last one. */
  note?: string | null
}
/** The longest stretch that is still fine, in seconds, unless it says otherwise. */
export type PacingLimits = {
  /** Before the player first does something other than read, walk or wait. */ start: number
  /** Walking and waiting without a break. */ walk: number
  /** Reading without a break. */ talk: number
  /** Without a goal on the screen. */ goal: number
  /** Without a gain. */ gain: number
  /** Without anything new. */ fresh: number
  /** One kind of play in a row with nothing new in it. */ same: number
  /** Tension of 0.7 or more without a rest. */ strain: number
  /** A chapter this many times longer or shorter than the median one. */ chapter: number
  /** Losses in a row at one place. */ losses: number
}
/** Starting points. Set your own from what people do in your game. */
export const PACING: PacingLimits = { start: 90, walk: 60, talk: 60, goal: 60, gain: 600, fresh: 900, same: 480, strain: 300, chapter: 2, losses: 3 }

export type PacingIssue = { type: 'slow-start' | 'long-walk' | 'long-talk' | 'no-goal' | 'no-gain' | 'nothing-new' | 'same-thing' | 'no-rest' | 'long-chapter' | 'short-chapter' | 'wall' | 'early-peak'
  /** Seconds into the playthrough. */ from: number; to: number; chapter: string; detail: string
  /** The first and last moment, as places in your list, and their notes. */ first: number; last: number; notes: string[] }

const PASSIVE = ['walk', 'wait', 'talk', 'menu'], TENSE = 0.7
/** Names the stretches of a playthrough that drag, crowd or lose the player. `unchecked` lists what the moments do not record. */
export function auditPacing(moments: readonly Moment[], limits: Partial<PacingLimits> = {}) {
  const max = { ...PACING, ...limits }
  for (const [k, v] of Object.entries(max)) if (!(k in PACING) || !Number.isFinite(v) || v <= 0) throw Error('Invalid pacing limit: ' + k)
  if (!Array.isArray(moments) || !moments.length) throw Error('No moments. Pass a list, or { moments, limits }')
  moments.forEach((m, i) => {
    const text = (v: unknown) => v === undefined || v === null || typeof v === 'string'
    if (!m || typeof m.kind !== 'string' || !m.kind || !Number.isFinite(m.seconds) || m.seconds < 0 ||
      !text(m.goal) || !text(m.fresh) || !text(m.lost) || !text(m.note) || !(text(m.chapter) || typeof m.chapter === 'number') ||
      (m.tense !== undefined && !(m.tense >= 0 && m.tense <= 1))) throw Error('Invalid moment ' + i)
  })
  const met = new Set<string>()
  let clock = 0
  const all = moments.map((m, at) => {
    const from = clock, fresh = m.fresh ?? undefined, first = fresh !== undefined && !met.has(fresh)
    if (fresh !== undefined) met.add(fresh)
    return { ...m, at, lost: m.lost ?? undefined, chapter: String(m.chapter ?? ''), first, from, to: clock += m.seconds }
  })
  const issues: PacingIssue[] = [], longest: Record<string, number> = {}
  const add = (type: PacingIssue['type'], a: Row, b: Row, detail: string) => {
    issues.push({ type, from: a.from, to: b.to, chapter: a.chapter, detail, first: a.at, last: b.at, notes: [...new Set([a.note, b.note].filter(n => typeof n === 'string'))] })
  }
  type Row = typeof all[number]
  // The longest run of moments that belong together. `skip` neither starts, ends nor breaks one.
  // A moment that ends a dry spell still took its own time.
  const runs = (key: string, type: PacingIssue['type'], limit: number, inside: (m: Row, before?: Row) => boolean, detail: (rows: Row[]) => string, closes = false, skip: (m: Row) => boolean = () => false) => {
    let rows: Row[] = []
    const close = () => {
      if (!rows.length) return
      const length = rows[rows.length - 1].to - rows[0].from
      longest[key] = Math.max(longest[key] ?? 0, length)
      if (length > limit) add(type, rows[0], rows[rows.length - 1], detail(rows))
      rows = []
    }
    for (const m of all) {
      if (skip(m)) continue
      const belongs = inside(m, rows[rows.length - 1])
      if (!belongs && closes) rows.push(m)
      if (!belongs) close()
      if (belongs || (!closes && inside(m))) rows.push(m)
    }
    close()
  }
  const has = (test: (m: Row) => boolean) => all.some(test), unchecked: string[] = []
  const mostly = (rows: Row[]) => { const sum: Record<string, number> = Object.create(null); for (const m of rows) sum[m.kind] = (sum[m.kind] ?? 0) + m.seconds; return Object.entries(sum).sort((a, b) => b[1] - a[1])[0][0] }

  const act = all.find(m => !PASSIVE.includes(m.kind))
  if (!act || act.from > max.start) add('slow-start', all[0], act ? all[act.at - 1] : all[all.length - 1], act ? `first ${act.kind}` : 'the player never acts')
  runs('walk', 'long-walk', max.walk, m => m.kind === 'walk' || m.kind === 'wait', rows => `nothing but walking or waiting`)
  runs('talk', 'long-talk', max.talk, m => m.kind === 'talk', rows => `${rows.length} × text in a row`)
  runs('same', 'same-thing', max.same, (m, before) => !PASSIVE.includes(m.kind) && !m.first && (!before || before.kind === m.kind), rows => `${rows.length} × ${rows[0].kind}, nothing new in them`, false,
    // A few steps or a tap between two fights is no change. A gain, something new or a longer break is.
    m => PASSIVE.includes(m.kind) && !m.first && !m.gain && m.seconds <= 30)
  if (has(m => m.goal !== undefined)) runs('goal', 'no-goal', max.goal, m => m.goal === null, () => 'the screen names no goal', false, m => m.goal === undefined)
  else unchecked.push('goal')
  if (has(m => m.gain !== undefined)) runs('gain', 'no-gain', max.gain, m => !m.gain, rows => `mostly ${mostly(rows)}`, true)
  else unchecked.push('gain')
  if (met.size) runs('fresh', 'nothing-new', max.fresh, m => !m.first, rows => `mostly ${mostly(rows)}`, true)
  else unchecked.push('fresh')
  if (has(m => m.tense !== undefined)) {
    // Walking between two hard fights is no rest, a talk or a menu is.
    runs('strain', 'no-rest', max.strain, m => (m.tense ?? 0) >= TENSE, rows => `${rows.length} × ${rows[0].kind}, all close, without a rest`, false, m => m.kind === 'walk' && !m.tense)
    const peak = all.reduce((a, b) => (b.tense ?? 0) >= (a.tense ?? 0) ? b : a)
    // A later fight that is nearly as close will do.
    const late = Math.max(0, ...all.filter(m => m.to >= clock * 0.75).map(m => m.tense ?? 0))
    if (late < peak.tense! - 0.15) add('early-peak', peak, peak, `the closest ${peak.kind} comes at ${Math.round(peak.to / clock * 100)}%`)
  } else unchecked.push('tense')
  let streak: Row[] = []
  const wall = () => { if (streak.length > max.losses) add('wall', streak[0], streak[streak.length - 1], `${streak.length} losses in a row at ${streak[0].lost}`); streak = [] }
  for (const m of all) if (m.lost !== undefined) { if (streak.length && streak[0].lost !== m.lost) wall(); streak.push(m) } else if (!PASSIVE.includes(m.kind)) wall()
  wall()

  const byName = new Map<string, typeof chapters[number]>(), chapters: { name: string; first: Row; last: Row; seconds: number; kinds: Record<string, number>; gains: number; fresh: number; losses: number }[] = []
  for (const m of all) {
    let c = byName.get(m.chapter)
    if (!c) byName.set(m.chapter, c = { name: m.chapter, first: m, last: m, seconds: 0, kinds: Object.create(null), gains: 0, fresh: 0, losses: 0 }), chapters.push(c)
    c.last = m; c.seconds += m.seconds; c.kinds[m.kind] = (c.kinds[m.kind] ?? 0) + m.seconds
    c.gains += +!!m.gain; c.fresh += +m.first; c.losses += +(m.lost !== undefined)
  }
  if (chapters.length > 2) {
    const sorted = chapters.map(c => c.seconds).sort((a, b) => a - b), half = sorted.length >> 1, median = sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2
    if (median) for (const c of chapters) {
      const times = c.seconds / median
      if (times > max.chapter) add('long-chapter', c.first, c.last, `${times.toFixed(1)} times the median chapter`)
      // The first and last chapters are often short on purpose.
      else if (times < 1 / max.chapter && c !== chapters[0] && c !== chapters[chapters.length - 1]) add('short-chapter', c.first, c.last, `${times.toFixed(1)} times the median chapter`)
    }
  } else unchecked.push('chapter')
  issues.sort((a, b) => a.from - b.from)
  return { metricGate: issues.length === 0, seconds: clock, issues, unchecked, longest,
    chapters: chapters.map(({ first, last, ...c }) => ({ ...c, from: first.from, to: last.to })) }
}

/** The playthrough as text: one line per chapter with a letter per slice of time, then the issues. Capital letters are kinds. */
export function pacingChart(report: ReturnType<typeof auditPacing>, width = 60) {
  const at = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), most = Math.max(...report.chapters.map(c => c.seconds)), name = Math.max(...report.chapters.map(c => c.name.length), 4)
  const lines = report.chapters.map(c => {
    const bar = Object.entries(c.kinds).sort((a, b) => b[1] - a[1]).map(([kind, s]) => kind[0].toUpperCase().repeat(Math.round(s / most * width))).join('')
    return `${c.name.padEnd(name)} ${at(c.seconds).padStart(6)} ${bar.padEnd(width)} ${c.gains} gains, ${c.fresh} new, ${c.losses} losses`
  })
  const count: Record<string, number> = {}
  for (const i of report.issues) count[i.type] = (count[i.type] ?? 0) + 1
  const summary = Object.entries(count).sort((a, b) => b[1] - a[1]).map(([type, n]) => `${n} × ${type}`).join(', ')
  return [`${at(report.seconds)} in all. ${summary || 'No findings'}`, ...lines, ...report.issues.map(i => `${at(i.from)} to ${at(i.to)} ${i.type}${i.chapter && ' in ' + i.chapter}: ${i.detail}${i.notes.length ? ` (${i.notes.join(' to ')})` : ''}`), ...(report.unchecked.length ? ['not recorded: ' + report.unchecked.join(', ')] : [])].join('\n')
}
