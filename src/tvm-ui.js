// /guide/tvm/: what the TVM does with a program, one small run at a time.
import {tvmPrograms, tvmProgramIds, firstNumber, runForTvm} from './tvm.js';
import {sceneSize, loadScene, playScene} from './lamp-scene.js';
import {pixelIcon} from './pixel-icons.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fill = (text, values = {}) => String(text ?? '').replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? values[key] : match);
const prose = (text, values) => esc(fill(text, values)).replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>');
const checked = {pet: '200 / 200', site: '523 / 527'};

export function mountTvm(root, {text: t, common: c, errors, lesson, links = [], model = {}, reduced = {matches: false}}) {
  const drafts = model.drafts ??= {...tvmPrograms};
  let id = model.id ??= tvmProgramIds[0], told = null, began = null, settled = false, disposed = false, loaded = false, raf = 0, drawn = -1, said = '';
  const el = selector => root.querySelector(selector), copy = () => t.programs[id];
  const images = loadScene(() => { loaded = true; drawn = -1; frame(performance.now()); });

  // One sentence for how it ended, and one more when letters or waits are left over.
  const after = () => told.outcome !== 'received' ? [] : [...(told.left ? [prose(t.ends.left, {value: told.left})] : []), ...(told.waiting ? [prose(t.ends.still)] : [])];
  const ending = () => told.outcome !== 'error' ? prose(t.ends[told.outcome], {value: told.value}) + after().map(line => (/[。]$/.test(line) ? '' : ' ') + line).join('')
    : told.code === 'name' ? prose(t.ends.missing, {line: told.line, name: told.name})
    : told.code === 'syntax' ? `${esc(errors.syntax)} ${told.position + 1}` : esc(errors[told.code] || errors.limit);
  function mark(line, wrong = false) {
    const editor = el('.message-editor'); editor.style.setProperty('--line', line); editor.toggleAttribute('data-marked', line >= 0); editor.toggleAttribute('data-wrong', wrong);
  }
  function showOutput(values) { const output = el('[data-tvm-output]'), text = values.slice(-3).join('  '); output.hidden = !values.length; if (output.lastElementChild.textContent !== text) output.lastElementChild.textContent = text; }
  function say(html) { if (html !== said) { said = html; el('[data-tvm-caption]').innerHTML = html; } }
  function finish() {
    settled = true;
    const failed = told.outcome === 'error';
    mark(failed ? told.line - 1 : -1, failed); if (failed) reveal(told.line - 1);
    say(ending());
    el('[data-tvm-try]').hidden = told.source !== tvmPrograms[id];
    el('[data-tvm=replay]').hidden = reduced.matches || !told.beats.length;
    const seen = {home: 'error', taken: 'received', waiting: 'unread', nothing: 'nothing'}[told.scene?.last.state] || 'nothing';
    el('canvas').setAttribute('aria-label', fill(t.scene[seen], {value: told.scene?.last.value ?? ''}));
  }
  function frame(now) {
    if (disposed) return;
    // Without its pictures the page still says how the run ended.
    if (!loaded) { if (told && !settled) { showOutput(told.printed); finish(); } return; }
    const at = began === null ? null : reduced.matches ? Infinity : now - began;
    const moment = playScene(el('canvas').getContext('2d'), images, told, at, now, [firstNumber(drafts[id])], reduced.matches);
    showOutput(moment.shown);
    if (!told || settled) return;
    if (moment.done) { finish(); return; }
    mark(moment.beat ? told.source.slice(0, moment.beat.start).split('\n').length - 1 : -1);
    if (moment.beat) say(prose(t.beats[moment.beat.kind], {value: moment.beat.value}));
  }
  // Pixel art moves in steps; twelve pictures a second is its natural pace.
  function tick(now) { if (disposed) return; raf = requestAnimationFrame(tick); const beat = Math.floor(now / 80); if (beat === drawn || document.hidden) return; drawn = beat; frame(now); }
  function start() { began = performance.now(); settled = false; el('[data-tvm=replay]').hidden = true; frame(began); }
  function rest() {
    told = null; began = null; settled = false; mark(-1);
    say(prose(drafts[id] === tvmPrograms[id] ? copy().predict : t.ready));
    el('[data-tvm-try]').hidden = true; el('[data-tvm=replay]').hidden = true;
    el('[data-tvm=reset]').hidden = drafts[id] === tvmPrograms[id];
    el('canvas').setAttribute('aria-label', fill(t.scene.idle, {value: firstNumber(drafts[id])})); frame(performance.now());
  }
  const rows = () => Math.max(5, Math.min(12, drafts[id].split('\n').length + 1));
  function show() {
    for (const button of root.querySelectorAll('[data-program]')) button.setAttribute('aria-pressed', String(button.dataset.program === id));
    el('.tvm-rule').textContent = copy().rule;
    el('[data-tvm-try]').innerHTML = prose(copy().try);
    const editor = el('#tvm-source'); editor.value = drafts[id]; editor.rows = rows();
    rest();
  }

  // The mark sits behind the text, so it moves with it.
  const slide = () => el('.message-editor').style.setProperty('--scroll', `${-el('#tvm-source').scrollTop}px`);
  function reveal(line) { const editor = el('#tvm-source'), height = (editor.scrollHeight - 32) / Math.max(editor.value.split('\n').length, editor.rows); if ((line + 2) * height > editor.clientHeight) editor.scrollTop = (line - 3) * height; slide(); }

  const flow = [['code', t.flow[0]], ['build', t.flow[1]], ['tvm', t.flow[2]]];
  root.innerHTML = `<section class="start-lesson message-lesson tvm-page"><header class="start-goal"><h1 id="learning-title" tabindex="-1">${esc(t.title)}</h1><p class="page-lead">${esc(t.lead)}</p>
<ol class="tvm-flow">${flow.map(([icon, label], index) => `<li><span>${pixelIcon(icon)}${esc(label)}</span>${index < 2 ? pixelIcon('next') : ''}</li>`).join('')}</ol></header>
<div class="tvm-picks">${tvmProgramIds.map(item => `<button type="button" class="pick" data-program="${item}" aria-pressed="false">${esc(t.programs[item].name)}</button>`).join('')}</div>
<div class="message-workbench"><section class="message-picture" aria-label="${esc(t.picture)}"><div class="message-stage"><canvas width="${sceneSize.width * sceneSize.scale}" height="${sceneSize.height * sceneSize.scale}" role="img"></canvas><p class="message-output" data-tvm-output hidden><span>${esc(c.output)}</span><output dir="ltr"></output></p></div>
<div class="message-words"><p class="message-caption" data-tvm-caption role="status" aria-live="polite" tabindex="-1"></p><p class="tvm-try" data-tvm-try hidden></p></div><div class="start-actions"><button type="button" class="start-quiet" data-tvm="replay" hidden>${pixelIcon('step')}${esc(c.replay)}</button></div></section>
<form class="start-panel" id="tvm-form"><h2 class="tvm-rule"></h2><label class="start-panel-title" for="tvm-source">${pixelIcon('code')}${esc(c.editor)}</label><div class="message-editor"><textarea id="tvm-source" maxlength="4096" dir="ltr" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div><div class="start-actions"><button class="btn btn-main" type="submit">${pixelIcon('run')}${esc(t.run)}</button><button class="start-quiet" type="button" data-tvm="reset" hidden>${pixelIcon('reset')}${esc(c.reset)}</button></div></form></div>
<section class="tvm-checked" aria-labelledby="tvm-checked"><h2 id="tvm-checked">${esc(t.checked.title)}</h2><p>${esc(t.checked.runner)}</p><dl>${['pet', 'site'].map(key => `<div><dt>${esc(t.checked[key])}</dt><dd><bdi dir="ltr">${checked[key]}</bdi></dd></div>`).join('')}</dl>
<div class="btn-row"><a class="btn btn-side" href="${esc(lesson.href)}">${esc(lesson.label)}${pixelIcon('next')}</a>${links.map(link => `<a class="btn btn-text" data-action="${esc(link.action)}" href="${esc(link.href)}">${esc(link.label)}</a>`).join('')}</div></section></section>`;
  show();
  if (!reduced.matches) raf = requestAnimationFrame(tick);

  const input = event => { if (event.target.id !== 'tvm-source') return; drafts[id] = event.target.value; event.target.rows = rows(); rest(); };
  const submit = event => {
    if (event.target.id !== 'tvm-form') return;
    event.preventDefault(); const source = drafts[id];
    told = {...runForTvm(source), source}; start();
    el('canvas').scrollIntoView({block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth'});
  };
  const click = event => {
    const program = event.target.closest('[data-program]')?.dataset.program, action = event.target.closest('[data-tvm]')?.dataset.tvm;
    if (program) { id = model.id = program; show(); }
    if (action === 'replay' && told) { start(); el('.message-caption').focus({preventScroll: true}); }
    if (action === 'reset') { drafts[id] = tvmPrograms[id]; show(); el('#tvm-source').focus({preventScroll: true}); }
  };
  root.addEventListener('scroll', slide, true); root.addEventListener('input', input); root.addEventListener('submit', submit); root.addEventListener('click', click);
  return {dispose() { disposed = true; cancelAnimationFrame(raf); root.removeEventListener('scroll', slide, true); root.removeEventListener('input', input); root.removeEventListener('submit', submit); root.removeEventListener('click', click); }};
}
