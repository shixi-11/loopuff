import {pixelIcon} from './pixel-icons.js';
import {vaultFirstStep} from './beginner.js';
import { newVault, restoreVault, vaultPuzzle, inspectVault, submitVault, advanceVault, replayVault } from './vault.js';
import {progressStorage,browserStorage} from './save-data.js';

const key='loopuff-vault-v1';
const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const box=(x,y,w,h,fill)=>`<path fill="${fill}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`;
const spans=(cx,cy,r)=>Array.from({length:r*2},(_,row)=>{const dy=row+.5-r,half=Math.round(Math.sqrt(r*r-dy*dy));return `M${cx-half} ${cy-r+row}h${half*2}v1h-${half*2}z`;}).join('');
const disc=(cx,cy,r,fill)=>`<path fill="${fill}" d="${spans(cx,cy,r)}"/>`;
// The strongroom on a 160 by 100 grid: a brick wall, three lamps, and a round door that rolls aside.
export function vaultScene(){
  const cx=80,cy=48;
  const bricks=Array.from({length:11},(_,row)=>Array.from({length:12},(_,i)=>{const x=i*16-(row%2?16:8),y=row*8,shade=(row*5+i*3)%7;return box(x,y,15,7,shade<2?'#17343e':shade<4?'#132b34':'#10242d')+box(x,y,15,1,shade<2?'#284b53':'#1b3a44');}).join('')).join('');
  const bolts=(r,size,fill)=>Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return box(Math.round(cx+Math.cos(a)*r)-1,Math.round(cy+Math.sin(a)*r)-1,size,size,fill);}).join('');
  const coins=Array.from({length:6},(_,row)=>Array.from({length:9-row},(_,i)=>{const x=cx-(9-row)*4+i*8,y=70-row*4;return box(x,y,7,3,'#e8b85c')+box(x,y,7,1,'#ffdf9a')+box(x,y+2,7,1,'#9a6227');}).join('')).join('');
  const spokes=[[-1,-26,2,52],[-26,-1,52,2]].map(([x,y,w,h])=>box(cx+x,cy+y,w,h,'#9fb5b1')).join('')+Array.from({length:19},(_,i)=>box(cx-19+i*2,cy-19+i*2,2,2,'#688c89')+box(cx+17-i*2,cy-19+i*2,2,2,'#688c89')).join('');
  const door=disc(cx,cy,33,'#0a1a22')+disc(cx,cy,32,'#41686c')+disc(cx+1,cy+1,30,'#1b3a44')+disc(cx,cy,29,'#25505b')+bolts(27,2,'#9fb5b1')+disc(cx,cy,23,'#17343e')+spokes+disc(cx,cy,16,'#0a1a22')+disc(cx,cy,15,'#688c89')+disc(cx,cy,13,'#071722');
  return `<svg viewBox="0 0 160 100" shape-rendering="crispEdges">${box(0,0,160,100,'#0a1a22')}${bricks}${box(0,86,160,14,'#17343e')}${box(0,86,160,1,'#41686c')}${Array.from({length:8},(_,i)=>box(i*22-6,90+(i%2)*4,14,1,'#10242d')).join('')}${disc(cx,cy,41,'#0a1a22')}${disc(cx,cy,39,'#284b53')}${disc(cx,cy,37,'#1b3a44')}${bolts(38,2,'#688c89')}${disc(cx,cy,34,'#050f15')}<g class="vault-coins">${coins}</g><g class="vault-door">${door}</g><g class="vault-lamps">${[68,78,88].map(x=>box(x-1,1,6,5,'#0a1a22')+`<path class="vault-lamp" d="M${x} 2h4v3h-4z"/>`).join('')}</g></svg>`;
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
        <form data-vault-form><label class="field-label" for="vault-editor">${html(t.editor)}</label><textarea id="vault-editor" class="practice-editor editor" rows="4" maxlength="4096" dir="ltr" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="vault-first-step">${html(draft)}</textarea><p id="vault-first-step" class="vault-first-step">${html(vaultFirstStep(beginner,p,draft))}</p><div class="btn-row"><button class="btn btn-main" data-vault-run type="submit">${pixelIcon('run')}${html(t.run)}</button><button class="btn btn-text" type="button" data-vault-action="reset">${html(t.reset)}</button></div></form>
        <details class="vault-help"><summary>${html(t.help)}</summary><p>${html(s.hint)}</p><pre dir="ltr">${html(p.example)}</pre><p>${html(t.meaning)}</p></details>
      </section><section class="vault-observation" aria-label="${html(t.scene)}">
        <div class="vault-theatre" data-vault-scene data-state="idle" aria-hidden="true">${vaultScene()}<span class="vault-dial" data-vault-dial>—</span></div>
        <div class="vault-receivers" aria-label="${html(t.receivers)}" dir="ltr">${p.goal.logs.map((value,i)=>`<span data-receiver="${i}"><small>${pixelIcon('goal')}${html(value)}</small><b>—</b></span>`).join('')}</div>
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
