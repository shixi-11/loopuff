// Short sound cues (Kenney, CC0; see public/assets/sfx/LICENSE.txt). Sounds
// play only after the player has interacted with the page, can be switched off
// from the header, and never carry information that is not also on screen.
export const sfxKey = 'loopuff-sound-v1';
export const sfxNames = Object.freeze(['click', 'ok', 'error', 'place', 'score', 'hurt', 'move', 'win', 'fire', 'hit']);
const volume = {click: .18, move: .22, place: .3, fire: .25, hit: .3, score: .35, hurt: .4, ok: .4, error: .35, win: .45};
const gap = 70;

// Some browsers throw as soon as a page touches localStorage (blocked site
// data, some private modes). The preference then lives in memory for this
// visit, so sound defaults to on and the toggle still works.
let memoryOn = true;
function preferenceStore(storage) {
  if (storage !== undefined) return storage;
  try { return globalThis.localStorage; } catch { return null; }
}
export function soundEnabled(storage) {
  try {
    const store = preferenceStore(storage);
    return store ? store.getItem(sfxKey) !== 'off' : memoryOn;
  } catch { return memoryOn; }
}
export function setSoundEnabled(on, storage) {
  memoryOn = Boolean(on);
  try {
    const store = preferenceStore(storage);
    if (!store) return;
    if (on) store.removeItem(sfxKey); else store.setItem(sfxKey, 'off');
  } catch {}
}

let context = null;
const buffers = new Map(), last = new Map();
function audio() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Context) return null;
  context ??= new Context();
  if (context.state === 'suspended') context.resume().catch(() => {});
  return context;
}
function load(name) {
  if (!buffers.has(name)) buffers.set(name, fetch(new URL(`../assets/sfx/${name}.mp3`, import.meta.url))
    .then(response => response.arrayBuffer()).then(data => new Promise((resolve, reject) => audio().decodeAudioData(data, resolve, reject)))
    .catch(() => null));
  return buffers.get(name);
}
export function playSound(name, now = globalThis.performance?.now?.() ?? Date.now()) {
  if (!sfxNames.includes(name) || !soundEnabled() || !globalThis.navigator?.userActivation?.hasBeenActive && !context) return;
  if (now - (last.get(name) ?? -Infinity) < gap) return;
  last.set(name, now);
  const ctx = audio(); if (!ctx) return;
  load(name).then(buffer => {
    if (!buffer || !soundEnabled()) return;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    gain.gain.value = volume[name]; source.buffer = buffer; source.connect(gain).connect(ctx.destination); source.start();
  });
}

/** Which cue a game step deserves, judged only from the world before and after it. */
const life = w => w?.lives ?? w?.health ?? w?.player?.health ?? null;
export function gameCue(before, after) {
  if (!before || !after) return null;
  if (after.over && !before.over) return after.won ? 'win' : 'error';
  const lost = life(before), left = life(after);
  if (lost !== null && left !== null && left < lost) return 'hurt';
  if ((after.score ?? 0) > (before.score ?? 0)) return 'score';
  if ((after.lines ?? 0) > (before.lines ?? 0)) return 'score';
  if ((after.moves ?? 0) > (before.moves ?? 0)) return 'move';
  return null;
}
export const summarizeWorld = w => w ? {over: w.over, won: w.won, score: w.score, lines: w.lines, moves: w.moves, lives: life(w)} : null;
