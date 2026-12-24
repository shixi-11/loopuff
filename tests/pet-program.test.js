import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from '../src/runner.js';
import {newPet, runCare, petCode, careInputs, writesLetters} from '../src/pet.js';
import {petHelpers} from '../src/pet-program.js';

const services = (source, options) => run(source, {services: true, ...options});
const code = (source, options) => { try { services(source, options); return null; } catch (error) { return error.code; } };
const pet = changes => ({...newPet(0), ...changes});
const care = (source, changes) => runCare(pet(changes), source);

test('one letter: sent on its own line, taken by its own part of the pet, answered', () => {
  const source = 'let r\npet ! ("feed", r)\n?(answer <- r) answer.log()', result = care(source);
  assert.equal(result.error, null);
  assert.deepEqual(result.beats.map(beat => beat.type), ['send', 'take', 'keep', 'answer', 'log']);
  const {asked, before, after, answer} = result.letters[0];
  assert.equal(source.slice(asked.start, asked.end), 'pet ! ("feed", r)');
  assert.deepEqual([before.hunger, after.hunger, answer], [70, 100, 'ok']);
  assert.match(petCode(pet(), 0).split('\n')[result.beats[1].pet[0]], /"feed", reply/);
});

test('each answer decides the next letter, and a letter sent through a function points at its line', () => {
  const source = 'let a = tell("play")\nif a == "tired" then { let b = tell("rest"); b.log() }\nfn grow () { let c = train("power"); return ! c }';
  const result = care(source, {energy: 5});
  assert.deepEqual(result.letters.map(letter => [letter.words.join(' '), letter.answer]), [['play', 'tired'], ['rest', 'ok']]);
  assert.equal(result.pet.energy, 40);
  assert.equal(source.slice(result.letters[1].asked.start, result.letters[1].asked.end), 'tell("rest")');
});

test('a letter nobody waits for stays in the box; a fifth letter waits for the next run', () => {
  const lost = care('let a = tell("fly")\na.log()');
  assert.equal(lost.letters[0].missing, 'nobody'); assert.deepEqual(lost.beats.map(beat => beat.type), ['send']);
  const many = care('let a = tell("rest")\nlet b = tell("rest")\nlet c = tell("rest")\nlet d = tell("rest")\nlet e = tell("rest")');
  assert.deepEqual(many.letters.map(letter => letter.missing), [undefined, undefined, undefined, undefined, 'limit']);
  assert.equal(many.pet.hunger, 50);
});

test('letters that share an answer channel keep their own answers', () => {
  const result = care('let r\npet ! ("feed", r)\npet ! ("play", r)\npet ! ("rest", r)', {hunger: 100});
  assert.deepEqual(result.letters.map(letter => letter.answer), ['full', 'ok', 'ok']);
});

test('a program can ask how the pet is, but cannot reach where it keeps that', () => {
  const look = care('let now = tell("look")\nnow.get("energy").log()');
  assert.equal(look.beats.at(-1).value, '70'); assert.equal(look.steps.length, 0);
  for (const name of ['home', 'today', 'turn', 'change']) assert.equal(care(`${name}.log()\nlet a = tell("feed")`).error.code, 'name', name);
});

test('programs that print numbers still work and go through the same mailbox', () => {
  const result = care('if hunger < 80 then 1.log()\n4.log()');
  assert.deepEqual(result.steps.map(step => step.action), ['feed', 'power']);
  assert.deepEqual(result.beats.map(beat => beat.type), ['send', 'take', 'keep', 'answer', 'send', 'take', 'keep', 'answer']);
  assert.equal(writesLetters('// tell\n"pet".log()'), false);
  assert.deepEqual(care('let train = 4\ntrain.log()').steps.map(step => step.action), ['power']);
});

test('waiting for an answer follows the compiler: a name for it, never in a loop or a chosen value', () => {
  assert.equal(care('tell("feed")').error.code, 'callName');
  assert.equal(care('for i in 0..2 { let a = tell("feed") }').error.code, 'callLoop');
  assert.equal(care('let a = if energy < 50 then tell("rest") else tell("play")').error.code, 'callBranch');
  assert.equal(care('let a = tell("feed"').error.position <= 19, true);
});

test('text, tuples, maps and shapes print and match as in the official runtime', () => {
  assert.deepEqual(services('let c\nc ! ("a", 1)\nc ! ("b", 2)\n?(("b", n) <- c) n.log()').logs, ['2']);
  assert.deepEqual(services('let m = #{"a" -> 1}; let c; c ! m; m.set("a", 2); ?(n <- c) n.get("a").log(); m.get("a").log(); m.get("z").log()').logs, ['2', 'NIL', '1']);
  assert.deepEqual(services('(1, "a").log(); #{"a" -> (1, 2)}.log(); ().log()').logs, ['( 1 "a" )', 'MAPB "a" ( 1 2 ) MAPE', 'NIL']);
  assert.deepEqual(services('let n = 1; let k in { n = n + 1; n.log() }; n.log()').logs, ['2', '1']);
  assert.equal(code('let box; ?? (x <- box) x.log()'), 'type', 'a service needs a cont channel');
  assert.equal(code('let m = #{"a" -> 1}; let l = [m]; m.get("a").log()'), 'type', 'a container moves into the list that holds it');
  assert.equal(code('let a = [1, 2]; (not a.contains(3)).log()'), 'type');
});

test('lessons keep their own smaller subset', () => {
  for (const source of ['"a".log()', 'let c: cont;', '(1, 2).log()', 'let x in { x ! 1 }', 'let c\n?? (x <- c) x.log()']) assert.throws(() => run(source), undefined, source);
});

test('the whole program a run starts stays inside the size it allows', () => {
  const full = pet({hunger: 100, mood: 100, energy: 100, power: 99, agility: 99, stamina: 99});
  assert.ok((petCode(full, 0) + petHelpers + careInputs(full)).length + 4096 < 16384);
});
