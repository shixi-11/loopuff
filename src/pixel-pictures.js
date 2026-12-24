/**
 * Small coloured pictures, 16 dots square and shown at 32 CSS pixels: the five
 * learning stations, the six games and a few states. Each holds one light; with
 * the light out the same picture stands for what has not been reached yet.
 */
const colors = {b: '#2a525b', d: '#17323c', g: '#f4c970', h: '#fff0be', k: '#08161d', l: '#86aba6', m: '#467175', o: '#a8692a', q: '#a5594b', r: '#e29a88', w: '#dce5df'};
const unlit = {...colors, h: '#5b8184', g: '#3d666c', o: '#234751'};
const pictures = {
  start: ['................', '.llllllllllllll.', 'mbbbbbbbbbbbbbbl', 'mbkkkkkkkkkkkkbl', 'mbkwwkkkkkkkkkbl', 'mbkkwwkkhhhkkkbl', 'mbkkkwwkgggkkkbl', 'mbkkwwkkgggkkkbl', 'mbkwwkkkgggkkkbl', 'mbkkkkkkoookkkbl', 'mbkkkkkkkkkkkkbl', 'mbbbbbbbbbbbbbbl', '.dddddddddddddd.', '......dbbl......', '...llllllllll...', '...dddddddddd...'],
  controller: ['...llllllllll...', '..mbbbbbbbbbbl..', '..mbkkkkkkkkbl..', '..mbkwwkkkkkbl..', '..mbkwwkkkkkbl..', '..mbkkkkkwwkbl..', '..mbkkkkkwwkbl..', '..mbkkkkkkkkbl..', '..mbbbbbbbbbbl..', '..mbbwbbbbhgbl..', '..mbwwwbbbggbl..', '..mbbwbbbbbbbl..', '..mbbbbbbbbbbl..', '..mbbbbbdkdkbl..', '..dddddddddddd..', '................'],
  build: ['................', '..lllllllhhhhh..', '.mbbbbbbbggggghh', '.mbbbbbbbggggggh', '.mbbbbbbbggggggh', '.dbbbbbbbggggggh', '..dddddddooooo..', '......mwwl......', '......mwwl......', '......mwwl......', '......mwwl......', '......mwwl......', '......mwwl......', '......mwwl......', '......dmml......', '................'],
  arena: ['.......hh.......', '......ghhg......', '......gggg......', '.......oo.......', '.....llllll.....', '.....mbwwbl.....', '.....mwwwbl.....', '.lllllbwwbl.....', '.mbbbmbwwbl.....', '.mbbbmbwwbllllll', '.mbbbmbbbblbbbbl', '.mbbbmbbbblbbbbl', '.mbbbmbbbblbbbbl', '.mbbbmbbbblbbbbl', '.ddddddddddddddd', '................'],
  deep: ['................', '...llllllllll...', '..lbbbbbbbbbbl..', '.mbbbbbbbbbbbbl.', '.mbkkkkkkkkkkbl.', '.mbkghhhhhhgkbl.', '.mbkoggggggokbl.', '.mbkkkkkkkkkkbl.', '.mbbbbbbbbbbbbl.', '.mbbbbbbbbbbbbl.', '.dddddddddddddd.', '......mbbl......', '......mbbl......', '......mbbl......', '....mbbbbbbl....', '....dddddddd....'],
  flight: ['.......ll.......', '......mbbl......', '......mbbl......', '.....mbwwbl.....', '.....mbwwbl.....', '.....mbbbbl.....', '...llmbbbblll...', '.llbbbbbbbbbbll.', 'mbbbbbbbbbbbbbbl', 'ddddmbbbbbbldddd', '.....mbbbbl.....', '....lmbbbbll....', '...mbbbbbbbbl...', '...dddghhgddd...', '......gggg......', '.......oo.......'],
  tanks: ['................', '................', '....llllll......', '...mbbbbbbl.....', '...mbbbbbbl..hh.', '...mbbbbbblllghh', '...mbbbbbbbbmggg', '...mbbbbbbddd.o.', '.llllllllllllll.', 'mbbbbbbbbbbbbbbl', 'mbbbbbbbbbbbbbbl', '.dddddddddddddd.', 'mbmddbmddbmddbml', 'dmmddmmddmmddmmm', '.dddddddddddddd.', '................'],
  blocks: ['hhhhhhhhhhhh....', 'ggghggghgggh....', 'ggghggghgggh....', 'oooooooooooo....', '....hhhh........', '....gggh........', '....gggh........', '....oooo........', 'llll........llll', 'mbbl........mbbl', 'mbbl........mbbl', 'dddd........dddd', 'llllllll....llll', 'mbblmbbl....mbbl', 'mbblmbbl....mbbl', 'dddddddd....dddd'],
  snake: ['................', '..lllllllll.....', '.mbbbbbbbbbl....', '.mbbddddbbbl....', '.mbbl..mbwbl..hh', '.mbbl..mbbbl.ghh', '.mbbl...ddd..ggg', '.mbbllllllll....', '.mbbbbbbbbbbl...', '..ddddddddbbl...', '.........mbbl...', '.llllllllbbbl...', '.mbbbbbbbbbbl...', '.mbbbbbbbbbm....', '..ddddddddd.....', '................'],
  breakout: ['llll.llllll.llll', 'mbbl.mbbbbl.mbbl', 'dddd.dddddd.dddd', '................', 'llllll......llll', 'mbbbbl......mbbl', 'dddddd......dddd', '................', '........hh......', '.......gghh.....', '.......gggg.....', '........oo......', '................', '..wwwwwwwwwwww..', '..mbbbbbbbbbbl..', '................'],
  sokoban: ['................', '................', '................', '.llllllllll.....', '.mbbbbbbbbl.....', '.mbmddddmbl.....', '.mbdmddmdbl.....', '.mbddmmddbl..hh.', '.mbddmmddbl.g..h', '.mbdmddmdbl.g..h', '.mbmddddmbl..oo.', '.mbbbbbbbbl.....', '.dddddddddd.....', '................', '................', '................'],
  done: ['................', '.llllllllllllll.', 'mbbbbbbbbbbbbbbl', 'mbbbbbbbbbbbbbbl', 'mbbbbbbbbbbbhhbl', 'mbbbbbbbbbbhhgbl', 'mbbhbbbbbbhhgbbl', 'mbhhhbbbbhhgbbbl', 'mbgghhbbhhgbbbbl', 'mbbgghhhhgbbbbbl', 'mbbbgghhgbbbbbbl', 'mbbbbgggbbbbbbbl', 'mbbbbbobbbbbbbbl', 'mbbbbbbbbbbbbbbl', '.dddddddddddddd.', '................'],
  wrong: ['................', '.llllllllllllll.', 'mbbbbbbbbbbbbbbl', 'mbbbbbbbbbbbbbbl', 'mbbrrbbbbbbrrbbl', 'mbbrrrbbbbrrrbbl', 'mbbbrrrbbrrrbbbl', 'mbbbbrrrrrrbbbbl', 'mbbbbbrrrrbbbbbl', 'mbbbbrrrrrrbbbbl', 'mbbbrrrbbrrrbbbl', 'mbbrrrbbbbrrrbbl', 'mbbqqbbbbbbqqbbl', 'mbbbbbbbbbbbbbbl', '.dddddddddddddd.', '................'],
  waiting: ['..llllllllllll..', '..mbbbbbbbbbbl..', '..dddddddddddd..', '...m........l...', '...m.hhhhhh.l...', '....m.gggg.l....', '.....m.gg.l.....', '......mggl......', '......mggl......', '.....m.gg.l.....', '....m..gg..l....', '...m..gggg..l...', '...m.oooooo.l...', '..llllllllllll..', '..mbbbbbbbbbbl..', '..dddddddddddd..'],
  message: ['................', '................', 'llllllllllllllll', 'mllbbbbbbbbbblll', 'mbbllbbbbbbllbbl', 'mbbbbllbbllbbbbl', 'mbbbbbbhhbbbbbbl', 'mbbbbbghhgbbbbbl', 'mbbbbbggggbbbbbl', 'mbbbbbboobbbbbbl', 'mbbbbbbbbbbbbbbl', 'mbbbbbbbbbbbbbbl', 'mbbbbbbbbbbbbbbl', 'dddddddddddddddd', '................', '................'],
  locked: ['.....llllll.....', '....mbbbbbbl....', '...mbbd..mbbl...', '...mbd....mbl...', '...mbd....mbl...', '...mbd....mbl...', '.llllllllllllll.', '.mbbbbbbbbbbbbl.', '.mbbbbkkkkbbbbl.', '.mbbbbkkkkbbbbl.', '.mbbbbbkkbbbbbl.', '.mbbbbbkkbbbbbl.', '.mbbbbbbbbbbbbl.', '.mbbbbbbbbbbbbl.', '.dddddddddddddd.', '................'],
  leaderboard: ['..llllllllllll..', 'lllbbbbbbbbbblll', 'm.mbbbbhhbbbbl.l', 'm.mbbbghhgbbbl.l', 'mmmbbbggggbbblll', '.ddmbbboobbbldd.', '....mbbbbbbl....', '.....dbbbbm.....', '......mbbl......', '......mbbl......', '.....mbbbbl.....', '...llllllllll...', '...mbbbbbbbbl...', '...mbbbbbbbbl...', '...dddddddddd...', '................']
};
export const pixelPictureNames = Object.freeze(Object.keys(pictures));
const draw = (rows, palette) => {
  const paths = {};
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') { const from = x; while (row[x + 1] === row[from]) x++; (paths[row[from]] ??= []).push(`M${from} ${y}h${x - from + 1}v1h-${x - from + 1}z`); } });
  return Object.entries(paths).map(([key, path]) => `<path fill="${palette[key]}" d="${path.join('')}"/>`).join('');
};
export function pixelPicture(name, {lit = true} = {}) {
  if (!Object.hasOwn(pictures, name)) throw new RangeError('Unknown picture');
  return `<svg class="pixel-picture" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${draw(pictures[name], lit ? colors : unlit)}</svg>`;
}
