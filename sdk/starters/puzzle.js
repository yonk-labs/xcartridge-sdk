import {puzzleboard as puzzle,input} from './sdk.js'
import {play,board,$,manifest} from './shell.js'

const moves=Array.from({length:9},(_,i)=>i)
function toggle(tiles,i){
  for(const j of moves)if(Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))<=1)tiles[j]^=1
  return tiles
}
const won=tiles=>tiles.every(Boolean)
let cells
await play({
  bindings:input.createBindings({id:manifest.id,actions:['undo','pause']}),
  title:'Moon Lock',genre:'Puzzle  /  Observatory',goal:'Light all nine moons. Each tap flips a moon and its neighbors above, below, left and right.',
  buttons:{undo:'Undo',hint:'Hint'},
  setup(act){cells=board(3,act)},
  init:()=>({board:[0,4,7].reduce(toggle,Array(9).fill(1)),revision:0,history:[],hint:null}),
  update(s,cmd){
    if(cmd.type==='undo')return {...(puzzle.undoBoard(s)??s),hint:null}
    if(won(s.board))return s
    if(cmd.type==='hint'){
      const answer=puzzle.nextHint(s.board,{key:b=>b.join(''),moves:()=>moves,won,apply:toggle,budget:5000})
      return {...s,hint:answer.move}
    }
    return {...puzzle.editBoard(s,s.revision,b=>!!toggle(b,cmd.args)),hint:null}
  },
  draw(s){
    $('#undo').disabled=!s.history.length
    $('#hint').disabled=won(s.board)
    cells.forEach((el,i)=>{
      el.disabled=won(s.board)
      el.textContent=s.board[i]?'●':'☾'
      el.className=(s.board[i]?'lit ':'')+(s.hint===i?'marked':'')
      el.setAttribute('aria-label','Moon '+(i+1)+(s.board[i]?' on':' off'))
    })
    return won(s.board)?'Unlocked!':s.hint!=null?'Try moon '+(s.hint+1):s.board.filter(Boolean).length+' / 9 lit'
  }
})
