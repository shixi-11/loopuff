import {iconBitmaps} from './icon-bitmaps.js';

/**
 * One icon family for every page, on the same grid as the game art.
 * Icons take the surrounding text colour and are decorative; the label beside an
 * icon carries the meaning. Icons that point forward mirror in right-to-left text.
 */
const bitmaps = {...iconBitmaps};
const directional = new Set(['run', 'next', 'previous', 'first', 'last', 'key-enter']);
const path = (rows, dot) => rows.flatMap((row, y) => {
  const runs = [];
  for (let x = 0; x < row.length; x++) if (row[x] === dot) { const from = x; while (row[x + 1] === dot) x++; runs.push(`M${from} ${y}h${x - from + 1}v1h-${x - from + 1}z`); }
  return runs;
}).join('');
const arrow = iconBitmaps.next, flip = rows => rows.map(row => [...row].reverse().join('')), turn = rows => [...rows[0]].map((_, x) => rows.map(row => row[x]).join(''));
// Keys keep their direction in every language, so these four never mirror.
Object.assign(bitmaps, {'key-right': arrow, 'key-left': flip(arrow), 'key-down': turn(arrow), 'key-up': turn(flip(arrow))});
const icons = Object.fromEntries(Object.entries(bitmaps).map(([name, rows]) => [name, {size: rows.length, ink: path(rows, '#'), light: path(rows, '*')}]));
export const pixelIconNames = Object.freeze(Object.keys(icons));
const find = name => { if (!Object.hasOwn(icons, name)) throw new RangeError('Unknown icon'); return icons[name]; };

export function pixelIcon(name) {
  const {size, ink, light} = find(name);
  return `<svg class="pixel-icon"${size > 8 ? ' data-large' : ''}${directional.has(name) ? ' data-directional' : ''} viewBox="0 0 ${size} ${size}" width="${size * 2}" height="${size * 2}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${ink ? `<path fill="currentColor" d="${ink}"/>` : ''}${light ? `<path fill="#ffcc68" d="${light}"/>` : ''}</svg>`;
}

/** The same drawing on a canvas, in the current fill colour. */
export function drawPixelIcon(context, name, x, y, dot = 1) {
  find(name);
  bitmaps[name].forEach((row, line) => { for (let column = 0; column < row.length; column++) if (row[column] !== '.') context.fillRect(x + column * dot, y + line * dot, dot, dot); });
}

const dataImage = (name, color) => { const {size, ink} = find(name); return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size * 2}" height="${size * 2}" shape-rendering="crispEdges"><path fill="${color}" d="${ink}"/></svg>`)}")`; };

/** Style sheets reach the icons through custom properties: masks, or images in one colour. */
export function iconStyles(masks, colored = {}) {
  return `:root{${[...masks.map(name => `--icon-${name}:${dataImage(name, '#000')}`), ...Object.entries(colored).map(([key, [name, color]]) => `--icon-${key}:${dataImage(name, color)}`)].join(';')}}`;
}
