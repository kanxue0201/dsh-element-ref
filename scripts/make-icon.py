#!/usr/bin/env python3
"""Downsample the icon master into the sizes the storefront and repo page use.

`assets/icon-1024.png` is the authored master (a rounded highlight tile).
This writes `assets/icon-512.png` for the repository page and
`assets/icon-180.png`, the file the awesome-dsh-plugin entry points at.

    python scripts/make-icon.py
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
MASTER = ASSETS / "icon-1024.png"
SIZES = (512, 180)


def main() -> None:
    with Image.open(MASTER) as master:
        image = master.convert("RGBA")
    for size in SIZES:
        target = ASSETS / f"icon-{size}.png"
        image.resize((size, size), Image.LANCZOS).save(target, optimize=True)
        print(f"{target.relative_to(ROOT)} {target.stat().st_size} bytes")


if __name__ == "__main__":
    main()
