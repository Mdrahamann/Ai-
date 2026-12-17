# The First Seat. — v2 (24 s, current) and v1 (23 s, kept)

## v2 — `output/the_first_seat_v2.mp4` (1080×1920, 30 fps, 24.000 s / 720 frames, H.264 High + AAC-LC 48 kHz, about −16 LUFS)
One locked wide shot **from the stage**: the performer in the foreground (seen from behind), the house facing camera. The supporter in the mustard coat is always in the front-row seat just right of the aisle (row 0, right block, seat 0, with a brass aisle plate). Their screen position never changes.

| Time | Picture | Sound |
|---|---|---|
| 0–3 s | Empty theatre, one person in mustard by the front-row aisle, clapping from 0.66 s. “MY FIRST SHOW.” | Only one pair of hands, ringing in a bare, reverberant room; two quiet piano notes |
| 3 s / 5 s | Two hard cuts to other nights in the same framing (6, then 9 people); the supporter is in the same seat, clapping | Their claps, plus a few others |
| 7 s | Match cut to the same shot with every row full (44 people with varied hair, clothes and skin; everyone clapping out of step) | Applause swells (drier: a full room); a warm piano lift |
| 12–19 s | Two grounded steps forward and the start of a bow, then a pivot toward the aisle seat. Head down toward the supporter (eye contact), hand over the heart, a deliberate bow to them. The supporter stops clapping, looks up, and puts a hand over their heart. Neighbours turn toward them. Performer, supporter and several full rows stay in frame | Applause softens; a hush and one note at the eye contact; a warm chord on the bow |
| 19–24 s | The same wide shot holds. “YOU SHOWED UP WHEN NOBODY ELSE DID. / I REMEMBER.” for 4.8 s | The piano resolves and rings out |

Every clap's sound is placed on the exact frame that pair of hands meets (`build/export_claps.js` → `out/claps.json`). The checked error is under 3 ms.
v2 files: `project/reel2.html`, `project/reel2.js`, `build/audio2.py`, `build/export_claps.js`, `build/make2.sh` (rebuild: `cd build && ./make2.sh`).

Notes on v2: the music is written in B♭ and transposed to E♭ (in `felt()`), the key with the least overlap with earlier reels' audio. The first text line is long, so it is auto-sized to the frame width (about 50 px), and “I REMEMBER.” is set larger. The audience are simple flat figures, and the neighbours' head turns are small at phone size.

---

## v1 (earlier cut, unchanged) — `output/the_first_seat.mp4`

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
