#!/usr/bin/env bash
# Rebuilds the whole short from the editable project.
#   KOKORO_DIR=/path/to/kokoro ./make.sh            full build: narration -> frames -> MP4
#   ./make.sh render                                 skip narration (reuse project/timeline.json and output/audio_mix.wav)
set -euo pipefail
cd "$(dirname "$0")"
export NODE_PATH="$(npm root -g)"
FRAMES="${FRAMES_DIR:-$PWD/frames}"
if [ "${1:-}" != "render" ]; then python3 narrate.py; fi
FPS=30; DUR=$(python3 -c "import json;print(json.load(open('../project/timeline.json'))['duration'])")
N=$(python3 -c "import math;print(math.ceil($DUR*$FPS))")
rm -rf "$FRAMES"; mkdir -p "$FRAMES"
W=4; PER=$(( (N + W - 1) / W ))
for i in $(seq 0 $((W-1))); do A=$((i*PER)); B=$(( (i+1)*PER )); [ $B -gt $N ] && B=$N; node render_frames.js "$FRAMES" $A $B $FPS & done; wait
[ "$(ls "$FRAMES" | wc -l)" -eq "$N" ] || { echo "frame count mismatch"; exit 1; }
ffmpeg -loglevel error -y -framerate $FPS -i "$FRAMES/f_%05d.png" -i ../output/audio_mix.wav \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 14 -profile:v high -level 4.2 -r $FPS \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart -t "$DUR" ../output/bitcoin_ai_short.mp4
echo "built ../output/bitcoin_ai_short.mp4 ($N frames, $DUR s)"
