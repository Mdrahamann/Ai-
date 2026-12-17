#!/usr/bin/env bash
# Rebuilds the reel from the editable source: ./make.sh   (audio -> frames -> MP4)
set -euo pipefail
cd "$(dirname "$0")"; export NODE_PATH="$(npm root -g)"; mkdir -p out ../output
FPS=30; N=690; FR="${FRAMES_DIR:-/tmp/frames_firstseat}"; rm -rf "$FR"; mkdir -p "$FR"
python3 audio.py
B=(0 173 345 518 690)
for i in 0 1 2 3; do node render_frames.js reel "$FR" ${B[$i]} ${B[$((i+1))]} $FPS & done; wait
[ "$(ls "$FR" | wc -l)" -eq "$N" ] || { echo "frame count mismatch"; exit 1; }
V="-vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -preset slow -crf 15 -tune animation -profile:v high -level 4.2 -r $FPS -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
ffmpeg -loglevel error -y -framerate $FPS -i "$FR/f_%05d.png" -i ../output/audio.wav $V -c:a aac -b:a 192k -ar 48000 -ac 2 -t 23 ../output/the_first_seat.mp4
echo built
