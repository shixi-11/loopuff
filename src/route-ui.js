// The six stops, short on the landing page and with every exercise on the route page.
import {routeStops} from './route-stops.js';
import {loadAcademy} from './academy-work.js';
import {pixelIcon} from './pixel-icons.js';
import {pixelPicture} from './pixel-pictures.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const inAcademy = href => /\/guide\/(build|arena)\//.test(href) ? ' data-academy-link' : '';
const pictures = {play: 'controller', special: 'deep'};

/** `route` holds what routeStops needs; `names` the title of each part that is a page or a group. */
export function mountRoute(root, {hub, title, names, route, map, onNavigate, embedded = false}) {
  const stops = routeStops({...route, academy: loadAcademy()});
  const picture = stop => `<span class="hub-station-art">${pixelPicture(pictures[stop.id] || stop.id, {lit: stop.state !== 'open'})}</span>`;
  const count = item => item.total ? `<span class="hub-station-count" dir="ltr">${item.done} / ${item.total}${item.done >= item.total ? pixelIcon('done') : ''}</span>` : '';
  const node = item => `<li><a href="${esc(item.href)}" data-done="${!!item.done}"${inAcademy(item.href)}>${item.art ? pixelPicture(item.art, {lit: item.done}) : ''}<span>${esc(item.label)}</span>${item.code ? `<code dir="ltr">${esc(item.code)}</code>` : ''}${item.pips ? `<span class="academy-pips" aria-hidden="true">${item.pips.map(done => `<i data-done="${done}"></i>`).join('')}</span>` : item.done ? pixelIcon('done') : ''}</a></li>`;
  // A stop of one page needs no list.
  const parts = stop => {
    if (stop.parts.length < 2) return '';
    // Pages without a list of their own stand together where they come in the order.
    const rows = [];
    for (const part of stop.parts) { if (part.nodes.length) rows.push(part); else if (part.total) rows.push(part); else if (Array.isArray(rows.at(-1))) rows.at(-1).push(part); else rows.push([part]); }
    const heading = part => part.nodes[0]?.art || !part.nodes.length ? `<a href="${esc(part.href)}"${inAcademy(part.href)}>${esc(names[part.id])}</a>` : esc(names[part.id]);
    return `<div class="route-parts">${rows.map(row => Array.isArray(row)
      ? `<ul class="route-nodes">${row.map(part => node({label: names[part.id], href: part.href, done: false})).join('')}</ul>`
      : `<section><h3>${heading(row)}${count(row)}</h3>${row.nodes.length ? `<ul class="route-nodes${row.nodes[0].art ? ' route-games' : ''}">${row.nodes.map(node).join('')}</ul>` : ''}</section>`).join('')}</div>`;
  };
  if (embedded) root.innerHTML = `<section aria-labelledby="hub-route-title"><header class="hub-route-head"><h2 id="hub-route-title" class="hub-section-title">${esc(hub.route)}</h2><a class="btn btn-text" href="${esc(map)}" data-action="open-map">${esc(title)}</a></header><ol class="hub-stations">${stops.map(stop => `<li class="hub-stop" data-state="${stop.state}">${picture(stop)}<div class="hub-stop-copy"><a class="hub-stop-link" href="${esc(stop.href)}"${inAcademy(stop.href)}>${esc(hub.stops[stop.id].title)}</a><p>${esc(hub.stops[stop.id].summary)}</p></div>${stop.parts.length > 1 ? `<ul class="hub-stop-parts">${stop.parts.filter(part => part.id !== 'again').map(part => `<li><a href="${esc(part.href)}"${inAcademy(part.href)}>${esc(names[part.id])}</a></li>`).join('')}</ul>` : ''}${count(stop)}</li>`).join('')}</ol></section>`;
  else root.innerHTML = `<section class="hub route-page"><header><h1 id="learning-title">${esc(title)}</h1><p class="page-lead">${esc(hub.intro)}</p></header><ol class="route-stages">${stops.map(stop => `<li class="route-stage" data-state="${stop.state}"><header>${picture(stop)}<div><h2>${esc(hub.stops[stop.id].title)}</h2><p>${esc(hub.stops[stop.id].summary)}</p></div>${count(stop)}<a class="btn ${stop.state === 'next' ? 'btn-main' : 'btn-side'}" href="${esc(stop.href)}"${inAcademy(stop.href)}>${esc(hub.enter)}<span class="sr-only"> ${esc(hub.stops[stop.id].title)}</span></a></header>${parts(stop)}</li>`).join('')}</ol></section>`;
  const onClick = event => {
    const link = event.target.closest('a[data-academy-link]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); onNavigate(link.href, new URL(link.href).pathname.includes('/guide/arena/') ? 'arena' : 'build');
  };
  root.addEventListener('click', onClick);
  return {dispose() { root.removeEventListener('click', onClick); }};
}
