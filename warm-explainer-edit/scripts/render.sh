#!/usr/bin/env bash
# Bước 4: Render timeline bằng Remotion rồi master âm thanh -14 LUFS (chuẩn TikTok/Reels).
# Dùng: bash render.sh <project_dir> [output.mp4] [--frames=0-90]
#   <project_dir> là bản copy của template/ (có public/timeline.json + media)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
P="$(cd "$1" && pwd)"; OUT="${2:-$P/out/final.mp4}"; shift || true; shift || true
FF="$("$HERE/ffmpeg_path.sh")"
cd "$P"
[ -d node_modules ] || npm install --no-fund --no-audit
mkdir -p out
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if ! npx remotion render Main out/_raw.mp4 --log=error "$@"; then
  if [ -x "$CHROME" ]; then
    echo "Chrome Headless Shell lỗi -> thử lại bằng Google Chrome cài sẵn"
    REMOTION_BROWSER="$CHROME" npx remotion render Main out/_raw.mp4 --log=error "$@"
  else exit 1; fi
fi
# master: loudnorm 2 pass đơn giản (1 pass dynamic đủ tốt cho social)
"$FF" -hide_banner -loglevel error -y -i out/_raw.mp4 -c:v copy \
  -af "loudnorm=I=-14:TP=-1:LRA=7,aresample=48000" -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "Xong: $OUT"
