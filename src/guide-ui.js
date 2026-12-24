import {mountCausalExperiment} from './causal-experiments-ui.js';
import {beginnerConcept,guideFirstStep} from './beginner.js';
import {guideStations,executeGuide,comparisonPrograms,comparisonSources} from './guide.js';
import {course} from './course.js';
import {readPrediction,comparePrediction} from './guide-prediction.js';
import {stackComparison,bindStackComparison} from './stack-compare.js';
import {pixelIcon} from './pixel-icons.js';
const plain=label=>String(label).replace(/\s*[↗→]\s*$/,'');
const explorerUrl=new URL('../assets/mark.svg',import.meta.url).href;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mountGuide(root,{teaching,text,rewriteText,legacy,errors,ui,model,pathText,compare=false,urls,reduced,beginner,experimentText,onChange=()=>{}}){
 let timer=null,disposed=false,experiment=null;
 model.selected=guideStations.some(s=>s.id===model.selected)?model.selected:'signal';model.drafts??={};model.reports??={};model.predictions??={};
 const station=()=>guideStations.find(s=>s.id===model.selected),copy=()=>text.stations[guideStations.indexOf(station())];
 // What the pages do not show by running: how text becomes instructions, and where Tolang is used.
 const background=[legacy[1],legacy[4]];
 const source=()=>model.drafts[model.selected]??station().source;
 const rewriteUrl=id=>urls.lesson(id)+(urls.lesson(id).includes('?')?'&':'?')+'practice=rewrite';
 const independentUrl=id=>urls.lesson(id)+(urls.lesson(id).includes('?')?'&':'?')+'practice=independent';
 const currentReport=()=>{const report=model.reports[model.selected];return report?.source===source()?report:null;};
 const prediction=()=>model.predictions[model.selected]??{raw:'',silent:false};
 const stop=()=>{clearTimeout(timer);timer=null;};
 function render(){
  stop();experiment?.dispose();experiment=null;const s=station(),c=copy(),report=currentReport(),count=report?.ok?report.result.logs.length:0;
  
  model.cursor=Math.max(0,Math.min(model.cursor||0,Math.max(0,count-1)));
  root.innerHTML=!compare?library(s):`<nav class="page-trail" aria-label="${esc(ui.navigation)}"><a href="${urls.home}">${esc(ui.navHome)}</a><span aria-hidden="true">/</span><a href="${urls.guide}">${esc(ui.navGuide)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(text.compareTitle)}</span></nav><section class="guide-studio guide-compare"><header class="guide-heading"><div><span class="eyebrow">${esc(text.compareTag)}</span><h1 id="learning-title">${esc(text.compareTitle)}</h1><p>${esc(text.compareIntro)}</p></div><a class="guide-crosslink" href="${urls.guide}">${esc(text.beginner)} <span aria-hidden="true">↗</span></a></header>${text.stack?stackComparison(text.stack,model):''}<div class="guide-tools"><a class="guide-map-link" data-action="open-check" href="${esc(urls.check)}">${esc(urls.checkLabel)}</a><a class="guide-map-link" data-action="open-map" href="${esc(urls.map)}">${esc(urls.mapLabel)}</a></div><nav class="guide-concepts" aria-label="${esc(text.map)}">${guideStations.map((item,i)=>`<button type="button" data-concept="${item.id}" aria-pressed="${s.id===item.id}"><span aria-hidden="true">${String(i+1).padStart(2,'0')}</span>${esc(text.stations[i].title)}</button>`).join('')}</nav><div class="guide-workbench"><section class="guide-observation" aria-labelledby="guide-world-title"><header><span class="eyebrow">${esc(text.scene)}</span><h2 id="guide-world-title">${esc(c.title)}</h2><p>${esc(c.prompt)}</p></header><div class="guide-world" dir="ltr"><div class="guide-orbit" aria-hidden="true"></div><img src="${explorerUrl}" alt="" class="guide-explorer"><div class="guide-beacons" aria-label="${esc(text.output)}"></div><span class="guide-world-caption">${esc(text.sceneRule)}</span></div><div class="guide-log-controls"><h3>${esc(text.output)}</h3><div><button type="button" class="btn btn-icon" data-guide="prev" aria-label="${esc(text.previous)}">${pixelIcon('previous')}</button><bdi id="guide-frame" dir="ltr"></bdi><button type="button" class="btn btn-icon" data-guide="next" aria-label="${esc(text.next)}">${pixelIcon('next')}</button><button type="button" class="btn btn-text" data-guide="replay">${esc(text.replay)}</button></div></div><ol class="guide-log" dir="ltr"></ol><p class="guide-state" role="status" aria-live="polite"></p></section><section class="guide-code"><form id="guide-form"><div class="guide-code-heading"><label for="guide-editor">${esc(text.editor)}</label><button type="button" class="btn btn-text" data-guide="reset">${esc(text.reset)}</button></div><textarea id="guide-editor" dir="ltr" rows="${Math.max(5,Math.min(11,source().split('\n').length+1))}" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="4096">${esc(source())}</textarea><div class="guide-run-row"><button type="submit" class="btn btn-main">${pixelIcon('run')}${esc(text.run)}</button></div><details class="guide-prediction" open><summary>${esc(text.prediction.label)}</summary><label for="guide-prediction">${esc(text.prediction.label)}</label><p id="guide-prediction-help">${esc(text.prediction.help)}</p><textarea id="guide-prediction" dir="ltr" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="4096" aria-describedby="guide-prediction-help"${prediction().silent?' disabled':''}>${esc(prediction().raw)}</textarea><label class="guide-silent"><input type="checkbox" id="guide-silent"${prediction().silent?' checked':''}>${esc(text.prediction.silent)}</label><div class="guide-prediction-result" role="status" aria-live="polite"></div></details></form><p class="guide-try">${esc(c.try)}</p><details class="guide-execution" open><summary>${esc(text.sourceStep)}</summary><pre dir="ltr" class="guide-source"></pre></details><a class="guide-practice" href="${independentUrl(s.id)}">${esc(text.practice)}</a></section></div>${comparison()}</section>`;
  if(!compare&&['function','join'].includes(s.id))experiment=mountCausalExperiment(root.querySelector('[data-guide-causal]'),{kind:s.id,text:experimentText,ownLabel:text.editor,ownUrl:urls.guide+'#guide-editor',errors,model});
  if(compare&&text.stack)bindStackComparison(root,text.stack,model);
  if(compare){const current=root.querySelector('.page-trail [aria-current]');current.previousElementSibling.remove();current.remove();}
  for(const link of root.querySelectorAll('a[href]')){
   const href=link.getAttribute('href');
   if(href===urls.home)link.dataset.action='home';
   else if(href===urls.guide)link.dataset.action='open-guide';
   else if(href===urls.compare)link.dataset.action='open-compare';
   else if(href===urls.dispatch)link.dataset.action='open-dispatch';
   else if(href===independentUrl(s.id)||href===rewriteUrl(s.id)){link.dataset.lesson=course.findIndex(item=>item.id===s.id);link.dataset.practice||='true';}
  }
  root.querySelector('.guide-state').id='guide-status';root.querySelector('#guide-editor').setAttribute('aria-describedby','guide-status');
  paint();
  const nav=root.querySelector('.guide-concepts'),box=nav.getBoundingClientRect();
  if(nav.scrollWidth>nav.clientWidth&&box.top>=0&&box.bottom<=innerHeight)nav.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'center'});
 }
 // The front page: eight concepts, a program to change, what it means and what it prints.
 function library(s){
  const concept=beginnerConcept(beginner,s.id),p=prediction();
  return `<section class="guide-studio guide-library" aria-labelledby="guide-library-title"><h2 id="guide-library-title" class="hub-section-title">${esc(beginner.more)}</h2><div class="guide-catalog"><nav class="guide-concepts" aria-label="${esc(text.map)}">${guideStations.map((item,i)=>`<button type="button" class="pick" data-concept="${item.id}" aria-pressed="${s.id===item.id}">${esc(text.stations[i].title)}</button>`).join('')}</nav></div>${['function','join'].includes(s.id)?'<div data-guide-causal></div>':''}
<div class="library-bench"><section class="guide-code"><form id="guide-form"><div class="guide-code-heading"><label for="guide-editor">${esc(text.editor)}</label><button type="button" class="btn btn-text" data-guide="reset">${esc(text.reset)}</button></div><textarea id="guide-editor" dir="ltr" rows="${Math.max(5,Math.min(11,source().split('\n').length+1))}" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="4096">${esc(source())}</textarea><div class="guide-run-row"><button type="submit" class="btn btn-side">${pixelIcon('run')}${esc(text.run)}</button><p class="guide-first-step" data-guide-first-step></p></div><details class="guide-prediction" open><summary>${esc(text.prediction.label)}</summary><p id="guide-prediction-help">${esc(text.prediction.help)}</p><textarea id="guide-prediction" dir="ltr" rows="2" aria-label="${esc(text.prediction.label)}" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="4096" aria-describedby="guide-prediction-help"${p.silent?' disabled':''}>${esc(p.raw)}</textarea><label class="guide-silent"><input type="checkbox" id="guide-silent"${p.silent?' checked':''}>${esc(text.prediction.silent)}</label><div class="guide-prediction-result" role="status" aria-live="polite"></div></details></form></section>
<section class="guide-observation" aria-labelledby="guide-world-title"><h3 id="guide-world-title">${esc(concept.term)}</h3><p>${esc(concept.read)}</p><p class="guide-try">${esc(copy().try)}</p><div class="guide-log-controls"><h4>${esc(text.output)}</h4><div><button type="button" class="btn btn-icon" data-guide="prev" aria-label="${esc(text.previous)}">${pixelIcon('previous')}</button><bdi id="guide-frame" dir="ltr"></bdi><button type="button" class="btn btn-icon" data-guide="next" aria-label="${esc(text.next)}">${pixelIcon('next')}</button><button type="button" class="btn btn-icon" data-guide="replay" aria-label="${esc(text.replay)}">${pixelIcon('reset')}</button></div></div><ol class="guide-log" dir="ltr"></ol><p class="guide-state" role="status" aria-live="polite"></p><pre dir="ltr" class="guide-source"></pre><div class="btn-row"><button type="button" class="btn btn-side guide-forward" hidden data-guide-forward></button>${rewriteText?`<a class="btn btn-text guide-practice" data-practice="rewrite" href="${rewriteUrl(s.id)}">${esc(plain(rewriteText.guide))}</a>`:''}<a class="btn btn-text guide-practice" href="${independentUrl(s.id)}">${esc(text.practice)}</a></div></section></div></section>
<section class="library-background"><h2 class="hub-section-title">${esc(text.background)}</h2><div>${background.map(card=>`<article><h3>${esc(card.title)}</h3><p>${esc(card.text)}</p></article>`).join('')}</div><div class="btn-row"><a class="btn btn-text" href="${urls.compare}">${esc(text.compareTitle)}</a><a class="btn btn-text" data-action="open-check" href="${esc(urls.check)}">${esc(urls.checkLabel)}</a></div></section>`;
 }
 function comparison(){
  const programs=comparisonPrograms[station().id];
  return `<section class="language-comparison" aria-labelledby="comparison-title"><header><h2 id="comparison-title">${esc(text.sameIdea)}</h2><p>${esc(copy().meaning)}</p><p class="scope-note">${esc(text.comparisonScope)}</p></header>${programs?`<p class="comparison-output">${esc(text.output)}: <bdi dir="ltr">${esc(station().logs.join(' → '))}</bdi></p><div class="language-columns"><article><h3>Tolang</h3><pre dir="ltr">${esc(station().source)}</pre><a href="${independentUrl(station().id)}">${esc(text.practice)} ↗</a></article>${Object.entries(programs).map(([language,code])=>`<article><h3>${{python:'Python',javascript:'JavaScript',rust:'Rust'}[language]}</h3><pre dir="ltr">${esc(code)}</pre><a href="${comparisonSources[language]}" target="_blank" rel="noopener">${esc(text.reference)} ↗</a></article>`).join('')}</div>`:`<p class="guide-message-note">${esc(text.messageDifference)}</p>`}<aside class="guide-difference"><h3>${esc(text.difference)}</h3><p>${esc(copy().difference)}</p></aside><a class="guide-practice" href="${urls.dispatch}">${esc(text.transfer)} ↗</a></section>`;
 }
 function paint(){
  const report=currentReport(),ok=report?.ok,logs=ok?report.result.logs:[],cursor=model.cursor||0;
  const state=root.querySelector('.guide-state');
  if(!compare){
   root.querySelector('[data-guide-first-step]').textContent=guideFirstStep(beginner,station(),report);
   const next=guideStations[guideStations.indexOf(station())+1],forward=root.querySelector('[data-guide-forward]');
   forward.hidden=!next||!ok||!!report.result.waiting||!logs.length;
   if(next){forward.dataset.concept=next.id;forward.innerHTML=esc(beginnerConcept(beginner,next.id).term)+pixelIcon('next');}
   root.querySelector('.guide-try').hidden=station().id==='signal';
  }
  const errorKey=report?.code==='name'?'nameError':report?.code;
  const waiting=ok&&report.result.waiting>0;
  state.textContent=!report?text.ready:!ok?`${text.error}: ${errors[errorKey]||errors.syntax}${report.code==='syntax'?` ${report.position+1}.`:''}`:logs.length?`${text.frame} ${cursor+1} / ${logs.length} · ${logs[cursor]}${waiting?` · ${errors.waiting}`:''}`:waiting?errors.waiting:text.noOutput;
  const beacons=root.querySelector('.guide-beacons');
  if(beacons)beacons.innerHTML=logs.slice(Math.max(0,cursor-3),Math.max(0,cursor-3)+4).map((value,i)=>{const index=Math.max(0,cursor-3)+i;return `<div class="guide-beacon" data-active="${index===cursor}" data-past="${index<cursor}"><span>${esc(value)}</span><small>${String(index+1).padStart(2,'0')}</small></div>`;}).join('');
  root.querySelector('.guide-explorer')?.classList.toggle('has-signal',logs.length>0);
  const list=root.querySelector('.guide-log'),entries=[...list.querySelectorAll('code')];
  if(entries.length!==logs.length||entries.some((node,i)=>node.textContent!==logs[i]))list.innerHTML=logs.map((value,i)=>`<li><button type="button" data-frame="${i}"><span>${String(i+1).padStart(2,'0')}</span><code>${esc(value)}</code></button></li>`).join('');
  for(const button of list.querySelectorAll('button')){if(Number(button.dataset.frame)===cursor)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');}
  root.querySelector('#guide-frame').textContent=logs.length?`${cursor+1} / ${logs.length}`:'0 / 0';
  for(const action of ['prev','next','replay'])root.querySelector(`[data-guide="${action}"]`).disabled=!logs.length||(action==='prev'&&cursor===0)||(action==='next'&&cursor===logs.length-1);
  const p=prediction(),predicted=readPrediction(p.raw,p.silent),comparison=comparePrediction(report?.prediction??null,report),feedback=root.querySelector('.guide-prediction-result');
  const changed=report&&JSON.stringify(predicted)!==JSON.stringify(report.prediction??null);
  const kind=changed?'changed':comparison?.kind;
  feedback.dataset.kind=kind||'ready';
  const message=kind==='matched'&&!comparison.count?text.prediction.silentMatched:text.prediction[kind]||text.prediction.ready;
  feedback.innerHTML=!kind?'':'<p>'+esc(message.replace('{number}',String((comparison?.index??0)+1)))+'</p>'+(kind==='different'?'<dl><div><dt>'+esc(text.prediction.expected)+'</dt><dd><bdi dir="ltr">'+esc(comparison.expected??text.prediction.absent)+'</bdi></dd></div><div><dt>'+esc(text.prediction.actual)+'</dt><dd><bdi dir="ltr">'+esc(comparison.actual??text.prediction.absent)+'</bdi></dd></div></dl>':'');
  const output=ok?report.result.outputs[cursor]:null,program=source();
  root.querySelector('.guide-source').innerHTML=output?`${esc(program.slice(0,output.start))}<mark>${esc(program.slice(output.start,output.end))}</mark>${esc(program.slice(output.end))}`:esc(program);
  // One output needs no pointer to its line; several do.
  if(!compare)root.querySelector('.guide-source').hidden=logs.length<2;
 }
 function play(){
  stop();model.cursor=0;paint();
  if(reduced.matches||document.hidden)return;
  function next(){const count=currentReport()?.result?.logs.length||0;if(disposed||document.hidden||model.cursor>=count-1)return;model.cursor++;paint();timer=setTimeout(next,850);}
  timer=setTimeout(next,850);
 }
 function click(event){
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.concept){model.selected=button.dataset.concept;model.cursor=0;onChange();render();if(!compare&&['function','join'].includes(model.selected)){root.querySelector('#causal-a').focus({preventScroll:true});root.querySelector('.causal-experiment').scrollIntoView({block:'start',behavior:'instant'});}else root.querySelector('#guide-editor').focus();return;}
  if(button.dataset.frame!==undefined){stop();model.cursor=Number(button.dataset.frame);paint();return;}
  const action=button.dataset.guide;if(!action)return;
  if(action==='begin'){const editor=root.querySelector('#guide-editor');editor.focus({preventScroll:true});editor.scrollIntoView({block:'center',behavior:'instant'});return;}
  if(action==='reset'){delete model.drafts[model.selected];delete model.reports[model.selected];delete model.predictions[model.selected];model.cursor=0;onChange();render();root.querySelector('#guide-editor').focus();return;}
  if(action==='replay'){play();return;}
  stop();if(action==='prev')model.cursor--;if(action==='next')model.cursor++;paint();
 }
 function submit(event){if(event.target.id!=='guide-form')return;event.preventDefault();model.drafts[model.selected]=root.querySelector('#guide-editor').value;onChange();model.reports[model.selected]={...executeGuide(source()),prediction:readPrediction(prediction().raw,prediction().silent)};play();if(currentReport()?.prediction!==null)root.querySelector('.guide-prediction').open=true;if(matchMedia('(max-width:560px)').matches){const report=currentReport(),target=report.prediction!==null&&report.ok&&!report.result.waiting?'.guide-prediction-result':'.guide-observation';root.querySelector(target).scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});}}
 function input(event){
  if(event.target.id==='guide-prediction'||event.target.id==='guide-silent'){
   const p=prediction();model.predictions[model.selected]={raw:event.target.id==='guide-prediction'?event.target.value:p.raw,silent:event.target.id==='guide-silent'?event.target.checked:p.silent};
   root.querySelector('#guide-prediction').disabled=prediction().silent;paint();return;
  }
  if(event.target.id!=='guide-editor')return;stop();model.drafts[model.selected]=event.target.value;delete model.reports[model.selected];model.cursor=0;onChange();paint();}
 function focus(event){if(event.target.closest('.guide-log'))stop();}
 function hidden(){if(document.hidden)stop();}
 root.addEventListener('click',click);root.addEventListener('submit',submit);root.addEventListener('input',input);root.addEventListener('focusin',focus);document.addEventListener('visibilitychange',hidden);render();
 return {dispose(){disposed=true;stop();experiment?.dispose();root.removeEventListener('click',click);root.removeEventListener('submit',submit);root.removeEventListener('input',input);root.removeEventListener('focusin',focus);document.removeEventListener('visibilitychange',hidden);}};
}
