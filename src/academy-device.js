// A workshop copy of the handheld: same cartridges, same shell and timing, but
// the rules, the key wiring and the autopilot are supplied by the lesson page.
import {playSound, gameCue, summarizeWorld} from './sfx.js';
import {cartridges, gameCommands} from './handheld.js';
import {arcadeTickUs, arcadeActionCooldown} from './arcade-protocol.js';
import {createStrategyRun} from './arena.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const tick = arcadeTickUs / 1000000;
const keyNames = ['left', 'right', 'up', 'down', 'a', 'b'];
const keyboard = {ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4, a: 1, A: 1, d: 2, D: 2, w: 3, W: 3, s: 4, S: 4, z: 5, Z: 5, ' ': 5, x: 6, X: 6};

/** Key number (1 ←, 2 →, 3 ↑, 4 ↓, 5 A, 6 B) to the command the real handheld sends. */
export function machineWiring(cart, key) {
  const name = keyNames[key - 1];
  const command = name === 'a' || name === 'b' ? cart.physical[name] : gameCommands[name];
  return command === null || command === undefined ? [] : [command];
}

export function mountAcademyDevice(root, {game, text, gameName, getRules = () => undefined, wiring = null, onRecord = null, onError = () => {}, onEnd = () => {}, seed = 2741}) {
  const cart = cartridges.find(item => item.id === game);
  root.innerHTML = `<section class="handheld-device academy-device" aria-label="${esc(text.device)}"><div class="handheld-top"><span>LOOPUFF</span><i aria-hidden="true"></i><span>TOLANG</span></div><div class="handheld-bezel"><div class="handheld-screen-top"><span>${esc(gameName)}</span><span data-device-mode></span></div><canvas class="handheld-screen" width="320" height="240" tabindex="0" aria-label="${esc(text.screen)}"></canvas><div class="handheld-screen-bottom"><span data-device-state role="status"></span><span>${esc(text.score)} <bdi data-device-score dir="ltr">0</bdi></span></div></div><div class="handheld-buttons"><div class="handheld-dpad"><button type="button" data-key="3" class="pad-up" aria-label="${esc(text.keys[2])}">↑</button><button type="button" data-key="1" class="pad-left" aria-label="${esc(text.keys[0])}">←</button><span aria-hidden="true"></span><button type="button" data-key="2" class="pad-right" aria-label="${esc(text.keys[1])}">→</button><button type="button" data-key="4" class="pad-down" aria-label="${esc(text.keys[3])}">↓</button></div><div class="handheld-ab"><button type="button" data-key="5">A</button><button type="button" data-key="6">B</button></div></div><p class="handheld-button-help">${esc(text.keysHelp)}</p><div class="handheld-system"><button type="button" data-device="start">${esc(text.start)}</button><button type="button" data-device="pause">${esc(text.pause)}</button><button type="button" data-device="restart">${esc(text.restart)}</button></div></section>`;
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  let world = cart.create(seed), status = 'ready', currentSeed = seed, raf = 0, last = 0, accumulator = 0, disposed = false, dirty = true;
  let held = new Set(), pending = [], cooldown = 0, queue = [], stream = [], streamClock = 0, autopilot = null, message = '';

  const state = () => world.over ? (world.won ? 'won' : 'over') : status;
  function paint() {
    if (disposed) return;
    const world_ = autopilot ? autopilot.session.world : world;
    root.querySelector('[data-device-score]').textContent = world_.score ?? 0;
    root.querySelector('[data-device-state]').textContent = message || text.states[autopilot ? (autopilot.error ? 'paused' : autopilot.done ? (world_.won ? 'won' : 'over') : 'running') : state()];
    root.querySelector('[data-device-mode]').textContent = autopilot ? text.autopilot : '';
    cart.draw(ctx, world_, 320, 240);
    dirty = false;
  }
  function fail(error) { status = 'paused'; held.clear(); pending = []; queue = []; stream = []; message = text.states.paused; onError(error); dirty = true; }
  /** Physical key → command numbers (wired by the learner where provided) → cartridge actions. */
  function press(key) {
    let commands;
    try { commands = wiring ? wiring(key) : machineWiring(cart, key); }
    catch (error) { fail(error); return []; }
    const invalid = commands.find(command => !Object.hasOwn(cart.actions, command));
    if (invalid !== undefined) { fail({code: 'command', command: invalid}); return []; }
    onRecord?.(commands);
    return commands.map(command => cart.actions[command]);
  }
  function begin(fresh) {
    autopilot = null; message = '';
    if (fresh || world.over) { currentSeed++; world = cart.create(currentSeed); }
    status = 'running'; accumulator = 0; queue = []; cooldown = 0; dirty = true; canvas.focus({preventScroll: true});
  }
  function frame() {
    if (autopilot) { if (!autopilot.done) autopilot.step(); else if (autopilot.error && !message) { message = text.states.paused; onError(autopilot.error); } dirty = true; return; }
    if (stream.length && status === 'running') {
      streamClock += tick;
      if (streamClock >= .12 - 1e-9) { streamClock = 0; const command = stream.shift(); pending.push(...(Object.hasOwn(cart.actions, command) ? [cart.actions[command]] : (fail({code: 'command', command}), []))); }
    }
    if (status !== 'running') { pending = []; return; }
    let actions = pending.splice(0);
    if (cart.discrete) {
      queue.push(...actions); if (cooldown > 0) cooldown--;
      actions = cooldown === 0 && queue.length ? [queue.shift()] : [];
      if (actions.some(action => action !== 0)) cooldown = arcadeActionCooldown;
    } else {
      for (const key of held) actions.push(...heldActions.get(key) || []);
      actions = [...new Set(actions)].filter(action => action !== 0).slice(0, 4);
    }
    try { const before = summarizeWorld(world); world = cart.step(world, tick, actions, getRules()) ?? world; const cue = gameCue(before, summarizeWorld(world)); if (cue) playSound(cue); }
    catch (error) { fail(error); return; }
    if (world.over) { status = 'ended'; onEnd(world); }
    dirty = true;
  }
  const heldActions = new Map();
  function down(key) {
    if (autopilot) autopilot = null;
    if (status !== 'running') begin(false);
    const actions = press(key);
    if (status !== 'running') return;
    pending.push(...actions);
    if (!cart.discrete) { held.add(key); heldActions.set(key, actions); }
  }
  function up(key) { held.delete(key); heldActions.delete(key); }
  function loop(now) {
    if (disposed) return;
    const dt = last ? Math.max(0, Math.min((now - last) / 1000, .05)) : 0; last = now;
    if (!document.hidden) { accumulator += dt; while (accumulator >= tick - 1e-9) { accumulator -= tick; frame(); } } else accumulator = 0;
    if (dirty) paint();
    raf = requestAnimationFrame(loop);
  }
  const onPointer = event => { const button = event.target.closest('[data-key]'); if (!button) return; event.preventDefault(); button.setPointerCapture?.(event.pointerId); down(Number(button.dataset.key)); button.dataset.held = String(button.dataset.key); };
  const onRelease = event => { const button = event.target.closest?.('[data-key]'); if (button) up(Number(button.dataset.key)); else { held.clear(); heldActions.clear(); } };
  const onClick = event => {
    const control = event.target.closest('[data-device]'); if (control) {
      if (control.dataset.device === 'start') begin(false);
      if (control.dataset.device === 'restart') begin(true);
      if (control.dataset.device === 'pause') { if (autopilot) autopilot = null; status = status === 'running' ? 'paused' : status; held.clear(); }
      dirty = true; return;
    }
    const key = event.target.closest('[data-key]'); if (key && event.detail === 0) { down(Number(key.dataset.key)); up(Number(key.dataset.key)); }
  };
  const onKey = event => {
    const key = keyboard[event.key]; if (!key) return;
    if (event.type === 'keyup') { up(key); return; }
    if (document.activeElement !== canvas) return;
    event.preventDefault(); if (!event.repeat) down(key);
  };
  const onHidden = () => { if (document.hidden && status === 'running') { status = 'paused'; held.clear(); dirty = true; } };
  root.addEventListener('pointerdown', onPointer); root.addEventListener('pointerup', onRelease); root.addEventListener('pointercancel', onRelease); root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey); document.addEventListener('keyup', onKey); document.addEventListener('visibilitychange', onHidden);
  raf = requestAnimationFrame(loop);
  return {
    /** Fresh game with the current rules; used after a rule changes. */
    restart() { autopilot = null; message = ''; currentSeed++; world = cart.create(currentSeed); status = 'ready'; held.clear(); queue = []; stream = []; dirty = true; },
    /** Plays command numbers in order on a fresh game, like the handheld console. */
    replay(commands) { begin(true); stream = [...commands]; streamClock = .12; },
    /** Lets a strategy play a fresh game on screen. */
    watch(source, watchSeed = currentSeed + 1) { currentSeed = watchSeed; message = ''; autopilot = createStrategyRun(game, source, watchSeed); dirty = true; },
    resume() { message = ''; if (status === 'paused') status = 'running'; dirty = true; },
    dispose() { disposed = true; cancelAnimationFrame(raf); root.removeEventListener('pointerdown', onPointer); root.removeEventListener('pointerup', onRelease); root.removeEventListener('pointercancel', onRelease); root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); document.removeEventListener('keyup', onKey); document.removeEventListener('visibilitychange', onHidden); }
  };
}
