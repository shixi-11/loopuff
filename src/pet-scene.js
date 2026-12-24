// The pet beside its mailbox. A letter is a small light: it drops into the slot,
// the window lights while the letter waits, and goes dark when the pet takes it.
const moves = {
  feed: {file: 'eat', frames: 19, ms: 110}, play: {file: 'play', frames: 19, ms: 95}, rest: {file: 'rest', frames: 23, ms: 130},
  power: {file: 'power', frames: 21, ms: 105}, agility: {file: 'agility', frames: 17, ms: 85}, stamina: {file: 'stamina', frames: 23, ms: 80},
  refuse: {file: 'refuse', frames: 15, ms: 110},
};
export const moveLasts = name => moves[name].frames * moves[name].ms;
/** The movement that shows a letter's answer; a look or the clock moves nothing. */
export const moveOf = letter => {
  const [kind, what] = letter.words;
  if (kind === 'look' || kind === 'away') return null;
  const name = kind === 'train' ? what : kind;
  return ['ok', 'max'].includes(letter.answer) && Object.hasOwn(moves, name) ? name : 'refuse';
};
export const petStage = Object.freeze({width: 170, height: 104});
const ground = 92, box = 36, pet = 106, slot = [36, 41], idleMs = {happy: 225, calm: 275, low: 325, sleep: 375}, rows = ['happy', 'calm', 'low', 'sleep'];
const files = {idle: 'pet-lamp', empty: 'pet/box-empty', lit: 'pet/box-lit', ...Object.fromEntries(Object.values(moves).map(({file}) => [file, `pet/${file}`]))};

/** Draws on one canvas that the page may move around. `ready` runs once when every picture is there. */
export function createPetScene({still = false, ready = () => {}} = {}) {
  const canvas = document.createElement('canvas'), images = {};
  canvas.width = petStage.width; canvas.height = petStage.height; canvas.className = 'pet-scene';
  const context = canvas.getContext('2d');
  let state = 'calm', move = null, began = 0, letter = null, lit = false, frame = 0, left = Object.keys(files).length;
  const put = (name, x, y, {column = 0, row = 0, width, height} = {}) => {
    const image = images[name], w = width || image.width, h = height || image.height;
    context.drawImage(image, column * w, row * h, w, h, x, y, w, h);
  };
  function paint(now) {
    context.clearRect(0, 0, petStage.width, petStage.height);
    put(lit ? 'lit' : 'empty', box - 32, ground - 86);
    if (move && now - began >= moveLasts(move)) move = null;
    if (move) put(moves[move].file, pet - 60, ground - 80, {column: Math.floor((now - began) / moves[move].ms), width: 128});
    else put('idle', pet - 44, ground - 80, {column: still ? 0 : Math.floor(now / idleMs[state]) % 16, row: rows.indexOf(state), width: 96, height: 96});
    if (letter !== null) {
      const t = Math.min(1, (now - letter) / 460);
      for (let tail = 5; tail >= 0; tail--) {
        const at = Math.max(0, t - tail * .05), x = Math.round(slot[0] + 34 * (1 - at) ** 2), y = Math.round(slot[1] * at * at), size = tail < 2 ? 3 : 2;
        context.globalAlpha = 1 - tail / 6; context.fillStyle = tail ? '#eea040' : '#fff0be'; context.fillRect(x, y, size, size);
      }
      context.globalAlpha = 1; if (t === 1) { letter = null; lit = true; }
    }
    if (!still) frame = requestAnimationFrame(paint);
  }
  const refresh = () => { if (still && left === 0) paint(0); };
  for (const [name, file] of Object.entries(files)) {
    const image = images[name] = new Image();
    image.onload = () => { if (--left === 0) { if (still) paint(0); else frame = requestAnimationFrame(paint); ready(); } };
    image.src = new URL(`../assets/${file}.webp?v=1`, import.meta.url).href;
  }
  return {
    canvas,
    get ready() { return left === 0; },
    rest(next) { state = next; refresh(); },
    send() { if (still) { lit = true; refresh(); } else letter = performance.now(); },
    take() { letter = null; lit = false; refresh(); },
    act(name) { if (!still && left === 0) { move = name; began = performance.now(); } },
    calm() { move = null; letter = null; lit = false; refresh(); },
    dispose() { cancelAnimationFrame(frame); },
  };
}
