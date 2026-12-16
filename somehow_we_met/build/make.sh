#!/usr/bin/env bash
# Rebuilds the reel from the editable source: ./make.sh   (math check -> audio -> frames -> MP4 + silent MP4)
set -euo pipefail
cd "$(dirname "$0")"; export NODE_PATH="$(npm root -g)"; mkdir -p out ../output
FPS=30; N=420; FR="${FRAMES_DIR:-/tmp/frames_met}"; rm -rf "$FR"; mkdir -p "$FR"
node verify_math.js > out/math_check.json; python3 audio.py
B=(0 105 210 315 420)
for i in 0 1 2 3; do node render_frames.js reel "$FR" ${B[$i]} ${B[$((i+1))]} $FPS & done; wait
[ "$(ls "$FR" | wc -l)" -eq "$N" ] || { echo "frame count mismatch"; exit 1; }
V="-vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -preset slow -crf 14 -tune animation -profile:v high -level 4.2 -r $FPS -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
ffmpeg -loglevel error -y -framerate $FPS -i "$FR/f_%05d.png" -i ../output/audio.wav $V -c:a aac -b:a 192k -ar 48000 -ac 2 -t 14 ../output/somehow_we_met.mp4
ffmpeg -loglevel error -y -framerate $FPS -i "$FR/f_%05d.png" $V -an -t 14 ../output/somehow_we_met_SILENT.mp4
echo built
