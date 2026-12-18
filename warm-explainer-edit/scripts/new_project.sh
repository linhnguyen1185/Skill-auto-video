#!/usr/bin/env bash
# Tạo project edit mới từ template (dùng chung node_modules bằng symlink để khỏi cài lại).
# Dùng: bash new_project.sh <đường_dẫn_project_mới>
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; T="$HERE/../template"
DST="$1"; mkdir -p "$DST"
[ -d "$T/node_modules" ] || (cd "$T" && npm install --no-fund --no-audit)
rsync -a --exclude node_modules --exclude out "$T/" "$DST/"
ln -sfn "$(cd "$T" && pwd)/node_modules" "$DST/node_modules"
[ -d "$DST/public/sfx" ] && [ "$(ls -A "$DST/public/sfx")" ] || bash "$HERE/gen_sfx.sh" "$DST/public/sfx"
echo "Project: $DST  -> đặt video vào $DST/public/ và sửa public/timeline.json"
