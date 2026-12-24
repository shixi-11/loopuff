// Pixel scenes for the home game cards. Decorative: the card already names the game.
export const homeCover=id=>`<img src="${new URL(`../assets/cover-${id}.webp?v=scene-1`,import.meta.url).href}" width="960" height="480" alt="" loading="lazy" decoding="async" draggable="false" data-cover="${id}">`;
