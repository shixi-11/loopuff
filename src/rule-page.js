// A page of small programs, one language rule each: change the program, run it at once
// or step by step, and watch the picture. /guide/tvm/, /guide/agent/ and /play/lamps/ are such pages.
import {tvmPrograms, firstNumber, runForTvm} from './tvm.js';
import {teamPrograms, runTeam} from './team.js';
import {paintTeam} from './team-scene.js';
import {lampLevels, lampPrograms, runLamps} from './lamps.js';
import {paintLamps} from './lamps-scene.js';
import {sceneSize, loadScene, playScene, sceneShots} from './lamp-scene.js';
import {pixelIcon} from './pixel-icons.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fill = (text, values = {}) => String(text ?? '').replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? values[key] : match);
const prose = (text, values) => esc(fill(text, values)).replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>');
const join = lines => lines.map((line, index) => (index && !/[。]$/.test(lines[index - 1]) ? ' ' : '') + line).join('');

/** What each page needs from its programs: a run told as marks in time, and a picture for any moment of it. */
export const rulePages = {
  tvm: {
    programs: tvmPrograms,
    tell(source) {
      const told = runForTvm(source), {shots} = told.scene = sceneShots(told), marks = [];
      let at = 0;
      for (const shot of shots) { if (shot.beat && marks.at(-1)?.beat === shot.beat) marks.at(-1).until = at + shot.length; else if (shot.beat) marks.push({beat: shot.beat, from: at, until: at + shot.length, start: shot.beat.start, kind: shot.beat.kind, value: shot.beat.value}); at += shot.length; }
      return {...told, source, marks, length: at};
    },
    paint: (ctx, images, told, at, clock, draft, still) => playScene(ctx, images, told, at, clock, [firstNumber(draft)], still).shown,
    beat: (t, mark) => prose(t.beats[mark.kind], {value: mark.value}),
    ending(t, told) {
      const lines = [prose(t.ends[told.outcome], {value: told.value})];
      if (told.outcome === 'received' && told.left) lines.push(prose(t.ends.left, {value: told.left}));
      if (told.outcome === 'received' && told.waiting) lines.push(prose(t.ends.still));
      return join(lines);
    },
    label: (t, told, draft) => !told ? fill(t.scene.idle, {value: firstNumber(draft)}) : fill(t.scene[{home: 'error', taken: 'received', waiting: 'unread', nothing: 'nothing'}[told.scene.last.state] || 'nothing'], {value: told.scene.last.value ?? ''}),
  },
  agent: {
    programs: teamPrograms,
    tell(source) {
      const told = runTeam(source), marks = [];
      let at = 0;
      for (const step of told.plan?.steps || []) { if (step.kind !== 'rest') marks.push({from: at, until: at + step.length, start: step.start, kind: step.kind, value: step.value, values: step.values, count: step.count, seat: step.seat}); at += step.length; }
      return {...told, marks, length: at};
    },
    // Before a run everybody already sits there with the letter they are going to send;
    // a program that cannot run yet leaves the picture as it was.
    rest: (draft, before) => { const told = runTeam(draft); return told.outcome === 'error' ? before : told.plan; },
    people: (t, program, plan) => ['left', 'mid', 'right'].map(seat => plan?.steps[0].seats[seat] ? program.who[seat] ?? t.other : ''),
    paint(ctx, images, told, at, clock, draft, still, rest) {
      paintTeam(ctx, images, told && told.outcome !== 'error' ? told.plan : rest, told?.plan ? at : 0, clock);
      return told ? told.marks.filter(mark => mark.kind === 'log' && mark.from <= at).map(mark => mark.value) : [];
    },
    beat: (t, mark, program) => prose(t.beats[mark.count === 1 ? 'waitOne' : mark.kind], {who: program.who[mark.seat] ?? t.other, value: mark.values?.join(t.and) ?? mark.value}),
    ending(t, told, program) {
      const who = seat => program.who[seat] ?? t.other, lines = [];
      if (!told.plan && ['done', 'waiting'].includes(told.outcome)) lines.push(prose(t.ends[told.outcome === 'done' ? 'plain' : 'plainWaiting'], {value: told.printed.join(', ')}));
      else {
        lines.push(prose(t.ends[told.outcome], {value: told.outcome === 'unread' ? told.left : told.value, who: who(told.outcome === 'waiting' ? told.idle[0] : told.speaker)}));
        if (told.outcome === 'done') for (const seat of told.idle) lines.push(prose(t.ends.idle, {who: who(seat)}));
      }
      if (['done', 'waiting'].includes(told.outcome) && told.left) lines.push(prose(t.ends.left, {value: told.left}));
      return join(lines);
    },
    label: (t, told) => told?.outcome === 'error' ? t.scene.error : t.scene.team,
  },
  lamps: {
    programs: lampPrograms,
    /** A level is done when the street is lit as asked, not by any run. */
    counts: told => told.outcome === 'done',
    tell(source, id) {
      const told = runLamps(id, source), marks = [];
      let at = 0;
      for (const step of told.steps) { if (step.kind !== 'rest') marks.push({from: at, until: at + step.length, start: step.start ?? 0, kind: step.kind, value: step.value}); at += step.length; }
      return {...told, marks, length: at};
    },
    paint(ctx, images, told, at, clock, draft, still, rest, id) {
      const level = lampLevels[id], count = level.streets[0], ready = {kind: 'rest', length: 1, count, lit: [], from: level.ordered ? count : 1, to: level.ordered ? count : 1, flip: !!level.ordered};
      paintLamps(ctx, images, {wanted: level.wanted, steps: told?.steps.length ? told.steps : [ready]}, told?.steps.length ? at : 0, clock);
      return [];
    },
    beat: (t, mark) => prose(t.beats[mark.kind], {value: mark.value}),
    ending: (t, told) => prose(t.ends[told.outcome === 'done' ? 'done' : told.again && ['dark', 'off'].includes(told.outcome) ? `${told.outcome}Again` : told.outcome], {value: told.value, street: told.street}),
    label: (t, told) => told?.outcome === 'error' ? t.scene.error : t.scene.street,
  },
};

export function mountRulePage(root, {page, text: t, common: c, errors, links = [], foot = '', model = {}, reduced = {matches: false}, save = () => {}}) {
  const kind = rulePages[page], programs = kind.programs, ids = Object.keys(programs), drafts = model.drafts ??= {}, ran = model.ran ??= [];
  // `limit` is where a run holds still until the next step is asked for.
  let id = model.id ??= ids[0], told = null, began = null, limit = Infinity, settled = false, disposed = false, loaded = false, raf = 0, drawn = -1, said = '', rest0 = null, offset = 0, tried = false;
  const el = selector => root.querySelector(selector), copy = () => t.programs[id], source = () => drafts[id] ?? programs[id], keep = text => { if (text === programs[id]) delete drafts[id]; else drafts[id] = text; };
  const images = loadScene(() => { loaded = true; drawn = -1; if (told) began = performance.now() - offset; frame(performance.now()); });

  const ending = () => told.outcome !== 'error' ? kind.ending(t, told, copy())
    : t.ends[told.code] ? prose(t.ends[told.code])
    : told.code === 'name' ? prose(t.ends.missing, {line: told.line, name: told.name})
    : told.code === 'syntax' ? `${esc(errors.syntax)} ${told.position + 1}` : esc(errors[told.code] || errors.limit);
  function mark(line, wrong = false) {
    const editor = el('.message-editor'); editor.style.setProperty('--line', line); editor.toggleAttribute('data-marked', line >= 0); editor.toggleAttribute('data-wrong', wrong);
  }
  const lineOf = start => told.source.slice(0, start).split('\n').length - 1;
  function showOutput(values) { const output = el('[data-rule-output]'), text = values.slice(-3).join('  '); output.hidden = !values.length; if (output.lastElementChild.textContent !== text) output.lastElementChild.textContent = text; }
  function say(html) { if (html !== said) { said = html; el('[data-rule-caption]').innerHTML = html; } }
  const stepText = text => { const button = el('[data-rule=step]'); button.querySelector('span').textContent = text; };
  function finish() {
    settled = true;
    const failed = told.outcome === 'error';
    mark(failed ? told.line - 1 : -1, failed); if (failed) reveal(told.line - 1);
    say(ending());
    const won = !!kind.counts?.(told);
    tried = !won; el('[data-rule-try]').hidden = won; if (kind.counts) el('[data-rule=forward]').hidden = !won || id === ids.at(-1);
    stepText(t.step);
    el('canvas').setAttribute('aria-label', kind.label(t, told, source()));
  }
  function frame(now) {
    if (disposed) return;
    // A run begins once the pictures have come, or have failed to.
    if (!loaded) return;
    const at = began === null ? null : Math.min(reduced.matches ? Infinity : now - began, limit), end = at !== null && at >= told.length;
    // At a stop the step that just ended stays on show, not the first moment of the next.
    const view = at === null || at < limit ? at : limit - 1;
    const shown = kind.paint(el('canvas').getContext('2d'), images, told, view, reduced.matches ? 0 : now, source(), reduced.matches, rest0, id);
    if (!kind.counts) showOutput(end ? told.printed : shown);
    if (!told || settled) return;
    if (end) { finish(); return; }
    const beat = told.marks.findLast(item => item.from <= Math.max(0, view));
    mark(beat ? lineOf(beat.start) : -1);
    if (beat) say(kind.beat(t, beat, copy()));
  }
  // Pixel art moves in steps; twelve pictures a second is its natural pace.
  function tick(now) { if (disposed) return; raf = requestAnimationFrame(tick); const beat = Math.floor(now / 80); if (beat === drawn || document.hidden) return; drawn = beat; frame(now); }
  function begin() {
    told = kind.tell(source(), id); offset = 0; began = performance.now(); limit = Infinity; settled = false; people(told.outcome === 'error' ? rest0 : told.plan);
    // A program of the page may be meant to fail; of the reader's own only one that does something counts.
    if (!ran.includes(id) && (kind.counts ? kind.counts(told) : told.source === programs[id] || !['error', 'nothing'].includes(told.outcome))) { ran.push(id); save(); marks(); }
  }
  function rest() {
    told = null; began = null; limit = Infinity; settled = false; mark(-1); rest0 = kind.rest?.(source(), rest0); people(rest0);
    say(prose(source() === programs[id] ? copy().predict : t.ready));
    el('[data-rule-try]').hidden = !tried; if (kind.counts) el('[data-rule=forward]').hidden = true; stepText(t.step);
    el('[data-rule=reset]').hidden = source() === programs[id];
    el('canvas').setAttribute('aria-label', kind.label(t, null, source())); frame(performance.now());
  }
  /** Plays up to the end of the next step and holds there; after the last one the run ends. */
  function step() {
    const fresh = began === null || settled;
    if (fresh) begin();
    // Asked again while a step is still moving, it goes straight on to the one after.
    const now = performance.now(), passed = fresh ? -1 : limit === Infinity ? now - began : limit;
    const next = told.marks.find(item => item.until > passed + 1), last = !next || next === told.marks.at(-1);
    // Pressed again during the last step, the run ends.
    offset = !next || last && !fresh && limit === Infinity && passed > next.from ? told.length : Math.max(next.from, passed);
    began = now - offset; limit = last ? Infinity : next.until;
    settled = false; stepText(last ? t.step : t.next); frame(now);
  }
  const people = plan => { const names = el('.rule-names'); names.hidden = !kind.people || !plan; if (names.hidden) return; const [left, mid, right] = kind.people(t, copy(), plan), box = index => plan.names[index] ? `<li><code>${esc(plan.names[index])}</code></li>` : '<li></li>', who = name => `<li dir="auto">${esc(name)}</li>`; names.innerHTML = who(left) + box(0) + who(mid) + box(1) + who(right); };
  function marks() { for (const button of root.querySelectorAll('[data-program]')) { const done = ran.includes(button.dataset.program); button.toggleAttribute('data-done', done); button.querySelector('.sr-only').hidden = !done; } }
  const rows = () => Math.max(5, Math.min(12, source().split('\n').length + 1));
  function show() {
    for (const button of root.querySelectorAll('[data-program]')) button.setAttribute('aria-pressed', String(button.dataset.program === id));
    el('.rule-title').textContent = copy().rule;
    el('[data-rule-try]').innerHTML = prose(copy().try);
    const editor = el('#rule-source'); editor.value = source(); editor.rows = rows();
    tried = false; rest();
  }

  // The mark sits behind the text, so it moves with it.
  const slide = () => el('.message-editor').style.setProperty('--scroll', `${-el('#rule-source').scrollTop}px`);
  function reveal(line) { const editor = el('#rule-source'), height = (editor.scrollHeight - 32) / Math.max(editor.value.split('\n').length, editor.rows); if ((line + 2) * height > editor.clientHeight) editor.scrollTop = (line - 3) * height; slide(); }

  const flow = t.flow ? `<ol class="tvm-flow">${[['code', t.flow[0]], ['build', t.flow[1]], ['tvm', t.flow[2]]].map(([icon, label], index) => `<li><span>${pixelIcon(icon)}${esc(label)}</span>${index < 2 ? pixelIcon('next') : ''}</li>`).join('')}</ol>` : '';
  root.innerHTML = `<section class="start-lesson message-lesson rule-page"><header class="start-goal"><h1 id="learning-title" tabindex="-1">${esc(t.title)}</h1><p class="page-lead">${esc(t.lead)}</p>${flow}</header>
<div class="first-picks rule-picks" data-count="${ids.length}">${ids.map(item => `<button type="button" class="pick" data-program="${item}" aria-pressed="false">${esc(t.programs[item].name)}<span class="sr-only" hidden> ${esc(c.done)}</span></button>`).join('')}</div>
<div class="message-workbench"><section class="message-picture" aria-label="${esc(t.picture)}"><div class="message-stage"><canvas width="${sceneSize.width * sceneSize.scale}" height="${sceneSize.height * sceneSize.scale}" role="img"></canvas><p class="message-output" data-rule-output hidden><span>${esc(c.output)}</span><output dir="ltr"></output></p></div><ol class="rule-names" dir="ltr" hidden></ol>
<div class="message-words"><p class="message-caption" data-rule-caption role="status" aria-live="polite" tabindex="-1"></p><p class="rule-try" data-rule-try hidden></p></div><div class="start-actions"><button type="button" class="btn btn-side" data-rule="step">${pixelIcon('step')}<span>${esc(t.step)}</span></button>${kind.counts ? `<button type="button" class="btn btn-main" data-rule="forward" hidden>${esc(t.forward)}${pixelIcon('next')}</button>` : ''}</div></section>
<form class="start-panel" id="rule-form"><h2 class="rule-title"></h2><label class="start-panel-title" for="rule-source">${pixelIcon('code')}${esc(c.editor)}</label><div class="message-editor"><textarea id="rule-source" maxlength="4096" dir="ltr" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div><div class="start-actions"><button class="btn btn-main" type="submit">${pixelIcon('run')}${esc(t.run)}</button><button class="start-quiet" type="button" data-rule="reset" hidden>${pixelIcon('reset')}${esc(c.reset)}</button></div></form></div>
<section class="rule-foot">${foot}<div class="btn-row">${links.map((link, index) => `<a class="btn ${index ? 'btn-text' : 'btn-side'}"${link.action ? ` data-action="${esc(link.action)}"` : ''} href="${esc(link.href)}">${esc(link.label)}${index ? '' : pixelIcon('next')}</a>`).join('')}</div></section></section>`;
  show(); marks();
  if (!reduced.matches) raf = requestAnimationFrame(tick);

  const input = event => { if (event.target.id !== 'rule-source') return; keep(event.target.value); event.target.rows = rows(); save(); rest(); };
  const see = () => el('canvas').scrollIntoView({block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth'});
  const submit = event => { if (event.target.id !== 'rule-form') return; event.preventDefault(); begin(); stepText(t.step); frame(performance.now()); see(); };
  const click = event => {
    const program = event.target.closest('[data-program]')?.dataset.program, action = event.target.closest('[data-rule]')?.dataset.rule;
    if (program) { id = model.id = program; rest0 = null; save(); show(); }
    if (action === 'step') step();
    if (action === 'forward') { id = model.id = ids[ids.indexOf(id) + 1]; rest0 = null; save(); show(); root.querySelector(`[data-program=${id}]`)?.focus({preventScroll: true}); }
    if (action === 'reset') { delete drafts[id]; save(); show(); el('#rule-source').focus({preventScroll: true}); }
  };
  root.addEventListener('scroll', slide, true); root.addEventListener('input', input); root.addEventListener('submit', submit); root.addEventListener('click', click);
  return {dispose() { disposed = true; cancelAnimationFrame(raf); root.removeEventListener('scroll', slide, true); root.removeEventListener('input', input); root.removeEventListener('submit', submit); root.removeEventListener('click', click); }};
}

const checked = {pet: '200 / 200', site: '523 / 527'};
/** What the TVM page says about the official machine. */
export const tvmFoot = t => `<h2>${esc(t.checked.title)}</h2><p>${esc(t.checked.runner)}</p><dl>${['pet', 'site'].map(key => `<div><dt>${esc(t.checked[key])}</dt><dd><bdi dir="ltr">${checked[key]}</bdi></dd></div>`).join('')}</dl><h2>${esc(t.where.title)}</h2><p>${esc(t.where.text)}</p>`;
export const lampsFoot = t => `<h2>${esc(t.own.title)}</h2><p>${prose(t.own.text)}</p>`;
export const agentFoot = t => `<h2>${esc(t.source.title)}</h2><p>${prose(t.source.text)}</p><p>${esc(t.source.own)}</p>`;
