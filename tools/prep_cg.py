"""ChatGPT で生成したCG（1536×1024 など）を、ゲームの背景（1366×1024・4:3）に仕上げる。

使い方（Mac：/usr/bin/python3、リポジトリのルートで実行）
    python tools/prep_cg.py <生成した画像> <出力名>            例: python tools/prep_cg.py ~/Downloads/happy_champagne_v02.png happy_champagne
    オプション
      --x 85          4:3 に切り抜く左端（拡大後の px）。省略すると中央（1536×1024 なら 85）
      --y 0           縦が余るとき（4:3 より縦長で生成したとき）の上端。省略すると中央
      --match         色味を 06（assets/bg/06_ss1_scene.png）に寄せる。--match 0.6 のように強さ 0〜1 も指定できる（省略時 0.6）
      --pixel 2       ドット感を足す（1/2 に縮めて最近傍で戻す）。06〜08 よりなめらかに出たときだけ使う
      --check         仕上げた絵にメッセージウィンドウの位置（y 716〜996）を重ねた確認用画像も書き出す

出力: assets/bg/<出力名>.png（1366×1024）。scenario.js は同じ名前を読むので、置くだけでゲームに出る。
"""
import argparse, os
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BG = os.path.join(ROOT, "assets", "bg")
W, H = 1366, 1024


def srgb_to_lab(a):
    a = a / 255.0
    a = np.where(a > 0.04045, ((a + 0.055) / 1.055) ** 2.4, a / 12.92)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = np.einsum("...j,ij->...i", a, m) / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def lab_to_srgb(lab):
    fy = (lab[..., 0] + 16) / 116
    fx, fz = fy + lab[..., 1] / 500, fy - lab[..., 2] / 200
    f = np.stack([fx, fy, fz], -1)
    xyz = np.where(f ** 3 > 0.008856, f ** 3, (f - 16 / 116) / 7.787) * np.array([0.95047, 1.0, 1.08883])
    m = np.array([[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]])
    a = np.einsum("...j,ij->...i", xyz, m)
    a = np.where(a > 0.0031308, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - 0.055, 12.92 * a)
    return np.clip(a * 255, 0, 255)


def match(im, ref, k):
    """mean / spread of each Lab channel moved toward the reference by k (0..1)"""
    a, r = srgb_to_lab(np.asarray(im, float)), srgb_to_lab(np.asarray(ref, float))
    out = a.copy()
    for c in range(3):
        m0, s0, m1, s1 = a[..., c].mean(), a[..., c].std() + 1e-6, r[..., c].mean(), r[..., c].std()
        out[..., c] = (a[..., c] - m0) * (s1 / s0) + m1
    return Image.fromarray(lab_to_srgb(a + (out - a) * k).astype(np.uint8))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("name")
    ap.add_argument("--x", type=int); ap.add_argument("--y", type=int); ap.add_argument("--match", nargs="?", const=0.6, type=float)
    ap.add_argument("--pixel", type=int); ap.add_argument("--check", action="store_true")
    o = ap.parse_args()

    im = Image.open(os.path.expanduser(o.src)).convert("RGB")
    s = max(H / im.height, W / im.width)                    # cover 1366x1024 without distortion
    im = im.resize((max(W, round(im.width * s)), max(H, round(im.height * s))), Image.LANCZOS)
    x = (im.width - W) // 2 if o.x is None else max(0, min(o.x, im.width - W))
    y = (im.height - H) // 2 if o.y is None else max(0, min(o.y, im.height - H))
    im = im.crop((x, y, x + W, y + H))
    if o.match:
        im = match(im, Image.open(os.path.join(BG, "06_ss1_scene.png")).convert("RGB"), o.match)
    if o.pixel and o.pixel > 1:
        im = im.resize((W // o.pixel, H // o.pixel), Image.LANCZOS).resize((W, H), Image.NEAREST)
    out = os.path.join(BG, o.name + ".png")
    im.save(out)
    print("saved", os.path.relpath(out, ROOT), im.size, "crop x, y =", x, y)
    if o.check:
        c = im.convert("RGBA"); ov = Image.new("RGBA", c.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        d.rounded_rectangle((36, 752, 1330, 996), 20, fill=(38, 59, 89, 150), outline=(184, 223, 244, 255), width=6)
        d.rounded_rectangle((60, 716, 260, 774), 14, fill=(184, 223, 244, 230))
        c.alpha_composite(ov)
        p = os.path.join(ROOT, "tools", "_check_" + o.name + ".jpg")
        c.convert("RGB").save(p, quality=88); print("check", os.path.relpath(p, ROOT))


if __name__ == "__main__":
    main()
