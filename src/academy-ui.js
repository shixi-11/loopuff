// Workshop, arena and learning-route pages. Pure page wiring: rules, grading
// and simulations live in academy.js and arena.js.
import {academyGames, academyTracks, academyTrack, academyStep, assembleRules, checkRule, runRule, commandTable, cartridgeOf} from './academy.js';
import {arenaRivals, arenaRivalIds, arenaSeeds, checkStrategy, createStrategyRun, strategyGoals, strategyTick, measure} from './arena.js';
import {loadAcademy, updateAcademy, passedCount} from './academy-work.js';
import {mountAcademyDevice} from './academy-device.js';
import {cartridges, handheldInput, newHandheld} from './handheld.js';
import {cartridgeArt} from './cartridge-art.js';
import {arcadeGameIds} from './arcade-protocol.js';
import {learningLanes, learningSyntax} from './learning-map.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fill = (template, values) => String(template ?? '').replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? values[key] : match);
const gameIndex = id => cartridges.findIndex(cart => cart.id === id);
const controllerArt = '<svg viewBox="0 0 160 100" shape-rendering="crispEdges" aria-hidden="true"><rect x="22" y="30" width="18" height="54" fill="#2f4c4f"/><rect x="4" y="48" width="54" height="18" fill="#2f4c4f"/><rect x="24" y="50" width="14" height="14" fill="#1b3336"/><rect x="100" y="56" width="22" height="22" fill="#a48a60"/><rect x="128" y="38" width="22" height="22" fill="#a48a60"/><rect x="104" y="60" width="14" height="14" fill="#cfad70"/><rect x="132" y="42" width="14" height="14" fill="#cfad70"/><rect x="70" y="14" width="22" height="8" fill="#6f9999"/><rect x="74" y="26" width="14" height="4" fill="#cfad70"/><rect x="66" y="34" width="30" height="4" fill="#4c6d68"/></svg>';
const px = cells => '<svg viewBox="0 0 160 100" shape-rendering="crispEdges" aria-hidden="true">' + cells.map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`).join('') + '</svg>';
const ownArt = {
  snake: px([[36, 62, 12, 12, '#8dbda9'], [48, 62, 12, 12, '#8dbda9'], [60, 62, 12, 12, '#8dbda9'], [60, 50, 12, 12, '#8dbda9'], [60, 38, 12, 12, '#8dbda9'], [72, 38, 12, 12, '#8dbda9'], [84, 38, 12, 12, '#a9d4bf'], [88, 41, 3, 3, '#14262c'], [112, 38, 10, 10, '#d6b874']]),
  breakout: px([[34, 18, 22, 8, '#a69bca'], [58, 18, 22, 8, '#8dbda9'], [82, 18, 22, 8, '#d6b874'], [106, 18, 22, 8, '#a69bca'], [46, 28, 22, 8, '#d6b874'], [70, 28, 22, 8, '#a69bca'], [94, 28, 22, 8, '#8dbda9'], [86, 56, 8, 8, '#e8e1cf'], [58, 82, 44, 7, '#b8d5e1']]),
  sokoban: px([[30, 22, 100, 10, '#4c6d68'], [30, 22, 10, 64, '#4c6d68'], [120, 22, 10, 64, '#4c6d68'], [30, 76, 100, 10, '#4c6d68'], [56, 46, 22, 22, '#c7ac70'], [60, 50, 14, 14, '#a48a60'], [98, 52, 12, 12, '#8dbda9'], [101, 55, 6, 6, '#0c1c22'], [86, 40, 8, 8, '#e2c48a'], [84, 48, 12, 12, '#b8d5e1']])
};
const art = id => id === 'controller' ? controllerArt : ownArt[id] || cartridgeArt(id);

function context(text, handheld) {
  const title = id => id === 'controller' ? text.tracks.controller.title : handheld.games[gameIndex(id)];
  const stepText = (track, step) => text.steps[`${track}.${step}`] || {};
  return {title, stepText};
}

/** Learner sources the machine runs with: the draft of the open step, passed sources elsewhere, the cartridge's own rules otherwise. */
export function liveSources(work, trackId, openStepId, openDraft) {
  const sources = {};
  for (const step of academyTrack(trackId).steps) {
    if (step.kind !== 'rule') continue;
    if (step.id === openStepId) sources[step.id] = openDraft;
    else if (typeof work.passed[`${trackId}.${step.id}`] === 'string') sources[step.id] = work.passed[`${trackId}.${step.id}`];
  }
  return sources;
}

export function errorMessage(error, text, uiErrors) {
  if (!error) return '';
  if (error.code === 'count') return fill(text.errors.count, {actual: error.logs?.length ?? 0, expected: error.expected});
  if (error.code === 'notNumber') return text.errors.notNumber;
  if (error.code === 'command') return fill(text.errors.command, {command: error.command ?? '?'});
  if (error.code === 'waiting') return text.errors.waiting;
  if (error.code === 'name') return uiErrors.nameError;
  if (error.code === 'syntax' || !uiErrors[error.code]) return `${uiErrors.syntax} ${(error.position ?? 0) + 1}.`;
  return uiErrors[error.code];
}

function hero(text, active, urls) {
  return `<header class="academy-hero"><span class="eyebrow">${esc(text.eyebrow)}</span><h1 id="learning-title">${esc(active === 'arena' ? text.arena.title : text.title)}</h1><p>${esc(active === 'arena' ? text.arena.intro : text.intro)}</p><nav class="academy-switch" aria-label="${esc(text.eyebrow)}"><a href="${esc(urls.build)}" data-academy-link${active === 'build' ? ' aria-current="page"' : ''}>${esc(text.navBuild)}</a><a href="${esc(urls.arena)}" data-academy-link${active === 'arena' ? ' aria-current="page"' : ''}>${esc(text.navArena)}</a></nav></header>`;
}

/** /guide/build/ with optional ?game=&step= */
const saveNote = (root, text, ok) => { const note = root.querySelector('[data-save-note]'); if (note) { note.hidden = ok; note.textContent = ok ? '' : text.ui.saveFailed; } };

export function mountWorkshop(root, {text, handheld, uiErrors, urls, onNavigate, onPassed = () => {}}) {
  const {title, stepText} = context(text, handheld);
  let work = loadAcademy(), device = null, disposed = false, timer = 0;
  const persist = change => updateAcademy(change).then(ok => { if (!disposed) saveNote(root, text, ok); });
  const href = (game, step) => { const url = new URL(urls.build, location.href); if (game) url.searchParams.set('game', game); if (step) url.searchParams.set('step', step); return url.pathname + url.search; };
  function navigate(target) { onNavigate(target); render(); }
  function render() {
    device?.dispose(); device = null; clearTimeout(timer);
    const query = new URL(location.href).searchParams, track = academyTrack(query.get('game'));
    if (!track) return renderIndex();
    const first = track.steps.find(step => typeof work.passed[`${track.id}.${step.id}`] !== 'string') || track.steps[0];
    renderStep(track, academyStep(track.id, query.get('step')) || first);
  }
  function renderIndex() {
    root.innerHTML = `<section class="academy">${hero(text, 'build', urls)}<ol class="academy-tracks">${academyTracks.map((track, index) => {
      const done = passedCount(work, track.id, track.steps), total = track.steps.length;
      return `<li><a class="academy-track" href="${esc(href(track.id))}" data-academy-link data-complete="${done === total}"><span class="academy-track-art">${art(track.id)}</span><span class="academy-track-body"><span class="academy-track-index" dir="ltr">${String(index + 1).padStart(2, '0')}</span><strong>${esc(title(track.id))}</strong><span class="academy-track-summary">${esc(text.tracks[track.id].summary)}</span><span class="academy-pips" aria-hidden="true">${track.steps.map(step => `<i data-done="${typeof work.passed[`${track.id}.${step.id}`] === 'string'}"></i>`).join('')}</span><span class="academy-track-foot"><span>${esc(fill(text.ui.progress, {done, total}))}</span><span class="academy-track-cta">${esc(done === total ? text.ui.review : done ? text.ui.continue : text.ui.start)} <span class="academy-arrow" aria-hidden="true">→</span></span></span></span></a></li>`;
    }).join('')}</ol></section>`;
  }
  function renderStep(track, step) {
    const id = `${track.id}.${step.id}`, copy = stepText(track.id, step.id), index = track.steps.indexOf(step);
    const game = track.game || track.id, cart = cartridgeOf(game), strategy = step.kind === 'strategy';
    let draft = work.drafts[id] ?? step.starter, report = null, failures = 0, recording = false, recorded = [];
    const goal = strategy ? strategyGoals[game] : null;
    const task = strategy ? fill(copy.task, {seconds: goal.seconds, n: goal.atLeast}) : copy.task;
    const reference = strategy ? arenaRivals[game].coach : step.reference;
    const vars = strategy ? [] : step.inputs || [];
    const sample = strategy ? (() => { const session = newHandheld(1); session.selected = gameIndex(game); session.world = cart.create(1); session.status = 'running'; session.automatic = true; return handheldInput(session); })() : null;
    const varList = strategy
      ? `<p class="academy-note">${esc(handheld.inputNotes[gameIndex(game)])}</p><pre class="academy-sample" dir="ltr">${esc(Object.entries(sample).map(([key, value]) => `${key} = ${value}`).join('\n'))}</pre>`
      : vars.length ? `<dl class="academy-vars">${vars.map(name => `<div><dt><code dir="ltr">${esc(name)}</code></dt><dd>${esc(copy.vars?.[name] || '')}</dd></div>`).join('')}</dl>` : '';
    const outputs = step.outputs ? `<h2>${esc(text.ui.outputs)}</h2><ol class="academy-outputs">${step.outputs.map(name => `<li><code dir="ltr">${esc(name)}</code></li>`).join('')}</ol>` : '';
    const commands = track.id === 'controller' ? `<section class="academy-commands"><h2>${esc(text.ui.commandTable)}</h2><p>${esc(text.ui.commandNote)}</p><table dir="ltr"><tbody>${commandTable.map(([name, value]) => `<tr><td><code>${esc(name)}()</code></td><td><b>${value}</b></td><td><code>${value}.log()</code></td></tr>`).join('')}</tbody></table></section>` : '';
    const concepts = (strategy ? ['strategy'] : step.concepts || []).map(concept => `<span class="academy-chip">${esc(text.concepts[concept] || concept)}</span>`).join('');
    const stepper = track.steps.map((item, at) => { const state = typeof work.passed[`${track.id}.${item.id}`] === 'string' ? 'done' : ''; return `<li><a href="${esc(href(track.id, item.id))}" data-academy-link data-state="${state}"${item === step ? ' aria-current="step"' : ''}><span dir="ltr">${at + 1}</span><span>${esc(stepText(track.id, item.id).title)}</span></a></li>`; }).join('');
    const prev = track.steps[index - 1], next = track.steps[index + 1];
    root.innerHTML = `<section class="academy academy-lesson">
<nav class="page-trail" aria-label="${esc(text.title)}"><a href="${esc(urls.build)}" data-academy-link>${esc(text.title)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(title(track.id))}</span></nav>
<header class="academy-lesson-head"><div><span class="eyebrow">${esc(title(track.id))} · ${esc(fill(text.ui.step, {n: index + 1}))}</span><h1 id="learning-title">${esc(copy.title)}</h1><div class="academy-chips">${concepts}</div></div><ol class="academy-stepper">${stepper}</ol></header>
<div class="academy-grid">
<article class="academy-brief"><section><h2>${esc(text.ui.story)}</h2><p>${esc(copy.story)}</p></section><section class="academy-task"><h2>${esc(text.ui.task)}</h2><p>${esc(task)}</p></section>${strategy ? `<section><h2>${esc(text.ui.observations)}</h2>${varList}</section>` : vars.length || outputs ? `<section>${vars.length ? `<h2>${esc(text.ui.vars)}</h2>${varList}` : ''}${outputs}</section>` : ''}${commands}<details class="academy-hint"><summary>${esc(text.ui.hint)}</summary><p>${esc(copy.hint)}</p></details><details class="academy-reference" data-reference hidden><summary>${esc(text.ui.showReference)}</summary><pre dir="ltr">${esc(reference)}</pre><p>${esc(text.ui.referenceNote)}</p></details></article>
<section class="academy-work"><label class="editor-label" for="academy-editor">${esc(text.ui.editor)}</label><textarea id="academy-editor" class="academy-editor" rows="${Math.min(16, Math.max(7, draft.split('\n').length + 2))}" dir="ltr" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="4096">${esc(draft)}</textarea><div class="academy-actions"><button type="button" class="primary" data-run="check">${esc(text.ui.check)} <span aria-hidden="true">▶</span></button><button type="button" class="text-button" data-run="reset">${esc(text.ui.reset)}</button>${strategy ? `<button type="button" class="text-button" data-run="watch">${esc(text.ui.watch)}</button>` : ''}</div>
${track.id === 'controller' && step.kind === 'signal' ? `<section class="academy-recorder"><div class="academy-recorder-head"><label><input type="checkbox" data-record> ${esc(text.ui.record)}</label><span data-record-note></span></div><pre dir="ltr" data-recorded aria-label="${esc(text.ui.recorded)}"></pre><div class="academy-actions"><button type="button" class="text-button" data-run="replay">${esc(text.ui.replay)}</button><button type="button" class="text-button" data-run="use-recording">${esc(text.ui.useRecording)}</button><button type="button" class="text-button" data-run="clear-recording">${esc(text.ui.clear)}</button></div></section>` : ''}
<div class="academy-result" data-result role="status" aria-live="polite"></div><p class="academy-save-note" data-save-note role="alert" hidden></p></section>
<aside class="academy-machine"><div data-device></div><p class="academy-device-error" data-device-error role="alert" hidden></p>${strategy || step.kind === 'signal' ? '' : `<section class="academy-rules"><h2>${esc(text.ui.live)}</h2><ul data-rules></ul><p>${esc(step.kind === 'wire' ? copy.after : text.ui.liveNote)}</p></section>`}</aside>
</div>
<nav class="academy-pager">${prev ? `<a href="${esc(href(track.id, prev.id))}" data-academy-link><span class="academy-arrow" aria-hidden="true">←</span> ${esc(text.ui.prev)}</a>` : `<a href="${esc(urls.build)}" data-academy-link><span class="academy-arrow" aria-hidden="true">←</span> ${esc(text.ui.allGames)}</a>`}<span></span>${next ? `<a class="academy-next" href="${esc(href(track.id, next.id))}" data-academy-link>${esc(text.ui.next)} <span class="academy-arrow" aria-hidden="true">→</span></a>` : `<a class="academy-next" href="${esc(urls.arena)}" data-academy-link>${esc(text.ui.toArena)} <span class="academy-arrow" aria-hidden="true">→</span></a>`}</nav>
<p class="academy-finish" data-finish hidden>${esc(text.ui.trackDone)}</p>
</section>`;
    const editor = root.querySelector('#academy-editor'), result = root.querySelector('[data-result]'), deviceError = root.querySelector('[data-device-error]');
    let rules = assembleRules(game, liveSources(work, game, step.id, draft));
    const wiring = step.kind === 'wire' ? key => runRule({...step, outputs: null}, draft, [key]) : null;
    device = mountAcademyDevice(root.querySelector('[data-device]'), {game, text: text.device, gameName: title(game), getRules: () => rules, wiring,
      onRecord: commands => { if (!recording) return; recorded.push(...commands); showRecording(); },
      onError: error => { deviceError.hidden = false; deviceError.textContent = (error.rule ? fill(text.ui.ruleBroke, {rule: error.rule, values: (academyStep(game, error.rule)?.inputs || []).map((name, at) => `${name}=${error.values?.[at]}`).join(', ')}) + ' ' : '') + errorMessage(error, text, uiErrors) + ' ' + text.ui.resume; },
      onEnd: () => {}});
    function showRules() {
      const list = root.querySelector('[data-rules]'); if (!list) return;
      list.innerHTML = academyTrack(game).steps.filter(item => item.kind === 'rule').map(item => {
        const state = track.id === game && item.id === step.id ? 'draft' : typeof work.passed[`${game}.${item.id}`] === 'string' ? 'mine' : 'original';
        return `<li data-state="${state}"><code dir="ltr">${esc(item.id)}</code><span>${esc(stepText(game, item.id).title)}</span><em>${esc(text.ui[state])}</em></li>`;
      }).join('') + (step.kind === 'wire' ? `<li data-state="draft"><code dir="ltr">wire</code><span>${esc(copy.title)}</span><em>${esc(text.ui.draft)}</em></li>` : '');
    }
    function showRecording() {
      root.querySelector('[data-recorded]').textContent = recorded.map(command => `${command}.log();`).join('\n');
      root.querySelector('[data-record-note]').textContent = recording ? text.ui.recording : '';
    }
    function showReport() {
      const reference = root.querySelector('[data-reference]');
      reference.hidden = !(typeof work.passed[id] === 'string' || failures >= 2);
      if (!report) { result.innerHTML = `<p class="academy-muted">${esc(text.ui.unchecked)}</p>`; return; }
      if (report.stale) { result.innerHTML = `<p class="academy-muted">${esc(text.ui.stale)}</p>`; return; }
      if (strategy) {
        const metric = text.ui.metrics[goal.metric];
        result.innerHTML = `<p class="academy-verdict" data-ok="${report.ok}">${esc(report.ok ? fill(text.ui.seedsAllPassed, {total: report.runs.length}) : report.error ? errorMessage(report.error, text, uiErrors) : fill(text.ui.seedsPassed, {passed: report.runs.filter(run => run.passed).length, total: arenaSeeds.length}))}</p><p class="academy-goal"><span>${esc(text.ui.goal)}</span> ${esc(fill(text.ui.goalText, {metric, n: goal.atLeast, seconds: goal.seconds}))}</p><ul class="academy-seeds">${report.runs.map((run, at) => `<li data-ok="${run.passed}"><span>${esc(fill(text.ui.seed, {n: at + 1}))}</span><b dir="ltr">${esc(metric)} ${run[goal.metric]}</b><em>${esc(run.passed ? text.ui.reached : text.ui.missed)}</em></li>`).join('')}</ul>`;
        return;
      }
      const cases = [...report.cases].sort((a, b) => Number(a.passed) - Number(b.passed));
      const names = step.inputs || [];
      result.innerHTML = `<p class="academy-verdict" data-ok="${report.ok}">${esc(report.ok ? fill(text.ui.allPassed, {total: report.total}) : fill(text.ui.somePassed, {passed: report.passed, total: report.total}))}</p>${report.error ? `<p class="academy-error">${esc(errorMessage(report.error, text, uiErrors))}</p>` : ''}<div class="academy-cases"><table><thead><tr><th scope="col">${esc(text.ui.input)}</th><th scope="col">${esc(text.ui.yours)}</th><th scope="col">${esc(text.ui.machine)}</th><th scope="col"><span class="sr-only">${esc(text.ui.pass)}</span></th></tr></thead><tbody>${cases.map(item => `<tr data-ok="${item.passed}"><td dir="ltr"><code>${names.length ? names.map((name, at) => `<span>${esc(name)}=${esc(item.values[at])}</span>`).join('') : '—'}</code></td><td dir="ltr"><code>${esc(item.actual?.length ? item.actual.join(' ') : item.error ? '!' : text.ui.noOutput)}</code></td><td dir="ltr"><code>${esc(item.expected.join(' '))}</code></td><td><span aria-hidden="true">${item.passed ? '✓' : '✗'}</span><span class="sr-only">${esc(item.passed ? text.ui.pass : text.ui.fail)}</span></td></tr>`).join('')}</tbody></table></div>`;
    }
    function edited() {
      draft = editor.value; work.drafts[id] = draft; const saved = draft; persist(stored => { stored.drafts[id] = saved; });
      if (report) report = {stale: true};
      clearTimeout(timer);
      timer = setTimeout(() => { if (disposed) return; rules = assembleRules(game, liveSources(work, game, step.id, draft)); deviceError.hidden = true; device?.restart(); }, 400);
      showReport();
    }
    function check() {
      draft = editor.value;
      report = strategy ? checkStrategy(game, draft) : checkRule(track.id, step.id, draft);
      if (report.ok) { work.passed[id] = draft; onPassed(id); } else failures++;
      const saved = draft, passed = report.ok; persist(stored => { stored.drafts[id] = saved; if (passed) stored.passed[id] = saved; }); showReport(); showRules(); refreshStepper();
      root.querySelector('[data-finish]').hidden = !track.steps.every(item => typeof work.passed[`${track.id}.${item.id}`] === 'string');
    }
    function refreshStepper() {
      for (const link of root.querySelectorAll('.academy-stepper a')) {
        const stepId = new URL(link.href).searchParams.get('step');
        link.dataset.state = typeof work.passed[`${track.id}.${stepId}`] === 'string' ? 'done' : '';
      }
    }
    editor.addEventListener('input', edited);
    editor.addEventListener('keydown', event => {
      if (event.key === 'Tab' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); editor.setRangeText('  ', editor.selectionStart, editor.selectionEnd, 'end'); edited(); }
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); check(); }
    });
    root.querySelector('.academy-work').addEventListener('click', event => {
      const action = event.target.closest('[data-run]')?.dataset.run; if (!action) return;
      if (action === 'check') check();
      if (action === 'reset') { editor.value = step.starter; edited(); }
      if (action === 'watch') { deviceError.hidden = true; device.watch(editor.value); }
      if (action === 'replay') { deviceError.hidden = true; device.replay(recorded); }
      if (action === 'clear-recording') { recorded = []; showRecording(); }
      if (action === 'use-recording' && recorded.length) { editor.value = recorded.map(command => `${command}.log()`).join(';\n'); edited(); }
    });
    root.querySelector('[data-record]')?.addEventListener('change', event => { recording = event.target.checked; showRecording(); });
    if (step.kind === 'signal') root.querySelector('.academy-actions').insertAdjacentHTML('beforeend', `<button type="button" class="text-button" data-run="play-program">${esc(text.ui.watch)}</button>`);
    root.querySelector('.academy-work').addEventListener('click', event => {
      if (event.target.closest('[data-run]')?.dataset.run !== 'play-program') return;
      try { const report = checkRule(track.id, step.id, editor.value); const logs = report.cases[0].actual; if (report.error) throw report.error; deviceError.hidden = true; device.replay((logs || []).map(Number)); }
      catch (error) { deviceError.hidden = false; deviceError.textContent = errorMessage(error, text, uiErrors); }
    });
    root.querySelector('[data-finish]').hidden = !track.steps.every(item => typeof work.passed[`${track.id}.${item.id}`] === 'string');
    showRules(); showReport(); if (root.querySelector('[data-recorded]')) showRecording();
  }
  root.addEventListener('click', event => {
    const link = event.target.closest('a[data-academy-link]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); window.scrollTo(0, 0);
    if (new URL(link.href).pathname === new URL(urls.arena, location.href).pathname) { onNavigate(link.href, 'arena'); return; }
    navigate(link.href);
  });
  render();
  return {dispose() { disposed = true; clearTimeout(timer); device?.dispose(); }, refresh: render};
}

/** /guide/arena/ with optional ?game= */
export function mountArena(root, {text, handheld, uiErrors, urls, onNavigate, client = null, account = null, accountUrl = ''}) {
  const t = text.arena;
  let work = loadAcademy(), disposed = false, raf = 0;
  const persist = change => updateAcademy(change).then(ok => { if (!disposed) saveNote(root, text, ok); });
  let game = arcadeGameIds.includes(new URL(location.href).searchParams.get('game')) ? new URL(location.href).searchParams.get('game') : 'snake';
  let rival = 'rookie', battle = null, ladder = null, ladderBusy = false, ladderNote = null, duel = null, ladderSerial = 0, ladderView = 'current';
  const sourceFor = id => work.passed[`${id}.auto`] ?? work.drafts[`${id}.auto`] ?? academyStep(id, 'auto').starter;
  let source = sourceFor(game);
  function render() {
    cancelAnimationFrame(raf); battle = null;
    root.innerHTML = `<section class="academy academy-arena">${hero(text, 'arena', urls)}
<div class="arena-setup"><section><h2>${esc(t.game)}</h2><div class="arena-games" role="radiogroup" aria-label="${esc(t.game)}">${academyGames.map(({id}) => cartridgeOf(id)).map(cart => `<button type="button" role="radio" aria-checked="${cart.id === game}" data-game="${cart.id}"><span class="arena-game-art">${art(cart.id)}</span><span>${esc(handheld.games[gameIndex(cart.id)])}</span>${arenaRivalIds.every(id => work.arena[cart.id]?.[id]) ? `<em>${esc(t.beaten)}</em>` : ''}</button>`).join('')}</div></section>
<section><h2>${esc(t.rival)}</h2><div class="arena-rivals" role="radiogroup" aria-label="${esc(t.rival)}">${arenaRivalIds.map(id => `<button type="button" role="radio" aria-checked="${id === rival}" data-rival="${id}"><strong>${esc(t.rivals[id])}</strong><span>${esc(t.rivalNotes[id])}</span>${work.arena[game]?.[id] ? `<em>${esc(t.beaten)}</em>` : ''}</button>`).join('')}</div><details class="arena-rival-code" open><summary>${esc(t.rivalCode)}</summary><pre dir="ltr">${esc(arenaRivals[game][rival])}</pre></details></section>
<section class="arena-editor"><label class="editor-label" for="arena-editor">${esc(t.strategy)}</label>${typeof work.passed[`${game}.auto`] === 'string' ? `<p class="academy-muted">${esc(t.fromWorkshop)}</p>` : ''}<textarea id="arena-editor" class="academy-editor" rows="9" dir="ltr" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="4096">${esc(source)}</textarea><details open><summary>${esc(text.ui.observations)}</summary><p class="academy-note">${esc(handheld.inputNotes[gameIndex(game)])}</p></details><div class="academy-actions"><button type="button" class="primary" data-arena="fight">${esc(t.fight)} <span aria-hidden="true">▶</span></button><button type="button" class="text-button" data-arena="skip">${esc(t.skip)}</button><span class="academy-muted">${esc(fill(t.seconds, {seconds: strategyGoals[game].seconds}))}</span></div></section></div>
<section class="arena-stage" aria-live="polite"><div class="arena-screens"><figure><figcaption><span>${esc(t.you)}</span><b dir="ltr" data-score="mine">0</b></figcaption><canvas width="320" height="240" data-screen="mine"></canvas></figure><span class="arena-versus" aria-hidden="true">VS</span><figure><figcaption><span>${esc(t.rivals[rival])}</span><b dir="ltr" data-score="rival">0</b></figcaption><canvas width="320" height="240" data-screen="rival"></canvas></figure></div><ol class="arena-rounds" data-rounds>${arenaSeeds.map((seed, index) => `<li><span>${esc(fill(t.round, {n: index + 1}))}</span><b dir="ltr">—</b></li>`).join('')}</ol><p class="arena-verdict" data-verdict></p><p class="academy-save-note" data-save-note role="alert" hidden></p></section>${client ? '<section class="arena-ladder" data-ladder aria-live="polite"></section>' : ''}</section>`;
    for (const name of ['mine', 'rival']) { const ctx = root.querySelector(`[data-screen="${name}"]`).getContext('2d'); ctx.imageSmoothingEnabled = false; const cart = cartridgeOf(game); cart.draw(ctx, cart.create(arenaSeeds[0]), 320, 240); }
    renderLadder();
  }
  // Player ladder: the server judges every entry on the same openings; the
  // page only ever sees nicknames, scores and an opaque entry id.
  const ladderError = code => { const e = t.ladder.errors; return code === 'AUTH_REQUIRED' ? t.ladder.signIn : e[code] || (['REPLAY_BUSY', 'RATE_LIMITED', 'TOO_MANY_REQUESTS'].includes(code) ? e.REPLAY_BUSY : e.default); };
  function renderLadder() {
    const box = root.querySelector('[data-ladder]'); if (!box) return;
    const l = t.ladder, current = ladderView === 'current', shown = ladder?.game === game && ladder.week.current === current ? ladder : null;
    const signedIn = !!account?.user, mine = shown?.mine ?? null, rows = shown ? shown.ladder : null;
    const tabs = `<div class="arena-ladder-weeks" role="group" aria-label="${esc(l.title)}">${['current', 'previous'].map(view => `<button type="button" data-ladder-week="${view}" aria-pressed="${view === ladderView}">${esc(view === 'current' ? l.thisWeek : l.lastWeek)}</button>`).join('')}</div>`;
    const head = `<header><h2>${esc(l.title)}</h2><p>${esc(l.intro)}</p></header>${tabs}`;
    const left = shown && current ? shown.week.endsAt - Date.now() : 0;
    const when = left > 0 ? new Intl.RelativeTimeFormat(document.documentElement.lang || 'en', {numeric: 'auto'}).format(left >= 86400000 ? Math.ceil(left / 86400000) : Math.max(1, Math.ceil(left / 3600000)), left >= 86400000 ? 'day' : 'hour') : '';
    const status = !shown || (current && !when) ? '' : `<p class="academy-muted arena-ladder-week">${esc(current ? fill(l.resetIn, {when}) : l.lastWeekNote)}</p>`;
    const actions = !current ? '' : signedIn
      ? `<div class="arena-ladder-actions"><button type="button" class="primary" data-ladder-submit ${ladderBusy ? 'disabled' : ''}>${esc(l.submit)}</button><span class="academy-muted">${esc(mine ? fill(l.mine, {rank: mine.rank, score: mine.score}) : l.none)}</span></div>`
      : `<div class="arena-ladder-actions"><a class="text-button" href="${esc(accountUrl)}">${esc(l.signIn)}</a></div>`;
    const note = ladderNote ? `<p class="arena-ladder-note" data-tone="${ladderNote.tone}" role="status">${esc(ladderNote.text)}</p>` : '';
    const duelBox = duel && duel.game === game ? `<div class="arena-ladder-duel"><p data-result="${duel.outcome}">${esc(fill(l[duel.outcome === 'win' ? 'duelWin' : duel.outcome === 'loss' ? 'duelLoss' : 'duelDraw'], {name: duel.opponent, wins: duel.rounds.filter(r => r.result === 'win').length, losses: duel.rounds.filter(r => r.result !== 'win' && r.result !== 'draw').length}))}</p><ol class="arena-rounds">${duel.rounds.map((r, i) => `<li data-result="${r.result}"><span>${esc(fill(t.round, {n: i + 1}))}</span><b dir="ltr">${r.mine} : ${r.rival} · ${esc(t.results[r.result])}</b></li>`).join('')}</ol></div>` : '';
    const table = rows === null ? `<p class="academy-muted">${esc(l.loading)}</p>` : !rows.length ? `<p class="academy-muted">${esc(current ? l.empty : l.lastWeekEmpty)}</p>`
      : `<table class="arena-ladder-table"><thead><tr><th scope="col">${esc(l.rank)}</th><th scope="col">${esc(l.player)}</th><th scope="col">${esc(l.score)}</th><th scope="col">${esc(l.wins)}</th><th scope="col"><span class="sr-only">${esc(l.challenge)}</span></th></tr></thead><tbody>${rows.map(row => {
        const me = mine && row.id === mine.id;
        return `<tr${me ? ' data-me' : ''}><td dir="ltr">${row.rank}</td><td><bdi>${esc(row.nickname)}</bdi>${me ? ` <em>${esc(l.you)}</em>` : ''}</td><td dir="ltr">${row.score}</td><td dir="ltr">${row.wins}</td><td>${current && signedIn && !me ? `<button type="button" class="text-button" data-ladder-duel="${esc(row.id)}" ${ladderBusy ? 'disabled' : ''}>${esc(l.challenge)}</button>` : ''}</td></tr>`;
      }).join('')}</tbody></table>`;
    box.innerHTML = head + status + actions + (current ? note + duelBox : '') + table;
  }
  function loadLadder() {
    if (!client) return;
    const serial = ++ladderSerial, wanted = game, previous = ladderView === 'previous';
    ladder = null; renderLadder();
    client.getStrategyBoard(wanted, {previous}).then(board => { if (!disposed && serial === ladderSerial && wanted === game) { ladder = board; renderLadder(); } },
      caught => { if (!disposed && serial === ladderSerial && wanted === game && caught.code !== 'ABORTED') { ladder = {game: wanted, week: {current: !previous, endsAt: 0}, ladder: [], mine: null}; ladderNote = {tone: 'warn', text: ladderError(caught.code)}; renderLadder(); } });
  }
  function ladderAction(work) {
    if (ladderBusy) return;
    const wanted = game; ladderBusy = true; renderLadder();
    work().then(result => { if (disposed || wanted !== game) return; ladderView = 'current'; ladderBusy = false; ladderNote = result.note; if (result.board) ladder = result.board; duel = result.duel ?? duel; renderLadder(); },
      caught => { if (disposed || wanted !== game) return; ladderBusy = false; ladderNote = {tone: 'warn', text: ladderError(caught.code)}; renderLadder(); });
  }
  function submitLadder() {
    const code = root.querySelector('#arena-editor').value, l = t.ladder;
    ladderNote = {tone: 'info', text: l.submitting}; duel = null;
    ladderAction(() => client.submitStrategy(game, code).then(result => ({board: result.board,
      note: {tone: 'ok', text: fill(result.improved ? l.submitted : l.kept, {score: result.score, best: result.best, scores: result.scores.join(' + ')})}})));
  }
  function duelLadder(id) {
    const l = t.ladder, row = ladder?.ladder.find(item => item.id === id);
    if (!ladder?.mine) { ladderNote = {tone: 'warn', text: l.needEntry}; renderLadder(); return; }
    ladderNote = {tone: 'info', text: fill(l.dueling, {name: row?.nickname ?? ''})};
    ladderAction(() => client.duelStrategy(game, id).then(result => ({board: result.board, duel: result, note: null})));
  }
  function draw(run, name) { const ctx = root.querySelector(`[data-screen="${name}"]`)?.getContext('2d'); if (!ctx) return; run.cart.draw(ctx, run.session.world, 320, 240); root.querySelector(`[data-score="${name}"]`).textContent = run.session.world.score ?? 0; }
  function settle(round) {
    const a = measure(game, battle.mine.session.world), b = measure(game, battle.rival.session.world);
    const outcome = battle.mine.error ? 'error' : a.score > b.score ? 'win' : a.score < b.score ? 'loss' : 'draw';
    battle.results.push(outcome);
    const item = root.querySelectorAll('[data-rounds] li')[round];
    item.dataset.result = outcome; item.querySelector('b').textContent = `${a.score} : ${b.score} · ${t.results[outcome]}`;
  }
  function verdict() {
    const wins = battle.results.filter(item => item === 'win').length, losses = battle.results.filter(item => item === 'loss').length;
    const box = root.querySelector('[data-verdict]');
    if (battle.results.includes('error')) { box.dataset.result = 'error'; box.textContent = t.error; return; }
    box.dataset.result = wins >= 2 ? 'win' : wins > losses ? 'win' : wins === losses ? 'draw' : 'loss';
    box.textContent = wins > losses ? fill(t.victory, {wins}) : wins === losses ? t.even : fill(t.defeat, {wins, losses});
    if (wins > losses) { work.arena[game] = {...work.arena[game], [rival]: true}; const won = game, against = rival; persist(stored => { stored.arena[won] = {...stored.arena[won], [against]: true}; }); }
  }
  function start(instant) {
    source = root.querySelector('#arena-editor').value; work.drafts[`${game}.auto`] = source; const saved = source, key = `${game}.auto`; persist(stored => { stored.drafts[key] = saved; });
    cancelAnimationFrame(raf);
    const limit = Math.round(strategyGoals[game].seconds / strategyTick);
    battle = {round: 0, results: [], mine: null, rival: null};
    root.querySelector('[data-verdict]').textContent = t.running; delete root.querySelector('[data-verdict]').dataset.result;
    for (const item of root.querySelectorAll('[data-rounds] li')) { delete item.dataset.result; item.querySelector('b').textContent = '—'; }
    const open = () => { const seed = arenaSeeds[battle.round]; battle.mine = createStrategyRun(game, source, seed); battle.rival = createStrategyRun(game, arenaRivals[game][rival], seed); };
    const finished = () => battle.mine.ticks >= limit && battle.rival.ticks >= limit || (battle.mine.done && battle.rival.done) || !!battle.mine.error;
    const advance = ticks => { for (let i = 0; i < ticks; i++) { if (battle.mine.ticks < limit) battle.mine.step(); if (battle.rival.ticks < limit) battle.rival.step(); if (finished()) break; } };
    open();
    if (instant) {
      for (; battle.round < arenaSeeds.length; battle.round++) { if (battle.round) open(); while (!finished()) advance(500); draw(battle.mine, 'mine'); draw(battle.rival, 'rival'); settle(battle.round); if (battle.results.at(-1) === 'error') break; }
      verdict(); return;
    }
    let last = 0;
    const loop = now => {
      if (disposed || !battle) return;
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
      advance(Math.max(1, Math.round(dt / strategyTick * 4)));
      draw(battle.mine, 'mine'); draw(battle.rival, 'rival');
      if (finished()) { settle(battle.round); battle.round++; if (battle.round >= arenaSeeds.length || battle.results.at(-1) === 'error') { verdict(); return; } open(); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }
  function select() { const url = new URL(location.href); url.searchParams.set('game', game); history.replaceState(null, '', url); ladderNote = null; duel = null; ladderView = 'current'; render(); loadLadder(); }
  root.addEventListener('click', event => {
    const link = event.target.closest('a[data-academy-link]');
    if (link && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); cancelAnimationFrame(raf); onNavigate(link.href, new URL(link.href).pathname === new URL(urls.arena, location.href).pathname ? 'arena' : 'build'); return; }
    const pick = event.target.closest('[data-game]'); if (pick) { game = pick.dataset.game; source = sourceFor(game); select(); return; }
    const who = event.target.closest('[data-rival]'); if (who) { source = root.querySelector('#arena-editor').value; rival = who.dataset.rival; render(); root.querySelector('#arena-editor').value = source; return; }
    const action = event.target.closest('[data-arena]')?.dataset.arena;
    if (action) { start(action === 'skip'); return; }
    if (event.target.closest('[data-ladder-submit]')) { submitLadder(); return; }
    const tab = event.target.closest('[data-ladder-week]'); if (tab) { if (tab.dataset.ladderWeek !== ladderView && !ladderBusy) { ladderView = tab.dataset.ladderWeek; loadLadder(); } return; }
    const challenge = event.target.closest('[data-ladder-duel]'); if (challenge) duelLadder(challenge.dataset.ladderDuel);
  });
  render(); loadLadder();
  // The account resolves after mount; a new identity also changes `mine`.
  return {refresh() { if (!disposed) { ladderNote = null; duel = null; loadLadder(); } }, dispose() { disposed = true; cancelAnimationFrame(raf); }};
}

/** /guide/map/: the whole route, from the first line of code to messages. */
export function mountRoadmap(root, {text, handheld, mapText, arcadeText, startIds, startPassed, completed, urls, onNavigate, hub = null, embedded = false}) {
  const t = text.map, work = loadAcademy();
  const title = id => id === 'controller' ? text.tracks.controller.title : handheld.games[gameIndex(id)];
  const deepIds = learningLanes.flat();
  const buildTracks = academyTracks.filter(track => track.id !== 'controller');
  const stage = (id, done, total, nodes, href) => ({id, done, total, nodes, href});
  const stages = [
    stage('start', startPassed.length, startIds.length, startIds.map(id => ({label: arcadeText.steps[id]?.title || id, href: urls.start(id), done: startPassed.includes(id)})), urls.start()),
    stage('controller', passedCount(work, 'controller', academyTrack('controller').steps), academyTrack('controller').steps.length, academyTrack('controller').steps.map(step => ({label: text.steps[`controller.${step.id}`].title, href: urls.build('controller', step.id), done: typeof work.passed[`controller.${step.id}`] === 'string'})), urls.build('controller')),
    stage('build', buildTracks.reduce((sum, track) => sum + passedCount(work, track.id, track.steps.filter(step => step.kind === 'rule')), 0), buildTracks.reduce((sum, track) => sum + track.steps.filter(step => step.kind === 'rule').length, 0), buildTracks.map(track => ({label: title(track.id), href: urls.build(track.id), art: track.id, done: track.steps.filter(step => step.kind === 'rule').every(step => typeof work.passed[`${track.id}.${step.id}`] === 'string'), pips: track.steps.filter(step => step.kind === 'rule').map(step => typeof work.passed[`${track.id}.${step.id}`] === 'string')})), urls.build()),
    stage('arena', arcadeGameIds.filter(id => typeof work.passed[`${id}.auto`] === 'string').length + arcadeGameIds.filter(id => work.arena[id]?.coach).length, arcadeGameIds.length * 2, buildTracks.map(track => track.id).map(id => ({label: title(id), href: urls.build(id, 'auto'), art: id, done: !!work.arena[id]?.coach, pips: [typeof work.passed[`${id}.auto`] === 'string', !!work.arena[id]?.rookie, !!work.arena[id]?.coach]})), urls.arena()),
    stage('deep', deepIds.filter(id => completed.includes(id)).length, deepIds.length, [], urls.lesson(deepIds.find(id => !completed.includes(id)) || deepIds[0]))
  ];
  const nextIndex = stages.findIndex(item => item.done < item.total);
  const nodes = item => item.id === 'deep'
    ? `<div class="roadmap-lanes">${learningLanes.map((lane, index) => `<section><h3>${esc(mapText.lanes[index])}</h3><ul>${lane.map(id => `<li><a href="${esc(urls.lesson(id))}" data-done="${completed.includes(id)}"><code dir="ltr">${esc(learningSyntax[id])}</code><span>${esc(mapText.nodes[id])}</span></a></li>`).join('')}</ul></section>`).join('')}</div><p class="roadmap-aside"><a href="${esc(urls.compare)}">${esc(mapText.compare)} <span aria-hidden="true">↗</span></a></p>`
    : `<ul class="roadmap-nodes${item.nodes.some(node => node.art) ? ' roadmap-games' : ''}">${item.nodes.map(node => `<li><a href="${esc(node.href)}" data-done="${node.done}"${node.href.includes('/guide/build/') || node.href.includes('/guide/arena/') ? ' data-academy-link' : ''}>${node.art ? `<span class="roadmap-node-art">${art(node.art)}</span>` : `<span class="roadmap-check" aria-hidden="true"></span>`}<span>${esc(node.label)}</span>${node.pips ? `<span class="academy-pips" aria-hidden="true">${node.pips.map(done => `<i data-done="${done}"></i>`).join('')}</span>` : ''}</a></li>`).join('')}</ul>`;
  root.innerHTML = `<section class="roadmap${embedded ? ' roadmap-embedded' : ''}"${embedded ? ' aria-labelledby="hub-route-title"' : ''}>${embedded ? `<header class="hub-route-head"><h2 id="hub-route-title" class="hub-section-title">${esc(hub.route)}</h2><p>${esc(t.intro)}</p><a href="${esc(urls.map)}" data-action="open-map">${esc(t.title)} <span aria-hidden="true">↗</span></a></header>` : `<header class="academy-hero"><span class="eyebrow">${esc(text.eyebrow)}</span><h1 id="learning-title">${esc(t.title)}</h1><p>${esc(t.intro)}</p></header>`}<ol class="roadmap-line">${stages.map((item, index) => {
    const state = item.done >= item.total ? 'done' : index === nextIndex ? 'next' : 'open';
    const percent = Math.round(item.done / Math.max(1, item.total) * 100);
    return `<li class="roadmap-stage" data-state="${state}"><span class="roadmap-marker" aria-hidden="true"><b dir="ltr">${String(index + 1).padStart(2, '0')}</b></span><article class="roadmap-card"><header><div><span class="eyebrow">${esc(fill(t.stage, {n: index + 1}))}${state === 'next' ? ` · <em>${esc(t.next)}</em>` : state === 'done' ? ` · <em>${esc(t.done)}</em>` : ''}</span><${embedded ? 'h3' : 'h2'}>${esc(t.stages[item.id].title)}</${embedded ? 'h3' : 'h2'}></div><span class="roadmap-count" dir="ltr"><b>${item.done}</b> / ${item.total}</span></header><p>${esc(t.stages[item.id].summary)}</p>${hub ? `<p class="roadmap-can"><b>${esc(hub.can)}</b> ${esc(hub.outcomes[item.id])}</p>` : ''}<div class="roadmap-meter" role="presentation"><i style="width:${percent}%"></i></div>${embedded ? '' : nodes(item)}<a class="roadmap-enter" href="${esc(item.href)}"${item.href.includes('/guide/build/') || item.href.includes('/guide/arena/') ? ' data-academy-link' : ''}>${esc(t.enter)} <span class="academy-arrow" aria-hidden="true">→</span></a></article></li>`;
  }).join('')}</ol></section>`;
  const onClick = event => {
    const link = event.target.closest('a[data-academy-link]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); onNavigate(link.href, new URL(link.href).pathname.includes('/guide/arena/') ? 'arena' : 'build');
  };
  root.addEventListener('click', onClick);
  return {dispose() { root.removeEventListener('click', onClick); }};
}
