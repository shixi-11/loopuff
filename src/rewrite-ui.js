import {pixelIcon} from './pixel-icons.js';
import {rewriteTask,inspectRewrite} from './rewrite.js';
import {mountLessonScene} from './lesson-scene-ui.js';
import {mountSnakeWalk} from './snake-walk.js';
import {course} from './course.js';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** An editor beside its result. By default it changes the lesson's program; `page` gives another task. */
export function mountRewrite(root,{id,text:t,ui,sceneText,assessmentText,hintText,walkText,reduced,getSource,onChange,onIndependent,onDirect=onIndependent,page={}}){
 const {title=t.title,goal=t.tasks[id].goal,hint:hintLine=t.tasks[id].hint,task=rewriteTask(id),inspect=inspectRewrite,ready=t.ready,success=t.success,next:nextLabel=t.next,direct=t.direct,example}=page;const mailboxes=course.find(lesson=>lesson.id===id)?.mailboxes;let checked=null,disposed=false,serial=0,hintSeen=false;
 root.innerHTML=`<section class="lesson-page-body rewrite-page"><h1 id="learning-title">${esc(title)}</h1><p class="dialog-note">${esc(goal)}</p><div class="lesson-columns"><form id="rewrite-form"><label class="field-label" for="rewrite-editor">${esc(ui.codeLabel)}</label><textarea id="rewrite-editor" class="editor" rows="${Math.max(5,getSource().split('\n').length+2)}" maxlength="4096" autocomplete="off" autocapitalize="off" spellcheck="false" dir="ltr">${esc(getSource())}</textarea><div class="btn-row"><button class="btn btn-main" type="submit">${pixelIcon('run')}${esc(t.run)}</button><button class="btn btn-side" type="button" data-rewrite="hint">${esc(t.hint)}</button></div><p class="lesson-hint" data-rewrite-hint hidden tabindex="-1">${esc(hintLine)}</p></form><div class="lesson-verdict">${mailboxes?'<div data-rewrite-scene></div>':''}${example?`<h2 class="field-label">${esc(example.label)}</h2><pre class="exercise-code" dir="ltr">${esc(example.source)}</pre>`:''}<p data-rewrite-status role="status" aria-live="polite">${esc(ready)}</p><div class="rewrite-outcome" data-rewrite-outcome hidden><dl${mailboxes?' hidden':''}><div><dt>${esc(sceneText.expected)}</dt><dd><pre dir="ltr">${esc(task.goal.logs.join(', '))}</pre></dd></div><div><dt>${esc(sceneText.fullOutput)}</dt><dd><pre dir="ltr" data-rewrite-actual></pre></dd></div></dl><div data-rewrite-missing hidden><p>${esc(assessmentText.labels.concepts)}</p><ul data-rewrite-missing-list></ul></div></div><p data-rewrite-save role="status"></p><div class="btn-row"><button class="btn btn-main" type="button" data-rewrite="continue" disabled>${esc(nextLabel)}</button><button class="btn btn-text" type="button" data-rewrite="direct">${esc(direct)}</button></div></div></div>${mailboxes?'':'<div data-rewrite-scene></div>'}</section>`;
 const status=root.querySelector('[data-rewrite-status]'),next=root.querySelector('[data-rewrite="continue"]');
 const hint=root.querySelector('[data-rewrite-hint]'),hintButton=root.querySelector('[data-rewrite="hint"]');
 hint.id='rewrite-hint';hintButton.setAttribute('aria-controls',hint.id);
 function paintHint(){hintButton.innerHTML=pixelIcon('hint')+esc(hintSeen?(hint.hidden?hintText.showHints:hintText.hideHints):t.hint);hintButton.setAttribute('aria-expanded',String(!hint.hidden));}
 function paintResult(report){
  const outcome=root.querySelector('[data-rewrite-outcome]'),missing=root.querySelector('[data-rewrite-missing]');
  outcome.hidden=!report?.result;missing.hidden=true;root.querySelector('[data-rewrite-actual]').textContent='';root.querySelector('[data-rewrite-missing-list]').innerHTML='';
  if(!report?.result)return;
  const actual=root.querySelector('[data-rewrite-actual]');actual.textContent=report.result.logs.join(', ')||sceneText.noOutput;actual.dir=report.result.logs.length?'ltr':'auto';
  const requirements=report.code==='conceptMissing'?report.checks.find(check=>check.id==='concepts')?.requirements.filter(item=>!item.passed)||[]:[];
  missing.hidden=!requirements.length;root.querySelector('[data-rewrite-missing-list]').innerHTML=requirements.map(item=>`<li>${esc(assessmentText.concepts[item.concept])}</li>`).join('');
 }
 const sceneRoot=root.querySelector('[data-rewrite-scene]');
 if(id==='leap')sceneRoot.innerHTML=`<section class="walk-section"><h2 class="field-label">${esc(walkText.target.replace('{n}',task.goal.logs[0]))}</h2><div class="walk-board" dir="ltr"><canvas aria-hidden="true"></canvas><p role="status" aria-live="polite" dir="auto"></p></div></section>`;
 const scene=id==='leap'?mountSnakeWalk(sceneRoot.querySelector('.walk-board'),{text:walkText,target:Number(task.goal.logs[0]),reduced}):mountLessonScene(sceneRoot,{text:sceneText,errors:ui,expected:task.goal.logs,getSource,mailboxes,reduced});
 if(id!=='leap')sceneRoot.querySelector('[data-scene-action="run"]').hidden=true;
 function persist(source){
  const request=++serial;
  const show=saved=>{if(!disposed&&request===serial)root.querySelector('[data-rewrite-save]').textContent=saved===false?t.savedError:'';};
  try{Promise.resolve(onChange(source)).then(show,()=>show(false));}catch{show(false);}
 }
 function input(event){
  if(event.target.id!=='rewrite-editor')return;checked=null;next.disabled=true;scene.reset();status.textContent=t.changed;
  paintResult(null);
  persist(event.target.value);
 }
 function submit(event){
  if(event.target.id!=='rewrite-form')return;event.preventDefault();
  // Read the editor directly so a submit in the same turn cannot check old text.
  const source=root.querySelector('#rewrite-editor').value;
  persist(source);const report=inspect(id,source);checked=report.ok?source:null;next.disabled=!report.ok;
  status.textContent=!source.trim()?ready:report.ok?success:report.code==='syntax'?`${ui.syntax} ${(report.position??0)+1}`:report.code==='waiting'?ui.waiting:['conceptMissing','syncRequired'].includes(report.code)?t.missing:report.result?t.retry:ui[report.code==='name'?'nameError':report.code]||ui.limit;
  paintResult(report);if(report.ok)hint.hidden=true;paintHint();
  if(id==='leap'){if(report.result)scene.play(report.result.logs);else scene.error();}else scene.run();
 }
 function click(event){
  const action=event.target.closest('[data-rewrite]')?.dataset.rewrite;
  if(action==='hint'){hintSeen=true;hint.hidden=!hint.hidden;paintHint();if(!hint.hidden)hint.focus();}
  if(action==='direct')onDirect();
  if(action==='continue'&&checked===getSource()&&inspect(id,checked).ok)onIndependent();
 }
 hint.hidden=true;paintHint();paintResult(null);root.addEventListener('input',input);root.addEventListener('submit',submit);root.addEventListener('click',click);
 return {dispose(){disposed=true;serial++;scene.dispose();root.removeEventListener('input',input);root.removeEventListener('submit',submit);root.removeEventListener('click',click);}};
}
