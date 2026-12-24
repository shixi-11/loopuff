// Code written at the arcade machine, kept in this browser between visits.
import {arcadeGameIds} from './arcade-protocol.js';
import {browserStorage} from './save-data.js';

export const arcadeCodeKey = 'loopuff-arcade-code-v1';

export function loadArcadeCode(storage = browserStorage()) {
  const code = {strategies: {}};
  try {
    const value = JSON.parse(storage?.getItem(arcadeCodeKey) || 'null');
    for (const id of arcadeGameIds) if (typeof value?.strategies?.[id] === 'string' && value.strategies[id].length <= 4096) code.strategies[id] = value.strategies[id];
  } catch { /* An unreadable copy counts as an empty one. */ }
  return code;
}

export function saveArcadeCode({strategies = {}}, storage = browserStorage()) {
  try { storage?.setItem(arcadeCodeKey, JSON.stringify({strategies})); return true; } catch { return false; }
}
