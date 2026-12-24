import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newPet, normalizePet, elapse, applyCare, runCare, petBattle, battleRound, battleStarter, rivals, careStarter, normalizePetSave, loadPetSave, savePetSave, petStorageKey} from '../src/pet.js';
import {petState, petArt} from '../src/pet-ui.js';
import {routeUrl, parseRoute} from '../src/routing.js';

const hour = 3600000;
const smart = 'if rivalCharge == 1 and myLast != 2 then {\n  2.log()\n} else {\n  1.log()\n}';

test('care program output drives each action in order and records the line that caused it', () => {
  const pet = newPet(0);
  const source = 'if hunger < 80 then {\n  1.log()\n};\n4.log();\n3.log()';
  const result = runCare(pet, source);
  assert.equal(result.ok, true);
  assert.deepEqual(result.steps.map(step => step.action), ['feed', 'power', 'rest']);
  assert.equal(source.slice(result.steps[0].span.start, result.steps[0].span.end).trim(), '1.log()');
  assert.equal(result.pet.hunger, 100 - 10 - 5);
  assert.equal(result.pet.power, 7);
  assert.equal(result.pet.cares, 1);
});

test('refused actions change nothing and explain why; at most four actions run', () => {
  const tired = {...newPet(0), energy: 5};
  assert.equal(applyCare(tired, 4).refused, 'tired');
  assert.deepEqual(applyCare(tired, 4).pet, tired);
  assert.equal(applyCare({...newPet(0), hunger: 100}, 1).refused, 'full');
  assert.equal(applyCare({...newPet(0), hunger: 10}, 5).refused, 'hungry');
  assert.equal(applyCare({...newPet(0), mood: 10}, 6).refused, 'sad');
  assert.equal(applyCare(newPet(0), 9).refused, 'unknown');
  const many = runCare(newPet(0), '3.log();\n3.log();\n3.log();\n3.log();\n3.log()');
  assert.equal(many.steps.length, 5);
  assert.equal(many.steps[4].refused, 'limit');
});

test('program errors report a position inside the learner program, not the hidden values', () => {
  const result = runCare(newPet(0), '1.log(');
  assert.equal(result.ok, false);
  assert.ok(result.error.position <= 6);
  assert.equal(runCare(newPet(0), '').error.code, 'limit');
});

test('time away is gentle and bounded', () => {
  const pet = newPet(0);
  assert.deepEqual(elapse(pet, hour / 2), pet);
  const day = elapse(pet, 100 * hour);
  assert.equal(day.hunger, 70 - 48 < 10 ? 10 : 70 - 48);
  assert.equal(day.mood, 70 - 24);
  assert.deepEqual(elapse(day, 100 * hour), day, 'a long absence is used up only once');
  assert.deepEqual(elapse(day, 100 * hour + hour / 2), day);
  assert.equal(elapse({...pet, hunger: 5}, 30 * hour).hunger, 5);
});

test('battles are deterministic and strategy matters', () => {
  const fresh = newPet(0), trained = {...fresh, power: 16, agility: 16, stamina: 16};
  assert.deepEqual(petBattle(trained, smart, 'coach'), petBattle(trained, smart, 'coach'));
  assert.equal(petBattle(fresh, battleStarter, 'rookie').outcome, 'loss');
  assert.equal(petBattle({...fresh, power: 10, agility: 10, stamina: 10}, battleStarter, 'rookie').outcome, 'win');
  assert.equal(petBattle(trained, battleStarter, 'coach').outcome, 'loss', 'plain attacks lose to the coach');
  assert.equal(petBattle(trained, smart, 'coach').outcome, 'win', 'reading the rival charge wins');
  assert.equal(petBattle(fresh, '1.log(', 'rookie').outcome, 'error');
  const round = battleRound({stats: {power: 5, agility: 5, stamina: 5}, source: battleStarter}, rivals.rookie, 1);
  assert.ok(round.turns <= 30 && round.log.length === round.turns);
});

test('saves normalize bad data and keep drafts', () => {
  assert.deepEqual(normalizePet({version: 1, hunger: 999, power: -3, updatedAt: 50}, 100), {...newPet(100), hunger: 100, power: 1, updatedAt: 50});
  assert.deepEqual(normalizePet(null, 5), newPet(5));
  const fallback = normalizePetSave({care: 42, beaten: {coach: true, nobody: true}}, 0);
  assert.equal(fallback.care, careStarter);
  assert.deepEqual(fallback.beaten, {coach: true});
  const store = new Map(), storage = {getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value)};
  assert.equal(savePetSave({...fallback, care: '2.log()'}, storage), true);
  assert.equal(loadPetSave(0, storage).care, '2.log()');
  store.set(petStorageKey, '{broken');
  assert.equal(loadPetSave(0, storage).care, careStarter);
});

test('pet route and text exist in every language', () => {
  const locales = ['zh', 'zh-Hant', 'en', 'de', 'es', 'fr', 'vi', 'ru', 'uk', 'ar', 'ja', 'ko'];
  const keys = value => Object.entries(value).flatMap(([key, item]) => item && typeof item === 'object' ? keys(item).map(inner => `${key}.${inner}`) : [key]).sort();
  const reference = keys(JSON.parse(readFileSync('public/locales/zh.json', 'utf8')).pet);
  for (const locale of locales) {
    const url = routeUrl('https://example.com/games/loopuff/en/', locale, 'pet');
    assert.equal(url.pathname, `/games/loopuff/${locale}/guide/pet/`);
    assert.deepEqual(parseRoute(url.pathname), {locale, view: 'pet'});
    assert.deepEqual(keys(JSON.parse(readFileSync(`public/locales/${locale}.json`, 'utf8')).pet), reference, locale);
  }
});

test('training growth is capped per Beijing day, so clicking faster does not skip days', () => {
  const day = 86400000, start = 10 * day;
  let pet = {...newPet(start), energy: 100, hunger: 100, mood: 100};
  const train = '4.log()';
  const gains = [];
  for (let i = 0; i < 5; i++) { const result = runCare({...pet, energy: 100, hunger: 100, mood: 100}, train, start); gains.push(result.steps[0].refused); pet = result.pet; }
  assert.deepEqual(gains, [null, null, null, 'enough', 'enough']);
  assert.equal(pet.power, 11);
  const tomorrow = runCare({...pet, energy: 100, hunger: 100, mood: 100}, train, start + day);
  assert.equal(tomorrow.steps[0].refused, null);
  assert.equal(tomorrow.pet.power, 13);
});

test('the picture follows energy first, then mood', () => {
  const look = (energy, mood) => petState({...newPet(0), energy, mood});
  assert.deepEqual([look(19, 90), look(20, 29), look(70, 30), look(70, 69), look(70, 70)], ['sleep', 'low', 'calm', 'calm', 'happy']);
  assert.match(petArt(newPet(0)), /data-state="happy"/);
  const css = readFileSync(new URL('../public/academy.css', import.meta.url), 'utf8');
  for (const state of ['calm', 'low', 'sleep']) assert.ok(css.includes(`.pet-lamp[data-state=${state}]`), state);
});
