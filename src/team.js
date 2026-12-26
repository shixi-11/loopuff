// Four small programs in which helpers share work by letters, and who does what in each.
// The page shows language rules; the helpers are lines of a program and nothing more.
import {run} from './language-runtime.js';
import {remaining} from './tvm.js';

export const teamPrograms = Object.freeze({
  share: 'let ticket, room\nticket ! 80\nroom ! 120\n?(a <- ticket & b <- room) (a + b).log()',
  wait: 'let ticket, room\nticket ! 80\n?(a <- ticket & b <- room) (a + b).log()',
  once: 'let job\njob ! 7\n?(a <- job) a.log()\n?(b <- job) b.log()',
  limit: 'let ask\nask ! 80\nlet safe in {\n  safe ! 500\n  ?(n <- ask & all <- safe) {\n    if n < 0 or n > 100 then all.log()\n    else (all - n).log()\n  }\n}',
});
export const teamProgramIds = Object.freeze(Object.keys(teamPrograms));
const times = {send: 1250, receive: 950, wait: 900, merge: 800, branch: 1000, log: 900};
const short = text => text.length > 40 ? `${text.slice(0, 39)}…` : text;

/** The statements of the outermost level, each with where it starts and ends. */
export function statements(source) {
  const list = [];
  let depth = 0, from = 0, at = 0;
  for (const line of source.split('\n')) {
    if (!depth && !/^\s*else\b/.test(line)) from = at;
    for (const char of line) depth += '({['.includes(char) ? 1 : ')}]'.includes(char) ? -1 : 0;
    at += line.length + 1;
    if (depth <= 0) { depth = 0; const last = list.at(-1); if (last?.from === from) last.to = at; else if (line.trim()) list.push({from, to: at}); }
  }
  return list;
}

/**
 * Who sits where: whoever collects letters sits in the middle, a second one on the right,
 * and whoever only sends sits at the outer side of the mailbox it sends to.
 * Null when the program needs more places than the picture has.
 */
export function teamPlan(source, events) {
  const boxes = events.filter(event => event.type === 'channel').map(event => ({id: event.channel, name: event.name, letters: []}));
  if (!boxes.length || boxes.length > 2) return null;
  const seats = {}, of = new Map(), blocks = statements(source);
  const block = event => blocks.find(item => event.start >= item.from && event.start < item.to);
  const known = ['channel', 'send', 'wait', 'receive', 'received-names', 'calculate', 'branch', 'log'];
  if (events.some(event => !known.includes(event.type))) return null;
  const collects = events.filter(event => ['wait', 'receive'].includes(event.type)).map(block);
  for (const item of [...new Set(collects)]) { const seat = ['mid', 'right'].find(name => !seats[name]); if (!item || !seat) return null; seats[seat] = {held: [], next: []}; of.set(item, seat); }
  const taken = new Set(of.values());
  for (const event of events) if (event.type === 'send') {
    const item = block(event), box = boxes.findIndex(entry => entry.id === event.channel);
    if (!item) return null;
    if (!of.has(item)) {
      const seat = box ? 'right' : 'left';
      if (taken.has(seat)) return null;
      seats[seat] ??= {held: [], next: []}; of.set(item, seat);
    }
    const seat = of.get(item); if (seat === 'left' && box || seat === 'right' && !box) return null;
    seats[seat].next.push(event.value);
  }
  let state = {boxes, seats};
  const steps = [{kind: 'rest', length: 400, ...structuredClone(state)}];
  for (const event of events) {
    if (['channel', 'received-names'].includes(event.type)) continue;
    const seat = of.get(block(event)); if (!seat) return null;
    state = structuredClone(state);
    const me = state.seats[seat], box = id => state.boxes.find(item => item.id === id), step = {kind: event.type, seat, start: event.start};
    if (event.type === 'send') { box(event.channel).letters.push(event.value); me.next.shift(); Object.assign(step, {value: event.value, box: state.boxes.indexOf(box(event.channel))}); }
    if (event.type === 'receive') {
      me.held = event.values.map(value => ({value})); Object.assign(step, {values: event.values, from: event.channels.map(id => state.boxes.indexOf(box(id)))});
      event.channels.forEach((id, index) => { const letters = box(id).letters; letters.splice(letters.indexOf(event.values[index]), 1); });
    }
    if (event.type === 'calculate') {
      const used = [];
      for (const value of [event.left, event.right]) { const index = me.held.findIndex((light, index) => light.value === value && !used.includes(index)); if (index >= 0) used.push(index); }
      if (!used.length || !/^-?\d+$/.test(event.value)) continue;
      Object.assign(step, {kind: 'merge', value: event.value, before: me.held}); me.held = [{value: event.value}, ...me.held.filter((_, index) => !used.includes(index))];
    }
    if (event.type === 'wait') step.count = event.channels.length;
    if (event.type === 'log') { step.value = event.value; me.held = me.held.some(light => light.value === event.value) ? [{value: event.value}] : me.held; }
    steps.push({...step, length: times[step.kind], ...state});
  }
  return {steps, names: boxes.map(item => item.name)};
}

/** One run: how it ended, who spoke last, and the picture's steps when it has room for them. */
export function runTeam(source) {
  let report;
  if (!source.trim()) report = {ok: true, events: [], logs: [], waiting: 0};
  else try { const result = run(source, {services: true, trace: true, maxEvents: 2048}); report = {ok: true, events: result.recording.events, logs: result.logs, waiting: result.waiting}; }
  catch (error) { if (!error?.code) throw error; report = {ok: false, code: error.code, position: error.position ?? 0, events: [], logs: [], waiting: 0}; }
  const plan = report.ok ? teamPlan(source, report.events) : null, steps = plan?.steps || [];
  const left = remaining(report.events).letters.map(letter => short(letter.value));
  const outcome = !report.ok ? 'error' : report.logs.length ? 'done' : report.waiting ? 'waiting' : left.length ? 'unread' : 'nothing';
  return {
    source, plan, outcome, printed: report.logs.map(short), value: short(report.logs.at(-1) ?? ''), left: left.slice(0, 3).join(', ') + (left.length > 3 ? ' …' : ''),
    speaker: steps.findLast(step => step.kind === 'log')?.seat ?? '', idle: [...new Set(steps.filter(step => step.kind === 'wait').map(step => step.seat))].filter(seat => !steps.some(step => step.kind === 'receive' && step.seat === seat)),
    code: report.code || null, position: report.position ?? null, line: report.ok ? null : source.slice(0, report.position).split('\n').length,
    name: report.code === 'name' ? source.slice(report.position).match(/^[A-Za-z_]\w*/)?.[0] || '' : '',
  };
}
