// Pixel scenes for the workshop, arena and learning route. Decorative: the text beside each one already names the game.
const scene = (file, width, height) => `<img src="${new URL(`../assets/${file}.webp?v=scene-1`, import.meta.url).href}" width="${width}" height="${height}" alt="" loading="lazy" decoding="async" draggable="false">`;
/** Wide scene for a workshop card. */
export const workshopScene = id => scene(`workshop-${id}`, 960, 320);
/** Closer view of the same game for small tiles. */
export const miniScene = id => scene(`mini-${id}`, 384, 160);
