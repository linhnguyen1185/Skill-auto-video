#!/usr/bin/env bash
# In đường dẫn ffmpeg: ưu tiên PATH, sau đó imageio-ffmpeg (pip install imageio-ffmpeg)
if command -v ffmpeg >/dev/null 2>&1; then command -v ffmpeg; exit 0; fi
for py in python3 python3.13 python3.12 python3.11; do
  p=$("$py" -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())" 2>/dev/null) && [ -n "$p" ] && { echo "$p"; exit 0; }
done
echo "ffmpeg không tìm thấy. Cài: pip3 install imageio-ffmpeg  (hoặc brew install ffmpeg)" >&2; exit 1
