import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {locales} from '../src/course.js';
import {parseRoute, routeUrl} from '../src/routing.js';
import {sceneShots} from '../src/lamp-scene.js';
import {tvmPrograms, tvmProgramIds, runForTvm} from '../src/tvm.js';

const catalog = id => JSON.parse(readFileSync(new URL(`../public/locales/${id}.json`, import.meta.url), 'utf8')).tvm;
const receive = '?(mail <- box) mail.log()';

test('each program on the TVM page ends the way its text says', () => {
  const ends = Object.fromEntries(tvmProgramIds.map(id => [id, runForTvm(tvmPrograms[id]).outcome]));
  assert.deepEqual(ends, {keep: 'unread', wait: 'waiting', meet: 'received', hidden: 'error'});
  const hidden = runForTvm(tvmPrograms.hidden);
  assert.deepEqual([hidden.code, hidden.line, hidden.name], ['name', 4, 'safe']);
  assert.deepEqual(runForTvm(tvmPrograms.meet).state.shown, ['7']);
});

test('the change each program asks for works', () => {
  for (const source of [`${tvmPrograms.keep}\n${receive}`, `${tvmPrograms.wait}\nbox ! 7`, `let box\nbox ! 7\n${receive}`, 'let safe in {\n  safe ! 7\n  ?(mail <- safe) mail.log()\n}']) {
    const told = runForTvm(source);
    assert.equal(told.outcome, 'received', source); assert.deepEqual(told.state.shown, ['7'], source);
  }
});

test('a letter in another mailbox stays lit while the program waits', () => {
  const told = runForTvm(`let box\nlet other\nother ! 7\n${receive}`);
  assert.equal(told.outcome, 'elsewhere'); assert.equal(told.value, '7');
  const {shots, last} = sceneShots(told);
  assert.equal(shots.at(-1).state, 'waiting'); assert.deepEqual(last, {state: 'waiting', value: '7'});
});

test('letters and waits left over are told, and other lines run on', () => {
  const two = runForTvm(`let box\nbox ! 7\nbox ! 8\n${receive}`);
  assert.deepEqual([two.outcome, two.value, two.left], ['received', '7', '8']); assert.equal(sceneShots(two).last.inside, '8');
  assert.equal(runForTvm(`let box\nbox ! 7\n${receive}\n${receive}`).waiting, 1);
  assert.equal(runForTvm('let a\nlet b\na ! 1\n?(x <- a & y <- b) x.log()').outcome, 'unmatched');
  assert.equal(runForTvm('let box\nbox ! 7\n?(8 <- box) 1.log()').outcome, 'unmatched');
  assert.deepEqual(runForTvm(`let box\n${receive}\n1.log()\nbox ! 7`).state.shown, ['1', '7']);
});

test('a long run ends soon and still ends the right way', () => {
  const counted = runForTvm('let box\nlet i = 0\nwhile i < 200 { i = i + 1 }\nbox ! 7');
  assert.deepEqual([counted.outcome, counted.value], ['unread', '7']);
  for (const source of ['let box\nwhile true { box ! 1 }', 'let box\nfor i in 0..100 { box ! i }']) assert.ok(sceneShots(runForTvm(source)).length < 20000, source);
});

test('empty and broken programs are told apart', () => {
  assert.equal(runForTvm('').outcome, 'nothing');
  assert.equal(runForTvm('let box\nbox !').outcome, 'error');
});

test('every language has the page, its address and the same slots', () => {
  const slots = value => typeof value === 'string' ? (value.match(/\{\w+\}|`[^`]+`/g) || []).sort().join() : JSON.stringify(Object.entries(value).map(([key, item]) => [key, slots(item)]));
  const reference = slots(catalog('zh'));
  for (const [id] of locales) {
    const text = catalog(id);
    assert.equal(slots(text), reference, id);
    assert.deepEqual(Object.keys(text.programs), tvmProgramIds, id);
    const url = routeUrl('https://example.com/games/loopuff/en/', id, 'tvm');
    assert.equal(url.pathname, `/games/loopuff/${id}/guide/tvm/`);
    assert.deepEqual(parseRoute(url.pathname), {locale: id, view: 'tvm'});
  }
});
