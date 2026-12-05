"""bad_venue の無地のボードに、本物のイラストボードを遠近に合わせて貼る。
ボードの中の対局画面（07）には、手前と同じ「赤いほつれの袖と手」を刷り込む。
--raised で、刷られた手だけが上がった差分（bad_venue_b）を作る。

使い方（Mac：/usr/bin/python3、リポジトリのルートで実行）
    python tools/venue_board.py <生成した画像> <ボードの画像> <書き出す画像> [--raised]
書き出した画像を tools/prep_cg.py に渡して仕上げる（手前の手が切れないよう --x 40）。

数値（ボードの四隅・袖の切り抜き範囲・対局画面の位置）は 03_bad_venue_v03.png 用。
別の版で作り直したときは QUAD と SLEEVE_BOX を測り直す。
"""
import argparse, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

QUAD = [(164, 71), (849, 131), (874, 611), (178, 657)]        # board corners in the CG: TL, TR, BR, BL
SLEEVE_BOX = (0, 540, 260, 1024)                              # the viewer's left hand and sleeve in the CG
SLEEVE_ERASE = [(175, 222, 260, 252), (58, 0, 82, 72), (143, 0, 167, 44), (214, 78, 260, 128)]   # stand, board edge, tape
SCREEN = (830, 1945, 1240, 2425)                              # table part of the match screen (07) in the board art
BOARD_COLOR = (188, 217, 253)


def homography(src, dst):
    """coefficients for Image.transform(PERSPECTIVE): maps dst (output) points to src (input) points"""
    A, B = [], []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()


def sleeve(cg):
    c = cg.crop(SLEEVE_BOX); a = np.asarray(c).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = a.mean(2)
    m = ((lum < 125) & (abs(r - b) < 40)) | ((r > g + 18) & (r > 150) & (g > 100) & (b < g + 10)) | ((r > 150) & (g < 90) & (b < 90))
    mi = Image.fromarray((m * 255).astype(np.uint8))
    for f in (ImageFilter.MaxFilter(3), ImageFilter.MinFilter(3), ImageFilter.MinFilter(3), ImageFilter.MaxFilter(3),
              ImageFilter.MaxFilter(5), ImageFilter.MinFilter(5)):
        mi = mi.filter(f)
    d = ImageDraw.Draw(mi)
    for box in SLEEVE_ERASE:
        d.rectangle(box, fill=0)
    s = c.convert("RGBA"); s.putalpha(mi)
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cg"); ap.add_argument("board"); ap.add_argument("out"); ap.add_argument("--raised", action="store_true")
    o = ap.parse_args()
    cg = Image.open(os.path.expanduser(o.cg)).convert("RGB")
    board = Image.open(os.path.expanduser(o.board)).convert("RGB")

    # 1. print the sleeve into the match screen
    x0, y0, x1, y1 = SCREEN
    sp = sleeve(cg)
    if o.raised:                                   # only the printed hand goes up, as if waving
        h = 400; sp = sp.resize((round(sp.width * h / sp.height), h), Image.LANCZOS)
        sp = sp.rotate(12, expand=True, resample=Image.BICUBIC)
        pos = (x0 + 10, y1 + 30 - sp.height)       # the sleeve still runs off the bottom of the screen
    else:                                          # resting low, next to the tiles
        h = 260; sp = sp.resize((round(sp.width * h / sp.height), h), Image.LANCZOS)
        pos = (x0 + 4, y1 + 90 - sp.height)
    layer = Image.new("RGBA", board.size, (0, 0, 0, 0)); layer.alpha_composite(sp, pos)
    clip = Image.new("L", board.size, 0); ImageDraw.Draw(clip).rectangle(SCREEN, fill=255)
    la = np.asarray(layer).copy(); la[..., 3] = la[..., 3] * (np.asarray(clip) > 0)
    board = board.convert("RGBA"); board.alpha_composite(Image.fromarray(la)); board = board.convert("RGB")

    # 2. warp the board onto the plain board in the CG (half resolution, then 2x nearest for the pixel look)
    W, H = cg.size
    q2 = [(x / 2, y / 2) for x, y in QUAD]
    src = [(0, 0), (board.width, 0), (board.width, board.height), (0, board.height)]
    small = board.transform((W // 2, H // 2), Image.PERSPECTIVE, homography(src, q2), Image.BICUBIC)
    a = np.asarray(small).astype(float) * 0.93 + 255 * 0.06       # a little glare from the ceiling lights
    warped = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((W, H), Image.NEAREST)

    # 3. only where the CG shows the plain board face (fingers, tape and the hand stay on top)
    v = np.asarray(cg).astype(int)
    m = (abs(v[..., 0] - BOARD_COLOR[0]) < 22) & (abs(v[..., 1] - BOARD_COLOR[1]) < 20) & (v[..., 2] > 235)
    poly = Image.new("L", (W, H), 0); ImageDraw.Draw(poly).polygon(QUAD, fill=255)
    m &= np.asarray(poly.filter(ImageFilter.MinFilter(3))) > 0
    mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    mi = mi.filter(ImageFilter.MaxFilter(3))                       # cover the soft fringe next to the edge line
    mi = Image.fromarray(((np.asarray(mi) > 0) & (np.asarray(poly.filter(ImageFilter.MinFilter(3))) > 0)).astype(np.uint8) * 255)
    out = cg.copy(); out.paste(warped, (0, 0), mi)
    out.save(os.path.expanduser(o.out)); print("saved", o.out)


if __name__ == "__main__":
    main()
