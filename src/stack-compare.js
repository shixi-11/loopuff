// "Same feature, fewer layers": the Web2 stack beside Tolang on ALUX, one shared
// high-score example written both ways, and the path from source to running.
import {run} from './runner.js';

const esc = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export const stackBoardSource = `let best; let submit;
{ best ! 90
| submit ! 120
| ?(score <- submit & top <- best) {
    if score > top then {
      best ! score | score.log()
    } else {
      best ! top | top.log()
    }
  } }`;

export const stackWeb2Files = [
  {file: 'schema.sql', code: `CREATE TABLE board (
  id INT PRIMARY KEY,
  best INT NOT NULL
);
INSERT INTO board VALUES (1, 90);`},
  {file: 'server.js', code: `app.post('/score', async (req, res) => {
  const {score} = req.body;
  await db.query(
    'UPDATE board SET best = GREATEST(best, $1) ' +
    'WHERE id = 1',
    [score]
  );
  const {rows} = await db.query(
    'SELECT best FROM board WHERE id = 1'
  );
  res.json(rows[0]);
});`},
  {file: 'client.js', code: `const reply = await fetch('/score', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({score: 120})
});
console.log((await reply.json()).best);`}
];

export function runStackBoard(source) {
  try {
    const result = run(source);
    return result.waiting ? {ok: false} : {ok: true, logs: result.logs};
  } catch {
    return {ok: false};
  }
}

const layers = (items, tone) => `<ol class="stack-layers" data-tone="${tone}">${items.map(item => `<li><b>${esc(item[0])}</b><span>${esc(item[1])}</span></li>`).join('')}</ol>`;
const steps = items => `<ol class="stack-steps">${items.map(item => `<li>${esc(item)}</li>`).join('')}</ol>`;

export function stackComparison(t, model = {}) {
  const source = model.stackSource ?? stackBoardSource, out = model.stackResult;
  const output = out ? out.ok ? `${esc(t.output)}: <bdi dir="ltr">${esc(out.logs.join(' → '))}</bdi>` : esc(t.error) : '';
  return `<section class="stack-compare" aria-labelledby="stack-title">
<header><h2 id="stack-title">${esc(t.title)}</h2><p>${esc(t.intro)}</p></header>
<div class="stack-columns"><article><h3>${esc(t.web2Title)}</h3>${layers(t.web2Layers, 'web2')}</article><article><h3>${esc(t.tolangTitle)}</h3>${layers(t.tolangLayers, 'tolang')}</article></div>
<section class="stack-example" aria-labelledby="stack-example-title"><h3 id="stack-example-title">${esc(t.exampleTitle)}</h3><p>${esc(t.exampleIntro)}</p>
<div class="stack-code"><article class="stack-web2">${stackWeb2Files.map((item, i) => `<figure><figcaption><span>${esc(t.web2Files[i])}</span><code dir="ltr">${item.file}</code></figcaption><pre dir="ltr">${esc(item.code)}</pre></figure>`).join('')}</article>
<article class="stack-tolang"><figure><figcaption><span>${esc(t.tolangFile)}</span><code dir="ltr">board.to</code></figcaption><textarea class="stack-editor" data-stack-source dir="ltr" spellcheck="false" autocomplete="off" autocapitalize="off" rows="10" aria-label="${esc(t.tolangFile)}">${esc(source)}</textarea></figure><p>${esc(t.tolangNote)}</p><div class="stack-run"><button type="button" class="primary" data-stack-run>${esc(t.run)}</button><output data-stack-output aria-live="polite">${output}</output></div></article></div></section>
<section class="stack-build" aria-labelledby="stack-build-title"><h3 id="stack-build-title">${esc(t.buildTitle)}</h3><div class="stack-columns"><article><h4>${esc(t.web2Title)}</h4>${steps(t.web2Build)}</article><article><h4>${esc(t.tolangTitle)}</h4>${steps(t.tolangBuild)}</article></div></section>
<p class="scope-note">${esc(t.scope)}</p></section>`;
}

export function bindStackComparison(root, t, model = {}) {
  const box = root.querySelector('.stack-compare');
  if (!box) return;
  const editor = box.querySelector('[data-stack-source]'), output = box.querySelector('[data-stack-output]');
  editor.addEventListener('input', () => { model.stackSource = editor.value; model.stackResult = null; output.textContent = ''; });
  box.querySelector('[data-stack-run]').addEventListener('click', () => {
    model.stackResult = runStackBoard(editor.value);
    output.innerHTML = model.stackResult.ok ? `${esc(t.output)}: <bdi dir="ltr">${esc(model.stackResult.logs.join(' → '))}</bdi>` : esc(t.error);
  });
}
