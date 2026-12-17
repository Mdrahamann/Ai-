# The First Seat. — 23 s vertical Facebook Reel

A performer plays to an almost empty room. One person in a mustard coat comes every night and sits in the same front-row aisle seat. On the first sold-out night, the performer walks past the microphone to thank that person first. Original SVG drawings rendered frame by frame in headless Chromium, an original synthesised felt-piano cue and room sound, assembled with ffmpeg. No paid services, samples, vocals or voiceover.

## Timeline (30 fps)
| Time | Picture | Sound |
|---|---|---|
| 0–3 s | Locked wide shot: tiny stage at the top, three rows of seats. The spotlight is on from frame 1. The mustard coat sits in the front-row left aisle seat, and the performer turns to look at it. “THE FIRST SHOW.” Poster: SHOW 01 | Two felt-piano notes from frame 1, then a short phrase; room tone |
| 3.15 s / 6.6 s | Quick lighting changes. Poster shows SHOW 02, then SHOW 03. The room goes from 2 to 5 to 10 people; the coat never moves seats. On night 3 the performer looks at the seat, then steps up to the mic | One phrase per night; murmur grows with the audience |
| 10–15 s | Same view, full house (24/24), poster SOLD OUT. The performer walks in with planted steps, pauses at the mic, turns to the front row and walks past the mic to the stage edge | Subtle musical lift and a short applause swell; then space |
| 15–19 s | Closer profile cut at the stage edge. The performer kneels (back knee down, front knee up) and holds out a hand. The coat, seated in the same aisle seat (same seat colour and brass plate), leans in and takes it at 16.7 s | Warm A♭ major 9 chord on the handclasp |
| 19–23 s | Slow push onto the hands, with the audience blurred behind. “YOU WERE THERE / WHEN THE ROOM WAS EMPTY.” holds to the end | Two quiet high notes; it ends softly |

## Same-seat continuity
The seat is defined once in `project/reel.js` (`isCoat`: row 0, left block, seat 0, next to the aisle). That seat is filled on every night (`filledAt` always includes it). In the close shot the coat sits in that seat's profile with the same brass plate.

## Files
- `output/the_first_seat.mp4` — 1080×1920, 30 fps, 23.000 s (690 frames), H.264 High + AAC-LC 48 kHz stereo, about −16 LUFS
- `project/reel.js` (all drawing and animation), `reel.html`, `style.css`, `fonts/` (Nunito, SIL OFL)
- `build/make.sh` (full rebuild), `audio.py`, `render_frames.js`, `sheet.py`

Rebuild: `cd build && ./make.sh` (Node + Playwright/Chromium, Python 3 with numpy/scipy/soundfile, ffmpeg).

## Notes and limitations
- The reference reel “Who Holds Your Rope?” was not attached to the session. The style follows the written description: near-black background, warm accent, simple silhouettes.
- The characters are simple pill-and-limb silhouettes. In the wide shot the performer is small; the glance toward the seat is shown with a profile turn and a lean.
- Checked with phone-sized frames from the exported file and audio measurements. It has not been watched on a physical phone or in Facebook's own preview.
