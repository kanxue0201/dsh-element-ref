#!/usr/bin/env python3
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
