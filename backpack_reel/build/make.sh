#!/usr/bin/env bash
# Rebuilds the reel from the editable source: ./make.sh   (frames -> audio -> MP4 + silent MP4)
set -euo pipefail
cd "$(dirname "$0")"; export NODE_PATH="$(npm root -g)"; mkdir -p out ../output
FPS=30; N=360; W=4; PER=$(( N / W )); FR="${FRAMES_DIR:-/tmp/frames_carry}"; rm -rf "$FR"; mkdir -p "$FR"
node export_events.js reel > out/events.json; python3 audio.py
for i in $(seq 0 $((W-1))); do node render_frames.js reel "$FR" $((i*PER)) $(( (i+1)*PER )) $FPS & done; wait
[ "$(ls "$FR" | wc -l)" -eq "$N" ] || { echo "frame count mismatch"; exit 1; }
V="-vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -preset slow -crf 14 -profile:v high -level 4.2 -r $FPS -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
ffmpeg -loglevel error -y -framerate $FPS -i "$FR/f_%05d.png" -i ../output/audio.wav $V -c:a aac -b:a 192k -ar 48000 -ac 2 -t 12 ../output/you_dont_have_to_carry_it.mp4
ffmpeg -loglevel error -y -framerate $FPS -i "$FR/f_%05d.png" $V -an ../output/you_dont_have_to_carry_it_SILENT.mp4
echo built
