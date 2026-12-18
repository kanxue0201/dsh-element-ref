import sys
from pathlib import Path
CP936 = "cp936"
def to_bytes(text: str) -> list[int | None]:
    out: list[int | None] = []
    for ch in text:
        if ch == "?":
            out.append(None)
            continue
        try:
            out.extend(ch.encode(CP936))
        except UnicodeEncodeError:
            out.extend(ch.encode("utf-8"))
    return out
def decode_with_holes(data: list[int | None]) -> str:
    text: list[str] = []
    i = 0
    n = len(data)
    holes = 0
    while i < n:
        byte = data[i]
        if byte is None:
            best = None
            for candidate in range(0x20, 0x100):
                trial = list(data)
                trial[i] = candidate
                chunk = bytes(b for b in trial[i:i + 4] if b is not None)
                try:
                    decoded = chunk.decode("utf-8")
                except UnicodeDecodeError:
                    continue
                if decoded and decoded[0].isprintable():
                    best = candidate
                    break
            if best is None:
                text.append("?")
                holes += 1
                i += 1
                continue
            data[i] = best
            holes += 1
        for size in (1, 2, 3, 4):
            window = data[i:i + size]
            if any(b is None for b in window) or len(window) < size:
                continue
            try:
                decoded = bytes(window).decode("utf-8")
            except UnicodeDecodeError:
                continue
            text.append(decoded)
            i += size
            break
        else:
            text.append("?")
            i += 1
    return "".join(text), holes
def main() -> int:
    path = Path(sys.argv[1])
    raw = path.read_text(encoding="utf-8")
    body = raw[1:] if raw.startswith("\ufeff") else raw
    data = to_bytes(body)
    fixed, holes = decode_with_holes(data)
    out = path.with_suffix(path.suffix + ".repaired")
    out.write_text(fixed, encoding="utf-8", newline="\n")
    bad = sum(1 for ch in fixed if ch == "?")
    print(f"{path}: {len(body)} chars -> {len(fixed)} chars, holes={holes}, stray '?'={bad}")
    return 0
if __name__ == "__main__":
    raise SystemExit(main())
