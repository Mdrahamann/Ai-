#!/usr/bin/env bash
# Rebuilds both reels from the editable source.   ./make.sh [reel1|reel2|all]     (audio is rebuilt too)
set -euo pipefail
cd "$(dirname "$0")"; export NODE_PATH="$(npm root -g)"
FPS=30; N=360; W=4; PER=$(( N / W ))
declare -A NAME=( [reel1]=reel1_one_missed_day [reel2]=reel2_the_wall )
for R in ${@:-reel1 reel2}; do [ "$R" = all ] && continue
  FR="${FRAMES_DIR:-/tmp/frames}_$R"; rm -rf "$FR"; mkdir -p "$FR"
  node export_events.js $R > out/${R}_events.json; python3 audio.py $R
  for i in $(seq 0 $((W-1))); do node render_frames.js $R "$FR" $((i*PER)) $(( (i+1)*PER )) $FPS & done; wait
  [ "$(ls "$FR" | wc -l)" -eq "$N" ] || { echo "frame count mismatch for $R"; exit 1; }
  V="-vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -preset slow -crf 14 -profile:v high -level 4.2 -r $FPS -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
  ffmpeg -loglevel error -y -framerate $FPS -i "$FR/f_%05d.png" -i ../output/${R}_audio.wav $V -c:a aac -b:a 192k -ar 48000 -ac 2 -t 12 ../output/${NAME[$R]}.mp4
  ffmpeg -loglevel error -y -framerate $FPS -i "$FR/f_%05d.png" $V -an ../output/${NAME[$R]}_SILENT.mp4
  echo "built ${NAME[$R]}.mp4 and ${NAME[$R]}_SILENT.mp4"
done
