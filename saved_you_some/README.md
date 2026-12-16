# I Saved You Some. — 38 s vertical animated short

Built entirely from code: procedural SVG animation in the browser, rendered frame by frame with headless Chromium, assembled with ffmpeg. No paid services, no stock media, no AI-generated footage, no narration or vocals.

## Story (no narration; gestures, objects, two lines of on-screen dialogue)
| Time | Shot |
|---|---|
| 0–2 s | Mum's hand reaches for the kitchen light switch; keys rattle outside; the hand pulls back |
| 2–4 s | Table: two plates, the chipped plate under an upside-down bowl, clock at 11:48 |
| 4–6.9 s | Daughter (teal work coat, ID badge) comes in from the rain, sets her bag down quietly, eases the door shut |
| 6.9–9.6 s | Mum asleep over the crossword, pen in hand; wakes, smiles, takes off her reading glasses |
| 9.6–12.5 s | Mum lifts the bowl (steam), slides the plate across — “I saved you some.” |
| 12.5–17 s | Close-up of the chipped plate as the fork goes in → match cut: same plate, same spot, an older hand with a ring sets it down and covers it — “Years later” |
| 17–24 s | Same keys, same door: Mum (grey hair, rain-damp coat) comes in with shopping, sees the light on; the daughter takes her bag |
| 24–27.5 s | Daughter hooks Mum's usual chair out with her foot; Mum sits, relief |
| 27.5–33 s | Same camera angle as before: daughter lifts the bowl, same chipped plate, same steam — “I saved you some.” Mum's hand rests on her daughter's wrist |
| 33–38 s | Daughter sits; both eat together under the kitchen light |

## Sound
Original synthesis in `build/audio.py` (numpy): palm-muted guitar (Karplus-Strong) + bowed cello voice in F major. The same short guitar phrase plays at both bowl lifts (10.18 s, 27.98 s); the second time adds a harmony line, a second cello voice and an open strum. Foley (keys, bowl scrape, chair, door, latch, steps, bag, plates, fork) is generated from the animation's own `EVENTS` list, plus quiet room tone and rain only while the door is open. Last five seconds are sparse. Mastered to about −16 LUFS, peak −1.4 dBFS.

## Files
- `output/i_saved_you_some.mp4` — 1080×1920, 30 fps, 38.000 s, H.264 + AAC 48 kHz
- `output/i_saved_you_some_SILENT.mp4` — same picture, no audio track
- `project/reel.js` — the whole animation (characters, sets, props, timing); `project/reel.html`, `style.css`, `fonts/` (Nunito, SIL OFL)
- `build/` — `make.sh` (full rebuild), `render_frames.js`, `export_events.js`, `audio.py`, `check.js` (arm-reach check), `sheet.py` (contact sheets)

Rebuild: `cd build && ./make.sh` (needs Node + Playwright with Chromium, Python 3 with numpy/scipy/soundfile, ffmpeg).
Preview any moment: open `project/reel.html` and call `renderAt(seconds)` in the console.

## Honest limitations
- Stylised 2D cut-out animation, not hand-drawn or 3D; arms are simple two-segment limbs and can look stiff in big reaches (e.g. Mum's fork-to-mouth, the reach to the daughter's wrist).
- Walking is suggested with bobbing and cutting (doorway → chair via the foot insert) rather than full walk cycles.
- In the last shot, the daughter's left hand briefly travels without holding anything as she moves to her chair (about 0.3 s).
- The sigh and wake-up are soft unvoiced rustles, not voice recordings.
- Checked by frame review, contact sheets and audio measurements; it has not been tested with an audience.
