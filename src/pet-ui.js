// /guide/pet/: one pet, cared for and battled with the learner's own programs.
import {careActions, battleMoves, rivals, needKeys, statKeys, maxHp, petStats, elapse, runCare, petBattle, loadPetSave, savePetSave} from './pet.js';
import {errorMessage} from './academy-ui.js';
import {progressStorage, createSaveAccess} from './save-data.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fill = (template, values) => String(template ?? '').replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? values[key] : match);

/** A small pixel creature; its face follows mood and energy. */
export function petArt(pet) {
  const body = '#8dbda9', dark = '#14262c', shade = '#5f9483', warm = '#d6b874';
  const cells = [
    [5, 2, 6, 1, body], [4, 3, 8, 1, body], [3, 4, 10, 6, body], [4, 10, 8, 1, body], [5, 11, 6, 1, body],
    [3, 9, 10, 1, shade], [4, 10, 8, 1, shade], [2, 6, 1, 3, body], [13, 6, 1, 3, body],
    [4, 12, 2, 2, shade], [10, 12, 2, 2, shade], [7, 0, 2, 2, warm], [7, 1, 2, 1, body],
  ];
  if (pet.energy < 20) cells.push([5, 6, 2, 1, dark], [9, 6, 2, 1, dark]);
  else cells.push([5, 5, 2, 2, dark], [9, 5, 2, 2, dark], [5, 5, 1, 1, '#e8e1cf'], [9, 5, 1, 1, '#e8e1cf']);
  if (pet.mood < 30) cells.push([6, 9, 4, 1, dark], [5, 8, 1, 1, dark], [10, 8, 1, 1, dark]);
  else cells.push([6, 8, 4, 1, dark], [5, 7, 1, 1, dark], [10, 7, 1, 1, dark]);
  if (pet.mood >= 70) cells.push([3, 7, 1, 1, '#d99a8a'], [12, 7, 1, 1, '#d99a8a']);
  return `<svg viewBox="0 0 16 14" shape-rendering="crispEdges" aria-hidden="true">${cells.map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`).join('')}</svg>`;
}

export function mountPet(root, {text: t, uiErrors, now = () => Date.now(), storage = globalThis.localStorage, access = storage === globalThis.localStorage ? progressStorage() : createSaveAccess(storage)}) {
  let save = loadPetSave(now(), storage);
  const before = save.pet;
  save.pet = elapse(save.pet, now());
  const awayHours = Math.round((save.pet.updatedAt - before.updatedAt) / 3600000);
  let rival = 'rookie', care = null, battle = null, saved = true, disposed = false;
  const errorText = error => errorMessage(error, t, uiErrors);
  // The pet is part of backups, so it is written under the shared progress lock.
  // A restore or another tab's newer write makes this page's writes refuse
  // (shown as a note) instead of silently overwriting the newer pet.
  const persist = () => access.write(() => { if (!savePetSave(save, storage)) throw new Error('SAVE_STORAGE'); }).then(() => true, () => false).then(ok => {
    saved = ok; const note = !disposed && root.querySelector('[data-save-note]'); if (note) note.hidden = ok; return ok;
  });

  const bar = (key, value, max, label) => `<div class="pet-meter"><span>${esc(label)}</span><meter min="0" max="${max}" low="${Math.round(max * 0.3)}" high="${Math.round(max * 0.7)}" optimum="${max}" value="${value}" aria-label="${esc(label)}"></meter><b dir="ltr" data-${key}>${value}</b></div>`;
  const card = () => `<div class="pet-portrait">${petArt(save.pet)}</div><div class="pet-status"><h2>${esc(t.name)}</h2>
${needKeys.map(key => bar(key, save.pet[key], 100, t.needs[key])).join('')}
<dl class="pet-stats">${statKeys.map(key => `<div><dt>${esc(t.stats[key])}</dt><dd dir="ltr">${save.pet[key]}</dd></div>`).join('')}</dl>
<p class="academy-muted">${esc(fill(t.cares, {count: save.pet.cares}))}</p></div>`;

  const snippet = (source, span) => source.slice(span.start, span.end).trim();
  function careResult() {
    if (!care) return '';
    if (care.error) return `<p class="academy-error">${esc(errorText(care.error))}</p>`;
    if (!care.steps.length) return `<p class="academy-muted">${esc(t.noOutput)}</p>`;
    return `<ol class="pet-steps">${care.steps.map(step => {
      const changes = [...needKeys, ...statKeys].filter(key => step.after[key] !== step.before[key]).map(key => `${(t.needs[key] || t.stats[key])} ${step.before[key]}→${step.after[key]}`).join(t.separator);
      const what = step.action ? t.actions[step.action] : fill(t.unknownAction, {value: step.code});
      return `<li data-refused="${!!step.refused}"><code dir="ltr">${esc(snippet(care.source, step.span))}</code><span>${esc(what)}</span><small>${esc(step.refused ? t.refused[step.refused] : changes)}</small></li>`;
    }).join('')}</ol>`;
  }

  function battleResult() {
    if (!battle) return '';
    if (battle.error) return `<p class="academy-error">${esc(errorText(battle.error))}</p>`;
    const rounds = battle.rounds.map((round, index) => `<details${index === 0 ? ' open' : ''}><summary>${esc(fill(t.round, {n: index + 1, result: t.outcome[round.result], turns: round.turns}))}</summary>
<table class="pet-log"><thead><tr><th>${esc(t.turn)}</th><th>${esc(t.you)}</th><th>${esc(t.rivals[battle.rival])}</th><th>${esc(t.yourHp)}</th><th>${esc(t.rivalHp)}</th></tr></thead><tbody>${round.log.map(entry => `<tr><td dir="ltr">${entry.turn}</td><td>${esc(t.moves[entry.mine])}</td><td>${esc(t.moves[entry.rival])}</td><td dir="ltr">${entry.myHp}</td><td dir="ltr">${entry.rivalHp}</td></tr>`).join('')}</tbody></table></details>`).join('');
    return `<p class="academy-verdict" data-ok="${battle.outcome === 'win'}">${esc(fill(t.matchResult, {result: t.outcome[battle.outcome], wins: battle.wins, losses: battle.losses}))}</p>${rounds}`;
  }

  const hpNote = () => esc(fill(t.yourHpNote, {hp: maxHp(petStats(save.pet))}));
  function render() {
    root.innerHTML = `<section class="academy pet-page"><header class="academy-hero"><span class="eyebrow">${esc(t.eyebrow)}</span><h1 id="learning-title">${esc(t.title)}</h1><p>${esc(t.intro)}</p></header>
${awayHours > 0 ? `<p class="academy-muted pet-away">${esc(fill(t.away, {hours: Math.min(24, awayHours)}))}</p>` : ''}
<div class="pet-card" data-pet-card>${card()}</div>
<section class="pet-section"><h2>${esc(t.careTitle)}</h2><p>${esc(t.careIntro)}</p>
<details class="pet-reference"><summary>${esc(t.reference)}</summary><p dir="ltr"><code>${[...needKeys, ...statKeys].join(', ')}</code></p><ul>${Object.entries(careActions).map(([code, id]) => `<li><code dir="ltr">${code}.log()</code> ${esc(t.actions[id])}: ${esc(t.actionHelp[id])}</li>`).join('')}</ul><p>${esc(t.dailyLimit)}</p></details>
<label class="editor-label" for="pet-care">${esc(t.careProgram)}</label><textarea id="pet-care" class="academy-editor" spellcheck="false" dir="ltr" autocapitalize="off" autocomplete="off">${esc(save.care)}</textarea>
<div class="pet-actions"><button type="button" class="primary" data-run-care>${esc(t.runCare)}</button></div><div data-care-result aria-live="polite">${careResult()}</div></section>
<section class="pet-section"><h2>${esc(t.battleTitle)}</h2><p>${esc(t.battleIntro)}</p>
<details class="pet-reference"><summary>${esc(t.reference)}</summary><p dir="ltr"><code>luck, myHp, rivalHp, myCharge, rivalCharge, myLast, rivalLast, turn</code></p><ul>${Object.entries(battleMoves).map(([code, id]) => `<li><code dir="ltr">${code}.log()</code> ${esc(t.moves[id])}: ${esc(t.moveHelp[id])}</li>`).join('')}</ul><p>${esc(t.battleRules)}</p></details>
<div class="arena-rivals pet-rivals" role="radiogroup" aria-label="${esc(t.rival)}">${Object.keys(rivals).map(id => `<button type="button" role="radio" aria-checked="${id === rival}" data-rival="${id}"><strong>${esc(t.rivals[id])}${save.beaten[id] ? ` <span class="pet-beaten">${esc(t.beaten)}</span>` : ''}</strong><small>${esc(statKeys.map(key => `${t.stats[key]} ${rivals[id].stats[key]}`).join(t.separator))} · HP <bdi dir="ltr">${maxHp(rivals[id].stats)}</bdi></small></button>`).join('')}</div>
<p class="academy-muted" data-hp-note>${hpNote()}</p>
<label class="editor-label" for="pet-battle">${esc(t.battleProgram)}</label><textarea id="pet-battle" class="academy-editor" spellcheck="false" dir="ltr" autocapitalize="off" autocomplete="off">${esc(save.battle)}</textarea>
<div class="pet-actions"><button type="button" class="primary" data-fight>${esc(t.fight)}</button></div><div data-battle-result aria-live="polite">${battleResult()}</div></section>
<p class="academy-muted">${esc(t.saveNote)}</p><p class="academy-error" data-save-note${saved ? ' hidden' : ''}>${esc(t.saveFailed)}</p></section>`;
  }

  const input = event => {
    if (event.target.id === 'pet-care') { save.care = event.target.value; care = null; root.querySelector('[data-care-result]').innerHTML = ''; persist(); }
    if (event.target.id === 'pet-battle') { save.battle = event.target.value; battle = null; root.querySelector('[data-battle-result]').innerHTML = ''; persist(); }
  };
  const click = event => {
    const pick = event.target.closest('[data-rival]')?.dataset.rival;
    if (pick) { rival = pick; battle = null; render(); return; }
    if (event.target.closest('[data-run-care]')) {
      save.pet = elapse(save.pet, now());
      const result = runCare(save.pet, save.care, now());
      care = {...result, source: save.care};
      if (result.ok) { save.pet = result.pet; persist(); }
      root.querySelector('[data-pet-card]').innerHTML = card();
      root.querySelector('[data-care-result]').innerHTML = careResult();
      root.querySelector('[data-hp-note]').innerHTML = hpNote();
      return;
    }
    if (event.target.closest('[data-fight]')) {
      const result = petBattle(save.pet, save.battle, rival);
      battle = {...result, rival};
      if (result.outcome === 'win' && !save.beaten[rival]) { save.beaten[rival] = true; persist(); render(); return; }
      root.querySelector('[data-battle-result]').innerHTML = battleResult();
    }
  };
  root.addEventListener('input', input); root.addEventListener('click', click); render(); const ready = persist();
  return {refresh: render, ready, dispose() { disposed = true; root.removeEventListener('input', input); root.removeEventListener('click', click); }};
}
