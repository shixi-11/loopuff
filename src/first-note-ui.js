// /guide/note/: write a note, watch it followed to the letter, then write the same note as code.
import {orders,mostOrders,noteLevels,followNote,noteFromCode,stepLength,paintNote} from './first-note.js';
import {mountPlayer} from './lamp-player.js';
import {pixelIcon} from './pixel-icons.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prose=(text,values={})=>esc(String(text??'').replace(/\{(\w+)\}/g,(match,key)=>Object.hasOwn(values,key)?values[key]:match)).replace(/`([^`]+)`/g,'<code dir="ltr">$1</code>');
const icons={take:'key-up',put:'key-down',left:'key-left',right:'key-right'};

export function mountFirstNote(root,{text:t,common:c,model={},reduced={matches:false},next}){
 const work=model.note??={level:0,notes:[[],[]],source:noteLevels[2].source,done:[]};
 let timer=null,active=-1,playing=false,disposed=false;
 const el=selector=>root.querySelector(selector),level=()=>noteLevels[work.level],copy=()=>t.levels[level().id],coded=()=>!!level().source,note=()=>work.notes[work.level];
 root.innerHTML=`<section class="first-page" aria-labelledby="learning-title"><header class="first-head"><h1 id="learning-title" tabindex="-1">${esc(t.title)}</h1><p class="page-lead">${esc(t.lead)}</p></header>
<div class="first-picks" role="group" aria-label="${esc(t.title)}">${noteLevels.map((item,index)=>`<button type="button" class="pick" data-level="${index}"><span>${esc(t.levels[item.id].name)}</span></button>`).join('')}</div>
<div class="first-bench"><section class="first-picture" aria-label="${esc(t.picture)}"><canvas role="img" aria-label="${esc(t.scene)}"></canvas><p class="first-caption" role="status" aria-live="polite" tabindex="-1"></p></section>
<form class="first-work"><h2></h2><div class="note-paper"></div><div class="note-keys" role="group" aria-label="${esc(t.keys)}">${orders.map(order=>`<button type="button" class="btn btn-side" data-order="${order}">${pixelIcon(icons[order])}${esc(t.orders[order])}</button>`).join('')}</div>
<div class="btn-row"><button type="submit" class="btn btn-main">${pixelIcon('run')}${esc(t.run)}</button><button type="button" class="btn btn-text" data-note="clear"></button><button type="button" class="btn btn-side" data-note="next" hidden></button></div></form></div></section>`;
 const player=mountPlayer(el('canvas'),{reduced});
 const say=(text,values,tone='')=>{const line=el('.first-caption');line.innerHTML=prose(text,values);line.dataset.tone=tone;};
 function light(index){
  active=index;
  if(coded()){const [from,to]=index>=0?work.marks[index]:[0,0];el('.note-light').innerHTML=esc(work.source.slice(0,from))+(to>from?`<mark>${esc(work.source.slice(from,to))}</mark>`:'')+esc(work.source.slice(to))+'\n';}
  else for(const line of root.querySelectorAll('.note-lines li'))line.toggleAttribute('data-on',Number(line.dataset.line)===index);
 }
 function rest(){clearTimeout(timer);playing=false;const {at,lamp}=level();player.play((ctx,images,ms,clock)=>paintNote(ctx,images,{step:null,at,lamp},ms,clock),0);light(-1);}
 function paper(){
  const page=el('.note-paper');
  if(coded()){
   page.innerHTML=`<label class="sr-only" for="note-source">${esc(c.editor)}</label><div class="note-code"><pre class="note-light" dir="ltr" aria-hidden="true"></pre><textarea id="note-source" dir="ltr" rows="6" maxlength="400" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(work.source)}</textarea></div>`;
  }else page.innerHTML=`<ol class="note-lines">${note().map((order,index)=>`<li data-line="${index}"><span>${esc(t.orders[order])}</span><button type="button" data-remove="${index}" aria-label="${esc(t.remove)} ${index+1}. ${esc(t.orders[order])}">${pixelIcon('wrong')}</button></li>`).join('')}${note().length?'':`<li class="note-empty">${esc(t.empty)}</li>`}</ol>`;
 }
 function show(){
  for(const button of root.querySelectorAll('[data-level]')){const index=Number(button.dataset.level),done=work.done.includes(index);button.setAttribute('aria-pressed',String(index===work.level));button.toggleAttribute('data-done',done);}
  el('h2').textContent=copy().goal;el('.note-keys').hidden=coded();
  el('[data-note=clear]').textContent=coded()?c.reset:t.clear;
  el('[data-note=next]').hidden=true;
  paper();rest();say(copy().ready);
 }
 function finish(result){
  playing=false;light(-1);const last=noteLevels.length-1;
  if(!result.posted){const lost=result.steps.find(step=>!step.did);say(lost?t.ends.lost:t.ends.short,{line:lost?result.steps.indexOf(lost)+1:0},'wrong');return;}
  if(!work.done.includes(work.level))work.done.push(work.level);
  el(`[data-level="${work.level}"]`).setAttribute('data-done','');
  say(copy().done,{count:result.steps.length},'right');
  const button=el('[data-note=next]');button.hidden=false;button.innerHTML=esc(work.level<last?t.next:t.onward)+pixelIcon('next');
 }
 function follow(list){
  const result=followNote(level(),list);let index=0;playing=true;
  const turn=()=>{
   if(disposed||!playing)return;
   if(index>=result.steps.length){finish(result);return;}
   const step=result.steps[index],length=stepLength(step);light(index);
   say(t.said[step.said],{line:index+1,count:step.left});
   player.play((ctx,images,ms,clock)=>paintNote(ctx,images,{step,at:step.at,lamp:step.lamp},ms,clock),length);
   index++;timer=setTimeout(turn,reduced.matches?Math.max(700,length):length+260);
  };turn();
 }
 function submit(event){
  event.preventDefault();rest();el('[data-note=next]').hidden=true;let list=note();
  if(coded()){
   const read=noteFromCode(work.source);
   if(!read.ok){const line=work.source.slice(0,read.position).split('\n').length;say(t.problems[read.code]??t.problems.syntax,{line},'wrong');return;}
   list=read.note;work.marks=read.marks;
   if(!list.length){say(work.source.trim()?t.problems.name0:t.problems.empty,{},'wrong');return;}
  }else if(!list.length){say(t.problems.empty,{},'wrong');return;}
  follow(list);
  if(matchMedia('(max-width:850px)').matches)el('.first-picture').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
 }
 function click(event){
  const button=event.target.closest('button');if(!button)return;const {level:pick,order,remove,note:action}=button.dataset;
  if(pick!==undefined){work.level=Number(pick);show();return;}
  if(order){if(note().length>=mostOrders){say(t.problems.long,{most:mostOrders},'wrong');return;}note().push(order);el('[data-note=next]').hidden=true;paper();rest();say(copy().ready);return;}
  if(remove!==undefined){note().splice(Number(remove),1);paper();rest();el('[data-order]').focus({preventScroll:true});return;}
  if(action==='clear'){if(coded())work.source=level().source;else note().length=0;show();}
  if(action==='next'){if(work.level<noteLevels.length-1){work.level++;show();el('h2').scrollIntoView({block:'nearest'});}else location.assign(next.href);}
 }
 function input(event){if(event.target.id!=='note-source')return;work.source=event.target.value;el('[data-note=next]').hidden=true;rest();}
 const slide=event=>{if(event.target.id==='note-source'){const light=el('.note-light');light.style.transform=`translate(${-event.target.scrollLeft}px,${-event.target.scrollTop}px)`;}};
 root.addEventListener('click',click);root.addEventListener('submit',submit);root.addEventListener('input',input);root.addEventListener('scroll',slide,true);show();
 return {dispose(){disposed=true;clearTimeout(timer);player.dispose();root.removeEventListener('click',click);root.removeEventListener('submit',submit);root.removeEventListener('input',input);root.removeEventListener('scroll',slide,true);}};
}
