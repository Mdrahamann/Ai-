# Original cue for "Meet Me Halfway." -- pure numpy synthesis (no samples, no vocals, no risers).
# Soft, close piano (additive model: inharmonic partials, three slightly detuned strings, two-stage decay,
# felt-hammer thump) over a very quiet ambient bed, in E-flat major.
#   0.0 s  gold's note (B-flat 3), with a softer repeat as it keeps moving
#   3.4-5.0 s  pause: only the bed while the gold dots wait
#   5.0 s  ivory's note (D5) as the bottom ivory dot starts moving
#   7.6 s  contact: both notes resolve into a warm E-flat major 9 chord that rings out naturally
import os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 13.0; N = int(SR * DUR); CONTACT = 7.6
L = np.zeros(N); R = np.zeros(N); T = np.arange(N) / SR
rng = np.random.default_rng(1313)
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def add(sig, t0, pan=0.0, g=1.0):
    i = int(round(t0 * SR)); s = sig[:N - i] * g
    L[i:i + len(s)] += s * np.sqrt(0.5 * (1 - pan)); R[i:i + len(s)] += s * np.sqrt(0.5 * (1 + pan))

def piano(m, vel=0.5, dur=6.0):
    f0 = hz(m); n = int(SR * dur); t = np.arange(n) / SR; s = np.zeros(n)
    B = 0.00035 * (f0 / 261.6) ** 0.5                     # string stiffness -> slightly sharp upper partials
    nmax = int(min(14, (SR / 2.3) / f0))
    for k in range(1, nmax + 1):
        fk = k * f0 * np.sqrt(1 + B * k * k)
        amp = (1 / k ** 1.1) * np.exp(-(k - 1) * (0.55 - 0.35 * vel))     # softer touch = darker tone
        d_fast = 0.35 / (1 + 0.25 * k) * (261.6 / f0) ** 0.3
        d_slow = 4.5 / (1 + 0.18 * k) * (261.6 / f0) ** 0.45
        e = 0.55 * np.exp(-t / d_fast) + 0.45 * np.exp(-t / d_slow)
        for det in (-0.9, 0.0, 1.1):                                        # three strings, gentle beating
            s += amp * e * np.sin(2 * np.pi * fk * (1 + det / 1730) * t + rng.uniform(0, 6.28)) / 3
    att = int(SR * 0.006); s[:att] *= np.linspace(0, 1, att) ** 0.6
    th = int(SR * 0.05); thump = filt(rng.standard_normal(th), 'low', 260) * np.exp(-np.arange(th) / (SR * 0.008)) * 0.25 * vel
    s[:th] += thump
    s += filt(np.concatenate([rng.standard_normal(int(SR * 0.02)) * np.linspace(1, 0, int(SR * 0.02)), np.zeros(n - int(SR * 0.02))]), 'band', [900, 3500]) * 0.015  # felt/key noise, close mic
    fl = int(SR * 0.3); s[-fl:] *= np.linspace(1, 0, fl)
    return s * 0.22 * (0.4 + vel)

# --- quiet ambient bed from frame 1 (warm, slow, almost felt rather than heard) ---
bed = np.zeros(N)
for m, a in [(39, 1.0), (46, 0.7), (55, 0.25)]:          # Eb2, Bb2, G3
    for det in (-3, 3): bed += a * np.sin(2 * np.pi * hz(m) * 2 ** (det / 1200) * T + rng.uniform(0, 6))
bed = filt(bed, 'low', 900) * 0.010
air = filt(rng.standard_normal(N), 'band', [250, 2200]) * 0.0035
swell = np.minimum(1, T / 0.25) * (1 + 0.15 * np.sin(2 * np.pi * T / 6.5)) * (1 + 0.6 * np.clip((T - CONTACT) / 1.5, 0, 1))
add((bed + air) * swell, 0.0)

# --- gold: one soft close note right away, a softer repeat while it travels ---
add(piano(58, 0.42, 6.0), 0.0, -0.25, 1.0)              # Bb3
add(piano(58, 0.30, 4.0), 1.75, -0.25, 0.65)
# (3.4-5.0: nothing new -- the gold dots wait)
# --- ivory: a second note as it starts to move, a quiet answer on the way ---
add(piano(74, 0.40, 5.0), 5.0, 0.25, 0.9)               # D5
add(piano(72, 0.28, 3.0), 6.35, 0.25, 0.45)             # C5 passing tone, softer
# --- contact: both notes resolve into a warm Eb maj9 (low to high, tiny roll), let it ring ---
CHORD = [(39, -0.2), (46, -0.15), (55, -0.05), (58, -0.25), (62, 0.05), (65, 0.15), (74, 0.25)]   # Eb2 Bb2 G3 Bb3 D4 F4 D5
for i, (m, pan) in enumerate(CHORD):
    add(piano(m, 0.5 if m < 50 else 0.45, DUR - CONTACT), CONTACT + i * 0.012, pan, 0.9 if m < 50 else 1.0)
add(piano(70, 0.22, 4.5), CONTACT + 1.6, 0.1, 0.35)      # one high Bb4 settling as the glow steadies

M = np.stack([L, R], 1)
wet = np.zeros_like(M)                                    # small close room
for d, gn in [(0.019, 0.14), (0.033, 0.11), (0.052, 0.08), (0.081, 0.06), (0.127, 0.04), (0.19, 0.03)]:
    k = int(d * SR); wet[k:, 0] += M[:-k, 1] * gn; wet[k:, 1] += M[:-k, 0] * gn
M = M + filt(wet.T, 'low', 3500).T
M = filt(M.T, 'high', 35).T
M *= np.clip((DUR - T) / 0.8, 0, 1)[:, None] ** 1.3       # natural ring, faded only in the last 0.8 s
M /= np.abs(M).max() + 1e-9; M *= 0.89
os.makedirs('../output', exist_ok=True); os.makedirs('out', exist_ok=True)
sf.write('out/raw.wav', M, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'out/raw.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur=13', '-t', '13', '-ar', '48000', '../output/audio.wav'], check=True)
os.remove('out/raw.wav'); print('audio ok')
