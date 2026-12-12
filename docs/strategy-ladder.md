# Strategy ladder

Players submit an arena strategy for one of the six workshop games. The account service judges it; the page never computes a ranked score.

## Rules

- Weekly ladders. A week starts Monday 00:00 Beijing time (`ladderWeek`, `ladderWeekStart` in `src/arena.js`). Each game has its own ladder per week; last week's ladder stays readable and closed.
- Hidden openings. `store.ladderSeeds(week, game)` derives three seeds with HMAC-SHA256 from a random key kept in `loopuff_ladder_meta` (created on first use, included in the nightly database backup). The seeds are never returned; players see only per-round scores. The arena page's local practice keeps the public `arenaSeeds`, so a strategy tuned to those openings gains nothing on the ladder.
- Ladder score: `ladderScore(game, source, seeds)`. Each opening runs for `strategyGoals[game].seconds`; the total of the three scores is the entry score. A run that errors or totals 0 is not ranked.
- Each player keeps one entry per game per week: the week's best score and the source that earned it. A lower score is reported and not stored.
- Challenge: `strategyDuel(game, mine, rival, seeds)` plays this week's entries against each other on this week's openings. More round wins takes the match. A win or loss is recorded once per ordered pair of entries; "players beaten" counts distinct opponents beaten that week. Last week's entries cannot be challenged.
- Each request resolves the week once, so a submission or match that crosses Monday 00:00 stays in one week.
- Tables: `loopuff_ladder_entries`, `loopuff_ladder_wins`, `loopuff_ladder_meta`. The first release's `loopuff_strategy_*` tables were empty when the weekly ladder replaced them and are no longer used.

## Privacy and limits

- Source is stored server-side only. Public projections carry `rank`, an opaque entry `id`, `nickname`, `score` and `wins`; the Vercel relay (`api/arcade.js`) and the client (`src/arcade-client.js`) both whitelist those fields.
- Judging runs in a worker with the replay limits (8 s, 96 MB) and shares the two global CPU slots with replays. Per-user limit: 6 judged requests per minute.

## API

- `GET /api/arcade?game=<id>&board=strategy[&week=previous]` → `{game, week:{id, startsAt, endsAt, current}, ladder[≤20], mine}`.
- `POST {action:'strategy-submit', game, source}` → `{game, score, best, improved, scores, board}`.
- `POST {action:'strategy-duel', game, opponent}` → `{game, opponent, outcome, rounds, board}`. Errors: `STRATEGY_REQUIRED` (409), `SELF_DUEL`, `OPPONENT_NOT_FOUND` (404), `STRATEGY_NOT_RANKED`.
