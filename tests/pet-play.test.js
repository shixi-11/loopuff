import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {newPet, runCare, normalizePetSave, careStarter} from '../src/pet.js';
import {careExamples, codeRows, lineAt, playCare} from '../src/pet-play.js';
import {moveOf} from '../src/pet-scene.js';

const watch = async (pet, source, alive = () => true) => {
  const result = runCare(pet, source), seen = [], note = name => value => { seen.push([name, value]); };
  const view = {mine: note('mine'), pets: note('pets'), marks: list => seen.push(['marks', list.map(mark => mark.text).join(' ')]), numbers: note('numbers'), box: ({mail, turns}) => seen.push(['box', `${mail.join('+')}|${turns}`]), say: (kind, letter) => seen.push(['say', `${kind} ${letter.answer}`]), printed: list => seen.push(['printed', [...list]])};
  const scene = {send: note('light'), take: note('dark'), act: note('act')};
  const done = await playCare({beats: result.beats, pet, source, view, scene, alive, wait: async () => {}, clock: () => 0});
  return {result, seen, done, all: name => seen.filter(item => item[0] === name).map(item => item[1])};
};

test('a letter is played in order: sent, taken, acted on, answered, printed', async () => {
  const {result, seen, done, all} = await watch(newPet(0), careStarter);
  assert.equal(done, true);
  assert.deepEqual(seen.map(item => item[0]).filter(name => ['light', 'dark', 'act', 'numbers', 'marks', 'printed'].includes(name)), ['light', 'dark', 'act', 'numbers', 'marks', 'printed']);
  assert.deepEqual(all('act'), ['feed']); assert.deepEqual(all('printed'), [['"ok"']]);
  assert.deepEqual(all('box'), ['|4', 'feed|4', '|3']);
  assert.equal(all('numbers').at(-1).hunger, result.pet.hunger);
});

test('every example runs, and what is played ends at the saved numbers', async () => {
  const tired = {...newPet(0), hunger: 55, mood: 60, energy: 15};
  const wait = await watch(tired, careExamples.wait);
  assert.deepEqual(wait.all('act'), ['feed', 'play', 'rest']);
  for (const key of ['hunger', 'mood', 'energy']) assert.equal(wait.all('numbers').at(-1)[key], wait.result.pet[key]);
  const decide = await watch(tired, careExamples.decide);
  assert.deepEqual(decide.all('act'), ['refuse', 'rest']); assert.deepEqual(decide.result.steps.map(step => step.refused), ['tired', null]);
  const lost = await watch(tired, careExamples.lost);
  assert.deepEqual(lost.all('act'), []); assert.deepEqual(lost.all('box'), ['|4', 'fly|4']);
  assert.equal(lost.result.steps[0].refused, 'nobody'); assert.equal(lost.result.steps[0].letter, true);
});

test('older number programs move the pet through the same letters', async () => {
  const {result, all} = await watch(newPet(0), '1.log()\n4.log()');
  assert.deepEqual(all('act'), ['feed', 'power']); assert.deepEqual(all('mine').slice(0, 1), [[0, 0]]);
  assert.equal(result.pet.power, 7);
});

test('playing stops as soon as the learner edits or leaves', async () => {
  let left = 2;
  const {done, all} = await watch(newPet(0), careExamples.wait, () => left-- > 0);
  assert.equal(done, false); assert.ok(all('act').length < 3);
});

test('the untouched former starter gives way to the letter; any other program stays', () => {
  assert.equal(normalizePetSave({care: 'if hunger < 50 then 1.log()\nelse 3.log()'}, 0).care, careStarter);
  const own = 'if hunger < 40 then 1.log()\nelse 3.log()';
  assert.equal(normalizePetSave({care: own}, 0).care, own);
});

test('code rows escape what the learner typed and keep one row for each line', () => {
  const rows = codeRows('let a = "<b>"\n\n// let', [{line: 0, text: '"ok"'}]);
  assert.equal(rows.match(/class="pet-line"/g).length, 3); assert.doesNotMatch(rows, /<b>/);
  assert.match(rows, /<span class="note">\/\/ let<\/span>/); assert.match(rows, /<em>&quot;ok&quot;<\/em>/);
  assert.equal(lineAt('a\nb\nc', 4), 2);
});

test('every movement and answer the pet can give has a picture and words', () => {
  const text = JSON.parse(readFileSync(new URL('../public/locales/zh.json', import.meta.url), 'utf8')).pet;
  for (const file of ['eat', 'play', 'rest', 'power', 'agility', 'stamina', 'refuse', 'box-empty', 'box-lit']) assert.ok(existsSync(new URL(`../public/assets/pet/${file}.webp`, import.meta.url)), file);
  for (const answer of ['full', 'tired', 'hungry', 'sad', 'max', 'enough', 'limit']) assert.ok(text.refused[answer], answer);
  for (const missing of ['nobody', 'limit', 'unknown']) assert.ok(text.lost[missing], missing);
  assert.equal(moveOf({words: ['look'], answer: {}}), null); assert.equal(moveOf({words: ['train', 'fly'], answer: 'unknown'}), 'refuse');
  for (const id of Object.keys(careExamples)) assert.ok(text.examples[id], id);
});
