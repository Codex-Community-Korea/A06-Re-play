"""Remove pale matte and baked-in floor pixels from extracted boss fall frames.

Run after extract_boss_fall.ps1. Requires Pillow.
"""
from collections import deque
from pathlib import Path
from PIL import Image, ImageFilter

ASSETS = Path(__file__).resolve().parents[1] / "assets" / "reference-art"

def clean_fall_frame(path):
    image = Image.open(path).convert("RGBA")
    width, height = image.size
    data = bytearray(image.tobytes())
    count = width * height
    seen = bytearray(count)
    queue = deque()
    for i in range(count):
        if data[i * 4 + 3] == 0:
            seen[i] = 1
            queue.append(i)
    while queue:
        i = queue.popleft()
        x, y = i % width, i // width
        for j in (i-1 if x else -1, i+1 if x+1 < width else -1,
                  i-width if y else -1, i+width if y+1 < height else -1):
            if j < 0 or seen[j]:
                continue
            p = j * 4
            r, g, b = data[p:p+3]
            # The floor matte is neutral gray. Warm skin and dark clothing stay intact.
            if min(r, g, b) >= 120 and max(r, g, b) - min(r, g, b) <= 25:
                data[p+3] = 0
                seen[j] = 1
                queue.append(j)
    image = Image.frombytes("RGBA", (width, height), bytes(data))
    # Remove isolated white flecks in the hair outside the face area.
    pixels = image.load()
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if a and min(r, g, b) >= 190 and max(r, g, b) - min(r, g, b) <= 18:
                pixels[x, y] = (r, g, b, 0)
    image.save(path, optimize=True)

if __name__ == "__main__":
    for frame in range(1, 7):
        clean_fall_frame(ASSETS / f"boss-fall-{frame}.png")
