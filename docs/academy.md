# Workshop and arena

Learn by building the games that are already in the handheld. Pages: `guide/build/` (workshop, `?game=&step=`), `guide/arena/` (`?game=`), and the route at `guide/map/` ([learning-map.md](learning-map.md)).

## How a game is built by the learner

Each cartridge (`handheld-<game>.js`) exports its default rules as small integer functions (`snakeRules`, `sokobanRules`, …). `step<Game>(state, dt, actions, gameRules)` takes an optional rule set; the live game, ranked validation and saves always use the defaults, so their behaviour is byte-identical to before.

A workshop step is one rule. The learner writes Tolang that reads the rule's inputs (injected as `let` lines) and prints its outputs with `.log()`. `academy.js`:

- `checkRule` runs the learner program on every case and compares it with the cartridge's own rule. The cartridge is the only source of expected answers.
- `assembleRules` builds a rule set from the learner's passed sources plus the open draft; the device on the page plays the game with it, so a wrong rule is visible in play.
- Errors carry the learner-side position; the hidden prelude is subtracted.

Tracks: `controller` (commands are numbers; wire A/B to 6/7 on the blocks cartridge, graded by the action the number causes) and one track per game, each ending in an `auto` step: an autopilot strategy with the handheld helpers (`left()`, `fire()`, …) and observations.

## Autopilot and arena

`arena.js` runs strategies headless at the handheld's fixed 20 ms tick, deciding every 13 ticks like the in-game autopilot. `strategyGoals` sets a per-game goal over seeds `[1, 147, 2026]`; calibration: the coach strategy reaches every goal, the rookie and the step starter reach none. The arena plays the learner against the rookie or coach on the same seeds; the higher score wins a round, best of three. Results are deterministic.

## Progress

`academy-work.js` keeps drafts, the source each step last passed with, and arena wins in `localStorage` key `loopuff-academy-v1`. It is separate from the course save domains and is not part of save files or the account.

## Real Tolang check

The teaching runner implements a subset of Tolang. On 2026-12-11 all 162 workshop programs (every reference on sampled cases, every starter, rookie, coach and strategy starter with the handheld helpers and observations) were run through the official `tolang-lsp` `tolang/run` (TVM) at alux `92ab1f45f81b39c6150da0e15ad844fc36901c86`: logs matched the teaching runner line for line, including the deliberate name error of the controller signal starter. The process-calculus reference runner (`tolang/runRho`) at the same commit does not yet evaluate `sync fn` calls as values, so programs that call helpers or local functions do not run there.

On 2026-12-24 a sample of the current programs was run again at alux `ed763de42`, see [pet care](pet.md#language): no differences.

To repeat: generate the suite with the teaching runner, build `tolang-lsp` in an isolated target, send each program as `tolang/run`, and compare logs in order.

## Tests

`tests/academy.test.js`: references pass and starters fail; a game rebuilt from all reference rules matches the original frame for frame on the coach run; a broken rule changes play; controller grading; strategy goals separate coach and rookie; deterministic arena; progress normalization; routes in every language; workshop text key and placeholder parity across the twelve catalogs.
