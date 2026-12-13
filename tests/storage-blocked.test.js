import test from 'node:test';
import assert from 'node:assert/strict';
import {browserStorage, unavailableStorage} from '../src/save-data.js';
import {loadPetSave, savePetSave} from '../src/pet.js';
import {loadAcademy, saveAcademy} from '../src/academy-work.js';

// Some browsers throw as soon as a page reads window.localStorage.
function withBlockedStorage(run) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, get() { throw new Error('SecurityError'); }});
  try { return run(); } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor); else delete globalThis.localStorage;
  }
}

test('blocked local storage falls back to storage that saves nothing', () => withBlockedStorage(() => {
  const storage = browserStorage();
  assert.equal(storage, unavailableStorage);
  assert.equal(storage.getItem('anything'), null);
  assert.throws(() => storage.setItem('anything', '1'));
  assert.doesNotThrow(() => storage.removeItem('anything'));
}));

test('pages load fresh progress and report failed saves when storage is blocked', () => withBlockedStorage(() => {
  const pet = loadPetSave(1000);
  assert.equal(pet.pet.cares, 0);
  assert.equal(savePetSave(pet), false);
  assert.deepEqual(loadAcademy(), loadAcademy(unavailableStorage));
  assert.equal(saveAcademy(loadAcademy()), false);
}));

test('a working local storage is used as is', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = {getItem: () => null, setItem() {}, removeItem() {}};
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: store});
  try { assert.equal(browserStorage(), store); } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor); else delete globalThis.localStorage;
  }
});
