// Reads one recorded run of the pet program as a list of letters: who asked for
// what on which line, which part of the pet took it, what changed, what it said.

const plain = data => data?.kind === 'map' ? Object.fromEntries(data.entries) : data;

/**
 * `base` is where the learner's program starts in the whole source. Spans of
 * `asked` and of beats marked `mine` count from there. `pet` is a pair of line
 * numbers in the pet's own code, which stay put when its numbers change.
 */
export function readLetters(result, base, front) {
  const {events} = result.recording, letters = [], beats = [], calls = new Map();
  const channelOf = name => events.find(event => event.type === 'channel' && event.name === name)?.channel;
  const box = channelOf('pet'), home = channelOf('home'), today = channelOf('today'), mail = result.states.filter(state => state.name === 'pet');
  const homes = result.states.filter(state => state.name === 'home').map(state => plain(state.data));
  const own = event => event.start >= base;
  const mine = event => ({start: event.start - base, end: event.end - base}), pets = event => ({start: event.start, end: event.end});
  const lineAt = position => front.slice(0, position).split('\n').length - 1, lines = span => [lineAt(span.start), lineAt(span.end - 1)];
  const answering = (letter, event) => letter.after && letter.answer === null && letter.taken.start < event.start && letter.taken.end >= event.end;
  let current = homes.shift(), holder = null, posted = 0;
  for (const event of events) {
    if (event.type === 'call') calls.set(event.invocation, event);
    if (event.type === 'send' && event.channel === box) {
      const data = mail[posted++].data, items = data?.kind === 'tuple' ? data.items : [data];
      const line = own(event) ? event : calls.get(event.context);
      const words = items.filter(item => item?.kind !== 'channel');
      const letter = {message: event.message, words, asked: line && own(line) ? mine(line) : null, taken: null, answer: null, before: null, after: null};
      letters.push(letter);
      beats.push({type: 'send', letter, mine: letter.asked});
    } else if (event.type === 'receive' && event.channels[0] === box && !own(event)) {
      const letter = letters.find(item => item.message === event.messages[0]);
      if (letter) letter.taken = pets(event);
    } else if (event.type === 'receive' && event.channels.includes(home) && !own(event)) {
      // The state has one copy, so whoever holds it is the only letter at work.
      holder = letters.find(item => item.taken && !item.before && item.taken.start < event.start && item.taken.end >= event.end) || null;
      if (holder) { holder.before = current; beats.push({type: 'take', letter: holder, pet: lines(holder.taken)}); }
    } else if (event.type === 'send' && event.channel === home && homes.length && holder) {
      current = holder.after = homes.shift(); beats.push({type: 'keep', letter: holder, pet: lines(event)}); holder = null;
    } else if (event.type === 'send' && event.channel !== today && !own(event) && letters.some(item => answering(item, event))) {
      const letter = letters.find(item => answering(item, event));
      letter.answer = event.value; beats.push({type: 'answer', letter, pet: lines(event)});
    } else if (event.type === 'log' && own(event)) beats.push({type: 'log', value: event.value, mine: mine(event)});
  }
  // No answer: nobody waits for such a letter, or the four letters of this run are used up.
  for (const letter of letters) if (letter.answer === null) letter.missing = letter.taken ? 'limit' : 'nobody';
  return {letters, beats, end: current};
}
