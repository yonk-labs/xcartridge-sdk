export type Quote = { id:string; revision:number; cost:number; recurring:number }
export type Account<T> = { revision:number; cash:number; assets:T }
/** Returns the value if it is a safe integer, else throws. */
export function amount(value:number) {
  if (!Number.isSafeInteger(value)) throw Error('Expected safe integer minor units')
  return value
}
// Re-price at acceptance on a private draft. A failed second leg cannot
// leave a partial debit or asset assignment in the caller's portfolio.
export function commitQuote<T>(source:Account<T>, quote:Quote, price:(assets:T)=>Quote, apply:(assets:T)=>boolean) {
  if (!quote.id || quote.revision !== source.revision) return {ok:false as const,reason:'stale'}
  const actual = price(structuredClone(source.assets))
  if (quote.id !== actual.id || quote.cost !== actual.cost || quote.recurring !== actual.recurring || quote.revision !== actual.revision)
    return {ok:false as const,reason:'changed'}
  if (amount(quote.cost)<0 || amount(quote.recurring)<0) throw Error('Negative cost')
  if (amount(source.cash)<quote.cost) return {ok:false as const,reason:'funds'}
  const assets = structuredClone(source.assets)
  if (!apply(assets)) return {ok:false as const,reason:'blocked'}
  return {ok:true as const,account:{revision:amount(source.revision+1),cash:source.cash-quote.cost,assets}}
}
/** Returns units sold, revenue, unmet demand, idle capacity and new cash for one trading period. */
export function settlePeriod(cash:number, capacity:number, demand:number, price:number, expenses:number) {
  if ([capacity,demand,price,expenses].some(v=>amount(v)<0)) throw Error('Negative quantity or cost')
  const sold = Math.min(capacity,demand)
  const revenue = amount(sold*price)
  return {sold,revenue,expenses,unmet:demand-sold,idle:capacity-sold,cash:amount(amount(amount(cash)+revenue)-expenses)}
}
// One period's share of a longer amount, such as day 3 of a weekly rent. Shares
// differ by at most one unit and sum to the total exactly, whatever its sign.
// Bill only the days a lease was active and round-off never leaks cash.
export function accrue(total:number, periods:number, index:number) {
  if (!Number.isSafeInteger(periods) || periods<1 || !Number.isSafeInteger(index) || index<0 || index>=periods) throw Error('Invalid accrual period')
  amount(amount(total)*periods)
  const upTo = (n:number)=>Math.floor(total*n/periods)
  return upTo(index+1)-upTo(index)
}
