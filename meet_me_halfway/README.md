# Meet Me Halfway. — 13 s vertical Facebook Reel

Two stacked panels show the same gap with the same two dots. Top: only one person moves. Bottom: both people move, and they connect at the midpoint. Original SVG graphics rendered frame by frame in headless Chromium, original synthesised piano cue, assembled with ffmpeg. No paid services, samples, vocals or narration.

## Timeline (30 fps)
| Time | Picture | Music |
|---|---|---|
| 0–1.5 s | Both panels on frame 1, with the dots at opposite ends of identical guide lines (x 150 → 930). The gold dots are already moving. Headline: MEET ME HALFWAY. | Soft close piano note (B♭3) and a quiet ambient bed, from frame 1 |
| 1.5–5.0 s | Labels: ONE PERSON TRYING. / BOTH PEOPLE TRYING. Both gold dots ease to a stop at the midpoint (3.4 s) and leave a gold trail. Both ivory dots stay at the far end. | A softer repeat at 1.75 s, then a pause (bed only) while the gold dots wait |
| 5.0–7.6 s | Top ivory dot stays still. Bottom ivory dot moves in and draws an ivory trail | Second piano note (D5) at 5.0 s and a soft C5 at 6.35 s |
| 7.6 s (frame 228) | The dots touch at the midpoint: the two trails become one continuous gold-to-ivory line, with one soft ring pulse. The gap in the top panel stays visible | The two notes resolve into an E♭ major 9 chord |
| 8.5–13 s | Headline becomes I JUST WANTED YOU / TO TAKE A STEP, TOO. The contact point settles into a small steady glow | The chord rings out naturally, faded only in the last 0.8 s |

## Files
- `output/meet_me_halfway.mp4` — 1080×1920, 30 fps, 13.000 s (390 frames), H.264 High + AAC-LC 48 kHz stereo, about −16 LUFS
- `project/reel.js` — the whole animation (timing constants at the top); `reel.html`, `style.css`, `fonts/` (Nunito, SIL OFL)
- `build/make.sh` (full rebuild), `audio.py` (music), `render_frames.js`, `sheet.py`

Rebuild: `cd build && ./make.sh` (Node + Playwright/Chromium, Python 3 with numpy/scipy/soundfile, ffmpeg).

## Notes
- The reference reels mentioned in the brief were not attached to the session. The look follows the written description (warm charcoal, muted gold, stacked comparison).
- Checked with phone-sized (360×640) frames from the exported file and with audio measurements. It has not been watched on a physical phone.
