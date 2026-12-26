import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {course} from '../src/course.js';
import {routeStops, routeLessons} from '../src/route-stops.js';
import {loadFirstWork} from '../src/first-work.js';
import {renderDrafts, keptDrafts} from '../src/learning-hub.js';
import {guideStations} from '../src/guide.js';
import {tvmPrograms} from '../src/tvm.js';
import {mountRoute} from '../src/route-ui.js';

const empty = {getItem: () => null, setItem() {}};
const stops = (change = {}) => routeStops({first: loadFirstWork(empty), startIds: ['run', 'change'], startPassed: [], completed: [], academy: {passed: {}, arena: {}},
  titles: {lesson: id => id, step: id => id, track: id => id},
  urls: {note: '/note/', signs: '/signs/', arena: '/arena/', play: '/play/', compare: '/compare/', pet: '/pet/', tvm: '/tvm/', agent: '/agent/', start: id => `/start/${id}/`, lesson: id => `/learn/${id}/`, build: (game, step) => `/build/?${game ?? ''}${step ?? ''}`}, ...change});
const next = list => list.find(stop => stop.state === 'next')?.id;

test('the six stops hold every lesson once', () => {
  assert.deepEqual(stops().map(stop => stop.id), ['note', 'signs', 'play', 'special', 'tvm', 'agent']);
  assert.deepEqual(Object.values(routeLessons).flat().sort(), course.map(item => item.id).sort());
});

test('a newcomer starts at the note, and earlier work is neither lost nor asked for again', () => {
  assert.equal(next(stops()), 'note');
  assert.equal(next(stops({startPassed: ['run']})), 'signs');
  const later = stops({completed: ['signal', 'message']});
  assert.equal(next(later), 'play');
  assert.deepEqual(later[3].parts[0].nodes.map(node => node.done), [false, true, false, false]);
  assert.ok(later[2].parts.at(-1).nodes[0].done);
  assert.equal(later[3].href, '/learn/reply/');
});

test('programs run on the TVM page count for its stop', () => {
  const first = loadFirstWork({getItem: () => JSON.stringify({tvm: {ran: ['keep', 'meet', 'unknown'], drafts: {keep: 'let a\na ! 1'}}})});
  assert.deepEqual(first.tvm.ran, ['keep', 'meet']); assert.equal(first.tvm.drafts.keep, 'let a\na ! 1'); assert.equal(first.tvm.drafts.wait, tvmPrograms.wait);
  const stop = stops({first})[4]; assert.deepEqual([stop.done, stop.total], [2, 4]);
});

test('programs once written on the landing page stay readable', () => {
  const drafts = {signal: '9.log()', addition: guideStations[1].source, names: '  ', 'start-run': '8.log()'};
  assert.deepEqual(keptDrafts(drafts), [{id: 'signal', source: '9.log()'}]);
  const lessons = JSON.parse(readFileSync(new URL('../public/locales/zh.json', import.meta.url), 'utf8')).lessons, given = {hub: {kept: 'kept'}, lessons, edit: 'edit', href: id => `/learn/${id}/`};
  assert.match(renderDrafts({...given, drafts}), /9\.log\(\)[\s\S]*data-lesson="0" data-practice="rewrite" href="\/learn\/signal\/"/);
  assert.equal(renderDrafts({...given, drafts: {}}), '');
});

test('both forms of the route show every stop, its pages and their addresses', () => {
  const zh = JSON.parse(readFileSync(new URL('../public/locales/zh.json', import.meta.url), 'utf8')), root = {innerHTML: '', addEventListener() {}, removeEventListener() {}};
  const route = {first: loadFirstWork(empty), startIds: ['run'], startPassed: [], completed: ['message'], titles: {lesson: id => id, step: id => id, track: id => id}, urls: {note: '/note/', signs: '/signs/', arena: '/guide/arena/', play: '/play/', compare: '/compare/', pet: '/pet/', tvm: '/tvm/', agent: '/agent/', start: id => `/start/${id}/`, lesson: id => `/learn/${id}/`, build: () => '/guide/build/'}};
  const names = {...zh.learningHub.parts, signs: 'signs', build: 'build', arena: 'arena', play: 'play', compare: 'compare', pet: 'pet'};
  for (const embedded of [true, false]) {
    mountRoute(root, {hub: zh.learningHub, title: 'route', map: '/map/', names, route, embedded});
    for (const href of ['/note/', '/signs/', '/play/', '/compare/', '/pet/', '/tvm/', '/agent/', '/guide/build/', '/guide/arena/']) assert.ok(root.innerHTML.includes(`href="${href}"`), `${embedded} ${href}`);
    assert.doesNotMatch(root.innerHTML, /undefined/);
    for (const stop of Object.values(zh.learningHub.stops)) assert.ok(root.innerHTML.includes(stop.title));
  }
});
