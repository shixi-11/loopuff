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

const short = text => text.length > 40 ? `${text.slice(0, 39)}…` : text;
/** Letters nobody took and the mailboxes somebody still waits at, once the run is over. */
export function remaining(events) {
  const letters = [], waits = new Map();
  for (const event of events) {
    if (event.reply) continue;
    if (event.type === 'send') letters.push(event);
    if (event.type === 'wait') waits.set(event.request, event.channels);
    if (event.type === 'receive') { waits.delete(event.request); for (const id of event.messages) letters.splice(letters.findIndex(letter => letter.message === id), 1); }
  }
  return {letters, waiting: waits.size, awaited: new Set([...waits.values()].flat())};
}

/** One run as beats for the picture, and how it ended. A long run moves for its first few letters only. */
export function runForTvm(source) {
  let report;
  if (!source.trim()) report = {ok: true, events: []};
  else try { const result = run(source, {services: true, trace: true, maxEvents: 8192}); report = {ok: true, events: result.recording.events}; }
  catch (error) { if (!error?.code) throw error; report = {ok: false, code: error.code, position: error.position ?? 0, events: error.recording?.events || []}; }
  const told = messageBeats(report, []), {held, box} = told.state, {letters, waiting, awaited} = remaining(report.events);
  const outcome = !report.ok ? 'error' : held !== null ? 'received' : waiting ? (!letters.length ? 'waiting' : letters.some(letter => awaited.has(letter.channel)) ? 'unmatched' : 'elsewhere') : letters.length ? 'unread' : 'nothing';
  const left = letters.slice(0, 3).map(letter => short(letter.value)).join(', ') + (letters.length > 3 ? ' …' : '');
  const line = report.ok ? null : source.slice(0, report.position).split('\n').length;
  const name = report.code === 'name' ? source.slice(report.position).match(/^[A-Za-z_]\w*/)?.[0] || '' : '';
  return {...told, beats: told.beats.length > 8 ? told.beats.slice(0, 3) : told.beats, outcome, first: firstNumber(source), value: held !== null ? short(held) : left, left, waiting, printed: told.state.shown, code: report.code || null, position: report.position ?? null, line, name};
}
