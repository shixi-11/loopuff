// /guide/signs/: every sign of a first program can be taken out, to see what it was there for.
import {signs,signGroups,signPieces,withoutSign,trySource,hasLetters,holes,tryHole,fillHole} from './signs.js';
import {mountPlayer,paintShelf,shelfLength,letterPicture} from './lamp-player.js';
import {pixelIcon} from './pixel-icons.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prose=(text,values={})=>esc(String(text??'').replace(/\{(\w+)\}/g,(match,key)=>Object.hasOwn(values,key)?values[key]:match)).replace(/`([^`]+)`/g,'<code dir="ltr">$1</code>');
const firstShown=source=>trySource(source).values[0]??source.match(/\d+/)?.[0]??'';

export function mountSigns(root,{text:t,model={},reduced={matches:false},links=[]}){
 const work=model.signs??={id:signs[0].id,out:false,hole:0,right:[]};
 let choice=null;
 const el=selector=>root.querySelector(selector),sign=()=>signs.find(item=>item.id===work.id),copy=()=>t.signs[work.id],hole=()=>holes[work.hole];
 const picture=name=>`<section class="first-picture" aria-label="${esc(t.picture)}"><canvas data-canvas="${name}" role="img" aria-label="${esc(t.scene)}"></canvas><p class="first-caption" data-caption="${name}" role="status" aria-live="polite"></p></section>`;
 root.innerHTML=`<section class="first-page" aria-labelledby="learning-title"><header class="first-head"><h1 id="learning-title" tabindex="-1">${esc(t.title)}</h1><p class="page-lead">${esc(t.lead)}</p></header>
<div class="sign-board">${signGroups.map(group=>`<div role="group" aria-label="${esc(t.groups[group])}"><p>${esc(t.groups[group])}</p><div>${signs.filter(item=>item.group===group).map(item=>`<button type="button" class="sign-key" data-sign="${item.id}" dir="ltr">${esc(item.key)}</button>`).join('')}</div></div>`).join('')}</div>
<div class="first-bench">${picture('sign')}<section class="first-work" aria-live="off"><pre class="sign-code" dir="ltr"></pre><h2></h2><p class="sign-why"></p><div class="btn-row"><button type="button" class="btn btn-main" data-act="cut"></button></div></section></div>
<section class="page-section" aria-labelledby="sign-game"><h2 class="hub-section-title" id="sign-game">${esc(t.game.title)}</h2><p class="page-lead">${esc(t.game.lead)}</p>
<div class="first-bench">${picture('hole')}<section class="first-work"><ol class="hole-lamps" aria-label="${esc(t.game.progress)}">${holes.map((_,index)=>`<li><button type="button" data-hole="${index}" aria-label="${index+1}"></button></li>`).join('')}</ol><p class="hole-want"></p><pre class="sign-code" data-code="hole" dir="ltr"></pre><div class="hole-keys"></div><div class="btn-row"><button type="button" class="btn btn-main" data-act="next" hidden></button></div></section></div></section>
<div class="btn-row page-section">${links.map((link,index)=>`<a class="btn ${index?'btn-text':'btn-side'}" href="${esc(link.href)}">${esc(link.label)}${index?'':pixelIcon('next')}</a>`).join('')}</div></section>`;
 const players={sign:mountPlayer(el('[data-canvas=sign]'),{reduced}),hole:mountPlayer(el('[data-canvas=hole]'),{reduced})};
 const say=(name,text,values,tone='')=>{const line=el(`[data-caption=${name}]`);line.innerHTML=prose(text,values);line.dataset.tone=tone;};
 function play(name,source,done,{still=false,rest}={}){
  const result=trySource(source),letters=hasLetters(source)&&!result.failed?letterPicture(result.report):null;
  if(still||!letters)players[name].play(paintShelf(still?[]:result.values,{failed:!still&&result.failed,rest:rest??firstShown(source)}),still?0:result.failed?1300:shelfLength(result.values.length),{done});
  else players[name].play(letters.paint,letters.length,{done});
  return result;
 }
 function code(){
  el('.sign-code').innerHTML=signPieces(sign()).map(piece=>piece.own||piece.gone?`<span class="${piece.own?'sign-own':'sign-with'}"${work.out&&piece.gone?' data-out':''}>${esc(piece.text)}</span>`:esc(piece.text)).join('');
  el('[data-act=cut]').innerHTML=pixelIcon(work.out?'reset':'minus')+esc(work.out?t.back:t.cut);
 }
 function showSign(){
  for(const button of root.querySelectorAll('[data-sign]'))button.setAttribute('aria-pressed',String(button.dataset.sign===work.id));
  code();el('.first-work h2').textContent=copy().is;el('.sign-why').innerHTML=prose(copy().why);
  const source=work.out?withoutSign(sign()):sign().code,rest=firstShown(sign().code);
  if(work.out)say('sign',t.trying);else say('sign',t.guess);
  const result=play('sign',source,()=>{if(work.out)say('sign',copy().without,{},result?.failed?'wrong':'');},{rest});
 }
 function showHole(){
  const lamps=root.querySelectorAll('[data-hole]');lamps.forEach((lamp,index)=>{lamp.toggleAttribute('data-right',work.right.includes(index));if(index===work.hole)lamp.setAttribute('aria-current','step');else lamp.removeAttribute('aria-current');});
  el('.hole-want').innerHTML=`${esc(t.game.want)} <b dir="ltr">${esc(hole().want.join('  '))}</b>`;
  const [before,after]=hole().code;el('[data-code=hole]').innerHTML=`${esc(before)}<span class="sign-hole"${choice?' data-filled':''}>${esc(choice??'')}</span>${esc(after)}`;
  el('.hole-keys').innerHTML=hole().keys.map(key=>`<button type="button" class="sign-key" data-key="${esc(key)}" dir="ltr" aria-pressed="${key===choice}">${esc(key)}</button>`).join('');
  el('[data-act=next]').hidden=true;
 }
 function openHole(index){work.hole=index;choice=null;showHole();say('hole',t.game.ready);players.hole.play(paintShelf([],{rest:''}),0);}
 function answer(key){
  choice=key;showHole();const result=tryHole(hole(),key),source=fillHole(hole(),key);say('hole',t.trying);
  play('hole',source,()=>{
   if(!result.right){say('hole',result.failed?t.game.unread:t.game.other,{key,value:result.values.join('  ')},'wrong');return;}
   if(!work.right.includes(work.hole))work.right.push(work.hole);
   const all=work.right.length===holes.length;el(`[data-hole="${work.hole}"]`).setAttribute('data-right','');
   say('hole',all?t.game.all:t.game.right,{key,value:result.values.join('  ')},'right');
   const button=el('[data-act=next]');button.hidden=all;button.innerHTML=esc(t.game.next)+pixelIcon('next');
  },{rest:hole().want[0]});
 }
 function click(event){
  const button=event.target.closest('button');if(!button)return;const {sign:id,act,hole:index,key}=button.dataset;
  // On a phone the picture stands above the keys: bring it back into view when it starts to move.
  const look=name=>{if(matchMedia('(max-width:850px)').matches)el(`[data-canvas=${name}]`).scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});};
  if(id){work.id=id;work.out=false;showSign();look('sign');}
  if(act==='cut'){work.out=!work.out;showSign();look('sign');}
  if(index!==undefined)openHole(Number(index));
  if(key){answer(key);look('hole');}
  if(act==='next'){const left=holes.map((_,i)=>(work.hole+1+i)%holes.length).find(i=>!work.right.includes(i));openHole(left??0);}
 }
 root.addEventListener('click',click);showSign();openHole(work.hole);
 return {dispose(){players.sign.dispose();players.hole.dispose();root.removeEventListener('click',click);}};
}
