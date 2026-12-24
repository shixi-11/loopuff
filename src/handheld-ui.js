import {pixelIcon} from './pixel-icons.js';
import {playSound,gameCue,summarizeWorld} from './sfx.js';
import {arcadeTickUs,arcadeActionCooldown} from './arcade-protocol.js';
import {cartridges,gameCommands,newHandheld,handheldInput,compileHandheld,applyHandheld} from './handheld.js';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clock=ms=>`${Math.floor(ms/60000).toString().padStart(2,'0')}:${Math.floor(ms/1000)%60<10?'0':''}${Math.floor(ms/1000)%60}`;
/** Arrow keys named in the help text are drawn, like every other icon. */
export const arrowIcons={'←':'key-left','→':'key-right','↑':'key-up','↓':'key-down'};
const modes=[['strategy','code'],['steps','screen'],['hand','gamepad']];
/** Three ways to drive the machine: a strategy it repeats, single instructions, or the buttons. */
export function mountHandheld(root,{text:t,errors,model={},onSelect=()=>{},onStep=()=>{},onEnd=()=>{},onReset=()=>{},onRank=null,onCode=()=>{},onProgram=()=>{}}){
 model.session??=newHandheld(2741);model.consoleSource??='choose(1);\nstart();';model.strategies??={};if(!modes.some(([id])=>id===model.mode))model.mode='strategy';
 const session=model.session;let disposed=false,ranking=false,raf=0,last=0,autoClock=0,heldClock=0,streamClock=0,pulseTime=0,pulse=null,pending=[],stream=[],automaticActions=[],held=new Set(),notice='',dirty=true,accumulator=0,discreteCooldown=model.discreteCooldown??0,discreteQueue=[];
 const el=selector=>root.querySelector(selector),cart=()=>cartridges[session.selected];
 const editor=(id,label,rows,value='')=>`<label class="field-label" for="${id}">${esc(label)}</label><textarea id="${id}" class="editor" rows="${rows}" maxlength="4096" dir="ltr" spellcheck="false" autocomplete="off" autocapitalize="off">${esc(value)}</textarea>`;
 root.innerHTML=`<section class="handheld-station" aria-labelledby="handheld-title" data-mode="${model.mode}">
<header><h1 id="handheld-title" tabindex="-1"></h1><select id="handheld-game" aria-label="${esc(t.select)}">${t.games.map((game,index)=>`<option value="${index}"${index===session.selected?' selected':''}>${esc(game)}</option>`).join('')}</select></header>
<div class="handheld-workbench"><section class="handheld-device" aria-label="${esc(t.device)}"><div class="handheld-bezel"><div class="handheld-screen-top"><span data-game-state role="status"></span><bdi data-game-time dir="ltr">00:00</bdi></div><canvas class="handheld-screen" width="320" height="240" tabindex="0" aria-label="${esc(t.screen)}"></canvas><div class="handheld-screen-bottom"><span>${esc(t.score)} <bdi data-game-score dir="ltr">0</bdi></span></div></div><div class="handheld-buttons"><div class="handheld-dpad"><button type="button" data-pad="up" class="pad-up" aria-label="${esc(t.up)}"></button><button type="button" data-pad="left" class="pad-left" aria-label="${esc(t.left)}"></button><span aria-hidden="true"></span><button type="button" data-pad="right" class="pad-right" aria-label="${esc(t.right)}"></button><button type="button" data-pad="down" class="pad-down" aria-label="${esc(t.down)}"></button></div><div class="handheld-ab"><button type="button" data-pad="a">A</button><button type="button" data-pad="b">B</button></div></div></section>
<section class="handheld-code"><div class="handheld-modes" role="group" aria-label="${esc(t.title)}">${modes.map(([id,icon],index)=>`<button type="button" class="tab" data-machine-mode="${id}" aria-pressed="${id===model.mode}">${pixelIcon(icon)}<span>${esc(t.modes[index])}</span></button>`).join('')}</div>
<section data-panel="strategy">${editor('handheld-strategy',t.strategy,8)}<p class="handheld-line">${esc(t.autoNote)}</p><div class="btn-row"><button type="button" class="btn btn-main" data-machine="auto">${pixelIcon('run')}${esc(t.autoApply)}</button><button type="button" class="btn btn-side" data-machine="pause">${pixelIcon('pause')}${esc(t.pause)}</button>${onRank?`<button type="button" class="btn btn-text" data-machine="rank">${esc(t.rank)}</button>`:''}</div></section>
<section data-panel="steps"><form id="handheld-form">${editor('handheld-editor',t.console,6,model.consoleSource)}<div class="btn-row"><button type="submit" class="btn btn-main">${pixelIcon('run')}${esc(t.run)}</button></div></form></section>
<section data-panel="hand"><p class="handheld-line" data-game-help></p><div class="btn-row"><button type="button" class="btn btn-main" data-machine="start">${pixelIcon('run')}${esc(t.start)}</button><button type="button" class="btn btn-side" data-machine="pause">${pixelIcon('pause')}${esc(t.pause)}</button><button type="button" class="btn btn-text" data-machine="finish">${esc(t.finish)}</button></div><div id="ranked-game"></div></section>
<p class="handheld-notice" data-handheld-notice role="status" aria-live="polite"></p>
</section>
<section data-panel="strategy" class="handheld-facts"><h2>${esc(t.moves)}</h2><p class="handheld-moves" dir="ltr" data-strategy-commands></p><h2>${esc(t.observations)}</h2><pre data-game-input dir="ltr"></pre><p class="scope-note" data-game-input-note></p></section>
<section data-panel="steps" class="handheld-facts"><h2>${esc(t.commands)}</h2><dl><div><dt><code dir="ltr">choose(1)</code></dt><dd>${esc(t.chooseNote)}</dd></div><div><dt><code dir="ltr">start() / pause() / finish()</code></dt><dd>${esc(t.lifecycleNote)}</dd></div><div><dt><code dir="ltr" data-motion-commands></code></dt><dd>${esc(t.motionNote)}</dd></div></dl></section></div></section>`;
 const canvas=el('canvas'),ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 function paint(){
  if(disposed)return;el('#handheld-title').textContent=t.games[session.selected];el('[data-game-time]').textContent=clock(session.activeMs);el('[data-game-score]').textContent=session.world.score;
  el('[data-game-state]').textContent=t[session.world.over?(session.world.won?'won':'over'):session.status]+(session.automatic?' · '+t.autopilot:'');
  el('[data-handheld-notice]').textContent=notice;
  el('[data-game-input]').textContent=Object.entries(handheldInput(session)).map(([key,value])=>`${key} = ${value}`).join('\n');
  cart().draw(ctx,session.world,320,240);dirty=false;
 }
 const strategy=()=>model.strategies[cart().id]||cart().starter;
 const drawn=text=>esc(text).replace(/[←→↑↓]/g,arrow=>pixelIcon(arrowIcons[arrow]));
 function mode(next){if(!modes.some(([id])=>id===next)||model.mode===next)return;model.mode=next;el('.handheld-station').dataset.mode=next;for(const [id] of modes)el(`[data-machine-mode="${id}"]`).setAttribute('aria-pressed',String(id===next));notice='';dirty=true;}
 function selection(resetCooldown=true){
  held.clear();pending=[];automaticActions=[];pulse=null;pulseTime=0;discreteQueue=[];if(resetCooldown)discreteCooldown=0;el('#handheld-game').value=String(session.selected);el('#handheld-strategy').value=strategy();
  el('[data-game-help]').innerHTML=drawn(t.help[session.selected]);
  el('[data-strategy-commands]').innerHTML=(cart().moves??cart().commands.split(/\s+/).map(name=>[name])).map(([name,icon])=>`<span>${esc(name)}${icon?pixelIcon(icon):''}</span>`).join('');
  el('[data-game-input-note]').textContent=t.inputNotes[session.selected];
  el('[data-motion-commands]').textContent=cart().commands;for(const button of root.querySelectorAll('[data-pad]')){const command=physical(button.dataset.pad);button.disabled=command===null||!Object.hasOwn(cart().actions,command);}dirty=true;
 }
 function commands(values){if(values.some(value=>value>=1001)){release();automaticActions=[];session.automatic=false;}const old=session.selected,previousWorld=session.world,actions=applyHandheld(session,values);if(previousWorld!==session.world){discreteQueue=[];discreteCooldown=0;onReset();}if(values.includes(2003))onEnd();if(old!==session.selected||values.some(v=>v>=1001&&v<1001+cartridges.length)){selection();onSelect(session.selected);}dirty=true;return actions;}
 function error(error){stream=[];automaticActions=[];session.automatic=false;if(session.status==='running')session.status='paused';notice=t.invalid+(errors[error.code]?' '+errors[error.code]:'');dirty=true;}
 function submit(event){if(event.target.id!=='handheld-form')return;event.preventDefault();try{const report=compileHandheld(model.consoleSource,session);takeManual();release();onProgram();stream=report.commands;streamClock=.12;notice=report.commands.length?t.applied:t.none;}catch(e){error(e);}paint();}
 function input(event){if(event.target.id==='handheld-editor'){model.consoleSource=event.target.value;notice=t.changed;}if(event.target.id==='handheld-strategy'){model.strategies[cart().id]=event.target.value;session.automatic=false;notice=t.changed;onCode(cart().id,event.target.value);}dirty=true;}
 function change(event){if(event.target.id==='handheld-game'){const selected=Number(event.target.value);if(model.consoleSource===`choose(${session.selected+1});\nstart();`){model.consoleSource=`choose(${selected+1});\nstart();`;el('#handheld-editor').value=model.consoleSource;}stream=[];commands([1001+selected]);notice='';paint();}}
 function click(event){
  const pad=event.target.closest('[data-pad]');if(pad&&event.detail===0){const command=physical(pad.dataset.pad);if(command===null||!Object.hasOwn(cart().actions,command))return;takeManual();pending.push(cart().actions[command]);dirty=true;return;}
  const next=event.target.closest('[data-machine-mode]')?.dataset?.machineMode;if(next){interrupt();mode(next);paint();return;}
  const action=event.target.closest('[data-machine]')?.dataset.machine;if(!action)return;
  if(action==='rank'){void rank();return;}
  if(['start','pause','finish'].includes(action)){stream=[];commands([gameCommands[action]]);notice='';}
  if(action==='auto'){try{const source=el('#handheld-strategy').value||cart().starter;compileHandheld(source,session,{strategy:true});if(session.activeMs&&!(session.status==='paused'&&model.ran===source))commands([1001+session.selected]);model.strategies[cart().id]=source;model.ran=source;el('#handheld-strategy').value=source;stream=[];onProgram();commands([2001]);session.automatic=true;autoClock=.25;notice='';}catch(e){error(e);}}
  paint();
 }
 /** The judge replays the code itself, so only the source leaves the page. */
 async function rank(){
  const source=el('#handheld-strategy').value,id=cart().id,button=el('[data-machine="rank"]');if(ranking)return;
  try{compileHandheld(source,session,{strategy:true});}catch(e){error(e);paint();return;}
  ranking=true;button.setAttribute('aria-disabled','true');button.setAttribute('aria-busy','true');
  try{await onRank(id,source,line=>{if(disposed||cart().id!==id)return;notice=line;paint();});}finally{ranking=false;if(!disposed){button.setAttribute('aria-disabled','false');button.setAttribute('aria-busy','false');}}
 }
 const physical=pad=>pad==='a'||pad==='b'?cart().physical[pad]:gameCommands[pad];
 function pointer(event){const button=event.target.closest('[data-pad]');if(!button)return;event.preventDefault();takeManual();const command=physical(button.dataset.pad);if(command===null||!Object.hasOwn(cart().actions,command))return;held.add(command);pending.push(cart().actions[command]);heldClock=0;button.setPointerCapture?.(event.pointerId);}
 function release(){held.clear();pending=[];pulse=null;pulseTime=0;}
 function lift(){held.clear();}
 function takeManual(){stream=[];session.automatic=false;automaticActions=[];pulse=null;pulseTime=0;}
 const keyMap={ArrowLeft:1,ArrowRight:2,ArrowUp:3,ArrowDown:4,' ':null,z:null,Z:null,x:null,X:null};
 function key(event){if(!Object.hasOwn(keyMap,event.key))return;const action=keyMap[event.key]??physical(event.key==='x'||event.key==='X'?'b':'a');if(action===null||!Object.hasOwn(cart().actions,action))return;if(event.type==='keyup'){held.delete(action);return;}if(!root.contains(document.activeElement)||['TEXTAREA','INPUT','SELECT'].includes(event.target.tagName))return;if(document.activeElement!==canvas&&(model.mode!=='hand'||event.key===' '))return;event.preventDefault();if(!held.has(action)){mode('hand');takeManual();held.add(action);pending.push(cart().actions[action]);heldClock=0;}}
 function interrupt(){accumulator=0;takeManual();release();if(session.status==='running')session.status='paused';last=0;dirty=true;}
 function hidden(){if(document.hidden)interrupt();}
 function stepFrame(dt){
  if(!document.hidden&&stream.length){streamClock+=dt;if(streamClock>=.12-1e-9){streamClock=0;const actions=commands([stream.shift()]);if(cart().discrete)pending.push(...actions);else{pulse=actions.at(-1)??null;pulseTime=.12;}}}
  if(session.status!=='running'||document.hidden){pending=[];return;}
  let actions=pending.splice(0);heldClock+=dt;
  if(pulseTime>0&&pulse!==null){actions.push(pulse);pulseTime-=dt;}
  if(heldClock>=.12-1e-9||!cart().discrete){heldClock=0;for(const command of held)if(Object.hasOwn(cart().actions,command))actions.push(cart().actions[command]);}
  if(session.automatic){autoClock+=dt;if(autoClock>=.25-1e-9){autoClock=0;try{const report=compileHandheld(strategy(),session,{strategy:true});automaticActions=report.commands.map(command=>cart().actions[command]);if(cart().discrete)actions.push(...automaticActions);}catch(e){error(e);}}if(!cart().discrete)actions.push(...automaticActions);}
  if(session.status!=='running')return;
  if(cart().discrete){discreteQueue.push(...actions);if(discreteQueue.length>64){error({code:'limit'});discreteQueue=[];return;}if(discreteCooldown>0)discreteCooldown--;actions=discreteCooldown===0&&discreteQueue.length?[discreteQueue.shift()]:[];if(actions.some(a=>a!==0))discreteCooldown=arcadeActionCooldown;}
  else actions=[...new Set(actions)].filter(action=>action!==0).slice(0,4);
  const before=summarizeWorld(session.world);session.world=cart().step(session.world,dt,actions)??session.world;const cue=gameCue(before,summarizeWorld(session.world));if(cue)playSound(cue);session.activeMs+=arcadeTickUs/1000;onStep(arcadeTickUs,actions);
  if(session.world.over){session.status='ended';session.automatic=false;stream=[];onEnd();}dirty=true;
 }
 function tick(now){
  if(disposed)return;const dt=last?Math.max(0,Math.min((now-last)/1000,.05)):0;last=now;
  if(!document.hidden){accumulator+=dt;while(accumulator>=arcadeTickUs/1000000-1e-9){accumulator-=arcadeTickUs/1000000;stepFrame(arcadeTickUs/1000000);}}else accumulator=0;
  if(dirty)paint();raf=requestAnimationFrame(tick);
 }
 root.addEventListener('submit',submit);root.addEventListener('input',input);root.addEventListener('change',change);root.addEventListener('click',click);root.addEventListener('pointerdown',pointer);root.addEventListener('pointerup',lift);root.addEventListener('pointercancel',release);root.addEventListener('lostpointercapture',lift);document.addEventListener('keydown',key);document.addEventListener('keyup',key);document.addEventListener('visibilitychange',hidden);window.addEventListener('blur',interrupt);
 selection(false);paint();raf=requestAnimationFrame(tick);
 return {mode,finish(){stream=[];commands([2003]);paint();},begin(seed){interrupt();mode('hand');session.seed=seed>>>0;session.world=cart().create(session.seed);session.activeMs=0;session.status='running';session.automatic=false;stream=[];accumulator=0;discreteQueue=[];discreteCooldown=0;selection();paint();},select(index){if(!Number.isInteger(index)||index<0||index>=cartridges.length)return;if(index===session.selected){interrupt();selection(false);paint();}else change({target:{id:'handheld-game',value:String(index)}});},pause:interrupt,dispose(){model.discreteCooldown=discreteCooldown;disposed=true;cancelAnimationFrame(raf);interrupt();root.removeEventListener('submit',submit);root.removeEventListener('input',input);root.removeEventListener('change',change);root.removeEventListener('click',click);root.removeEventListener('pointerdown',pointer);root.removeEventListener('pointerup',lift);root.removeEventListener('pointercancel',release);root.removeEventListener('lostpointercapture',lift);document.removeEventListener('keydown',key);document.removeEventListener('keyup',key);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('blur',interrupt);}};
}
