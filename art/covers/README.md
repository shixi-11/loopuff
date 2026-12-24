# Home covers and direction pad

Original pixel art for the three home game cards and the handheld's direction pad, matched to `pixel-expedition.webp`: deep navy sky, grey-green stone, warm lamps.

- `blocks.png`, `tanks.png`, `flight.png`: 240 × 120 masters. `public/assets/cover-*.webp` are 4× nearest-neighbour, lossless.
- `public/assets/pixel-dpad.png`: 66 × 264, four 66px states from top to bottom: rest, hover, pressed, disabled. Shown at 2×.
- `px.py` is the small renderer; `blocks.py`, `tank.py`, `ship.py` and `dpad.py` hold one scene each. Rebuild with Python 3, numpy, numba and Pillow, e.g. `python3 blocks.py`, which writes the master and a 4× PNG next to it.
