"""Narration, timing, captions and sound design for the "30% Off + 20% Off != 50% Off" reel.

  KOKORO_DIR=/path/to/kokoro python3 narrate.py [--voice af_heart] [--speed 0.98]

Speaks each phrase separately with Kokoro (Apache-2.0 model, MIT wrapper), so the real start and end of every phrase is known, then writes:
  ../project/timeline.json   phrases, captions, cues and animation events (the single source the animation reads)
  ../output/captions.srt, ../output/captions.vtt
  out/narration.wav          speech only (mono 48 kHz)
  out/sfx.wav                tag clicks and soft impacts, placed on the same events the animation uses
  ../output/audio_mix.wav    final mix (speech first, SFX well under it, no music)
Nothing here uses the network or any paid service.
"""
import os, sys, json, re, argparse, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, ".."); OUT = os.path.join(HERE, "out"); os.makedirs(OUT, exist_ok=True)
SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument("--voice", default="af_heart"); ap.add_argument("--speed", type=float, default=0.98); ap.add_argument("--hold", type=float, default=2.4)
args = ap.parse_args()

# (id, spoken text, caption markup, pause after in seconds)  c = coral amount, t = teal answer, b = bold
PHRASES = [
 ("p01", "Thirty percent off,", "[c]Thirty percent off[/c],", 0.10),
 ("p02", "then another twenty percent.", "then another [c]twenty percent[/c].", 0.30),
 ("p03", "Is that fifty percent off?", "Is that [b]fifty percent[/b] off?", 0.80),
 ("p04", "Watch this hundred-dollar jacket.", "Watch this hundred-dollar jacket.", 0.50),
 ("p05", "The first discount takes off thirty dollars.", "The first discount takes off [c]thirty dollars[/c].", 0.22),
 ("p06", "Seventy dollars remain.", "[b]Seventy dollars[/b] remain.", 0.55),
 ("p07", "The next twenty percent applies to seventy dollars.", "The next twenty percent applies to [b]seventy dollars[/b].", 0.22),
 ("p08", "That saves fourteen more.", "That saves [c]fourteen[/c] more.", 0.55),
 ("p09", "Your final price?", "Your final price?", 0.80),
 ("p10", "Fifty-six dollars before tax.", "[t]Fifty-six dollars[/t] before tax.", 0.50),
 ("p11", "You saved forty-four dollars:", "You saved [c]forty-four dollars[/c]:", 0.10),
 ("p12", "a forty-four percent discount.", "a [t]forty-four percent[/t] discount.", 0.55),
 ("p13", "The percentages don't simply add,", "The percentages don't simply add,", 0.12),
 ("p14", "because the second discount uses a smaller price.", "because the second discount uses a smaller price.", 0.70),
 ("p15", "Try twenty percent off,", "Try [c]twenty percent[/c] off,", 0.10),
 ("p16", "then twenty percent again.", "then [c]twenty percent[/c] again.", 0.40),
 ("p17", "A hundred becomes eighty,", "A hundred becomes [b]eighty[/b],", 0.10),
 ("p18", "then sixty-four.", "then [b]sixty-four[/b].", 0.50),
 ("p19", "Total discount:", "Total discount:", 0.32),
 ("p20", "thirty-six percent.", "[t]thirty-six percent[/t].", 0.0),
]
# caption groups: each step is cumulative (the text grows as the narration continues), so it never shows words before they are spoken
GROUPS = [["p01", "p02"], ["p03"], ["p04"], ["p05"], ["p06"], ["p07"], ["p08"], ["p09"], ["p10"], ["p11", "p12"], ["p13"], ["p14"], ["p15", "p16"], ["p17", "p18"], ["p19", "p20"]]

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

# 1. speak, place, and record real timing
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

# 2. animation events: every visual start time is anchored to the real speech
def at(pid, frac=0.0, off=0.0, end=False):
    p = P[pid]; base = p["end"] if end else p["start"] + frac * (p["end"] - p["start"]); return round(base + off, 3)
EVENTS = {
 "tag30": at("p01", off=0.10), "tag20": at("p02", off=0.04), "qmark": at("p03", frac=0.55),
 "watch": at("p04", off=0.0), "eq1": at("p05", off=0.30), "split1": at("p05", frac=0.66), "tag70": at("p06", off=0.05), "eq2": at("p06", frac=0.45),
 "focus": at("p07", off=0.0), "label20": at("p07", frac=0.35), "eq3": at("p07", frac=0.80), "split2": at("p08", frac=0.38), "tag_q": at("p08", end=True, off=0.05),
 "reassemble": at("p09", off=0.0), "reveal56": at("p10", off=0.04), "beforetax": at("p10", frac=0.62), "save44": at("p11", frac=0.55), "pct44": at("p12", frac=0.0),
 "takeaway": at("p13", off=0.0), "marker50": at("p14", frac=0.45), "strip": at("p13", frac=0.85),
 "ex2": at("p15", off=-0.25), "bar2": at("p15", frac=0.60), "bar3": at("p16", frac=0.50), "pulse80": at("p17", frac=0.55), "pulse64": at("p18", frac=0.20),
 "totalLabel": at("p19", off=0.0), "ans36": at("p20", off=0.0),
}
# sound events: (event, kind, gain). kinds are defined below; all stay well under the voice
SFX = [("tag30", "click", 0.8), ("tag20", "click", 0.8), ("watch", "whoosh", 0.5), ("eq1", "tick", 0.5), ("split1", "thump", 0.9), ("tag70", "click", 0.6), ("eq2", "tick", 0.5),
       ("focus", "whoosh", 0.5), ("label20", "tick", 0.5), ("eq3", "tick", 0.5), ("split2", "thump", 0.9), ("tag_q", "click", 0.6), ("reassemble", "whoosh", 0.55),
       ("reveal56", "impact", 1.0), ("save44", "tick", 0.5), ("pct44", "impact", 0.8), ("takeaway", "whoosh", 0.45), ("marker50", "click", 0.7), ("ex2", "whoosh", 0.5),
       ("bar2", "click", 0.7), ("bar3", "click", 0.7), ("totalLabel", "tick", 0.5), ("ans36", "impact", 1.0)]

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
