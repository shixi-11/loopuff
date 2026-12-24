import {pixelIcon} from './pixel-icons.js';
import {dispatchIds} from './dispatch.js';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const protocol=value=>String(value).split(/(\b(?:cargo|threshold|docks|offset|fuel|reserve|west|east)\b)/).map((part,i)=>i%2?`<bdi dir="ltr">${esc(part)}</bdi>`:esc(part)).join('');
export function applicationPanel(mission,{text,titles,context,href}){
 if(!mission)return '';
 const index=dispatchIds.indexOf(mission);if(index<0)throw Error('Unknown dispatch mission');
 const heading=context==='lesson'?'h2':'h3';
 return `<aside class="learning-application"><span class="eyebrow">${esc(text.title)}</span><${heading}>${esc(titles[index])}</${heading}><p>${esc(text[context])}</p><p>${protocol(text.protocols[mission])}</p><a class="btn btn-text" data-action="open-dispatch" data-mission="${mission}" href="${esc(href)}">${esc(text.apply.replace('{mission}',titles[index]))} ${pixelIcon('next')}</a></aside>`;
}
