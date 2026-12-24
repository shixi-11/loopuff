// Worked examples are separate from assessed drafts and never award progress.
// Each one shows the idea of its step with a different goal, never the answer.
export const learningExamples = Object.freeze({
  run: '3.log()',
  change: '4.log()',
  repair: '2.log()',
  calculate: '(2 + 3).log()',
  name: 'let energy = 5\n(energy + 2).log()',
  score: 'if score > 4 then 5.log() else 3.log()',
  select: 'choose(2)',
  control: 'start()\nright()',
  repeat: 'start()\nfor n in [1, 2] { right() }',
  finish: 'pause()',
  strategy: 'if x < targetX then right() else drop()'
});

/** The pieces of each example, in the order the locale explains them. */
export const learningParts = Object.freeze({
  run: ['3', '.log()'],
  change: ['4', '.log()'],
  repair: ['(', ')'],
  calculate: ['2 + 3', '( )', '.log()'],
  name: ['let energy = 5', 'energy + 2'],
  score: ['if score > 4', 'then 5.log()', 'else 3.log()'],
  select: ['choose', '(2)'],
  control: ['start()', 'right()'],
  repeat: ['[1, 2]', 'for n in', '{ right() }'],
  finish: ['pause()'],
  strategy: ['x', 'targetX', 'then right()', 'else drop()']
});

export function learningStage(index) { return index < 3 ? 0 : index < 6 ? 1 : 2; }
