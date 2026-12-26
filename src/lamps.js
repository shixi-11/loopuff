// The lamplighter: every number a program prints is a lamp to light, so lighting a whole
// street is a matter of repeating. The street length and the lamps wanted are game data.
import {run} from './language-runtime.js';

const upTo = count => Array.from({length: count}, (_, index) => index + 1);
export const lampLevels = Object.freeze({
  list: {streets: [6], wanted: upTo, source: 'for lamp in [1, 2, 3] {\n  lamp.log()\n}'},
  count: {streets: [12], wanted: upTo, source: 'let lamp = 1\nwhile lamp < 4 {\n  lamp.log()\n  lamp = lamp + 1\n}'},
  skip: {streets: [12], wanted: count => upTo(count).filter(lamp => lamp % 2 === 0), source: 'let lamp = 2\nwhile lamp < 13 {\n  lamp.log()\n  lamp = lamp + 1\n}'},
  back: {streets: [12], ordered: true, wanted: count => upTo(count).reverse(), source: 'let lamp = 12\nwhile lamp > 8 {\n  lamp.log()\n  lamp = lamp - 1\n}'},
  any: {streets: [12, 7], given: 'street', wanted: upTo, source: 'let lamp = 1\nwhile lamp < 13 {\n  lamp.log()\n  lamp = lamp + 1\n}'},
});
export const lampLevelIds = Object.freeze(Object.keys(lampLevels));
export const lampPrograms = Object.freeze(Object.fromEntries(lampLevelIds.map(id => [id, lampLevels[id].source])));
// The picture shows this many steps of a street; judging looks at every lamp.
const mostSteps = 40;

/** Where each lamp of a street stands, on a stage 320 wide. */
export function lampPlaces(count) {
  const gap = Math.min(36, Math.floor(253 / (count - 1)));
  return upTo(count).map(lamp => Math.round(160 + (lamp - 1 - (count - 1) / 2) * gap));
}

/** What happens on one street, step by step. The walk ends at the first number that is no lamp of it. */
function walk(level, count, events, first) {
  const steps = [], lit = [], wanted = level.wanted(count), start = level.ordered ? count : 1;
  let at = start, flip = !!level.ordered;
  const push = (kind, length, more) => steps.push({kind, length, count, lit: [...lit], from: at, to: at, flip, ...more});
  push(first ? 'rest' : 'street', first ? 400 : 1300, {value: String(count)});
  for (const event of events) {
    if (event.type === 'while' && event.value === 'false' && steps.at(-1).kind === 'light' && steps.length < mostSteps) { push('stop', 900, {start: event.start}); continue; }
    if (event.type !== 'log') continue;
    const lamp = /^\d+$/.test(event.value) ? Number(event.value) : 0;
    if (lamp < 1 || lamp > count) { push('off', 1100, {start: event.start, value: event.value}); return {steps, lit, fault: {kind: 'off', value: event.value}}; }
    if (lamp !== at) flip = lamp < at;
    const from = at; at = lamp;
    if (!lit.includes(lamp)) lit.push(lamp); else if (!steps.fault) steps.fault = {kind: 'twice', value: lamp};
    if (steps.length < mostSteps) push('light', 260 + Math.min(700, 120 * Math.abs(lamp - from)), {start: event.start, value: lamp, from, to: lamp, flip});
  }
  const extra = lit.find(lamp => !wanted.includes(lamp)), missing = wanted.filter(lamp => !lit.includes(lamp));
  const fault = !lit.length ? {kind: 'nothing'} : extra ? {kind: 'extra', value: extra} : missing.length ? {kind: 'dark', value: missing.length}
    : steps.fault || (level.ordered && lit.some((lamp, index) => lamp !== wanted[index]) ? {kind: 'order'} : null);
  return {steps, lit, fault};
}

/** Runs a program on every street of a level: how it ended and the steps the picture plays. */
export function runLamps(id, source) {
  const level = lampLevels[id], steps = [], printed = [];
  let fault = null;
  for (const [index, count] of level.streets.entries()) {
    const given = level.given ? `let ${level.given} = ${count}\n` : '';
    let events = [];
    try { if (source.replace(/\/\/.*$/gm, '').trim()) events = run(given + source, {services: true, trace: true, maxEvents: 100000}).recording.events; }
    catch (error) {
      if (!error?.code) throw error;
      const position = Math.max(0, (error.position ?? 0) - given.length);
      return {source, outcome: 'error', code: error.code, position, line: source.slice(0, position).split('\n').length, name: error.code === 'name' ? source.slice(position).match(/^[A-Za-z_]\w*/)?.[0] || '' : '', steps: [], printed: [], street: count};
    }
    const own = events.map(event => ({...event, start: (event.start ?? 0) - given.length})), street = walk(level, count, own, index === 0);
    steps.push(...street.steps); printed.push(...own.filter(event => event.type === 'log').map(event => event.value));
    if (street.fault) { fault = {...street.fault, street: count}; break; }
  }
  return {source, outcome: fault ? fault.kind : 'done', value: fault?.value ?? '', street: fault?.street ?? level.streets.at(-1), again: level.streets.length > 1 && fault?.street === level.streets[1], steps, printed, code: null, position: null, line: null, name: ''};
}
