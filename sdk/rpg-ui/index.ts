export * from './items.js'
// Keyed native controls keep keyboard focus when a purchase, grant or respec
// changes the panel. Labels come from the game and are always rendered as text.
export type Button = { id:string; label:string; disabled?:boolean; title?:string; run:()=>void }
export type Row = { id:string; name:string; detail:string; actions:Button[]; badge?:string }

/** Returns a render function that draws rows with action buttons under `root`, reusing nodes by row id. */
export function panel(root:HTMLElement) {
  const rows = new Map<string,HTMLElement>()
  return (entries:Row[]) => {
    if (new Set(entries.map(r=>r.id)).size!==entries.length) throw Error('Duplicate panel row')
    const keys=new Set(entries.map(r=>r.id))
    for (const [id,row] of rows) if (!keys.has(id)) { row.remove(); rows.delete(id) }
    entries.forEach((entry,index)=>{
      let row=rows.get(entry.id)
      if (!row) {
        row=document.createElement('article')
        row.dataset.row=entry.id
        row.append(...['strong','small','p','div'].map(tag=>document.createElement(tag)))
        rows.set(entry.id,row)
      }
      if (root.children[index]!==row) root.insertBefore(row,root.children[index]??null)
      const [name,badge,detail,buttons]=Array.from(row.children)
      name.textContent=entry.name
      detail.textContent=entry.detail
      badge.textContent=entry.badge??''
      badge.toggleAttribute('hidden',!entry.badge)
      const existing=new Map(Array.from(buttons.querySelectorAll('button')).map(b=>[b.dataset.key,b]))
      entry.actions.forEach((action,position)=>{
        const b=existing.get(action.id)??document.createElement('button')
        existing.delete(action.id)
        b.type='button'
        b.dataset.key=action.id
        b.textContent=action.label
        b.disabled=!!action.disabled
        b.title=action.title??''
        b.setAttribute('aria-label',action.label+' · '+entry.name)
        b.onclick=action.run
        if (buttons.children[position]!==b) buttons.insertBefore(b,buttons.children[position]??null)
      })
      for (const button of existing.values()) button.remove()
    })
  }
}

/** Returns the stats that differ between two stat sets, with each change and a label. */
export function compareStats(before:Record<string,number>, after:Record<string,number>) {
  return [...new Set([...Object.keys(before),...Object.keys(after)])].flatMap(stat=>{
    const delta=(after[stat]??0)-(before[stat]??0)
    return delta ? [{stat,delta,label:stat+' '+(delta>0?'+':'')+Number(delta.toFixed(2))}] : []
  })
}
