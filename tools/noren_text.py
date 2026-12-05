"""happy_open の暖簾に店名を入れる（店の内側から見るので左右反転）。

使い方（Mac：/usr/bin/python3、リポジトリのルートで実行）
    python tools/noren_text.py <生成した画像> <書き出す画像> [--text ひらきなおり] [--cx 932] [--cy 170] [--size 120] [--pitch 150]
暖簾の布（藍色）の上にだけ文字を置くので、前にいるロンの髪や、布と布のすき間には文字が乗らない。
書き出した画像を tools/prep_cg.py に渡して仕上げる。
"""
import argparse, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT = "/System/Library/AssetsV2/com_apple_MobileAsset_Font8/36a81f2dad2ef266c50802d85839e0201fcf4e57.asset/AssetData/ToppanBunkyuMidashiMinchoStdN-ExtraBold.otf"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--text", default="ひらきなおり"); ap.add_argument("--font", default=FONT)
    ap.add_argument("--cx", type=int, default=932); ap.add_argument("--cy", type=int, default=170)
    ap.add_argument("--size", type=int, default=120); ap.add_argument("--pitch", type=int, default=150)
    ap.add_argument("--top", type=int, default=15); ap.add_argument("--bottom", type=int, default=300)
    o = ap.parse_args()

    im = Image.open(os.path.expanduser(o.src)).convert("RGB")
    a = np.asarray(im).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    cloth = (b - r > 40) & (b > 90) & (b < 200) & (g < b - 35)          # indigo cloth only
    cloth[:o.top] = 0; cloth[o.bottom:] = 0
    m = Image.fromarray((cloth * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(7))

    # letters (seen from the back, so the whole line is mirrored), drawn at half size for the 2x pixel look
    t = Image.new("L", (im.width // 2, im.height // 2), 0); d = ImageDraw.Draw(t)
    f = ImageFont.truetype(o.font, o.size // 2)
    n = len(o.text)
    for i, ch in enumerate(o.text):
        x = (o.cx + (i - (n - 1) / 2) * o.pitch) / 2
        d.text((x, o.cy / 2), ch, font=f, fill=255, anchor="mm")
    t = t.transpose(Image.FLIP_LEFT_RIGHT)
    t = Image.fromarray(np.where(np.asarray(t) > 110, 255, 0).astype(np.uint8)).resize(im.size, Image.NEAREST)
    # mirror around cx, not the image centre
    shift = round(2 * o.cx - im.width)
    t = Image.fromarray(np.roll(np.asarray(t), shift, axis=1))

    k = (np.asarray(t) > 0) & (np.asarray(m) > 0)
    lum = a.mean(2); base = lum[cloth].mean() if cloth.any() else 80
    shade = np.clip(lum / base, 0.82, 1.15)[..., None]                  # keep the folds and leaf shadows
    ink = np.array([236, 230, 214]) * shade
    a[k] = a[k] * 0.12 + ink[k] * 0.88
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    out.save(os.path.expanduser(o.out)); print("saved", o.out)


if __name__ == "__main__":
    main()
