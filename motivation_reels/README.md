# Two 12-second motivational reels (procedural SVG, no voice, original music)
- `output/reel1_one_missed_day.mp4`, `output/reel2_the_wall.mp4` : with original instrumental + sound effects
- `output/*_SILENT.mp4` : identical pictures, no audio track (add licensed music inside Facebook/Instagram)
- `project/` editable source: `rig.js` (jointed stick figure, two-bone IK, keyframe and foot tracks), `reel1.js`, `reel2.js`, HTML pages, fonts (Anton, Inter, OFL)
- `build/` `make.sh` (rebuild), `audio.py` (original music/SFX synthesised in code), `render_frames.js`, `qc_motion.js`, `check_ink.py`, `export_events.js`
Rebuild: `build/make.sh reel1 reel2` (needs Node + Playwright, ffmpeg, numpy/scipy/soundfile).

## Checks run
1080x1920, 30 fps, 360 frames = exactly 12.000 s, H.264 + AAC 48 kHz; full decode clean; no clipping (peaks -2.8 / -5.2 dBFS); music energy is 97-98% in 150-2000 Hz so it carries on phone speakers; clean fade-out.
All content inside x 100-900, y 220-1540 (pixel scan of 180 frames per reel: 0 outside). `qc_motion.js`: in all 361 sampled frames every planted foot and every gripping hand reached its target (no detached limbs, no foot sliding while planted).
Musical accents: Reel 1 chord lands on the jump take-off (5.30 s); Reel 2 lift lands on the first upward step (9.00 s).

## Honest notes
- Music is a new original piece; the reference's song was not used or imitated. It was checked by measurement, not by ear.
- Reel 2 moves one block (the top-left one) to build the 3-2-1 steps from a 2x3 wall; moving more blocks from the far column was not physically reachable from the figure's side.
- The wall in Reel 2 is 270 px tall, about the figure's height; the figure's reaching and kneeling poses are stylised stick-figure poses.
