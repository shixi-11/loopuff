import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lampLevels, lampLevelIds, lampPlaces, lampPrograms, runLamps} from '../src/lamps.js';
import {gameGroups, renderGameList} from '../src/game-list.js';
import {districtCatalog} from '../src/district-catalog.js';
import {loadFirstWork} from '../src/first-work.js';
import {locales} from '../src/course.js';
import {parseRoute, routeUrl} from '../src/routing.js';

const catalog = id => JSON.parse(readFileSync(new URL(`../public/locales/${id}.json`, import.meta.url), 'utf8'));
const solved = {
  list: 'for lamp in [1, 2, 3, 4, 5, 6] {\n  lamp.log()\n}',
  count: lampPrograms.count.replace('< 4', '<= 12'),
  skip: lampPrograms.skip.replace('+ 1', '+ 2'),
  back: lampPrograms.back.replace('> 8', '> 0'),
  any: lampPrograms.any.replace('< 13', '<= street'),
};

test('no level is finished by the program it starts with, and the hinted change finishes it', () => {
  for (const id of lampLevelIds) { assert.notEqual(runLamps(id, lampPrograms[id]).outcome, 'done', id); assert.equal(runLamps(id, solved[id]).outcome, 'done', id); }
});

test('any way of lighting the lamps is welcome', () => {
  assert.equal(runLamps('list', '1.log()\n2.log()\n3.log()\n4.log()\n5.log()\n6.log()').outcome, 'done');
  assert.equal(runLamps('skip', 'for half in [1, 2, 3, 4, 5, 6] {\n  (half * 2).log()\n}').outcome, 'done');
  assert.equal(runLamps('any', 'let lamp = 1\nwhile lamp < street + 1 {\n  lamp.log()\n  lamp = lamp + 1\n}').outcome, 'done');
});

test('what went wrong is named', () => {
  const end = (id, source) => { const {outcome, value, street} = runLamps(id, source); return [outcome, value, street]; };
  assert.deepEqual(end('list', lampPrograms.list), ['dark', 3, 6]);
  assert.deepEqual(end('skip', lampPrograms.skip), ['extra', 3, 12]);
  assert.deepEqual(end('any', lampPrograms.any), ['off', '8', 7]);
  assert.deepEqual(end('list', solved.list.replace('6', '6, 6')), ['twice', 6, 6]);
  assert.equal(end('back', solved.count)[0], 'order');
  assert.equal(end('count', '')[0], 'nothing'); assert.equal(end('count', '"a".log()')[0], 'off'); assert.equal(end('count', '0.log()')[0], 'off');
  assert.equal(runLamps('count', lampPrograms.count.replace('+ 1', '- 1')).code, 'limit');
  const wrong = runLamps('any', 'let lamp = 1\nlamb.log()'); assert.equal(wrong.code, 'name'); assert.equal(wrong.name, 'lamb'); assert.equal(wrong.line, 2);
});

test('long programs are judged by every lamp they print, not by what the picture has room for', () => {
  assert.equal(runLamps('count', `let i = 0\nwhile i < 1500 {\n  i = i + 1\n}\n${solved.count}`).outcome, 'done');
  const twice = runLamps('count', `for i in [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] {\n  i.log()\n}\n${solved.count}`);
  assert.equal(twice.outcome, 'twice'); assert.ok(twice.steps.length <= 41);
  assert.equal(runLamps('count', '// only a note').outcome, 'nothing');
});

test('lamps stand on the picture, and the walk visits the lamps that were printed', () => {
  for (const {streets} of Object.values(lampLevels)) for (const count of streets) { const places = lampPlaces(count); assert.equal(places.length, count); assert.ok(places[0] >= 30 && places.at(-1) <= 290); }
  const {steps} = runLamps('any', solved.any); assert.equal(steps.filter(step => step.kind === 'light').length, 19); assert.equal(steps.filter(step => step.kind === 'street').length, 1);
  assert.equal(steps.filter(step => step.kind === 'stop').length, 2);
});

test('the list names every game of the street once, with a word on each in every language', () => {
  const games = gameGroups.flatMap(group => group.games); assert.equal(new Set(games).size, games.length);
  for (const shop of districtCatalog) assert.ok(games.includes(shop.id), shop.id);
  for (const [id] of locales) {
    const text = catalog(id).district.list; assert.deepEqual(Object.keys(text.notes).sort(), [...games].sort(), id);
    const html = renderGameList({text, titles: game => game, href: game => `/${game}/`}); assert.equal(html.match(/<a /g).length, games.length); assert.doesNotMatch(html, /undefined/);
    const url = routeUrl('https://example.com/games/loopuff/en/', id, 'lamps'); assert.equal(url.pathname, `/games/loopuff/${id}/play/lamps/`); assert.deepEqual(parseRoute(url.pathname), {locale: id, view: 'lamps'});
  }
});

test('levels that were lit are kept beside the older pages', () => {
  const store = {getItem: () => JSON.stringify({agent: {id: 'wait', ran: ['share']}, lamps: {id: 'skip', ran: ['list', 'gone'], drafts: {count: 'x', list: lampPrograms.list}}})};
  const work = loadFirstWork(store); assert.deepEqual(work.lamps, {id: 'skip', ran: ['list'], drafts: {count: 'x'}}); assert.deepEqual(work.agent.ran, ['share']);
  assert.deepEqual(loadFirstWork({getItem: () => null}).lamps.ran, []);
});
