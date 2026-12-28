// Store only reversible board state. Currency and completed claims stay outside the journal.
export type Journal<B> = { board:B; revision:number; history:B[] }
/** Applies a change to a copy of the board and returns the new journal, or null when the revision is stale or the change is refused. */
export function editBoard<B>(source: Journal<B>, expected: number, change:(draft:B)=>boolean, limit = 50): Journal<B> | null {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) throw Error('Invalid undo limit')
  if (source.revision !== expected) return null
  const draft = structuredClone(source.board)
  if (!change(draft)) return null
  return {board:draft,revision:expected+1,history:[...source.history,structuredClone(source.board)].slice(-limit)}
}
/** Returns the journal with the previous board restored, or null when there is no history. */
export function undoBoard<B>(source: Journal<B>): Journal<B> | null {
  if (!source.history.length) return null
  return {board:structuredClone(source.history.at(-1)!),revision:source.revision+1,history:source.history.slice(0,-1)}
}

// Breadth-first search with a hard expansion budget, intended for a replaceable worker.
export function nextHint<B,A>(start:B, options:{
  key:(board:B)=>string; won:(board:B)=>boolean; moves:(board:B)=>Iterable<A>
  apply:(board:B,move:A)=>B | null; budget:number
}) {
  if (!Number.isSafeInteger(options.budget) || options.budget < 1) throw Error('Invalid search budget')
  if (options.won(start)) return {kind:'complete' as const, expanded:0}
  const queue: {board:B; first?:A}[] = [{board:start}]
  const seen = new Set([options.key(start)])
  let expanded = 0
  for (let i=0;i<queue.length;i++) {
    const node = queue[i]
    for (const move of options.moves(node.board)) {
      if (expanded >= options.budget) return {kind:'unknown' as const,expanded}
      expanded++
      const board = options.apply(structuredClone(node.board),move)
      if (board === null) continue
      const first = i === 0 ? move : node.first!
      if (options.won(board)) return {kind:'hint' as const,move:first,expanded}
      const key = options.key(board)
      if (seen.has(key)) continue
      seen.add(key)
      queue.push({board,first})
    }
  }
  return {kind:'exhausted' as const,expanded}
}

type Rules<B,A> = {
  won:(board:B)=>boolean
  /** Return null for an illegal move. Seed any refill from the board itself. */
  apply:(board:B,move:A)=>B | null
}
/** Beam search for boards too large for `nextHint`. A solved route is a proof you can
 * store and replay. An unsolved one proves nothing: the board may still have a solution.
 * To hint without leaking refills, start from a board with a different refill seed. */
export function findRoute<B,A>(start:B, options:Rules<B,A> & {
  key:(board:B)=>string; moves:(board:B)=>Iterable<A>
  /** Higher is closer to winning. */ score:(board:B)=>number
  width:number; depth:number
}) {
  const {width,depth} = options
  if (![width,depth].every(n=>Number.isSafeInteger(n) && n > 0)) throw Error('Invalid search limits')
  type Node = {board:B; path:A[]; score:number}
  let expanded = 0
  let best: Node = {board:start,path:[],score:options.score(start)}
  if (options.won(start)) return {solved:true,path:best.path,expanded}
  let beam = [best]
  const seen = new Set([options.key(start)])
  for (let d=0;d<depth && beam.length;d++) {
    const next: Node[] = []
    for (const node of beam) for (const move of options.moves(node.board)) {
      const board = options.apply(structuredClone(node.board),move)
      if (board === null) continue
      expanded++
      const path = [...node.path,move]
      if (options.won(board)) return {solved:true,path,expanded}
      const key = options.key(board)
      if (seen.has(key)) continue
      seen.add(key)
      const score = options.score(board)
      if (!Number.isFinite(score)) throw Error('Invalid board score')
      next.push({board,path,score})
      if (score > best.score || !best.path.length) best = next.at(-1)!
    }
    beam = next.sort((x,y)=>y.score-x.score).slice(0,width)
  }
  return {solved:false,path:best.path,expanded}
}
/** Replay stored routes in the test suite. A rule change that breaks one fails there. */
export function routeWins<B,A>(start:B, path:readonly A[], rules:Rules<B,A>) {
  let board = structuredClone(start)
  for (const move of path) {
    const next = rules.apply(board,move)
    if (next === null) return false
    board = next
  }
  return rules.won(board)
}

/** Trace reciprocal links through two-port tiles. Ports are 0 north, 1 east,
 * 2 south, 3 west. The exit must point outside the board. */
export function traceRoute(tiles:readonly number[],width:number,ports:readonly (readonly number[])[],
  start:{cell:number;port:number},exit:{cell:number;port:number}) {
  const side=(n:number)=>Number.isInteger(n)&&n>=0&&n<4
  const cell=(i:number)=>Number.isInteger(i)&&i>=0&&i<tiles.length
  if(!Number.isSafeInteger(width)||width<1||tiles.length%width||!cell(start.cell)||!cell(exit.cell)||
    !side(start.port)||!side(exit.port))throw Error('Invalid route endpoints')
  const path=new Set<number>()
  let i=start.cell,incoming=start.port
  while(!path.has(i)){
    const pair=ports[tiles[i]]
    if(!pair||pair.length!==2||!pair.every(side)||pair[0]===pair[1])throw Error('Invalid tile ports')
    if(!pair.includes(incoming))return {path,won:false,stop:'blocked' as const}
    path.add(i)
    const out=pair[0]===incoming?pair[1]:pair[0]
    const next=i+[-width,1,width,-1][out]
    if(!cell(next)||(out===1&&i%width===width-1)||(out===3&&i%width===0))
      return {path,won:i===exit.cell&&out===exit.port,stop:'boundary' as const}
    i=next;incoming=(out+2)%4
  }
  return {path,won:false,stop:'cycle' as const}
}
