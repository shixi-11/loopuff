// Strategy runs on the real cartridges, tick by tick, exactly like the handheld
// autopilot: a decision every 13 fixed ticks, continuous games hold the decided
// controls until the next decision, discrete games act once with the console cooldown.
import {cartridges, newHandheld, compileHandheld, handheldInput} from './handheld.js';
import {arcadeTickUs, arcadeActionCooldown} from './arcade-protocol.js';

export const strategyTick = arcadeTickUs / 1000000;
export const decisionTicks = 13;
export const arenaSeeds = Object.freeze([1, 147, 2026]);

/** Rival programs use only the observations and commands any learner can use. The coach is also the workshop's reference autopilot. */
export const arenaRivals = Object.freeze({
  snake: {rookie: 'if foodX > headX then { right() } else { left() }',
    coach: 'if foodX < headX and dangerLeft == 0 then { left() } else {\n  if foodX > headX and dangerRight == 0 then { right() } else {\n    if foodY < headY and dangerUp == 0 then { up() } else {\n      if foodY > headY and dangerDown == 0 then { down() } else {\n        if dangerUp == 0 then { up() } else {\n          if dangerDown == 0 then { down() } else {\n            if dangerLeft == 0 then { left() } else { right() }\n          }\n        }\n      }\n    }\n  }\n}'},
  sokoban: {rookie: 'wait()', coach: 'if right == 3 then { 2.log() } else { wait() }'},
  breakout: {rookie: 'if attached == 1 then { fire() } else { wait() }',
    coach: 'if attached == 1 then { fire() } else {\n  if ballX > paddleX + 8 then { right() } else {\n    if ballX < paddleX - 8 then { left() } else { wait() }\n  }\n}'},
  blocks: {rookie: 'drop()', coach: 'if x < targetX then { right() } else {\n  if x > targetX then { left() } else { drop() }\n}'},
  tanks: {rookie: 'fire()', coach: 'if enemyX < 0 then { wait() } else {\n  if enemyX < x then { left() } else {\n    if enemyX > x then { right() } else { up() }\n  }\n};\nfire()'},
  flight: {rookie: 'fire()', coach: 'if danger == 1 then { down() } else {\n  if enemyX > x + 4 then { right() } else {\n    if enemyX < x - 4 then { left() } else { wait() }\n  }\n};\nfire()'}
});
export const arenaRivalIds = Object.freeze(['rookie', 'coach']);
export const rivalSource = (game, rival) => arenaRivals[game][rival];

/** Pass conditions for each workshop autopilot, judged on every seed in arenaSeeds. */
export const strategyGoals = Object.freeze({
  snake: {seconds: 60, metric: 'eaten', atLeast: 1},
  sokoban: {seconds: 20, metric: 'level', atLeast: 2},
  breakout: {seconds: 45, metric: 'score', atLeast: 300},
  blocks: {seconds: 60, metric: 'score', atLeast: 300},
  tanks: {seconds: 40, metric: 'kills', atLeast: 4},
  flight: {seconds: 45, metric: 'score', atLeast: 600}
});

export function createStrategyRun(game, source, seed, rules) {
  const index = cartridges.findIndex(cart => cart.id === game);
  if (index < 0) throw new RangeError('Unknown game');
  const cart = cartridges[index], session = newHandheld(seed);
  session.selected = index; session.world = cart.create(seed >>> 0); session.status = 'running'; session.automatic = true;
  let tick = 0, held = [], cooldown = 0, decisions = 0, error = null;
  return {
    session, cart,
    get ticks() { return tick; }, get decisions() { return decisions; }, get error() { return error; },
    get done() { return error !== null || session.status !== 'running'; },
    step() {
      if (this.done) return false;
      let actions = [];
      if (cooldown > 0) cooldown--;
      if (tick % decisionTicks === 0) {
        try {
          const report = compileHandheld(source, session, {strategy: true});
          const decided = report.commands.map(command => cart.actions[command]);
          decisions++;
          if (cart.discrete) { if (cooldown === 0 && decided.some(action => action !== 0)) { actions = decided.slice(0, 1); cooldown = arcadeActionCooldown; } }
          else held = [...new Set(decided)].filter(action => action !== 0).slice(0, 4);
        } catch (caught) { error = {code: caught.code || (['limit', 'command', 'waiting', 'lifecycle'].includes(caught.message) ? caught.message : 'syntax'), position: caught.position ?? 0}; return false; }
      }
      if (!cart.discrete) actions = held;
      session.world = cart.step(session.world, strategyTick, actions, rules) ?? session.world;
      session.activeMs += arcadeTickUs / 1000;
      tick++;
      if (session.world.over) session.status = 'ended';
      return true;
    }
  };
}

export function measure(game, world) {
  return {score: world.score ?? 0, eaten: world.eaten ?? 0, level: world.level ?? 0, pieces: world.pieces ?? 0, kills: world.kills ?? 0, over: !!world.over, won: !!world.won};
}

/** Headless run to a time limit; returns plain data. */
export function simulateStrategy(game, source, seed, seconds, rules) {
  const run = createStrategyRun(game, source, seed, rules), limit = Math.round(seconds / strategyTick);
  while (run.ticks < limit && run.step());
  return {seed, seconds: run.ticks * strategyTick, decisions: run.decisions, error: run.error, ...measure(game, run.session.world), input: handheldInput(run.session)};
}

/** Workshop autopilot grade: every seed must reach the goal; the error, if any, stops grading. */
export function checkStrategy(game, source) {
  const goal = strategyGoals[game];
  if (typeof source !== 'string' || source.length > 4096) return {ok: false, goal, runs: [], error: {code: 'limit', position: 0}};
  const runs = [];
  for (const seed of arenaSeeds) {
    const result = simulateStrategy(game, source, seed, goal.seconds);
    const reached = result[goal.metric] >= goal.atLeast;
    runs.push({...result, passed: !result.error && reached});
    if (result.error) break;
  }
  return {ok: runs.length === arenaSeeds.length && runs.every(item => item.passed), goal, runs, error: runs.find(item => item.error)?.error || null};
}

/** Same opening, same time: higher score wins the round; a tie is a draw. */
export function arenaRound(game, mine, rival, seed, seconds = 45) {
  const a = simulateStrategy(game, mine, seed, seconds), b = simulateStrategy(game, rival, seed, seconds);
  return {seed, mine: a, rival: b, result: a.error ? 'error' : a.score > b.score ? 'win' : a.score < b.score ? 'loss' : 'draw'};
}

const validSeeds = seeds => Array.isArray(seeds) && seeds.length === 3 && seeds.every(seed => Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff);

/** Ladder score: the arena's time limit on each opening, summed. The server passes the week's hidden openings. */
export function ladderScore(game, source, seeds = arenaSeeds) {
  if (!validSeeds(seeds)) throw new RangeError('Invalid openings');
  if (typeof source !== 'string' || !source.trim() || source.length > 4096) return {ok: false, total: 0, scores: [], error: {code: 'limit', position: 0}};
  const scores = [];
  for (const seed of seeds) {
    const result = simulateStrategy(game, source, seed, strategyGoals[game].seconds);
    if (result.error) return {ok: false, total: 0, scores, error: result.error};
    scores.push(result.score);
  }
  const total = scores.reduce((sum, value) => sum + value, 0);
  return {ok: total > 0, total, scores, error: null};
}

/** Two players' strategies, every opening played to the end: more round wins takes the match. */
export function strategyDuel(game, mine, rival, seeds = arenaSeeds) {
  if (!validSeeds(seeds)) throw new RangeError('Invalid openings');
  const rounds = seeds.map(seed => {
    const round = arenaRound(game, mine, rival, seed, strategyGoals[game].seconds);
    return {mine: round.mine.score, rival: round.rival.score, result: round.rival.error && !round.mine.error ? 'win' : round.result};
  });
  const wins = rounds.filter(item => item.result === 'win').length, losses = rounds.filter(item => item.result !== 'win' && item.result !== 'draw').length;
  return {rounds, wins, losses, outcome: wins > losses ? 'win' : wins < losses ? 'loss' : 'draw'};
}

/** Ladder weeks start on Monday 00:00 Beijing time (UTC+8). Week 0 began 1969-12-29. */
const dayMs = 86400000, beijingMs = 8 * 3600000;
export const ladderWeek = now => Math.floor((Math.floor((now + beijingMs) / dayMs) + 3) / 7);
export const ladderWeekStart = week => (week * 7 - 3) * dayMs - beijingMs;
