"""Extract restrained awakened poses from the supplied boss GIF.

Usage: python tools/extract_awakened_boss.py path/to/source.gif
Requires Pillow. Frames 2 and 3 use the clenched stance before the flames.
"""
import sys
from pathlib import Path
from PIL import Image

ASSETS = Path(__file__).resolve().parents[1] / "assets" / "reference-art"

def extract_pose(source, frame_index):
    source.seek(frame_index)
    image = source.convert("RGBA")
    width, height = image.size
    pixels = image.load()
    mask = bytearray(width * height)
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            mask[y * width + x] = int(a > 0 and
                (min(r, g, b) < 170 or max(r, g, b) - min(r, g, b) > 35))
    largest = []
    for i in range(width * height):
        if mask[i] != 1:
            continue
        mask[i] = 2
        stack, component = [i], []
        while stack:
            j = stack.pop()
            component.append(j)
            x, y = j % width, j // width
            for yy in range(max(0, y-1), min(height, y+2)):
                for xx in range(max(0, x-1), min(width, x+2)):
                    n = yy * width + xx
                    if mask[n] == 1:
                        mask[n] = 2
                        stack.append(n)
        if len(component) > len(largest):
            largest = component
    alpha = Image.new("L", image.size)
    alpha_pixels = alpha.load()
    for i in largest:
        alpha_pixels[i % width, i // width] = 255
    # Small red flame fragments can touch the boots in the later pose.
    # Remove only saturated red pixels near the floor.
    out = image.load()
    matte = alpha.load()
    for y in range(int(height * .78), height):
        for x in range(width):
            r, g, b, a = out[x, y]
            if matte[x, y] and r - g > 18 and r - b > 4:
                matte[x, y] = 0
    image.putalpha(alpha)
    return image.crop(alpha.getbbox())

if __name__ == "__main__":
    with Image.open(sys.argv[1]) as source:
        for index, name in [(2, "boss-awaken-rise.png"), (3, "boss-awakened.png")]:
            extract_pose(source, index).save(ASSETS / name, optimize=True)
