"""Original instrumental + sound effects for both reels (no samples, no voices, nothing downloaded).
   python3 audio.py reel1|reel2  -> ../output/<reel>_audio.wav (48 kHz stereo, loudness-normalised, faded out)
Reel 1: A-minor piano-like notes, 4 beats per 2.65 s bar, a downbeat chord lands exactly on the jump (5.30 s).
Reel 2: reflective A-minor -> C-major piano, 80 bpm, the lift lands exactly on the first upward step (9.00 s)."""
import sys, json, os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; DUR = 12.0; N = int(SR * DUR); rng = np.random.default_rng(7)
HERE = os.path.dirname(os.path.abspath(__file__)); reel = sys.argv[1]
ev = json.load(open(os.path.join(HERE, "out", reel + "_events.json")))
def T(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, "lowpass", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "highpass", fs=SR, output="sos"), x)
def bp(x, a, b): return sosfilt(butter(2, [a, b], "bandpass", fs=SR, output="sos"), x)
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def piano(m, dur, vel):
    f = mtof(m); L = dur + 2.2; t = T(L); y = np.zeros(len(t)); tau0 = float(np.clip(2.6 * (220 / f) ** 0.4, 0.8, 3.2))
    for n, a in enumerate([1.0, 0.62, 0.34, 0.20, 0.11, 0.07, 0.04], 1):
        fn = n * f * np.sqrt(1 + 0.00018 * n * n)
        if fn > 9000: break
        for det in (-0.5, 0.5):
            y += a * np.sin(2 * np.pi * (fn + det * n * 0.18) * t) * np.exp(-t / (tau0 / n ** 0.65)) * 0.5
    att = np.minimum(1, t / 0.004); rel = np.where(t > dur, np.exp(-(t - dur) / 0.35), 1.0)
    click = lp(rng.standard_normal(len(t)), 2400) * np.exp(-t / 0.012) * 0.05
    return (y * att * rel + click) * vel * 0.30
def pad(midis, d, gain):
    t = T(d); y = np.zeros(len(t))
    for m in midis:
        for det in (-0.7, 0.0, 0.7): y += np.sin(2 * np.pi * (mtof(m) + det) * t + rng.uniform(0, 6.28)) / 3
    env = np.sin(np.pi * 0.5 * np.minimum(1, t / (d * 0.85))) ** 2 * (1 - np.clip((t - d * 0.9) / (d * 0.1), 0, 1))
    return y * env * gain / len(midis)
mus = np.zeros(N + SR * 4)
def put(buf, y, at, pan=0.0):
    i = int(at * SR); j = min(len(buf), i + len(y)); buf[i:j] += y[:j - i]
if reel == "reel1":
    beat = 5.30 / 8
    chords = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62], [57, 60, 64]]; roots = [57, 53, 60, 55, 57]
    for bar, (ch, rt) in enumerate(zip(chords, roots)):
        b0 = bar * 4 * beat
        put(mus, piano(rt - 12 + 12, 3.0 * beat, 0.55 if bar != 2 else 0.9), b0)                       # bass note, kept in the phone-speaker range
        for k in range(8):                                                                             # soft eighth-note arpeggio
            put(mus, piano(ch[[0, 1, 2, 1, 2, 1, 2, 1][k]] + (12 if k % 2 else 0), 0.5 * beat, 0.30 + 0.08 * (k == 0)), b0 + k * beat / 2)
        if bar == 2:                                                                                   # the jump: a full chord on the downbeat
            for m in ch: put(mus, piano(m, 2.5 * beat, 0.75), b0)
    mel = [(0, 76, 1.5, .5), (1.5, 74, .5, .4), (2, 72, 2, .45), (4, 72, 1, .45), (5, 69, 1, .42), (6, 72, 2, .45), (8, 79, 2, .85), (10, 76, 1, .5), (11, 79, 1, .5), (12, 74, 1.5, .5), (13.5, 71, .5, .4), (14, 74, 2, .5), (16, 69, 2.2, .5)]
    for b, m, l, v in mel: put(mus, piano(m, l * beat, v), b * beat)
    swell = pad([57, 60, 64], 5.30 * 0.0 + 0.7, 0.10); put(mus, swell, 5.30 - 0.7)                      # tiny rise into the jump
    pulse = np.zeros(len(mus))
    for k in range(int(DUR / beat) + 1):                                                               # soft pulse: a quiet thump on every beat, a faint tick between
        t = T(0.16); th = np.sin(2 * np.pi * np.cumsum(150 - 70 * np.minimum(1, t / 0.1)) / SR) * np.exp(-t / 0.05) * 0.16; put(pulse, th, k * beat)
        tk = hp(rng.standard_normal(int(0.04 * SR)), 3500) * np.exp(-T(0.04) / 0.01) * 0.03; put(pulse, tk, (k + 0.5) * beat)
    mus += pulse
else:
    beat = 0.75
    chords = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [60, 64, 67]]; roots = [57, 53, 55, 60]
    for bar, (ch, rt) in enumerate(zip(chords, roots)):
        b0 = bar * 4 * beat; lift = bar == 3
        put(mus, piano(rt, 3.8 * beat, 0.62 if not lift else 0.95), b0)
        if lift:
            for m in ch + [ch[0] + 12]: put(mus, piano(m, 3.5 * beat, 0.7), b0)
        for k in range(4 if not lift else 8):
            step = beat if not lift else beat / 2
            put(mus, piano(ch[[0, 2, 1, 2, 0, 1, 2, 1][k]] + 12, step * 1.2, 0.30 if not lift else 0.34), b0 + k * step + (0.0 if lift else beat * 0.5))
    mel = [(0, 76, 2, .5), (2, 72, 1, .42), (3, 74, 1, .42), (4, 72, 2, .48), (6, 69, 1, .4), (7, 72, 1, .4), (8, 74, 2, .5), (10, 71, 1, .4), (11, 74, 1, .42),
           (12, 79, 2, .9), (14, 76, 1, .55), (15, 79, 1, .55)]
    for b, m, l, v in mel: put(mus, piano(m, l * beat, v), b * beat)
    put(mus, pad([48, 55, 60, 64], 3.0, 0.20), 9.0)                                                    # warm swell that carries the lift
    pulse = np.zeros(len(mus))
    for k in range(int(DUR / beat) + 1):
        t = T(0.14); put(pulse, np.sin(2 * np.pi * 140 * t) * np.exp(-t / 0.04) * 0.07, k * beat)       # very quiet heartbeat
    mus += pulse
mus = mus[:N]
# --- sound effects from the animation's own cues ---
def thud(f0, f1, d, a): t = T(d); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / (d / 5))) / SR) * np.exp(-t / (d / 4)) * a
def noisebit(f, d, a, k=40): t = T(d); return lp(rng.standard_normal(len(t)), f) * np.exp(-t * k) * a
def S(*a):
    L = max(len(x) for x in a); o = np.zeros(L)
    for x in a: o[:len(x)] += x
    return o
def sfx(kind, g, dur=0.8):
    if kind == "step": return S(thud(150, 90, 0.10, 0.22), noisebit(900, 0.08, 0.20, 60)) * g
    if kind == "stone": return S(thud(170, 100, 0.10, 0.20), noisebit(1500, 0.07, 0.22, 70), bp(rng.standard_normal(int(0.04 * SR)), 1800, 3500) * np.exp(-T(0.04) / 0.012) * 0.10) * g
    if kind == "back": return S(thud(140, 85, 0.09, 0.16), noisebit(800, 0.07, 0.14, 60)) * g
    if kind == "land": return S(thud(130, 70, 0.22, 0.60), noisebit(700, 0.16, 0.35, 30)) * g
    if kind == "jump": t = T(0.22); return lp(hp(rng.standard_normal(len(t)), 300), 2500) * np.sin(np.pi * t / t[-1]) ** 2 * 0.16 * g
    if kind == "sit": return S(thud(110, 70, 0.20, 0.30), noisebit(500, 0.15, 0.20, 30)) * g
    if kind == "gap": t = T(0.28); return np.sin(2 * np.pi * np.cumsum(420 - 240 * t / t[-1]) / SR) * np.exp(-t / 0.08) * 0.10 * g
    if kind == "push": return S(thud(120, 62, 0.30, 0.55), noisebit(500, 0.18, 0.35, 25)) * g
    if kind == "grab": return S(noisebit(2500, 0.05, 0.35, 90), thud(260, 180, 0.08, 0.20)) * g
    if kind == "scrape": t = T(dur); env = np.sin(np.pi * t / t[-1]) ** 1.5; return bp(rng.standard_normal(len(t)), 500, 2200) * env * (0.55 + 0.45 * np.sin(2 * np.pi * 7 * t) ** 2) * 0.16 * g
    if kind == "block": return S(thud(100, 48, 0.45, 0.85), noisebit(900, 0.22, 0.45, 22), noisebit(3000, 0.10, 0.12, 50)) * g
    return np.zeros(10)
s = np.zeros((N + SR * 2, 2))
for e in ev:
    y = sfx(e["kind"], e.get("gain", 1), e.get("dur", 0.8)); p = np.clip(e.get("pan", 0), -1, 1); i = int(e["t"] * SR); j = min(len(s), i + len(y))
    s[i:j, 0] += y[:j - i] * (1 - 0.4 * max(0, p)); s[i:j, 1] += y[:j - i] * (1 + 0 * p - 0.4 * max(0, -p))
s = s[:N]
# --- stereo music with a light synthetic room ---
def room(x, seed):
    r = np.random.default_rng(seed); ir = r.standard_normal(int(1.1 * SR)) * np.exp(-T(1.1) / 0.32); ir = lp(ir, 5000); ir[0] = 0
    return fftconvolve(x, ir)[:len(x)] * 0.012
musL = mus + room(mus, 1); musR = mus + room(mus, 2)
mix = np.stack([musL, musR], 1) * 1.0 + s * 0.65
fade = np.ones(N); nf = int(1.3 * SR); fade[-nf:] = 0.5 * (1 + np.cos(np.linspace(0, np.pi, nf))); mix *= fade[:, None]
mix = np.tanh(mix * 0.9) / np.tanh(0.9)
raw = os.path.join(HERE, "out", reel + "_raw.wav"); sf.write(raw, mix.astype(np.float32), SR)
out = os.path.join(HERE, "..", "output", reel + "_audio.wav")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-af", "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=9,afade=t=out:st=10.8:d=1.2,apad=whole_dur=12", "-t", "12", "-ar", "48000", "-c:a", "pcm_s16le", out], check=True)
print("wrote", out)
