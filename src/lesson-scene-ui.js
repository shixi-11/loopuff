import {pixelIcon} from './pixel-icons.js';
import {observeProgram,programFrame} from './program-scene.js';
import {loadScene,sceneSize} from './lamp-scene.js';
import {mailPlan,paintMail} from './mail-scene.js';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const code=value=>`<code dir="ltr">${esc(value)}</code>`;
/** `mailboxes` asks for the picture of letters and says how many boxes stand there before a run. */
export function mountLessonScene(root,{text:t,errors,expected,getSource,locked=false,mailboxes=0,reduced={matches:false}}){
 let report=null,cursor=0,timer=null,disposed=false,playing=false;
 let plan=mailboxes?mailPlan(null,mailboxes):null,began=null,drawn=-1,raf=0,images=null;
 const stop=()=>{clearTimeout(timer);timer=null;playing=false;};
 const title=event=>event?t.events[event.type==='receive'&&event.channels.length>1?'join':event.type]||t.processing:t.processing;
 const detail=(event,frame)=>{
  if(!event)return '…';
  if(event.type==='calculate')return `${event.left} ${event.operator} ${event.right} = ${event.value}`;
  if(event.type==='call'||event.type==='function')return `${event.name}(${(event.args||event.params).join(', ')})`;
  if(event.type==='call-result')return `${event.name}(…) = ${event.value}`;
  if(event.type==='bind'||event.type==='assign')return event.channel?event.name:`${event.name} = ${event.value}`;
  if(event.type==='channel')return event.name;
  if(event.type==='iteration')return `${event.name} = ${event.value}`;
  if(event.type==='list')return event.value;
  if(event.type==='send')return `${frame.channels.find(port=>port.id===event.channel)?.names.join(' / ')||'?'} ! ${event.value}`;
  if(event.type==='receive')return event.values.map((value,index)=>`${event.bindings[index]?event.bindings[index]+' = ':''}${value}`).join(' & ');
  if(event.type==='wait')return event.channels.map(id=>frame.channels.find(port=>port.id===id)?.names.join(' / ')||'?').join(' & ');
  if(event.type==='received-names')return event.bindings.map((name,index)=>name+' = '+event.values[index]).join(', ');
  return event.value??'';
 };
 // One sentence for a step about letters; the other steps keep their name and their code.
 const words=(event,frame)=>{
  const say=(line,values)=>esc(line).replace(/\{(\w+)\}/g,(_,key)=>code(values[key])),name=id=>frame.channels.find(port=>port.id===id)?.label[0]||'?';
  if(!event)return esc(report&&!report.ok&&!report.events.length?t.error:t.mail.ready);
  if(event.type==='channel')return say(t.mail.open,{name:event.name});
  if(event.type==='send')return say(t.mail.send,{name:name(event.channel),value:event.value});
  if(event.type==='wait')return esc(event.channels.length>1?t.mail.waitAll:t.mail.wait);
  if(event.type==='receive')return say(event.channels.length>1?t.mail.join:t.mail.receive,{value:event.values.join(', ')});
  if(event.type==='log')return say(t.mail.log,{value:event.value});
  return `${esc(title(event))} ${code(String(detail(event,frame)).split('\n')[0])}`;
 };
 const refused=()=>!!report?.ok&&!report.truncated&&!report.result.waiting&&cursor===report.events.length&&JSON.stringify(report.result.logs)!==JSON.stringify(expected);
 function picture(now=performance.now()){
  if(disposed||!plan||!images)return;
  const still=reduced.matches,step=plan.steps[Math.min(cursor,plan.steps.length-1)],since=began===null?Infinity:Math.max(0,now-began);
  // The last pose follows the last step, also when the page opens on it.
  paintMail(root.querySelector('.mail-stage canvas').getContext('2d'),images,plan,cursor,still||since===Infinity?step.length+9999:since,still?0:now,refused());
 }
 // Pixel art moves in steps; twelve pictures a second is its natural pace.
 function tick(now){if(disposed)return;raf=requestAnimationFrame(tick);const beat=Math.floor(now/80);if(beat===drawn||document.hidden)return;drawn=beat;picture(now);}
 function paintMailbox(frame,event){
  const scene=root.querySelector('.program-scene');scene.dataset.mail=String(!!plan);if(!plan)return;
  const step=plan.steps[Math.min(cursor,plan.steps.length-1)];
  root.querySelector('.mail-names').innerHTML=step.boxes.filter(box=>box.open&&box.name).map(box=>`<li style="left:${((box.x-4)/sceneSize.width*100).toFixed(2)}%">${code(box.name)}${box.letters.length>1?` <small>${code(box.letters.join(' '))}</small>`:''}</li>`).join('');
  root.querySelector('.mail-caption').innerHTML=words(event,frame);
  const output=root.querySelector('.mail-output');output.hidden=!frame.outputs.length;output.lastElementChild.textContent=frame.outputs.slice(-4).join('  ');
  picture();
 }
 function paint(){
  if(disposed)return;
  const frame=programFrame(report,cursor),event=frame.event,ended=frame.finished;
  const field=root.querySelector('.program-world');field.dataset.event=event?.type||'idle';field.dataset.playing=String(playing);root.querySelector('.program-scene').dataset.ran=String(!!report);
  root.querySelector('[data-scene-input-title]').textContent=frame.channels.length?t.messages:t.inputs;
  root.querySelector('[data-scene-input]').innerHTML=frame.channels.length?frame.channels.map(port=>`<article class="program-port" data-waiting="${frame.waiting.some(wait=>wait.channels.includes(port.id))}"><header>${code(port.label.join(' / ')||'?')}${port.reply?`<small>${esc(t.reply)}</small>`:''}</header><div>${port.messages.length?port.messages.map(message=>`<span class="program-packet" data-message="${message.id}">${code(message.value)}</span>`).join(''):`<small>${esc(t.empty)}</small>`}</div></article>`).join(''):Object.keys(frame.names).length?Object.entries(frame.names).map(([name,value])=>`<div class="program-name">${code(name)}<span>=</span>${code(value)}</div>`).join(''):`<p class="program-empty">${esc(t.emptyInputs)}</p>`;
  if(mailboxes)paintMailbox(frame,event);
  root.querySelector('[data-scene-operation-title]').textContent=title(event);root.querySelector('[data-scene-operation]').textContent=detail(event,frame);
  root.querySelector('[data-scene-output]').innerHTML=frame.outputs.length?frame.outputs.map(value=>`<span>${code(value)}</span>`).join(''):`<span class="program-empty">${esc(report?t.noOutput:t.notRun)}</span>`;
  let status=locked?t.locked:!report?mailboxes?'':t.ready:ended&&report.truncated?t.truncated:ended&&!report.ok?t.error:ended&&report.result.waiting?t.waiting.replace('{number}',report.result.waiting):ended?t.finished:'';
  if(!ended&&frame.waiting.length)status+=' '+t.waiting.replace('{number}',frame.waiting.length);
  const errorKey=report?.code==='name'?'nameError':report?.code,error=errors[errorKey]||errors.limit;
  if(ended&&report&&!report.ok&&!report.truncated)status+=' '+error+(report.code==='syntax'?' '+(report.position+1):'');
  root.querySelector('[data-scene-status]').textContent=status;
  root.querySelector('[data-scene-status]').dataset.error=String(ended&&report?.ok===false);
  root.querySelector('[data-scene-context]').textContent=frame.context?t.inCall.replace('{name}',frame.context.name+'('+frame.context.args.join(', ')+')'):t.main;
  const names=root.querySelector('[data-scene-names]');names.innerHTML=Object.entries(frame.names).map(([name,value])=>code(name+' = '+value)).join('');names.closest('.program-values').hidden=!frame.channels.length||!Object.keys(frame.names).length;
  const source=report?.source??getSource();let from=event?.start,to=event?.end;
  // A step that opens a block lights the line that opens it, not the whole body.
  if(event&&source.slice(from,to).includes('\n'))to=source.indexOf('\n',from);
  if(ended&&report&&!report.ok&&!report.truncated){from=report.position;to=Math.min(source.length,from+1);}
  root.querySelector('[data-scene-source]').innerHTML=from!==undefined?esc(source.slice(0,from))+`<mark>${esc(source.slice(from,to))}</mark>`+esc(source.slice(to)):esc(source);
  root.querySelector('[data-scene-step]').textContent=t.step.replace('{number}',cursor).replace('{total}',frame.total);
  const range=root.querySelector('[data-scene-position]');range.max=String(frame.total);range.value=String(cursor);range.disabled=!report||frame.total===0;
  for(const action of ['previous','start'])root.querySelector(`[data-scene-action="${action}"]`).disabled=cursor===0;
  for(const action of ['next','end'])root.querySelector(`[data-scene-action="${action}"]`).disabled=!report||cursor===frame.total;
  const play=root.querySelector('[data-scene-action="play"]');play.disabled=!report||frame.total===0;play.innerHTML=pixelIcon(playing?'pause':'run')+`<span class="sr-only">${esc(playing?t.pause:t.play)}</span>`;play.setAttribute('aria-pressed',String(playing));
  root.querySelector('[data-scene-full]').hidden=!report?.truncated;root.querySelector('[data-scene-full-output]').textContent=report?.result.logs.join('\n')||t.noOutput;
  root.querySelector('[data-scene-final-status]').textContent=report?.truncated?report.ok?report.result.waiting?t.waiting.replace('{number}',report.result.waiting):t.finished:error:'';
  const finalSource=root.querySelector('[data-scene-final-source]');finalSource.hidden=!report?.truncated||report.ok;
  if(report?.truncated&&!report.ok)finalSource.innerHTML=esc(source.slice(0,report.position))+`<mark>${esc(source.slice(report.position,report.position+1))}</mark>`+esc(source.slice(report.position+1));
  root.querySelector('[data-scene-match]').textContent=ended&&report.ok&&!report.truncated&&!report.result.waiting?(JSON.stringify(report.result.logs)===JSON.stringify(expected)?t.matched:t.different):'';
  for(const button of root.querySelectorAll('[data-scene-event]'))button.setAttribute('aria-current',Number(button.dataset.sceneEvent)===cursor?'step':'false');
 }
 const forward=()=>{cursor++;began=performance.now();};
 function schedule(){
  if(disposed||!playing||document.hidden){stop();paint();return;}
  timer=setTimeout(()=>{timer=null;if(disposed||!playing)return;if(cursor<report.events.length)forward();if(cursor>=report.events.length)stop();paint();if(playing)schedule();},plan&&report?plan.steps[cursor].length+(cursor?250:0):650);
 }
 function render(){
   const control=(action,icon,label)=>`<button type="button" class="btn btn-icon" data-scene-action="${action}" aria-label="${esc(label)}">${pixelIcon(icon)}</button>`;
  root.innerHTML=`<section class="program-scene" data-locked="${locked}"><h2 class="sr-only">${esc(t.title)}</h2>
   <div class="program-stage">${mailboxes?`<div class="mail-world"><div class="mail-stage" dir="ltr"><canvas width="${sceneSize.width*sceneSize.scale}" height="${sceneSize.height*sceneSize.scale}" aria-hidden="true"></canvas><ul class="mail-names"></ul><p class="mail-output" hidden><span dir="auto">${esc(t.output)}</span><output></output></p></div><p class="mail-caption"></p>${locked?'':`<p class="program-expected">${esc(t.expected)} ${code(expected.join(' ')||t.noOutput)}</p>`}</div>`:''}<pre class="program-code" data-scene-source dir="ltr"></pre><div class="program-world"><section class="program-input-zone"><h3 data-scene-input-title></h3><div data-scene-input dir="ltr"></div></section><section class="program-values" hidden><h3>${esc(t.names)}</h3><div data-scene-names dir="ltr"></div></section><section class="program-process"><h3><span data-scene-operation-title></span> <span class="program-context" data-scene-context></span></h3><pre data-scene-operation dir="ltr"></pre></section><section class="program-launch"><h3>${esc(t.output)}</h3><div class="program-signals" data-scene-output dir="ltr"></div>${locked?'':`<p class="program-expected">${esc(t.expected)} ${code(expected.join(' ')||t.noOutput)}</p>`}</section></div></div>
   <div class="program-controls"><button type="button" class="btn btn-side" data-scene-action="run"${locked?' disabled':''}>${pixelIcon('run')}${esc(t.run)}</button>${control('start','first',t.start)}${control('previous','previous',t.previous)}<button type="button" class="btn btn-icon" data-scene-action="play" aria-pressed="false"></button>${control('next','next',t.next)}${control('end','last',t.end)}<label class="program-position"><span data-scene-step></span><input data-scene-position type="range" min="0" max="0" value="0" aria-label="${esc(t.scrub)}"></label></div>
   <p class="program-status"><span data-scene-status role="status" aria-live="polite"></span> <span class="program-match" data-scene-match></span></p>
   <details class="program-records"><summary>${esc(t.trace)}</summary><ol data-scene-events></ol></details><details class="program-full" data-scene-full hidden open><summary>${esc(t.fullOutput)} <small data-scene-final-status></small></summary><pre data-scene-full-output dir="ltr"></pre><pre data-scene-final-source dir="ltr" hidden></pre></details><p class="program-scope">${esc(t.scope)}</p></section>`;
  paint();
 }
 function runProgram({end=false,autoplay=true}={}){
  if(locked||disposed)return;stop();report=observeProgram(getSource());cursor=end||reduced.matches?report.events.length:0;began=null;if(mailboxes)plan=mailPlan(report,mailboxes);
  root.querySelector('[data-scene-events]').innerHTML=report.events.map((event,index)=>`<li><button type="button" data-scene-event="${index+1}"><span>${index+1}</span><span>${esc(title(event))}</span>${code(report.source.slice(event.start,event.end).split('\n')[0])}</button></li>`).join('');
  playing=autoplay&&!end&&!reduced.matches&&!document.hidden&&cursor<report.events.length;paint();if(playing)schedule();
 }
 function click(event){
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.sceneEvent){stop();began=null;cursor=Number(button.dataset.sceneEvent);paint();return;}
  const action=button.dataset.sceneAction;if(!action)return;
  if(action==='run'){runProgram();return;}
  if(!report)return;
  if(action==='play'){if(playing)stop();else{playing=true;began=null;if(cursor===report.events.length)cursor=0;schedule();}paint();return;}
  stop();began=null;if(action==='start')cursor=0;if(action==='end')cursor=report.events.length;if(action==='previous')cursor=Math.max(0,cursor-1);if(action==='next'&&cursor<report.events.length)forward();paint();
 }
 function input(event){if(!event.target.matches('[data-scene-position]'))return;stop();began=null;cursor=Number(event.target.value);paint();}
 function hidden(){if(document.hidden){stop();paint();}}
 function motion(){if(reduced.matches){stop();paint();}}
 root.addEventListener('click',click);root.addEventListener('input',input);document.addEventListener('visibilitychange',hidden);reduced.addEventListener?.('change',motion);render();
 if(mailboxes){images=loadScene(()=>{drawn=-1;picture();});if(!reduced.matches)raf=requestAnimationFrame(tick);}
 return {run:runProgram,reset(){stop();report=null;cursor=0;began=null;if(mailboxes)plan=mailPlan(null,mailboxes);root.querySelector('[data-scene-events]').innerHTML='';paint();},dispose(){disposed=true;stop();if(raf)cancelAnimationFrame(raf);root.removeEventListener('click',click);root.removeEventListener('input',input);document.removeEventListener('visibilitychange',hidden);reduced.removeEventListener?.('change',motion);}};
}
