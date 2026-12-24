import {arcadeLearningSteps,arcadeLearningIds,inspectArcadeLearning,createArcadeLearningPreview} from './arcade-learning.js';
import {arcadeLearningSource,arcadeLearningProgress} from './arcade-learning-work.js';
import {arcadeWorkKey} from './guide-work.js';
import {cartridges} from './handheld.js';
import {learningExamples,learningParts,learningStage} from './learning-scaffold.js';
import {pixelIcon} from './pixel-icons.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fill=(text,values)=>String(text??'').replace(/\{(\w+)\}/g,(match,key)=>Object.hasOwn(values,key)?values[key]:match);
const stageIcons=['brackets','branch','gamepad'];
// Code inside a sentence is written between backticks in the locale text.
const prose=text=>esc(text).replace(/`([^`]+)`/g,'<code dir="ltr">$1</code>');

export function mountArcadeLearning(root,{text:t,pathText,games,states={},errors,model,initialStep,urls,onSelect=()=>{},onChange=()=>true,onPassed=()=>{},onReset=()=>{},reduced={matches:false}}){
 const work=model.drafts,total=arcadeLearningIds.length;
 let id=arcadeLearningIds.includes(initialStep)?initialStep:arcadeLearningIds[0],report=null,caseIndex=0,hint=false,armed=false,disposed=false,raf=0,elapsed=0,last=null;
 const say=text=>prose(fill(text,{run:t.run,game2:games[1],game3:games[2]}));
 const verified=new Set(arcadeLearningProgress(work));
 const el=selector=>root.querySelector(selector),task=()=>arcadeLearningSteps.find(step=>step.id===id),source=()=>arcadeLearningSource(work,id),copy=()=>t.steps[id],index=()=>arcadeLearningIds.indexOf(id);
 const isOutput=()=>task().kind==='output';
 model.arcadeSaveSerial??=0;
 function stop(){cancelAnimationFrame(raf);raf=0;last=null;}
 async function persist(){
  const serial=++model.arcadeSaveSerial;model.arcadeSaving=true;model.arcadeSaveFailed=false;
  const pending=Promise.resolve().then(()=>onChange()).then(value=>value!==false,()=>false);model.arcadeSavePromise=pending;
  const ok=await pending;if(serial!==model.arcadeSaveSerial)return;
  model.arcadeSaving=false;model.arcadeSaveFailed=!ok;if(!disposed)paintStatus();
 }
 function draw(session,selector='[data-arcade-lesson-canvas]'){const canvas=el(selector);if(!canvas||!session)return;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;cartridges[session.selected].draw(ctx,session.world,320,240);}
 const canvas=name=>`<canvas ${name} width="320" height="240" role="img" aria-label="${esc(t.game)}"></canvas>`;
 const gameState=session=>`${esc(games[session.selected])} · ${esc(states[session.status]||t[session.status]||'')}`;

 /** Every step is one link in a three-part track; finished ones carry a tick. */
 function track(){
  const now=index();
const stageName=stage=>`${pixelIcon(stageIcons[stage])}${esc(t.stages[stage])}`;
  return `<p class="start-track-now">${stageName(learningStage(now))}</p><ol class="start-stages">${t.stages.map((label,stage)=>`<li${stage===learningStage(now)?' data-current':''}><span class="start-stage-name">${stageName(stage)}</span><ol>${arcadeLearningIds.map((key,i)=>learningStage(i)!==stage?'':`<li><a href="${esc(urls.step(key))}" data-learn-step="${key}" data-name="${esc(t.steps[key].title)}"${key===id?' aria-current="step"':''} data-done="${verified.has(key)}"><span aria-hidden="true">${verified.has(key)&&key!==id?pixelIcon('done'):i+1}</span><span class="sr-only">${i+1}. ${esc(t.steps[key].title)}${verified.has(key)?` (${esc(t.done)})`:''}</span></a></li>`).join('')}</ol></li>`).join('')}</ol>`;
 }
 /** Neighbouring exercises by name, below everything else. */
 function pager(){
  const link=(key,name,label)=>key?`<a href="${esc(urls.step(key))}" data-learn-step="${key}" data-way="${name}">${name==='previous'?pixelIcon(name):''}<span><small>${esc(label)}</small>${esc(t.steps[key].title)}</span>${name==='next'?pixelIcon(name):''}</a>`:'<span></span>';
  return `<nav class="start-pager" aria-label="${esc(t.trackLabel)}">${link(arcadeLearningIds[index()-1],'previous',t.previous)}${link(arcadeLearningIds[index()+1],'next',t.next)}</nav>`;
 }
 function explanation(){
  return `<section class="start-explain" aria-labelledby="start-example-title"><h2 id="start-example-title">${pixelIcon('book')}${esc(t.exampleTitle)}</h2><div class="start-example"><div><pre dir="ltr">${esc(learningExamples[id])}</pre><button type="button" class="btn btn-side" data-arcade-lesson="example">${pixelIcon('run')}${esc(t.runExample)}</button><div class="start-example-result" data-learning-example-result role="status" aria-live="polite"></div></div><dl class="start-parts">${learningParts[id].map((code,i)=>`<div><dt><code dir="ltr">${esc(code)}</code></dt><dd>${say(copy().parts[i])}</dd></div>`).join('')}</dl></div></section>${id==='run'?`<section class="start-words" aria-labelledby="start-words-title"><h2 id="start-words-title">${esc(t.wordsTitle)}</h2><dl>${t.words.map(([word,meaning])=>`<div><dt>${esc(word)}</dt><dd>${say(meaning)}</dd></div>`).join('')}</dl></section>`:''}`;
 }
 function runExample(){
  const sample=inspectArcadeLearning(id,learningExamples[id]),item=sample.cases[0],target=el('[data-learning-example-result]');
  if(id==='score')target.innerHTML=scoreTable(sample.cases,false);
  else if(isOutput())target.innerHTML=`<output class="start-screen" dir="ltr">${esc(item.result?.logs?.join('\n')??'')}</output>`;
  else{target.innerHTML=`${canvas('data-learning-example-canvas')}<p>${gameState(item.session)}</p>`;draw(item.session,'[data-learning-example-canvas]');}
 }
 function replay(){
  stop();const frames=report?.cases[caseIndex]?.frames||[];if(!frames.length)return;
  if(reduced.matches){draw(frames.at(-1).session);return;}elapsed=0;draw(frames[0].session);
  const animate=now=>{if(disposed)return;if(document.hidden){last=null;raf=requestAnimationFrame(animate);return;}if(last!==null)elapsed+=Math.max(0,Math.min(100,now-last));last=now;
   const tick=Math.floor(elapsed/20),frame=frames.findLast(entry=>entry.tick<=tick)||frames[0];draw(frame.session);
   if(tick<frames.at(-1).tick)raf=requestAnimationFrame(animate);else{raf=0;last=null;}
  };raf=requestAnimationFrame(animate);
 }
 /** One program, five scores: all results stay visible together. */
 function scoreTable(cases,graded){
  return `<table class="start-cases"><thead><tr><th scope="col"><code dir="ltr">score</code></th><th scope="col">${esc(t.actual)}</th>${graded?`<th scope="col">${esc(t.expected)}</th>`:''}</tr></thead><tbody>${cases.map(entry=>`<tr${graded?` data-passed="${entry.ok}"`:''}><td><span dir="ltr">${esc(entry.actualInput.score)}</span></td><td><output dir="ltr">${esc(entry.result?.logs?.join(' ')||errors.noOutput)}</output></td>${graded?`<td><span dir="ltr">${esc(entry.expected.join(' '))}</span>${pixelIcon(entry.ok?'done':'retry')}</td>`:''}</tr>`).join('')}</tbody></table>`;
 }
 const fact=(label,...values)=>`<div><dt>${esc(label)}</dt><dd dir="ltr">${values.map(esc).join(` ${pixelIcon('next')} `)}</dd></div>`;
 function facts(item){
  if(id==='control')return fact(t.xPosition,Math.round(item.initial.world.player.x),Math.round(item.world.player.x))+fact(t.shots,item.actual.shots);
  if(id==='repeat')return fact(t.xPosition,item.initial.world.piece.x,item.world.piece?.x??item.initial.world.piece.x);
  if(id==='strategy')return fact(t.placed,item.world.pieces)+fact(t.score,item.world.score);
  return '';
 }
 function results(){
  stop();const item=report?.cases[caseIndex],ran=!!item?.result,target=el('[data-arcade-lesson-result]');
  const predict=`<div class="start-predict"><h3>${pixelIcon('waiting')}${esc(t.predictTitle)}</h3><p>${say(copy().predict)}</p></div>`;
  if(isOutput()){
   if(!report)target.innerHTML=predict;
   else if(id==='score'&&ran)target.innerHTML=scoreTable(report.cases,true);
   else if(!ran)target.innerHTML='';
   else target.innerHTML=`<output class="start-screen" dir="ltr">${esc(item.result.logs.join('\n')||errors.noOutput)}</output>${report.ok?'':`<p class="start-expected">${esc(t.expected)} <b dir="ltr">${esc(item.expected?.join('\n')??'')}</b></p>`}`;
  }else{
   const session=item?.session||createArcadeLearningPreview(id);
   const cases=report?.cases.length>1?`<div class="start-choices" role="group" aria-label="${esc(t.case)}">${report.cases.map((entry,i)=>`<button type="button" data-arcade-lesson="case" data-case="${i}" aria-pressed="${i===caseIndex}"><span dir="ltr">x = ${esc(entry.actualInput.x)}, targetX = ${esc(entry.actualInput.targetX)}</span>${pixelIcon(entry.ok?'done':'retry')}</button>`).join('')}</div>`:'';
   target.innerHTML=`${cases}${canvas('data-arcade-lesson-canvas')}<p class="start-caption"><span>${gameState(session)}</span>${item?.frames?.length>1?`<button type="button" class="start-quiet" data-arcade-lesson="replay">${pixelIcon('run')}${esc(t.replay)}</button>`:''}</p>${report&&item.frames.length>1?`<dl class="start-facts">${facts(item)}</dl>`:''}${report?'':predict}`;
   draw(session);if(item?.frames?.length>1)replay();
  }
  const reflection=el('[data-learning-reflection]');reflection.hidden=!report?.ok;reflection.innerHTML=report?.ok?say(copy().reflect):'';
  paintStatus();
 }
 function verdict(){
  if(!report)return '';
  if(report.ok)return t.passed;
  if(report.code==='syntax')return fill(t.syntaxAt,{n:position()+1});
  if(report.code==='goalMismatch'||!report.code)return t.needsWork;
  return errors[report.code==='name'?'nameError':report.code]||t.needsWork;
 }
 const position=()=>{const at=report?.code==='syntax'?report.cases[caseIndex]?.position:null;return Number.isInteger(at)?Math.min(source().length,Math.max(0,at)):null;};
 function paintStatus(){
  if(disposed)return;
  const status=el('[data-arcade-lesson-status]');status.innerHTML=report?`${pixelIcon(report.ok?'done':'retry')}<span>${esc(verdict())}</span>`:'';status.hidden=!report;status.dataset.passed=String(!!report?.ok);
  const at=position(),excerpt=el('[data-arcade-lesson-error]');excerpt.hidden=at===null;
  if(at!==null){const text=source();excerpt.innerHTML=esc(text.slice(Math.max(0,at-28),at))+`<mark>${esc(text[at]?.trim()?text[at]:' ')}</mark>`+esc(text.slice(at+1,at+29));}
  el('[data-arcade-lesson-save]').textContent=model.arcadeSaveFailed?t.saveError:'';
  const blocked=!!model.arcadeSaving||!!model.arcadeSaveFailed,final=id===arcadeLearningIds.at(-1);
  const next=el('[data-arcade-lesson="next"]');next.hidden=!report?.ok||final;next.disabled=blocked;
  // Once a step is done, moving on is the one main action.
  el('[data-arcade-lesson="run"]').className='btn '+(report?.ok?'btn-side':'btn-main');
  el('[data-arcade-lesson-all]').hidden=verified.size!==total;
  el('[data-arcade-lesson-complete]').hidden=!final||!report?.ok||blocked;
  el('[data-arcade-lesson="reset"]').innerHTML=pixelIcon('reset')+esc(armed?t.confirmReset:t.reset);el('[data-arcade-lesson="cancel"]').hidden=!armed;
  el('[data-start-track]').innerHTML=track();
 }
 const rows=()=>Math.max(3,Math.min(12,source().split('\n').length+1));
 function render(){
  stop();hint=false;armed=false;caseIndex=0;report=work[arcadeWorkKey(id,true)]===source()?inspectArcadeLearning(id,source()):null;
  root.innerHTML=`<section class="start-lesson" data-kind="${isOutput()?'output':'game'}"><nav class="page-trail"><a data-action="open-guide" href="${esc(urls.guide)}">${esc(pathText.backGuide)}</a><span aria-hidden="true">/</span><span>${esc(pathText.beginnerTitle)}</span></nav><nav class="start-track" data-start-track aria-label="${esc(t.trackLabel)}"></nav><header class="start-goal"><p class="start-position">${esc(fill(t.position,{n:index()+1,total}))}</p><h1 id="learning-title" tabindex="-1">${esc(copy().title)}</h1><p class="start-task">${pixelIcon('goal')}<span>${say(copy().goal)}</span></p></header><div class="start-workbench"><form id="arcade-lesson-form" class="start-panel"><label class="start-panel-title" for="arcade-lesson-editor">${pixelIcon('code')}${esc(t.editor)}</label><textarea id="arcade-lesson-editor" rows="${rows()}" maxlength="4096" dir="ltr" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(source())}</textarea><div class="start-actions"><button class="btn btn-main" type="submit" data-arcade-lesson="run">${pixelIcon('run')}${esc(t.run)}</button><button class="start-quiet" type="button" data-arcade-lesson="hint" aria-expanded="false" aria-controls="arcade-lesson-hint">${pixelIcon('hint')}${esc(t.hint)}</button><button type="button" class="start-quiet" data-arcade-lesson="reset"></button><button type="button" class="start-quiet" data-arcade-lesson="cancel" hidden>${esc(t.cancel)}</button></div><p id="arcade-lesson-hint" data-arcade-lesson-hint hidden>${say(copy().hint)}</p></form><section class="start-panel" aria-labelledby="start-result-title"><h2 id="start-result-title" class="start-panel-title">${pixelIcon('screen')}${esc(t.output)}</h2><div data-arcade-lesson-result></div><p data-arcade-lesson-status role="status" aria-live="polite"></p><pre data-arcade-lesson-error dir="ltr" hidden></pre><p data-learning-reflection hidden></p><p data-arcade-lesson-save role="status"></p><button class="btn btn-main" type="button" data-arcade-lesson="next" hidden>${esc(t.next)}${pixelIcon('next')}</button><div data-arcade-lesson-complete hidden><p data-arcade-lesson-all hidden>${esc(t.complete)}</p><a class="btn btn-main" data-action="open-advance" href="${esc(urls.advance)}">${esc(t.continueCourse)}${pixelIcon('next')}</a><a class="btn btn-side" data-action="open-play" href="${esc(urls.play)}">${esc(t.play)}</a></div></section></div>${explanation()}${pager()}</section>`;results();
 }
 function select(next){onReset();id=next;onSelect(id);render();const title=el('#learning-title');el('[data-start-track]').scrollIntoView({block:'start',behavior:'instant'});title.focus({preventScroll:true});}
 const input=event=>{if(event.target.id!=='arcade-lesson-editor')return;onReset();work[arcadeWorkKey(id)]=event.target.value;delete work[arcadeWorkKey(id,true)];verified.delete(id);report=null;armed=false;void persist();results();};
 const submit=event=>{if(event.target.id!=='arcade-lesson-form')return;event.preventDefault();report=inspectArcadeLearning(id,source());work[arcadeWorkKey(id,true)]=source();caseIndex=Math.max(0,report.cases.findIndex(item=>!item.ok));if(report.ok){verified.add(id);onPassed(id,source());}else verified.delete(id);void persist();results();if(matchMedia('(max-width:850px)').matches)el('#start-result-title').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});};
 const click=event=>{
  const target=event.target.closest('[data-learn-step],[data-arcade-lesson]'),step=target?.dataset.learnStep,action=target?.dataset.arcadeLesson;
  if(step){if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();if(step!==id&&arcadeLearningIds.includes(step))select(step);return;}
  if(action==='example')runExample();
  if(action==='hint'){hint=!hint;el('[data-arcade-lesson-hint]').hidden=!hint;el('[data-arcade-lesson="hint"]').setAttribute('aria-expanded',String(hint));}
  if(action==='replay')replay();
  if(action==='case'){caseIndex=Math.max(0,Math.min((report?.cases.length||1)-1,Number(target.dataset.case)||0));results();el(`[data-case="${caseIndex}"]`)?.focus({preventScroll:true});}
  if(action==='cancel'){armed=false;paintStatus();}
  if(action==='reset'){if(source()!==task().starter&&!armed){armed=true;paintStatus();return;}onReset();work[arcadeWorkKey(id)]=task().starter;delete work[arcadeWorkKey(id,true)];verified.delete(id);void persist();render();}
  if(action==='next'&&report?.ok&&!model.arcadeSaving&&!model.arcadeSaveFailed)select(arcadeLearningIds[index()+1]);
 };
 root.addEventListener('input',input);root.addEventListener('submit',submit);root.addEventListener('click',click);render();
 if(model.arcadeSavePromise)void model.arcadeSavePromise.finally(()=>{if(!disposed)paintStatus();});
 return {dispose(){disposed=true;stop();root.removeEventListener('input',input);root.removeEventListener('submit',submit);root.removeEventListener('click',click);}};
}
