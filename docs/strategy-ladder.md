# Strategy ladder

Players submit an arena strategy for one of the six workshop games. The account service judges it; the page never computes a ranked score.

## Rules

- Ladder score: `ladderScore` in `src/arena.js`. The strategy plays every opening in `arenaSeeds` for the game's `strategyGoals[game].seconds`; the total of the three scores is the entry score. A run that errors or totals 0 is not ranked.
- Each player keeps one entry per game: the best score and the source that earned it. A lower score is reported and not stored.
- Challenge: `strategyDuel` plays the challenger's stored entry against the opponent's stored entry on the same openings. More round wins takes the match. A win or loss is recorded once per ordered pair; the ladder's "players beaten" column counts distinct opponents beaten.
- The arena page and the server use the same two functions, so a match played locally against the same code gives the same rounds.

## Privacy and limits

- Source is stored server-side only. Public projections carry `rank`, an opaque entry `id`, `nickname`, `score` and `wins`; the Vercel relay (`api/arcade.js`) and the client (`src/arcade-client.js`) both whitelist those fields.
- Judging runs in a worker with the replay limits (8 s, 96 MB) and shares the two global CPU slots with replays. Per-user limit: 6 judged requests per minute.

## API

- `GET /api/arcade?game=<id>&board=strategy` → `{game, ladder[≤20], mine}`.
- `POST {action:'strategy-submit', game, source}` → `{game, score, best, improved, scores, board}`.
- `POST {action:'strategy-duel', game, opponent}` → `{game, opponent, outcome, rounds, board}`. Errors: `STRATEGY_REQUIRED` (409), `SELF_DUEL`, `OPPONENT_NOT_FOUND` (404), `STRATEGY_NOT_RANKED`.
