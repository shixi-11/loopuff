// The signs of a first program: where each one stands, and what a run does without it.
import {observeProgram} from './program-scene.js';

const show='7.log()',sum='(2 + 3).log()',name='let n = 5\nn.log()',ask='let n = 5\nif n > 4 then 1.log()\nelse 0.log()',loop='for n in [1, 2, 3] {\n  n.log()\n}',post='let box\nbox ! 7\n?(n <- box) n.log()';
/** `cut` lists the pieces that belong to the sign, in the order they stand in the code. */
export const signs=Object.freeze([
 {id:'dot',group:'show',key:'.',code:show,cut:['.']},
 {id:'log',group:'show',key:'log',code:show,cut:['log']},
 {id:'call',group:'show',key:'( )',code:show,cut:['()']},
 {id:'sum',group:'sum',key:'(2 + 3)',code:sum,cut:['(',')']},
 {id:'let',group:'name',key:'let',code:name,cut:['let ']},
 {id:'equal',group:'name',key:'=',code:name,cut:['= ']},
 {id:'more',group:'ask',key:'>',code:ask,cut:['> ']},
 {id:'choice',group:'ask',key:'if then else',code:ask,cut:['if','then','else '],drop:['else ']},
 {id:'list',group:'loop',key:'[ ]',code:loop,cut:['[',']']},
 {id:'block',group:'loop',key:'{ }',code:loop,cut:['{','}']},
 {id:'send',group:'post',key:'!',code:post,cut:['!'],drop:['box ! 7\n']},
 {id:'receive',group:'post',key:'?( <- )',code:post,cut:['?(n <- box)'],drop:['\n?(n <- box) n.log()']},
]);
export const signGroups=Object.freeze([...new Set(signs.map(sign=>sign.group))]);
/** The code split into pieces; `own` marks the sign, `gone` what is taken away with it. */
export function signPieces(sign){
 const find=list=>{let from=0;return list.map(text=>{const at=sign.code.indexOf(text,from);if(at<0)throw Error(sign.id);from=at+text.length;return [at,from];});};
 const own=find(sign.cut),gone=find(sign.drop??sign.cut),edges=[...new Set([0,sign.code.length,...own.flat(),...gone.flat()])].sort((a,b)=>a-b);
 const within=(list,at)=>list.some(([from,to])=>at>=from&&at<to);
 return edges.slice(0,-1).map((from,index)=>({text:sign.code.slice(from,edges[index+1]),own:within(own,from),gone:within(gone,from)}));
}
export const withoutSign=sign=>signPieces(sign).filter(piece=>!piece.gone).map(piece=>piece.text).join('');
export const hasLetters=source=>/[!?]/.test(source);
/** How a run ended, for the picture and for the words under it. */
export function trySource(source){
 const report=observeProgram(source),values=report.result.logs;
 return {report,values,failed:!report.ok,waiting:report.ok&&report.result.waiting>0};
}

/** Lines with a hole in them: only one of the keys makes the line do what is asked. */
export const holes=Object.freeze([
 {code:['7.','()'],keys:['let','log','if'],answer:'log',want:['7']},
 {code:['(2 + 3','.log()'],keys:['(',']',')'],answer:')',want:['5']},
 {code:['',' n = 9\nn.log()'],keys:['let','log','for'],answer:'let',want:['9']},
 {code:['let n = 3\nif n > 4 then 1.log()\n',' 0.log()'],keys:['then','else','let'],answer:'else',want:['0']},
 {code:['for n in [2, 4, 6',' {\n  n.log()\n}'],keys:[')','}',']'],answer:']',want:['2','4','6']},
 {code:['let box\nbox ',' 8\n?(n <- box) n.log()'],keys:['=','!','?'],answer:'!',want:['8']},
]);
export const fillHole=(hole,key)=>hole.code.join(key);
export function tryHole(hole,key){const run=trySource(fillHole(hole,key));return {...run,right:!run.failed&&!run.waiting&&JSON.stringify(run.values)===JSON.stringify(hole.want)};}
