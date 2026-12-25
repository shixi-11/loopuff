# Lessons about letters

Lessons: `reply`, `message`, `join`, `coordination`. Code: `src/mail-scene.js` (picture), `src/lesson-scene-ui.js` (player and sentences), `src/lamp-art.js` (images shared with the pet and the TVM page).

- `mailboxes` in `src/course.js` says how many mailboxes stand there before the first run. A lesson without it keeps the plain view.
- `mailPlan(report, least)` turns a recorded run into steps: what lies in each mailbox, what is held and where the pet stands. It never runs code. More than three mailboxes return `null`, and the page falls back to the plain view.
- A channel made with `let` is a mailbox. The reply of a function gets its own, named after the call.
- Letters joined with `&` leave their mailboxes in the same step. Arithmetic turns the numbers held into one; a comparison leaves them alone.
- When the output differs from the goal, the pet lowers its light at the end.
- The sentences are in `lessonScene.mail` in every locale.
- With reduced motion each step shows its last moment.
