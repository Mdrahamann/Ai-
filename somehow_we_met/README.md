# Somehow, We Met. — 14 s vertical reel

Two glowing dots, two lines, three captions. Built entirely from code: SVG animation rendered frame by frame in headless Chromium, original synthesised music, assembled with ffmpeg. No paid services, no samples, no narration.

## The maths (used to place the paths, not just as labels)
- Amber: **y = x**, from (0, 0) to (2, 2)
- Rose: **y = −x + 4**, from (4, 0) to (2, 2)
- Meeting point: x = −x + 4 → x = 2, y = 2 → **(2, 2)**

Graph → screen: `X = 540 + (x − 2)·215`, `Y = 960 − (y − 2)·215`, so the crossing sits at the centre of the 1080×1920 frame (540, 960). Every dot position is computed from the two equations. `build/verify_math.js` checks every frame: the largest distance from either line is about 1e-15 (floating-point rounding only), both dots reach (2, 2) at exactly 5.5 s (frame 165), and both equations give y = 2 at x = 2. The result is saved to `build/out/math_check.json`.

## Timeline
| Time | What happens |
|---|---|
| 0–5.5 s | Both dots are already moving on frame 1. Amber leads at first and rose catches up (cubic-Hermite timing). Caption: “WE STARTED IN DIFFERENT PLACES.” |
| 5.5 s | Contact: the two colours become one warm point with a flash and a ring. The caption changes on that exact frame: “AND SOMEHOW, WE MET.” |
| 5.55–7.05 s | One soft light pulse runs back along both trails |
| 8–9.4 s | Caption becomes “DIFFERENT PATHS. / SAME MOMENT.” The labels fade in one at a time: y = x, y = −x + 4, (2, 2) |
| 9.4–14 s | Final composition held (4.6 s), with a gentle ring pulse every 1.6 s |

## Music (`build/audio.py`)
Two plucked-string voices made by modal synthesis (partials that fade out at different rates, giving a harp/zither-like sound). Earlier reels used a Karplus-Strong guitar; this one does not. Amber is warm and low, panned left, and its phrase climbs (starting on D3). Rose is bright and high, panned right, and its phrase falls (starting on D6). The phrases draw closer, then both voices strike one D major add-9 chord at 5.5 s, the contact frame. The chord rings under the ending over a very soft held bed. Single quiet notes mark the label reveal and the final pulses. Mastered to about −16 LUFS.

## Files
- `output/somehow_we_met.mp4` — 1080×1920, 30 fps, 14.000 s, H.264 + AAC
- `output/somehow_we_met_SILENT.mp4` — same picture, no audio track
- `project/reel.js` (all animation), `reel.html`, `style.css`, `fonts/` (Nunito, SIL OFL)
- `build/make.sh` (full rebuild), `render_frames.js`, `audio.py`, `verify_math.js`, `sheet.py`

## Limitations
- Checked on scaled-down 360×640 frame grids and with measurements. It has not been watched on a physical phone or tested with an audience.
- Instagram's on-screen buttons may cover the far right and bottom edges. The text and lines stay clear of the usual right-side button column; the lower ends of the lines sit at about 72 % of the frame height.
