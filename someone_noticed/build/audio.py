# Original soundtrack for "SOMEONE NOTICED." -- pure numpy synthesis (no samples, no vocals, no narration).
# Warm acoustic instrumental, sounding in E major (written in G, transposed by mid()): plucked-string guitar (Karplus-Strong) with a short motif,
# soft sustained pad, a lift when the coral umbrella shelters, resolution at the smile.
# Sound effects: rain bed, rain on fabric, wet footsteps, doorway, water flick, umbrella fabric + catch.
import json, os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 15.0; N = int(SR * DUR); rng = np.random.default_rng(11)
D = json.load(open('out/events.json')); EV = D['events']
L = np.zeros(N); R = np.zeros(N); T = np.arange(N) / SR

def add(sig, t0, pan=0.0, g=1.0):
    i = int(round(t0 * SR))
    if i >= N or i < 0: return
    s = sig[:N - i] * g
    L[i:i + len(s)] += s * np.sqrt(0.5 * (1 - pan)); R[i:i + len(s)] += s * np.sqrt(0.5 * (1 + pan))
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def mid(n): return 440.0 * 2 ** ((n - 3 - 69) / 12)   # score written in G, played in E major (keeps it apart from earlier reels)
def env(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)

# ---------- plucked string (vectorised Karplus-Strong, block per period) ----------
def pluck(freq, dur=2.6, bright=0.55, decay=0.996):
    n = int(SR * dur); P = int(round(SR / freq)); y = np.zeros(n + P)
    burst = rng.standard_normal(P); burst = filt(burst, 'low', 1500 + 5000 * bright) if P > 12 else burst
    y[:P] = burst / (np.abs(burst).max() + 1e-9)
    for k in range(P, n + P, P):
        prev = y[k - P:k]; nxt = np.roll(prev, -1); nxt[-1] = prev[-1]
        blk = decay * 0.5 * (prev + nxt); m = min(P, n + P - k); y[k:k + m] = blk[:m]
    s = y[P:P + n]
    s = filt(s, 'high', 70)                                   # body + pick
    body = filt(s, 'band', [180, 900]) * 0.35
    out = (s + body) * np.minimum(1, np.arange(n) / (SR * 0.002))
    fade = np.ones(n); fl = int(SR * 0.25); fade[-fl:] = np.linspace(1, 0, fl)
    return out * fade * 0.5

def pad(notes, t0, dur, att=0.9, rel=1.2, g=0.06):
    n = int(SR * dur); t = np.arange(n) / SR; s = np.zeros(n)
    for m in notes:
        f = mid(m)
        for det in (-3.5, 0, 3.5):
            ff = f * 2 ** (det / 1200)
            s += np.sin(2 * np.pi * ff * t) + 0.32 * np.sin(4 * np.pi * ff * t + 0.3) + 0.12 * np.sin(6 * np.pi * ff * t)
    e = np.minimum(1, t / att) * np.clip((dur - t) / rel, 0, 1)
    s = filt(s, 'low', 2600) * e * (1 + 0.04 * np.sin(2 * np.pi * 4.6 * t)) * g / max(1, len(notes))
    add(s, t0, 0.0, 1.0)

# G major. Chord voicings (MIDI)
G2, A2, B2, C3, D3, E3, Fs3, G3 = 43, 45, 47, 48, 50, 52, 54, 55
CH = {
    'Gmaj7': [G2, D3, Fs3 + 12 - 12, 59, 62, 66],
    'Cadd9': [C3, G3, 62, 64, 67],
    'Am7':   [A2, E3, G3, 60, 64],
    'Dsus4': [D3, A2 + 12, 62, 67, 69],
    'D':     [D3, A2 + 12, 62, 66, 69],
    'Gadd9': [G2, D3, G3, 57, 59, 62],
    'C/G':   [G2, C3 + 12, G3, 64, 67],
    'Em7':   [40, 47, 55, 59, 62],
}
def arpeggio(chord, t0, t1, step, g=0.34, pan=-0.15, pattern=(0, 2, 3, 1, 4, 2)):
    nts = CH[chord]; t = t0; k = 0
    while t < t1 - 0.05:
        n = nts[pattern[k % len(pattern)] % len(nts)]
        add(pluck(mid(n), 2.4, bright=0.45), t, pan, g * (1.0 if k % 6 == 0 else 0.72)); t += step; k += 1

# --- opening motif (memorable, short): B4 D5 G5 F#5 D5 . E5 D5
motif = [(0.06, 71, 0.55), (0.30, 74, 0.5), (0.55, 79, 0.62), (0.92, 78, 0.5), (1.22, 74, 0.5), (1.72, 76, 0.42), (2.02, 74, 0.5)]
for t0, n, g in motif: add(pluck(mid(n), 2.8, bright=0.65), t0, 0.12, g)
add(pluck(mid(G2), 3.2, bright=0.3), 0.04, -0.1, 0.5)
arpeggio('Gmaj7', 0.5, 3.0, 0.27, g=0.22)
pad(CH['Gmaj7'][1:4], 0.0, 3.4, att=0.25, g=0.05)
# --- 3-6: friends leave
add(pluck(mid(C3), 3.0, bright=0.3), 3.0, -0.1, 0.5)
arpeggio('Cadd9', 3.0, 5.9, 0.29, g=0.22)
pad(CH['Cadd9'][1:4], 3.0, 3.3, g=0.05)
for t0, n in [(4.1, 76), (4.4, 74), (4.95, 71)]: add(pluck(mid(n), 2.4, bright=0.5), t0, 0.12, 0.4)   # motif echo, a little lonelier
# --- 6-9: alone, a stranger notices (thinner, held), then the lift at shelter
add(pluck(mid(A2), 3.0, bright=0.3), 6.0, -0.1, 0.45)
arpeggio('Am7', 6.0, 7.0, 0.34, g=0.18)
pad(CH['Am7'][1:4], 6.0, 2.3, g=0.045)
for t0, n in [(7.05, 64), (7.6, 67)]: add(pluck(mid(n), 2.6, bright=0.4), t0, 0.1, 0.3)       # sparse: the eye-line beat
pad([62, 67, 69], 7.9, 1.25, att=0.8, rel=0.3, g=0.06)                                           # Dsus4 swell (decision)
add(pluck(mid(D3), 3.2, bright=0.4), 8.15, -0.1, 0.5)
pad([62, 66, 69, 74], 8.9, 2.4, att=0.25, rel=1.0, g=0.075)                                     # lift: D major as the coral umbrella covers
for i, n in enumerate([62, 66, 69, 74, 78]): add(pluck(mid(n), 2.6, bright=0.62), 8.92 + i * 0.075, 0.2, 0.36)
# --- 9-12: notices, looks up, smile -> resolution
arpeggio('Em7', 9.3, 10.75, 0.31, g=0.17)
pad(CH['Em7'][1:4], 9.2, 1.8, g=0.04)
for t0, n, g in [(10.85, 79, 0.5), (11.12, 78, 0.42), (11.36, 74, 0.42), (11.7, 76, 0.38), (12.0, 74, 0.45)]: add(pluck(mid(n), 3.0, bright=0.6), t0, 0.12, g)  # motif answers
add(pluck(mid(G2), 4.0, bright=0.3), 10.85, -0.1, 0.55)
pad(CH['Gadd9'][1:5], 10.8, 2.0, att=0.5, g=0.06)
arpeggio('Gadd9', 10.85, 12.0, 0.29, g=0.2)
# --- 12-15: final hold, C/G -> G, natural decay
add(pluck(mid(G2), 3.0, bright=0.3), 12.0, -0.1, 0.45)
arpeggio('C/G', 12.0, 13.2, 0.32, g=0.17)
pad(CH['C/G'][1:4], 12.0, 1.5, g=0.05)
pad([55, 59, 62, 67], 13.25, 1.75, att=0.5, rel=1.3, g=0.06)
for i, n in enumerate([55, 59, 62, 67, 71]): add(pluck(mid(n), 1.7, bright=0.45), 13.25 + i * 0.09, -0.1, 0.32)

MUS_L, MUS_R = L.copy(), R.copy(); L[:] = 0; R[:] = 0

# ---------- rain ----------
def shot_at(t):
    for i, (a, b) in enumerate(D['shots']):
        if t < b: return i
    return 4
noise = rng.standard_normal(N)
bed = filt(noise, 'band', [500, 7000]) * 0.11 + filt(rng.standard_normal(N), 'band', [200, 900]) * 0.05
lvl = np.array([[0.95, 1.0, 0.95, 0.75, 0.62][shot_at(t)] for t in np.arange(0, DUR, 0.01)])
lvl = np.interp(T, np.arange(0, DUR, 0.01), np.convolve(lvl, np.ones(15) / 15, mode='same'))
add(bed * lvl * np.minimum(1, T / 0.03), 0.0, 0.0, 1.0)
# individual drop ticks (stereo scattered)
for k in range(900):
    t0 = rng.uniform(0, DUR); n = int(SR * 0.012); tick = filt(rng.standard_normal(n), 'band', [2500, 8000]) * env(n, 0.0005, 0.003)
    add(tick, t0, rng.uniform(-0.9, 0.9), 0.08 * rng.uniform(0.4, 1.0))
# rain drumming on the umbrella fabric close to camera: yellow (0-9), coral (8.9-15)
def patter(t0, t1, gain, cutoff, pan):
    for k in range(int((t1 - t0) * 70)):
        t = rng.uniform(t0, t1); n = int(SR * 0.03); s = filt(rng.standard_normal(n), 'band', [cutoff * 0.5, cutoff]) * env(n, 0.0008, 0.006)
        add(s, t, pan + rng.uniform(-0.2, 0.2), gain * rng.uniform(0.5, 1))
patter(0.0, 3.0, 0.11, 2600, -0.25); patter(3.0, 9.0, 0.05, 2600, -0.1); patter(8.85, 15.0, 0.10, 2200, 0.1)
# rain hitting the helper's exposed shoulder (stops once sheltered)
for k in range(160):
    t = rng.uniform(0, 8.9); n = int(SR * 0.02); s = filt(rng.standard_normal(n), 'band', [1200, 5000]) * env(n, 0.0005, 0.004)
    add(s, t, 0.35, 0.06 * rng.uniform(0.5, 1))

# ---------- foley from animation cues ----------
def step(t0, g=1.0, pan=0.0):
    n = int(SR * 0.16); heel = filt(rng.standard_normal(n), 'low', 600) * env(n, 0.002, 0.03)
    splash = filt(rng.standard_normal(n), 'band', [1500, 6000]) * env(n, 0.006, 0.04) * 0.6
    add((heel + splash) * 0.45 * g, t0, pan)
def fabric(t0, dur, g=0.5, pan=0.0):
    n = int(SR * dur); t = np.arange(n) / SR; s = filt(rng.standard_normal(n), 'band', [700, 4500])
    am = (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t + rng.uniform(0, 6))) * np.sin(np.pi * t / dur) ** 1.5
    add(s * am * g, t0, pan)
for e in EV:
    k, t0 = e['kind'], e['t']
    if k == 'step':
        who = e.get('who'); pan = {'A': -0.5, 'B': -0.35, 'S': 0.45}.get(who, 0); step(t0, 0.8 if who != 'S' else 1.0, pan)
    elif k == 'door':
        soft = e.get('soft', 0)
        n = int(SR * 0.6); t = np.arange(n) / SR
        whoosh = filt(rng.standard_normal(n), 'band', [300, 1800]) * np.sin(np.pi * t / 0.6) ** 2 * 0.25
        creak = np.sin(2 * np.pi * (190 + 40 * np.sin(2 * np.pi * 3 * t)) * t) * np.exp(-t / 0.25) * 0.04 * (1 - soft)
        add(whoosh + creak, t0 - 0.1, -0.55, 0.9 if not soft else 0.6)
        if soft:
            m = int(SR * 0.25); thump = filt(rng.standard_normal(m), 'low', 300) * env(m, 0.002, 0.04); add(thump * 0.6, t0 + 0.35, -0.55)
    elif k == 'shake':
        for j in range(6):
            m = int(SR * 0.05); s = filt(rng.standard_normal(m), 'band', [2000, 7000]) * env(m, 0.001, 0.012); add(s * 0.35, t0 + j * 0.085, 0.4)
        fabric(t0 - 0.05, 0.55, 0.22, 0.4)
    elif k == 'arm':
        fabric(t0, 0.4, 0.12, 0.2)
    elif k == 'fabric':
        fabric(t0, 0.7, 0.32, 0.3)
    elif k == 'close':
        fabric(t0, 0.62, 0.38, -0.2)
    elif k == 'snap':
        m = int(SR * 0.05); s = filt(rng.standard_normal(m), 'band', [1800, 5000]) * env(m, 0.0005, 0.008); add(s * 0.5, t0, -0.2)
SFX_L, SFX_R = L.copy(), R.copy()

# ---------- mix / master (phone-speaker friendly) ----------
L = MUS_L * 1.0 + SFX_L; R = MUS_R * 1.0 + SFX_R
for ch in (L, R): ch[:] = filt(ch, 'high', 75, 2)
M = np.stack([L, R], 1)
M *= np.minimum(1, T / 0.02)[:, None] * np.clip((DUR - T) / 0.9, 0, 1)[:, None] ** 1.2
M /= np.abs(M).max() + 1e-9; M *= 0.89
os.makedirs('../output', exist_ok=True); sf.write('../output/audio_raw.wav', M, SR)
sf.write('out/music_only.wav', np.stack([MUS_L, MUS_R], 1) / (np.abs(np.stack([MUS_L, MUS_R], 1)).max() + 1e-9) * 0.8, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '../output/audio_raw.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9,apad=whole_dur=15', '-t', '15', '-ar', '48000', '../output/audio.wav'], check=True)
os.remove('../output/audio_raw.wav'); print('audio ok')
