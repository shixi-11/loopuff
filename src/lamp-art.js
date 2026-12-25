// The artwork of the mailbox lessons: one lamp, and the lamp is the message.
// Give it a state and a time and it says which layers to draw. Stage 320 x 160.
// Numbers are not part of the art; `text` lists where they belong.
export const stage = {width: 320, height: 160, ground: 132};
export const box = {x: 216, slot: [207, 82], window: [210, 105]};
export const CELL = {w: 128, h: 104, x: 50, y: 92}, PUT_X = 159, SIT_X = 148;
export const HOME_X = 62;
/** Walking pace, the same from anywhere on the stage. */
export const walkTime = from => Math.round(Math.abs(PUT_X - from) * 10.5);
export const frames = {walk: 8, put: 8, 'walk-dark': 8, 'sit-dark': 16, 'sit-lit': 16, 'sit-ring': 16, refuse: 10};
/** Centre of the ring for each frame, counted from the point the beast stands on. */
export const tips = {
  'walk': [[31.5,-47.8],[33.0,-47.8],[33.7,-47.8],[33.0,-47.8],[31.5,-47.8],[30.0,-47.8],[29.3,-47.8],[30.0,-47.8]],
  'put': [[31.5,-47.8],[32.4,-48.1],[34.7,-48.9],[37.9,-50.0],[41.3,-51.2],[44.5,-52.4],[46.8,-53.2],[47.7,-53.5]],
  'walk-dark': [[31.5,-47.8],[33.0,-47.8],[33.7,-47.8],[33.0,-47.8],[31.5,-47.8],[30.0,-47.8],[29.3,-47.8],[30.0,-47.8]],
  'sit-dark': [[27.0,-51.3],[28.1,-51.3],[29.0,-51.3],[29.7,-51.3],[29.9,-51.3],[29.7,-51.3],[29.0,-51.3],[28.1,-51.3],[27.0,-51.3],[25.9,-51.3],[25.0,-51.3],[24.3,-51.3],[24.1,-51.3],[24.3,-51.3],[25.0,-51.3],[25.9,-51.3]],
  'sit-lit': [[27.0,-51.3],[28.1,-51.3],[29.0,-51.3],[29.7,-51.3],[29.9,-51.3],[29.7,-51.3],[29.0,-51.3],[28.1,-51.3],[27.0,-51.3],[25.9,-51.3],[25.0,-51.3],[24.3,-51.3],[24.1,-51.3],[24.3,-51.3],[25.0,-51.3],[25.9,-51.3]],
  'sit-ring': [[27.0,-51.3],[28.1,-51.3],[29.0,-51.3],[29.7,-51.3],[29.9,-51.3],[29.7,-51.3],[29.0,-51.3],[28.1,-51.3],[27.0,-51.3],[25.9,-51.3],[25.0,-51.3],[24.3,-51.3],[24.1,-51.3],[24.3,-51.3],[25.0,-51.3],[25.9,-51.3]],
  'refuse': [[27.0,-51.3],[27.6,-50.0],[29.1,-46.4],[31.3,-41.2],[34.0,-35.0],[36.8,-28.6],[39.4,-22.4],[41.6,-17.2],[43.2,-13.6],[43.7,-12.3]]
};
export const files = ['back', 'ground-light', 'ring', 'box-empty', 'box-lit', 'box-slot', ...Object.keys(frames).map(name => `beast-${name}`)];
/** How long each state takes in milliseconds; null means it loops. */
export const lasts = {put: 1900, waiting: null, nothing: null, take: 1500, taken: null, wrong: 1300};

const clamp = value => Math.max(0, Math.min(1, value));
/** `from` is where a walk begins, `inside` a number already lying in the box. */
export function draw(state, ms, {value = '', from = -70, inside = ''} = {}) {
  const list = [{file: 'back', x: 0, y: 0}], text = [];
  const at = (file, x, y, extra) => list.push({file, x: Math.round(x), y: Math.round(y), ...extra});
  const boxAt = (kind, alpha = 1) => at(`box-${kind}`, box.x - 32, stage.ground - 86, {alpha});
  const light = (x, alpha = 1, y = stage.ground) => at('ground-light', x - 58, y - 11, {alpha});
  const beast = (name, frame, x, alpha = 1) => at(`beast-${name}`, x - CELL.x, stage.ground - CELL.y, {sx: frame * CELL.w, sw: CELL.w, alpha});
  const ring = (cx, cy, frame = 0, show = true) => { at('ring', cx - 24, cy - 24, {sx: frame * 48, sw: 48}); if (show && value !== '') text.push({value: String(value), x: Math.round(cx), y: Math.round(cy), on: 'ring'}); };
  const held = (name, frame, x, look = 0) => { const [tx, ty] = tips[name][frame]; return () => ring(x + tx, stage.ground + ty, look); };
  const loop = (name, step) => Math.floor(ms / step) % frames[name];
  const inWindow = () => { const seen = inside !== '' ? inside : value; if (seen !== '') text.push({value: String(seen), x: box.window[0], y: box.window[1], on: 'window'}); };

  const other = () => { if (inside !== '') { boxAt('lit'); text.push({value: String(inside), x: box.window[0], y: box.window[1], on: 'window'}); } };

  if (state === 'home') {
    const frame = loop('sit-ring', 210); light(HOME_X + tips['sit-ring'][frame][0]); boxAt('empty'); beast('sit-ring', frame, HOME_X); held('sit-ring', frame, HOME_X)();
  } else if (state === 'arrive') {
    const x = from + (PUT_X - from) * clamp(ms / walkTime(from)), frame = loop('walk', 95);
    light(x + 30); boxAt('empty'); other(); beast('walk', frame, x); held('walk', frame, x)();
  } else if (state === 'come') {
    const x = from + (SIT_X - from) * clamp(ms / walkTime(from)), frame = loop('walk-dark', 95);
    boxAt('empty'); other(); beast('walk-dark', frame, x);
  } else if (state === 'put') {
    const reach = Math.min(7, Math.floor(ms / 90)), slip = Math.floor((ms - 760) / 65), back = Math.floor((ms - 1220) / 60);
    if (slip < 0) { light(PUT_X + tips.put[reach][0]); boxAt('empty'); other(); if (reach > 4) boxAt('slot', (reach - 4) / 3); beast('put', reach, PUT_X); held('put', reach, PUT_X)(); }
    else if (slip < 6) { light(box.slot[0], 1 - slip / 8); boxAt('slot'); beast('put', 7, PUT_X); const [tx, ty] = tips.put[7]; ring(PUT_X + tx + slip * .7, stage.ground + ty, 2 + slip, false); }
    else {
      const lit = clamp((ms - 1150) / 260), sit = clamp((ms - 1560) / 240);
      light(box.window[0], lit); boxAt('empty'); boxAt('lit', lit);
      if (sit < 1) beast(back < 7 ? 'put' : 'walk-dark', back < 7 ? 7 - Math.max(0, back) : 0, PUT_X, 1);
      if (sit === 1) beast('sit-lit', 0, SIT_X);
      if (lit > .6) inWindow();
    }
  } else if (state === 'waiting') {
    const glow = .92 + .08 * Math.sin(ms / 900); light(box.window[0], glow); boxAt('lit'); beast('sit-lit', loop('sit-lit', 210), SIT_X); inWindow();
  } else if (state === 'nothing') {
    boxAt('empty'); beast('sit-dark', loop('sit-dark', 230), SIT_X);
  } else if (state === 'take') {
    const slip = 5 - Math.floor(ms / 65), reach = 7 - Math.floor((ms - 430) / 90);
    if (ms < 390) { light(box.slot[0], 1 - Math.max(0, slip) / 8); boxAt('slot'); beast('put', 7, PUT_X); const [tx, ty] = tips.put[7]; ring(PUT_X + tx + slip * .7, stage.ground + ty, 2 + slip, false); }
    else { const f = Math.max(0, Math.min(7, reach)); light(PUT_X + tips.put[f][0]); boxAt('empty'); other(); beast('put', f, PUT_X); held('put', f, PUT_X)(); }
  } else if (state === 'taken') {
    const frame = loop('sit-ring', 210); light(SIT_X + tips['sit-ring'][frame][0]); boxAt('empty'); other(); beast('sit-ring', frame, SIT_X); held('sit-ring', frame, SIT_X)();
  } else if (state === 'wrong') {
    const frame = Math.min(9, Math.floor(Math.max(0, ms - 250) / 90)), [tx] = tips.refuse[frame];
    light(SIT_X + tx, 1 - frame * .055); boxAt('empty'); beast('refuse', frame, SIT_X); held('refuse', frame, SIT_X, frame > 6 ? 1 : 0)();
  }
  return {list, text};
}
/** Paints one moment onto a 2d canvas context. `images` maps each name in `files` to a loaded image. */
export function paint(ctx, images, state, ms, options) {
  const {list, text} = draw(state, ms, options);
  paintLayers(ctx, images, list);
  return text;
}
/** Paints the layers in order. A layer with `flip` faces the other way. */
export function paintLayers(ctx, images, list) {
  ctx.imageSmoothingEnabled = false;
  for (const {file, x, y, sx = 0, sw, alpha = 1, flip} of list) {
    const image = images[file]; if (!image.width) continue; const width = sw || image.width;
    ctx.globalAlpha = alpha;
    if (flip) { ctx.save(); ctx.translate(x + width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(image, sx, 0, width, image.height, flip ? 0 : x, y, width, image.height);
    if (flip) ctx.restore();
  }
  ctx.globalAlpha = 1;
}
