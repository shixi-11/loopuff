import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {locales} from '../src/course.js';
import {mountRulePage, rulePages} from '../src/rule-page.js';

const catalog = id => JSON.parse(readFileSync(new URL(`../public/locales/${id}.json`, import.meta.url), 'utf8'));
const zh = catalog('zh');

/** A page with just enough of a document, a clock that is moved by hand and pictures that load at once. */
function open(page, {text = zh, model = {}, reduced = false, late = false} = {}) {
  const made = new Map(), images = [], drawn = [];
  let now = 0, tick = null;
  const ctx = new Proxy({}, {get: (_, key) => key === 'drawImage' ? (_image, ...given) => drawn.push(given) : () => {}, set: () => true});
  const node = selector => { if (!made.has(selector)) { const flags = {}; made.set(selector, {hidden: false, innerHTML: '', textContent: '', value: '', flags, lastElementChild: {textContent: ''}, style: {setProperty() {}}, toggleAttribute: (name, on) => { flags[name] = on; }, setAttribute() {}, getContext: () => ctx, scrollIntoView() {}, focus() {}, querySelector: () => node(selector + ' span')}); } return made.get(selector); };
  const heard = {}, root = {innerHTML: '', querySelector: node, querySelectorAll: () => [], addEventListener: (type, handler) => { heard[type] = handler; }, removeEventListener() {}};
  globalThis.Image = class { constructor() { this.width = 128; this.height = 104; images.push(this); } };
  globalThis.document ??= {}; globalThis.document.hidden = false;
  globalThis.requestAnimationFrame = handler => { tick = handler; return 1; }; globalThis.cancelAnimationFrame = () => {};
  Object.defineProperty(globalThis, 'performance', {value: {now: () => now}, configurable: true});
  const view = mountRulePage(root, {page, text: text[page], common: text.arcadeLearning, errors: text.ui, model, reduced: {matches: reduced}});
  const load = () => images.forEach(image => image.onload()); if (!late) load();
  const wait = ms => { for (const end = now + ms; now < end;) { now += 40; tick?.(now); } };
  const press = (kind, value) => heard.click({target: {closest: selector => selector === `[data-${kind}]` ? {dataset: {[kind]: value}} : null}});
  return {view, load, wait, drawn, node, model, press, run: () => heard.submit({target: {id: 'rule-form'}, preventDefault() {}}), type: value => heard.input({target: {id: 'rule-source', value}}),
    said: () => node('[data-rule-caption]').innerHTML, output: () => node('[data-rule-output]').hidden ? '' : node('[data-rule-output]').lastElementChild.textContent, tip: () => !node('[data-rule-try]').hidden, names: () => node('.rule-names').innerHTML};
}

test('every program of both pages plays to its end, whole or step by step, in every language', () => {
  for (const [locale] of locales) for (const page of Object.keys(rulePages)) for (const id of Object.keys(rulePages[page].programs)) for (const reduced of [false, true]) {
    const text = catalog(locale), it = open(page, {text, reduced}), where = `${locale} ${page} ${id} ${reduced}`;
    it.press('program', id); it.run(); it.wait(20000);
    assert.ok(it.tip(), where); const end = it.said(); assert.ok(end, where); assert.doesNotMatch(end, /undefined|\{\w+\}/, where);
    for (let count = 0; count < 40; count++) { it.press('rule', 'step'); assert.doesNotMatch(it.said(), /undefined|\{\w+\}/, where); it.wait(4000); if (it.said() === end) break; }
    assert.equal(it.said(), end, where);
    assert.ok(it.drawn.flat().every(value => !Number.isNaN(value)), where);
    it.view.dispose();
  }
});

test('a step holds on what it did, and what is printed comes with the line that prints it', () => {
  const it = open('agent'); it.press('rule', 'step'); it.wait(9000);
  assert.equal(it.said(), '车票员寄出一封信：80。');
  it.press('rule', 'step'); it.press('rule', 'step'); it.wait(9000); assert.equal(it.said(), '小环收到 80 和 120。');
  it.press('rule', 'step'); it.wait(9000); assert.equal(it.said(), '小环算出 200。'); assert.equal(it.output(), '');
  it.press('rule', 'step'); it.wait(200); it.press('rule', 'step'); assert.equal(it.said(), '最后小环说：200。'); assert.equal(it.output(), '200');
});

test('the tip stays while its change is typed, and whoever joins has a name', () => {
  const it = open('agent'); it.press('program', 'wait'); assert.equal(it.tip(), false); it.run(); it.wait(9000);
  assert.doesNotMatch(it.names(), /住宿员/);
  it.type(`${rulePages.agent.programs.wait}\nroom ! 120`); assert.ok(it.tip()); assert.match(it.names(), /住宿员/);
  it.run(); it.wait(9000); assert.equal(it.said(), '最后小环说：200。');
  it.press('program', 'limit'); it.type(`${rulePages.agent.programs.limit}\n?(y <- ask) y.log()`); it.run(); it.wait(12000); assert.match(it.said(), /另一个帮手没有等到信/);
});

test('letters left over are told, also without a picture', () => {
  const it = open('agent'), end = source => { it.type(source); it.run(); it.wait(20000); return it.said(); };
  assert.match(end(`${rulePages.agent.programs.once}\njob ! 8\njob ! 9`), /信箱里还有 9，还没人收走/);
  assert.equal(end('let a, b, c\na ! 1\nb ! 2\nc ! 3'), '1, 2, 3 还在信箱里，没有人收。');
  assert.equal(end('80.log()'), '这段没有画面，结果是 80。');
});

test('only what ran counts, and only changed programs are kept', () => {
  const it = open('agent'); it.type(''); it.run(); it.wait(500); assert.deepEqual(it.model.ran, []);
  it.type('let ('); it.run(); it.wait(500); assert.deepEqual(it.model.ran, []); assert.deepEqual(it.model.drafts, {share: 'let ('});
  it.type(rulePages.agent.programs.share); assert.deepEqual(it.model.drafts, {}); it.run(); assert.deepEqual(it.model.ran, ['share']);
});

test('a run asked for before the pictures have come begins with them', () => {
  const it = open('tvm', {late: true}); it.run(); it.wait(5000); const before = it.said(); it.load(); it.wait(200); assert.notEqual(it.said(), before); it.wait(20000); assert.match(it.said(), /还在信箱里/);
});

test('a level counts once the street is lit as asked, and then leads on', () => {
  const it = open('lamps'); it.run(); it.wait(20000);
  assert.deepEqual(it.model.ran, []); assert.ok(it.tip()); assert.ok(it.node('[data-rule=forward]').hidden); assert.equal(it.said(), '还有 3 盏没亮。');
  it.type('for lamp in [1, 2, 3, 4, 5, 6] {\n  lamp.log()\n}'); it.run(); it.wait(20000);
  assert.deepEqual(it.model.ran, ['list']); assert.ok(!it.tip()); assert.equal(it.node('[data-rule=forward]').hidden, false);
  it.press('rule', 'forward'); assert.equal(it.model.id, 'count'); assert.ok(it.node('[data-rule=forward]').hidden);
});

test('a helper that asks for less than nothing gets nothing', () => {
  const it = open('agent'); it.press('program', 'limit'); it.type(rulePages.agent.programs.limit.replace('80', '-80')); it.run(); it.wait(20000); assert.equal(it.said(), '最后小环说：500。');
});
