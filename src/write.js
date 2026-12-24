import {gradeTask} from './assessment.js';

// The first four lessons: read a line, then write one of your own from an empty page.
const tasks={
 signal:{logs:['4'],require:[],example:'4.log()'},
 addition:{logs:['9'],require:['add'],example:'(3 + 6).log()'},
 names:{logs:['9'],require:['name','add'],example:'let n = 4\n(n + 5).log()'},
 leap:{logs:['4'],require:['add'],example:'(1 + 3).log()'}
};
export const writeIds=Object.freeze(Object.keys(tasks));
export function writeTask(id){
 const goal=tasks[id];if(!goal)throw new RangeError('Unknown writing task');
 return {id,starter:'',goal};
}
export const inspectWrite=(id,source)=>gradeTask(source,writeTask(id).goal);
/** What the learner has typed so far. Saves from the copying version held finished pieces as a count. */
export function writtenSource(lesson,{fragment=0,typed=''}={}){
 const done=Number.isInteger(fragment)&&fragment>0?lesson.fragments.slice(0,fragment).join(''):'';
 return done+(typeof typed==='string'?typed:'');
}
