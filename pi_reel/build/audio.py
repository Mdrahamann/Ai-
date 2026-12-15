"""Original soundtrack for "Pi never ends, waiting can" (synthesised: no samples, no voices, nothing downloaded).
E-minor / D-major electric-piano (FM tine) with a short motif (B-E-D), plucked notes locked to the ribbon pulls, a pulse at 78 bpm that drops out for the farewell,
a warmer Dmaj9 chord at the release (11.15 s) and a gentle G6/9 resolution under the last line. Different tempo, key, voicing, timbre and rhythm from the backpack reel."""
import json, os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; DUR = 18.0; N = int(SR * DUR); rng = np.random.default_rng(404)
HERE = os.path.dirname(os.path.abspath(__file__)); ev = json.load(open(os.path.join(HERE, "out", "events.json")))
T = lambda d: np.arange(int(d * SR)) / SR
lp = lambda x, f, o=2: sosfilt(butter(o, f, "lowpass", fs=SR, output="sos"), x)
hp = lambda x, f, o=2: sosfilt(butter(o, f, "highpass", fs=SR, output="sos"), x)
bp = lambda x, a, b: sosfilt(butter(2, [a, b], "bandpass", fs=SR, output="sos"), x)
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)
def erp(m, dur, vel, trem=4.6):
    f = mtof(m); t = T(dur + 2.5); I = vel * (2.0 * np.exp(-t / 0.22) + 0.55 * np.exp(-t / 1.6))
    y = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * t)) * np.exp(-t / (1.9 + 1.2 * (220 / f) ** 0.3))
    y += 0.18 * np.sin(2 * np.pi * f * 7.07 * t) * np.exp(-t / 0.09) * vel + 0.22 * np.sin(2 * np.pi * (f * 2.003) * t) * np.exp(-t / 1.0)
    y *= (1 + 0.07 * np.sin(2 * np.pi * trem * t)) * np.minimum(1, t / 0.004) * np.where(t > dur, np.exp(-(t - dur) / 0.45), 1.0)
    return lp(y, 5200) * vel * 0.28
def pluck(m, vel=0.5, d=1.4):
    f = mtof(m); L = int(SR / f); buf = rng.uniform(-1, 1, L) * 0.9; n = int(d * SR); out = np.zeros(n)
    for i in range(n):
        j = i % L; nxt = buf[(j + 1) % L]; out[i] = buf[j]; buf[j] = 0.4985 * (buf[j] + nxt)
    out = lp(out, 3800) * np.minimum(1, T(d) / 0.002) * np.exp(-T(d) / 0.9); return out * vel * 0.9
def pad(midis, d, g):
    t = T(d); y = np.zeros(len(t))
    for m in midis:
        for det in (-0.9, 0.0, 0.9): y += np.sin(2 * np.pi * (mtof(m) + det) * t + rng.uniform(0, 6.28)) / 3
    env = np.sin(np.pi * 0.5 * np.minimum(1, t / (d * 0.55))) ** 2 * (1 - np.clip((t - d * 0.7) / (d * 0.3), 0, 1))
    return lp(y, 1800) * env * g / len(midis)
def put(buf, y, at):
    i = int(at * SR); 
    if i >= len(buf): return
    j = min(len(buf), i + len(y)); buf[i:j] += y[:j - i]
mus = np.zeros(N + SR * 4)
# --- harmony: sustained, voiced chords (not an arpeggio) ---
chords = [(0.0, [52, 59, 62, 66, 67], .62), (3.0, [48, 55, 59, 62, 64], .6), (6.0, [57, 64, 67, 71, 72], .58), (7.0, [47 + 12, 66, 69, 73], .5),
          (9.6, [57, 64, 67, 72], .5), (11.15, [50, 57, 61, 64, 66], .8), (13.5, [55, 62, 66, 71, 74], .62), (15.0, [48, 55, 59, 64, 67], .62), (16.6, [55, 62, 64, 67, 69, 74], .6)]
for k, (tt, ch, v) in enumerate(chords):
    gap = 8.35 <= tt < 9.6; 
    if tt == 7.0: continue_len = 1.35
    for i, m in enumerate(ch): put(mus, erp(m, 2.6 if tt != 7.0 else 1.3, v * (0.85 if i == 0 else 0.7)), tt + i * 0.035)
put(mus, pad([55, 62, 66], 3.0, 0.16), 0.0); put(mus, pad([50, 57, 61, 66], 4.2, 0.22), 11.15); put(mus, pad([55, 62, 67, 74], 3.0, 0.18), 15.0)
# --- the motif (B4-E5-D5), and its answers ---
beat = 60 / 78.0
def motif(t0, notes, v=0.75):
    for off, m, d in notes: put(mus, erp(m, d, v), t0 + off)
motif(0.0, [(0.0, 71, .35), (0.30, 76, .35), (0.62, 74, 1.1)])
motif(3.0, [(0.0, 71, .35), (0.30, 76, .35), (0.62, 79, 1.2)], 0.65)
motif(6.1, [(0.0, 71, .3), (0.30, 74, .3), (0.62, 72, 1.0)], 0.6)
put(mus, erp(71, 2.0, 0.55), 7.55)                                                                  # the lingering single note during the farewell
motif(9.9, [(0.0, 69, .45), (0.42, 67, 1.2)], 0.5)
motif(11.15, [(0.0, 66, .4), (0.32, 71, .4), (0.64, 69, 1.6)], 0.8)                                 # same contour, a major step brighter
motif(13.5, [(0.0, 74, .4), (0.32, 71, .4), (0.64, 66, 1.4)], 0.55)
motif(15.0, [(0.0, 71, .4), (0.32, 76, .4), (0.64, 74, .9), (1.6, 79, 2.6)], 0.7)                    # resolves onto G
# --- plucked notes locked to the ribbon pulls (E-minor pentatonic) ---
pent = [64, 67, 69, 71, 74, 76, 79, 76]
for e in ev:
    if e["kind"] == "pull": put(mus, pluck(pent[e["idx"] % len(pent)], 0.55, 1.2), e["t"] + 0.05)
# --- light rounded pulse at 78 bpm; drops out for the farewell ---
pulse = np.zeros(len(mus)); k = 0
while k * beat < DUR:
    tt = k * beat
    gate = 1.0 if not (8.2 <= tt < 9.55) else 0.0
    if tt > 16.2: gate *= max(0, 1 - (tt - 16.2) / 1.6)
    t = T(0.22); body = np.sin(2 * np.pi * np.cumsum(190 - 60 * np.minimum(1, t / 0.08)) / SR) * np.exp(-t / 0.06) * 0.10 * gate
    put(pulse, body, tt)
    tk = hp(rng.standard_normal(int(0.05 * SR)), 4500) * np.exp(-T(0.05) / 0.012) * 0.028 * gate; put(pulse, tk, tt + beat / 2); k += 1
mus += pulse; mus = mus[:N]
# --- sound effects from the animation's own cues ---
def thud(f0, f1, d, a): t = T(d); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / (d / 5))) / SR) * np.exp(-t / (d / 4)) * a
def noisebit(f, d, a, k=40): t = T(d); return lp(rng.standard_normal(len(t)), f) * np.exp(-t * k) * a
def S(*a):
    o = np.zeros(max(len(x) for x in a))
    for x in a: o[:len(x)] += x
    return o
def sfx(kind, g):
    if kind == "step": return S(thud(165, 100, 0.10, 0.2), noisebit(1000, 0.08, 0.2, 60)) * g
    if kind == "stepw": return S(thud(230, 150, 0.07, 0.10), noisebit(1800, 0.05, 0.14, 80)) * g
    if kind == "pull": t = T(0.5); return bp(rng.standard_normal(len(t)), 1400, 4200) * np.sin(np.pi * t / t[-1]) ** 2 * 0.13 * g
    if kind == "flip": t = T(0.6); return hp(rng.standard_normal(len(t)), 1800) * np.sin(np.pi * t / t[-1]) ** 2 * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t) ** 2) * 0.10 * g
    if kind == "cloth": t = T(0.4); return bp(rng.standard_normal(len(t)), 700, 3200) * np.sin(np.pi * t / t[-1]) ** 2 * 0.12 * g
    if kind == "release":
        t = T(0.9); sweep = lp(rng.standard_normal(len(t)), 2500); sweep = sosfilt(butter(2, 1200, "lowpass", fs=SR, output="sos"), sweep)
        return (sweep * np.sin(np.pi * t / t[-1]) ** 1.5 * 0.26 + np.sin(2 * np.pi * 880 * t) * np.exp(-t / 0.35) * 0.03) * g
    if kind == "settle": return S(noisebit(1500, 0.2, 0.12, 14), thud(180, 120, 0.12, 0.06), np.concatenate([np.zeros(int(0.12 * SR)), noisebit(1200, 0.16, 0.08, 18)])) * g
    if kind == "breath": t = T(1.0); return lp(bp(rng.standard_normal(len(t)), 300, 2300), 1900) * np.sin(np.pi * t / t[-1]) ** 2 * 0.075 * g
    return np.zeros(10)
s = np.zeros((N + SR * 2, 2))
for e in ev:
    y = sfx(e["kind"], e.get("gain", 1)); i = int(e["t"] * SR); j = min(len(s), i + len(y))
    if i < len(s): s[i:j, 0] += y[:j - i]; s[i:j, 1] += y[:j - i]
s = s[:N]
def room(x, seed):
    r = np.random.default_rng(seed); ir = r.standard_normal(int(1.3 * SR)) * np.exp(-T(1.3) / 0.4); ir = lp(ir, 4500); ir[0] = 0
    return fftconvolve(x, ir)[:len(x)] * 0.014
pan = 0.5 + 0.12 * np.sin(2 * np.pi * 0.17 * T(DUR))
mix = np.stack([mus * (1 - 0.25 * (pan - 0.5)) + room(mus, 3), mus * (1 + 0.25 * (pan - 0.5)) + room(mus, 4)], 1) + s * 0.75
fade = np.ones(N); nf = int(1.4 * SR); fade[-nf:] = 0.5 * (1 + np.cos(np.linspace(0, np.pi, nf))); mix *= fade[:, None]
mix = np.tanh(mix * 0.9) / np.tanh(0.9)
raw = os.path.join(HERE, "out", "raw.wav"); sf.write(raw, mix.astype(np.float32), SR)
out = os.path.join(HERE, "..", "output", "audio.wav")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-af", "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=9,afade=t=out:st=16.6:d=1.4,apad=whole_dur=18", "-t", "18", "-ar", "48000", "-c:a", "pcm_s16le", out], check=True)
print("wrote", out)
