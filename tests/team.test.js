import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {locales} from '../src/course.js';
import {parseRoute, routeUrl} from '../src/routing.js';
import {teamPrograms, teamProgramIds, runTeam, statements} from '../src/team.js';
import {teamPicture} from '../src/team-scene.js';
import {rulePages} from '../src/rule-page.js';

const catalog = id => JSON.parse(readFileSync(new URL(`../public/locales/${id}.json`, import.meta.url), 'utf8')).agent;
const last = told => told.plan.steps.at(-1);

test('each program ends the way its text says', () => {
  const told = Object.fromEntries(teamProgramIds.map(id => [id, runTeam(teamPrograms[id])]));
  assert.deepEqual(teamProgramIds.map(id => [told[id].outcome, told[id].value, told[id].speaker, told[id].idle.join()]), [['done', '200', 'mid', ''], ['waiting', '', '', 'mid'], ['done', '7', 'mid', 'right'], ['done', '420', 'mid', '']]);
  assert.deepEqual(last(told.wait).boxes.map(box => box.letters), [['80'], []]);
});

test('the changes the page asks for do what it says', () => {
  assert.equal(runTeam(teamPrograms.share.replace('80', '60')).value, '180');
  assert.equal(runTeam(`${teamPrograms.wait}\nroom ! 120`).value, '200');
  const two = runTeam(`${teamPrograms.once}\njob ! 8`);
  assert.deepEqual([two.printed, two.idle, two.speaker], [['7', '8'], [], 'right']);
  assert.equal(runTeam(teamPrograms.limit.replace('80', '300')).value, '500');
  const thief = runTeam(teamPrograms.limit.replace('ask ! 80', '?(x <- safe) x.log()'));
  assert.deepEqual([thief.outcome, thief.code, thief.line, thief.name], ['error', 'name', 2, 'safe']);
});

test('everyone sits beside the mailbox they use, and letters are where the program left them', () => {
  const seats = id => Object.keys(runTeam(teamPrograms[id]).plan.steps[0].seats).sort().join();
  assert.deepEqual(teamProgramIds.map(seats), ['left,mid,right', 'left,mid', 'left,mid,right', 'left,mid']);
  for (const id of teamProgramIds) {
    const {plan} = runTeam(teamPrograms[id]);
    for (let step = 0; step < plan.steps.length; step++) for (const ms of [0, 300, 700, 1e6]) {
      const picture = teamPicture(plan, step, ms);
      for (const item of [...picture.windows, ...picture.rings]) assert.ok(item.x > 0 && item.x < 320 && item.y > 10, `${id} ${step} ${ms}`);
    }
  }
});

test('a program with no room in the picture still says how it ended', () => {
  for (const source of ['let a, b, c\na ! 1\nb ! 2\nc ! 3\n?(x <- a & y <- b & z <- c) (x + y + z).log()', '7.log()', 'fn f(n) { return ! n }\nf(6).log()']) {
    const told = runTeam(source); assert.equal(told.plan, null, source); assert.equal(told.outcome, 'done', source);
  }
  assert.equal(runTeam('').outcome, 'nothing');
  assert.equal(statements('if 1 > 0 then 1.log()\nelse 2.log()\n3.log()').length, 2);
});

test('every step of both pages can be told, and the last one ends the run', () => {
  for (const [page, {programs, tell}] of Object.entries(rulePages)) for (const [id, source] of Object.entries(programs)) {
    const told = tell(source, id); let at = 0;
    for (const mark of told.marks) { assert.ok(mark.from >= at && mark.until > mark.from, page); at = mark.until; }
    assert.ok(told.length >= at);
  }
});

test('every language has the page, its address and the same slots', () => {
  const slots = value => typeof value === 'string' ? (value.match(/\{\w+\}|`[^`]+`/g) || []).sort().join() : JSON.stringify(Object.entries(value).map(([key, item]) => [key, slots(item)]));
  const reference = slots(catalog('zh'));
  for (const [id] of locales) {
    assert.equal(slots(catalog(id)), reference, id);
    const url = routeUrl('https://example.com/games/loopuff/en/', id, 'agent');
    assert.equal(url.pathname, `/games/loopuff/${id}/guide/agent/`); assert.deepEqual(parseRoute(url.pathname), {locale: id, view: 'agent'});
  }
});
