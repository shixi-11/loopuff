import {guideStations,executeGuide} from './guide.js';
import {course} from './course.js';
import {pixelIcon} from './pixel-icons.js';

// The 编程入门 landing page: the two ways in beside a real program and its real
// output; the route is mounted under it.
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const hubSampleId='branch';

export function hubSample(){
 const station=guideStations.find(item=>item.id===hubSampleId);
 const report=executeGuide(station.source);
 return {source:station.source,logs:report.ok?report.result.logs:[]};
}

export function renderHub({hub,paths,output,ui,stop,href}){
 const sample=hubSample();
 return `<section class="hub" aria-labelledby="learning-title"><header class="hub-hero"><div class="hub-hero-copy"><h1 id="learning-title">${esc(hub.title)}</h1><p>${esc(hub.lead)}</p><div class="btn-row"><a class="btn btn-main" data-action="open-${stop.view}" href="${esc(href(stop.view))}">${pixelIcon('run')}${esc(stop.resumed?ui.resume:hub.begin)}</a><a class="btn btn-text" data-action="open-advance" href="${esc(href('advance'))}">${esc(paths.enterAdvance)}</a></div></div><figure class="hub-sample"><pre dir="ltr"><code>${esc(sample.source)}</code></pre><figcaption><span>${esc(output)}</span><bdi dir="ltr">${esc(sample.logs.join(' '))}</bdi></figcaption></figure></header></section>`;
}

/** Programs somebody once wrote on this page. They stay readable and go on in the lesson about the same thing. */
export function keptDrafts(drafts){return guideStations.filter(station=>typeof drafts[station.id]==='string'&&drafts[station.id].trim()&&drafts[station.id]!==station.source).map(station=>({id:station.id,source:drafts[station.id]}));}
export function renderDrafts({hub,lessons,drafts,edit,href}){
 const kept=keptDrafts(drafts);if(!kept.length)return '';
 return `<details class="hub-drafts"><summary>${esc(hub.kept)}</summary><ul>${kept.map(({id,source})=>{const index=course.findIndex(item=>item.id===id);return `<li><h3>${esc(lessons[index].title)}</h3><pre dir="ltr">${esc(source)}</pre><a class="btn btn-text" data-lesson="${index}" data-practice="rewrite" href="${esc(href(id))}">${esc(edit)}</a></li>`;}).join('')}</ul></details>`;
}
