#!/usr/bin/env python3
"""Draw the storefront icon: a selected element (four blue brackets) with a pointer.

Render supersampled, then downsample so every edge stays clean at 48 px.
Writes assets/icon-180.png (used by the awesome-dsh-plugin entry) and
assets/icon-512.png (larger master for the repo page).

    python scripts/make-icon.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets"
S = 720  # supersampled canvas

BG_TOP = (17, 19, 24)
BG_BOTTOM = (35, 38, 45)
EDGE = (11, 12, 16)
BOX = (123, 132, 148)
BRACKET = (59, 141, 251)
POINTER = (245, 247, 250)
POINTER_EDGE = (18, 20, 24)


def gradient(size: int) -> Image.Image:
    image = Image.new("RGB", (size, size))
    draw = ImageDraw.Draw(image)
    for y in range(size):
        t = y / (size - 1)
        draw.line(
            [(0, y), (size, y)],
            fill=tuple(round(BG_TOP[i] + (BG_BOTTOM[i] - BG_TOP[i]) * t) for i in range(3)),
        )
    return image


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return mask


def brackets(draw: ImageDraw.ImageDraw) -> None:
    """Four corner marks around the element, offset outward like a selection overlay."""
    left, top, right, bottom = 168, 212, 552, 508
    arm, gap, width = 96, 26, 22
    for x, y, dx, dy in (
        (left, top, 1, 1),
        (right, top, -1, 1),
        (left, bottom, 1, -1),
        (right, bottom, -1, -1),
    ):
        draw.line([(x, y), (x + dx * arm, y)], fill=BRACKET, width=width)
        draw.line([(x, y), (x, y + dy * arm)], fill=BRACKET, width=width)
    return None if gap else None


def pointer(draw: ImageDraw.ImageDraw) -> None:
    """Classic arrow at the lower-right corner of the element."""
    x, y = 470, 452
    points = [
        (x, y),
        (x + 96, y + 132),
        (x + 40, y + 126),
        (x + 8, y + 186),
    ]
    draw.polygon(points, fill=POINTER, outline=POINTER_EDGE)
    draw.line(points + [points[0]], fill=POINTER_EDGE, width=14, joint="curve")


def main() -> None:
    canvas = Image.composite(gradient(S), Image.new("RGB", (S, S), EDGE), rounded_mask(S, 152))
    draw = ImageDraw.Draw(canvas)

    # The element being inspected: a soft box the brackets hug.
    draw.rounded_rectangle([212, 256, 508, 464], radius=28, outline=BOX, width=14)
    draw.rounded_rectangle([236, 282, 340, 300], radius=9, fill=(90, 97, 112))
    draw.rounded_rectangle([236, 322, 452, 338], radius=8, fill=(64, 70, 84))

    brackets(draw)
    pointer(draw)

    OUT.mkdir(exist_ok=True)
    for size in (180, 512):
        canvas.resize((size, size), Image.LANCZOS).save(OUT / f"icon-{size}.png", optimize=True)
    print(f"wrote {OUT / 'icon-180.png'} and {OUT / 'icon-512.png'}")


if __name__ == "__main__":
    main()
