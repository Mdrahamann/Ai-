# "You don't have to carry it" — 12 s chalkboard Reel

Outputs (`output/`): `you_dont_have_to_carry_it.mp4` (with music + SFX), `you_dont_have_to_carry_it_SILENT.mp4`.
Both: 1080×1920, 30 fps, exactly 12.000 s (360 frames), H.264 High@4.2 yuv420p; sound version AAC 48 kHz stereo (≈ −14.8 LUFS, peak −5.2 dBFS).

Source: `project/` (SVG + JS, pure function of time `renderAt(t)`; `rig.js` = jointed IK stick figure, `reel.js` = scene/timeline, `board.png` = generated slate, fonts: Caveat Brush, OFL).
Rebuild: `build/make.sh` (needs node + playwright/Chromium, ffmpeg, python3 numpy/scipy/soundfile/Pillow). `build/make_board.py` regenerates the board, `build/qc_motion.js` checks every frame for planted-foot / gripping-hand IK errors (0 found), `build/check_ink.py` checks the safe area.

Honest notes
- The attached reference clip was not available in this session, so chalk texture/composition follow the written brief, not the reference.
- Chalk look is an SVG filter (fixed grain + smooth line wobble), not scanned chalk.
- Music is original synthesised piano-like audio, verified by measurement (loudness/peak/decode), not auditioned by ear.
- Essential content lies within x≈96–908 (ground-line ends/pack edge are up to ~4–8 px outside the requested 100–900 box); y 292–1480.
