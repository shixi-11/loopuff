// Game workshop: learners rewrite the real cartridge rules in the teaching
// Tolang subset. Expected answers always come from the cartridge's own default
// rules, so the lesson can never drift from the game that is actually played.
import {run} from './runner.js';
import {cartridges, gameCommands} from './handheld.js';
import {snakeRules} from './handheld-snake.js';
import {sokobanRules} from './handheld-sokoban.js';
import {breakoutRules} from './handheld-breakout.js';
import {blocksRules} from './handheld-blocks.js';
import {tanksRules} from './handheld-tanks.js';
import {flightRules} from './handheld-flight.js';

const product = (...lists) => lists.reduce((rows, list) => rows.flatMap(row => list.map(value => [...row, value])), [[]]);
const rule = (id, inputs, outputs, cases, starter, reference, concepts) => ({id, kind: 'rule', inputs, outputs, cases, starter, reference, concepts});

/** Steps in teaching order. A rule step owns one cartridge rule; the final step of each game is an autopilot. */
export const academyGames = [
  {id: 'snake', defaults: snakeRules, steps: [
    rule('grow', ['score', 'eaten'], ['score', 'eaten'], [[0, 0], [10, 1], [90, 9]],
      'score.log();\neaten.log()', '(score + 10).log();\n(eaten + 1).log()', ['calc']),
    rule('move', ['headX', 'headY', 'direction'], ['x', 'y'], product([[0, 0], [7, 6], [19, 13]], [1, 2, 3, 4]).map(([[x, y], d]) => [x, y, d]),
      'sync fn stepX(d) {\n  if d == 2 then { return 1 } else { return 0 }\n};\n(headX + stepX(direction)).log();\nheadY.log()',
      'sync fn stepX(d) {\n  if d == 1 then { return 0 - 1 } else {\n    if d == 2 then { return 1 } else { return 0 }\n  }\n};\nsync fn stepY(d) {\n  if d == 3 then { return 0 - 1 } else {\n    if d == 4 then { return 1 } else { return 0 }\n  }\n};\n(headX + stepX(direction)).log();\n(headY + stepY(direction)).log()',
      ['if', 'function']),
    rule('crash', ['x', 'y', 'columns', 'rows', 'body'], ['crash'],
      [[-1, 5], [0, 5], [19, 5], [20, 5], [5, -1], [5, 0], [5, 13], [5, 14], [8, 8]].map(([x, y]) => [x, y, 20, 14, 0]).concat([[8, 8, 20, 14, 1], [0, 13, 20, 14, 1]]),
      'if x < 0 then {\n  1.log()\n} else {\n  0.log()\n}',
      'if x < 0 or x >= columns or y < 0 or y >= rows or body == 1 then {\n  1.log()\n} else {\n  0.log()\n}', ['if', 'compare', 'logic']),
    rule('turn', ['direction', 'pending', 'pressed'], ['pending'],
      product([1, 2, 3, 4], [0, 1], [1, 2, 3, 4]).map(([d, p, k]) => [d, p ? (d < 3 ? 3 : 1) : 0, k]),
      'pressed.log()',
      'sync fn back(d) {\n  if d == 1 then { return 2 } else {\n    if d == 2 then { return 1 } else {\n      if d == 3 then { return 4 } else { return 3 }\n    }\n  }\n};\nif pending == 0 and pressed != direction and pressed != back(direction) then {\n  pressed.log()\n} else {\n  pending.log()\n}',
      ['if', 'logic', 'function']),
    rule('speed', ['eaten'], ['ticks'], [[0], [1], [10], [17], [18], [19], [30]],
      '(28 - eaten).log()', 'if 28 - eaten < 10 then {\n  10.log()\n} else {\n  (28 - eaten).log()\n}', ['if', 'compare']),
    {id: 'auto', kind: 'strategy', starter: 'if foodX > headX then { right() } else { left() }'}
  ]},
  {id: 'sokoban', defaults: sokobanRules, steps: [
    rule('reward', ['level'], ['points'], [[1], [2], [3], [4], [5]], '100.log()', '(level * 100).log()', ['calc']),
    rule('step', ['direction'], ['dx', 'dy'], [[1], [2], [3], [4]],
      'sync fn dx(d) {\n  if d == 2 then { return 1 } else { return 0 }\n};\ndx(direction).log();\n0.log()',
      'sync fn dx(d) {\n  if d == 2 then { return 1 } else {\n    if d == 4 then { return 0 - 1 } else { return 0 }\n  }\n};\nsync fn dy(d) {\n  if d == 3 then { return 1 } else {\n    if d == 1 then { return 0 - 1 } else { return 0 }\n  }\n};\ndx(direction).log();\ndy(direction).log()',
      ['if', 'function']),
    rule('solved', ['boxes', 'onGoals'], ['solved'], [[1, 1], [1, 0], [2, 1], [3, 3], [3, 2]],
      '0.log()', 'if onGoals == boxes then {\n  1.log()\n} else {\n  0.log()\n}', ['if', 'compare']),
    rule('push', ['target', 'beyond'], ['result'], product([0, 1, 2, 3, 4], [0, 1, 2, 3, 4]),
      'if target == 1 then {\n  0.log()\n} else {\n  1.log()\n}',
      'sync fn solid(code) {\n  if code == 1 or code == 3 or code == 4 then { return 1 } else { return 0 }\n};\nif target == 1 then {\n  0.log()\n} else {\n  if target == 3 or target == 4 then {\n    if solid(beyond) == 1 then { 0.log() } else { 2.log() }\n  } else {\n    1.log()\n  }\n}',
      ['if', 'logic', 'function']),
    {id: 'auto', kind: 'strategy', starter: 'wait()'}
  ]},
  {id: 'breakout', defaults: breakoutRules, steps: [
    rule('serve', ['wave'], ['speed'], [[1], [2], [3]], '132.log()', '(132 + (wave - 1) * 14).log()', ['calc']),
    rule('brick', ['hp', 'wave'], ['points'], product([0, 1], [1, 2, 3]),
      '10.log()', 'if hp == 0 then {\n  (50 * wave).log()\n} else {\n  10.log()\n}', ['if', 'calc']),
    rule('miss', ['lives'], ['lives', 'over'], [[3], [2], [1]],
      'lives.log();\n0.log()', '(lives - 1).log();\nif lives - 1 == 0 then { 1.log() } else { 0.log() }', ['calc', 'if']),
    rule('cleared', ['wave'], ['bonus', 'won'], [[1], [2], [3]],
      '200.log();\n0.log()', 'if wave == 3 then {\n  500.log();\n  1.log()\n} else {\n  200.log();\n  0.log()\n}', ['if']),
    {id: 'auto', kind: 'strategy', starter: 'if attached == 1 then { fire() } else { wait() }'}
  ]},
  {id: 'blocks', defaults: blocksRules, steps: [
    rule('drop', ['distance'], ['bonus'], [[0], [1], [7], [18]], 'distance.log()', '(2 * distance).log()', ['calc']),
    rule('level', ['lines'], ['level'], [[0], [9], [10], [19], [20], [57]], '1.log()', '(1 + lines / 10).log()', ['calc']),
    rule('full', ['filled', 'width'], ['full'], [[10, 10], [9, 10], [0, 10], [1, 10]],
      '0.log()', 'if filled == width then {\n  1.log()\n} else {\n  0.log()\n}', ['if', 'compare']),
    rule('points', ['count', 'level', 'combo'], ['points'], product([1, 2, 3, 4], [1, 3], [0, 2]),
      '(count * 100).log()',
      'sync fn base(n) {\n  if n == 1 then { return 100 } else {\n    if n == 2 then { return 300 } else {\n      if n == 3 then { return 500 } else { return 800 }\n    }\n  }\n};\n(base(count) * level + combo * 50 * level).log()',
      ['if', 'function', 'calc']),
    {id: 'auto', kind: 'strategy', starter: 'drop()'}
  ]},
  {id: 'tanks', defaults: tanksRules, steps: [
    rule('kill', ['wave'], ['points'], [[1], [2], [3]], '100.log()', '(100 * wave).log()', ['calc']),
    rule('wall', ['tile'], ['tile'], [[1], [2]], 'tile.log()', 'if tile == 1 then {\n  0.log()\n} else {\n  tile.log()\n}', ['if']),
    rule('hurt', ['health', 'shielded'], ['health', 'over'], product([3, 2, 1], [0, 1]),
      'health.log();\n0.log()',
      'if shielded == 1 then {\n  health.log();\n  0.log()\n} else {\n  (health - 1).log();\n  if health - 1 <= 0 then { 1.log() } else { 0.log() }\n}', ['if', 'calc']),
    rule('quota', ['wave'], ['total', 'onScreen'], [[1], [2], [3]],
      '6.log();\n2.log()', '(4 + wave * 2).log();\nif wave + 1 > 4 then { 4.log() } else { (wave + 1).log() }', ['calc', 'if']),
    {id: 'auto', kind: 'strategy', starter: 'fire()'}
  ]},
  {id: 'flight', defaults: flightRules, steps: [
    rule('kill', ['hp'], ['points'], [[0], [1]], '100.log()', 'if hp == 0 then {\n  100.log()\n} else {\n  0.log()\n}', ['if']),
    rule('armor', ['wave'], ['hp'], [[1], [5], [6], [9]], '1.log()', 'if wave > 5 then {\n  2.log()\n} else {\n  1.log()\n}', ['if', 'compare']),
    rule('speed', ['dx', 'dy'], ['speed'], product([-1, 0, 1], [-1, 0, 1]),
      '124.log()', 'if dx != 0 and dy != 0 then {\n  88.log()\n} else {\n  124.log()\n}', ['if', 'logic']),
    rule('hurt', ['health', 'shielded'], ['health', 'over'], product([3, 2, 1], [0, 1]),
      'health.log();\n0.log()',
      'if shielded == 1 then {\n  health.log();\n  0.log()\n} else {\n  if health - 1 <= 0 then {\n    0.log();\n    1.log()\n  } else {\n    (health - 1).log();\n    0.log()\n  }\n}', ['if', 'calc']),
    {id: 'auto', kind: 'strategy', starter: 'fire()'}
  ]}
];

/** Controller track: the handheld only ever receives numbers; buttons are wiring. */
export const academyController = {id: 'controller', game: 'blocks', steps: [
  {id: 'signal', kind: 'signal', starter: 'right();\nright();\ndrop()', reference: '2.log();\n2.log();\n7.log()', expected: [2, 2, 7], concepts: ['signal']},
  {id: 'wire', kind: 'wire', inputs: ['key'], cases: [[1], [2], [3], [4], [5], [6]], starter: 'key.log()',
    reference: 'if key == 5 then {\n  6.log()\n} else {\n  if key == 6 then { 7.log() } else { key.log() }\n}', concepts: ['if']}
]};

/** Physical keys as numbers: 1 ←, 2 →, 3 ↑, 4 ↓, 5 A, 6 B. */
export const controllerKeys = Object.freeze(['left', 'right', 'up', 'down', 'a', 'b']);
export const commandTable = Object.freeze(Object.entries(gameCommands).filter(([, value]) => value < 1000).sort((a, b) => a[1] - b[1]));

export const academyTracks = [academyController, ...academyGames];
export const academyStepIds = academyTracks.flatMap(track => track.steps.map(step => `${track.id}.${step.id}`));
export function academyTrack(id) { return academyTracks.find(track => track.id === id) || null; }
export function academyStep(trackId, stepId) { return academyTrack(trackId)?.steps.find(step => step.id === stepId) || null; }
export const cartridgeOf = id => cartridges.find(cart => cart.id === id);

const literal = value => value < 0 ? `(0 - ${-value})` : String(value);
export const inputPrelude = (names, values) => names.map((name, index) => `let ${name} = ${literal(values[index])};\n`).join('');

export class RuleError extends Error {
  constructor(code, detail = {}) { super(code); this.code = code; Object.assign(this, detail); }
}

/** Runs one learner program for one input row; returns integers or throws RuleError. */
export function runRule(step, source, values) {
  if (typeof source !== 'string' || source.length > 4096) throw new RuleError('limit', {position: 0});
  const prefix = inputPrelude(step.inputs, values);
  let result;
  try { result = run(prefix + source); }
  catch (error) { throw new RuleError(error.code || 'syntax', {position: Math.max(0, Math.min(source.length, (error.position ?? prefix.length) - prefix.length))}); }
  if (result.waiting) throw new RuleError('waiting', {position: 0});
  const numbers = result.logs.map(text => /^-?\d+$/.test(text) ? Number(text) : NaN);
  if (numbers.some(Number.isNaN)) throw new RuleError('notNumber', {logs: result.logs});
  if (step.outputs && numbers.length !== step.outputs.length) throw new RuleError('count', {logs: result.logs, expected: step.outputs.length});
  return numbers;
}

/** Turns learner source into a cartridge rule; pure rules are memoized by input. */
export function tolangRule(step, source) {
  const memo = new Map();
  return inputs => {
    const values = step.inputs.map(name => inputs[name]), key = values.join(',');
    if (memo.has(key)) return memo.get(key);
    let output;
    try { output = runRule(step, source, values); }
    catch (error) { error.rule = step.id; error.values = values; throw error; }
    if (memo.size > 4000) memo.clear();
    memo.set(key, output);
    return output;
  };
}

/** The rule set a workshop game runs with: learner rules where present, otherwise the cartridge's own. */
export function assembleRules(game, sources = {}) {
  const track = academyTrack(game), rules = {...track.defaults};
  for (const step of track.steps) if (step.kind === 'rule' && typeof sources[step.id] === 'string') rules[step.id] = tolangRule(step, sources[step.id]);
  return rules;
}

const errorCase = (values, error) => ({values, passed: false, actual: null, error: {code: error.code, position: error.position ?? null, logs: error.logs || null}});

/** Grades by execution only: each case compares learner output with the cartridge rule. */
export function checkRule(trackId, stepId, source) {
  const track = academyTrack(trackId), step = academyStep(trackId, stepId);
  if (!step) throw new RangeError('Unknown workshop step');
  if (step.kind === 'signal') {
    try {
      const result = run(source);
      const logs = result.logs.map(Number), passed = !result.waiting && logs.length === step.expected.length && logs.every((value, index) => value === step.expected[index]);
      return finish([{values: [], passed, actual: result.logs, expected: step.expected.map(String)}]);
    } catch (error) { return finish([{...errorCase([], error), expected: step.expected.map(String)}]); }
  }
  const cart = cartridgeOf(track.game || trackId);
  const cases = step.cases.map(values => {
    const expected = step.kind === 'wire' ? [values[0] === 5 ? cart.physical.a : values[0] === 6 ? cart.physical.b : values[0]] : track.defaults[step.id](Object.fromEntries(step.inputs.map((name, index) => [name, values[index]])));
    try {
      const actual = runRule(step.kind === 'wire' ? {...step, outputs: null} : step, source, values);
      // Wiring is judged by its effect: two command numbers that the cartridge maps to the same action are both correct.
      const passed = step.kind === 'wire'
        ? actual.length === 1 && Object.hasOwn(cart.actions, actual[0]) && cart.actions[actual[0]] === cart.actions[expected[0]]
        : actual.every((value, index) => value === expected[index]);
      return {values, passed, actual, expected};
    } catch (error) { return {...errorCase(values, error), expected}; }
  });
  return finish(cases);
}
function finish(cases) {
  const passed = cases.filter(item => item.passed).length;
  return {ok: cases.length > 0 && passed === cases.length, passed, total: cases.length, cases, error: cases.find(item => item.error)?.error || null};
}
