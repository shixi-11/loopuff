import {run} from './language-runtime.js';
import {messageBeats} from './message-run.js';

// Four programs, one rule of the TVM each. They run on the site's teaching interpreter.
export const tvmPrograms = Object.freeze({
  keep: 'let box\nbox ! 7',
  wait: 'let box\n?(mail <- box) mail.log()',
  meet: 'let box\n?(mail <- box) mail.log()\nbox ! 7',
  hidden: 'let safe in {\n  safe ! 7\n}\n?(mail <- safe) mail.log()',
});
export const tvmProgramIds = Object.freeze(Object.keys(tvmPrograms));

/** The number the first letter will carry, for the picture before a run. */
export const firstNumber = source => source.match(/!\s*(-?\d+)/)?.[1] ?? '';

/** One run as beats for the picture, and how it ended. */
export function runForTvm(source) {
  let report;
  if (!source.trim()) report = {ok: true, events: []};
  else try { const result = run(source, {services: true, trace: true}); report = {ok: true, events: result.recording.events}; }
  catch (error) { if (!error?.code) throw error; report = {ok: false, code: error.code, position: error.position ?? 0, events: error.recording?.events || []}; }
  const told = messageBeats(report, []), {held, box, waiting} = told.state;
  const outcome = !report.ok ? 'error' : held !== null ? 'received' : waiting ? (box.length ? 'elsewhere' : 'waiting') : box.length ? 'unread' : 'nothing';
  const line = report.ok ? null : source.slice(0, report.position).split('\n').length;
  const name = report.code === 'name' ? source.slice(report.position).match(/^[A-Za-z_]\w*/)?.[0] || '' : '';
  return {...told, outcome, first: firstNumber(source), value: held ?? box[0] ?? '', code: report.code || null, position: report.position ?? null, line, name};
}
