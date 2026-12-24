import {guideStations,executeGuide} from './guide.js';
import {pixelIcon} from './pixel-icons.js';

// The 编程入门 landing page: the two ways in beside a real program and its real
// output, then the route (mounted separately) and the concept library.
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const hubSampleId='branch';

export function hubSample(){
 const station=guideStations.find(item=>item.id===hubSampleId);
 const report=executeGuide(station.source);
 return {source:station.source,logs:report.ok?report.result.logs:[]};
}

const plain=label=>String(label).replace(/\s*[↗→]\s*$/,'');

export function renderHub({hub,paths,beginner,studio,ui,urls,started=false}){
 const sample=hubSample();
 return `<section class="hub" aria-labelledby="learning-title"><header class="hub-hero"><div class="hub-hero-copy"><h1 id="learning-title">${esc(hub.title)}</h1><p>${esc(beginner.intro)}</p><div class="btn-row"><a class="btn btn-main" data-action="open-start" href="${esc(urls.start)}">${pixelIcon('run')}${esc(plain(started?ui.resume:paths.enterStart))}</a><a class="btn btn-text" data-action="open-advance" href="${esc(urls.advance)}">${esc(paths.enterAdvance)}</a></div></div><figure class="hub-sample"><pre dir="ltr"><code>${esc(sample.source)}</code></pre><figcaption><span>${esc(studio.output)}</span><bdi dir="ltr">${esc(sample.logs.join(' '))}</bdi></figcaption></figure></header></section>`;
}
