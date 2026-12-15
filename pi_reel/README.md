# "π Never Ends. Waiting Can." — 18 s chalkboard Reel (episode 2 of the chalk series)

Outputs (`output/`): `pi_never_ends_waiting_can.mp4` (music + SFX, no narration), `pi_never_ends_waiting_can_SILENT.mp4`, `carry_project`-style zip `pi_project.zip` (editable source).
1080×1920, 30 fps, exactly 18.000 s (540 frames), H.264 High, AAC 48 kHz (≈ −15.7 LUFS, peak −8.6 dBFS).

Source: `project/` (SVG+JS, pure function of time `renderAt(t)`; `rig.js` jointed IK rig with facing/size params, `reel.js` scene, camera shots, ribbon, captions; `pi_digits.js` = 420 decimals of π computed with Machin's formula in big-integer arithmetic and checked against the known 50-digit prefix; `board.png` generated blue-gray slate; Caveat Brush font, OFL).
Rebuild: `build/make.sh`. QC: `build/qc_motion.js` (planted feet / gripping hands: 0 IK errors over all frames).

Honest notes
- The chalk-style reference clip was not available in this session; style follows the written brief.
- Chalk look is an SVG filter, characters are stick figures with hair/skirt silhouettes; ribbon "turning over" is a travelling width flip, not real 3-D.
- Only the π digits 3.14159265358979… (verified) appear; no claim that π repeats.
- Music is synthesised (FM electric piano, Karplus-Strong plucks); verified by measurement only, not auditioned by ear.
- Shots: close hand → follow → two-person → hand close-up → medium → final wide, with hard cuts at 7.0 s and 10.0 s.
