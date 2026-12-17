# Original cue + room sound for "The First Seat." -- pure numpy synthesis (no samples, no vocals, no voiceover).
# Felt piano (additive piano model, felt-dampened: dark, soft attack, quick upper-partial decay, felt and key noise),
# A-flat major. Two notes open the reel; short phrases each night; a subtle lift as the house fills; space while the
# performer turns and kneels; a warm chord on the handclasp (16.7 s); a quiet ending.
# Room: soft room tone, a murmur that grows with the audience, a short applause swell at the full-house reveal,
# soft lighting-change thumps, footsteps on the stage boards, cloth at the handclasp.
import os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 23.0; N = int(SR * DUR); CLASP = 16.7
L = np.zeros(N); R = np.zeros(N); T = np.arange(N) / SR
rng = np.random.default_rng(2323)
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def add(sig, t0, pan=0.0, g=1.0):
    i = int(round(t0 * SR)); s = sig[:max(0, N - i)] * g
    L[i:i + len(s)] += s * np.sqrt(0.5 * (1 - pan)); R[i:i + len(s)] += s * np.sqrt(0.5 * (1 + pan))
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)

def felt(m, vel=0.4, dur=6.0):
    f0 = hz(m); n = int(SR * dur); t = np.arange(n) / SR; s = np.zeros(n)
    B = 0.0003 * (f0 / 261.6) ** 0.5
    for k in range(1, int(min(10, (SR / 2.3) / f0)) + 1):
        fk = k * f0 * np.sqrt(1 + B * k * k)
        amp = (1 / k ** 1.4) * np.exp(-(k - 1) * (0.85 - 0.4 * vel))              # felt: very dark upper partials
        e = 0.5 * np.exp(-t / (0.28 / (1 + 0.4 * k))) + 0.5 * np.exp(-t / (5.0 / (1 + 0.3 * k) * (261.6 / f0) ** 0.4))
        for det in (-0.8, 0.0, 1.0): s += amp * e * np.sin(2 * np.pi * fk * (1 + det / 1730) * t + rng.uniform(0, 6.28)) / 3
    a = int(SR * 0.012); s[:a] *= np.linspace(0, 1, a) ** 0.8                     # soft hammer
    th = int(SR * 0.06); s[:th] += filt(rng.standard_normal(th), 'low', 220) * np.exp(-np.arange(th) / (SR * 0.01)) * 0.3 * vel   # felt thump
    kn = int(SR * 0.03); s[:kn] += filt(rng.standard_normal(kn), 'band', [600, 2500]) * np.linspace(1, 0, kn) * 0.02          # key noise (close)
    s = filt(s, 'low', 2400)
    fl = int(SR * 0.4); s[-fl:] *= np.linspace(1, 0, fl)
    return s * 0.25 * (0.4 + vel)
def chord(ms, t0, vel=0.4, roll=0.03, dur=6.0, g=1.0, pan=0.0):
    for i, m in enumerate(ms): add(felt(m, vel, dur), t0 + i * roll, pan + (i - len(ms) / 2) * 0.05, g)

Ab2, Db3, Eb3, F3, Ab3, Bb3, C4, Db4, Eb4, F4, G4, Ab4, Bb4, C5, Db5, Eb5 = 44, 49, 51, 53, 56, 58, 60, 61, 63, 65, 67, 68, 70, 72, 73, 75

# ---- night 1: two notes, then a small phrase ----
add(felt(Ab3, 0.45, 6), 0.0, -0.15); add(felt(Eb4, 0.4, 6), 0.42, 0.1)
for t0, m in [(1.45, C5), (2.05, Bb4), (2.5, Ab4)]: add(felt(m, 0.32, 3.5), t0, 0.15, 0.8)
# ---- night 2: Db, a little more ----
add(felt(Db3, 0.4, 5), 3.2, -0.2);
for t0, m in [(3.25, F4), (3.7, Ab4), (4.25, C5), (4.85, Bb4), (5.6, Ab4), (6.1, F4)]: add(felt(m, 0.32, 3.5), t0, 0.15, 0.8)
# ---- night 3: F minor colour, held on the glance ----
add(felt(F3, 0.42, 5), 6.65, -0.2); add(felt(C4, 0.35, 5), 6.7, -0.05, 0.7)
for t0, m in [(6.75, Ab4), (7.3, C5), (8.4, Bb4), (8.85, Ab4), (9.3, Eb4)]: add(felt(m, 0.34, 3.5), t0, 0.15, 0.85)
# ---- full house: the lift (fuller voicing, low root, rising line) ----
chord([37, Ab2, F3, Ab3, C4, Eb4], 10.05, vel=0.5, roll=0.05, dur=5.0, g=0.85)            # Db add9 colour, low Db2
for t0, m in [(10.6, Ab4), (11.05, C5), (11.5, Eb5), (11.95, Db5), (12.35, C5)]: add(felt(m, 0.38, 3.5), t0, 0.15, 0.85)
add(felt(Eb3, 0.35, 4), 11.5, -0.2, 0.7)
# the pause, then the turn: one quiet note as they change direction
add(felt(Eb5, 0.28, 4.5), 13.05, 0.1, 0.55)
# (space: 13.6 - 16.7 -- room only)
# ---- handclasp: warm A-flat major 9 ----
chord([32, Ab2, Eb3, C4, G4, Bb4, C5], CLASP, vel=0.42, roll=0.035, dur=DUR - CLASP, g=0.95)
# ---- ending: quiet, two high notes as the line appears ----
add(felt(Eb5, 0.24, 4), 19.5, 0.1, 0.45); add(felt(C5, 0.22, 3.5), 20.7, 0.1, 0.4)
MUS = np.stack([L, R], 1).copy(); L[:] = 0; R[:] = 0

# ---------- room ----------
tone = filt(rng.standard_normal(N), 'low', 300) * 0.010 + filt(rng.standard_normal(N), 'band', [300, 3000]) * 0.0016
add(tone, 0)
# murmur grows with the audience (2, 5, 10, 24 people), dips at each lighting change, hushes after the reveal
people = np.select([T < 3.15, T < 6.6, T < 10.0, T < 15.0], [2, 5, 10, 24], 24)
mur = np.zeros(N)
for k in range(10):
    b = filt(rng.standard_normal(N), 'band', [180 + k * 60, 600 + k * 90]); am = 0.5 + 0.5 * np.sin(2 * np.pi * (0.7 + k * 0.23) * T + k)
    mur += b * am
mur = mur / 10 * 0.010 * np.sqrt(people / 24) * np.where(T > 12.6, 0.35, 1.0) * np.where(T > 15, 0.6, 1.0)
add(mur, 0)
# applause swell at the full-house reveal
for k in range(1300):
    t0 = 10.1 + rng.gamma(2.2, 0.55)
    if t0 > 13.2: continue
    n = int(SR * 0.03); c = filt(rng.standard_normal(n), 'band', [800, 4200]) * env(n, 0.0005, 0.006)
    lvl = np.clip((t0 - 10.1) / 0.5, 0, 1) * np.exp(-max(0, t0 - 11.0) / 0.7)
    add(c, t0, rng.uniform(-0.9, 0.9), 0.06 * lvl * rng.uniform(0.4, 1))
# lighting-change thumps (soft)
for td in (3.15, 6.6, 10.0):
    n = int(SR * 0.3); add(filt(rng.standard_normal(n), 'low', 160) * env(n, 0.002, 0.05) * 0.35, td - 0.08, 0)
# footsteps on stage boards
def step(t0, g=1.0):
    n = int(SR * 0.2); add((filt(rng.standard_normal(n), 'band', [90, 500]) * env(n, 0.002, 0.04) + filt(rng.standard_normal(n), 'band', [1200, 3500]) * env(n, 0.001, 0.01) * 0.2) * 0.35 * g, t0, 0.0)
for t0 in (8.75, 9.15, 11.0, 11.45, 11.9, 12.35, 13.82, 14.23, 14.65): step(t0, 0.7 if 10.5 < t0 < 12.4 else 1.0)
# close shot: knee on the boards, then cloth as the hands meet
n = int(SR * 0.3); add(filt(rng.standard_normal(n), 'band', [80, 400]) * env(n, 0.003, 0.05) * 0.3, 15.85, 0.1)
n = int(SR * 0.5); tt = np.arange(n) / SR; add(filt(rng.standard_normal(n), 'band', [700, 3500]) * np.sin(np.pi * tt / 0.5) ** 2 * 0.012, CLASP - 0.25, 0)
SFX = np.stack([L, R], 1)

M = MUS + SFX
wet = np.zeros_like(M)                                    # small room
for d, gn in [(0.023, 0.16), (0.041, 0.12), (0.067, 0.09), (0.105, 0.07), (0.16, 0.05), (0.24, 0.035)]:
    k = int(d * SR); wet[k:, 0] += M[:-k, 1] * gn; wet[k:, 1] += M[:-k, 0] * gn
M = M + filt(wet.T, 'low', 3000).T
M = filt(M.T, 'high', 35).T
M *= np.clip((DUR - T) / 1.0, 0, 1)[:, None] ** 1.3
M /= np.abs(M).max() + 1e-9; M *= 0.89
os.makedirs('../output', exist_ok=True); os.makedirs('out', exist_ok=True)
sf.write('out/raw.wav', M, SR)
sf.write('out/music_only.wav', MUS / (np.abs(MUS).max() + 1e-9) * 0.8, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'out/raw.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur=23', '-t', '23', '-ar', '48000', '../output/audio.wav'], check=True)
os.remove('out/raw.wav'); print('audio ok')
