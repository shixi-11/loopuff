# The TVM page

Page: `guide/tvm/` in every locale. Code: `src/tvm.js` (programs and how a run ended), `src/rule-page.js` (page, shared with `guide/agent/`), `src/message-run.js` (a run told as beats), `src/lamp-scene.js` and `src/lamp-art.js` (picture), tests in `tests/tvm.test.js` and `tests/rule-page.test.js`.

- Four short programs show one rule each: a letter nobody collects stays, a wait holds until a letter comes, only the line that waits is held back while the others run, and a mailbox whose name is out of reach cannot be used.
- The learner can change each program. The text under the picture comes from the run, not from the chosen example. A run can be watched whole or one step at a time. Changed programs and which programs have been run are kept in this browser with the other first pages (`src/first-work.js`). A run of more than eight steps moves for the first three and then shows how it ended.
- The programs run on the site's teaching interpreter, and the page says so. The two counts on the page come from the comparison with the official TVM in December 2026: 200 of 200 pet care programs and 523 of 527 sampled course and game programs gave the same output; the other 4 failed on both sides. Change the counts only after a new comparison.
- The steps follow the teaching interpreter, which always runs in the same order. The page says that the official machine promises no such order.

## The page about helpers that share work

Page: `guide/agent/`. Code: `src/team.js` (programs, who sits where, how a run ended), `src/team-scene.js` (picture), `src/rule-page.js` (page), tests in `tests/team.test.js` and `tests/rule-page.test.js`.

- Four programs show what the language does for programs that work together: each does its own part and sends a letter, a wait holds until all letters are there, one letter goes to one receiver, and a mailbox whose name is out of reach cannot be used. The manual describes each rule: send and receive in section 6, scope in section 7, concurrency in section 14.
- The manual says nothing about agents. The page says so and calls the use its own view. Keep it that way unless the official text changes.
- The picture has three seats and two mailboxes. Whoever collects letters sits in the middle, a second collector on the right, whoever only sends at the outer side of the mailbox it sends to. A program that needs more runs without a picture and still tells how it ended.
