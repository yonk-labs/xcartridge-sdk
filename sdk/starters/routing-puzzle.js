import {puzzleboard,input} from './sdk.js'
import {play,board,$,manifest} from './shell.js'

// Ports are north, east, south, west. Trace reciprocal links from west to east.
const ports=[[0,2],[1,3],[0,1],[1,2],[2,3],[3,0]]
const symbols=['│','─','└','┌','┐','┘']
const trace=tiles=>puzzleboard.traceRoute(tiles,4,ports,{cell:0,port:3},{cell:15,port:1})
// Each piece on this route can rotate back into place, even after a detour.
const route=[[0,1],[1,4],[5,2],[6,4],[10,2],[11,4],[15,2]]
let cells
await play({
  bindings:input.createBindings({id:manifest.id,actions:['undo','pause']}),
  title:'Switch Yard',genre:'Routing puzzle  /  Junction 01',
  goal:'Connect the west entrance at the top left to the east exit at the bottom right. Tap a track to rotate clockwise. Only connected track lights up.',
  buttons:{undo:'Undo',hint:'Hint'},setup(act){cells=board(4,act)},
  init:()=>({board:[0,3,2,4,3,5,5,0,0,1,3,2,2,5,5,5],revision:0,history:[]}),
  update(s,{type,args:i}){
    s.hint=null
    if(type==='undo')return puzzleboard.undoBoard(s)??s
    if(trace(s.board).won)return s
    if(type==='hint')return {...s,hint:route.find(([cell,tile])=>s.board[cell]!==tile)?.[0]}
    return puzzleboard.editBoard(s,s.revision,b=>{b[i]=[1,0,3,4,5,2][b[i]];return true})
  },
  draw(s){
    const {path,won}=trace(s.board)
    cells.forEach((el,i)=>{
      el.disabled=won
      el.textContent=symbols[s.board[i]]
      el.className=(path.has(i)?'lit ':'')+([0,15].includes(i)?'marked':'')
      el.setAttribute('aria-label','Track '+(i+1)+' '+ports[s.board[i]].map(n=>['north','east','south','west'][n]).join(' to '))
    })
    $('#undo').disabled=!s.history.length
    $('#hint').disabled=won
    return won?'Line connected!':s.hint!=null?'Rotate track '+(s.hint+1)+' clockwise':'Connected track · '+path.size+' tiles'
  }
})
