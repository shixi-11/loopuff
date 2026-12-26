// /guide/compare/: a Tolang program beside the same program in another language,
// then one small feature built both ways.
import {languagePairs,pairLanguages,pairTokens,pairRoles,colourSource,writePair,spell} from './language-pairs.js';
import {boardSource,websiteFiles} from './board-code.js';
import {trySource} from './signs.js';
import {mountPlayer,paintShelf,shelfLength,letterPicture,runPicture} from './lamp-player.js';
import {paintBoard,boardLength,boardStop} from './board-scene.js';
import {pixelIcon} from './pixel-icons.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prose=(text,values={})=>esc(String(text??'').replace(/\{(\w+)\}/g,(match,key)=>Object.hasOwn(values,key)?values[key]:match)).replace(/`([^`]+)`/g,'<code dir="ltr">$1</code>');
const BEST=90;
// Full-width and Arabic keyboards write the same digits with other signs.
const digits=text=>text.normalize('NFKC').replace(/[\u0660-\u0669\u06f0-\u06f9]/g,mark=>mark.charCodeAt(0)&15);
export const scoreProgram=score=>boardSource.replace('submit ! 120',`submit ! ${score}`);
export const scoreFiles=score=>websiteFiles.map(item=>({...item,code:item.code.replace('{score: 120}',`{score: ${score}}`)}));

export function mountCompare(root,{text:t,model={},save=()=>{},reduced={matches:false},links=[]}){
 let pair=languagePairs.find(item=>item.id===model.pair)??languagePairs[0],language=pairLanguages[model.language]?model.language:'python',values=pair.slots,role='';
 const drafts=model.drafts??={},b=t.board;
 const el=selector=>root.querySelector(selector),source=()=>drafts[pair.id]??writePair(pair,'tolang');
 const picture=(name,label,extra='')=>`<section class="first-picture" aria-label="${esc(label)}"><canvas data-canvas="${name}" role="img" aria-label="${esc(name==='web'?b.webScene:name==='mail'?b.tolangScene:t.scene)}"></canvas>${extra}</section>`;
 root.innerHTML=`<section class="first-page compare-both" aria-labelledby="learning-title"><header class="first-head"><h1 id="learning-title" tabindex="-1">${esc(t.title)}</h1><p class="page-lead">${esc(t.lead)}</p></header>
<nav class="pair-picks" aria-label="${esc(t.pick)}">${languagePairs.map(item=>`<button type="button" class="pick" data-pair="${item.id}">${esc(t.programs[item.id])}</button>`).join('')}</nav>
<form class="pair-code"><section><header><label for="pair-source">Tolang</label><div class="btn-row"><button type="button" class="btn btn-text" data-act="reset">${esc(t.reset)}</button><button type="submit" class="btn btn-main">${pixelIcon('run')}${esc(t.run)}</button></div></header><div class="pair-pane"><pre class="pair-light" dir="ltr" aria-hidden="true"></pre><textarea id="pair-source" dir="ltr" maxlength="600" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div></section>
<section><header><div class="pair-languages" role="group" aria-label="${esc(t.languages)}">${Object.entries(pairLanguages).map(([id,name])=>`<button type="button" data-language="${id}">${name}</button>`).join('')}</div></header><div class="pair-pane"><pre class="pair-other" dir="ltr" tabindex="0"></pre></div></section></form>
<div class="first-bench">${picture('pair',t.picture,`<div class="first-says"><p class="first-caption" data-says="pair" role="status" aria-live="polite"></p></div>`)}
<section class="first-work"><h2>${esc(t.same)}</h2><div class="pair-key"></div><p class="pair-note"></p></section></div><p class="pair-only">${esc(t.only)}</p>
<section class="page-section" aria-labelledby="board-title"><h2 class="hub-section-title" id="board-title">${esc(b.title)}</h2><p class="page-lead">${prose(b.lead,{best:BEST})}</p>
<form class="board-form"><label for="board-score">${esc(b.score)}</label><input id="board-score" type="text" inputmode="numeric" maxlength="3" value="120" dir="ltr" autocomplete="off"><button type="submit" class="btn btn-main">${pixelIcon('run')}${esc(b.send)}</button></form>
<div class="board-pair">${picture('web',b.web,`<ol class="board-names">${b.names.map(name=>`<li>${esc(name)}</li>`).join('')}</ol><h3>${esc(b.web)}</h3><p class="first-caption" data-says="web" role="status" aria-live="polite"></p>`)}${picture('mail',b.tolang,`<ol class="board-names board-boxes">${b.boxes.map(name=>`<li>${esc(name)}</li>`).join('')}</ol><h3>${esc(b.tolang)}</h3><p class="first-caption" data-says="mail" role="status" aria-live="polite"></p>`)}</div>
<details class="board-code"><summary>${esc(b.code)}</summary><div class="board-files"></div><dl><dt>${esc(b.after)}</dt><dd>${prose(b.webAfter)}</dd><dd>${prose(b.tolangAfter)}</dd></dl></details><p class="pair-only">${esc(b.scope)}</p></section>
<div class="btn-row page-section">${links.map((link,index)=>`<a class="btn ${index?'btn-text':'btn-side'}" href="${esc(link.href)}">${esc(link.label)}${index?'':pixelIcon('next')}</a>`).join('')}</div></section>`;
 const players=Object.fromEntries(['pair','web','mail'].map(name=>[name,mountPlayer(el(`[data-canvas=${name}]`),{reduced})]));
 const say=(name,text,given,tone='')=>{const line=el(`[data-says=${name}]`);line.innerHTML=prose(text,given);line.dataset.tone=tone;};
 // At most five jobs in one program, so five colours are enough.
 const tones=()=>Object.fromEntries(pairRoles(pair,language).map((item,index)=>[item.role,index]));
 const span=(text,own,tone,extra='')=>own?`<span data-role="${own}" data-tone="${tone[own]}"${extra}>${esc(text)}</span>`:extra?`<span${extra}>${esc(text)}</span>`:esc(text);
 function light(next){role=next;for(const item of root.querySelectorAll('.compare-both [data-role]'))item.toggleAttribute('data-on',item.dataset.role===role);}
 function other(fresh=[]){
  const tone=tones();el('#pair-source').rows=Math.max(4,pair.tolang.split('\n').length,pair[language].split('\n').length);
  el('.pair-other').innerHTML=pairTokens(pair[language],spell(language,values)).map(token=>span(token.text,token.role,tone,fresh.includes(token.slot)?' data-fresh':'')).join('');
  el('.pair-key').innerHTML=pairRoles(pair,language).map(item=>`<button type="button" data-role="${item.role}" data-tone="${tone[item.role]}">${esc(t.roles[item.role])}${item.both?'':`<small>${prose(t.none,{language:pairLanguages[language]})}</small>`}</button>`).join('');
  el('.pair-note').innerHTML=(pair.near?`<b>${esc(t.near)}</b> `:'')+prose(t.notes[pair.id][language]);
  for(const button of root.querySelectorAll('[data-language]'))button.setAttribute('aria-pressed',String(button.dataset.language===language));
 }
 function mine(){
  const read=colourSource(pair,source()),tone=tones(),before=values;
  el('.pair-light').innerHTML=(read?read.parts.map(part=>span(part.text,part.role,tone)).join(''):esc(source()))+'\n';
  root.toggleAttribute('data-apart',!read);
  if(read){values=read.values;other(Object.keys(values).filter(slot=>values[slot]!==before[slot]));}
  return !!read;
 }
 function show(){
  for(const button of root.querySelectorAll('[data-pair]'))button.setAttribute('aria-pressed',String(button.dataset.pair===pair.id));
  const editor=el('#pair-source');editor.value=source();values=pair.slots;other();mine();light('');
  rest(true);
 }
 function rest(first){say('pair',root.hasAttribute('data-apart')&&!first?t.kept:t.ready);players.pair.play(paintShelf([]),0);}
 function run(){
  const result=trySource(source()),letters=runPicture(result),done=()=>{
   if(result.failed)say('pair',t.wrong,{},'wrong');
   else if(result.waiting)say('pair',t.waiting);
   else say('pair',root.hasAttribute('data-apart')?t.alone:t.shown,{value:result.values.join(t.comma),language:pairLanguages[language]},'right');
  };
  say('pair',t.trying);
  if(letters)players.pair.play(letters.paint,letters.length,{done});
  else players.pair.play(paintShelf(result.values,{failed:result.failed}),result.failed?1100:shelfLength(result.values.length),{done});
  el('.first-picture').scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
 }
 const score=()=>{const typed=digits(el('#board-score').value.trim());return /^\d{1,3}$/.test(typed)?Number(typed):null;};
 function files(){
  const given=score()??120;
  el('.board-files').innerHTML=`<section><h3>${esc(b.web)}</h3>${scoreFiles(given).map((item,index)=>`<figure><figcaption>${esc(b.files[index])}<code dir="ltr">${item.file}</code></figcaption><pre dir="ltr">${esc(item.code)}</pre></figure>`).join('')}</section><section><h3>${esc(b.tolang)}</h3><figure><figcaption>${esc(b.program)}<code dir="ltr">board.to</code></figcaption><pre dir="ltr">${esc(scoreProgram(given))}</pre></figure></section>`;
 }
 function board(){say('web',b.webReady);say('mail',b.tolangReady);const given={score:score()??120,best:BEST};players.web.play((ctx,images,ms,clock)=>paintBoard(ctx,images,given,null,clock),0);const start=letterPicture(trySource(scoreProgram(given.score)).report);players.mail.play((ctx,images,ms,clock)=>start.paint(ctx,images,0,clock),0);}
 function send(){
  const given=score();if(given===null){say('web',b.range,{},'wrong');say('mail','');return;}
  const result=trySource(scoreProgram(given)),best=result.values[0],letters=letterPicture(result.report);let told=-1;
  say('mail',t.trying);
  el('.board-pair').scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
  players.web.play((ctx,images,ms,clock)=>{const stop=boardStop(ms);if(stop!==told){told=stop;say('web',b.webStops[stop],{value:best},stop===b.webStops.length-1?'right':'');}paintBoard(ctx,images,{score:given,best},ms,clock);},boardLength);
  players.mail.play(letters.paint,letters.length,{done:()=>say('mail',b.tolangDone,{value:best},'right')});
 }
 function click(event){
  const button=event.target.closest('button');if(!button)return;const {pair:id,language:next,act,role:job}=button.dataset;
  if(job)light(job);
  if(id){pair=languagePairs.find(item=>item.id===id);model.pair=id;save();show();}
  if(next){language=next;model.language=next;save();const now=mine();if(!now)other();light(role);}
  if(act==='reset'){delete drafts[pair.id];save();show();}
 }
 function input(event){
  if(event.target.id==='pair-source'){drafts[pair.id]=event.target.value;save();mine();rest();caret();}
  if(event.target.id==='board-score'){files();if(score()!==null)board();}
 }
 function submit(event){event.preventDefault();if(event.target.matches('.board-form'))send();else run();}
 function caret(){const editor=el('#pair-source'),read=colourSource(pair,source());if(!read)return;const at=editor.selectionStart,part=read.parts.find(item=>at>=item.from&&at<item.from+item.text.length&&item.role)??read.parts.find(item=>item.role&&at===item.from+item.text.length);light(part?.role??'');}
 const over=event=>{const item=event.target.closest?.('.pair-other [data-role],.pair-key [data-role]');if(item)light(item.dataset.role);};
 const slide=event=>{if(event.target.id==='pair-source')el('.pair-light').style.transform=`translate(${-event.target.scrollLeft}px,${-event.target.scrollTop}px)`;};
 const focus=event=>{const item=event.target.closest?.('.pair-key [data-role]');if(item)light(item.dataset.role);};
 const listen={click,input,submit,focusin:focus,keyup:event=>{if(event.target.id==='pair-source')caret();},pointerup:event=>{if(event.target.id==='pair-source')setTimeout(caret);},pointerover:over};
 for(const [name,handler] of Object.entries(listen))root.addEventListener(name,handler);root.addEventListener('scroll',slide,true);
 show();files();board();
 return {dispose(){for(const player of Object.values(players))player.dispose();for(const [name,handler] of Object.entries(listen))root.removeEventListener(name,handler);root.removeEventListener('scroll',slide,true);root.removeAttribute('data-apart');}};
}
