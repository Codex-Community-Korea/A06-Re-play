from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "art-mood-board.png"
W, H = 1500, 860


def f(size, bold=False):
    path = Path("C:/Windows/Fonts/malgunbd.ttf" if bold else "C:/Windows/Fonts/malgun.ttf")
    if not path.exists():
        path = Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default()


F = {"s": f(17), "m": f(23), "l": f(36, True), "xl": f(52, True)}


def r(d, xy, fill, outline=None, width=1):
    d.rectangle(xy, fill=fill, outline=outline, width=width)


def t(d, xy, value, size="s", fill="#eef3ff", anchor=None):
    d.text(xy, value, font=F[size], fill=fill, anchor=anchor)


def line(d, points, fill, width=1):
    d.line(points, fill=fill, width=width)


def silhouette(d, x, y, coat, skin, accent):
    r(d, (x-27, y+3, x+27, y+74), "#070b12")
    r(d, (x-21, y+9, x+21, y+68), coat)
    r(d, (x-16, y+20, x+16, y+49), accent)
    r(d, (x-19, y-22, x+19, y+5), "#070b12")
    r(d, (x-15, y-18, x+15, y+2), skin)
    r(d, (x-24, y-28, x+24, y-22), "#070b12")
    r(d, (x-16, y-34, x+18, y-28), coat)
    r(d, (x-20, y+70, x-4, y+99), "#070b12")
    r(d, (x+5, y+70, x+21, y+99), "#070b12")


def paper(d, x, y, w, h, fill, line_color):
    r(d, (x, y, x+w, y+h), fill, line_color, 1)
    r(d, (x+8, y+10, x+w-12, y+13), line_color)
    r(d, (x+8, y+21, x+w-26, y+24), line_color)
    r(d, (x+8, y+32, x+w-18, y+35), line_color)


def tile(d, x, title, subtitle, palette, kind):
    y, w, h = 112, 450, 590
    bg, wall, floor, accent, warm = palette
    r(d, (x, y, x+w, y+h), "#101827", "#506386", 2)
    t(d, (x+24, y+28), title, "l", accent)
    t(d, (x+24, y+66), subtitle, "s", "#a8b5d1")
    sx, sy, sw, sh = x+18, y+102, w-36, 356
    r(d, (sx, sy, sx+sw, sy+sh), bg, "#4b5b76", 2)
    r(d, (sx, sy, sx+sw, sy+62), wall)
    r(d, (sx, sy+258, sx+sw, sy+sh), floor)
    if kind == "alley":
        r(d, (sx, sy+62, sx+112, sy+258), "#111a25")
        r(d, (sx+sw-112, sy+62, sx+sw, sy+258), "#161b28")
        for i in range(4):
            xx = sx+18+i*58
            r(d, (xx, sy+95+(i%2)*46, xx+30, sy+114+(i%2)*46), warm if i%2 else "#334d62")
        line(d, [(sx, sy+80), (sx+sw, sy+121)], "#11131c", 3)
        line(d, [(sx+sw-20, sy), (sx+90, sy+250)], "#11131c", 4)
        r(d, (sx+sw-81, sy+86, sx+sw-45, sy+192), accent)
        t(d, (sx+sw-63, sy+130), "RE", "s", "#0a1119", "mm")
        r(d, (sx+47, sy+205, sx+133, sy+228), "#59434a")
        r(d, (sx+59, sy+228, sx+68, sy+270), "#302536")
        r(d, (sx+116, sy+228, sx+125, sy+270), "#302536")
        silhouette(d, sx+190, sy+240, "#3e5a91", "#d7ae82", accent)
        paper(d, sx+207, sy+169, 50, 33, "#d7bd96", "#665347")
        for i in range(7):
            r(d, (sx+25+i*63, sy+300+(i%2)*8, sx+54+i*63, sy+303+(i%2)*8), "#445263")
    elif kind == "archive":
        for i in range(4):
            xx = sx+20+i*94
            r(d, (xx, sy+74, xx+68, sy+254), "#5b514b", "#a98d6f", 1)
            for j in range(4):
                paper(d, xx+8, sy+87+j*38, 50, 27, "#d9c09a" if j%2 else "#af9271", "#6d5a4e")
        line(d, [(sx+25, sy+58), (sx+sw-25, sy+58)], "#c1a381", 2)
        for i in range(5):
            xx=sx+44+i*72
            line(d, [(xx, sy+59), (xx+31, sy+99)], "#c1a381", 1)
            r(d, (xx+29, sy+98, xx+65, sy+121), "#d9c09a")
        silhouette(d, sx+217, sy+238, "#705e54", "#d3b189", accent)
        r(d, (sx+195, sy+214, sx+239, sy+219), accent)
        for i in range(12):
            r(d, (sx+8+(i*41)%sw, sy+35+(i*27)%185, sx+10+(i*41)%sw, sy+37+(i*27)%185), "#e6d7b5")
    else:
        for i in range(26):
            yy=sy+8+i*12
            r(d, (sx+2, yy, sx+sw-2, yy+1), "#2e5559")
        r(d, (sx+55, sy+73, sx+150, sy+222), "#101822")
        r(d, (sx+69, sy+91, sx+137, sy+204), "#203e46")
        r(d, (sx+sw-150, sy+113, sx+sw-54, sy+256), "#100f1e")
        r(d, (sx+sw-140, sy+127, sx+sw-64, sy+244), "#9b4d82")
        r(d, (sx+sw-124, sy+153, sx+sw-111, sy+166), accent)
        r(d, (sx+sw-91, sy+153, sx+sw-78, sy+166), accent)
        silhouette(d, sx+198, sy+242, "#264457", "#b4b8c8", accent)
        r(d, (sx+218, sy+180, sx+250, sy+195), "#bd528f")
        for i in range(11):
            r(d, (sx+25+i*52, sy+291+(i%3)*7, sx+45+i*52, sy+294+(i%3)*7), "#42636a")
    r(d, (x+24, y+488, x+w-24, y+490), accent)
    t(d, (x+24, y+520), "MOOD", "s", "#8997b8")
    for i, color in enumerate([bg, wall, floor, accent, warm]):
        r(d, (x+24+i*43, y+540, x+58+i*43, y+572), color)
    t(d, (x+24, y+585), "공간의 질감이 먼저 읽히는 아트 방향", "s", "#d9c29e")


img = Image.new("RGB", (W, H), "#080b13")
d = ImageDraw.Draw(img)
t(d, (W//2, 42), "OUT OF SYNC / MOOD STUDIES", "xl", "#eef3ff", "mm")
t(d, (W//2, 78), "시연 예시의 골목 밀도와 대비만 참고한 전체 아트 분위기 후보", "m", "#9ba8c6", "mm")
tile(d, 35, "A  AFTER RAIN", "젖은 골목 · 따뜻한 창문 · 사건 메모", ("#101a25", "#1b2937", "#202b36", "#8df1d2", "#b88461"), "alley")
tile(d, 525, "B  DUSTED ARCHIVE", "낡은 사무소 · 종이 기록 · 조용한 불안", ("#332c2b", "#5d514a", "#705b4b", "#86c7b9", "#d9c09a"), "archive")
tile(d, 1015, "C  GHOST SIGNAL", "CRT 잔상 · 녹색 노이즈 · 보스의 비현실", ("#071116", "#11272d", "#153037", "#73f4cf", "#bd528f"), "ghost")
t(d, (W//2, 820), "공통 기반: 큼직한 픽셀 실루엣 / 절제된 색감 / 단서가 놓인 현실적인 공간 / 전투 노트는 플레이어 머리 위", "s", "#f4c978", "mm")
img.save(OUT)
print(OUT)
