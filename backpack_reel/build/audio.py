"""Original instrumental + SFX for the backpack reel (synthesised: no samples, no voices, nothing downloaded).
Piano-like additive notes in A minor -> C major; 80 bpm (beat 0.75 s, 3 s bars) so the warm lift chord lands on bar 3 = 6.00 s, the moment the pack touches the ground."""
import json, os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; DUR = 12.0; N = int(SR * DUR); rng = np.random.default_rng(11)
HERE = os.path.dirname(os.path.abspath(__file__)); ev = json.load(open(os.path.join(HERE, "out", "events.json")))
T = lambda d: np.arange(int(d * SR)) / SR
lp = lambda x, f, o=2: sosfilt(butter(o, f, "lowpass", fs=SR, output="sos"), x)
hp = lambda x, f, o=2: sosfilt(butter(o, f, "highpass", fs=SR, output="sos"), x)
bp = lambda x, a, b: sosfilt(butter(2, [a, b], "bandpass", fs=SR, output="sos"), x)
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)
def piano(m, dur, vel):
    f = mtof(m); t = T(dur + 2.2); y = np.zeros(len(t)); tau0 = float(np.clip(2.6 * (220 / f) ** 0.4, 0.8, 3.2))
    for n, a in enumerate([1.0, 0.62, 0.34, 0.20, 0.11, 0.07, 0.04], 1):
        fn = n * f * np.sqrt(1 + 0.00018 * n * n)
        if fn > 9000: break
        for det in (-0.5, 0.5): y += a * np.sin(2 * np.pi * (fn + det * n * 0.18) * t) * np.exp(-t / (tau0 / n ** 0.65)) * 0.5
    att = np.minimum(1, t / 0.004); rel = np.where(t > dur, np.exp(-(t - dur) / 0.35), 1.0)
    return (y * att * rel + lp(rng.standard_normal(len(t)), 2400) * np.exp(-t / 0.012) * 0.05) * vel * 0.30
def pad(midis, d, gain):
    t = T(d); y = np.zeros(len(t))
    for m in midis:
        for det in (-0.7, 0.0, 0.7): y += np.sin(2 * np.pi * (mtof(m) + det) * t + rng.uniform(0, 6.28)) / 3
    env = np.sin(np.pi * 0.5 * np.minimum(1, t / (d * 0.85))) ** 2 * (1 - np.clip((t - d * 0.9) / (d * 0.1), 0, 1))
    return y * env * gain / len(midis)
def put(buf, y, at):
    i = int(at * SR); j = min(len(buf), i + len(y)); buf[i:j] += y[:j - i]
mus = np.zeros(N + SR * 4); beat = 0.75
chords = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [53, 57, 60]]; roots = [57, 53, 60, 53]
for bar, (ch, rt) in enumerate(zip(chords, roots)):
    b0 = bar * 4 * beat; lift = bar == 2
    put(mus, piano(rt, 3.8 * beat, 0.62 if not lift else 0.95), b0)
    if lift:
        for m in ch + [ch[0] + 12]: put(mus, piano(m, 3.5 * beat, 0.7), b0)
    for k in range(4 if not lift else 8):
        step = beat if not lift else beat / 2
        put(mus, piano(ch[[0, 2, 1, 2, 0, 1, 2, 1][k]] + 12, step * 1.2, 0.30 if not lift else 0.34), b0 + k * step + (0.0 if lift else beat * 0.5))
mel = [(0, 72, 2, .5), (2, 69, 1, .42), (3, 72, 1, .42), (4, 69, 2, .46), (6, 65, 1, .4), (7, 69, 1, .4),
       (8, 79, 2, .9), (10, 76, 1, .55), (11, 79, 1, .55), (12, 77, 2, .5), (14, 74, 1, .42), (15, 72, 1, .45)]
for b, m, l, v in mel: put(mus, piano(m, l * beat, v), b * beat)
put(mus, pad([48, 55, 60, 64], 3.2, 0.20), 6.0)
put(mus, pad([53, 57, 60, 65], 2.8, 0.12), 9.0)
pulse = np.zeros(len(mus))
for k in range(int(DUR / beat) + 1):
    t = T(0.14); put(pulse, np.sin(2 * np.pi * 120 * t) * np.exp(-t / 0.04) * 0.05, k * beat)
mus += pulse; mus = mus[:N]
def thud(f0, f1, d, a): t = T(d); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / (d / 5))) / SR) * np.exp(-t / (d / 4)) * a
def noisebit(f, d, a, k=40): t = T(d); return lp(rng.standard_normal(len(t)), f) * np.exp(-t * k) * a
def S(*a):
    o = np.zeros(max(len(x) for x in a))
    for x in a: o[:len(x)] += x
    return o
def sfx(kind, g):
    if kind == "step": return S(thud(150, 90, 0.10, 0.24), noisebit(900, 0.08, 0.22, 60)) * g
    if kind == "heavy": return S(thud(130, 75, 0.16, 0.42), noisebit(800, 0.10, 0.28, 45)) * g
    if kind == "thump": return S(thud(120, 62, 0.30, 0.75), noisebit(700, 0.20, 0.40, 26), noisebit(2200, 0.05, 0.10, 80)) * g
    if kind == "cloth": t = T(0.35); return bp(rng.standard_normal(len(t)), 700, 3200) * np.sin(np.pi * t / t[-1]) ** 2 * 0.16 * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * t) ** 2) * g
    if kind == "slip": t = T(0.45); return bp(rng.standard_normal(len(t)), 500, 2600) * np.sin(np.pi * t / t[-1]) ** 1.5 * 0.24 * g
    if kind == "breath": t = T(0.9); return lp(bp(rng.standard_normal(len(t)), 300, 2200), 1800) * np.sin(np.pi * t / t[-1]) ** 2 * 0.07 * g
    return np.zeros(10)
s = np.zeros((N + SR * 2, 2))
for e in ev:
    y = sfx(e["kind"], e.get("gain", 1)); p = np.clip(e.get("pan", 0), -1, 1); i = int(e["t"] * SR); j = min(len(s), i + len(y))
    s[i:j, 0] += y[:j - i] * (1 - 0.4 * max(0, p)); s[i:j, 1] += y[:j - i] * (1 - 0.4 * max(0, -p))
s = s[:N]
def room(x, seed):
    r = np.random.default_rng(seed); ir = r.standard_normal(int(1.1 * SR)) * np.exp(-T(1.1) / 0.32); ir = lp(ir, 5000); ir[0] = 0
    return fftconvolve(x, ir)[:len(x)] * 0.012
mix = np.stack([mus + room(mus, 1), mus + room(mus, 2)], 1) + s * 0.7
fade = np.ones(N); nf = int(1.3 * SR); fade[-nf:] = 0.5 * (1 + np.cos(np.linspace(0, np.pi, nf))); mix *= fade[:, None]
mix = np.tanh(mix * 0.9) / np.tanh(0.9)
raw = os.path.join(HERE, "out", "raw.wav"); sf.write(raw, mix.astype(np.float32), SR)
out = os.path.join(HERE, "..", "output", "audio.wav")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-af", "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=9,afade=t=out:st=10.8:d=1.2,apad=whole_dur=12", "-t", "12", "-ar", "48000", "-c:a", "pcm_s16le", out], check=True)
print("wrote", out)
