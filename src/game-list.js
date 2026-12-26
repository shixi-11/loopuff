// Every game of the arcade by what one practises in it, in the order the lessons teach it.
import {pixelPicture} from './pixel-pictures.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const gameGroups = Object.freeze([
  {id: 'say', code: '.log()  +', games: ['vault']},
  {id: 'choose', code: 'if … then … else', games: ['flight', 'breakout', 'blocks', 'snake', 'tanks', 'sokoban', 'chase']},
  {id: 'repeat', code: 'for  while', games: ['lamps']},
  {id: 'function', code: 'fn', games: ['dispatch', 'heist']},
]);
const pictures = {vault: 'locked'};

/** `titles` and `href` name and address a game; pages of the arcade itself carry an action. */
export function renderGameList({text: t, titles, href}) {
  return `<section class="game-list" id="missions" aria-labelledby="game-list-title"><h2 id="game-list-title">${esc(t.title)}</h2><p>${esc(t.intro)}</p>${gameGroups.map(group => `<section><h3>${esc(t.groups[group.id])}<code dir="ltr">${esc(group.code)}</code></h3><ul>${group.games.map(id => `<li><a href="${esc(href(id))}" data-game="${id}">${pixelPicture(pictures[id] || id)}<span><b>${esc(titles(id))}</b><small>${esc(t.notes[id])}</small></span></a></li>`).join('')}</ul></section>`).join('')}</section>`;
}
