"""Pixel-level safe-area check on rendered frames: any non-background ink outside x 100..900 / y 200..1600 is reported.
   python3 check_ink.py <frames_dir>   (frames from render_frames.js)"""
import sys, glob, numpy as np
from PIL import Image
files = sorted(glob.glob(sys.argv[1] + "/*.png")); bad = 0; worst = [10**9, 10**9, -1, -1]
for f in files:
    a = np.asarray(Image.open(f).convert("RGB")).astype(int)
    ink = (np.abs(a - np.array([11, 13, 16])).max(2) > 40)         # anything clearly brighter/different than the near-black background
    ys, xs = np.where(ink)
    if not len(xs): continue
    l, t, r, b = xs.min(), ys.min(), xs.max(), ys.max()
    worst = [min(worst[0], l), min(worst[1], t), max(worst[2], r), max(worst[3], b)]
    if l < 100 or t < 200 or r > 900 or b > 1600:
        bad += 1; print(f"{f.split('/')[-1]}: ink box x {l}-{r}, y {t}-{b}  <- outside the safe area (100..900 x 200..1600)")
print(f"{len(files)} frames, {bad} outside the safe area; overall ink box x {worst[0]}-{worst[2]}, y {worst[1]}-{worst[3]}")
