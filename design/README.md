# Design sources

`canvas/` is a copy of the design canvas as of
2026-12-10: the Card component, every room style (dark and light), the phone screens and canvas.json.

`tools/` holds the scripts that generated those boards and checked them. They read and write a
`scratch/` folder that is not in the repo; they are kept as reference, not as part of the build.

- `gen_card.py` writes Card.dc.html (layout rules, palettes, font metrics, symmetric corner grid).
- `gen_styles.py`, `styles_extra.py`, `styles_india.py` hold every room style's colours, tables, art and
  avatars. `gen_phone.py` makes the phone screens from them.
- `font-metrics.json`, `font-calibration.json`, `fan-boxes.json`: measured ink boxes used to size and
  centre card text and the +2/+4 fans.
- `symcheck.js` renders all 704 card combinations and measures centring and symmetry from pixels.
