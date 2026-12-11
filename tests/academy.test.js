import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { locales } from '../src/course.js';
import { academyTracks, academyStep, assembleRules, checkRule, cartridgeOf } from '../src/academy.js';
import { arenaRivals, arenaSeeds, checkStrategy, createStrategyRun, arenaRound } from '../src/arena.js';
import { normalizeAcademy, loadAcademy, saveAcademy, academyStorageKey } from '../src/academy-work.js';
import { parseRoute, routeUrl } from '../src/routing.js';

const gameTracks = academyTracks.filter(track => track.id !== 'controller');
const references = track => Object.fromEntries(track.steps.filter(step => step.kind === 'rule').map(step => [step.id, step.reference]));

test('every workshop reference passes and every starter leaves at least one case failing', () => {
  for (const track of academyTracks) for (const step of track.steps) {
    if (step.kind === 'strategy') continue;
    const good = checkRule(track.id, step.id, step.reference), start = checkRule(track.id, step.id, step.starter);
    assert.equal(good.ok, true, `${track.id}.${step.id} reference`);
    assert.equal(good.passed, good.total);
    assert.equal(start.ok, false, `${track.id}.${step.id} starter`);
    assert.ok(good.total >= 1);
  }
});

test('expected answers come from the cartridge rules, so a one-character change to a reference fails', () => {
  const step = academyStep('snake', 'speed');
  assert.equal(checkRule('snake', 'speed', step.reference.replaceAll('28', '27')).ok, false);
  const grow = academyStep('snake', 'grow');
  assert.equal(checkRule('snake', 'grow', grow.reference.replace('10', '11')).ok, false);
});

test('rule errors are reported per case with the learner position, not the hidden prelude', () => {
  const report = checkRule('snake', 'speed', 'let = ;');
  assert.equal(report.ok, false);
  const error = report.cases.find(item => item.error)?.error;
  assert.ok(error);
  assert.ok(error.position >= 0 && error.position <= 'let = ;'.length);
  const missing = checkRule('snake', 'grow', '(score + 10).log()');
  assert.equal(missing.ok, false);
  assert.equal(missing.cases[0].error.code, 'count');
});

test('a game rebuilt from all reference rules plays frame for frame like the original cartridge', () => {
  for (const track of gameTracks) {
    const rules = assembleRules(track.id, references(track));
    for (const seed of arenaSeeds) {
      const original = createStrategyRun(track.id, arenaRivals[track.id].coach, seed);
      const rebuilt = createStrategyRun(track.id, arenaRivals[track.id].coach, seed, rules);
      for (let tick = 0; tick < 1500 && !original.done; tick++) {
        original.step(); rebuilt.step();
        assert.deepEqual(rebuilt.session.world, original.session.world, `${track.id} seed ${seed} tick ${tick}`);
      }
    }
  }
});

test('a broken learner rule changes the game it runs in', () => {
  const rules = assembleRules('snake', {speed: '5.log()'});
  const fast = createStrategyRun('snake', arenaRivals.snake.coach, 1, rules), normal = createStrategyRun('snake', arenaRivals.snake.coach, 1);
  for (let tick = 0; tick < 200; tick++) { fast.step(); normal.step(); }
  assert.notDeepEqual(fast.session.world, normal.session.world);
});

test('the controller track grades programs by the action they cause', () => {
  const signal = academyStep('controller', 'signal');
  assert.equal(checkRule('controller', 'signal', '2.log();\n2.log();\n7.log()').ok, true);
  assert.equal(checkRule('controller', 'signal', signal.starter).ok, false);
  const wire = academyStep('controller', 'wire');
  assert.equal(checkRule('controller', 'wire', wire.reference).ok, true);
  assert.equal(checkRule('controller', 'wire', 'key.log()').ok, false);
  const cart = cartridgeOf('blocks');
  assert.equal(cart.actions[cart.physical.a], cart.actions[6]);
});

test('strategy goals separate the coach from the rookie in every game', () => {
  for (const track of gameTracks) {
    assert.equal(checkStrategy(track.id, arenaRivals[track.id].coach).ok, true, `${track.id} coach`);
    assert.equal(checkStrategy(track.id, arenaRivals[track.id].rookie).ok, false, `${track.id} rookie`);
    assert.equal(checkStrategy(track.id, academyStep(track.id, 'auto').starter).ok, false, `${track.id} starter`);
  }
  const broken = checkStrategy('snake', 'if then');
  assert.equal(broken.ok, false);
  assert.ok(broken.error);
});

test('arena rounds are deterministic and the coach beats the rookie', () => {
  for (const track of gameTracks) {
    const first = arenaRound(track.id, arenaRivals[track.id].coach, arenaRivals[track.id].rookie, arenaSeeds[0]);
    const again = arenaRound(track.id, arenaRivals[track.id].coach, arenaRivals[track.id].rookie, arenaSeeds[0]);
    assert.deepEqual(again, first);
    assert.equal(first.result, 'win', track.id);
  }
});

test('workshop progress keeps only known steps, short sources and real victories', () => {
  const work = normalizeAcademy({drafts: {'snake.grow': 'a', 'nope.x': 'b', 'snake.move': 'x'.repeat(5000)}, passed: {'snake.grow': 7}, arena: {snake: {coach: true, boss: true, rookie: 'yes'}, chess: {coach: true}}});
  assert.deepEqual(work, {drafts: {'snake.grow': 'a'}, passed: {}, arena: {snake: {coach: true}}});
  assert.deepEqual(normalizeAcademy([]), {drafts: {}, passed: {}, arena: {}});
  const store = new Map(), storage = {getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value)};
  assert.equal(saveAcademy({drafts: {}, passed: {'snake.grow': 'ok'}, arena: {}}, storage), true);
  assert.equal(loadAcademy(storage).passed['snake.grow'], 'ok');
  store.set(academyStorageKey, '{broken');
  assert.deepEqual(loadAcademy(storage), {drafts: {}, passed: {}, arena: {}});
});

test('workshop and arena pages have their own addresses in every language', () => {
  for (const [locale] of locales) for (const view of ['build', 'arena']) {
    const url = routeUrl(`https://example.com/games/loopuff/${locale}/`, locale, view);
    assert.equal(url.pathname, `/games/loopuff/${locale}/guide/${view}/`);
    assert.deepEqual(parseRoute(url.pathname), {locale, view});
  }
});

const keyPaths = (value, prefix = '') => value && typeof value === 'object' ? Object.entries(value).flatMap(([key, item]) => keyPaths(item, `${prefix}.${key}`)) : [prefix];
const at = (value, path) => path.split('.').slice(1).reduce((item, key) => item?.[key], value);
const placeholders = text => (String(text).match(/\{\w+\}/g) || []).sort().join();

test('every catalog carries the same workshop text with the same placeholders', async () => {
  const zh = JSON.parse(await readFile(new URL('../public/locales/zh.json', import.meta.url), 'utf8')).academy;
  const paths = keyPaths(zh);
  for (const track of academyTracks) for (const step of track.steps) assert.ok(zh.steps[`${track.id}.${step.id}`]?.title, `${track.id}.${step.id}`);
  for (const [locale] of locales) {
    const text = JSON.parse(await readFile(new URL(`../public/locales/${locale}.json`, import.meta.url), 'utf8')).academy;
    assert.deepEqual(keyPaths(text), paths, locale);
    for (const path of paths) {
      assert.equal(placeholders(at(text, path)), placeholders(at(zh, path)), `${locale} ${path}`);
      assert.ok(String(at(text, path)).trim(), `${locale} ${path} is empty`);
    }
  }
});

test('workshop error messages use the shared runner wording for every runner error code', async () => {
  const { errorMessage } = await import('../src/academy-ui.js');
  const catalog = JSON.parse(await readFile(new URL('../public/locales/zh.json', import.meta.url), 'utf8'));
  for (const code of ['name', 'syntax', 'subset', 'type', 'arity', 'limit', 'replyUsed', 'zeroDivision', 'bindingScope', 'waiting', 'count', 'notNumber', 'command']) {
    const text = errorMessage({code, position: 3, logs: [], expected: 2, command: 99}, catalog.academy, catalog.ui);
    assert.ok(text && !text.includes('{') && text !== catalog.ui.name, code);
  }
});
