// Pet care and battle. Every change to the pet comes from a learner program's
// output (or the same action chosen by hand, shown as its code), so each stat
// change can be traced to the line that caused it. Pure and deterministic.
import {run} from './runner.js';
import {browserStorage} from './save-data.js';

export const petVersion = 1;
export const needKeys = Object.freeze(['hunger', 'mood', 'energy']);
export const statKeys = Object.freeze(['power', 'agility', 'stamina']);
export const careActions = Object.freeze({1: 'feed', 2: 'play', 3: 'rest', 4: 'power', 5: 'agility', 6: 'stamina'});
export const battleMoves = Object.freeze({1: 'attack', 2: 'defend', 3: 'charge'});
export const maxActionsPerCare = 4;
/** Training raises each stat by at most this much per Beijing calendar day, so growth follows days of care, not clicks. */
export const dailyGain = 6;
export const petDay = now => Math.floor((now + 8 * 3600000) / 86400000);
const hourMs = 3600000;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

export function newPet(now = 0) {
  return {version: petVersion, hunger: 70, mood: 70, energy: 70, power: 5, agility: 5, stamina: 5, cares: 0, updatedAt: now, day: petDay(now), gained: {power: 0, agility: 0, stamina: 0}};
}

/** Restore a saved pet; anything malformed falls back to defaults instead of breaking the page. */
export function normalizePet(input, now = 0) {
  const base = newPet(now);
  if (!input || typeof input !== 'object' || Array.isArray(input) || input.version !== petVersion) return base;
  const pet = {...base};
  for (const key of needKeys) if (Number.isInteger(input[key])) pet[key] = clamp(input[key], 0, 100);
  for (const key of statKeys) if (Number.isInteger(input[key])) pet[key] = clamp(input[key], 1, 99);
  if (Number.isInteger(input.cares) && input.cares >= 0) pet.cares = input.cares;
  if (Number.isFinite(input.updatedAt) && input.updatedAt <= now) pet.updatedAt = input.updatedAt;
  if (Number.isInteger(input.day) && input.day <= petDay(now)) pet.day = input.day;
  pet.gained = Object.fromEntries(statKeys.map(key => [key, Number.isInteger(input.gained?.[key]) ? clamp(input.gained[key], 0, dailyGain) : 0]));
  return pet;
}

/**
 * Real time passing between visits. Gentle and bounded: at most a day counts,
 * and needs never fall below 10, so a beginner who is away is not punished.
 */
export function elapse(pet, now) {
  const gap = Math.max(0, now - pet.updatedAt);
  const whole = Math.floor(gap / hourMs);
  const hours = Math.min(24, whole);
  if (!hours) return pet;
  // The whole absence is used up, even the part beyond the 24-hour cap, so it never counts twice.
  return {...pet, hunger: Math.max(Math.min(pet.hunger, 10), pet.hunger - 2 * hours), mood: Math.max(Math.min(pet.mood, 10), pet.mood - hours), updatedAt: pet.updatedAt + whole * hourMs};
}

/** One action applied to the pet. A refused action changes nothing and says why. */
export function applyCare(pet, code, now = 0) {
  const action = careActions[code];
  if (!action) return {pet, action: null, refused: 'unknown'};
  const next = {...pet};
  const add = (key, amount) => { next[key] = clamp(next[key] + amount, 0, 100); };
  if (action === 'feed') { if (pet.hunger >= 100) return {pet, action, refused: 'full'}; add('hunger', 30); }
  else if (action === 'play') { if (pet.energy < 10) return {pet, action, refused: 'tired'}; add('mood', 25); add('energy', -10); add('hunger', -5); }
  else if (action === 'rest') { add('energy', 35); add('hunger', -5); }
  else {
    if (pet.energy < 20) return {pet, action, refused: 'tired'};
    if (pet.hunger < 20) return {pet, action, refused: 'hungry'};
    if (pet.mood < 20) return {pet, action, refused: 'sad'};
    const gained = pet.day === petDay(now) ? pet.gained : {power: 0, agility: 0, stamina: 0};
    if (gained[action] >= dailyGain) return {pet, action, refused: 'enough'};
    next.day = petDay(now); next.gained = {...gained, [action]: gained[action] + 2};
    add('energy', -20); add('hunger', -10); add('mood', -5);
    if (pet[action] >= 99) return {pet: next, action, refused: 'max'};
    next[action] = Math.min(99, pet[action] + 2);
  }
  return {pet: next, action, refused: null};
}

export const careInputs = pet => [...needKeys, ...statKeys].map(key => `let ${key} = ${pet[key]};`).join('\n') + '\n';

/**
 * Run a care program once against the pet. The program reads the pet's state
 * and prints action numbers; each printed number is applied in order.
 * Returns the steps with their source spans so the page can show which line acted.
 */
export function runCare(pet, source, now = 0) {
  if (typeof source !== 'string' || !source.trim() || source.length > 4096) return {ok: false, pet, steps: [], error: {code: 'limit', position: 0}};
  const prelude = careInputs(pet);
  let result;
  try { result = run(prelude + source); }
  catch (caught) { return {ok: false, pet, steps: [], error: {code: caught.code || caught.message || 'syntax', position: Math.max(0, (caught.position ?? 0) - prelude.length)}}; }
  const steps = [];
  let current = pet;
  for (const output of result.outputs) {
    const value = Number(output.value), span = {start: Math.max(0, output.start - prelude.length), end: Math.max(0, output.end - prelude.length)};
    if (steps.length >= maxActionsPerCare) { steps.push({code: value, action: null, refused: 'limit', span, before: current, after: current}); break; }
    if (!Number.isInteger(value)) { steps.push({code: value, action: null, refused: 'unknown', span, before: current, after: current}); continue; }
    const applied = applyCare(current, value, now);
    steps.push({code: value, action: applied.action, refused: applied.refused, span, before: current, after: applied.pet});
    current = applied.pet;
  }
  return {ok: true, pet: {...current, cares: pet.cares + 1}, steps, error: null};
}

// ---------------------------------------------------------------- battle

export const battleSeeds = Object.freeze([1, 147, 2026]);
export const battleTurnLimit = 30;
export const rivals = Object.freeze({
  rookie: {stats: {power: 8, agility: 8, stamina: 8}, source: '1.log()'},
  coach: {stats: {power: 18, agility: 16, stamina: 18}, source:
    'if myCharge == 1 then {\n  1.log()\n} else {\n  if luck < 6 then {\n    3.log()\n  } else {\n    1.log()\n  }\n}'},
});
export const battleStarter = '1.log()';

const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
export const maxHp = stats => 40 + stats.stamina * 2;
const damageOf = (stats, charged) => (4 + Math.floor(stats.power / 3)) * (charged ? 3 : 1);

function decide(source, me, foe, turn, luck) {
  const prelude = `let luck = ${luck};\nlet myHp = ${me.hp};\nlet rivalHp = ${foe.hp};\nlet myCharge = ${me.charge};\nlet rivalCharge = ${foe.charge};\nlet rivalLast = ${foe.last};\nlet myLast = ${me.last};\nlet turn = ${turn};\n`;
  let result;
  try { result = run(prelude + source); }
  catch (caught) { throw Object.assign(new Error(caught.code || 'syntax'), {code: caught.code || 'syntax', position: Math.max(0, (caught.position ?? 0) - prelude.length)}); }
  const value = Number(result.outputs[0]?.value);
  return battleMoves[value] ? value : 1;
}

/** One deterministic battle. Agility decides who moves first and the dodge chance. */
export function battleRound(mine, rival, seed) {
  const random = lcg(seed);
  const side = (stats, source) => ({stats, source, hp: maxHp(stats), charge: 0, last: 0});
  const a = side(mine.stats, mine.source), b = side(rival.stats, rival.source);
  const log = [];
  let error = null;
  for (let turn = 1; turn <= battleTurnLimit && a.hp > 0 && b.hp > 0; turn++) {
    let moveA, moveB;
    const luck = Math.floor(random() * 10);
    try { moveA = decide(a.source, a, b, turn, luck); }
    catch (caught) { error = {code: caught.code, position: caught.position}; break; }
    moveB = decide(b.source, b, a, turn, luck);
    const order = a.stats.agility >= b.stats.agility ? [[a, b, moveA, moveB], [b, a, moveB, moveA]] : [[b, a, moveB, moveA], [a, b, moveA, moveB]];
    const entry = {turn, mine: battleMoves[moveA], rival: battleMoves[moveB], hits: []};
    for (const [actor, target, move, targetMove] of order) {
      if (actor.hp <= 0) continue;
      if (move === 3) actor.charge = 1;
      if (move === 1) {
        const dodge = random() < clamp(target.stats.agility - actor.stats.agility, 0, 40) / 100;
        const charged = actor.charge === 1;
        let damage = dodge ? 0 : damageOf(actor.stats, charged) + (random() < 0.5 ? 1 : 0);
        // A guard halves a plain hit and stops most of a charged one, but a
        // guard held two turns in a row is worn down and blocks nothing.
        if (targetMove === 2 && target.last !== 2) damage = charged ? Math.floor(damage / 4) : Math.floor(damage / 2);
        target.hp = Math.max(0, target.hp - damage);
        actor.charge = 0;
        entry.hits.push({by: actor === a ? 'mine' : 'rival', damage, dodged: dodge});
      }
    }
    a.last = moveA; b.last = moveB;
    entry.myHp = a.hp; entry.rivalHp = b.hp;
    log.push(entry);
  }
  const share = side => side.hp / maxHp(side.stats);
  const result = error ? 'error' : a.hp > 0 && b.hp <= 0 ? 'win' : b.hp > 0 && a.hp <= 0 ? 'loss' : share(a) > share(b) ? 'win' : share(a) < share(b) ? 'loss' : 'draw';
  return {seed, result, turns: log.length, myHp: a.hp, rivalHp: b.hp, log, error};
}

export const petStats = pet => Object.fromEntries(statKeys.map(key => [key, pet[key]]));

/** Best of three against a rival, same openings every time. */
export function petBattle(pet, source, rivalId) {
  const rival = rivals[rivalId];
  if (!rival) throw new RangeError('Unknown rival');
  if (typeof source !== 'string' || !source.trim() || source.length > 4096) return {rounds: [], wins: 0, losses: 0, outcome: 'error', error: {code: 'limit', position: 0}};
  const rounds = [];
  for (const seed of battleSeeds) {
    const round = battleRound({stats: petStats(pet), source}, rival, seed);
    rounds.push(round);
    if (round.error) return {rounds, wins: 0, losses: 0, outcome: 'error', error: round.error};
  }
  const wins = rounds.filter(round => round.result === 'win').length, losses = rounds.filter(round => round.result === 'loss').length;
  return {rounds, wins, losses, outcome: wins > losses ? 'win' : wins < losses ? 'loss' : 'draw', error: null};
}

// ---------------------------------------------------------------- browser save

export const petStorageKey = 'loopuff-pet-v1';
export const careStarter = 'if hunger < 50 then {\n  1.log()\n} else {\n  3.log()\n}';

export function normalizePetSave(value, now = 0) {
  const ok = v => typeof v === 'string' && v.length <= 4096;
  const input = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    pet: normalizePet(input.pet, now),
    care: ok(input.care) ? input.care : careStarter,
    battle: ok(input.battle) ? input.battle : battleStarter,
    beaten: Object.fromEntries(Object.keys(rivals).filter(id => input.beaten?.[id] === true).map(id => [id, true])),
  };
}

export function loadPetSave(now = Date.now(), storage = browserStorage()) {
  try { return normalizePetSave(JSON.parse(storage?.getItem(petStorageKey) || 'null'), now); } catch { return normalizePetSave(null, now); }
}

export function savePetSave(save, storage = browserStorage()) {
  // Programs past the shared save limit would make every backup invalid.
  if ([save.care, save.battle].some(source => typeof source !== 'string' || source.length > 4096)) return false;
  try { storage?.setItem(petStorageKey, JSON.stringify(save)); return true; } catch { return false; }
}
