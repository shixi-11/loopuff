import {guideStations,executeGuide} from './guide.js';

// The 编程入门 landing page: a real program with its real output, the two
// ways in, then the route (mounted separately) and the concept library.
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const hubSampleId='branch';

export function hubSample(){
 const station=guideStations.find(item=>item.id===hubSampleId);
 const report=executeGuide(station.source);
 return {source:station.source,logs:report.ok?report.result.logs:[]};
}

export function renderHub({hub,paths,beginner,studio,ui,urls}){
 const sample=hubSample(),concept=beginner.concepts[hubSampleId];
 const column=(view,title,intro,points,action,primary)=>`<article class="hub-path"><h3>${esc(paths[title])}</h3><p>${esc(paths[intro])}</p><ul>${hub[points].map(point=>`<li>${esc(point)}</li>`).join('')}</ul><a class="${primary?'primary':'hub-link'}" data-action="open-${view}" href="${esc(urls[view])}">${esc(paths[action])}</a></article>`;
 return `<nav class="page-trail" aria-label="${esc(ui.navigation)}"><a data-action="home" href="${esc(urls.home)}">${esc(ui.navHome)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(ui.navGuide)}</span></nav>
<section class="hub" aria-labelledby="learning-title"><header class="hub-hero"><div class="hub-hero-copy"><h1 id="learning-title">${esc(hub.title)}</h1><p>${esc(beginner.intro)}</p></div><figure class="hub-sample"><pre dir="ltr"><code>${esc(sample.source)}</code></pre><figcaption><span>${esc(studio.output)}</span><bdi dir="ltr">${esc(sample.logs.join(' → '))}</bdi></figcaption><p>${esc(concept.read)}</p></figure></header>
<section class="hub-paths" aria-labelledby="path-choice"><h2 id="path-choice" class="hub-section-title">${esc(paths.choose)}</h2><div class="hub-columns">${column('start','beginnerTitle','beginnerIntro','beginnerPoints','enterStart',true)}${column('advance','advancedTitle','advancedIntro','advancedPoints','enterAdvance',false)}</div></section></section>`;
}
