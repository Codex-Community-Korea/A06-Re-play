from pathlib import Path
from PIL import Image
from PIL import ImageDraw, ImageEnhance, ImageFilter, ImageOps
from collections import deque

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "reference-art"
ASSETS.mkdir(parents=True, exist_ok=True)

city = Image.open(Path(r"C:\Users\jseoy\Downloads\아웃 오브 싱크_ 탐정들의 도시 미스터리.png")).convert("RGB")
room_day = Image.open(Path(r"C:\Users\jseoy\OneDrive\문서\카카오톡 받은 파일\KakaoTalk_20261220_121719104.png")).convert("RGB")
room_night = Image.open(Path(r"C:\Users\jseoy\OneDrive\문서\카카오톡 받은 파일\KakaoTalk_20261220_122143587.png")).convert("RGB")
faces = Image.open(Path(r"C:\Users\jseoy\Downloads\두 얼굴, 하나의 인물_ 아웃 오브 싱크.png")).convert("RGB")
detective_gif = Image.open(Path(r"C:\Users\jseoy\OneDrive\문서\카카오톡 받은 파일\KakaoTalk_20261220_143758287.gif"))
title_reference = Image.open(Path(r"C:\Users\jseoy\OneDrive\문서\카카오톡 받은 파일\KakaoTalk_20261220_145923506.png")).convert("RGB")

# Keep only scene art from the supplied sheets; omit their montage labels and UI.
city_crop = city.crop((150, 0, 842, 389))
city_crop.save(ASSETS / "moonlit-detective-city.png", optimize=True)
extension = ImageOps.mirror(city_crop)
extension = ImageEnhance.Color(extension).enhance(.72)
wash = Image.new("RGB", extension.size, "#81779f")
extension = Image.blend(extension, wash, .12)
extension.save(ASSETS / "moonlit-alley-extension.png", optimize=True)
def remove_room_figure(image, target_box):
    """Rebuild the small floor patch hidden by the montage's baked-in figure."""
    x0, y0, x1, y1 = target_box
    pixels = image.load()
    # Interpolate between the untouched floor on each side, row by row. This
    # keeps the floor/rug boundary and its shading continuous without cloning
    # furniture or leaving fragments of the figure behind.
    for y in range(y0, y1):
        left, right = pixels[x0 - 1, y], pixels[x1, y]
        for x in range(x0, x1):
            t = (x - x0 + 1) / (x1 - x0 + 1)
            pixels[x, y] = tuple(round(a * (1 - t) + b * t) for a, b in zip(left, right))
    return image

day_room = room_day.crop((184, 68, 1496, 808))
night_room = room_night.crop((184, 68, 1496, 808))
# The supplied room screenshots already contain a standing character. Keep the
# furniture and lighting, and replace only that figure with neighboring floor.
remove_room_figure(day_room, (555, 330, 730, 630))
remove_room_figure(night_room, (555, 330, 730, 630))
def remove_virtual_stick(image):
    # The mobile control overlays the lower-left corner of both reference
    # room screenshots. Mirror the clean adjacent strip to continue the room.
    clean = image.crop((80, 590, 160, 740)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    image.paste(clean, (0, 590))
    return image

def remove_harin_side_table(image):
    # Keep the supplied room intact; the source table overlaps the bed and
    # cannot be removed with a simple floor patch without leaving a seam.
    return image

remove_virtual_stick(day_room)
day_room.save(ASSETS / "doyun-room.png", optimize=True)
night_room.save(ASSETS / "harin-room.png", optimize=True)
faces.crop((532, 14, 824, 419)).save(ASSETS / "doyun-portrait.png", optimize=True)
faces.crop((1007, 14, 1334, 419)).save(ASSETS / "harin-portrait.png", optimize=True)
title_reference.save(ASSETS / "title-screen.png", optimize=True)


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
gif_frames = []
for frame_index in range(detective_gif.n_frames):
    detective_gif.seek(frame_index)
    frame = detective_gif.convert("RGBA")
    pixels = frame.load()
    width, height = frame.size
    background = pixels[0, 0][:3]
    queue = deque()
    seen = bytearray(width * height)
    for x in range(width):
        queue.append((x, 0)); queue.append((x, height - 1))
    for y in range(height):
        queue.append((0, y)); queue.append((width - 1, y))
    while queue:
        x, y = queue.popleft()
        pos = y * width + x
        if seen[pos]:
            continue
        seen[pos] = 1
        color = pixels[x, y][:3]
        if sum((color[i] - background[i]) ** 2 for i in range(3)) > 140 ** 2:
            continue
        pixels[x, y] = (*color, 0)
        if x: queue.append((x - 1, y))
        if x + 1 < width: queue.append((x + 1, y))
        if y: queue.append((x, y - 1))
        if y + 1 < height: queue.append((x, y + 1))
    # Shrink the foreground matte by one source pixel to remove pale GIF
    # antialiasing and compression fringe around the detective silhouette.
    frame.putalpha(frame.getchannel("A").filter(ImageFilter.MinFilter(3)))
    gif_frames.append(frame)

visible = [frame.getchannel("A").getbbox() for frame in gif_frames]
gif_box = (min(box[0] for box in visible), min(box[1] for box in visible), max(box[2] for box in visible), max(box[3] for box in visible))
for frame_index, frame in enumerate(gif_frames):
    frame.crop(gif_box).save(ASSETS / f"detective-walk-{frame_index + 1}.png", optimize=True)
detective_sprite = gif_frames[0].crop(gif_box)
detective_sprite.save(ASSETS / "detective-sprite.png", optimize=True)
gray = ImageOps.grayscale(doyun_sprite)
echo = ImageOps.colorize(gray, black="#171323", white="#d49bc8").convert("RGBA")
echo.putalpha(doyun_sprite.getchannel("A"))
echo.save(ASSETS / "memory-echo.png", optimize=True)

print(f"Prepared {13 + len(gif_frames)} reference-based art assets, including {len(gif_frames)} detective walk poses, in", ASSETS)
