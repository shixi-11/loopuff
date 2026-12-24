import {pixelIcon} from './pixel-icons.js';
import {course} from './course.js';
import {teachingSymbols} from './teaching-ui.js';
import {learningLanes} from './learning-map.js';
import {startStepIds,startWorkKey} from './guide-work.js';
import {startSteps,startSource,startProgress,editStart,checkStart,inspectStartStep,advanceProgress} from './learning-paths.js';
import {diagnosticIds} from './diagnostic.js';
import {dispatchIds} from './dispatch.js';
import {arcadeGameIds} from './arcade-protocol.js';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prose=value=>String(value).split(/(if obstacle < 4 then \{ \.\.\. \} else \{ \.\.\. \}|let energy = 10|\d+\.log\(\)|\.log\(\)|\bobstacle\b|\benergy\b)/g).map((part,index)=>index%2?`<bdi dir="ltr">${esc(part)}</bdi>`:esc(part)).join('');

export function pathEntrances(t,urls){return `<section class="path-entrances" aria-labelledby="path-choice"><h2 id="path-choice">${esc(t.choose)}</h2><div>${[['start','beginnerTitle','beginnerIntro','enterStart'],['advance','advancedTitle','advancedIntro','enterAdvance']].map(([view,title,intro,action])=>`<article><h3>${esc(t[title])}</h3><p>${esc(t[intro])}</p><a class="btn ${view==='start'?'btn-main':'btn-text'}" data-action="open-${view}" href="${esc(urls[view])}">${esc(t[action])} ${pixelIcon('next')}</a></article>`).join('')}</div></section>`;}
const trail=(t,urls,title)=>`<nav class="page-trail"><a data-action="open-guide" href="${esc(urls.guide)}">${esc(t.backGuide)}</a><span aria-hidden="true">/</span><span>${esc(title)}</span></nav>`;

export function mountStartPath(root,{teaching,text:t,beginner,guideText,errors,concepts,model,initialStep,completed,lessons,urls,onSelect,onChange,onPassed=()=>{}}){
 const work=model.drafts,verified=new Set(startProgress(work));
 let id=startStepIds.includes(initialStep)?initialStep:startStepIds[0],report=null,caseIndex=0,hints=false,resetArmed=false,disposed=false,paintedReport,paintedCase,paintedId;
 const el=selector=>root.querySelector(selector),task=()=>startSteps.find(item=>item.id===id),copy=()=>t.steps[id],source=()=>startSource(work,id);
 function persist(){
  const token=model.startSaveToken=(model.startSaveToken||0)+1;model.startSaving=true;model.startSaveFailed=false;
  let saved;try{saved=onChange();}catch{saved=false;}
  model.startSavePromise=Promise.resolve(saved).then(ok=>{if(model.startSaveToken!==token)return;model.startSaving=false;model.startSaveFailed=ok===false;if(!disposed)paint();},()=>{if(model.startSaveToken!==token)return;model.startSaving=false;model.startSaveFailed=true;if(!disposed)paint();});
 }
 function render(){
  paintedId=null;
  const checked=work[startWorkKey(id,true)];report=typeof checked==='string'&&checked===source()?inspectStartStep(id,source()):null;caseIndex=0;hints=false;resetArmed=false;
  const meaning=id==='repair'?t.repairHelp:beginner.concepts[({run:'signal',change:'signal',calculate:'addition',name:'names',decide:'branch'})[id]].read;
  root.innerHTML=`${trail(t,urls,t.beginnerTitle)}<section class="learning-path"><header class="path-heading"><h1 id="learning-title">${esc(t.beginnerTitle)}</h1><p>${esc(t.startIntro)}</p><a data-action="open-advance" href="${esc(urls.advance)}">${esc(t.advancedTitle)} ${pixelIcon('next')}</a></header><label class="path-step-label" for="start-step">${esc(t.step)} <bdi dir="ltr">${startStepIds.indexOf(id)+1} / ${startStepIds.length}</bdi></label><select id="start-step"></select><div class="path-workbench"><section><h2>${esc(copy().title)}</h2><p>${prose(copy().goal)}</p><form id="start-form"><label for="start-editor">${esc(t.editor)}</label><textarea id="start-editor" dir="ltr" rows="${Math.max(3,Math.min(8,source().split('\n').length+1))}" maxlength="4096" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(source())}</textarea><div class="path-actions"><button type="submit" class="btn btn-main">${esc(t.run)} ${pixelIcon('run')}</button><button type="button" class="btn btn-text" data-start="hint" aria-controls="start-hint" aria-expanded="false">${esc(t.hint)}</button></div></form><p id="start-hint" hidden>${prose(copy().hint)}</p>${teaching?`<details class="teaching-step" open><summary>${esc(teaching.syntaxTitle)}</summary><p>${prose(teaching.steps[id])}</p>${id==='run'?teachingSymbols(teaching):''}</details>`:''}${!teaching?`<details class="path-reading"${id==='run'?' open':''}><summary>${esc(t.read)}</summary><p>${prose(meaning)}</p></details>`:''}<div class="path-reset"><button type="button" class="btn btn-text" data-start="reset">${esc(t.reset)}</button><button type="button" class="btn btn-text" data-start="cancel" hidden>${esc(t.cancelReset)}</button><p data-start-reset hidden>${esc(t.resetNote)}</p></div></section><section class="path-observation" aria-label="${esc(t.actual)}"><div data-start-result></div><p data-start-status role="status" aria-live="polite"></p><p data-start-save role="status"></p><button type="button" class="btn btn-main" data-start="next" hidden>${esc(t.next)} ${pixelIcon('next')}</button><div data-start-finished hidden><p>${esc(t.allStartDone)}</p><a class="btn btn-main" data-start-course></a></div></section></div><section class="path-course"><h2>${esc(t.courseRoad)}</h2><p>${esc(t.courseIntro)}</p>${learningLanes.map((lane,index)=>`<details${index===0?' open':''}><summary>${esc(t.lanes[index])}</summary><ol>${lane.map(key=>{const item=lessons[course.findIndex(lesson=>lesson.id===key)];return `<li><div><strong>${esc(item.title)}</strong><p>${esc(item.goal)}</p></div><a href="${esc(urls.lesson(key))}">${esc(completed.includes(key)?t.verified:t.continueCourse)} ${pixelIcon('next')}</a></li>`;}).join('')}</ol></details>`).join('')}</section></section>`;
  paint();
 }
 function paint(){
  el('#start-step').innerHTML=startStepIds.map((key,index)=>`<option value="${key}"${key===id?' selected':''}>${index+1}. ${esc(t.steps[key].title)} · ${esc(verified.has(key)?t.verified:t.notVerified)}</option>`).join('');
  el('#start-hint').hidden=!hints;el('[data-start="hint"]').setAttribute('aria-expanded',String(hints));
  el('[data-start="reset"]').textContent=resetArmed?t.confirmReset:t.reset;el('[data-start="cancel"]').hidden=!resetArmed;el('[data-start-reset]').hidden=!resetArmed;
  const item=report?.cases[caseIndex],logs=item?.result?.logs,output=item?.outputs?.[0],program=source();
  const observed=!report?t.notRun:!item?.result?errors[item?.code==='name'?'nameError':item?.code]||errors.syntax:logs.length?logs.join(', '):guideText.noOutput;
  const caseSelect=task().inputs?`<label for="start-case">${esc(t.case)}</label><select id="start-case">${task().inputs.map((value,index)=>`<option value="${index}"${index===caseIndex?' selected':''}>obstacle = ${value}</option>`).join('')}</select>`:'';
  const expected=task().inputs?[task().inputs[caseIndex]<4?'3':'1']:task().logs;
  if(paintedId!==id||paintedReport!==report||paintedCase!==caseIndex){
   el('[data-start-result]').innerHTML=`${caseSelect}<dl><div><dt>${esc(t.expected)}</dt><dd dir="ltr">${esc(expected.join(', '))}</dd></div><div><dt>${esc(t.actual)}</dt><dd class="${item?.result&&logs.length?'path-output':'path-message'}"${item?.result?' dir="ltr"':''}>${esc(observed)}</dd></div></dl>${output?`<p>${esc(t.executed)}</p><pre dir="ltr"><mark>${esc(program.slice(output.start,output.end))}</mark></pre>`:''}`;
   paintedId=id;paintedReport=report;paintedCase=caseIndex;
  }
  const missing=item?.code==='conceptMissing'?(item.checks.find(check=>check.id==='concepts')?.requirements||[]).filter(requirement=>!requirement.passed).map(requirement=>concepts[requirement.concept]).join(' · '):'';
  el('[data-start-status]').textContent=!report?'':report.ok?t.passed:`${item?.code==='conceptMissing'?errors.conceptMissing:t.needsWork}${item?.code==='waiting'?' '+errors.waiting:''}${missing?' · '+missing:''}${!item?.result&&item?.code==='syntax'?' '+(item.position+1):''}`;
  el('[data-start-save]').textContent=model.startSaveFailed?errors.nosave:'';
  const last=id===startStepIds.at(-1);el('[data-start="next"]').hidden=last||!report?.ok;el('[data-start="next"]').disabled=!!model.startSaving||!!model.startSaveFailed;
  el('[data-start-finished]').hidden=!last||!report?.ok||verified.size!==startStepIds.length||!!model.startSaving||!!model.startSaveFailed;
  const nextCourse=course.find(item=>!completed.includes(item.id))||course.at(-1),nextLink=el('[data-start-course]');nextLink.href=urls.lesson(nextCourse.id);nextLink.textContent=t.continueCourse+' · '+lessons[course.indexOf(nextCourse)].title;
 }
 function input(event){if(event.target.id!=='start-editor')return;editStart(work,id,event.target.value);verified.delete(id);report=null;resetArmed=false;persist();paint();}
 function change(event){
  if(event.target.id==='start-step'&&startStepIds.includes(event.target.value)){id=event.target.value;onSelect(id);render();el('#start-editor').focus({preventScroll:true});}
  if(event.target.id==='start-case'){caseIndex=Math.max(0,Math.min(task().inputs.length-1,Number(event.target.value)||0));paint();el('#start-case').focus({preventScroll:true});}
 }
 function submit(event){if(event.target.id!=='start-form')return;event.preventDefault();report=checkStart(work,id);if(report.ok){verified.add(id);hints=false;onPassed(id,source());}else verified.delete(id);caseIndex=Math.max(0,report.cases.findIndex(item=>!item.ok));persist();paint();}
 function click(event){
  const action=event.target.closest('[data-start]')?.dataset.start;if(!action)return;
  if(action==='hint'){hints=!hints;paint();}
  if(action==='cancel'){resetArmed=false;paint();el('[data-start="reset"]').focus({preventScroll:true});}
  if(action==='reset'){
   if(source()!==task().starter&&!resetArmed){resetArmed=true;paint();return;}
   editStart(work,id,task().starter);verified.delete(id);report=null;persist();render();el('#start-editor').focus();
  }
  if(action==='next'&&report?.ok&&!model.startSaving&&!model.startSaveFailed){const next=startStepIds[startStepIds.indexOf(id)+1];if(next){id=next;onSelect(id);render();el('#start-editor').focus({preventScroll:true});el('#learning-title').scrollIntoView({block:'start',behavior:'instant'});}}
 }
 root.addEventListener('input',input);root.addEventListener('change',change);root.addEventListener('submit',submit);root.addEventListener('click',click);render();
 model.startSavePromise?.then(()=>{if(!disposed)paint();});
 return {dispose(){disposed=true;root.removeEventListener('input',input);root.removeEventListener('change',change);root.removeEventListener('submit',submit);root.removeEventListener('click',click);}};
}

export function mountAdvancePath(root,{teaching,arcadeText,gameNames,lessons,text:t,diagnosticText,dispatchText,diagnostic,dispatch,urls}){
 const progress=advanceProgress(diagnostic,dispatch),next=progress.next||'coordination',project=dispatchIds.find(id=>!progress.projects.includes(id))||'relay';
 root.innerHTML=`${trail(t,urls,t.advancedTitle)}<section class="learning-path"><header class="path-heading"><h1 id="learning-title">${esc(t.advancedTitle)}</h1><p>${esc(t.advanceGoal)}</p><a data-action="open-start" href="${esc(urls.start)}">${esc(t.beginnerTitle)} ${pixelIcon('next')}</a></header>${progress.bad?`<p role="status">${esc(t.badSave)} <a data-action="open-saves" href="${esc(urls.saves)}">${esc(urls.saveLabel)} ${pixelIcon('next')}</a></p>`:''}<section class="path-recommendation"><span>${esc(t.recommend)}</span><h2>${esc(progress.next?diagnosticText.tasks[next].title:dispatchText.missions[dispatchIds.indexOf(project)].title)}</h2><a class="btn btn-main" href="${esc(progress.next?urls.diagnostic(next):urls.project(project))}">${esc(progress.next?t.checkTask:t.applyTask)} ${pixelIcon('next')}</a></section>${teaching?`<details class="teaching-worked" open><summary>${esc(teaching.workedTitle)}</summary><p>${esc(teaching.workedIntro)}</p><div>${['function','reply','message','join'].map(id=>{const index=course.findIndex(item=>item.id===id);return `<details open><summary>${esc(lessons[index].title)}</summary><pre dir="ltr">${esc(course[index].source)}</pre><p>${esc(teaching.lessons[id])}</p><a href="${esc(urls.lesson(id))}">${esc(t.continueCourse)} ${pixelIcon('next')}</a></details>`;}).join('')}</div></details>`:''}${arcadeText?`<section class="advanced-game-strategies"><h2>${esc(arcadeText.strategyTitle)}</h2><p>${esc(arcadeText.strategyIntro)}</p><div>${arcadeGameIds.map((id,index)=>`<article><h3>${esc(gameNames[index])}</h3><p>${esc(arcadeText.strategyGoals[index])}</p><a href="${esc(urls.game(id))}">${esc(arcadeText.openStrategy)} ${pixelIcon('next')}</a></article>`).join('')}</div></section>`:''}<section class="path-course"><h2>${esc(t.diagnosticRoad)}</h2><p>${esc(t.diagnosticIntro)}</p><p class="path-comparison"><a href="${esc(urls.compare)}">${esc(urls.compareLabel)} ${pixelIcon('next')}</a></p><ol>${diagnosticIds.map(id=>`<li><div><strong>${esc(diagnosticText.tasks[id].title)}</strong><p>${esc(diagnosticText.tasks[id].goal)}</p><small>${esc(progress.passed.includes(id)?t.verified:t.notVerified)}</small></div><div><a href="${esc(urls.diagnostic(id))}">${esc(t.checkTask)} ${pixelIcon('next')}</a></div></li>`).join('')}</ol></section><details class="path-course" open><summary>${esc(t.projectRoad)}</summary><p>${esc(t.projectIntro)}</p><ol>${dispatchIds.map((id,index)=>`<li><div><strong>${esc(dispatchText.missions[index].title)}</strong><p>${esc(dispatchText.missions[index].brief)}</p><small>${esc(progress.projects.includes(id)?t.verified:t.notVerified)}</small></div><a href="${esc(urls.project(id))}">${esc(t.applyTask)} ${pixelIcon('next')}</a></li>`).join('')}</ol></details></section>`;
 return {dispose(){}};
}
