"""Pixel-level safe-area check: any non-background ink outside x 100..900 / y 220..1540 is reported.  python3 check_ink.py <frames_dir> [step]"""
import sys, glob, numpy as np
from PIL import Image
files = sorted(glob.glob(sys.argv[1] + "/*.png"))[::int(sys.argv[2]) if len(sys.argv) > 2 else 1]; bad = 0; worst = [10**9, 10**9, -1, -1]
for f in files:
    a = np.asarray(Image.open(f).convert("RGB")).astype(int)
    ink = (np.abs(a - np.array([9, 11, 14])).max(2) > 45); ys, xs = np.where(ink)
    if not len(xs): continue
    l, t, r, b = xs.min(), ys.min(), xs.max(), ys.max(); worst = [min(worst[0], l), min(worst[1], t), max(worst[2], r), max(worst[3], b)]
    if l < 100 or t < 220 or r > 900 or b > 1540: bad += 1; print(f"{f.split('/')[-1]}: ink box x {l}-{r}, y {t}-{b}  <- outside")
print(f"{len(files)} frames, {bad} outside the safe area; overall ink box x {worst[0]}-{worst[2]}, y {worst[1]}-{worst[3]}")
