from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import random

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "reference-art"
ASSETS.mkdir(parents=True, exist_ok=True)
CITY = Path(r"C:\Users\jseoy\Downloads\아웃 오브 싱크_ 탐정들의 도시 미스터리.png")
ADVENTURE = Path(r"C:\Users\jseoy\Downloads\아웃 오브 싱크_ 픽셀 탐정 어드벤처.png")
HALL_REFERENCE = Path(r"C:\Users\jseoy\Downloads\비 내리는 아파트 복도 701호 앞.png")
APARTMENT_EXTERIOR = Path(r"C:\Users\jseoy\OneDrive\문서\카카오톡 받은 파일\KakaoTalk_20261220_150259151.png")

def tint_scene(image, color, strength):
    wash = Image.new("RGB", image.size, color)
    return Image.blend(image.convert("RGB"), wash, strength)

city = Image.open(ASSETS / "moonlit-detective-city.png").convert("RGB").resize((960, 540), Image.Resampling.LANCZOS)
field = tint_scene(city, "#2c1c3e", .30).convert("RGBA")
glow = Image.new("RGBA", field.size, (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse((520, 310, 850, 460), fill=(220, 92, 173, 58))
gd.ellipse((65, 370, 360, 478), fill=(99, 112, 211, 52))
field = Image.alpha_composite(field, glow.filter(ImageFilter.GaussianBlur(28)))
rain = Image.new("RGBA", field.size, (0, 0, 0, 0))
rain_draw = ImageDraw.Draw(rain)
for x in range(0, 960, 29):
    rain_draw.line((x, 80 + (x * 13) % 180, x - 13, 285 + (x * 7) % 150), fill=(208, 196, 231, 38), width=1)
field = Image.alpha_composite(field, rain)
field.convert("RGB").save(ASSETS / "field-encounter-bg.png", quality=94)

apartment_exterior = Image.open(APARTMENT_EXTERIOR).convert("RGB").resize((960, 540), Image.Resampling.LANCZOS)
apartment_exterior.save(ASSETS / "apartment-exterior-bg.png", quality=95)

city_sheet = Image.open(CITY).convert("RGB")
archive = city_sheet.crop((0, 684, 366, 863)).resize((960, 540), Image.Resampling.LANCZOS)
archive = tint_scene(archive, "#211d38", .42).convert("RGBA")
ad = ImageDraw.Draw(archive)
# Add an ink-blue archive aisle and warm labels that match the supplied case-board palette.
ad.rectangle((0, 375, 960, 540), fill=(24, 22, 39, 218))
for x in range(24, 940, 118):
    ad.rectangle((x, 55, x + 102, 389), fill=(29, 29, 48, 205), outline=(112, 94, 125, 230), width=4)
    for row in range(4):
        yy = 95 + row * 72
        ad.line((x + 10, yy + 49, x + 92, yy + 49), fill=(122, 99, 129, 225), width=4)
        for k in range(5):
            bx = x + 13 + k * 15
            color = [(91, 83, 112, 255), (122, 89, 112, 255), (151, 119, 132, 255), (70, 90, 116, 255)][(row + k) % 4]
            ad.rectangle((bx, yy + (k % 2) * 4, bx + 10, yy + 43), fill=color)
ad.rectangle((430, 195, 530, 376), fill=(43, 34, 59, 245), outline=(207, 173, 201, 255), width=5)
ad.rectangle((449, 214, 511, 355), fill=(24, 29, 50, 255), outline=(126, 116, 157, 255), width=3)
ad.ellipse((467, 247, 493, 273), fill=(211, 155, 197, 220))
archive.convert("RGB").save(ASSETS / "archive-boss-bg.png", quality=94)

adventure = Image.open(ADVENTURE).convert("RGB")
ending = adventure.crop((394, 741, 811, 867)).resize((960, 540), Image.Resampling.LANCZOS)
ending = tint_scene(ending, "#33223b", .22)
ending.save(ASSETS / "rooftop-ending-bg.png", quality=94)

radio = Image.new("RGBA", (144, 126), (0, 0, 0, 0))
rd = ImageDraw.Draw(radio)
rd.ellipse((14, 105, 132, 120), fill=(10, 9, 19, 105))
rd.rounded_rectangle((18, 29, 126, 105), radius=10, fill="#3a2d3c", outline="#b89a9a", width=3)
rd.rounded_rectangle((24, 35, 120, 98), radius=7, fill="#705352", outline="#d0ac9c", width=2)
rd.rectangle((31, 44, 79, 84), fill="#342b3b", outline="#b69aa2", width=2)
for x in range(37, 75, 6):
    rd.line((x, 48, x, 80), fill="#897482", width=2)
rd.rounded_rectangle((86, 45, 113, 61), radius=4, fill="#23263c", outline="#c8a8a3", width=2)
rd.ellipse((92, 69, 110, 87), fill="#c19a7c", outline="#ead0ae", width=2)
rd.ellipse((98, 75, 104, 81), fill="#352d43")
rd.line((104, 30, 118, 7), fill="#bcb0c7", width=3)
rd.ellipse((115, 4, 121, 10), fill="#d7bedc")
rd.rectangle((33, 92, 112, 96), fill="#d7b49a")
radio.save(ASSETS / "radio-illustration.png", optimize=True)

clock = Image.new("RGBA", (144, 126), (0, 0, 0, 0))
cd = ImageDraw.Draw(clock)
cd.ellipse((13, 105, 131, 120), fill=(10, 9, 19, 105))
cd.rounded_rectangle((20, 27, 124, 101), radius=10, fill="#342c3c", outline="#c3a995", width=4)
cd.rounded_rectangle((28, 36, 116, 83), radius=6, fill="#161b29", outline="#887987", width=2)
cd.rounded_rectangle((36, 44, 108, 75), radius=4, fill="#222536", outline="#514659", width=2)
cd.text((42, 48), "22:10", fill="#f0c69d", stroke_width=0)
cd.ellipse((51, 87, 64, 100), fill="#cfaa91", outline="#e4c5a8", width=2)
cd.ellipse((80, 87, 93, 100), fill="#cfaa91", outline="#e4c5a8", width=2)
cd.line((61, 27, 54, 16), fill="#bba5b2", width=3)
cd.line((83, 27, 90, 16), fill="#bba5b2", width=3)
clock.save(ASSETS / "clock-illustration.png", optimize=True)

door = Image.new("RGBA", (232, 316), (0, 0, 0, 0))
dd = ImageDraw.Draw(door)
dd.rounded_rectangle((8, 7, 224, 307), radius=8, fill="#171726", outline="#d0bdd6", width=4)
dd.rounded_rectangle((18, 17, 214, 298), radius=5, fill="#56475c", outline="#9f8da6", width=3)
dd.rectangle((30, 30, 202, 284), fill="#28283d", outline="#b39db5", width=3)
dd.rectangle((40, 41, 192, 273), fill="#302c45", outline="#766780", width=2)
dd.rectangle((50, 52, 182, 133), fill="#39344e", outline="#a18da8", width=3)
dd.rectangle((50, 147, 182, 260), fill="#24273c", outline="#a18da8", width=3)
dd.rectangle((62, 63, 170, 122), fill="#444058", outline="#6f6684", width=2)
dd.rectangle((62, 158, 170, 249), fill="#342e47", outline="#6f6684", width=2)
for y in (75, 89, 103, 171, 185, 199, 213, 227):
    dd.line((70, y, 162, y), fill="#51475e", width=2)
dd.ellipse((169, 143, 183, 157), fill="#e1c08f", outline="#fff0c8", width=2)
dd.rectangle((174, 156, 178, 170), fill="#c69b7a")
dd.ellipse((26, 32, 35, 41), fill="#d4b9d3")
dd.ellipse((197, 32, 206, 41), fill="#d4b9d3")
door.save(ASSETS / "record-door.png", optimize=True)

def make_gradient(size, top, bottom):
    image = Image.new("RGB", size)
    px = image.load()
    for y in range(size[1]):
        t = y / max(1, size[1] - 1)
        color = tuple(round(a * (1 - t) + b * t) for a, b in zip(top, bottom))
        for x in range(size[0]):
            px[x, y] = color
    return image

entry = make_gradient((960, 540), (45, 41, 60), (76, 61, 72))
ed = ImageDraw.Draw(entry)
ed.polygon([(0, 360), (960, 310), (960, 540), (0, 540)], fill="#403545")
ed.polygon([(0, 395), (960, 340), (960, 540), (0, 540)], fill="#51414a")
for i in range(11):
    yy = 402 + i * 14
    ed.line((0, yy, 960, yy - 56), fill="#66525b", width=2)
for i in range(13):
    xx = i * 82
    ed.line((xx, 390, xx + 12, 540), fill="#392f3e", width=2)
# Glazed entry door, mailbox wall, intercom and warm ceiling light.
ed.rectangle((80, 83, 446, 374), fill="#27293b", outline="#baa5bb", width=7)
ed.rectangle((97, 101, 257, 357), fill="#344157", outline="#94869f", width=4)
ed.rectangle((271, 101, 429, 357), fill="#273446", outline="#94869f", width=4)
for x in (110, 286):
    ed.rectangle((x, 119, x + 126, 337), fill="#344258")
    for yy in range(137, 322, 37):
        ed.line((x + 9, yy, x + 115, yy - 7), fill="#6e7187", width=2)
ed.line((178, 112, 170, 337), fill="#b4a6ba", width=3)
ed.line((351, 112, 348, 337), fill="#b4a6ba", width=3)
ed.ellipse((409, 214, 421, 226), fill="#edc794")
ed.rectangle((540, 140, 790, 337), fill="#574956", outline="#b497a4", width=5)
for r in range(4):
    for c in range(5):
        x, y = 555 + c * 44, 153 + r * 43
        ed.rounded_rectangle((x, y, x + 35, y + 32), radius=2, fill="#a28b92", outline="#d1bba8", width=2)
        ed.rectangle((x + 5, y + 10, x + 29, y + 22), fill="#493f50")
ed.rounded_rectangle((824, 174, 899, 277), radius=5, fill="#24283a", outline="#b9a3b8", width=4)
for i in range(4):
    ed.ellipse((840 + (i % 2) * 22, 194 + (i // 2) * 22, 848 + (i % 2) * 22, 202 + (i // 2) * 22), fill="#d9b78b")
ed.ellipse((442, 37, 520, 62), fill="#ecc58f")
ed.ellipse((452, 45, 510, 76), fill="#f4d7a5")
entry.save(ASSETS / "apartment-entrance-bg.png", quality=94)

hall_source = Image.open(HALL_REFERENCE).convert("RGB")
corridor = hall_source.copy()
# Remove the screenshot-only hearts and pause icon by continuing the ceiling tiles.
corridor.paste(hall_source.crop((260, 12, 500, 92)).resize((260, 92), Image.Resampling.LANCZOS), (0, 0))
corridor.paste(hall_source.crop((1425, 12, 1550, 92)).resize((122, 80), Image.Resampling.LANCZOS), (1550, 0))
# Replace the screenshot's static character with a clean 701 door and reflective floor.
door_crop = hall_source.crop((1512, 207, 1672, 627)).resize((232, 420), Image.Resampling.LANCZOS)
corridor.paste(door_crop, (746, 207))
hd = ImageDraw.Draw(corridor)
hd.rectangle((861, 285, 904, 316), fill="#292638")
hd.rectangle((865, 289, 900, 312), fill="#3c3546")
hd.text((870, 290), "701", fill="#e4d7dc")
corridor.paste(hall_source.crop((908, 627, 1022, 711)), (790, 627))
corridor = corridor.resize((960, 540), Image.Resampling.LANCZOS)
corridor.save(ASSETS / "apartment-corridor-bg.png", quality=95)

entry_door = Image.new("RGBA", (144, 252), (0, 0, 0, 0))
pd = ImageDraw.Draw(entry_door)
pd.rounded_rectangle((5, 5, 139, 248), radius=8, fill="#1b1b2a", outline="#cfbbcd", width=5)
pd.rounded_rectangle((16, 17, 128, 236), radius=5, fill="#4c3e50", outline="#8e7e96", width=4)
pd.rectangle((28, 30, 116, 218), fill="#314156", outline="#b6a1b5", width=3)
pd.rectangle((37, 42, 106, 121), fill="#547082", outline="#c0b0c0", width=3)
pd.rectangle((37, 132, 106, 207), fill="#374157", outline="#a394a9", width=3)
pd.line((43, 60, 96, 53), fill="#b6c2c8", width=2)
pd.line((44, 73, 95, 66), fill="#8294a8", width=2)
pd.ellipse((97, 153, 107, 163), fill="#e7c38f", outline="#f6e5bc", width=2)
pd.rounded_rectangle((44, 17, 102, 31), radius=3, fill="#d5c3d3", outline="#46394d", width=2)
entry_door.save(ASSETS / "apartment-entry-door.png", optimize=True)

print("Built scene backgrounds and detailed prop illustrations in", ASSETS)
