// A street of lamps, drawn on the same dots as the lamp artwork. The beast carries the
// light on its tail and lights a lamp by standing beside it.
import {stage, CELL, tips, frames, paintLayers} from './lamp-art.js';
import {number, sceneSize} from './lamp-scene.js';
import {lampPlaces} from './lamps.js';

const foot = 121, head = 47;
const ease = part => part * part * (3 - 2 * part);

function lamp(ctx, x, lit, wanted) {
  const dot = (left, top, wide, high, colour) => { ctx.fillStyle = colour; ctx.fillRect(x + left, top, wide, high); };
  if (lit) for (const [reach, alpha] of [[13, .10], [9, .16], [6, .26]]) { ctx.globalAlpha = alpha; dot(-reach, head - reach + 6, reach * 2 + 1, reach * 2 - 1, '#ffb347'); dot(-reach + 3, head - reach + 3, reach * 2 - 5, reach * 2 + 5, '#ffb347'); }
  ctx.globalAlpha = 1;
  dot(0, head + 11, 1, foot - head - 11, lit ? '#9b7a45' : '#5c8a8c'); dot(1, head + 11, 1, foot - head - 11, '#17333b');
  dot(-1, foot - 5, 4, 3, '#2c5259'); dot(-2, foot - 2, 6, 2, '#41686c');
  dot(-1, head - 3, 3, 1, '#5c8a8c'); dot(-3, head - 2, 7, 2, lit ? '#c8a263' : '#5c8a8c');
  dot(-3, head, 7, 9, lit ? '#ffcc68' : '#0f2630'); dot(-3, head, 1, 9, lit ? '#d6782c' : '#41686c'); dot(3, head, 1, 9, lit ? '#d6782c' : '#41686c');
  if (lit) { dot(-1, head + 2, 3, 5, '#fff0c8'); } else if (wanted) dot(0, head + 4, 1, 1, '#ffcc68');
  dot(-2, head + 9, 5, 2, lit ? '#c8a263' : '#2c5259');
}

/** Paints the moment `at` of a run; without one the beast waits at its first lamp. */
export function paintLamps(ctx, images, plan, at, clock) {
  let cursor = 0, left = at;
  while (cursor < plan.steps.length - 1 && left >= plan.steps[cursor].length) left -= plan.steps[cursor++].length;
  const step = plan.steps[cursor], places = lampPlaces(step.count), wanted = plan.wanted(step.count), {scale} = sceneSize;
  const way = step.from === step.to ? 1 : Math.min(1, left / (step.length - 160)), walking = way < 1, arrived = step.kind !== 'light' || left >= step.length - 160;
  const lit = arrived ? step.lit : step.lit.slice(0, step.lit.at(-1) === step.value ? -1 : undefined);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const glow = (x, alpha = 1) => ({file: 'ground-light', x: Math.round(x - 58), y: stage.ground - 11, alpha});
  paintLayers(ctx, images, [{file: 'back', x: 0, y: 0}, ...lit.map(item => glow(places[item - 1], .55))]);
  places.forEach((x, index) => lamp(ctx, x, lit.includes(index + 1), wanted.includes(index + 1)));
  // Where numbers stand close together every other one is enough, the wanted ones first.
  places.forEach((x, index) => number(ctx, {value: String(index + 1), x, y: 149, on: wanted.includes(index + 1) ? 'lamp' : 'dim'}));
  const name = walking ? 'walk' : step.kind === 'off' ? 'refuse' : 'sit-ring';
  const frame = walking ? Math.floor(left / 95) % frames.walk : name === 'refuse' ? Math.min(9, Math.floor(left / 90)) : Math.floor(clock / 210) % frames['sit-ring'];
  const [tx, ty] = tips[name][frame], side = step.flip ? -1 : 1, spot = places[step.from - 1] + (places[step.to - 1] - places[step.from - 1]) * ease(way);
  const x = Math.round(spot - side * (walking ? 31 : 27)), fresh = step.kind === 'street' ? Math.min(1, left / 700) : 1;
  paintLayers(ctx, images, [glow(x + side * tx), {file: `beast-${name}`, x: step.flip ? x + CELL.x - CELL.w : x - CELL.x, y: stage.ground - CELL.y, sx: frame * CELL.w, sw: CELL.w, flip: step.flip}, {file: 'ring', x: Math.round(x + side * tx) - 24, y: Math.round(stage.ground + ty) - 24, sx: 0, sw: 48}]);
  const carried = step.kind === 'light' ? step.value : step.kind === 'off' && /^-?\d{1,3}$/.test(step.value) ? step.value : '';
  if (carried !== '') number(ctx, {value: String(carried), x: Math.round(x + side * tx), y: Math.round(stage.ground + ty), on: 'ring'});
  if (fresh < 1) { ctx.globalAlpha = 1 - fresh; ctx.fillStyle = '#071722'; ctx.fillRect(0, 0, stage.width, stage.height); ctx.globalAlpha = 1; }
}
