import {runtime,puzzleboard,input} from './sdk.js'
import {play,list,$,manifest} from './shell.js'

const staff=[['Nia','night','red','north'],['Sol','day','blue','north'],['Ari','day','red','south'],['Fen','night','blue','south']]
const sources=['Time log','Badge scanner','Door camera']
let render
await play({
  bindings:input.createBindings({id:manifest.id,actions:['pause']}),
  title:'Night Wire',genre:'Investigation  /  Relay theft',
  goal:'A relay went missing. Check two independent records, compare the staff profiles, then name the thief. Each record reveals one attribute.',
  buttons:{logs:'Check records',suspects:'Staff profiles'},setup(act){render=list(4,act)},
  init:seed=>({culprit:Math.floor(runtime.makeRng(seed??103)()*staff.length),caseFile:{board:[],revision:0,history:[]},view:'logs',accused:null}),
  restart(s){
    const next=this.init(103)
    next.culprit=(s.culprit+1)%staff.length
    return next
  },
  update(s,{type,args}){
    if(s.accused!==null)return s
    if(type!=='row')s.view=type
    else if(s.view==='logs'){
      const file=s.caseFile
      s.caseFile=puzzleboard.editBoard(file,file.revision,clues=>{
        if(clues.length>=2||clues.includes(args))return false
        clues.push(args);return true
      })??file
    }else if(s.caseFile.board.length===2)s.accused=args
    return s
  },
  draw(s){
    const clues=s.caseFile.board,solved=s.accused!==null
    const evidence=clues.map(i=>sources[i]+' · '+staff[s.culprit][i+1]).join('   /   ')
    const profiles=s.view==='suspects'
    render(evidence||'No evidence yet',profiles?staff.map((person,i)=>({
      text:person.join(' · '),disabled:solved||clues.length<2,active:i===s.accused
    })):sources.map((text,i)=>({text,active:clues.includes(i),disabled:clues.length===2||clues.includes(i)})))
    $('#logs').disabled=solved
    $('#suspects').disabled=solved
    return solved?(s.accused===s.culprit?'Case closed · ':'Wrong suspect · ')+staff[s.culprit][0]+' took the relay':
      clues.length===2?profiles?'Select a suspect to accuse':'Open staff profiles to accuse':'Records checked · '+clues.length+' / 2'
  }
})
