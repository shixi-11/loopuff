import {messageSteps,messageStepIds,inspectMessage} from './message-learning.js';
import {sceneSize,loadScene,playScene} from './lamp-scene.js';
import {pixelIcon} from './pixel-icons.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prose=(text,values={})=>esc(String(text??'').replace(/\{(\w+)\}/g,(match,key)=>Object.hasOwn(values,key)?values[key]:match)).replace(/`([^`]+)`/g,'<code dir="ltr">$1</code>');

/** One exercise about messages: the learner's own run moves the picture. */
export function mountMessageLearning(root,{text:t,common:c,pathText,errors,model,initialStep,urls,onChange=()=>true,reduced={matches:false}}){
 const id=messageStepIds.includes(initialStep)?initialStep:messageStepIds[0],step=messageSteps.find(item=>item.id===id),copy=t.steps[id],key=`message:${id}`,goal=step.logs,values={goal:goal[0],run:c.run};
 let report=null,began=null,hint=false,armed=false,disposed=false,raf=0,drawn=-1,settled=false,said='';
 const el=selector=>root.querySelector(selector),source=()=>typeof model.drafts[key]==='string'?model.drafts[key]:step.starter;
 let loaded=false;const images=loadScene(()=>{loaded=true;drawn=-1;frame(performance.now());});
 const rows=()=>Math.max(4,Math.min(14,source().split('\n').length+1));

 function describe(moment){
  if(!report)return prose(source().trim()===step.starter.trim()?copy.predict:t.ready,values);
  if(!moment.done)return moment.beat?prose(t.beats[moment.beat.kind],{value:moment.beat.value}):'';
  return report.ok?prose(copy.reflect,values):'';
 }
 function frame(now){
  if(disposed||!loaded)return;
  const canvas=el('canvas');if(!canvas)return;
  const still=reduced.matches,at=began===null?null:still?Infinity:now-began;
  const moment=playScene(canvas.getContext('2d'),images,report?.run,at,now,goal,still);
  // The line that caused this movement is marked in the editor, and named under the picture.
  const line=moment.beat?source().slice(0,moment.beat.start).split('\n').length-1:-1,editor=el('.message-editor');
  editor.style.setProperty('--line',line);editor.toggleAttribute('data-marked',line>=0);
  const output=el('[data-message-output]');output.hidden=!moment.shown.length;output.lastElementChild.textContent=moment.shown.slice(-3).join('  ');
  const words=describe(moment);if(words!==said){said=words;const caption=el('[data-message-caption]');caption.innerHTML=words;caption.hidden=!words;}
  if(moment.done&&!settled){settled=true;verdict();}
 }
 // Pixel art moves in steps; twelve pictures a second is its natural pace.
 function tick(now){if(disposed)return;raf=requestAnimationFrame(tick);const beat=Math.floor(now/80);if(beat===drawn||document.hidden)return;drawn=beat;frame(now);}
 function verdict(){
  const status=el('[data-message-status]'),outcome=report?.outcome;
  const words=!report||!settled?'':outcome==='passed'?copy.passed||t.outcomes.passed:outcome==='error'?(report.code==='syntax'?prose(c.syntaxAt,{n:(report.position??0)+1}):esc(errors[report.code==='name'?'nameError':report.code]||errors.limit)):prose(t.outcomes[outcome],{...values,value:report.run.state.held??report.run.state.box[0]});
  status.hidden=!words;status.dataset.passed=String(!!report?.ok);status.innerHTML=words?`${pixelIcon(report.ok?'done':outcome==='waiting'?'waiting':'retry')}<span>${words}</span>`:'';
  const at=report&&settled&&report.code?Math.min(source().length,Math.max(0,report.position??0)):null,mark=el('[data-message-error]');mark.hidden=at===null;
  if(at!==null){const all=source(),from=all.lastIndexOf('\n',at-1)+1,to=(all+'\n').indexOf('\n',at);mark.innerHTML=esc(all.slice(from,at))+`<mark>${esc(all.slice(at,Math.min(to,at+1))||' ')}</mark>`+esc(all.slice(at+1,to));}
  el('[data-message=replay]').hidden=!report||!settled||!report.run.beats.length||reduced.matches;
  el('[data-message=run]').className=report?.ok&&settled?'start-secondary':'primary';
  const next=el('[data-message-next]');if(next)next.hidden=!(report?.ok&&settled);
  el('canvas').setAttribute('aria-label',(!report?t.scene.idle:t.scene[outcome]||t.scene.idle).replaceAll('{goal}',goal[0]).replaceAll('{value}',report?.run.state.held??report?.run.state.box[0]??''));
 }
 function start(){began=performance.now();settled=false;said='';verdict();frame(began);}
 function reset(){el('[data-message=reset]').innerHTML=pixelIcon('reset')+esc(armed?c.confirmReset:c.reset);el('[data-message=cancel]').hidden=!armed;}
 const place=pathText?`<nav class="page-trail"><a data-action="open-guide" href="${esc(urls.guide)}">${esc(pathText.backGuide)}</a><span aria-hidden="true">/</span><span>${esc(t.title)}</span></nav>`:'';
 root.innerHTML=`<section class="start-lesson message-lesson">${place}<header class="start-goal"><h1 id="learning-title" tabindex="-1">${esc(copy.title)}</h1><p class="start-task">${pixelIcon('goal')}<span>${prose(copy.goal,values)}</span></p></header><div class="message-workbench"><section class="message-picture" aria-label="${esc(t.picture)}"><div class="message-stage"><canvas width="${sceneSize.width*sceneSize.scale}" height="${sceneSize.height*sceneSize.scale}" role="img"></canvas><p class="message-output" data-message-output aria-hidden="true" hidden><span>${esc(c.output)}</span><output dir="ltr"></output></p></div><div class="message-words"><p data-message-status data-arcade-lesson-status role="status" aria-live="polite" hidden></p><p class="message-caption" data-message-caption></p><pre data-message-error data-arcade-lesson-error dir="ltr" hidden></pre></div><div class="start-actions">${urls.next?`<a class="primary" data-message-next href="${esc(urls.next)}" hidden>${esc(c.next)}${pixelIcon('next')}</a>`:''}<button type="button" class="start-quiet" data-message="replay" hidden>${pixelIcon('run')}${esc(c.replay)}</button></div></section><form class="start-panel" id="message-form"><label class="start-panel-title" for="message-source">${pixelIcon('code')}${esc(c.editor)}</label><div class="message-editor"><textarea id="message-source" rows="${rows()}" maxlength="4096" dir="ltr" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(source())}</textarea></div><div class="start-actions"><button class="primary" type="submit" data-message="run">${pixelIcon('run')}${esc(c.run)}</button><button class="start-quiet" type="button" data-message="hint" aria-expanded="false" aria-controls="message-hint">${pixelIcon('hint')}${esc(c.hint)}</button><button type="button" class="start-quiet" data-message="reset"></button><button type="button" class="start-quiet" data-message="cancel" hidden>${esc(c.cancel)}</button></div><p id="message-hint" data-arcade-lesson-hint hidden>${prose(copy.hint,values)}</p></form></div><section class="start-explain" aria-labelledby="message-example"><h2 id="message-example">${pixelIcon('book')}${esc(c.exampleTitle)}</h2><div class="start-example"><pre dir="ltr">${esc(step.example)}</pre><dl class="start-parts">${step.parts.map((code,i)=>`<div><dt><code dir="ltr">${esc(code)}</code></dt><dd>${prose(copy.parts[i])}</dd></div>`).join('')}</dl></div><p class="message-runner">${esc(t.runner)}</p></section></section>`;
 reset();verdict();if(reduced.matches)frame(performance.now());else raf=requestAnimationFrame(tick);
 const input=event=>{if(event.target.id!=='message-source')return;model.drafts[key]=event.target.value;event.target.rows=rows();report=null;began=null;settled=false;armed=false;reset();verdict();void onChange();if(reduced.matches)frame(performance.now());};
 const submit=event=>{if(event.target.id!=='message-form')return;event.preventDefault();report=inspectMessage(id,source());start();el('canvas').scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});};
 const click=event=>{
  const action=event.target.closest('[data-message]')?.dataset.message;
  if(action==='hint'){hint=!hint;el('#message-hint').hidden=!hint;el('[data-message=hint]').setAttribute('aria-expanded',String(hint));}
  if(action==='replay'){start();el('#learning-title').focus({preventScroll:true});}
  if(action==='cancel'){armed=false;reset();}
  if(action==='reset'){if(source()!==step.starter&&!armed){armed=true;reset();return;}delete model.drafts[key];el('#message-source').value=step.starter;el('#message-source').rows=rows();report=null;began=null;settled=false;armed=false;reset();verdict();void onChange();if(reduced.matches)frame(performance.now());}
 };
 root.addEventListener('input',input);root.addEventListener('submit',submit);root.addEventListener('click',click);
 return {dispose(){disposed=true;cancelAnimationFrame(raf);root.removeEventListener('input',input);root.removeEventListener('submit',submit);root.removeEventListener('click',click);}};
}
