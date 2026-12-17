#!/usr/bin/env bash
# v2 (24 s) build: ./make2.sh   (claps/steps export -> audio -> frames -> MP4). v1 stays in make.sh.
set -euo pipefail
cd "$(dirname "$0")"; export NODE_PATH="$(npm root -g)"; mkdir -p out ../output
FPS=30; N=720; FR="${FRAMES_DIR:-/tmp/frames_firstseat2}"; rm -rf "$FR"; mkdir -p "$FR"
node export_claps.js reel2 > out/claps.json; python3 audio2.py
B=(0 180 360 540 720)
for i in 0 1 2 3; do node render_frames.js reel2 "$FR" ${B[$i]} ${B[$((i+1))]} $FPS & done; wait
[ "$(ls "$FR" | wc -l)" -eq "$N" ] || { echo "frame count mismatch"; exit 1; }
V="-vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -preset slow -crf 15 -tune animation -profile:v high -level 4.2 -r $FPS -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
ffmpeg -loglevel error -y -framerate $FPS -i "$FR/f_%05d.png" -i ../output/audio_v2.wav $V -c:a aac -b:a 192k -ar 48000 -ac 2 -t 24 ../output/the_first_seat_v2.mp4
echo built
