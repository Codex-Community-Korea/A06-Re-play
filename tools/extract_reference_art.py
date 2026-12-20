from pathlib import Path
from PIL import Image
from PIL import ImageEnhance, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "reference-art"
ASSETS.mkdir(parents=True, exist_ok=True)

city = Image.open(Path(r"C:\Users\jseoy\Downloads\아웃 오브 싱크_ 탐정들의 도시 미스터리.png")).convert("RGB")
room_day = Image.open(Path(r"C:\Users\jseoy\OneDrive\문서\카카오톡 받은 파일\KakaoTalk_20261220_121719104.png")).convert("RGB")
room_night = Image.open(Path(r"C:\Users\jseoy\OneDrive\문서\카카오톡 받은 파일\KakaoTalk_20261220_122143587.png")).convert("RGB")
faces = Image.open(Path(r"C:\Users\jseoy\Downloads\두 얼굴, 하나의 인물_ 아웃 오브 싱크.png")).convert("RGB")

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
print("Prepared 5 cropped reference art assets in", ASSETS)
