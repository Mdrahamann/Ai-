# SOMEONE NOTICED. — 15 s Reel (1080×1920, 30 fps, H.264 + AAC)

Story (readable muted): a helper in a cream hoodie holds a mustard umbrella over two friends while their own head,
shoulder and sleeve stay in the rain → the friends wave and step into a lit doorway → the helper lowers the tired arm and
shakes water off the wet sleeve → a stranger with a larger coral umbrella looks at the sleeve, then the face, steps in and
covers them → the helper looks up, then at the stranger, relaxes and smiles, and closes the yellow umbrella under the coral
one → both stay sheltered while rain continues outside.

Rebuild: `cd build && ./make.sh` (Node + Playwright/Chromium, ffmpeg, Python numpy/scipy/soundfile).
- `project/reel.js` – the whole film as a pure function of time (`window.renderAt(t)`), layered SVG: rounded characters with
  2-bone arm IK, planted-foot walk cycles, umbrellas placed at the real wrist position, rain blocked by open canopies,
  wet-pavement reflections. `reel.html`, `style.css`, Nunito font (OFL, licence in `project/fonts/OFL.txt`).
- `build/audio.py` – original synthesized score (plucked-string guitar motif, pad, lift at shelter, resolution at smile)
  plus rain, footsteps (from the animation's step times), doorway, water flick, umbrella fabric and catch.
- `build/render_frames.js`, `export_events.js`, `check.js` (hand-reach check), `sheet.py`, `make.sh`.

Honest limitations
- 2D vector renderer (SVG in headless Chromium), not 3D; lighting, reflections and wet-cloth are stylised gradients/overlays.
- Characters are front-facing with a slight turn; walking is a simple planted-foot cycle, not motion-captured.
- "Brush water from the sleeve" is simplified to the helper lifting the wet arm and shaking water off (the other hand holds
  the umbrella). The yellow umbrella closes one-handed (auto-close style) to avoid impossible hand positions.
- The guitar is a Karplus-Strong physical model, not a recorded guitar. The mix was checked numerically
  (−16.4 LUFS, peak −3.8 dBFS, pitch-class profile different from earlier reels) but not auditioned by ear.
