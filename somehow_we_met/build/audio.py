# Original music for "Somehow, We Met." -- pure numpy synthesis, no samples, no vocals, no piano.
# Two plucked-string voices built by modal synthesis (decaying, slightly inharmonic partials -- harp / zither-like,
# not the Karplus-Strong guitar of earlier reels):
#   amber voice: warm, lower, panned left, rising phrase      rose voice: bright, higher, panned right, falling phrase
# They start on distinct notes, converge, and meet in one D major (add 9) chord exactly at the contact (5.5 s),
# which rings under the ending with a soft held bed. Final pulses get a single quiet harmonic each.
import os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 14.0; N = int(SR * DUR); MEET = 5.5
L = np.zeros(N); R = np.zeros(N); T = np.arange(N) / SR
rng = np.random.default_rng(1405)
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def add(sig, t0, pan=0.0, g=1.0):
    i = int(round(t0 * SR)); s = sig[:N - i] * g
    L[i:i + len(s)] += s * np.sqrt(0.5 * (1 - pan)); R[i:i + len(s)] += s * np.sqrt(0.5 * (1 + pan))

def pluck(m, voice, dur=3.0, decay=1.0):
    """modal pluck: harmonic-ish partials with their own decay; 'amber' = round/warm, 'rose' = bright/glassy"""
    f = hz(m); n = int(SR * dur); t = np.arange(n) / SR; s = np.zeros(n)
    if voice == 'amber':
        parts = [(1, 1.0, 1.6), (2.003, 0.45, 0.9), (3.01, 0.22, 0.55), (4.02, 0.1, 0.35), (5.03, 0.05, 0.25)]
    else:
        parts = [(1, 1.0, 1.2), (2.0, 0.3, 0.8), (3.0, 0.32, 0.5), (4.01, 0.12, 0.35), (5.4, 0.08, 0.2), (6.8, 0.05, 0.12)]
    for k, a, d in parts:
        if f * k < SR / 2.2: s += a * np.sin(2 * np.pi * f * k * t + rng.uniform(0, 1)) * np.exp(-t / (d * decay * (440 / f) ** 0.25))
    att = int(SR * 0.004); s[:att] *= np.linspace(0, 1, att)
    click = filt(rng.standard_normal(int(SR * 0.006)), 'band', [1500, 6000]) * np.linspace(1, 0, int(SR * 0.006)) * 0.05
    s[:len(click)] += click
    fl = int(SR * 0.2); s[-fl:] *= np.linspace(1, 0, fl)
    return s * 0.3

# D major. Amber climbs from low, rose falls from high; they converge toward the chord at MEET.
AMBER = [(0.00, 50), (0.42, 54), (0.84, 57), (1.50, 52), (1.92, 57), (2.34, 59), (3.05, 57), (3.45, 61), (3.95, 62), (4.55, 64), (4.95, 66)]
ROSE  = [(0.20, 86), (0.75, 83), (1.30, 81), (2.10, 85), (2.55, 83), (3.10, 78), (3.60, 81), (4.10, 79), (4.60, 76), (5.05, 74)]
for t0, m in AMBER: add(pluck(m, 'amber', 2.6), t0, -0.45, 0.85 if t0 < 3 else 0.95)
for t0, m in ROSE:  add(pluck(m, 'rose', 2.2), t0, 0.45, 0.6 if t0 < 3 else 0.7)
# one low amber root at the start to ground it
add(pluck(38, 'amber', 3.0), 0.0, -0.2, 0.6)

# the meeting chord: both voices together, struck exactly at MEET (first note sample-aligned), long ring
CH_A = [38, 45, 50, 54, 57]          # amber voice: D2 A2 D3 F#3 A3
CH_R = [64, 66, 69, 74, 78]          # rose voice:  E4 F#4 A4 D5 F#5
for i, m in enumerate(CH_A): add(pluck(m, 'amber', DUR - MEET, decay=3.2), MEET + i * 0.008, -0.35 + 0.15 * i, 1.0)
for i, m in enumerate(CH_R): add(pluck(m, 'rose', DUR - MEET, decay=3.0), MEET + 0.004 + i * 0.008, 0.35 - 0.1 * i, 0.75)
# soft held bed under the ending (keeps the chord alive, no pad before contact)
n = N - int(MEET * SR); t = np.arange(n) / SR; bed = np.zeros(n)
for m in [50, 57, 62, 66, 69]:
    for det in (-4, 4): bed += np.sin(2 * np.pi * hz(m) * 2 ** (det / 1200) * t)
bed = filt(bed, 'low', 1800) * np.minimum(1, t / 1.6) * (1 + 0.05 * np.sin(2 * np.pi * 0.6 * t)) * 0.012
add(bed, MEET, 0.0)
# a quiet shimmer as the light pulse runs back along both trails
for k in range(14): add(pluck(86 + [0, 2, 4, 7][k % 4], 'rose', 1.2), MEET + 0.15 + k * 0.1, (-1) ** k * 0.6, 0.12 * (1 - k / 14))
# math reveal: one note per label (amber, rose, meeting point) -- then gentle pulses
add(pluck(69, 'amber', 3.0), 8.6, -0.4, 0.5); add(pluck(78, 'rose', 3.0), 9.0, 0.4, 0.4); add(pluck(74, 'amber', 3.5), 9.4, 0.0, 0.45); add(pluck(81, 'rose', 3.5), 9.42, 0.0, 0.22)
for k, t0 in enumerate(np.arange(9.0 + 1.6, 13.2, 1.6)): add(pluck(86, 'rose', 2.0), t0, 0.0, 0.16 - 0.03 * k)

M = np.stack([L, R], 1)
wet = np.zeros_like(M)                                   # small airy reverb (multi-tap, cross-fed)
for d, g in [(0.031, 0.22), (0.057, 0.17), (0.089, 0.13), (0.137, 0.09), (0.211, 0.06), (0.32, 0.04)]:
    k = int(d * SR); wet[k:, 0] += M[:-k, 1] * g; wet[k:, 1] += M[:-k, 0] * g
M = M + filt(wet.T, 'low', 4500).T
M = filt(M.T, 'high', 45).T
M *= np.clip((DUR - T) / 1.2, 0, 1)[:, None] ** 1.4
M /= np.abs(M).max() + 1e-9; M *= 0.89
os.makedirs('../output', exist_ok=True); os.makedirs('out', exist_ok=True)
sf.write('out/raw.wav', M, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'out/raw.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur=14', '-t', '14', '-ar', '48000', '../output/audio.wav'], check=True)
os.remove('out/raw.wav'); print('audio ok')
