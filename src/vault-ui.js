import {pixelIcon} from './pixel-icons.js';
import {vaultFirstStep} from './beginner.js';
import { newVault, restoreVault, vaultPuzzle, inspectVault, submitVault, advanceVault, replayVault } from './vault.js';
import {progressStorage,browserStorage} from './save-data.js';

const key='loopuff-vault-v1';
const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const box=(x,y,w,h,fill)=>`<path fill="${fill}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`;
// The strongroom on a 96 by 64 grid: a brick wall, three lamps, and a door that slides into the wall.
export function vaultScene(){
  const bricks=Array.from({length:8},(_,row)=>Array.from({length:7},(_,i)=>box(i*16-(row%2?8:0)+1,row*7,14,6,(row*3+i)%4?'#0d222b':'#102a34')).join('')).join('');
  const coins=[[38,43],[45,43],[52,43],[41,38],[48,38],[45,33]].map(([x,y])=>box(x,y,6,4,'#e8b85c')+box(x,y,6,1,'#ffdf9a')+box(x,y+3,6,1,'#9a6227')).join('');
  const door=box(30,12,36,36,'#0a1a22')+box(31,13,34,34,'#41686c')+box(33,15,30,30,'#25505b')+box(33,15,30,2,'#688c89')+box(33,43,30,2,'#17343e')+[[35,18],[59,18],[35,40],[59,40]].map(([x,y])=>box(x,y,2,2,'#9fb5b1')).join('')+box(38,22,20,16,'#0a1a22')+box(39,23,18,14,'#071722');
  return `<svg viewBox="0 0 96 64" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid slice">${box(0,0,96,64,'#0a1a22')}${bricks}${box(0,56,96,8,'#132b34')}${box(0,56,96,1,'#284b53')}${box(26,8,44,48,'#0a1a22')}${box(27,9,42,46,'#1b3a44')}${box(27,9,42,1,'#41686c')}${box(30,12,36,36,'#050f15')}<g class="vault-coins">${coins}${box(34,47,28,1,'#9a6227')}</g><g class="vault-door">${door}</g><g class="vault-lamps">${[40,46,52].map(x=>`<path d="M${x} 4h4v2h-4z"/>`).join('')}</g></svg>`;
}
const freshSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
export function loadVault(){try{return restoreVault(JSON.parse(browserStorage().getItem(key)),freshSeed());}catch{return newVault(freshSeed());}}
export function mountVault(root,{text:t,errors,reduced,beginner}){
  const state=loadVault();let timers=[],disposed=false;
  const persist=async()=>{try{const raw=JSON.stringify(state);await progressStorage().write(()=>browserStorage().setItem(key,raw));}catch{const status=root.querySelector('[data-vault-status]');if(status)status.textContent=t.noSave;}};
  const cancel=()=>{for(const timer of timers)clearTimeout(timer);timers=[];};
  function render(){
    cancel();
    const p=vaultPuzzle(state.seed,state.stage),s=t.stages[state.stage];
    const source=state.drafts[state.stage]||(!state.submitted?p.starter:'');
    // A cleared empty editor must stay empty across locale changes and reloads.
    const draft=state.edited?.includes(state.stage)?state.drafts[state.stage]:source;
    const report=state.submitted===draft&&draft?inspectVault(state,draft):null;
    root.innerHTML=`<section class="vault-mission">
      <header class="vault-heading"><h1 id="learning-title">${html(t.title)}</h1><p class="page-lead">${html(t.intro)}</p></header>
      <ol class="step-path">${t.stages.map((item,i)=>`<li ${i===state.stage?'aria-current="step"':''} data-cleared="${state.cleared.includes(i)}">${state.cleared.includes(i)?pixelIcon('done'):`<bdi dir="ltr">${i+1}</bdi>`}<span>${html(item.title)}</span></li>`).join('')}</ol>
      <div class="bench"><section class="vault-console">
        <h2>${html(s.title)}</h2><p>${html(s.task.replaceAll('{a}',p.a).replaceAll('{b}',p.b).replaceAll('{c}',p.c))}</p>
        <div class="vault-clues" dir="ltr"><span><small>A</small>${p.a}</span><span><small>B</small>${p.b}</span>${state.stage===2?`<span><small>C</small>${p.c}</span>`:''}</div>
        <form data-vault-form><label class="field-label" for="vault-editor">${html(t.editor)}</label><textarea id="vault-editor" class="practice-editor editor" rows="6" maxlength="4096" dir="ltr" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="vault-first-step">${html(draft)}</textarea><p id="vault-first-step" class="vault-first-step">${html(vaultFirstStep(beginner,p,draft))}</p><div class="btn-row"><button class="btn btn-main" data-vault-run type="submit">${pixelIcon('run')}${html(t.run)}</button><button class="btn btn-text" type="button" data-vault-action="reset">${html(t.reset)}</button></div></form>
        <details class="vault-help" open><summary>${html(t.help)}</summary><p>${html(s.hint)}</p><pre dir="ltr">${html(p.example)}</pre><p>${html(t.meaning)}</p></details>
      </section><section class="vault-observation" aria-label="${html(t.scene)}">
        <div class="vault-theatre" data-vault-scene data-state="idle" aria-hidden="true">${vaultScene()}<span class="vault-dial" data-vault-dial>—</span></div>
        <div class="vault-receivers" aria-label="${html(t.receivers)}" dir="ltr">${p.goal.logs.map((value,i)=>`<span data-receiver="${i}"><small>${html(value)}</small><b>—</b></span>`).join('')}</div>
        <div class="vault-feedback" data-vault-feedback data-kind="idle" role="status" aria-live="polite"><strong data-vault-status>${html(t.ready)}</strong><p data-vault-detail>${html(t.signalRule)}</p><div data-vault-output hidden><span>${html(t.output)}</span><code dir="ltr"></code></div></div>
        <div class="vault-next" data-vault-next hidden><button class="btn btn-main" type="button" data-vault-action="next">${pixelIcon('next')}${html(state.stage===2?t.replay:t.next)}</button><p>${html(state.stage===2?t.allDone:s.learned)}</p></div>
      </section></div></section>`;
    if(report)present(report,false);
  }
  function present(report,animate){
    cancel();const scene=root.querySelector('[data-vault-scene]'),feedback=root.querySelector('[data-vault-feedback]'),status=root.querySelector('[data-vault-status]'),detail=root.querySelector('[data-vault-detail]'),output=root.querySelector('[data-vault-output]');
    const finish=()=>{
      if(disposed)return;
      scene.dataset.state=report.ok?'open':'retry';feedback.dataset.kind=report.ok?'success':'retry';
      status.textContent=report.ok?(state.stage===2?t.complete:t.opened):report.result?.waiting?t.fixCode:report.result?t.mismatch:t.fixCode;if(report.earned)status.insertAdjacentHTML('beforeend',` +${html(report.earned)} ${pixelIcon('coin')}`);
      detail.textContent=report.result?.waiting?errors.waiting:report.ok?t.stages[state.stage].learned:report.result?t.compare.replace('{expected}', '\u2066'+report.expected.join(', ')+'\u2069'):errors[report.code==='name'?'nameError':report.code]||errors.limit;
      root.querySelector('[data-vault-next]').hidden=!report.ok;
      root.querySelector('[data-vault-run]').disabled=false;
    };
    output.hidden=!report.result;output.querySelector('code').textContent=report.actual.slice(0,8).join(', ')||(report.result?t.noOutput:'');
    const frames=report.actual.slice(0,report.expected.length+1);
    function frame(value,i){
      root.querySelector('[data-vault-dial]').textContent=value;
      const receiver=root.querySelector(`[data-receiver="${i}"]`);
      if(receiver){receiver.querySelector('b').textContent=value;receiver.dataset.match=String(value===report.expected[i]);}
    }
    if(animate&&!reduced.matches&&frames.length){
      root.querySelector('[data-vault-next]').hidden=true;
      scene.dataset.state='running';status.textContent=t.running;detail.textContent=t.signalRule;root.querySelector('[data-vault-run]').disabled=true;
      frames.forEach((value,i)=>timers.push(setTimeout(()=>frame(value,i),250+i*550)));
      timers.push(setTimeout(finish,350+frames.length*550));
    }else{frames.forEach(frame);finish();}
  }
  function onInput(event){
    if(event.target.id!=='vault-editor')return;
    cancel();state.drafts[state.stage]=event.target.value;state.submitted=null;
    root.querySelector('.vault-first-step').textContent=vaultFirstStep(beginner,vaultPuzzle(state.seed,state.stage),event.target.value);
    if(!state.edited)state.edited=[];if(!state.edited.includes(state.stage))state.edited.push(state.stage);
    root.querySelector('[data-vault-run]').disabled=false;
    root.querySelector('[data-vault-scene]').dataset.state='idle';root.querySelector('[data-vault-dial]').textContent='—';
    for(const el of root.querySelectorAll('[data-receiver]')){el.querySelector('b').textContent='—';delete el.dataset.match;}
    root.querySelector('[data-vault-feedback]').dataset.kind='idle';root.querySelector('[data-vault-status]').textContent=t.changed;root.querySelector('[data-vault-detail]').textContent=t.signalRule;
    root.querySelector('[data-vault-output]').hidden=true;root.querySelector('[data-vault-next]').hidden=true;persist();
  }
  function onSubmit(event){if(!event.target.matches('[data-vault-form]'))return;event.preventDefault();const source=root.querySelector('#vault-editor').value;const report=submitVault(state,source);persist();render();present(report,true);}
  function onClick(event){
    const action=event.target.closest('[data-vault-action]')?.dataset.vaultAction;if(!action)return;
    if(action==='reset'){state.drafts[state.stage]=vaultPuzzle(state.seed,state.stage).starter;state.edited=(state.edited||[]).filter(i=>i!==state.stage);state.submitted=null;}
    if(action==='next'){
      if(state.stage===2){if(!state.submitted||!inspectVault(state,state.submitted).ok)return;const next=replayVault(state,freshSeed());Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,next);}
      else if(!advanceVault(state))return;
    }
    persist();render();root.querySelector('#vault-editor').focus({preventScroll:true});
  }
  root.addEventListener('input',onInput);root.addEventListener('submit',onSubmit);root.addEventListener('click',onClick);render();
  return {dispose(){disposed=true;cancel();root.removeEventListener('input',onInput);root.removeEventListener('submit',onSubmit);root.removeEventListener('click',onClick);}};
}
