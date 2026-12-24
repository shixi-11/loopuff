/**
 * One icon family for every page: 8 × 8 bitmaps on the same grid as the game art.
 * They take the surrounding text colour and are decorative; the label beside an
 * icon carries the meaning. Icons that point forward mirror in right-to-left text.
 */
const bitmaps = {
  run: ['.##.....', '.####...', '.######.', '.#######', '.#######', '.######.', '.####...', '.##.....'],
  next: ['........', '....##..', '.....##.', '#######.', '########', '.....##.', '....##..', '........'],
  previous: ['........', '..##....', '.##.....', '.#######', '########', '.##.....', '..##....', '........'],
  done: ['........', '.......#', '......##', '#....##.', '##..##..', '.####...', '..##....', '........'],
  retry: ['........', '##...##.', '.##.##..', '..###...', '..###...', '.##.##..', '##...##.', '........'],
  hint: ['..####..', '.#....#.', '.#.##.#.', '.#....#.', '..#..#..', '..####..', '........', '..####..'],
  reset: ['..#.....', '.##.....', '######..', '.##...#.', '..#...#.', '......#.', '..####..', '........'],
  code: ['.....##.', '....####', '...####.', '..####..', '.####...', '####....', '##......', '........'],
  screen: ['########', '#......#', '#......#', '#......#', '########', '...##...', '.######.', '........'],
  waiting: ['########', '.#....#.', '..####..', '...##...', '...##...', '..#..#..', '.######.', '########'],
  goal: ['.#......', '.######.', '.#######', '.######.', '.#......', '.#......', '.#......', '.#......'],
  brackets: ['........', '..#..#..', '.##..##.', '##....##', '##....##', '.##..##.', '..#..#..', '........'],
  branch: ['...##...', '...##...', '.######.', '.######.', '.#....#.', '.#....#.', '###..###', '###..###'],
  gamepad: ['........', '.######.', '##.###.#', '#...####', '##.##.##', '########', '##....##', '........'],
  book: ['###..###', '#..##..#', '#..##..#', '#..##..#', '#..##..#', '###..###', '...##...', '........'],
  globe: ['..####..', '.##..##.', '#.#..#.#', '########', '#.#..#.#', '#.#..#.#', '.##..##.', '..####..'],
  down: ['........', '........', '.#....#.', '.##..##.', '..####..', '...##...', '........', '........']
};
const directional = new Set(['run', 'next', 'previous']);
const path = rows => rows.flatMap((row, y) => [...row.matchAll(/#+/g)].map(run => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`)).join('');
const paths = Object.fromEntries(Object.entries(bitmaps).map(([name, rows]) => [name, path(rows)]));
export const pixelIconNames = Object.freeze(Object.keys(bitmaps));

export function pixelIcon(name) {
  if (!Object.hasOwn(paths, name)) throw new RangeError('Unknown icon');
  return `<svg class="pixel-icon"${directional.has(name) ? ' data-directional' : ''} viewBox="0 0 8 8" width="16" height="16" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path fill="currentColor" d="${paths[name]}"/></svg>`;
}
