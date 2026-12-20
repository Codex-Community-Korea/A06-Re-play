from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "art-direction-board.png"
W, H = 1500, 920


def get_font(size, bold=False):
    names = ["C:/Windows/Fonts/malgunbd.ttf" if bold else "C:/Windows/Fonts/malgun.ttf", "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"]
    for name in names:
        if Path(name).exists():
            return ImageFont.truetype(name, size)
    return ImageFont.load_default()


F = {"xs": get_font(16), "sm": get_font(20), "md": get_font(26), "lg": get_font(38, True), "xl": get_font(54, True)}


def box(d, xy, fill, outline=None, width=1):
    d.rectangle(xy, fill=fill, outline=outline, width=width)


def txt(d, xy, value, size="sm", fill="#eef3ff", anchor=None):
    d.text(xy, value, font=F[size], fill=fill, anchor=anchor)


def person(d, x, y, coat, skin, accent, ghost=False):
    box(d, (x - 34, y + 96, x + 34, y + 104), "#050710")
    box(d, (x - 29, y + 5, x + 29, y + 72), "#080c17")
    box(d, (x - 23, y + 9, x + 23, y + 70), coat)
    box(d, (x - 17, y + 17, x + 17, y + 48), accent)
    box(d, (x - 20, y - 30, x + 20, y + 4), "#080c17")
    box(d, (x - 16, y - 26, x + 16, y + 1), skin)
    box(d, (x - 25, y - 34, x + 25, y - 27), "#080c17")
    box(d, (x - 16, y - 40, x + 21, y - 34), coat)
    box(d, (x - 10, y - 15, x - 4, y - 9), accent)
    box(d, (x + 5, y - 15, x + 11, y - 9), accent)
    box(d, (x - 32, y + 13, x - 23, y + 50), skin)
    box(d, (x + 23, y + 13, x + 32, y + 50), skin)
    box(d, (x - 23, y + 72, x - 6, y + 101), "#080c17")
    box(d, (x + 7, y + 72, x + 24, y + 101), "#080c17")


def prompt(d, x, y, accent, title, arrows):
    width = 190
    box(d, (x - width // 2, y - 64, x + width // 2, y + 22), "#0a0f1c", accent, 3)
    box(d, (x - width // 2 + 12, y - 52, x - width // 2 + 17, y + 10), accent)
    txt(d, (x, y - 42), title, "xs", accent, "mm")
    for i, arrow in enumerate(arrows):
        cx = x - (len(arrows) - 1) * 22 + i * 44
        box(d, (cx - 16, y - 4, cx + 16, y + 28), "#38486e" if i == 0 else "#1c2945", accent if i == 0 else "#445575", 2)
        txt(d, (cx, y + 12), arrow, "md", "#f5f7ff" if i == 0 else "#8796b7", "mm")
    box(d, (x - 2, y + 22, x + 2, y + 42), accent)
    box(d, (x - 8, y + 40, x + 8, y + 44), accent)


def scene(d, x, y, w, h, palette, variant):
    bg, wall, floor, line = palette
    box(d, (x, y, x + w, y + h), bg, "#53648a", 2)
    box(d, (x + 1, y + 1, x + w - 1, y + 58), wall)
    box(d, (x + 1, y + h - 180, x + w - 1, y + h - 1), floor)
    for i in range(6):
        xx = x + 18 + i * 70
        box(d, (xx, y + 82, xx + 49, y + 156), "#253b5a" if i % 2 else "#192943")
        box(d, (xx + 8, y + 96, xx + 25, y + 111), line)
        box(d, (xx + 31, y + 96, xx + 45, y + 111), line)
    for i in range(7):
        xx = x + 10 + i * 64
        box(d, (xx, y + h - 136, xx + 38, y + h - 132), line)
    box(d, (x + 22, y + 190, x + 130, y + 216), "#603f4d")
    box(d, (x + 34, y + 216, x + 43, y + 270), "#30243c")
    box(d, (x + 112, y + 216, x + 121, y + 270), "#30243c")
    box(d, (x + w - 112, y + 88, x + w - 25, y + h - 180), "#17223a", line, 2)
    box(d, (x + w - 93, y + 112, x + w - 45, y + 158), "#0b1221")
    box(d, (x + w // 2, y + 1, x + w // 2 + 3, y + 45), line)
    box(d, (x + w // 2 - 19, y + 44, x + w // 2 + 22, y + 51), "#0b1221")
    box(d, (x + w // 2 - 12, y + 39, x + w // 2 + 15, y + 46), palette[3])
    if variant == "neon":
        for i in range(12):
            xx = x + 5 + i * 37
            box(d, (xx, y + 8, xx + 19, y + 11), line)
    elif variant == "paper":
        for i in range(16):
            xx = x + 5 + ((i * 53) % (w - 20))
            yy = y + 10 + ((i * 37) % (h - 220))
            box(d, (xx, yy, xx + 3, yy + 3), line)
    else:
        for i in range(28):
            yy = y + 5 + i * 12
            box(d, (x + 2, yy, x + w - 2, yy + 1), line)


def variant(d, x, title, subtitle, key, palette, accent, tags):
    y, w, h = 130, 450, 640
    bg, wall, floor, line = palette
    box(d, (x, y, x + w, y + h), "#101827", "#4a5d82", 3)
    txt(d, (x + 24, y + 30), title, "lg", accent)
    txt(d, (x + 24, y + 66), subtitle, "sm", "#b8c3db")
    sx, sy, sw, sh = x + 20, y + 112, w - 40, 352
    scene(d, sx, sy, sw, sh, palette, key)
    person(d, sx + 168, sy + 244, "#405b92" if key != "paper" else "#6e5a50", "#d7ae82", accent)
    if key == "neon":
        person(d, sx + 302, sy + 246, "#536080", "#c5c9d8", "#f284a7", True)
        box(d, (sx + 299, sy + 202, sx + 335, sy + 206), "#f284a7")
    elif key == "paper":
        person(d, sx + 302, sy + 246, "#7b6a61", "#d5b58e", "#4d9289", True)
        box(d, (sx + 283, sy + 202, sx + 330, sy + 207), "#4d9289")
    else:
        box(d, (sx + 279, sy + 185, sx + 342, sy + 271), "#16152d")
        box(d, (sx + 288, sy + 201, sx + 333, sy + 246), "#bd528f")
        box(d, (sx + 294, sy + 212, sx + 303, sy + 222), "#73f4cf")
        box(d, (sx + 318, sy + 212, sx + 327, sy + 222), "#73f4cf")
    prompt(d, sx + 168, sy + 136, accent, "COUNTER", ["←", "↑", "→"])
    txt(d, (sx + 168, sy + 319), "PLAYER", "xs", accent, "mm")
    txt(d, (sx + 302, sy + 304), "MEMORY ECHO", "xs", "#f284a7", "mm")
    box(d, (x + 24, y + 494, x + w - 24, y + 496), line)
    txt(d, (x + 24, y + 528), "PALETTE", "xs", "#8997b8")
    for i, color in enumerate([bg, wall, floor, line, accent]):
        box(d, (x + 24 + i * 43, y + 548, x + 58 + i * 43, y + 580), color)
    for i, tag in enumerate(tags):
        xx = x + 24 + (i % 2) * 196
        yy = y + 596 + (i // 2) * 30
        box(d, (xx, yy, xx + 180, yy + 25), accent)
        txt(d, (xx + 90, yy + 12), tag, "xs", "#090d16", "mm")


img = Image.new("RGB", (W, H), "#080b13")
d = ImageDraw.Draw(img)
txt(d, (W // 2, 42), "OUT OF SYNC / ART DIRECTION BOARD", "xl", "#eef3ff", "mm")
txt(d, (W // 2, 88), "같은 필드 전투 UI를 세 가지 아트 톤으로 비교합니다. 최종 반영 전 선택 필요.", "md", "#9ba8c6", "mm")
variant(d, 35, "01  NEON NOIR", "도시의 밤 / 선명한 감정 대비", "neon", ("#0d1425", "#202d48", "#27334e", "#35547b"), "#8df1d2", ["추리 강조", "리듬 판정 강조", "밝은 포인트"])
variant(d, 525, "02  PAPER MEMORY", "낡은 기록 / 따뜻한 불안", "paper", ("#302b2d", "#6c5b53", "#7e6655", "#ad9272"), "#86c7b9", ["기억의 질감", "서사 강조", "레트로 필름"])
variant(d, 1015, "03  SIGNAL GHOST", "CRT 노이즈 / 비현실적 잔상", "ghost", ("#080f17", "#172b32", "#182a31", "#315c61"), "#73f4cf", ["보스 존재감", "글리치 연출", "공포 톤"])
txt(d, (W // 2, 892), "공통 규칙: 전투 방향키는 새 창이 아니라 플레이어 머리 위의 필드 노트로 표시", "sm", "#f4c978", "mm")
img.save(OUT)
print(OUT)
