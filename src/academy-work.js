// Workshop progress in this browser: drafts, the source each step last passed
// with, and arena victories. Passing history survives later edits; the shown
// grade does not (pages re-run the check instead of trusting a stored verdict).
import {academyStepIds} from './academy.js';
import {arenaRivalIds} from './arena.js';
import {arcadeGameIds} from './arcade-protocol.js';
import {progressStorage} from './save-data.js';

export const academyStorageKey = 'loopuff-academy-v1';
const empty = () => ({drafts: {}, passed: {}, arena: {}});

export function normalizeAcademy(value) {
  const work = empty();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return work;
  for (const field of ['drafts', 'passed']) {
    const source = value[field];
    if (source && typeof source === 'object') for (const id of academyStepIds) if (typeof source[id] === 'string' && source[id].length <= 4096) work[field][id] = source[id];
  }
  if (value.arena && typeof value.arena === 'object') for (const game of arcadeGameIds) {
    const rivals = arenaRivalIds.filter(rival => value.arena[game]?.[rival] === true);
    if (rivals.length) work.arena[game] = Object.fromEntries(rivals.map(rival => [rival, true]));
  }
  return work;
}

export function loadAcademy(storage = globalThis.localStorage) {
  try { return normalizeAcademy(JSON.parse(storage?.getItem(academyStorageKey) || 'null')); } catch { return empty(); }
}

export function saveAcademy(work, storage = globalThis.localStorage) {
  try { storage?.setItem(academyStorageKey, JSON.stringify(normalizeAcademy(work))); return true; } catch { return false; }
}

// Every writer of a backed-up key takes the shared progress lock, so a restore
// or another tab's write is never silently overwritten. The change applies to
// the stored copy read inside the lock. Resolves false when nothing was saved.
export function updateAcademy(change, access = progressStorage(), storage = globalThis.localStorage) {
  return access.write(() => {
    const work = loadAcademy(storage); change(work);
    if (!saveAcademy(work, storage)) throw new Error('SAVE_STORAGE');
  }).then(() => true, () => false);
}

export const passedCount = (work, trackId, steps) => steps.filter(step => typeof work.passed[`${trackId}.${step.id}`] === 'string').length;
