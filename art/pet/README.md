# Pet

A dark beast that carries a lit ring on its tail. The ring is the only light in the picture.

`pet-lamp.png` is 1536 × 384: 16 frames of 96px across, one state a row: happy, calm, low, sleep. `public/assets/pet-lamp.webp` is the same sheet, lossless. The page shows it at 192px, or 144px on phones.

Rebuild with `python3 pet.py` (Python 3, numpy, numba, Pillow). `px.py` here is the renderer from `../covers` with one addition: parts with texture 9 melt into one soft body.
