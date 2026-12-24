# Workshop, arena, route and cargo-yard pictures

Original pixel art in the style of `../covers`: same renderer, palette, light and pixel size.

- `band-*.png` (240 × 80): scenes for the seven workshop cards, shipped as `public/assets/workshop-*.webp`.
- `mini-*.png` (96 × 40): closer views of the six games for the small arena and learning-route tiles, shipped as `public/assets/mini-*.webp`.
- `yard.png` (320 × 180): backdrop for `src/crane-art.js`, one pixel per SVG unit. The crane, loading platform and warning bay sit on the coordinates that file uses, so keep the two together.

All shipped files are 4× nearest-neighbour, lossless. Rebuild with Python 3, numpy, numba and Pillow, e.g. `python3 workshop.py snake`, `python3 workshop.py snake small`, `python3 yard.py`. Each writes the master and an enlarged PNG next to it.
