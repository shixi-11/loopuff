// /guide/note/: write a note, watch it followed to the letter, then write the same note as code.
import {orders,mostOrders,noteLevels,followNote,noteFromCode,stepLength,paintNote} from './first-note.js';
import {mountPlayer} from './lamp-player.js';
import {pixelIcon} from './pixel-icons.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prose=(text,values={})=>esc(String(text??'').replace(/\{(\w+)\}/g,(match,key)=>Object.hasOwn(values,key)?values[key]:match)).replace(/`([^`]+)`/g,'<code dir="ltr">$1</code>');
const icons={take:'key-up',put:'key-down',left:'key-left',right:'key-right'};

export function mountFirstNote(root,{text:t,common:c,work,save=()=>{},reduced={matches:false},next}){
 let timer=null,playing=false,disposed=false,marks=[],nameless=0,cursor=null;
 const el=selector=>root.querySelector(selector),level=()=>noteLevels[work.level],copy=()=>t.levels[level().id],coded=()=>!!level().source,note=()=>work.notes[work.level],last=noteLevels.length-1;
 root.innerHTML=`<section class="first-page" aria-labelledby="learning-title"><header class="first-head"><h1 id="learning-title" tabindex="-1">${esc(t.title)}</h1><p class="page-lead">${esc(t.lead)}</p></header>
<div class="first-picks" role="group" aria-label="${esc(t.title)}">${noteLevels.map((item,index)=>`<button type="button" class="pick" data-level="${index}"><span>${esc(t.levels[item.id].name)}</span><span class="sr-only" data-told></span></button>`).join('')}</div>
<div class="first-bench"><section class="first-picture" aria-label="${esc(t.picture)}"><canvas role="img" aria-label="${esc(t.scene)}"></canvas><div class="first-says"><p class="first-caption" role="status" aria-live="polite" tabindex="-1"></p><button type="button" class="btn btn-main" data-note="next" hidden></button></div></section>
<form class="first-work"><h2 tabindex="-1"></h2><div class="note-paper"></div><div class="note-keys" role="group" aria-label="${esc(t.keys)}">${orders.map(order=>`<button type="button" class="btn btn-side" data-order="${order}">${pixelIcon(icons[order])}<span>${esc(t.orders[order])}</span><code dir="ltr">${order}()</code></button>`).join('')}</div>
<div class="btn-row"><button type="submit" class="btn btn-main">${pixelIcon('run')}${esc(t.run)}</button><button type="button" class="btn btn-text" data-note="clear"></button></div></form></div></section>`;
 const player=mountPlayer(el('canvas'),{reduced});
 const say=(text,values,tone='')=>{const line=el('.first-caption');line.innerHTML=prose(text,values);line.dataset.tone=tone;};
 const done=(button,yes)=>{button.toggleAttribute('data-done',yes);button.querySelector('[data-told]').textContent=yes?c.done:'';};
 // One main button at a time: once the light has arrived, it is the way on.
 function onward(show){
  const button=el('[data-note=next]');button.hidden=!show;if(show)button.innerHTML=esc(work.level<last?t.next:t.onward)+pixelIcon('next');
  const run=el('[type=submit]');run.classList.toggle('btn-main',!show);run.classList.toggle('btn-side',show);
 }
 function light(from,to,wrong=false){el('.note-light').innerHTML=esc(work.source.slice(0,from))+(to>from?`<mark${wrong?' data-wrong':''}>${esc(work.source.slice(from,to))}</mark>`:'')+esc(work.source.slice(to))+'\n';}
 function at(index){
  if(coded())light(...(marks[index]??[0,0]));
  else for(const line of root.querySelectorAll('.note-lines li')){const on=Number(line.dataset.line)===index;line.toggleAttribute('data-on',on);if(on)line.scrollIntoView({block:'nearest'});}
 }
 function wrong(line){
  if(!line)return;
  if(coded()){const lines=work.source.split('\n'),from=lines.slice(0,line-1).join('\n').length+(line>1?1:0);light(from,from+Math.max(1,lines[line-1]?.length??0),true);}
  else el(`[data-line="${line-1}"]`)?.setAttribute('data-wrong','');
 }
 function rest(){clearTimeout(timer);playing=false;const {at:spot,lamp}=level();player.play((ctx,images,ms,clock)=>paintNote(ctx,images,{step:null,at:spot,lamp},ms,clock),0);at(-1);onward(false);}
 function paper(){
  const page=el('.note-paper');
  if(coded())page.innerHTML=`<label class="sr-only" for="note-source">${esc(c.editor)}</label><div class="note-code"><pre class="note-light" dir="ltr" aria-hidden="true"></pre><textarea id="note-source" dir="ltr" maxlength="400" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(work.source)}</textarea></div>`;
  else page.innerHTML=`<ol class="note-lines">${note().map((order,index)=>`<li data-line="${index}"><span>${esc(t.orders[order])}</span>${index?`<button type="button" data-raise="${index}" aria-label="${esc(t.raise)} ${index+1}. ${esc(t.orders[order])}">${pixelIcon('key-up')}</button>`:''}<button type="button" data-remove="${index}" aria-label="${esc(t.remove)} ${index+1}. ${esc(t.orders[order])}">${pixelIcon('wrong')}</button></li>`).join('')}${note().length?'':`<li class="note-empty">${esc(t.empty)}</li>`}</ol>`;
 }
 function changed(){save();paper();rest();say(copy().ready);}
 function show(){
  for(const button of root.querySelectorAll('[data-level]')){const index=Number(button.dataset.level);button.setAttribute('aria-pressed',String(index===work.level));done(button,work.done.includes(index));}
  cursor=null;
  el('h2').textContent=copy().goal;el('.first-page').toggleAttribute('data-coded',coded());
  el('[data-note=clear]').textContent=coded()?c.reset:t.clear;
  paper();rest();say(copy().ready);
 }
 function finish(result){
  playing=false;at(-1);
  if(!result.posted){
   if(nameless){say(t.problems.nameless,{line:nameless},'wrong');wrong(nameless);return;}
   const {reason,line}=result.why;say(t.ends[reason],{line},'wrong');if(!coded())wrong(line);return;
  }
  if(!work.done.includes(work.level)){work.done.push(work.level);save();}
  done(el(`[data-level="${work.level}"]`),true);
  const arrived=result.steps.findIndex(step=>step.said==='post')+1;
  say(arrived<result.steps.length&&!coded()?t.ends.over:copy().done,{line:arrived,count:arrived},'right');onward(true);
 }
 // The next order waits until the picture of this one is over.
 function follow(list){
  const result=followNote(level(),list);let index=0;playing=true;
  const turn=()=>{
   if(disposed||!playing)return;
   if(index>=result.steps.length){finish(result);return;}
   const step=result.steps[index++];at(index-1);say(t.said[step.said],{line:index});
   const ending=index===result.steps.length;
   player.play((ctx,images,ms,clock)=>paintNote(ctx,images,{step,at:step.at,lamp:step.lamp},ms,clock),stepLength(step),{done:()=>{timer=setTimeout(turn,reduced.matches?900:ending?700:320);}});
  };turn();
 }
 function submit(event){
  event.preventDefault();rest();let list=note();nameless=0;marks=[];
  if(coded()){
   const read=noteFromCode(work.source);
   if(!read.ok){const line=work.source.slice(0,read.position).split('\n').length;say(t.problems[read.code]??t.problems.type,{line,most:mostOrders},'wrong');if(!['order','long'].includes(read.code))wrong(line);return;}
   list=read.note;marks=read.marks;nameless=read.nameless;
   if(!list.length){say(nameless?t.problems.nameless:t.problems.empty,{line:nameless},'wrong');wrong(nameless);return;}
  }else if(!list.length){say(t.problems.empty,{},'wrong');return;}
  follow(list);
  if(matchMedia('(max-width:1000px)').matches)el('.first-picture').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
 }
 /** In the coded level the same keys write the order as a line of code, where the cursor is. */
 function write(order){
  const editor=el('#note-source'),spot=editor===document.activeElement?editor.selectionStart:Math.min(cursor??work.source.length,work.source.length),start=work.source.lastIndexOf('\n',spot-1)+1,end=work.source.indexOf('\n',spot),stop=end<0?work.source.length:end;
  const line=work.source.slice(start,stop),added=line.trim()?`\n${order}()`:`${order}()`,place=line.trim()?stop:start;
  if(work.source.length+added.length>editor.maxLength){say(t.problems.limit,{},'wrong');return;}
  work.source=work.source.slice(0,place)+added+work.source.slice(line.trim()?stop:stop);changed();
  const fresh=el('#note-source');fresh.focus({preventScroll:true});fresh.setSelectionRange(place+added.length,place+added.length);
 }
 function click(event){
  const button=event.target.closest('button');if(!button)return;const {level:pick,order,remove,raise,note:action}=button.dataset;
  if(pick!==undefined){work.level=Number(pick);save();show();return;}
  if(order){
   if(coded()){write(order);return;}
   if(note().length>=mostOrders){say(t.problems.long,{most:mostOrders},'wrong');return;}
   note().push(order);changed();el('.note-paper').scrollTop=9999;return;
  }
  if(remove!==undefined){note().splice(Number(remove),1);changed();(el(`[data-remove="${Math.min(Number(remove),note().length-1)}"]`)??el('[data-order]')).focus({preventScroll:true});return;}
  if(raise!==undefined){const index=Number(raise),list=note();[list[index-1],list[index]]=[list[index],list[index-1]];changed();(el(`[data-raise="${index-1}"]`)??el(`[data-remove="0"]`)).focus({preventScroll:true});return;}
  if(action==='clear'){if(coded())work.source=level().source;else note().length=0;save();show();}
  if(action==='next'){if(work.level<last){work.level++;save();show();el('h2').focus({preventScroll:true});el('.first-bench').scrollIntoView({block:'nearest'});}else location.assign(next.href);}
 }
 function input(event){if(event.target.id!=='note-source')return;work.source=event.target.value;save();rest();say(copy().ready);}
 const slide=event=>{if(event.target.id==='note-source')el('.note-light').style.transform=`translate(${-event.target.scrollLeft}px,${-event.target.scrollTop}px)`;};
 const leave=event=>{if(event.target.id==='note-source')cursor=event.target.selectionStart;};
 root.addEventListener('click',click);root.addEventListener('focusout',leave);root.addEventListener('submit',submit);root.addEventListener('input',input);root.addEventListener('scroll',slide,true);show();
 return {dispose(){disposed=true;clearTimeout(timer);player.dispose();root.removeEventListener('click',click);root.removeEventListener('focusout',leave);root.removeEventListener('submit',submit);root.removeEventListener('input',input);root.removeEventListener('scroll',slide,true);}};
}
