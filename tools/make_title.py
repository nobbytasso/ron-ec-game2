"""タイトル画面の絵（assets/bg/title.png、1366×1024）を、イラストボード用の元絵から組み直す。

使い方（Mac：/usr/bin/python3、リポジトリのルートで実行）
    python tools/make_title.py [--src <プロジェクトフォルダ>] [--pixel 2] [--check]

元絵（プロジェクトフォルダの 03-generated/）
    02_background/02_bg_FINAL.png    背景（縦長 2:3）。月と屋根が入る上側を 4:3 で切り出す
    01_main_visual/01_main_FINAL.png ロン（透過）。右側、耳の上から太もものあたりまで
    03_logo/03_logo_FINAL.png        タイトルロゴ（透過）。左側、イラストボードと同じく 15° 傾ける
下中央は「クリックでスタート」（index.html が重ねる）のために空けておく。
--pixel 2 で 06〜08 と同じドット感にする（1/2 に縮めて最近傍で戻す）。
"""
import argparse, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SRC = os.path.expanduser("~/Library/CloudStorage/GoogleDrive-nmorii@nobrand.studio/マイドライブ/入稿用/Ron20261205")
W, H = 1366, 1024

# layout (title screen px)
BG_Y = 0.07            # top of the 4:3 window in the scaled background, as a fraction of its height
CHAR_H = 1560          # height of the whole (trimmed) character after scaling; the legs run past the bottom
CHAR_CX, CHAR_TOP = 985, 46
LOGO_W, LOGO_CX, LOGO_CY = 640, 372, 520


def trim(im, thr=8):
    a = np.asarray(im).copy()
    al = a[..., 3]
    box = Image.fromarray(((al > thr) * 255).astype(np.uint8)).getbbox()
    al[al <= thr] = 0
    a[al == 0, :3] = 0
    return Image.fromarray(a).crop(box)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=DEFAULT_SRC); ap.add_argument("--pixel", type=int); ap.add_argument("--check", action="store_true")
    o = ap.parse_args()
    g = lambda p: os.path.join(o.src, "03-generated", p)

    bg = Image.open(g("02_background/02_bg_FINAL.png")).convert("RGB")
    s = W / bg.width
    bg = bg.resize((W, round(bg.height * s)), Image.LANCZOS)
    y = round(bg.height * BG_Y)
    img = bg.crop((0, y, W, y + H)).convert("RGBA")

    ch = trim(Image.open(g("01_main_visual/01_main_FINAL.png")).convert("RGBA"))
    k = CHAR_H / ch.height
    ch = ch.resize((round(ch.width * k), CHAR_H), Image.LANCZOS)
    img.alpha_composite(ch.crop((0, 0, ch.width, H - CHAR_TOP)), (round(CHAR_CX - ch.width / 2), CHAR_TOP))

    lg = trim(Image.open(g("03_logo/03_logo_FINAL.png")).convert("RGBA"))
    lg = lg.resize((LOGO_W, round(lg.height * LOGO_W / lg.width)), Image.LANCZOS).rotate(15, expand=True, resample=Image.BICUBIC)
    img.alpha_composite(lg, (round(LOGO_CX - lg.width / 2), round(LOGO_CY - lg.height / 2)))

    out = img.convert("RGB")
    if o.pixel and o.pixel > 1:
        out = out.resize((W // o.pixel, H // o.pixel), Image.LANCZOS).resize((W, H), Image.NEAREST)
    p = os.path.join(ROOT, "assets", "bg", "title.png")
    out.save(p)
    print("saved", os.path.relpath(p, ROOT), out.size)
    if o.check:                                       # where index.html puts 「クリックでスタート」
        c = out.copy(); d = ImageDraw.Draw(c)
        d.rectangle((W // 2 - 150, H - 64 - 44, W // 2 + 150, H - 64), outline=(255, 0, 128), width=3)
        q = os.path.join(ROOT, "tools", "_check_title.jpg"); c.save(q, quality=88); print("check", os.path.relpath(q, ROOT))


if __name__ == "__main__":
    main()
