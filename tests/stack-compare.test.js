import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runStackBoard, stackBoardSource, stackComparison, stackWeb2Files} from '../src/stack-compare.js';

const locales = ['zh', 'zh-Hant', 'en', 'de', 'es', 'fr', 'vi', 'ru', 'uk', 'ar', 'ja', 'ko'];
const catalog = lang => JSON.parse(readFileSync(new URL(`../public/locales/${lang}.json`, import.meta.url), 'utf8'));

// Official TVM (tolang-lsp tolang/run @ alux 92ab1f45, 2026-12-11) printed 120
// and, with 60 submitted, 90. The page interpreter must agree with it.
test('the shared high-score program keeps the larger score, as on the official TVM', () => {
  assert.deepEqual(runStackBoard(stackBoardSource), {ok: true, logs: ['120']});
  assert.deepEqual(runStackBoard(stackBoardSource.replace('submit ! 120', 'submit ! 60')), {ok: true, logs: ['90']});
  assert.equal(runStackBoard(stackBoardSource.replace('top <- best', 'top <- bets')).ok, false);
  assert.equal(runStackBoard('{ ?(x <- nowhere) { x.log() } }').ok, false);
});

test('the comparison block renders in every locale with matching structure', () => {
  const shape = value => Array.isArray(value) ? value.map(shape) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, shape(value[key])])) : typeof value;
  const reference = catalog('zh').guideStudio.stack;
  for (const lang of locales) {
    const text = catalog(lang).guideStudio.stack;
    assert.deepEqual(shape(text), shape(reference), lang);
    assert.equal(text.web2Files.length, stackWeb2Files.length, lang);
    for (const kept of ['Tolang', 'ALUX']) assert.ok(text.tolangTitle.includes(kept), `${lang}: ${kept}`);
    assert.ok(text.tolangBuild[0].includes('toc build'), lang);
    const html = stackComparison(text);
    assert.ok(html.includes('board.to') && html.includes('schema.sql'), lang);
    assert.ok(!html.includes('undefined'), lang);
  }
});
