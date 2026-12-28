export * from '../../packages/loot/src/loot.js'

// Advance pity only after a successful, eligible recovery. Track uniques
// independently of the bag, so selling one doesn't unlock it again.
export type History = { misses:number; unique:string[] }
/** Draws one item with a rare-item pity counter and returns it with the new history, or null when the pool is exhausted. */
export function recover<T extends {id:string;rare:boolean;unique?:boolean}>(s:History,pool:readonly T[],interval:number,draw:number) {
  if (!Number.isSafeInteger(interval) || interval<1 || !Number.isSafeInteger(s.misses) || s.misses<0 ||
      !(draw>=0 && draw<1)) throw Error('Invalid recovery')
  const available=pool.filter(item=>!item.unique || !s.unique.includes(item.id))
  const rare=available.filter(item=>item.rare)
  const forced=s.misses>=interval-1
  const choices=forced && rare.length ? rare : available
  if (!choices.length) return null
  const item=choices[Math.floor(draw*choices.length)]
  return {item,state:{misses:item.rare ? 0 : Math.min(interval,s.misses+1),
    unique:item.unique ? [...s.unique,item.id] : [...s.unique]}}
}
