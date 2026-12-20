"""Remove neutral, light source-sheet remnants from the boss artwork.

Run once on the extracted PNGs. The central face regions are protected.
"""
from pathlib import Path
from PIL import Image, ImageFilter

ASSETS = Path(__file__).resolve().parents[1] / "assets" / "reference-art"

def clean(name, face):
    path = ASSETS / name
    image = Image.open(path).convert("RGBA")
    pixels = image.load()
    w, h = image.size
    x0, y0, x1, y1 = face
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if not a or (x0 <= x <= x1 and y0 <= y <= y1):
                continue
            if min(r, g, b) >= 175 and max(r, g, b) - min(r, g, b) <= 22:
                pixels[x, y] = (r, g, b, 0)
    # Remove pale antialiasing immediately adjacent to the transparent matte.
    near = image.getchannel("A").point(lambda a: 255 if a == 0 else 0).filter(ImageFilter.MaxFilter(5)).load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if a and near[x, y] and not (x0 <= x <= x1 and y0 <= y <= y1):
                if min(r, g, b) >= 145 and max(r, g, b) - min(r, g, b) <= 22:
                    pixels[x, y] = (r, g, b, 0)
    if name == "boss-portrait.png":
        # The source sheet has a pale horizontal border on its final row.
        for x in range(w):
            r, g, b, _ = pixels[x, h - 1]
            pixels[x, h - 1] = (r, g, b, 0)
    else:
        # Remove neutral gray fringe touching the sprite's transparent edge.
        edge = image.getchannel("A").point(lambda a: 255 if a == 0 else 0).filter(ImageFilter.MaxFilter(3)).load()
        for y in range(h):
            for x in range(w):
                r, g, b, a = pixels[x, y]
                if a and edge[x, y] and not (x0 <= x <= x1 and y0 <= y <= y1):
                    if min(r, g, b) >= 90 and max(r, g, b) - min(r, g, b) <= 20:
                        pixels[x, y] = (r, g, b, 0)
    image.save(path, optimize=True)

if __name__ == "__main__":
    clean("boss-portrait.png", (140, 120, 365, 365))
    clean("boss-sprite.png", (51, 62, 115, 140))
