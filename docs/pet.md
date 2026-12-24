# Pet care (first version)

Page: `guide/pet/` in every locale. Code: `src/pet.js` (rules, pure), `src/pet-ui.js` (page), tests in `tests/pet*.test.js`.

## Care

- The pet is a Tolang program, `src/pet-program.js`: it keeps its state in channels named with `let ... in`, waits on `pet` with one persistent receive for each kind of letter, and answers on the channel that came with the letter. Needs, limits and growth are written there and nowhere else. `petCode(pet, now, notes)` is the text as it runs, with today's numbers in it.
- Letters: `("feed", reply)`, `("play", reply)`, `("rest", reply)`, `("train", what, reply)`, `("look", reply)`, and `("away", hours, reply)` from the clock. Answers: `"ok"`, `"full"`, `"tired"`, `"hungry"`, `"sad"`, `"enough"`, `"max"`, `"unknown"`; `look` answers with the state. `tell(what)` and `train(what)` send and wait.
- `turn` holds four tokens, and every action takes one, so a fifth letter in a run is never answered. A letter of another shape stays in the box.
- `src/pet.js` starts the program, passes the learner's program to it and stores the last state. `src/pet-letters.js` turns the recorded run into letters and `beats` (send, take, keep, answer, log), each with the learner's span or the line numbers in the pet's code, for the page to play in order.
- `src/pet-play.js` plays the beats on the page and holds the example programs; `src/pet-scene.js` draws the mailbox and the pet on one canvas (170 by 104, frames in `public/assets/pet/`). The run is saved before it is played, so stopping, editing or leaving loses nothing. With reduced motion the picture stays still.
- An untouched example is never saved over a learner's own program. The starter offered before the mailbox is replaced by `careStarter` when it was left unchanged.
- Programs that print action numbers (1 feed, 2 play, 3 rest, 4 to 6 train) still work: each number becomes one letter.
- Needs `hunger` (fullness), `mood`, `energy` 0 to 100; stats 1 to 99. A new pet starts at 70/70/70 and 5/5/5. Training adds 2, at most 6 per stat per Beijing calendar day; the day is chosen in JavaScript because the program has no clock.
- Time away: per full hour, fullness -2 and mood -1, at most 24 hours counted, and never below 10 (or the current value if already lower).

## Language

`run(source, {services: true})` adds what the pet needs: text, `()`, tuples, maps (`get`, `set`, `contains`, `size`, `clone`), `if` as a value, shapes in a receive, `let ... in { }`, `let name: cont;` and `??`. Lessons do not turn it on. As in the compiler, an answer that arrives by message needs a name (`let a = tell("feed")`), and such a call cannot stand in a loop or in a chosen value.

On 2026-12-24, 200 generated care programs with mixed states gave the same output in the official runtime, and so did 527 programs sampled from the 2682 that the lessons, workshop, arena, checks and battles run (four of them fail in both, as intended).

## Battle

- Best of three on seeds `[1, 147, 2026]`, up to 30 turns each; the same program and stats always give the same result.
- Strategy inputs: `luck` (0–9, same for both), `myHp`, `rivalHp`, `myCharge`, `rivalCharge`, `myLast`, `rivalLast`, `turn`. Moves: 1 attack (4 + power÷3, +0/1 random), 2 defend, 3 charge (next attack ×3).
- Defend halves a plain hit and quarters a charged one; a second consecutive defend blocks nothing. Higher agility moves first; dodge chance is the agility gap in percent (max 40).
- HP = 40 + 2 × stamina. Unfinished rounds go to the higher HP share.
- Rivals: rookie 8/8/8 always attacks; coach 18/16/18 charges on `luck < 6` and releases next turn. Calibration (tested): a fresh pet loses to the rookie; at 16/16/16 plain attacks lose to the coach while defending against its charge wins.

## Save

`localStorage` key `loopuff-pet-v1`: pet, care and battle drafts, rivals beaten. Since save format v5 it is the `pet` domain of backups and account saves (`server/pet-format.mjs`, see [progress saves](progress-saves.md)); writes take the shared progress lock. Two differing pets are chosen whole on restore; rivals beaten on either side stay beaten. The stored pet is still editable client data, so it does not count toward star coins or the leaderboard; that would need the same server-side validation as the arcade.
