// /guide/pet/: one pet, cared for and battled with the learner's own programs.
import {careActions, battleMoves, rivals, needKeys, statKeys, maxHp, petStats, elapse, runCare, petBattle, loadPetSave, savePetSave} from './pet.js';
import {errorMessage} from './academy-ui.js';
import {pixelIcon} from './pixel-icons.js';
import {progressStorage, createSaveAccess, browserStorage} from './save-data.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fill = (template, values) => String(template ?? '').replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? values[key] : match);

/** Which row of the sheet the pet shows: asleep when worn out, otherwise by mood. */
export const petState = pet => pet.energy < 20 ? 'sleep' : pet.mood < 30 ? 'low' : pet.mood < 70 ? 'calm' : 'happy';
export const petArt = pet => `<span class="pet-lamp" data-state="${petState(pet)}" aria-hidden="true"></span>`;

export function mountPet(root, {text: t, uiErrors, now = () => Date.now(), storage = browserStorage(), access = storage === browserStorage() ? progressStorage() : createSaveAccess(storage)}) {
  let save = loadPetSave(now(), storage);
  const before = save.pet;
  save.pet = elapse(save.pet, now());
  const awayHours = Math.round((save.pet.updatedAt - before.updatedAt) / 3600000);
  let rival = 'rookie', care = null, battle = null, saved = true, disposed = false;
  const errorText = error => errorMessage(error, t, uiErrors);
  // The pet is part of backups, so every write takes the shared progress lock
  // and applies its change to the copy stored at that moment. Writes queued by
  // an earlier mount of this page therefore land first and are kept. A restore
  // or another tab's newer write makes this page's writes refuse (shown as a
  // note) instead of silently overwriting the newer pet.
  // The editors are page-owned: a completed earlier write must not bring back an older draft.
  let edits = 0, careRevision = 0;
  const drafts = {care: save.care, battle: save.battle};
  const persist = change => {
    let result;
    return access.write(() => {
      const stored = loadPetSave(now(), storage);
      result = change(stored);
      if (!savePetSave(stored, storage)) throw new Error('SAVE_STORAGE');
      save = {...stored, care: drafts.care, battle: drafts.battle};
    }).then(() => ({ok: true, result}), () => ({ok: false})).then(outcome => {
      saved = outcome.ok; const note = !disposed && root.querySelector('[data-save-note]'); if (note) note.hidden = outcome.ok; return outcome;
    });
  };

  // Each row carries the name the learner's program reads, so the card doubles as the list of names.
  const row = (key, label, max) => {
    const value = save.pet[key], part = Math.round(value / max * 100);
    return `<div class="pet-row"${max === 100 && value < 30 ? ' data-low' : ''}><span class="pet-row-name">${esc(label)} <code dir="ltr">${key}</code></span><span class="pet-bar" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}"><i style="inline-size:${part}%"></i></span><b dir="ltr" data-${key}>${value}</b></div>`;
  };
  const card = () => `<div class="pet-portrait">${petArt(save.pet)}</div><h2>${esc(t.name)}</h2>
<div class="pet-rows">${needKeys.map(key => row(key, t.needs[key], 100)).join('')}</div><div class="pet-rows">${statKeys.map(key => row(key, t.stats[key], 99)).join('')}</div>`;
  // A change such as 心情 +25 stays on one line.
  const phrases = value => value.split(/(?<=[，,،])\s*/).map(part => `<span>${esc(part)}</span>${/[,،]$/.test(part) ? ' ' : ''}`).join('');
  const moveTable = (entries, names, help) => `<table class="pet-codes"><tbody>${Object.entries(entries).map(([code, id]) => `<tr><td><code dir="ltr">${code}.log()</code></td><th scope="row">${esc(names[id])}</th><td>${phrases(help[id])}</td></tr>`).join('')}</tbody></table>`;
  const editor = (id, label, source) => `<h2><label for="${id}">${esc(label)}</label></h2><textarea id="${id}" maxlength="4096" class="academy-editor" rows="${Math.min(14, Math.max(4, source.split('\n').length + 1))}" spellcheck="false" dir="ltr" autocapitalize="off" autocomplete="off">${esc(source)}</textarea>`;
  const stats = values => statKeys.map(key => `<span>${esc(t.stats[key])} <bdi dir="ltr">${values[key]}</bdi></span>`).join(' ');

  const snippet = (source, span) => source.slice(span.start, span.end).trim();
  function careResult() {
    if (!care) return '';
    if (care.error) return `<p class="academy-error">${esc(errorText(care.error))}</p>`;
    if (!care.steps.length) return `<p class="academy-muted">${esc(t.noOutput)}</p>`;
    return `<ol class="pet-steps">${care.steps.map(step => {
      const changes = [...needKeys, ...statKeys].filter(key => step.after[key] !== step.before[key]).map(key => `<span>${esc(t.needs[key] || t.stats[key])} <bdi>${step.before[key]}</bdi> ${pixelIcon('next')} <bdi>${step.after[key]}</bdi></span>`).join(' ');
      const what = step.action ? t.actions[step.action] : fill(t.unknownAction, {value: step.code});
      return `<li data-refused="${!!step.refused}"><code dir="ltr">${esc(snippet(care.source, step.span))}</code><span>${esc(what)}</span><small>${step.refused ? esc(t.refused[step.refused]) : changes}</small></li>`;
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
    root.innerHTML = `<section class="academy pet-page"><header class="pet-head"><h1 id="learning-title">${esc(t.title)}</h1><p>${esc(t.intro)}</p></header>
<div class="pet-columns"><aside><div class="pet-card" data-pet-card>${card()}</div>${awayHours > 0 ? `<p class="pet-note">${esc(fill(t.away, {hours: Math.min(24, awayHours)}))}</p>` : ''}</aside>
<section>${editor('pet-care', t.careProgram, save.care)}
<p class="pet-note">${esc(t.careIntro)}</p>
<div class="btn-row"><button type="button" class="btn btn-main" data-run-care>${pixelIcon('run')}${esc(t.runCare)}</button></div><div data-care-result aria-live="polite">${careResult()}</div>
${moveTable(careActions, t.actions, t.actionHelp)}<p class="pet-note">${esc(t.dailyLimit)}</p></section></div>
<section class="pet-battle" aria-label="${esc(t.battleTitle)}">
<div class="pet-columns"><aside><h2>${esc(t.rival)}</h2><div class="pet-rivals" role="radiogroup" aria-label="${esc(t.rival)}">${Object.keys(rivals).map(id => `<button type="button" class="pick" role="radio" aria-checked="${id === rival}" data-rival="${id}"><strong>${esc(t.rivals[id])}${save.beaten[id] ? ` <span class="pet-beaten">${pixelIcon('done')}${esc(t.beaten)}</span>` : ''}</strong><span class="pet-stats">${stats(rivals[id].stats)} <span>HP <bdi dir="ltr">${maxHp(rivals[id].stats)}</bdi></span></span></button>`).join('')}</div>
<p class="pet-note" data-hp-note>${hpNote()}</p>
<h3>${esc(t.reference)}</h3><p class="pet-names" dir="ltr">${['myHp', 'rivalHp', 'myCharge', 'rivalCharge', 'myLast', 'rivalLast', 'turn', 'luck'].map(name => `<code>${name}</code>`).join(' ')}</p></aside>
<section>${editor('pet-battle', t.battleProgram, save.battle)}
<p class="pet-note">${esc(t.battleIntro)}</p>
<div class="btn-row"><button type="button" class="btn btn-side" data-fight>${pixelIcon('run')}${esc(t.fight)}</button></div><div data-battle-result aria-live="polite">${battleResult()}</div>
${moveTable(battleMoves, t.moves, t.moveHelp)}<p class="pet-note">${esc(t.battleRules)}</p></section></div></section>
<p class="pet-note pet-save">${esc(t.saveNote)}</p><p class="academy-error" data-save-note${saved ? ' hidden' : ''}>${esc(t.saveFailed)}</p></section>`;
  }

  const input = event => {
    for (const [id, field, clear] of [['pet-care', 'care', () => { care = null; }], ['pet-battle', 'battle', () => { battle = null; }]]) {
      if (event.target.id !== id) continue;
      const value = event.target.value.slice(0, 4096);
      edits++; drafts[field] = value; save[field] = value; clear();
      if (field === 'care') careRevision++;
      root.querySelector(`[data-${field}-result]`).innerHTML = '';
      persist(stored => { stored[field] = value; });
    }
  };
  const showCare = () => {
    if (disposed) return;
    root.querySelector('[data-pet-card]').innerHTML = card();
    root.querySelector('[data-care-result]').innerHTML = careResult();
    root.querySelector('[data-hp-note]').innerHTML = hpNote();
  };
  const click = event => {
    const pick = event.target.closest('[data-rival]')?.dataset.rival;
    if (pick) { rival = pick; battle = null; render(); return; }
    if (event.target.closest('[data-run-care]')) {
      edits++;
      const revision = careRevision;
      const editor = root.querySelector('#pet-care')?.value;
      const source = typeof editor === 'string' ? editor.slice(0, 4096) : save.care;
      // The care run uses the stored pet, so a pet changed by an earlier write is the one cared for.
      persist(stored => {
        stored.care = source;
        stored.pet = elapse(stored.pet, now());
        const result = runCare(stored.pet, source, now());
        if (result.ok) stored.pet = result.pet;
        return result;
      }).then(({ok, result}) => {
        if (!ok) return;
        // An edit made while this run waited for the lock invalidates its result.
        if (revision === careRevision) care = {...result, source};
        showCare();
      });
      return;
    }
    if (event.target.closest('[data-fight]')) {
      const editor = root.querySelector('#pet-battle')?.value;
      const result = petBattle(save.pet, typeof editor === 'string' ? editor.slice(0, 4096) : save.battle, rival), id = rival;
      battle = {...result, rival: id};
      if (result.outcome === 'win' && !save.beaten[id]) { edits++; persist(stored => { stored.beaten[id] = true; }).then(({ok}) => { if (ok && !disposed) render(); }); }
      root.querySelector('[data-battle-result]').innerHTML = battleResult();
    }
  };
  root.addEventListener('input', input); root.addEventListener('click', click); render();
  const shown = JSON.stringify(save), startEdits = edits;
  const ready = persist(stored => { stored.pet = elapse(stored.pet, now()); }).then(({ok}) => {
    // Show what an earlier mount's queued write left, unless the learner has already started editing here.
    if (ok && edits === startEdits) { const stored = loadPetSave(now(), storage); drafts.care = stored.care; drafts.battle = stored.battle; save = {...save, care: stored.care, battle: stored.battle}; }
    if (ok && !disposed && edits === startEdits && JSON.stringify(save) !== shown) render();
    return ok;
  });
  return {refresh: render, ready, dispose() { disposed = true; root.removeEventListener('input', input); root.removeEventListener('click', click); }};
}
