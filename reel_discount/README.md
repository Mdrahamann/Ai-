# Reel: "30% Off + 20% Off ≠ 50% Off"

Vertical 1080×1920, 30 fps, H.264 + AAC 48 kHz, 41.6 s. Narration is the exact supplied script.

## Files
- `output/discount_reel.mp4` – final narrated video
- `output/captions.srt`, `output/captions.vtt` – phrase-level captions
- `project/` – editable source (HTML/SVG scene, `scene.js`, `style.css`, `timeline.json`, fonts)
- `build/` – narration (`narrate.py`), frame renderer, checks (`check_layout.js`, `check_ink.py`, `verify_math.js`), `make.sh`

## Rebuild
Needs Node + Playwright, ffmpeg, Python (numpy, scipy, kokoro-onnx) and `KOKORO_DIR` pointing at `kokoro-v1.0.int8.onnx` + `voices-v1.0.bin`.
`./build/make.sh` (full) or `./build/make.sh render` (re-render with existing narration).

## Voice and licences
Kokoro TTS (`af_heart`, speed 0.98): Apache-2.0 weights, MIT wrapper. Kokoro uses espeak-ng (GPL) only as a phonemizer. Piper was not used (its voices are hosted where this environment cannot read the model-card licence). Fonts: Anton and Inter (SIL OFL). All SFX are synthesised in code; no music.

## Verified
Arithmetic and bar widths (`build/verify_math.js`: $30/$70, $14/$56, 44%, $80/$64, 36%, bars to scale); safe areas (0 of 167 sampled frames outside); full decode; −16 LUFS, true peak −1.5 dB, no clipping; final answer held 3.5 s.

## Limitations (honest)
- Runtime is 41.6 s: above the 35–40 s target, under the 45 s maximum. I kept the narration at a comfortable pace instead of cutting it.
- I could not listen to the voice. Intelligibility was checked only with an offline recogniser (pocketsphinx: all key numbers recognised, ~89% of words), so a human listen is advised.
- Sound effects were checked by level analysis, not by ear.
- Two ~0.2 s motion transitions (bars sliding in example 2, jacket fading under the takeaway banner) briefly overlap; they are intentional motion, not static layout errors.
