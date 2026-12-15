"""Procedural deep blue-gray chalkboard (seeded, static, original). -> ../project/board.png"""
import numpy as np, os
from scipy.ndimage import gaussian_filter
from PIL import Image
rng = np.random.default_rng(77); H, W = 1920, 1080
def noise(s): n = gaussian_filter(rng.standard_normal((H, W)), s); return n / np.abs(n).max()
img = 0.0 + 4.5 * noise(110) + 2.2 * noise(16) + 1.6 * gaussian_filter(rng.standard_normal((H, W)), 0.8) / 0.28 * 0.25
yy, xx = np.mgrid[0:H, 0:W].astype(float)
for k in range(10):                                                    # broad eraser swipes
    cx, cy, r, w = rng.uniform(-300, 1400), rng.uniform(0, 2000), rng.uniform(450, 1600), rng.uniform(45, 120)
    img += np.exp(-((np.abs(np.hypot(xx - cx, yy - cy) - r)) / w) ** 2) * rng.uniform(1.2, 3.6)
v = ((xx - W / 2) / (W * 0.78)) ** 2 + ((yy - H / 2) / (H * 0.7)) ** 2
base = np.array([36.0, 49.0, 63.0])                                    # deep blue-gray
rgb = np.stack([base[i] + img * (0.9, 1.0, 1.1)[i] for i in range(3)], 2) - 15 * np.clip(v, 0, 1.6)[..., None] ** 1.3
Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(os.path.join(os.path.dirname(__file__), "..", "project", "board.png")); print("board ok", rgb.mean((0, 1)))
