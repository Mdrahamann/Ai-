"""Procedural chalkboard (original, seeded, static): dark-gray slate with grain, faint eraser swipes and a soft vignette. -> ../project/board.png"""
import numpy as np, os
from scipy.ndimage import gaussian_filter
from PIL import Image
rng = np.random.default_rng(21); H, W = 1920, 1080
def noise(s): return gaussian_filter(rng.standard_normal((H, W)), s)
base = 44 + 3.0 * noise(60) / noise(60).std() * 0 + 0
cloud = noise(90); cloud /= np.abs(cloud).max(); mid = noise(14); mid /= np.abs(mid).max(); fine = rng.standard_normal((H, W)); fine = gaussian_filter(fine, 0.7)
img = 42 + 5.5 * cloud + 2.2 * mid + 3.0 * fine / fine.std() * 0.55
# eraser swipes: broad, low-contrast arcs of chalk haze
yy, xx = np.mgrid[0:H, 0:W].astype(float)
for k in range(9):
    cx, cy, r, w = rng.uniform(-200, 1300), rng.uniform(100, 1900), rng.uniform(500, 1500), rng.uniform(40, 110)
    d = np.abs(np.hypot(xx - cx, yy - cy) - r); arc = np.exp(-(d / w) ** 2) * rng.uniform(1.5, 4.0)
    arc *= (0.6 + 0.4 * gaussian_filter(rng.standard_normal((H, W)), 25) / 0.02 * 0.02)
    img += arc * (0.7 + 0.5 * (noise(3) / noise(3).std()) * 0.15)
v = ((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.72)) ** 2; img -= 14 * np.clip(v, 0, 1.6) ** 1.3
rgb = np.stack([img * 0.98, img * 1.03, img * 1.04], 2)       # slightly cool slate
Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(os.path.join(os.path.dirname(__file__), "..", "project", "board.png"))
print("board ok", rgb.mean())
