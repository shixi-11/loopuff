import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {emptySave, normalizeSave, saveKeys} from '../server/save-format.mjs';
import {normalizeAcademy} from '../server/academy-format.mjs';
import {createProgressStore} from '../server/progress-store.mjs';
import {captureSave, createSaveAccess, readBaseline} from '../src/save-data.js';
import {createMergePlan, resolveMerge, supportedSave} from '../src/save-merge.js';
import {academyStorageKey, loadAcademy, updateAcademy} from '../src/academy-work.js';

const memory = () => { const map = new Map(); return {map, getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k)}; };
const locks = {request: async (_name, _mode, operation) => operation()};
const work = (drafts = {}, passed = {}, arena = {}) => ({drafts, passed, arena});
const withAcademy = academy => { const save = emptySave(); save.data.academy = academy; return save; };
const legacy = () => { const save = emptySave(); delete save.data.academy; delete save.data.pet; save.version = 3; return save; };

test('workshop progress is a save domain under the shared storage key', () => {
  assert.equal(saveKeys.academy, academyStorageKey);
  assert.equal(emptySave().version, 5);
  const migrated = normalizeSave(legacy());
  assert.equal(migrated.version, 5);
  assert.equal(migrated.data.academy, null);
  assert.throws(() => normalizeSave({...legacy(), data: {...legacy().data, academy: null}}), e => e.code === 'SAVE_INVALID');
  const missing = emptySave(); delete missing.data.academy;
  assert.throws(() => normalizeSave(missing), e => e.code === 'SAVE_INVALID');
  assert.throws(() => normalizeSave({...emptySave(), version: 6}), e => e.code === 'SAVE_VERSION');
});

test('the shared format accepts only drafts, passing sources and true arena wins', () => {
  const good = work({'snake.grow': 'score + 1'}, {'snake.grow': 'score + 1'}, {snake: {rookie: true}});
  assert.deepEqual(normalizeAcademy(good), good);
  for (const bad of [
    {...good, extra: 1},
    {drafts: {}, passed: {}},
    work({'snake grow': ''}),
    work({'snake.grow': 7}),
    work({'snake.grow': 'x'.repeat(4097)}),
    work({}, {}, {snake: {rookie: 'yes'}}),
    work({}, {}, {snake: {}})
  ]) assert.throws(() => normalizeSave(withAcademy(bad)), e => e.code === 'SAVE_INVALID');
  // Names this release does not know come from a newer page, not from damage.
  assert.throws(() => supportedSave(withAcademy(work({'snake.teleport': ''}))), e => e.code === 'SAVE_NEW_LESSONS');
  assert.throws(() => supportedSave(withAcademy(work({}, {}, {snake: {champion: true}}))), e => e.code === 'SAVE_NEW_LESSONS');
});

test('backup capture and restore carry the workshop with the other domains', async () => {
  const store = memory(), saved = work({'snake.move': 'a'}, {'snake.move': 'a'}, {tanks: {coach: true}});
  store.setItem(academyStorageKey, JSON.stringify(saved));
  assert.deepEqual(captureSave(store).snapshot.data.academy, saved);
  const target = memory(), client = createSaveAccess(target, {locks});
  await client.apply(withAcademy(saved), readBaseline(target));
  assert.deepEqual(loadAcademy(target), saved);
});

test('merging asks only about differing drafts, keeps every pass and combines arena wins', () => {
  const local = withAcademy(work({'snake.grow': 'mine', 'snake.move': 'same'}, {'snake.grow': 'mine'}, {snake: {rookie: true}}));
  const other = withAcademy(work({'snake.grow': 'theirs', 'snake.move': 'same', 'blocks.full': 'new'}, {'snake.grow': 'theirs', 'blocks.full': 'new'}, {snake: {coach: true}, tanks: {rookie: true}}));
  const plan = createMergePlan(local, other);
  assert.deepEqual(plan.conflicts.map(item => [item.domain, item.item, item.kind]), [['academy', 'snake.grow', 'workshop']]);
  for (const side of ['local', 'incoming']) {
    const merged = resolveMerge(plan, {[plan.conflicts[0].id]: side}).data.academy;
    assert.equal(merged.drafts['snake.grow'], side === 'local' ? 'mine' : 'theirs');
    assert.equal(merged.drafts['blocks.full'], 'new');
    assert.deepEqual(Object.keys(merged.passed).sort(), ['blocks.full', 'snake.grow']);
    assert.deepEqual(merged.arena, {snake: {coach: true, rookie: true}, tanks: {rookie: true}});
  }
  // An older backup has no workshop: importing it must not erase this one.
  assert.deepEqual(resolveMerge(createMergePlan(local, legacy())).data.academy, local.data.academy);
});

test('workshop writes take the progress lock, change the stored copy and report failure', async () => {
  const store = memory();
  store.setItem(academyStorageKey, JSON.stringify(work({}, {}, {snake: {rookie: true}})));
  const client = createSaveAccess(store, {locks});
  assert.equal(await updateAcademy(w => { w.drafts['snake.grow'] = 'x'; }, client, store), true);
  assert.deepEqual(loadAcademy(store), work({'snake.grow': 'x'}, {}, {snake: {rookie: true}}));
  // Another tab wrote since this page last looked: refuse instead of overwriting.
  store.setItem(saveKeys.course, '{}');
  assert.equal(await updateAcademy(w => { w.drafts['snake.grow'] = 'y'; }, client, store), false);
  assert.equal(loadAcademy(store).drafts['snake.grow'], 'x');
});

test('an older client cannot erase account workshop progress', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec("CREATE TABLE user(id TEXT PRIMARY KEY); INSERT INTO user VALUES ('test')");
    const store = createProgressStore(db, {now: () => 1000});
    assert.equal(store.put('test', 0, withAcademy(work({'snake.grow': 'x'}))).revision, 1);
    assert.throws(() => store.put('test', 1, legacy()), e => e.code === 'SAVE_VERSION');
    assert.equal(store.get('test').snapshot.data.academy.drafts['snake.grow'], 'x');
    assert.equal(store.put('test', 1, withAcademy(null)).revision, 2);
  } finally { db.close(); }
});
