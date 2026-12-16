# Original soundtrack for "I Saved You Some." -- pure numpy synthesis (no samples, no vocals, no narration).
# Soft palm-muted guitar (short-decay Karplus-Strong) + a warm bowed cello voice, in F major / D minor.
# The same short guitar phrase plays at each bowl lift; the second time it gets a warmer, fuller harmony.
# Foley (keys, bowl scrape, chairs, door, plates, cutlery) comes straight from the animation's EVENTS list.
import json, os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 38.0; N = int(SR * DUR); rng = np.random.default_rng(38)
D = json.load(open('out/events.json')); EV = D['events']
L = np.zeros(N); R = np.zeros(N); T = np.arange(N) / SR

def add(sig, t0, pan=0.0, g=1.0):
    i = int(round(t0 * SR))
    if i >= N or i < 0: return
    s = sig[:N - i] * g
    L[i:i + len(s)] += s * np.sqrt(0.5 * (1 - pan)); R[i:i + len(s)] += s * np.sqrt(0.5 * (1 + pan))
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def env(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def noise(n): return rng.standard_normal(n)

# ---------- muted guitar: Karplus-Strong with heavy damping (palm mute) ----------
def guitar(m, dur=1.2, bright=0.35, decay=0.986, mute=True):
    f = hz(m); n = int(SR * dur); P = int(round(SR / f)); y = np.zeros(n + P)
    b = filt(noise(P), 'low', 900 + 3500 * bright) if P > 12 else noise(P); y[:P] = b / (np.abs(b).max() + 1e-9)
    for k in range(P, n + P, P):
        prev = y[k - P:k]; nxt = np.roll(prev, -1); nxt[-1] = prev[-1]
        mm = min(P, n + P - k); y[k:k + mm] = (decay * 0.5 * (prev + nxt))[:mm]
    s = filt(y[P:P + n], 'high', 80)
    if mute: s = filt(s, 'low', 1800) * np.exp(-np.arange(n) / (SR * 0.32))
    s = s + filt(s, 'band', [160, 700]) * 0.4
    fl = int(SR * 0.12); s[-fl:] *= np.linspace(1, 0, fl)
    return s * np.minimum(1, np.arange(n) / (SR * 0.003)) * 0.5

# ---------- bowed cello voice: additive saw-ish tone, slow bow attack, delayed vibrato ----------
def cello(m, dur, g=0.12, att=0.6, rel=1.2, pan=-0.2):
    f = hz(m); n = int(SR * dur); t = np.arange(n) / SR
    vib = 1 + 0.0045 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR; s = np.zeros(n)
    for k, a in enumerate([1, 0.55, 0.38, 0.22, 0.15, 0.09, 0.06], 1): s += a * np.sin(k * ph + 0.4 * k)
    s += filt(noise(n), 'band', [f * 2, f * 6]) * 0.05                       # bow hair
    s = filt(s, 'low', 1900) + filt(s, 'band', [220, 480]) * 0.35            # wooden body
    e = np.minimum(1, t / att) ** 1.6 * np.clip((dur - t) / rel, 0, 1) * (1 + 0.06 * np.sin(2 * np.pi * 0.35 * t))
    return s * e * g / 2.5

def chord_strum(ms, t0, g=0.3, spread=0.035, pan=0.15, dur=1.4, bright=0.3):
    for i, m in enumerate(ms): add(guitar(m, dur, bright), t0 + i * spread, pan, g * (0.85 if i else 1))
def pulse(ms, t0, t1, step, g=0.22, pan=0.15, pat=(0, 2, 1, 3, 2, 1)):
    t = t0; k = 0
    while t < t1 - 0.05:
        add(guitar(ms[pat[k % len(pat)] % len(ms)], 1.0, 0.28), t, pan, g * (1 if k % 4 == 0 else 0.7)); t += step; k += 1

# F major voicings (MIDI)
F2, G2, A2, Bb2, C3, D3, E3, F3 = 41, 43, 45, 46, 48, 50, 52, 53
CH = {'Fmaj7': [F2, C3, 57, 64, 65], 'Dm7': [D3, A2 + 12, 60, 65, 69], 'Bbmaj7': [Bb2, F3, 57, 62, 65], 'C': [C3, G2 + 12, 60, 64, 67],
      'Gm7': [G2, D3, F3, 58, 62], 'Am7': [A2, E3, 55, 60, 64], 'Csus4': [C3, G2 + 12, 60, 65, 67], 'Fadd9': [F2, C3, 57, 60, 67], 'F/A': [A2, F3, 60, 65, 69]}

# the bowl-lift phrase: A4 C5 F5 E5 . C5 D5
PHRASE = [(0.0, 69), (0.2, 72), (0.42, 77), (0.72, 76), (1.1, 72), (1.4, 74)]
def phrase(t0, warm):
    for dt, m in PHRASE:
        add(guitar(m, 1.6, 0.45, 0.992, mute=False), t0 + dt, 0.12, 0.42)
        if warm: add(guitar(m - 4 if m not in (72, 77) else m - 3, 1.6, 0.4, 0.992, mute=False), t0 + dt + 0.012, -0.12, 0.26)  # thirds below

# 0-4: hook is carried by foley; one low cello note under the table shot
add(cello(F2 + 12, 3.2, g=0.07, att=1.2, rel=1.0), 2.0, -0.2)
# 4-9.6: daughter comes in, Mum wakes -- quiet muted pulse
pulse(CH['Fmaj7'], 4.3, 6.9, 0.52, g=0.16); pulse(CH['Dm7'], 6.9, 9.4, 0.52, g=0.16)
add(cello(D3, 5.0, g=0.08, att=1.5), 5.0, -0.2)
# 10.18: first lift
phrase(10.18, False); add(cello(F2, 2.6, g=0.1, att=0.4), 10.15, -0.2); chord_strum(CH['Fmaj7'], 10.15, g=0.2)
pulse(CH['Bbmaj7'], 11.3, 12.4, 0.5, g=0.14)
# 12.5-17: chipped plate, time passes -- one long cello line, guitar thins
add(cello(C3, 2.4, g=0.1, att=0.5), 12.45, -0.2); chord_strum(CH['C'], 12.5, g=0.18)
add(cello(A2, 2.8, g=0.1, att=0.4), 14.85, -0.2); chord_strum(CH['Dm7'], 14.95, g=0.2)
for t0, m in [(15.6, 69), (15.95, 67), (16.3, 65)]: add(guitar(m, 1.4, 0.35, 0.99, False), t0, 0.15, 0.24)
# 17-24: Mum comes home
pulse(CH['Gm7'], 17.3, 19.4, 0.55, g=0.13); pulse(CH['C'], 19.4, 21.6, 0.55, g=0.13)
pulse(CH['Am7'], 21.6, 23.0, 0.55, g=0.13); pulse(CH['Dm7'], 23.0, 24.2, 0.55, g=0.13)
add(cello(G2 + 12, 4.0, g=0.07, att=1.5), 18.0, -0.2); add(cello(E3, 3.2, g=0.07, att=1.2), 21.6, -0.2)
# 24-27.5: chair, she sits, relief
chord_strum(CH['Bbmaj7'], 24.3, g=0.18); add(cello(Bb2, 3.0, g=0.09, att=0.8), 24.3, -0.2)
chord_strum(CH['Csus4'], 26.2, g=0.16); add(cello(C3, 1.9, g=0.08, att=0.6), 26.2, -0.2)
# 27.98: second lift -- same phrase, warmer harmony (thirds + cello + open strum)
phrase(27.98, True); add(cello(F2, 3.4, g=0.13, att=0.3), 27.95, -0.2); add(cello(A2 + 12, 3.4, g=0.07, att=0.5), 28.0, 0.2)
chord_strum(CH['Fadd9'], 27.95, g=0.22, dur=2.2, bright=0.4)
pulse(CH['Dm7'], 29.5, 30.9, 0.5, g=0.13); pulse(CH['Bbmaj7'], 30.9, 32.3, 0.5, g=0.13)
add(cello(D3, 1.7, g=0.09, att=0.5), 29.5, -0.2); add(cello(Bb2, 1.7, g=0.09, att=0.5), 30.9, -0.2)
chord_strum(CH['Csus4'], 32.3, g=0.15); add(cello(C3, 1.4, g=0.08, att=0.4), 32.3, -0.2)
# 33-38: breathe -- one open chord, a long cello note, a last two notes, then quiet
chord_strum(CH['F/A'], 33.5, g=0.2, dur=3.0, bright=0.35, spread=0.06)
add(cello(F2, 4.2, g=0.11, att=1.0, rel=2.2), 33.5, -0.2)
for t0, m in [(35.4, 72), (35.75, 69)]: add(guitar(m, 2.0, 0.35, 0.993, False), t0, 0.15, 0.22)
add(guitar(65, 2.4, 0.3, 0.993, False), 36.6, 0.1, 0.18)
MUS_L, MUS_R = L.copy(), R.copy(); L[:] = 0; R[:] = 0

# ---------- room tone + rain at the open door ----------
room = filt(noise(N), 'low', 400) * 0.012 + filt(noise(N), 'band', [80, 120], 2) * 0.01
fridge = np.sin(2 * np.pi * 100 * T) * 0.0025
add(room + fridge, 0)
def door_rain(a, b, g):
    lv = np.clip(np.minimum((T - a) / 0.35, (b - T) / 0.25), 0, 1)
    add(filt(noise(N), 'band', [600, 6000]) * 0.05 * lv * g, 0, -0.4)
    for k in range(int((b - a) * 60)):
        t0 = rng.uniform(a, b); n = int(SR * 0.012); add(filt(noise(n), 'band', [2500, 8000]) * env(n, 0.0005, 0.003), t0, rng.uniform(-0.8, 0.1), 0.03 * g)
door_rain(4.0, 6.85, 1.0); door_rain(17.65, 19.3, 1.25)
# faint rain on the window in part 2 (it is raining when Mum comes home)
add(filt(noise(N), 'band', [1500, 6000]) * 0.007 * np.clip((T - 14.5) / 1.0, 0, 1), 0, 0.5)

# ---------- foley ----------
def tick(t0, f1, f2, d, g, pan): n = int(SR * (d * 6 + 0.01)); add(filt(noise(n), 'band', [f1, f2]) * env(n, 0.0004, d), t0, pan, g)
def ring(t0, freqs, d, g, pan):
    n = int(SR * d * 5); t = np.arange(n) / SR; s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / (d * (1 - i * 0.15))) for i, f in enumerate(freqs))
    add(s * g / len(freqs), t0, pan)
def scrape(t0, d, f1, f2, g, pan):
    n = int(SR * d); t = np.arange(n) / SR; s = filt(noise(n), 'band', [f1, f2]) * (0.6 + 0.4 * np.sin(2 * np.pi * 37 * t)) * np.sin(np.pi * t / d) ** 1.2
    add(s, t0, pan, g)
def keys(t0, dur, pan):
    for k in range(int(dur * 22)):
        t = t0 + rng.uniform(0, dur); ring(t, [rng.uniform(2800, 4200), rng.uniform(5200, 6800)], 0.03, 0.08 * rng.uniform(0.5, 1), pan)
def thud(t0, g, f=220, pan=0): n = int(SR * 0.25); add(filt(noise(n), 'low', f) * env(n, 0.002, 0.04), t0, pan, g)
for e in EV:
    k, t0 = e['kind'], e['t']
    if k == 'keys': keys(t0, 0.7 if t0 < 5 else 0.6, -0.45)
    elif k == 'unlock': tick(t0, 1500, 5000, 0.006, 0.35, -0.45); tick(t0 + 0.09, 1200, 4000, 0.01, 0.4, -0.45)
    elif k == 'door_open':
        n = int(SR * 0.7); t = np.arange(n) / SR
        add(filt(noise(n), 'band', [250, 1600]) * np.sin(np.pi * t / 0.7) ** 2 * 0.18, t0 - 0.05, -0.5)
        add(np.sin(2 * np.pi * (230 + 50 * np.sin(2 * np.pi * 2.3 * t)) * t) * np.exp(-t / 0.3) * 0.02, t0, -0.5)
    elif k == 'latch': tick(t0, 1200, 4500, 0.008, 0.3, -0.4); thud(t0 + 0.01, 0.25, 260, -0.4)
    elif k == 'step': thud(t0, 0.22, 380, -0.25); tick(t0 + 0.02, 600, 2500, 0.01, 0.05, -0.25)
    elif k == 'bag_soft': scrape(t0 - 0.15, 0.35, 700, 4000, 0.06, -0.3); thud(t0 + 0.12, 0.12, 300, -0.3)
    elif k == 'bag_rustle': scrape(t0, 0.9, 1500, 7000, 0.07, -0.2); scrape(t0 + 0.4, 0.6, 1200, 6000, 0.05, 0.1)
    elif k == 'bowlscrape': scrape(t0, 0.32, 900, 3500, 0.12, 0.05); ring(t0 + 0.3, [1180, 2650], 0.05, 0.04, 0.05)
    elif k == 'chair': scrape(t0, 0.45, 250, 1400, 0.12, -0.3); thud(t0 + 0.42, 0.18, 240, -0.3)
    elif k == 'chair_drag': scrape(t0, 0.7, 220, 1300, 0.16, -0.25); thud(t0 + 0.68, 0.2, 240, -0.25)
    elif k == 'sit': thud(t0, 0.3, 200, -0.3); scrape(t0 - 0.1, 0.3, 1000, 4000, 0.04, -0.3)
    elif k == 'sigh': scrape(t0, 0.9, 300, 1500, 0.03, -0.3)   # soft breath out, unvoiced
    elif k == 'wake': scrape(t0, 0.4, 800, 3500, 0.04, -0.3)    # cardigan rustle
    elif k == 'pen': tick(t0, 2000, 6000, 0.004, 0.25, -0.3)
    elif k == 'glasses': tick(t0, 2500, 7000, 0.004, 0.2, -0.3); tick(t0 + 0.05, 2500, 7000, 0.003, 0.12, -0.3)
    elif k == 'lift': ring(t0, [1180, 2650, 4100], 0.08, 0.05, 0.0); scrape(t0 - 0.03, 0.12, 1500, 5000, 0.05, 0)
    elif k == 'bowl_down': thud(t0, 0.1, 500, 0.1); ring(t0, [1180, 2650], 0.06, 0.05, 0.1)
    elif k == 'bowl_cover': ring(t0, [1180, 2650], 0.07, 0.06, 0.0); thud(t0, 0.08, 500)
    elif k == 'plate_slide': scrape(t0, 0.5, 1200, 5000, 0.07, 0.0)
    elif k == 'plate_down': ring(t0, [1450, 3300, 5200], 0.07, 0.08, 0.0); thud(t0, 0.12, 500)
    elif k in ('fork', 'clink'): ring(t0, [3100, 4700, 7300], 0.05, 0.06 if k == 'clink' else 0.07, 0.1 if k == 'clink' else 0.2)
SFX_L, SFX_R = L.copy(), R.copy()

# ---------- mix / master ----------
L = MUS_L * 1.0 + SFX_L * 1.1; R = MUS_R * 1.0 + SFX_R * 1.1
for ch in (L, R): ch[:] = filt(ch, 'high', 60, 2)
# small room reverb (feedback-free multi-tap), keeps the kitchen intimate
M = np.stack([L, R], 1); wet = np.zeros_like(M)
for d, g in [(0.023, 0.16), (0.041, 0.12), (0.067, 0.09), (0.109, 0.06), (0.17, 0.04)]:
    k = int(d * SR); wet[k:, 0] += M[:-k, 1] * g; wet[k:, 1] += M[:-k, 0] * g
M = M + filt(wet.T, 'low', 3000).T
M *= np.minimum(1, T / 0.01)[:, None] * np.clip((DUR - T) / 1.6, 0, 1)[:, None] ** 1.3
M /= np.abs(M).max() + 1e-9; M *= 0.89
os.makedirs('../output', exist_ok=True); sf.write('../output/audio_raw.wav', M, SR)
sf.write('out/music_only.wav', np.stack([MUS_L, MUS_R], 1) / (np.abs(np.stack([MUS_L, MUS_R], 1)).max() + 1e-9) * 0.8, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '../output/audio_raw.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur=38', '-t', '38', '-ar', '48000', '../output/audio.wav'], check=True)
os.remove('../output/audio_raw.wav'); print('audio ok')
