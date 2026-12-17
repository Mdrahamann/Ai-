# Sound for "The First Seat." v2 (24 s) -- pure numpy synthesis, no samples, no vocals, no narration.
# Built around ONE PAIR OF HANDS becoming A WHOLE ROOM:
#   * every clap is placed on the exact frame the hands meet (out/claps.json, exported from reel2.js)
#   * empty-theatre nights get a long, bare reverb (one person's claps ring in the room);
#     the full house is drier (bodies absorb sound) and dense; applause softens during the thank-you
#   * an understated felt-piano cue in E-flat major (written in B-flat, transposed in felt()): almost nothing while the lone clapping plays,
#     a warm lift under the full house, a hush at the turn, warmth on the bow, and a natural resolution under the text
import json, os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000; DUR = 24.0; N = int(SR * DUR)
T = np.arange(N) / SR; rng = np.random.default_rng(2424)
D = json.load(open('out/claps.json'))
def filt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def bus(): return np.zeros((N, 2))
def put(B, sig, t0, pan=0.0, g=1.0):
    i = int(round(t0 * SR));
    if i >= N or i < 0: return
    s = sig[:N - i] * g; B[i:i + len(s), 0] += s * np.sqrt(0.5 * (1 - pan)); B[i:i + len(s), 1] += s * np.sqrt(0.5 * (1 + pan))
def ir(rt, pre=0.012, bright=3500):
    n = int(SR * rt * 1.2); t = np.arange(n) / SR
    e = np.exp(-6.9 * t / rt); L = filt(rng.standard_normal(n), 'low', bright) * e; R = filt(rng.standard_normal(n), 'low', bright) * e
    k = int(pre * SR); out = np.zeros((n + k, 2)); out[k:, 0] = L; out[k:, 1] = R; return out / np.sqrt((out ** 2).sum() / 2)
def reverb(B, rt, mix, bright=3500):
    h = ir(rt, bright=bright); W = np.stack([fftconvolve(B[:, c], h[:, c])[:N] for c in range(2)], 1); return B + W * mix

# ---------- claps ----------
def clap(g=1.0):
    n = int(SR * 0.09); body = filt(rng.standard_normal(n), 'band', [rng.uniform(700, 1100), rng.uniform(2600, 4200)]) * env(n, 0.0006, rng.uniform(0.008, 0.014))
    thump = filt(rng.standard_normal(n), 'band', [180, 520]) * env(n, 0.001, 0.012) * 0.6
    return (body + thump) * g
EMPTY, FULLB = bus(), bus()
for c in D['claps']:
    t0, x, r, sup, a, n = c['t'], c['x'], c['r'], c['sup'], c['a'], c['n']
    pan = np.clip((x - 540) / 600, -0.85, 0.85)
    dist = [1.0, 0.78, 0.62, 0.5, 0.42][r]
    g = (1.0 if sup else 0.75) * dist * a * rng.uniform(0.8, 1.1)
    if n == 3:
        # full house: soften everyone during the thank-you, and keep the supporter's own claps from dominating
        duck = np.interp(t0, [13.6, 15.2, 24], [1.0, 0.42, 0.3]); swell = np.interp(t0, [7.0, 7.8], [0.55, 1.0])
        put(FULLB, clap(g * 0.55 * duck * swell), t0 + rng.uniform(-0.004, 0.004), pan)
    else:
        put(EMPTY, clap(g * (1.25 if sup else 0.8)), t0, pan)
EMPTY = reverb(EMPTY, 2.3, 0.55, 3000)          # a bare, empty room
FULLB = reverb(FULLB, 1.1, 0.30, 4000)          # a full, absorbent room
# a soft "body" under the full applause so it reads as a room, not a click track
dens = np.zeros(N); tt = np.array([c['t'] for c in D['claps'] if c['n'] == 3])
hist, edges = np.histogram(tt, bins=int(DUR * 20), range=(0, DUR)); dens = np.interp(T, edges[:-1] + 0.025, hist / max(1, hist.max()))
dens = np.convolve(dens, np.ones(4800) / 4800, mode='same')
bed = filt(rng.standard_normal(N), 'band', [900, 5000]) * 0.03 * dens * np.interp(T, [13.6, 15.2, 24], [1, 0.4, 0.3])
APPL = FULLB.copy(); APPL[:, 0] += bed; APPL[:, 1] += filt(rng.standard_normal(N), 'band', [900, 5000]) * 0.03 * dens * np.interp(T, [13.6, 15.2, 24], [1, 0.4, 0.3])

# ---------- room ----------
ROOM = bus()
tone = filt(rng.standard_normal(N), 'low', 260) * 0.008 + filt(rng.standard_normal(N), 'band', [300, 2500]) * 0.0012
ROOM[:, 0] += tone; ROOM[:, 1] += filt(rng.standard_normal(N), 'low', 260) * 0.008
# full-house presence (rustle/breath of a crowd, no voices) from the match cut on
pres = filt(rng.standard_normal(N), 'band', [200, 1200]) * 0.006 * (T >= 7.0) * np.interp(T, [7, 8, 13.6, 16, 24], [0.5, 1, 1, 0.6, 0.5])
ROOM[:, 0] += pres; ROOM[:, 1] += filt(rng.standard_normal(N), 'band', [200, 1200]) * 0.006 * (T >= 7.0) * np.interp(T, [7, 8, 13.6, 16, 24], [0.5, 1, 1, 0.6, 0.5])
for t0 in D['steps']:                             # boot steps on the stage boards (close to camera)
    n = int(SR * 0.25); s = filt(rng.standard_normal(n), 'band', [80, 420]) * env(n, 0.002, 0.045) + filt(rng.standard_normal(n), 'band', [1500, 4000]) * env(n, 0.001, 0.008) * 0.2
    put(ROOM, s * 0.5, t0, 0.25)
n = int(SR * 0.6); tt2 = np.arange(n) / SR; put(ROOM, filt(rng.standard_normal(n), 'band', [600, 3000]) * np.sin(np.pi * tt2 / 0.6) ** 2 * 0.03, 13.75, 0.2)   # jacket as they turn
put(ROOM, filt(rng.standard_normal(n), 'band', [600, 3000]) * np.sin(np.pi * tt2 / 0.6) ** 2 * 0.02, 14.65, 0.2)                                         # hand to heart

# ---------- felt piano ----------
MUS = bus()
def felt(m, vel=0.4, dur=6.0):
    m = m + 5                                     # whole cue sounds in E-flat major (lowest key overlap with earlier reels)
    f0 = hz(m); n = int(SR * dur); t = np.arange(n) / SR; s = np.zeros(n); B = 0.0003 * (f0 / 261.6) ** 0.5
    for k in range(1, int(min(10, (SR / 2.3) / f0)) + 1):
        fk = k * f0 * np.sqrt(1 + B * k * k); amp = (1 / k ** 1.45) * np.exp(-(k - 1) * (0.9 - 0.4 * vel))
        e = 0.45 * np.exp(-t / (0.3 / (1 + 0.4 * k))) + 0.55 * np.exp(-t / (5.5 / (1 + 0.3 * k) * (261.6 / f0) ** 0.4))
        for det in (-0.8, 0.0, 1.0): s += amp * e * np.sin(2 * np.pi * fk * (1 + det / 1730) * t + rng.uniform(0, 6.28)) / 3
    a = int(SR * 0.014); s[:a] *= np.linspace(0, 1, a) ** 0.8
    th = int(SR * 0.06); s[:th] += filt(rng.standard_normal(th), 'low', 200) * np.exp(-np.arange(th) / (SR * 0.01)) * 0.25 * vel
    s = filt(s, 'low', 2300); fl = int(SR * 0.5); s[-fl:] *= np.linspace(1, 0, fl)
    return s * 0.25 * (0.4 + vel)
def ch(ms, t0, vel=0.38, roll=0.04, g=1.0, dur=7.0):
    for i, m in enumerate(ms): put(MUS, felt(m, vel, min(dur, DUR - t0)), t0 + i * roll, -0.3 + 0.6 * i / max(1, len(ms) - 1), g)
Bb1, F2, Bb2, D3, Eb3, F3, G3, Bb3, C4, D4, Eb4, F4, G4, Bb4, C5, D5, F5 = 34, 41, 46, 50, 51, 53, 55, 58, 60, 62, 63, 65, 67, 70, 72, 74, 77
# 0-7: almost nothing -- the lone clapping carries it
put(MUS, felt(Bb2, 0.3, 6), 0.05, -0.2, 0.7); put(MUS, felt(F3, 0.28, 6), 0.4, 0.0, 0.55)
put(MUS, felt(D4, 0.28, 4), 3.05, 0.15, 0.6)
put(MUS, felt(F4, 0.28, 4), 5.05, 0.15, 0.6); put(MUS, felt(Bb3, 0.26, 4), 5.4, -0.1, 0.5)
# 7: the house is full -- a warm lift under the applause
ch([39, Bb2, G3, Bb3, D4, F4], 7.0, vel=0.45, roll=0.05, g=0.95)
for t0, m in [(8.6, Bb4), (9.2, C5), (9.85, D5), (10.9, C5), (11.6, Bb4)]: put(MUS, felt(m, 0.32, 4), t0, 0.15, 0.6)
# 12-14: steps forward, then the turn -- hush, one note on the eye contact
put(MUS, felt(F2, 0.3, 5), 12.0, -0.2, 0.55)
put(MUS, felt(F5, 0.24, 5), 14.25, 0.1, 0.45)
# 14.7 hand to heart: G minor colour; 15.3 the bow: warm IV major 9
ch([43, D3, F3, Bb3], 14.7, vel=0.32, roll=0.06, g=0.6, dur=4)
ch([39, Bb2, G3, D4, F4], 15.35, vel=0.4, roll=0.05, g=0.85)
# 17.2 rise: suspended, waiting
ch([F2, Eb3, Bb3, C4], 17.3, vel=0.33, roll=0.06, g=0.65)
# 19.2 text: resolve to the home chord (add 9) and let it ring out naturally
ch([Bb1, F2, D3, F3, C4, D4], 19.25, vel=0.4, roll=0.06, g=0.95, dur=4.75)
put(MUS, felt(D5, 0.22, 3.2), 20.8, 0.15, 0.4)
MUS = reverb(MUS, 1.6, 0.22, 2600)

# ---------- mix ----------
M = EMPTY * 1.0 + APPL * 1.0 + ROOM * 1.0 + MUS * 1.15
M[:, 0] = filt(M[:, 0], 'high', 35); M[:, 1] = filt(M[:, 1], 'high', 35)
M *= np.clip((DUR - T) / 0.8, 0, 1)[:, None] ** 1.2
M /= np.abs(M).max() + 1e-9; M *= 0.89
os.makedirs('../output', exist_ok=True); os.makedirs('out', exist_ok=True)
sf.write('out/raw2.wav', M, SR); sf.write('out/music2_only.wav', MUS / (np.abs(MUS).max() + 1e-9) * 0.8, SR)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'out/raw2.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=12,apad=whole_dur=24', '-t', '24', '-ar', '48000', '../output/audio_v2.wav'], check=True)
os.remove('out/raw2.wav'); print('audio ok')
