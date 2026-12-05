"""PWA のアイコンとストア用スクリーンショットを作るスクリプト（Python＋Pillow）

  python tools/make_icons.py

元絵：assets/bg/title.png（ロンちゃんの顔まわりを正方形に切り出す）
出力：assets/pwa/
  icon-192.png / icon-512.png   ふつうのアイコン（顔のアップ）
  maskable-512.png              Android の丸や角丸に切り抜かれる用（顔を中央の安全域に収めるため広めに切る）
  apple-touch-icon.png          iPhone／iPad のホーム画面用（180×180）
  favicon-32.png                ブラウザのタブ用
  screenshot-1〜3.jpg           インストール画面に出る見本（reference/*_screen.png を JPEG に）
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/bg/title.png"
OUT = ROOT / "assets/pwa"

# 切り出す範囲（title.png 1366×1024 上の正方形：左, 上, 一辺）
FACE = (705, 40, 540)        # 顔・パンダ耳・中の牌
MASKABLE = (658, 0, 706)     # 顔が中央 80% の円に収まるよう広めに


def crop(img, box, size):
    x, y, s = box
    return img.crop((x, y, x + s, y + s)).resize((size, size), Image.LANCZOS)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    img = Image.open(SRC).convert("RGB")

    for size in (192, 512):
        crop(img, FACE, size).save(OUT / f"icon-{size}.png", optimize=True)
    crop(img, MASKABLE, 512).save(OUT / "maskable-512.png", optimize=True)
    crop(img, FACE, 180).save(OUT / "apple-touch-icon.png", optimize=True)
    crop(img, FACE, 32).save(OUT / "favicon-32.png", optimize=True)

    for i, name in enumerate(["06_ss1_screen.png", "07_ss2_screen.png", "08_ss3_screen.png"], 1):
        shot = Image.open(ROOT / "reference" / name).convert("RGB")
        shot.save(OUT / f"screenshot-{i}.jpg", quality=82, optimize=True, progressive=True)

    for p in sorted(OUT.iterdir()):
        print(f"{p.relative_to(ROOT)}  {p.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
