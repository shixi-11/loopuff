import {gradeTask} from './assessment.js';
import {observeProgram} from './program-scene.js';
import {mailboxBeats} from './mailbox-scene.js';
// Messages, one idea per step. The learner's code runs on the site's own teaching interpreter.
export const messageSteps=[
 {id:'send',logs:['7'],require:['send','receive'],dataRequire:['send','receive'],starter:'let box\n?(mail <- box) mail.log()\n',solution:'let box\n?(mail <- box) mail.log()\nbox ! 7',
  example:'let box\nbox ! 3\n?(mail <- box) mail.log()',parts:['let box','box ! 3','?(mail <- box)','mail.log()']}
];
export const messageStepIds=messageSteps.map(step=>step.id);
export function inspectMessage(id,source){
 const step=messageSteps.find(item=>item.id===id);if(!step)throw new RangeError('Unknown message step');
 const report=observeProgram(source),run=mailboxBeats(report,step.logs),grade=gradeTask(source,{logs:step.logs,require:step.require,dataRequire:step.dataRequire});
 if(run.outcome==='passed'&&!grade.ok)run.outcome=run.state.held===step.logs[0]?'shortcut':'wrong';
 return {ok:run.outcome==='passed',outcome:run.outcome,code:report.ok?null:report.code,position:report.position??null,run,logs:report.result.logs};
}
