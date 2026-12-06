"""Narration, timing, captions and sound design for "Did AI Actually Break Bitcoin?".
  KOKORO_DIR=/path/to/kokoro python3 narrate.py [--voice af_heart] [--speed 0.98]
Speaks each phrase separately with Kokoro (Apache-2.0 model, MIT wrapper) so the real start/end of every phrase is known, then writes
project/timeline.json(.js), output/captions.srt/.vtt, build/out/*.wav and output/audio_mix.wav. No network, no paid service.
"""
import os, sys, json, re, argparse, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, ".."); OUT = os.path.join(HERE, "out"); os.makedirs(OUT, exist_ok=True)
SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument("--voice", default="af_heart"); ap.add_argument("--speed", type=float, default=0.98); ap.add_argument("--hold", type=float, default=2.4)
args = ap.parse_args()

# (id, spoken text, caption markup, pause after)   c = coral, t = teal, b = bold
PHRASES = [
 ("p01", "Did AI actually break Bitcoin,", "Did AI actually break [c]Bitcoin[/c],", 0.20),
 ("p02", "or did the headline get ahead of the evidence?", "or did the [b]headline[/b] get ahead of the [b]evidence[/b]?", 0.45),
 ("p03", "So far, the evidence says no.", "So far, the evidence says [t]no[/t].", 0.60),
 ("p04", "On December second, US agencies said", "On December second, US agencies said", 0.10),
 ("p05", "recent AI advances don't present", "recent AI advances don't present", 0.10),
 ("p05b", "an immediate, widespread threat to today's cryptography.", "an [b]immediate, widespread threat[/b] to today's cryptography.", 0.40),
 ("p06", "The statement names no specific algorithm.", "The statement names [b]no specific algorithm[/b].", 0.70),
 ("p07", "Bitcoin uses a key pair.", "Bitcoin uses a [b]key pair[/b].", 0.30),
 ("p08", "A private key signs a transaction.", "A [c]private key[/c] signs a transaction.", 0.15),
 ("p09", "The public key lets anyone check it.", "The [t]public key[/t] lets anyone check it.", 0.55),
 ("p10", "The worry is a future quantum computer,", "The worry is a [b]future quantum computer[/b],", 0.12),
 ("p11", "not today's AI chatbot,", "not today's [b]AI chatbot[/b],", 0.15),
 ("p12", "that could work backward from a public key.", "that could work backward from a [t]public key[/t].", 0.50),
 ("p13", "No such attack has been demonstrated.", "No such attack has been [t]demonstrated[/t].", 0.70),
 ("p14", "Prices fell that week,", "[b]Prices fell[/b] that week,", 0.10),
 ("p15", "but analysts cited fear, fund outflows and forced selling.", "but analysts cited [b]fear, fund outflows[/b] and [b]forced selling[/b].", 0.30),
 ("p16", "No single cause is proven.", "No single cause is [b]proven[/b].", 0.55),
 ("p17", "Fear about the future isn't proof of an attack today.", "Fear about the future isn't [c]proof[/c] of an attack today.", 0.65),
 ("p18", "Check what was demonstrated,", "Check what was [t]demonstrated[/t],", 0.10),
 ("p19", "not just what the headline suggests.", "not just what the [c]headline[/c] suggests.", 0.0),
]
GROUPS = [["p01"], ["p02"], ["p03"], ["p04"], ["p05"], ["p05b"], ["p06"], ["p07"], ["p08"], ["p09"], ["p10"], ["p11"], ["p12"], ["p13"], ["p14"], ["p15"], ["p16"], ["p17"], ["p18"], ["p19"]]

def trim(a, thr=0.015, pad=0.025):
    m = np.abs(a) > thr * np.abs(a).max(); idx = np.where(m)[0]
    i0, i1 = max(0, idx[0] - int(pad * SR)), min(len(a), idx[-1] + int(pad * SR))
    a = a[i0:i1].copy(); f = int(0.006 * SR); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f); return a

_k = None
def speak(text):
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        kd = os.environ["KOKORO_DIR"]; _k = Kokoro(os.path.join(kd, "kokoro-v1.0.int8.onnx"), os.path.join(kd, "voices-v1.0.bin"))
    a, sr = _k.create(text, voice=args.voice, speed=args.speed, lang="en-us")
    a = resample_poly(np.asarray(a, np.float32), SR // sr, 1) if SR % sr == 0 else np.interp(np.arange(0, len(a), sr / SR), np.arange(len(a)), a).astype(np.float32)
    return trim(a)

clips = {pid: speak(txt) for pid, txt, _, _ in PHRASES}
t = 0.06; placed = []
for pid, txt, cap, gap in PHRASES:
    a = clips[pid]; placed.append(dict(id=pid, text=txt, caption=cap, start=round(t, 3), end=round(t + len(a) / SR, 3))); t += len(a) / SR + gap
speech_end = placed[-1]["end"]; duration = round(speech_end + args.hold, 3)
N = int(duration * SR); nar = np.zeros(N, np.float32)
for p in placed:
    a = clips[p["id"]]; i = int(p["start"] * SR); nar[i:i + len(a)] += a
nar = nar / np.abs(nar).max() * 0.9
sf.write(os.path.join(OUT, "narration.wav"), nar, SR)
P = {p["id"]: p for p in placed}

def at(pid, frac=0.0, off=0.0, end=False):
    p = P[pid]; base = p["end"] if end else p["start"] + frac * (p["end"] - p["start"]); return round(base + off, 3)
EVENTS = {
 "btc": at("p01", off=0.0), "card": at("p01", frac=0.35), "qmark": at("p02", frac=0.1), "stamp": at("p03", frac=0.30),
 "claimP": at("p04", off=0.0), "demoP": at("p04", frac=0.7), "i1": at("p05", frac=0.0), "i2": at("p05b", frac=0.0), "i3": at("p06", frac=0.0), "src": at("p06", frac=0.55),
 "keys": at("p07", off=0.0), "priv": at("p08", off=0.0), "sign": at("p08", frac=0.45), "pub": at("p09", off=0.0), "check": at("p09", frac=0.55),
 "qc": at("p10", off=0.0), "bot": at("p11", off=0.0), "neq": at("p11", frac=0.55), "back": at("p12", off=0.0), "ndem": at("p13", off=0.05),
 "dist": at("p14", off=-0.25), "chips": at("p15", off=0.0), "chip2": at("p15", frac=0.35), "chip3": at("p15", frac=0.65), "noone": at("p16", off=0.0),
 "fear": at("p17", off=0.0), "take": at("p18", off=-0.20), "check2": at("p18", off=0.0), "sub": at("p19", off=0.0),
}
SFX = [("btc", "impact", 0.55), ("card", "click", 0.8), ("qmark", "tick", 0.6), ("stamp", "thump", 0.9), ("claimP", "whoosh", 0.5), ("demoP", "click", 0.6), ("i1", "tick", 0.5),
       ("i2", "tick", 0.5), ("i3", "tick", 0.5), ("keys", "whoosh", 0.5), ("priv", "click", 0.7), ("sign", "tick", 0.6), ("pub", "click", 0.7), ("check", "thump", 0.7),
       ("qc", "whoosh", 0.5), ("bot", "click", 0.6), ("neq", "thump", 0.8), ("back", "whoosh", 0.45), ("ndem", "impact", 0.8), ("dist", "whoosh", 0.5),
       ("chip2", "tick", 0.5), ("chip3", "tick", 0.5), ("noone", "thump", 0.7), ("take", "whoosh", 0.55), ("check2", "impact", 1.0)]

# 3. captions (cumulative steps), SRT and VTT
def strip(m): return re.sub(r"\[/?[ctb]\]", "", m)
caps = []
for g in GROUPS:
    for k, pid in enumerate(g):
        text_md = " ".join(P[x]["caption"] for x in g[:k + 1]); start = P[pid]["start"]
        end = P[g[k + 1]]["start"] if k + 1 < len(g) else P[pid]["end"] + 0.35
        caps.append(dict(start=round(start, 3), end=round(end, 3), md=text_md, text=strip(text_md)))
caps[0]["start"] = 0.0
for a, b in zip(caps, caps[1:]): a["end"] = round(min(a["end"], b["start"] - 0.02) if b["start"] > a["start"] else a["end"], 3)
def tc(x, sep):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000); return f"{h:02d}:{m:02d}:{s:02d}{sep}{ms:03d}"
os.makedirs(os.path.join(ROOT, "output"), exist_ok=True)
open(os.path.join(ROOT, "output", "captions.srt"), "w").write("".join(f"{i}\n{tc(c['start'], ',')} --> {tc(c['end'], ',')}\n{c['text']}\n\n" for i, c in enumerate(caps, 1)))
open(os.path.join(ROOT, "output", "captions.vtt"), "w").write("WEBVTT\n\n" + "".join(f"{tc(c['start'], '.')} --> {tc(c['end'], '.')}\n{c['text']}\n\n" for c in caps))
json.dump(dict(fps=30, size=[1080, 1920], duration=duration, speech_end=speech_end, voice=args.voice, speed=args.speed, phrases=placed, captions=caps, events=EVENTS,
               sfx=[dict(t=EVENTS[e], kind=k, gain=g) for e, k, g in SFX]), open(os.path.join(ROOT, "project", "timeline.json"), "w"), indent=1)
open(os.path.join(ROOT, "project", "timeline.js"), "w").write("window.TIMELINE = " + open(os.path.join(ROOT, "project", "timeline.json")).read() + ";\n")   # lets index.html load it from file://

# 4. sound effects (original, synthesized here)
rng = np.random.default_rng(11)
def T(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, "lowpass", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "highpass", fs=SR, output="sos"), x)
def click():
    t = T(0.09); n = hp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 120); ping = np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 55) * 0.5; return (n * 0.5 + ping) * 0.5
def tick():
    t = T(0.06); return (np.sin(2 * np.pi * 1700 * t) * np.exp(-t * 90) + 0.3 * hp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 150)) * 0.35
def thump():
    t = T(0.38); f = 62 + 70 * np.exp(-t * 28); body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11); top = lp(hp(rng.standard_normal(len(t)), 800), 3500) * np.exp(-t * 60) * 0.25; return (body + top) * 0.7
def impact():
    t = T(0.9); th = thump(); out = np.zeros(len(t)); out[:len(th)] += th
    for k, f in enumerate((660, 990)): out += np.sin(2 * np.pi * f * t) * np.exp(-t * 5.5) * (0.07 if k == 0 else 0.045)
    return out
def whoosh():
    t = T(0.55); n = rng.standard_normal(len(t)); band = lp(hp(n, 500), 3500); return band * np.sin(np.pi * t / t[-1]) ** 2 * 0.22
KIND = dict(click=click, tick=tick, thump=thump, impact=impact, whoosh=whoosh)
sfx = np.zeros(N, np.float32)
for e, k, g in SFX:
    a = KIND[k]().astype(np.float32) * g; i = int(EVENTS[e] * SR); j = min(N, i + len(a)); sfx[i:j] += a[:j - i]
sf.write(os.path.join(OUT, "sfx.wav"), sfx, SR)

# 5. mix: speech first; SFX ducked under speech; no music
von = np.clip(np.convolve((np.abs(nar) > 0.02).astype(np.float32), np.ones(int(0.18 * SR)) / int(0.18 * SR), mode="same") * 6, 0, 1)
mix = nar * 1.0 + sfx * 0.30 * (1 - 0.55 * von)
mix = np.tanh(mix * 1.05) / np.tanh(1.05)
sf.write(os.path.join(OUT, "mix_raw.wav"), np.stack([mix, mix], 1), SR)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", os.path.join(OUT, "mix_raw.wav"), "-af", "highpass=f=60,loudnorm=I=-16:TP=-1.5:LRA=7", "-ar", "48000", "-c:a", "pcm_s16le",
                os.path.join(ROOT, "output", "audio_mix.wav")], check=True)
print(f"voice {args.voice} speed {args.speed}: speech {placed[0]['start']:.2f}-{speech_end:.2f} s, total video {duration:.2f} s, {sum(len(p['text'].split()) for p in placed)} words")
for p in placed: print(f"  {p['id']} {p['start']:6.2f} - {p['end']:6.2f}  ({p['end'] - p['start']:.2f}s)  {p['text']}")
