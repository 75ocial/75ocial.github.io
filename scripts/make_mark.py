#!/usr/bin/env python3
"""Generate the 75ocial pixel mark used as the site logo and favicon.

    python scripts/make_mark.py   ->  assets/mark.svg
"""

from pathlib import Path

GLYPHS = {
    "7": ["111", "001", "011", "010", "010"],
    "5": ["111", "100", "110", "001", "110"],
}
SCALE = 2
INK = "#d9d4c8"
ACCENT = "#b3261e"
BG = "#080808"


def cells(char: str, x0: int, y0: int):
    for y, row in enumerate(GLYPHS[char]):
        for x, bit in enumerate(row):
            if bit == "1":
                color = ACCENT if (char == "7" and y == 0) else INK
                yield x0 + x * SCALE, y0 + y * SCALE, color


rects = list(cells("7", 10, 13)) + list(cells("5", 19, 13))
body = "\n".join(
    f'  <rect x="{x}" y="{y}" width="{SCALE}" height="{SCALE}" fill="{color}"/>'
    for x, y, color in rects
)

svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="36" height="36" role="img" aria-label="75ocial">
  <rect width="36" height="36" fill="{BG}"/>
  <rect x=".5" y=".5" width="35" height="35" fill="none" stroke="{ACCENT}"/>
{body}
</svg>
"""

target = Path(__file__).resolve().parent.parent / "assets" / "mark.svg"
target.parent.mkdir(exist_ok=True)
target.write_text(svg, encoding="utf-8")
print(f"wrote {target.relative_to(target.parent.parent)}")
