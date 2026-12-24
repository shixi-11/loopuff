// Code written at the arcade machine, kept in this browser between visits.
import {arcadeGameIds} from './arcade-protocol.js';
import {browserStorage} from './save-data.js';

export const arcadeCodeKey = 'loopuff-arcade-code-v1';

export function loadArcadeCode(storage = browserStorage()) {
  const code = {strategies: {}};
  try {
    const value = JSON.parse(storage?.getItem(arcadeCodeKey) || 'null');
    for (const id of arcadeGameIds) if (typeof value?.strategies?.[id] === 'string' && value.strategies[id].trim() && value.strategies[id].length <= 4096) code.strategies[id] = value.strategies[id];
  } catch { /* An unreadable copy counts as an empty one. */ }
  return code;
}

/** Keeps one game's code. The rest is read again first, so another tab's work stays; an emptied box is forgotten. */
export function saveArcadeCode(id, source, storage = browserStorage()) {
  const {strategies} = loadArcadeCode(storage);
  strategies[id] = source;
  try { storage?.setItem(arcadeCodeKey, JSON.stringify({strategies})); return true; } catch { return false; }
}
