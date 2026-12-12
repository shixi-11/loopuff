import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {emptySave, normalizeSave, saveKeys} from '../server/save-format.mjs';
import {normalizePetDomain} from '../server/pet-format.mjs';
import {createProgressStore} from '../server/progress-store.mjs';
import {captureSave} from '../src/save-data.js';
import {createMergePlan, resolveMerge, supportedSave} from '../src/save-merge.js';
import {normalizePetSave, savePetSave, loadPetSave, petStorageKey, applyCare} from '../src/pet.js';

const memory = () => { const map = new Map(); return {getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k)}; };
const hour = 3600000;
const petSave = (changes = {}) => ({...normalizePetSave(null, 5 * hour), ...changes});
const withPet = pet => { const save = emptySave(); save.data.pet = pet; return save; };
const older = () => { const save = emptySave(); delete save.data.pet; save.version = 4; return save; };

test('the pet is a save domain under its own storage key and older files migrate without one', () => {
  assert.equal(saveKeys.pet, petStorageKey);
  assert.equal(emptySave().version, 5);
  assert.equal(normalizeSave(older()).data.pet, null);
  assert.throws(() => normalizeSave({...older(), data: {...older().data, pet: null}}), e => e.code === 'SAVE_INVALID');
});

test('whatever the pet page stores passes the shared validator unchanged', () => {
  const trained = applyCare(petSave().pet, 4, 5 * hour).pet;
  const value = petSave({pet: trained, care: '4.log()', beaten: {rookie: true}});
  assert.deepEqual(normalizePetDomain(JSON.parse(JSON.stringify(value))), value);
  const store = memory(); savePetSave(value, store);
  assert.deepEqual(captureSave(store).snapshot.data.pet, value);
  assert.deepEqual(loadPetSave(6 * hour, store).beaten, {rookie: true});
});

test('malformed or oversized pets are rejected, unknown rivals need a newer release', () => {
  const bad = [
    {...petSave(), extra: 1},
    petSave({care: 'x'.repeat(4097)}),
    petSave({pet: {...petSave().pet, power: 0}}),
    petSave({pet: {...petSave().pet, hunger: 101}}),
    petSave({pet: {...petSave().pet, gained: {power: 7, agility: 0, stamina: 0}}}),
    petSave({pet: {...petSave().pet, version: 2}}),
    petSave({beaten: {rookie: 'yes'}}),
  ];
  for (const value of bad) assert.throws(() => normalizeSave(withPet(value)), e => e.code === 'SAVE_INVALID');
  const future = withPet(petSave({beaten: {champion: true}}));
  assert.equal(normalizeSave(future).data.pet.beaten.champion, true);
  assert.throws(() => supportedSave(future), e => e.code === 'SAVE_NEW_LESSONS');
});

test('two different pets are chosen whole while beaten rivals combine', () => {
  const mine = petSave({care: 'mine', beaten: {rookie: true}});
  const theirs = petSave({care: 'theirs', pet: {...petSave().pet, power: 9}, beaten: {coach: true}});
  const plan = createMergePlan(withPet(mine), withPet(theirs));
  assert.deepEqual(plan.conflicts.map(item => [item.domain, item.kind]), [['pet', 'pet']]);
  for (const side of ['local', 'incoming']) {
    const merged = resolveMerge(plan, {[plan.conflicts[0].id]: side}).data.pet;
    assert.equal(merged.care, side === 'local' ? 'mine' : 'theirs');
    assert.equal(merged.pet.power, side === 'local' ? 5 : 9);
    assert.deepEqual(merged.beaten, {coach: true, rookie: true});
  }
  assert.equal(createMergePlan(withPet(mine), withPet(mine)).conflicts.length, 0);
  // An older backup has no pet: importing it keeps this one.
  assert.deepEqual(resolveMerge(createMergePlan(withPet(mine), older())).data.pet, mine);
});

test('an older client cannot erase the pet kept in the account', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec("CREATE TABLE user(id TEXT PRIMARY KEY); INSERT INTO user VALUES ('test')");
    const store = createProgressStore(db, {now: () => 1000});
    assert.equal(store.put('test', 0, withPet(petSave())).revision, 1);
    assert.throws(() => store.put('test', 1, older()), e => e.code === 'SAVE_VERSION');
    assert.deepEqual(store.get('test').snapshot.data.pet, petSave());
    assert.equal(store.put('test', 1, withPet(null)).revision, 2);
  } finally { db.close(); }
});

test('programs past the save limit are never stored', () => {
  const store = memory();
  assert.equal(savePetSave(petSave({care: 'x'.repeat(4097)}), store), false);
  assert.equal(store.getItem(petStorageKey), null);
});

test('a remounted pet page keeps a write still waiting for the lock', async () => {
  const {mountPet} = await import('../src/pet-ui.js');
  const {createSaveAccess} = await import('../src/save-data.js');
  let release; const gate = new Promise(resolve => { release = resolve; });
  let queue = Promise.resolve();
  const locks = {request: (_name, _mode, operation) => { const run = queue.then(() => gate).then(operation); queue = run.catch(() => {}); return run; }};
  const store = memory(), access = createSaveAccess(store, {locks});
  const root = () => ({innerHTML: '', querySelector: () => ({innerHTML: '', hidden: false}), addEventListener() {}, removeEventListener() {}});
  const messages = JSON.parse(readFileSync(new URL('../public/locales/zh.json', import.meta.url), 'utf8'));
  const text = messages.pet;
  const first = root(); let handler; first.addEventListener = (type, fn) => { if (type === 'input') handler = fn; };
  const page = mountPet(first, {text, uiErrors: messages.ui, now: () => 5 * hour, storage: store, access});
  handler({target: {id: 'pet-care', value: '2.log()'}});
  page.dispose();
  const again = mountPet(root(), {text, uiErrors: messages.ui, now: () => 5 * hour, storage: store, access});
  release(); await again.ready;
  assert.equal(JSON.parse(store.getItem(petStorageKey)).care, '2.log()');
});

const steppedPage = async () => {
  const {mountPet} = await import('../src/pet-ui.js');
  const {createSaveAccess} = await import('../src/save-data.js');
  const waiting = [];
  const locks = {request: (_name, _mode, operation) => new Promise(resolve => waiting.push(() => resolve(operation())))};
  const step = async () => { while (!waiting.length) await new Promise(r => setTimeout(r)); waiting.shift()(); await new Promise(r => setTimeout(r)); };
  const store = memory(), access = createSaveAccess(store, {locks});
  const parts = new Map(), handlers = {};
  const root = {innerHTML: '', querySelector: selector => { if (!parts.has(selector)) parts.set(selector, {innerHTML: '', hidden: false}); return parts.get(selector); }, addEventListener: (type, fn) => { handlers[type] = fn; }, removeEventListener() {}};
  const messages = JSON.parse(readFileSync(new URL('../public/locales/zh.json', import.meta.url), 'utf8'));
  const page = mountPet(root, {text: messages.pet, uiErrors: messages.ui, now: () => 5 * hour, storage: store, access});
  await step(); await page.ready;
  const target = (attribute, extra = {}) => ({closest: selector => selector === `[${attribute}]` ? {dataset: {}} : null, ...extra});
  return {root, parts, handlers, step, store, target, waiting};
};

test('a finished earlier write does not bring back an older draft', async () => {
  const {root, handlers, step, store, target} = await steppedPage();
  handlers.input({target: {id: 'pet-care', value: '1.log()'}});
  handlers.input({target: {id: 'pet-care', value: '2.log()'}});
  await step();
  handlers.click({target: {closest: selector => selector === '[data-rival]' ? {dataset: {rival: 'coach'}} : null}});
  assert.equal(root.innerHTML.match(/<textarea id="pet-care"[^>]*>([^<]*)<\/textarea>/)[1], '2.log()');
  await step();
  assert.equal(JSON.parse(store.getItem(petStorageKey)).care, '2.log()');
});

test('editing the care program while a run waits hides that run\'s result', async () => {
  const {parts, handlers, step, target} = await steppedPage();
  handlers.input({target: {id: 'pet-care', value: '1.log()'}}); await step();
  handlers.click({target: target('data-run-care')});
  handlers.input({target: {id: 'pet-care', value: '3.log()'}});
  await step(); await step();
  assert.equal(parts.get('[data-care-result]').innerHTML, '');
});
