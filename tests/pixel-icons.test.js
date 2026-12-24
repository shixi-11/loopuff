import test from 'node:test';
import assert from 'node:assert/strict';
import {arrowIcons} from '../src/handheld-ui.js';
import {readFile, readdir} from 'node:fs/promises';
import {iconBitmaps} from '../src/icon-bitmaps.js';
import {pixelIcon, iconStyles, drawPixelIcon} from '../src/pixel-icons.js';

test('every icon is a full grid of eight or twelve dots', () => {
  for (const [name, rows] of Object.entries(iconBitmaps)) {
    assert.ok([8, 12].includes(rows.length), name);
    assert.ok(rows.every(row => row.length === rows.length && /^[.#*]+$/.test(row)), name);
    assert.ok(rows.some(row => /[#*]/.test(row)), name);
    assert.match(pixelIcon(name), new RegExp(`width="${rows.length * 2}"`));
  }
  assert.throws(() => pixelIcon('unknown'), RangeError);
});

test('canvas and style sheets use the same drawings', () => {
  let dots = 0;
  drawPixelIcon({fillRect: () => dots++}, 'done', 0, 0, 2);
  assert.equal(dots, iconBitmaps.done.join('').replaceAll('.', '').length);
  assert.match(iconStyles(['done']), /^:root\{--icon-done:url\("data:image\/svg/);
});

test('pages draw their arrows and marks instead of borrowing them from a font', async () => {
  const glyphs = /[\u2190-\u21ff\u2300-\u23ff\u25a0-\u27bf\u2b00-\u2bff\u{1f300}-\u{1faff}]/u;
  const strip = source => source.replace(/\/\*[^]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const file of await readdir(new URL('../src/', import.meta.url))) {
    if (!file.endsWith('.js') || file === 'handheld-ui.js') continue;
    assert.doesNotMatch(strip(await readFile(new URL('../src/' + file, import.meta.url), 'utf8')), glyphs, file);
  }
  for (const file of (await readdir(new URL('../public/', import.meta.url))).filter(name => /\.(css|html)$/.test(name))) {
    assert.doesNotMatch(await readFile(new URL('../public/' + file, import.meta.url), 'utf8'), glyphs, file);
  }
  for (const file of await readdir(new URL('../public/locales/', import.meta.url))) {
    const text = JSON.parse(await readFile(new URL('../public/locales/' + file, import.meta.url), 'utf8'));
    text.handheld.help = [];
    assert.doesNotMatch(JSON.stringify(text), glyphs, file);
  }
});

test('every arrow key named in the game help has a drawing', async () => {
  for (const file of await readdir(new URL('../public/locales/', import.meta.url))) {
    const text = JSON.parse(await readFile(new URL('../public/locales/' + file, import.meta.url), 'utf8'));
    for (const arrow of text.handheld.help.join('').match(/[\u2190-\u21ff]/gu) || []) assert.ok(pixelIcon(arrowIcons[arrow]), `${file} ${arrow}`);
  }
});
