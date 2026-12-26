// Up to three beasts and two mailboxes, drawn with the lamp artwork. Everyone stays at
// their own place; only the letters travel.
import {stage, CELL, tips, frames, paintLayers} from './lamp-art.js';
import {number, sceneSize} from './lamp-scene.js';

const BOXES = [101, 219], SEATS = {left: {x: 34, flip: false}, mid: {x: 160, flip: false}, right: {x: 286, flip: true}};
const ease = part => part * part * (3 - 2 * part);

/** Layers and numbers of one step, `ms` after it began; `clock` keeps the tails moving. */
export function teamPicture(plan, cursor, ms, clock = 0) {
  const list = [{file: 'back', x: 0, y: 0}], over = [], windows = [], rings = [];
  const step = plan?.steps[cursor], before = plan?.steps[Math.max(0, cursor - 1)], done = !step || ms >= step.length;
  const add = (to, file, x, y, extra) => to.push({file, x: Math.round(x), y: Math.round(y), ...extra});
  const glow = (x, alpha = 1) => add(list, 'ground-light', x - 58, stage.ground - 11, {alpha});
  const ring = (x, y, value, look = 0) => { add(over, 'ring', x - 24, y - 24, {sx: look * 48, sw: 48}); if (value !== '') rings.push({value: String(value), x: Math.round(x), y: Math.round(y), on: 'ring'}); };
  const beast = (name, frame, x, flip) => add(over, `beast-${name}`, flip ? x + CELL.x - CELL.w : x - CELL.x, stage.ground - CELL.y, {sx: frame * CELL.w, sw: CELL.w, flip});
  const tip = (name, frame, x, flip) => { const [tx, ty] = tips[name][frame]; return [flip ? x - tx : x + tx, stage.ground + ty]; };
  const loop = (name, shift = 0) => Math.floor(clock / 210 + shift) % frames[name];
  const sending = !done && step.kind === 'send', taking = !done && step.kind === 'receive', merging = !done && step.kind === 'merge' && ms < 500;

  const shown = sending && ms < 950 ? before.boxes : step?.boxes || [{name: '', letters: []}];
  shown.forEach((box, index) => {
    const x = BOXES[index], active = sending && index === step.box && ms < 950 || taking && step.from.includes(index) && ms < 200;
    const kind = box.letters.length ? 'lit' : active ? 'slot' : 'empty';
    if (box.letters.length) { glow(x - 6, .92 + .08 * Math.sin(clock / 900)); windows.push({value: String(box.letters[0]), x: x - 6, y: 105, on: 'window'}); }
    add(list, `box-${kind}`, x - 32, stage.ground - 86);
  });

  for (const [seat, place] of Object.entries(SEATS)) {
    const me = step?.seats[seat]; if (!me) continue;
    const {x, flip: home} = place, acting = step.seat === seat, turn = seat === 'left' ? 3 : seat === 'right' ? 9 : 0;
    if (acting && sending && ms < 950) {
      const flip = seat === 'mid' ? step.box === 0 : home, near = x + (flip ? -1 : 1) * 6 * Math.min(1, ms / 120), reach = Math.min(7, Math.floor(ms / 60)), slip = Math.floor((ms - 480) / 60), [tx, ty] = tip('put', reach, near, flip);
      beast('put', reach, near, flip);
      if (slip < 0) { ring(tx, ty, step.value); glow(tx); } else if (slip < 6) ring(tx + (flip ? -1 : 1) * slip * .7, ty, '', 2 + slip);
      continue;
    }
    if (acting && taking) {
      const [tx, ty] = tip('sit-dark', 0, x, home), way = Math.min(1, ms / (step.length - 150));
      beast('sit-dark', 0, x, home);
      // Letters that are waited for together leave at the same moment.
      step.from.forEach((index, order) => { const x0 = BOXES[index] - 9, y1 = ty - order * 27; ring(x0 + (tx - x0) * ease(way), 82 + (y1 - 82) * ease(way) - Math.sin(ease(way) * Math.PI) * (26 + order * 8), way < .12 ? '' : step.values[order], way < .12 ? 5 - Math.floor(way / .024) : 0); });
      glow(tx, ease(way)); continue;
    }
    const lights = acting && merging ? step.before : me.held.length ? me.held : me.next.length ? [{value: me.next[0]}] : [];
    const beside = shown.some((box, index) => box.letters.length && Math.abs(BOXES[index] - x) < 80);
    const name = lights.length ? 'sit-ring' : beside ? 'sit-lit' : 'sit-dark', frame = loop(name, turn), [tx, ty] = tip(name, frame, x, home), pull = acting && merging ? (ms / 500) ** 2 : 0;
    beast(name, frame, x, home);
    lights.slice().reverse().forEach((light, back) => ring(tx, ty - (lights.length - 1 - back) * 27 * (1 - pull), light.value));
    if (lights.length) glow(tx);
  }
  return {list, windows, over, rings};
}

/** Paints the moment `at` of a whole run and says which step it belongs to. */
export function paintTeam(ctx, images, plan, at, clock) {
  let cursor = 0, left = at;
  if (plan) while (cursor < plan.steps.length - 1 && left >= plan.steps[cursor].length) left -= plan.steps[cursor++].length;
  const {scale} = sceneSize; ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const {list, windows, over, rings} = teamPicture(plan, cursor, left, clock);
  paintLayers(ctx, images, list); windows.forEach(item => number(ctx, item));
  paintLayers(ctx, images, over); rings.forEach(item => number(ctx, item));
  return cursor;
}
