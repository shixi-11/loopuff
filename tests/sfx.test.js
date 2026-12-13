import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {gameCue, summarizeWorld, sfxNames, soundEnabled, setSoundEnabled, sfxKey} from '../src/sfx.js';
import {cartridges} from '../src/handheld.js';

test('every cue has a sound file and the folder records its licence', () => {
  for (const name of sfxNames) assert.ok(existsSync(new URL(`../public/assets/sfx/${name}.mp3`, import.meta.url)), name);
  assert.ok(existsSync(new URL('../public/assets/sfx/LICENSE.txt', import.meta.url)));
});

test('the sound switch is stored per browser and defaults to on', () => {
  const map = new Map(), store = {getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k)};
  assert.equal(soundEnabled(store), true);
  setSoundEnabled(false, store); assert.equal(map.get(sfxKey), 'off'); assert.equal(soundEnabled(store), false);
  setSoundEnabled(true, store); assert.equal(soundEnabled(store), true);
});

test('game cues follow what changed in the world', () => {
  const cue = (a, b) => gameCue(summarizeWorld(a), summarizeWorld(b));
  assert.equal(cue({score: 0}, {score: 10}), 'score');
  assert.equal(cue({lives: 3, score: 0}, {lives: 2, score: 0}), 'hurt');
  assert.equal(cue({player: {health: 3}}, {player: {health: 2}}), 'hurt');
  assert.equal(cue({over: false}, {over: true, won: true}), 'win');
  assert.equal(cue({over: false}, {over: true, won: false}), 'error');
  assert.equal(cue({moves: 1}, {moves: 2}), 'move');
  assert.equal(cue({score: 5}, {score: 5}), null);
  assert.equal(cue({over: true, score: 0}, {over: true, score: 0}), null);
});

test('every cartridge world can be summarized for cues', () => {
  for (const cart of cartridges) {
    const world = cart.create(7), summary = summarizeWorld(world);
    assert.equal(summary.over, world.over, cart.id);
    assert.equal(gameCue(summary, summarizeWorld(world)), null, cart.id);
  }
});

test('blocked storage never throws and keeps the switch for this visit', () => {
  const blocked = {getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); }, removeItem() { throw new Error('SecurityError'); }};
  assert.equal(soundEnabled(blocked), true);
  setSoundEnabled(false, blocked); assert.equal(soundEnabled(blocked), false);
  setSoundEnabled(true, blocked); assert.equal(soundEnabled(blocked), true);
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, get() { throw new Error('SecurityError'); }});
  try {
    assert.equal(soundEnabled(), true);
    assert.doesNotThrow(() => setSoundEnabled(false));
    assert.equal(soundEnabled(), false);
    setSoundEnabled(true); assert.equal(soundEnabled(), true);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor); else delete globalThis.localStorage;
  }
});
