import {pixelIcon} from './pixel-icons.js';
import {arcadeArt} from './arcade-art.js';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function homeSections({text:t,paths,guide,urls,games}){
 return ` <section class="home-games" aria-labelledby="home-games-title"><header><div><h2 id="home-games-title">${esc(t.practiceTitle)}</h2><p>${esc(t.practiceIntro)}</p></div><a class="btn btn-side" data-action="open-play" href="${esc(urls.play)}">${pixelIcon('street')}${esc(t.allGames)}</a></header><div class="home-game-grid">${games.map((game,index)=>`<a data-action="open-${game.id}" class="home-game" href="${esc(game.href||urls[game.id])}"><div class="home-game-art" aria-hidden="true">${game.id==='vault'?arcadeArt('vault'):game.art}</div><h3>${esc(game.title)}</h3><p>${esc(game.note??t.gameNotes[index])}</p></a>`).join('')}</div></section>
 <section class="home-method" aria-labelledby="home-method-title"><h2 id="home-method-title">${esc(t.roadTitle)}</h2><ol>${t.roadSteps.map(([title,body],i)=>`<li>${pixelIcon(['book','code','rank'][i])}<h3>${esc(title)}</h3><p>${esc(body)}</p></li>`).join('')}</ol></section>
 <section class="home-help"><div><h2>${esc(t.helpTitle)}</h2><p>${esc(t.help)}</p></div><div><a class="btn btn-side" data-action="open-tvm" href="${esc(urls.tvm)}">${pixelIcon('tvm')}${esc(guide.tvmLabel)}</a><a class="btn btn-side" data-action="open-map" href="${esc(urls.map)}">${pixelIcon('route')}${esc(guide.mapLabel)}</a><a class="btn btn-text" data-action="open-compare" href="${esc(urls.compare)}">${esc(guide.compareLabel)}</a></div></section>`;
}
