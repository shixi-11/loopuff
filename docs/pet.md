# Pet care (first version)

Page: `guide/pet/` in every locale. Code: `src/pet.js` (rules, pure), `src/pet-ui.js` (page), tests in `tests/pet.test.js`.

## Care

- Needs `hunger` (fullness), `mood`, `energy` 0–100; stats `power`, `agility`, `stamina` 1–99. A new pet starts at 70/70/70 and 5/5/5.
- The learner's care program starts with the six values injected as `let` lines. Each printed number is one action, at most 4 per run: 1 feed, 2 play, 3 rest, 4–6 train power/agility/stamina. A refused action changes nothing and names the reason (full, tired, hungry, sad, max, enough, unknown, limit).
- Each step keeps the source span of the `.log()` that produced it, so the page shows the line that caused every change.
- Training raises each stat by 2, at most 6 per stat per Beijing calendar day (`dailyGain`), so growth follows days of care rather than clicks.
- Time away: per full hour, fullness −2 and mood −1, at most 24 hours counted, and never below 10 (or the current value if already lower). Energy does not decay.

## Battle

- Best of three on seeds `[1, 147, 2026]`, up to 30 turns each; the same program and stats always give the same result.
- Strategy inputs: `luck` (0–9, same for both), `myHp`, `rivalHp`, `myCharge`, `rivalCharge`, `myLast`, `rivalLast`, `turn`. Moves: 1 attack (4 + power÷3, +0/1 random), 2 defend, 3 charge (next attack ×3).
- Defend halves a plain hit and quarters a charged one; a second consecutive defend blocks nothing. Higher agility moves first; dodge chance is the agility gap in percent (max 40).
- HP = 40 + 2 × stamina. Unfinished rounds go to the higher HP share.
- Rivals: rookie 8/8/8 always attacks; coach 18/16/18 charges on `luck < 6` and releases next turn. Calibration (tested): a fresh pet loses to the rookie; at 16/16/16 plain attacks lose to the coach while defending against its charge wins.

## Save

`localStorage` key `loopuff-pet-v1`: pet, care and battle drafts, rivals beaten. Since save format v5 it is the `pet` domain of backups and account saves (`server/pet-format.mjs`, see [progress saves](progress-saves.md)); writes take the shared progress lock. Two differing pets are chosen whole on restore; rivals beaten on either side stay beaten. The stored pet is still editable client data, so it does not count toward star coins or the leaderboard; that would need the same server-side validation as the arcade.
