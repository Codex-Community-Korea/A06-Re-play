from pathlib import Path
from PIL import Image
from PIL import ImageEnhance, ImageOps
from collections import deque

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "reference-art"
ASSETS.mkdir(parents=True, exist_ok=True)

city = Image.open(Path(r"C:\Users\jseoy\Downloads\아웃 오브 싱크_ 탐정들의 도시 미스터리.png")).convert("RGB")
room_day = Image.open(Path(r"C:\Users\jseoy\OneDrive\문서\카카오톡 받은 파일\KakaoTalk_20261220_121719104.png")).convert("RGB")
room_night = Image.open(Path(r"C:\Users\jseoy\OneDrive\문서\카카오톡 받은 파일\KakaoTalk_20261220_122143587.png")).convert("RGB")
faces = Image.open(Path(r"C:\Users\jseoy\Downloads\두 얼굴, 하나의 인물_ 아웃 오브 싱크.png")).convert("RGB")
walk_sheet = Image.open(Path(r"C:\Users\jseoy\Downloads\아웃 오브 싱크_ 픽셀 탐정 어드벤처.png")).convert("RGB")

# Keep only scene art from the supplied sheets; omit their montage labels and UI.
city_crop = city.crop((150, 0, 842, 389))
city_crop.save(ASSETS / "moonlit-detective-city.png", optimize=True)
extension = ImageOps.mirror(city_crop)
extension = ImageEnhance.Color(extension).enhance(.72)
wash = Image.new("RGB", extension.size, "#81779f")
extension = Image.blend(extension, wash, .12)
extension.save(ASSETS / "moonlit-alley-extension.png", optimize=True)
room_day.crop((184, 68, 1496, 808)).save(ASSETS / "doyun-room.png", optimize=True)
room_night.crop((184, 68, 1496, 808)).save(ASSETS / "harin-room.png", optimize=True)
faces.crop((532, 14, 824, 419)).save(ASSETS / "doyun-portrait.png", optimize=True)
faces.crop((1007, 14, 1334, 419)).save(ASSETS / "harin-portrait.png", optimize=True)


def cut_sprite(bounds, output_name):
    crop = faces.crop(bounds).convert("RGBA")
    pixels = crop.load()
    w, h = crop.size
    queue = deque()
    seen = bytearray(w * h)
    for x in range(w):
        queue.append((x, 0)); queue.append((x, h - 1))
    for y in range(h):
        queue.append((0, y)); queue.append((w - 1, y))
    while queue:
        x, y = queue.popleft()
        pos = y * w + x
        if seen[pos]:
            continue
        seen[pos] = 1
        red, green, blue, alpha = pixels[x, y]
        # Remove the light lilac sheet only where it is connected to the crop edge.
        if min(red, green, blue) < 130 or max(red, green, blue) - min(red, green, blue) > 92:
            continue
        pixels[x, y] = (red, green, blue, 0)
        if x: queue.append((x - 1, y))
        if x + 1 < w: queue.append((x + 1, y))
        if y: queue.append((x, y - 1))
        if y + 1 < h: queue.append((x, y + 1))
    crop.save(ASSETS / output_name, optimize=True)
    return crop


doyun_sprite = cut_sprite((20, 477, 98, 665), "doyun-sprite.png")
harin_sprite = cut_sprite((606, 477, 690, 665), "harin-sprite.png")
detective_sprite = cut_sprite((55, 735, 184, 1005), "detective-sprite.png")
gray = ImageOps.grayscale(doyun_sprite)
echo = ImageOps.colorize(gray, black="#171323", white="#d49bc8").convert("RGBA")
echo.putalpha(doyun_sprite.getchannel("A"))
echo.save(ASSETS / "memory-echo.png", optimize=True)

# Extract the three alternating step poses from the supplied character walk cycle.
# Edge-connected gray-purple sheet pixels are removed without touching the character.
walk_boxes = [(737, 164, 797, 263), (799, 164, 857, 263), (856, 164, 920, 263)]
for frame_index, bounds in enumerate(walk_boxes):
    frame = walk_sheet.crop(bounds).convert("RGBA")
    pixels = frame.load()
    width, height = frame.size
    background = pixels[0, 0][:3]
    queue = deque((x, y) for x, y in [(i, 0) for i in range(width)] + [(i, height - 1) for i in range(width)] + [(0, j) for j in range(height)] + [(width - 1, j) for j in range(height)])
    seen = bytearray(width * height)
    while queue:
        x, y = queue.popleft()
        pos = y * width + x
        if seen[pos]:
            continue
        seen[pos] = 1
        r, g, b, a = pixels[x, y]
        if sum((c - bg) ** 2 for c, bg in zip((r, g, b), background)) > 52 ** 2:
            continue
        pixels[x, y] = (r, g, b, 0)
        if x: queue.append((x - 1, y))
        if x + 1 < width: queue.append((x + 1, y))
        if y: queue.append((x, y - 1))
        if y + 1 < height: queue.append((x, y + 1))
    frame.save(ASSETS / f"player-walk-{frame_index + 1}.png", optimize=True)
print("Prepared 13 reference-based art assets in", ASSETS)
