// /guide/signs/: every sign of a first program can be taken out, to see what it was there for.
import {signs,signGroups,signPieces,withoutSign,trySource,holes,tryHole,fillHole} from './signs.js';
import {mountPlayer,paintShelf,shelfLength,runPicture} from './lamp-player.js';
import {pixelIcon} from './pixel-icons.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prose=(text,values={})=>esc(String(text??'').replace(/\{(\w+)\}/g,(match,key)=>Object.hasOwn(values,key)?values[key]:match)).replace(/`([^`]+)`/g,'<code dir="ltr">$1</code>');

export function mountSigns(root,{text:t,done,work,save=()=>{},reduced={matches:false},links=[]}){
 let choice=null,out=false;
 const el=selector=>root.querySelector(selector),sign=()=>signs.find(item=>item.id===work.id),copy=()=>t.signs[work.id],hole=()=>holes[work.hole];
 const picture=(name,extra='')=>`<section class="first-picture" aria-label="${esc(t.picture)}"><canvas data-canvas="${name}" role="img" aria-label="${esc(t.scene)}"></canvas><div class="first-says"><p class="first-caption" data-caption="${name}" role="status" aria-live="polite"></p>${extra}</div></section>`;
 root.innerHTML=`<section class="first-page" aria-labelledby="learning-title"><header class="first-head"><h1 id="learning-title" tabindex="-1">${esc(t.title)}</h1><p class="page-lead">${esc(t.lead)}</p></header>
<div class="sign-board">${signGroups.map(group=>`<div role="group" aria-label="${esc(t.groups[group])}"><p>${esc(t.groups[group])}</p><div>${signs.filter(item=>item.group===group).map(item=>`<button type="button" class="sign-key" data-sign="${item.id}" aria-label="${esc(t.signs[item.id].is)}" dir="ltr">${esc(item.key)}</button>`).join('')}</div></div>`).join('')}</div>
<div class="first-bench">${picture('sign')}<section class="first-work"><pre class="sign-code" dir="ltr"></pre><h2></h2><p class="sign-why"></p><div class="sign-guess"><p></p><div class="btn-row"></div></div></section></div>
<section class="page-section" aria-labelledby="sign-game"><h2 class="hub-section-title" id="sign-game">${esc(t.game.title)}</h2><p class="page-lead">${esc(t.game.lead)}</p>
<div class="first-bench">${picture('hole','<button type="button" class="btn btn-main" data-act="next" hidden></button>')}<section class="first-work"><ol class="hole-lamps" aria-label="${esc(t.game.progress)}">${holes.map((_,index)=>`<li><button type="button" data-hole="${index}" aria-label="${index+1}"></button></li>`).join('')}</ol><p class="hole-want"></p><pre class="sign-code" data-code="hole" dir="ltr"></pre><div class="hole-keys"></div></section></div></section>
<div class="btn-row page-section">${links.map((link,index)=>`<a class="btn ${index?'btn-text':'btn-side'}" href="${esc(link.href)}">${esc(link.label)}${index?'':pixelIcon('next')}</a>`).join('')}</div></section>`;
 const players={sign:mountPlayer(el('[data-canvas=sign]'),{reduced}),hole:mountPlayer(el('[data-canvas=hole]'),{reduced})};
 const say=(name,text,values,tone='')=>{const line=el(`[data-caption=${name}]`);line.innerHTML=prose(text,values);line.dataset.tone=tone;};
 const mend=(lamp,yes)=>{lamp.toggleAttribute('data-right',yes);lamp.setAttribute('aria-label',`${Number(lamp.dataset.hole)+1}${yes?` ${done}`:''}`);};
 function play(name,source,done,still=false){
  const result=trySource(source),letters=runPicture(result);
  if(letters)players[name].play(letters.paint,letters.length,{done,still});
  else players[name].play(paintShelf(result.values,{failed:result.failed}),result.failed?1100:shelfLength(result.values.length),{done,still});
 }
 function showSign(guess){
  for(const button of root.querySelectorAll('[data-sign]')){button.setAttribute('aria-pressed',String(button.dataset.sign===work.id));button.toggleAttribute('data-seen',work.seen.includes(button.dataset.sign));}
  el('.sign-code').innerHTML=signPieces(sign()).map(piece=>piece.own||piece.gone?`<span class="${piece.own?'sign-own':'sign-with'}"${out&&piece.gone?' data-out':''}>${esc(piece.text)}</span>`:esc(piece.text)).join('');
  el('.first-work h2').textContent=copy().is;el('.sign-why').innerHTML=prose(copy().why);
  const row=el('.sign-guess .btn-row');el('.sign-guess p').innerHTML=out?'':prose(copy().ask??t.ask);
  row.innerHTML=out?`<button type="button" class="btn btn-side" data-act="back">${pixelIcon('reset')}${esc(t.back)}</button>`:['stops','runs'].map(answer=>`<button type="button" class="btn btn-side" data-guess="${answer}">${esc(t.guesses[answer])}</button>`).join('');
  if(!out){say('sign',t.shown);play('sign',sign().code,null,true);return;}
  say('sign',t.trying);const source=withoutSign(sign()),happened=trySource(source).failed?'stops':'runs';
  play('sign',source,()=>{
   if(!work.seen.includes(work.id)){work.seen.push(work.id);save();el(`[data-sign="${work.id}"]`).setAttribute('data-seen','');}
   say('sign',t.answer,{verdict:guess===happened?t.hit:t.miss,reason:copy().without},guess===happened?'right':'');
  });
 }
 function showHole(){
  root.querySelectorAll('[data-hole]').forEach((lamp,index)=>{mend(lamp,work.right.includes(index));if(index===work.hole)lamp.setAttribute('aria-current','step');else lamp.removeAttribute('aria-current');});
  el('.hole-want').innerHTML=`${esc(t.game.want)} <b dir="ltr">${esc(hole().want.join('  '))}</b>`;
  const [before,after]=hole().code;el('[data-code=hole]').innerHTML=`${esc(before)}<span class="sign-hole"${choice?' data-filled':''}>${esc(choice??'')}</span>${esc(after)}`;
  el('.hole-keys').innerHTML=hole().keys.map(key=>`<button type="button" class="sign-key" data-key="${esc(key)}" aria-label="${esc(t.marks[key]??key)}" dir="ltr" aria-pressed="${key===choice}">${esc(key)}</button>`).join('');
  el('[data-act=next]').hidden=true;
 }
 function openHole(index){work.hole=index;choice=null;save();showHole();say('hole',t.game.ready);players.hole.play(paintShelf([]),0);}
 function answer(key){
  choice=key;showHole();el(`[data-key="${key}"]`)?.focus({preventScroll:true});const index=work.hole,result=tryHole(hole(),key);say('hole',t.trying);
  play('hole',fillHole(hole(),key),()=>{
   if(!result.right){say('hole',t.game.wrong[index][hole().keys.filter(item=>item!==hole().answer).indexOf(key)],{},'wrong');return;}
   if(!work.right.includes(index)){work.right.push(index);save();}
   const all=work.right.length===holes.length;mend(el(`[data-hole="${index}"]`),true);
   say('hole',all?t.game.all:t.game.right,{value:result.values.join('  ')},'right');
   const button=el('[data-act=next]');button.hidden=all;button.innerHTML=esc(t.game.next)+pixelIcon('next');
  });
 }
 function click(event){
  const button=event.target.closest('button');if(!button)return;const {sign:id,act,hole:index,key,guess}=button.dataset;
  // On a phone the picture stands above the keys: bring it back into view when it starts to move.
  const look=name=>{if(matchMedia('(max-width:1000px)').matches)el(`[data-canvas=${name}]`).scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});};
  if(id){work.id=id;out=false;save();showSign();look('sign');}
  if(guess){out=true;showSign(guess);el('[data-act=back]').focus({preventScroll:true});look('sign');}
  if(act==='back'){out=false;showSign();el('[data-guess]').focus({preventScroll:true});}
  if(index!==undefined)openHole(Number(index));
  if(key){answer(key);look('hole');}
  if(act==='next'){const left=holes.map((_,i)=>(work.hole+1+i)%holes.length).find(i=>!work.right.includes(i));openHole(left??0);el('[data-key]').focus({preventScroll:true});}
 }
 root.addEventListener('click',click);showSign();openHole(work.hole);
 return {dispose(){players.sign.dispose();players.hole.dispose();root.removeEventListener('click',click);}};
}
