# JUST FIVE MORE MINUTES. — 15 s Reel (1080×1920, 30 fps, H.264 + AAC)

Story: a phone drains an hourglass sideways, one scroll at a time; a hand presses the side button, the screen locks, the
stream stops (sand already taken does not return) and the remaining sand falls on in warm light.

Rebuild: `cd build && ./make.sh` (needs Node + Playwright/Chromium, ffmpeg, Python numpy/scipy/soundfile).
- `project/reel.js` – whole scene as a pure function of time (`window.renderAt(t)`), layered SVG; `reel.html`, `style.css`, Anton font (OFL).
- `build/audio.py` – original synthesized soundtrack (D♭ major pentatonic pluck + pad, accelerating ticks, scroll clicks, sand rush driven by the animation's own flow rates, lock click, pause, resolving chord).
- `build/render_frames.js`, `export_events.js`, `make.sh` – frame render, cue export, assembly.

Honest limitations
- Rendered with a 2D SVG/Chromium renderer, not Blender/3D: "glass", reflections and lighting are stylised gradients/blur, not ray-traced.
- Sand is a deterministic particle/level model (consistent volumes, in-flight grains), not a physical simulation.
- The hand is simple and stylised; it hovers by the screen's lower edge, then presses the side button (contact is geometrically tied to the phone).
- Captions cross over with a ~0.15 s caption-free gap around 4.9 s.
- The soundtrack was verified by numeric analysis (loudness −15.7 LUFS, peak −3.3 dBFS, silence at the lock pause, key/chroma different from earlier reels) but not auditioned by ear.
