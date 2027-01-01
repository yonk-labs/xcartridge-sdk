// One physical record per stack or unique item. Layout coordinates are a view,
// never an ownership source. Authoritative prices and recipes live in the rules.
export type Place = 'bag' | 'vault'
export type Stack = { id:number; key:string; count:number; place:Place; slot?:string; rank:number; durability:number; parts:number[]; locked?:true }
export type Inventory = { revision:number; serial:number; cash:number; stock:Record<string,number>; items:Stack[] }
export type Bundle = Record<string,number>
export type Definition = {
  name:string; stack?:number; slots?:string[]; sockets?:string[]; part?:string
  buy?:number; sell?:number; salvage?:Bundle; upgrades?:number[]; durability?:number
  recipe?:Bundle; protected?:boolean
}
export type Rules = { capacity:number; catalog:Record<string,Definition>; vaultCapacity?:number }
export type Action =
  | { type:'grant'|'buy'|'craft'; key:string; count?:number }
  | { type:'consume'; key:string; count?:number; place?:Place|'any' }
  | { type:'store'|'withdraw'|'sell'|'salvage'|'unequip'|'upgrade'|'repair'|'lock'|'unlock'; id:number }
  | { type:'equip'; id:number; slot:string }
  | { type:'attach'|'detach'; id:number; part:number }
  | { type:'wear'; id:number; amount:number }

function valid(ok:unknown, reason:string):asserts ok { if (!ok) throw Error(reason) }
function integer(n:number,min=0) {
  valid(Number.isSafeInteger(n) && n>=min,'Invalid or overflowing quantity')
  return n
}
function definition(rules:Rules,key:string) {
  valid(typeof key === 'string' && Object.hasOwn(rules.catalog,key),'Unknown item')
  return rules.catalog[key]
}
function maxStack(d:Definition) {
  const limit = integer(d.stack ?? 1,1)
  valid(limit === 1 || !(d.slots || d.part || d.sockets || d.durability || d.upgrades),'Gear cannot stack')
  return limit
}
function capacity(rules:Rules,p:Place) { return integer(p==='bag' ? rules.capacity : rules.vaultCapacity ?? 1000) }
function mountedIds(s:Inventory) { return new Set(s.items.flatMap(i=>i.parts)) }
/** Returns the loose items in the bag or vault, leaving out equipped and attached ones. */
export function contents(s:Inventory, place:Place='bag') {
  const attached = mountedIds(s)
  return s.items.filter(i=>!i.slot && i.place===place && !attached.has(i.id))
}
/** Returns the total count of loose items with `key` in the bag, vault, or both (when `place` is omitted). */
export function countOf(s:Inventory, key:string, place?:Place):number {
  const attached = mountedIds(s)
  let total = 0
  for (const i of s.items) if (i.key===key && !i.slot && !attached.has(i.id) && (place===undefined || i.place===place)) total += i.count
  return total
}
/** Returns a new inventory with the given cash and stock and no items. */
export function emptyInventory(cash=0,stock:Bundle={}):Inventory {
  return {revision:0,serial:0,cash:integer(cash),stock:{...stock},items:[]}
}
/** Throws unless the inventory's ids, stacks, slots, attachments and capacity all obey the rules. */
export function validateInventory(rules:Rules,s:Inventory,checkCapacity=true) {
  integer(s.serial); integer(s.revision); integer(s.cash)
  valid(s.stock && typeof s.stock==='object' && !Array.isArray(s.stock) && Array.isArray(s.items),'Invalid inventory')
  for (const [k,n] of Object.entries(s.stock)) { definition(rules,k); integer(n) }
  const byId = new Map(s.items.map(i=>[i.id,i]))
  valid(byId.size===s.items.length,'Duplicate item')
  const slots = new Set<string>(), mounted = new Set<number>()
  for (const i of s.items) {
    const d = definition(rules,i.key)
    valid(integer(i.id,1)<=s.serial && integer(i.count,1)<=maxStack(d),'Invalid stack')
    valid(i.place==='bag'||i.place==='vault','Unknown container')
    valid(integer(i.rank)<= (d.upgrades?.length ?? 0) && integer(i.durability)<=integer(d.durability??0),'Invalid upgrade or durability')
    if (i.slot !== undefined) {
      valid(i.slot && i.place==='bag' && d.slots?.includes(i.slot) && !slots.has(i.slot),'Invalid or occupied slot')
      slots.add(i.slot)
    }
    valid(i.locked===undefined || i.locked===true,'Invalid lock')
    const sockets = new Set<string>()
    valid(Array.isArray(i.parts),'Missing attachment list')
    for (const id of i.parts) {
      const part = byId.get(id)
      valid(part && !part.slot && part.place===i.place && part.id!==i.id && !mounted.has(id) && !part.parts.length,'Invalid attachment')
      const kind = definition(rules,part.key).part
      valid(kind && d.sockets?.includes(kind) && !sockets.has(kind),'Incompatible attachment')
      sockets.add(kind); mounted.add(id)
    }
  }
  if (checkCapacity) for (const place of ['bag','vault'] as const) valid(contents(s,place).length<=capacity(rules,place),place+' full')
}

function applyAction(rules:Rules, s:Inventory, action:Action) {
  const find = (id:number) => {
    const item=s.items.find(i=>i.id===id)
    valid(item,'Missing item')
    return item
  }
  function pay(cost:number) { valid(s.cash>=integer(cost),'Insufficient funds'); s.cash-=cost }
  function stock(key:string) {
    valid(Object.hasOwn(s.stock,key),'Not traded')
    return s.stock[key]
  }
  function receive(key:string,count:number,overflow:boolean) {
    const d=definition(rules,key), limit=maxStack(d)
    integer(count,1)
    for (const place of ['bag','vault'] as const) {
      if (place==='vault' && !overflow) break
      const entries=contents(s,place)
      for (const i of entries) if (i.key===key && !i.locked) {
        const moved=Math.min(count,limit-i.count)
        i.count+=moved; count-=moved
        if (!count) return
      }
      const free=capacity(rules,place)-entries.length
      for (let n=0;n<free && count;n++) {
        valid(n<10000,'Excessive grant')
        const moved=Math.min(limit,count)
        s.items.push({id:++s.serial,key,count:moved,place,rank:0,durability:d.durability??0,parts:[]})
        count-=moved
      }
      if (!count) return
    }
    valid(!count,'No storage space')
  }
  function consume(i:Stack, count:number) {
    valid(i.count>=integer(count,1),'Missing quantity')
    i.count-=count
    if (!i.count) s.items=s.items.filter(x=>x.id!==i.id)
  }
  if ('key' in action) {
    const d=definition(rules,action.key)
    const count=integer(action.count??1,1)
    if (action.type==='consume') {
      const places: Place[] = action.place === 'any' ? ['bag', 'vault'] : [action.place ?? 'bag']
      valid(places.every(p => p==='bag' || p==='vault'),'Unknown container')
      let need=count
      for (const place of places) {
        for (const i of contents(s,place)) if (i.key===action.key && !i.locked && !i.parts.length) {
          const used=Math.min(need,i.count)
          consume(i,used); need-=used
          if (!need) break
        }
        if (!need) break
      }
      valid(!need,'Missing quantity')
      return
    }
    if (action.type==='buy') {
      valid(d.buy!==undefined && stock(action.key)>=count,'Out of stock')
      pay(integer(d.buy)*count)
      s.stock[action.key]-=count
    } else if (action.type==='craft') {
      valid(d.recipe && Object.keys(d.recipe).length,'No recipe')
      for (const [key,quantity] of Object.entries(d.recipe)) {
        let need=integer(integer(quantity,1)*count,1)
        // Upgraded and locked items are never ingredients. The player would lose them unasked.
        for (const i of contents(s)) if (i.key===key && !i.rank && !i.locked && !i.parts.length && !definition(rules,key).protected) {
          const used=Math.min(need,i.count)
          consume(i,used); need-=used
          if (!need) break
        }
        valid(!need,'Missing ingredient')
      }
    } else valid(action.type==='grant','Unknown action')
    receive(action.key,count,action.type==='grant')
  } else {
    const i=find(action.id), d=definition(rules,i.key)
    valid(!mountedIds(s).has(i.id),'Detach first')
    valid(i.place===(action.type==='withdraw'?'vault':'bag'),'Wrong container')
    switch(action.type) {
      case 'store': case 'withdraw': {
        valid(!i.slot,'Unequip first')
        i.place=action.type==='store'?'vault':'bag'
        for (const id of i.parts) find(id).place=i.place
        break
      }
      case 'equip': {
        valid(d.slots?.includes(action.slot) && (!d.durability || i.durability>0),'Incompatible or broken gear')
        const previous=s.items.find(x=>x.slot===action.slot)
        if (previous) delete previous.slot
        i.slot=action.slot
        break
      }
      case 'lock': i.locked=true; break
      case 'unlock': delete i.locked; break
      case 'unequip': valid(i.slot,'Not equipped'); delete i.slot; break
      case 'attach': {
        const part=find(action.part)
        valid(part.place==='bag' && !part.slot && !mountedIds(s).has(part.id),'Part unavailable')
        i.parts.push(part.id)
        break
      }
      case 'detach':
        valid(i.parts.includes(action.part),'Not attached')
        i.parts=i.parts.filter(id=>id!==action.part)
        break
      case 'upgrade': {
        const cost=d.upgrades?.[i.rank]
        valid(cost!==undefined,'Maximum rank')
        pay(cost); i.rank++
        break
      }
      case 'wear':
        valid(d.durability,'Not durable')
        i.durability=Math.max(0,i.durability-integer(action.amount,1))
        // Broken gear keeps its slot so a full bag cannot cancel wear.
        break
      case 'repair':
        valid(d.durability && i.durability<d.durability,'No repair needed')
        pay(d.durability-i.durability); i.durability=d.durability
        break
      case 'sell':
        valid(!i.locked,'Unlock first')
        valid(!d.protected && !i.slot && !i.parts.length && d.sell!==undefined,'Cannot sell')
        s.cash=integer(s.cash+integer(d.sell))
        s.stock[i.key]=integer(stock(i.key)+1)
        consume(i,1)
        break
      case 'salvage':
        valid(!i.locked,'Unlock first')
        valid(!d.protected && d.salvage && Object.keys(d.salvage).length,'Cannot salvage')
        consume(i,1)
        // Removing the parent releases its named parts exactly once.
        for (const [key,n] of Object.entries(d.salvage)) receive(key,n,true)
        break
      default: throw Error('Unknown action')
    }
  }
}

// Preview and commit share a detached transaction. Only trusted reward code
// should issue grant. A stale merchant click must supply its displayed revision.
export function transact(rules:Rules, source:Inventory, action:Action, expected=source.revision):
  {ok:true; state:Inventory} | {ok:false; reason:string; state:Inventory} {
  try {
    validateInventory(rules,source)
    valid(expected===source.revision,'Stale inventory')
    const s = structuredClone(source)
    applyAction(rules, s, action)
    s.revision++
    validateInventory(rules,s)
    return {ok:true,state:s}
  } catch(error) {
    return {ok:false,state:source,reason:error instanceof Error ? error.message : 'Invalid transaction'}
  }
}

export type Footprint = {id:number; w:number; h:number}
// Invalid and conflicting saved anchors fall back to first fit. Missing cells
// never create items. Callers can decline a move if any other item relocated.
export function packGrid(items:Footprint[], columns:number, saved:Record<number,number>={}) {
  valid(integer(columns,1)<=256,'Invalid columns')
  const used=new Set<number>(), positions:Record<number,number>={}
  let rows=0
  function place(i:Footprint,at:number) {
    if (!Number.isSafeInteger(at) || at<0 || at%columns+i.w>columns) return false
    const cells=[]
    for (let y=0;y<i.h;y++) for (let x=0;x<i.w;x++) {
      const cell=at+y*columns+x
      if (used.has(cell)) return false
      cells.push(cell)
    }
    cells.forEach(cell=>used.add(cell))
    positions[i.id]=at
    rows=Math.max(rows,Math.floor(at/columns)+i.h)
    return true
  }
  valid(new Set(items.map(i=>i.id)).size===items.length,'Duplicate item')
  for (const item of items) {
    integer(item.id,1)
    valid(integer(item.w,1)<=columns && integer(item.h,1)<=256,'Invalid footprint')
    if (saved[item.id]<columns*256) place(item,saved[item.id])
  }
  for (const i of items) if (!Object.hasOwn(positions,i.id)) {
    let at=0
    while (!place(i,at)) at++
  }
  return {positions,rows}
}

// Reorder a view without changing ownership, serials or the save revision.
export function sortedContents(rules:Rules,s:Inventory,place:Place='bag',by:'name'|'rank'|'count'='name') {
  return contents(s,place).sort((a,b)=>{
    const diff=by==='name' ? 0 : b[by]-a[by]
    const x=definition(rules,a.key).name, y=definition(rules,b.key).name
    return diff || (x<y ? -1 : x>y ? 1 : a.id-b.id)
  })
}

// Stage dismantling, crafting and equipment changes together. Never expose a
// partially applied inventory if a later step fails. Each step is checked for
// legality immediately while aggregate bag/vault capacity is checked once at the
// end so full-bag swaps (e.g. unequip+store, withdraw+equip) succeed cleanly.
export function transactBatch(rules:Rules,source:Inventory,steps:Action[],expected=source.revision):
  {ok:true; state:Inventory} | {ok:false; reason:string; state:Inventory} {
  if(expected!==source.revision||!steps.length)return {ok:false,state:source,reason:'Empty or stale batch'}
  try {
    validateInventory(rules,source)
    const state=structuredClone(source)
    for(const action of steps){
      applyAction(rules,state,action)
      validateInventory(rules,state,false)
    }
    state.revision++
    validateInventory(rules,state,true)
    return {ok:true,state}
  } catch(error) {
    return {ok:false,state:source,reason:error instanceof Error ? error.message : 'Invalid transaction'}
  }
}

// Resolve a design against today's owned items. A partial design touches only
// its named slots. Validate capacity after the whole swap so a full bag can
// exchange fitted gear without temporary space.
export function fitLoadout(rules: Rules, source: Inventory,
  design: Readonly<Record<string, string | null>>, expected=source.revision):
  {ok:true; state:Inventory} | {ok:false; reason:string; state:Inventory} {
  try {
    validateInventory(rules,source)
    valid(expected===source.revision,'Stale inventory')
    valid(design && typeof design==='object' && !Array.isArray(design),'Invalid loadout')
    const entries=Object.entries(design)
    valid(entries.length,'Empty loadout')
    const state=structuredClone(source), mounted=mountedIds(state)
    const slots=new Set(entries.map(([slot])=>slot))
    const pool=state.items.filter(item=>item.place==='bag' && !mounted.has(item.id) &&
      (!item.slot || slots.has(item.slot)))
    const pending=new Map<string,string>()
    for (const [slot,key] of entries) {
      if (key===null) {
        valid(Object.values(rules.catalog).some(d=>d.slots?.includes(slot)),'Unknown slot')
        continue
      }
      const d=definition(rules,key)
      valid(d.slots?.includes(slot),'Incompatible gear')
      pending.set(slot,key)
    }
    // Reserve matching items first, including their upgrades and attachments.
    for (const item of pool) if (item.slot) {
      if (pending.get(item.slot)===item.key && (!definition(rules,item.key).durability || item.durability))
        pending.delete(item.slot)
      else delete item.slot
    }
    for (const [slot,key] of pending) {
      const d=definition(rules,key)
      const item=pool.find(i=>!i.slot && i.key===key && (!d.durability || i.durability))
      valid(item,'Missing usable '+d.name)
      item.slot=slot
    }
    state.revision++
    validateInventory(rules,state)
    return {ok:true,state}
  } catch (error) {
    return {ok:false,reason:error instanceof Error ? error.message : 'Invalid loadout',state:source}
  }
}
