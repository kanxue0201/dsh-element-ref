#!/usr/bin/env python3
"""Downsample the icon source into the sizes the storefront and repo page use.

`assets/icon-source.png` holds the artwork at its authored resolution (1300 px
square, transparent rounded tile). This writes `assets/icon-512.png` for the
repository page and `assets/icon-180.png`, the file the awesome-dsh-plugin
entry points at.

    python scripts/make-icon.py
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
SOURCE = ASSETS / "icon-source.png"
SIZES = (512, 180)


def main() -> None:
    with Image.open(SOURCE) as source:
        image = source.convert("RGBA")
    print(f"source {image.width}x{image.height}")
    for size in SIZES:
        target = ASSETS / f"icon-{size}.png"
        image.resize((size, size), Image.LANCZOS).save(target, optimize=True)
        print(f"{target.relative_to(ROOT)} {target.stat().st_size} bytes")


if __name__ == "__main__":
    main()
