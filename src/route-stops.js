// The way from the first note to helpers that share work: six stops, each made of pages
// that already keep their own progress. A part without a count has nothing to finish.
import {noteLevels} from './first-note.js';
import {holes} from './signs.js';
import {learningSyntax} from './learning-map.js';
import {academyTracks} from './academy.js';
import {arcadeGameIds} from './arcade-protocol.js';
import {tvmProgramIds} from './tvm.js';
import {teamProgramIds} from './team.js';
import {lampLevelIds} from './lamps.js';

/** Lessons that say something new after the first lines, those that repeat them, and those about letters. */
export const routeLessons = Object.freeze({
  lessons: ['leap', 'comparison', 'repeat', 'counter', 'function'],
  again: ['signal', 'addition', 'names', 'branch'],
  letters: ['reply', 'message', 'join', 'coordination'],
});

export function routeStops({first, startIds, startPassed, completed, academy, urls, titles}) {
  const passed = key => typeof academy.passed[key] === 'string', many = (list, test) => list.filter(test).length;
  const lessons = id => { const ids = routeLessons[id]; return {id, nodes: ids.map(key => ({label: titles.lesson(key), code: learningSyntax[key], href: urls.lesson(key), done: completed.includes(key)}))}; };
  const counted = part => ({...part, done: many(part.nodes, node => node.done), total: part.nodes.length, href: (part.nodes.find(node => !node.done) || part.nodes[0]).href});
  const page = (id, done, total) => ({id, href: urls[id], done, total, nodes: []});
  const rules = track => track.steps.filter(step => step.kind !== 'strategy').map(step => passed(`${track.id}.${step.id}`));
  const build = {id: 'build', href: urls.build(), nodes: academyTracks.map(track => { const pips = rules(track); return {label: titles.track(track.id), href: urls.build(track.id), art: track.id, pips, done: pips.every(Boolean)}; })};
  const arena = {id: 'arena', href: urls.arena, nodes: arcadeGameIds.map(id => { const pips = [passed(`${id}.auto`), !!academy.arena[id]?.rookie, !!academy.arena[id]?.coach]; return {label: titles.track(id), href: urls.build(id, 'auto'), art: id, pips, done: pips[2]}; })};
  for (const part of [build, arena]) { const pips = part.nodes.flatMap(node => node.pips); part.done = many(pips, Boolean); part.total = pips.length; }
  const stops = [
    {id: 'note', parts: [page('note', first.note.done.length, noteLevels.length)]},
    {id: 'signs', parts: [page('signs', first.signs.right.length, holes.length), counted({id: 'start', nodes: startIds.map(id => ({label: titles.step(id), href: urls.start(id), done: startPassed.includes(id)}))})]},
    {id: 'play', parts: [counted(lessons('lessons')), page('lamps', first.lamps.ran.length, lampLevelIds.length), build, arena, page('play'), {...counted(lessons('again')), done: undefined, total: undefined}]},
    {id: 'special', parts: [counted(lessons('letters')), page('compare'), page('pet')]},
    {id: 'tvm', parts: [page('tvm', first.tvm.ran.length, tvmProgramIds.length)]},
    {id: 'agent', parts: [page('agent', first.agent.ran.length, teamProgramIds.length)]},
  ].map(stop => {
    const known = stop.parts.filter(part => part.total);
    return {...stop, done: known.reduce((sum, part) => sum + part.done, 0), total: known.reduce((sum, part) => sum + part.total, 0), href: (known.find(part => part.done < part.total) || stop.parts[0]).href};
  });
  // Whoever has already done lessons or games is not sent back to the first pages.
  const begun = part => part.id !== 'again' && (part.done || part.nodes.some(node => node.done));
  const further = stops.slice(2, 4).some(stop => stop.parts.some(begun)), start = stops[1].parts[1].done > 0;
  const next = stops.findIndex((stop, index) => stop.done < stop.total && !(further && index < 2) && !(start && index < 1));
  return stops.map((stop, index) => ({...stop, state: stop.done >= stop.total ? 'done' : index === next ? 'next' : 'open'}));
}
