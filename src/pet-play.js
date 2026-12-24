// Shows a recorded care run: the learner's line, the pet's lines, the movement
// and the numbers change together, one letter after another.
import {pixelIcon} from './pixel-icons.js';
import {careStarter} from './pet.js';
import {moveOf, moveLasts} from './pet-scene.js';

export const careExamples = Object.freeze({
  send: careStarter,
  wait: 'let a = tell("feed")\nlet b = tell("play")\nlet c = tell("rest")',
  decide: 'let a = train("power")\nif a == "tired" then {\n  let b = tell("rest")\n  b.log()\n}',
  lost: 'let a = tell("fly")\na.log()',
});

const esc = value => String(value).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const parts = /(\/\/.*$)|("[^"\n]*")|\b(let|in|if|then|else|fn|sync|return|for|while|not|and|or|cont)\b/g;
const words = line => {
  let from = 0, html = '';
  for (const match of line.matchAll(parts)) {
    html += esc(line.slice(from, match.index)) + `<span class="${match[1] ? 'note' : match[2] ? 'text' : 'key'}">${esc(match[0])}</span>`;
    from = match.index + match[0].length;
  }
  return html + esc(line.slice(from));
};
/** Source as rows that can be lit. `marks` puts a short answer after a line. */
export const codeRows = (source, marks = []) => source.split('\n').map((line, index) => `<span class="pet-line" data-line="${index}">${words(line) || ' '}${marks.filter(mark => mark.line === index).map(mark => `<em>${mark.icon ? pixelIcon(mark.icon) : esc(mark.text)}</em>`).join('')}</span>`).join('');

export const lineAt = (source, position) => source.slice(0, position).split('\n').length - 1;
const linesOf = (source, span) => span && [lineAt(source, span.start), lineAt(source, Math.max(span.start, span.end - 1))];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * `view` is the page: mine(lines), pets(lines), marks(list), numbers(pet), box({mail, turns}), say(kind, letter), printed(list).
 * `alive` turns false when the learner edits, stops or leaves; the rest is then skipped.
 */
export async function playCare({beats, pet, source, view, scene, alive, wait = pause, clock = () => performance.now(), still = false}) {
  const mail = [], marks = [], printed = [];
  let turns = 4, state = pet, until = 0;
  const rest = ms => wait(still ? Math.min(ms, 350) : ms), name = letter => letter.words.join(' ');
  view.box({mail, turns});
  for (const beat of beats) {
    if (!alive()) return false;
    const {letter} = beat;
    if (beat.type === 'send') {
      view.mine(linesOf(source, beat.mine)); mail.push(name(letter)); view.box({mail, turns}); view.say('send', letter);
      scene?.send(); await rest(700);
    } else if (beat.type === 'take') {
      const move = moveOf(letter), lasts = move ? moveLasts(move) : 500;
      mail.splice(mail.indexOf(name(letter)), 1); if (move) turns--;
      view.pets(beat.pet); view.box({mail, turns}); view.say('take', letter);
      scene?.take(); if (move) scene?.act(move);
      until = clock() + lasts; await rest(lasts * .6);
    } else if (beat.type === 'keep') {
      state = {...state, ...letter.after}; view.numbers(state);
      await rest(Math.max(200, until - clock()));
    } else if (beat.type === 'answer') {
      const asked = linesOf(source, letter.asked);
      if (asked && letter.words[0] !== 'look') marks.push({line: asked[1], text: `"${letter.answer}"`});
      view.marks(marks); view.mine(asked); await rest(400);
    } else if (beat.type === 'log') { view.mine(linesOf(source, beat.mine)); printed.push(beat.value); view.printed(printed); await rest(400); }
  }
  return alive();
}
